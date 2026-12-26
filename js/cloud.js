// Conta por email e sincronização, falando direto com as APIs REST do Firebase.
import { FIREBASE } from './config.js';
import { store } from './store.js';
import { hydrate, merge, freshState, safePhotos } from './engine.js';

const KEY = 'folhear:account';
const OWNER = 'folhear:owner'; // de quem são os dados que estão neste aparelho
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

let acc = load();
let running = null, again = false, timer = 0, base = '';
let status = 'ok';
// Outra aba entrou ou saiu da conta.
addEventListener('storage', (e) => { if (e.key === KEY) acc = load(); });

export const sig = (v) => `${v.length}.${v.slice(-24)}`;

function payload(s) {
  return { ...s, active: null, photos: {}, prefs: { ...s.prefs, notify: false }, photoIndex: Object.fromEntries(Object.entries(s.photos).map(([k, v]) => [k, sig(v)])) };
}
// Retrato do que vale sincronizar. Virada de dia e relógios não contam como mudança.
const print = (s) => { const { savedAt, lastSeen, ...rest } = payload(s); return JSON.stringify(rest); };

const persist = () => { if (acc) localStorage.setItem(KEY, JSON.stringify(acc)); else localStorage.removeItem(KEY); };
const fail = (code) => Object.assign(new Error(code), { code });

async function post(url, body, form = false, headers = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json', ...headers },
    body: form ? new URLSearchParams(body) : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw fail(String(json.error?.message || res.status).split(' ')[0]);
  return json;
}
// O idioma vale para os emails que o Firebase manda (trocar a senha).
const identity = (method, body) => post(`https://identitytoolkit.googleapis.com/v1/accounts:${method}?key=${FIREBASE.apiKey}`, body, false, { 'X-Firebase-Locale': 'pt-BR' });

async function token() {
  if (Date.now() < acc.exp) return acc.idToken;
  try {
    const r = await post(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE.apiKey}`, { grant_type: 'refresh_token', refresh_token: acc.refreshToken }, true);
    Object.assign(acc, { idToken: r.id_token, refreshToken: r.refresh_token, exp: Date.now() + (r.expires_in - 60) * 1000 });
    persist();
    return acc.idToken;
  } catch (e) {
    throw /TOKEN|USER_|INVALID/.test(e.code) ? fail('auth') : e;
  }
}

/* ---------- documentos ---------- */

async function doc(path, { method = 'GET', fields, query = '' } = {}) {
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents/users/${acc.uid}${path}${query}`;
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${await token()}`, ...(fields && { 'Content-Type': 'application/json' }) },
    body: fields && JSON.stringify({ fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, { stringValue: v }])) }),
  });
  if (res.status === 404) return null;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw fail(res.status === 401 ? 'auth' : String(json.error?.status || res.status));
  return json;
}

/* ---------- sincronizar ---------- */

const isBlank = (s) => !s.sessions.length && !s.books.length && s.owned.length <= freshState().owned.length && !s.photos.avatar;

async function adopt(remote) {
  const raw = JSON.parse(remote.fields.data.stringValue);
  const theirs = hydrate(raw);
  if (!theirs) throw fail('bad-remote');
  const photos = {};
  await Promise.all(Object.entries(raw.photoIndex || {}).map(async ([k, mark]) => {
    const mine = store.state.photos[k];
    if (mine && sig(mine) === mark) photos[k] = mine;
    else photos[k] = (await doc(`/photos/${k}`))?.fields.data.stringValue;
  }));
  theirs.photos = safePhotos(photos);

  const local = store.state;
  const owner = localStorage.getItem(OWNER);
  // Só junta quando este aparelho tem coisa própria desta mesma conta ainda não enviada.
  const mix = (!owner || owner === acc.uid) && !isBlank(local) && (acc.dirty || !acc.seen);
  const next = mix ? merge(local, theirs) : theirs;
  next.active = local.active;
  next.prefs.notify = local.prefs.notify;

  acc.sent = Object.fromEntries(Object.entries(theirs.photos).map(([k, v]) => [k, sig(v)]));
  acc.seen = remote.updateTime;
  acc.dirty = mix;
  persist();
  store.state = next;
  store.save();
  cloud.baseline();
  cloud.onAdopt();
}

async function push(remote) {
  const rev = acc.rev;
  const s = store.state;
  for (const [k, v] of Object.entries(s.photos)) {
    if (acc.sent[k] === sig(v)) continue;
    await doc(`/photos/${k}`, { method: 'PATCH', fields: { data: v } });
    acc.sent[k] = sig(v);
  }
  // A condição impede atropelar o que outro aparelho gravou agora há pouco.
  const query = remote ? `?currentDocument.updateTime=${encodeURIComponent(remote.updateTime)}` : '?currentDocument.exists=false';
  const saved = await doc('', { method: 'PATCH', fields: { data: JSON.stringify(payload(s)) }, query });
  for (const k of Object.keys(acc.sent).filter((x) => !s.photos[x])) {
    await doc(`/photos/${k}`, { method: 'DELETE' });
    delete acc.sent[k];
  }
  acc.seen = saved.updateTime;
  if (acc.rev === rev) acc.dirty = false;
}

async function run() {
  cloud.setStatus('sync');
  try {
    let remote = await doc('');
    if (remote && remote.updateTime !== acc.seen) await adopt(remote);
    const owner = localStorage.getItem(OWNER);
    if (!remote && owner && owner !== acc.uid) { // conta nova num aparelho com dados de outra
      store.state = Object.assign(freshState(), { onboarded: true });
      store.save();
      cloud.baseline();
      cloud.onAdopt();
    }
    if (!remote || acc.dirty) await push(remote);
    localStorage.setItem(OWNER, acc.uid);
    persist();
    cloud.setStatus('ok');
  } catch (e) {
    if (e.code === 'auth') cloud.signOut();
    else if (e.code === 'FAILED_PRECONDITION' || e.code === 'ALREADY_EXISTS') again = true;
    cloud.setStatus(navigator.onLine ? 'error' : 'offline');
  }
}

export const cloud = {
  onAdopt: () => {},
  onStatus: () => {},
  get ready() { return !!(FIREBASE.apiKey && FIREBASE.projectId); },
  get email() { return this.ready && acc ? acc.email : null; },
  get status() { return status; },
  setStatus(s) { status = s; this.onStatus(s); },

  baseline() { base = print(store.state); },

  // Chamado depois de cada ação: se algo mudou de verdade, marca e agenda o envio.
  changed() {
    const now = print(store.state);
    if (now === base) return;
    base = now;
    store.state.savedAt = Date.now();
    if (!acc) return;
    acc.dirty = true;
    acc.rev = (acc.rev || 0) + 1;
    persist();
    clearTimeout(timer);
    timer = setTimeout(() => this.sync(), 2500);
  },

  sync() {
    if (!this.email) return Promise.resolve();
    if (running) { again = true; return running; }
    running = run().finally(() => {
      running = null;
      if (again && acc) { again = false; clearTimeout(timer); timer = setTimeout(() => this.sync(), 800); }
    });
    return running;
  },

  async signIn(email, password, create) {
    const r = await identity(create ? 'signUp' : 'signInWithPassword', { email, password, returnSecureToken: true });
    acc = { uid: r.localId, email: r.email, idToken: r.idToken, refreshToken: r.refreshToken, exp: Date.now() + (r.expiresIn - 60) * 1000, seen: null, dirty: false, rev: 0, sent: {} };
    persist();
    await this.sync();
  },

  resetPassword: (email) => identity('sendOobCode', { requestType: 'PASSWORD_RESET', email }),

  signOut() {
    clearTimeout(timer);
    acc = null;
    persist();
  },

  // Apaga a conta e tudo que está guardado nela. O aparelho continua com os dados.
  async destroy() {
    clearTimeout(timer);
    await running;
    for (const k of Object.keys(acc.sent)) await doc(`/photos/${k}`, { method: 'DELETE' });
    await doc('', { method: 'DELETE' });
    await identity('delete', { idToken: await token() });
    localStorage.removeItem(OWNER);
    this.signOut();
  },
};

export const authMessage = (e) => ({
  EMAIL_EXISTS: 'Esse email já tem conta. Toque em "Já tenho conta".',
  INVALID_LOGIN_CREDENTIALS: 'Email ou senha não conferem.',
  INVALID_PASSWORD: 'Email ou senha não conferem.',
  EMAIL_NOT_FOUND: 'Email ou senha não conferem.',
  WEAK_PASSWORD: 'A senha precisa de pelo menos 6 caracteres.',
  INVALID_EMAIL: 'Confira o email.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Muitas tentativas. Espere um pouco.',
  OPERATION_NOT_ALLOWED: 'O login por email ainda não foi ligado no Firebase.',
  CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Saia, entre de novo e repita.',
}[e.code] || 'Não deu certo. Confira a internet e tente de novo.');
