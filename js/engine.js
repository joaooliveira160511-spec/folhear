// Regras do Folhear. Funções que recebem o estado e o horário, sem tocar na tela.
import { dayKey, addDays, diffDays, nextMidnight, weekStart, weekDays, monthOf, monthDays, monthLength, fromKey } from './dates.js';
import { RULES, SPECIES, PACKS, ITEMS, FLAMES, AVATARS, FRAMES, BANNERS, STREAK_STAGES, JOURNEYS, PACTS, RANKS } from './catalog.js';

export const VERSION = 1;

export function freshState(now = Date.now()) {
  const today = dayKey(now);
  return {
    v: VERSION,
    startDay: today,
    lastSeen: today,
    onboarded: false,
    profile: { name: '', avatar: 'av-book', frame: 'madeira', banner: 'bn-forest', flame: 'classica' },
    owned: ['carvalho', 'classica', 'av-book', 'av-acorn', 'madeira', 'bn-forest'],
    leaves: 100,
    diamonds: 10,
    freezes: 1,
    boost: 0,
    goal: 45,
    nextGoal: null,
    bestStreak: 0,
    days: {},
    sessions: [],
    books: [],
    photos: {},
    removed: [],
    savedAt: 0,
    claimed: {},
    week: null,
    month: null,
    pact: null,
    pactsWon: 0,
    active: null,
    prefs: { minutes: 45, mode: 'timer', species: 'carvalho', book: null, strict: false, notify: false, alarm: true },
  };
}

// Só entram imagens geradas pelo próprio app (e capas de catálogo de quem já as tinha na estante).
const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const COVER = /^(https:\/\/covers\.openlibrary\.org\/b\/id\/\d+-[SML]\.jpg(\?default=false)?|https:\/\/is\d-ssl\.mzstatic\.com\/image\/thumb\/[\w\/.%-]+\/\d+x\d+bb\.(jpg|png|webp))$/;
export const safeCover = (url) => (COVER.test(url) ? url : '');
export const safePhotos = (map) => Object.fromEntries(Object.entries(map || {}).filter(([k, v]) => /^[\w-]+$/.test(k) && PHOTO.test(v)));

// Aceita um arquivo de cópia de segurança ou um salvo antigo e completa o que faltar.
export function hydrate(raw, now = Date.now()) {
  if (!raw || typeof raw !== 'object' || !raw.days || !Array.isArray(raw.sessions)) return null;
  const base = freshState(now);
  const s = { ...base, ...raw, v: VERSION };
  s.profile = { ...base.profile, ...raw.profile };
  s.prefs = { ...base.prefs, ...raw.prefs };
  s.owned = [...new Set([...base.owned, ...(Array.isArray(raw.owned) ? raw.owned : [])])];
  s.books = (Array.isArray(raw.books) ? raw.books : []).map((b) => ({ ...b, cover: safeCover(b.cover) }));
  s.photos = safePhotos(raw.photos);
  s.removed = Array.isArray(raw.removed) ? raw.removed : [];
  for (const n of ['leaves', 'diamonds', 'freezes', 'boost', 'bestStreak']) s[n] = Math.max(0, Math.floor(Number(s[n]) || 0));
  return s;
}

/* ---------- meta do dia ---------- */

export const goalFor = (s, k) => {
  const d = s.days[k];
  if (d?.goal) return d.goal;
  return s.nextGoal && k >= s.nextGoal.from ? s.nextGoal.min : s.goal;
};

// Subir a meta vale já. Baixar só vale amanhã, e nunca durante um pacto.
export function changeGoal(s, min, now = Date.now()) {
  const today = dayKey(now), current = goalFor(s, today);
  if (min === current) { s.nextGoal = null; return 'same'; }
  if (min < current) {
    if (s.pact) return 'pact';
    s.nextGoal = { min, from: addDays(today, 1) };
    return 'tomorrow';
  }
  s.goal = min;
  s.nextGoal = null;
  const d = s.days[today];
  if (d && d.st !== 'done') d.goal = min;
  return 'now';
}

/* ---------- ofensiva ---------- */

const isDone = (s, k) => s.days[k]?.st === 'done';
const isIce = (s, k) => s.days[k]?.st === 'ice';

// Dias cumpridos em sequência terminando em `k`. Dia congelado segura a corrente, mas não soma.
export function streakEndingAt(s, k) {
  let n = 0, d = k;
  while (isDone(s, d) || isIce(s, d)) {
    if (isDone(s, d)) n++;
    d = addDays(d, -1);
  }
  return n;
}

export function streak(s, now = Date.now()) {
  const today = dayKey(now);
  return streakEndingAt(s, isDone(s, today) ? today : addDays(today, -1));
}

export function streakStage(n) {
  let i = -1;
  STREAK_STAGES.forEach((st, j) => { if (n >= st.from) i = j; });
  return { index: i, stage: STREAK_STAGES[i] || null, next: STREAK_STAGES[i + 1] || null };
}

// 'done' | 'ice' | 'missed' | 'today' | 'today-done' | 'future' | 'before'
export function dayStatus(s, k, now = Date.now()) {
  const today = dayKey(now), st = s.days[k]?.st;
  if (k === today) return st === 'done' ? 'today-done' : 'today';
  if (k > today) return 'future';
  if (st) return st;
  return k < s.startDay ? 'before' : 'missed';
}

// Como o widget do celular deve estar hoje e nos próximos dias, caso o app não seja aberto.
export function widgetDays(s, count = 14, now = Date.now()) {
  const first = dayKey(now);
  return Array.from({ length: count }, (_, i) => {
    const day = addDays(first, i), at = fromKey(day).getTime();
    const c = structuredClone({ ...s, photos: {}, active: null });
    if (i) reconcile(c, at); // gasta bloqueios e perde a ofensiva como o app faria
    return { day, streak: streak(c, at), done: c.days[day]?.st === 'done', week: weekDays(day).map((k) => dayStatus(c, k, at)) };
  });
}

/* ---------- sessão ativa ---------- */

export function startSession(s, { mode, minutes, species, book, strict }, now = Date.now()) {
  if (s.active) return s.active;
  const min = Math.min(RULES.maxMinutes, Math.max(RULES.minMinutes, minutes));
  const reading = s.books.find((b) => b.id === book && !b.done);
  if (reading) reading.status = 'lendo';
  s.active = {
    id: now.toString(36),
    mode,
    plan: mode === 'livre' ? RULES.maxMinutes * 60 : min * 60,
    species: s.owned.includes(species) ? species : 'carvalho',
    book: reading ? book : null,
    strict: !!strict,
    segs: [[now, null]],
    hiddenAt: null,
  };
  return s.active;
}

const gapsMs = (segs) => segs.slice(1).reduce((t, seg, i) => t + (seg[0] - segs[i][1]), 0);
const readMs = (segs, now) => segs.reduce((t, [a, b]) => t + Math.max(0, (b ?? now) - a), 0);

// Fotografia da sessão. Também religa sozinha quando a pausa estoura o limite.
export function sessionState(s, now = Date.now()) {
  const a = s.active;
  if (!a) return null;
  const budget = RULES.pauseBudgetSec * 1000;
  let last = a.segs[a.segs.length - 1];
  let left = budget - gapsMs(a.segs);
  if (last[1] !== null && now - last[1] >= left) {
    a.segs.push([last[1] + left, null]);
    last = a.segs[a.segs.length - 1];
    left = 0;
  }
  const paused = last[1] !== null;
  const elapsed = Math.min(a.plan, readMs(a.segs, now) / 1000);
  return {
    paused,
    elapsed,
    remaining: a.plan - elapsed,
    progress: a.mode === 'livre' ? Math.min(1, elapsed / 3600) : elapsed / a.plan,
    complete: elapsed >= a.plan,
    pauseLeft: Math.max(0, (paused ? left - (now - last[1]) : left) / 1000),
  };
}

export function pauseSession(s, now = Date.now()) {
  const st = sessionState(s, now);
  if (!st || st.paused || st.complete || st.pauseLeft <= 0) return false;
  s.active.segs[s.active.segs.length - 1][1] = now;
  return true;
}

export function resumeSession(s, now = Date.now()) {
  const st = sessionState(s, now);
  if (!st || !st.paused) return false;
  s.active.segs.push([now, null]);
  return true;
}

// Foco total: devolve o instante em que a árvore secou, ou null.
// Durante a pausa pode sair; a tolerância só começa a contar quando a leitura volta.
export function strictBreak(s, now = Date.now()) {
  const a = s.active;
  if (!a?.strict || !a.hiddenAt) return null;
  const last = a.segs[a.segs.length - 1];
  const readingFrom = last[1] === null ? last[0] : last[1] + RULES.pauseBudgetSec * 1000 - gapsMs(a.segs);
  const limit = Math.max(a.hiddenAt, readingFrom) + RULES.strictLeaveSec * 1000;
  if (now <= limit) return null;
  return sessionState(s, limit).complete ? null : limit;
}

// Corta os trechos lidos no tempo planejado.
function clipSegs(a, now) {
  const out = [];
  let room = a.plan * 1000;
  for (const [x, y] of a.segs) {
    const end = Math.min(y ?? now, x + room);
    if (end > x) { out.push([x, end]); room -= end - x; }
    if (room <= 0) break;
  }
  return out;
}

function credit(s, segs) {
  const finished = [];
  for (let [a, b] of segs) {
    while (a < b) {
      const cut = Math.min(b, nextMidnight(a)), k = dayKey(a);
      const d = (s.days[k] ||= { s: 0 });
      d.goal ||= goalFor(s, k);
      d.s += (cut - a) / 1000;
      if (d.s + 0.5 >= d.goal * 60 && d.st !== 'done') { d.st = 'done'; finished.push(k); }
      a = cut;
    }
  }
  return finished;
}

export function leavesFor(min, { strict = false, boost = false } = {}) {
  const m = Math.floor(min);
  let n = m;
  for (const [at, plus] of RULES.longBonus) if (m >= at) { n += plus; break; }
  if (strict) n *= RULES.strictFactor;
  if (boost) n *= RULES.boostFactor;
  return Math.round(n);
}

// Encerra a sessão. `giveUp` seca a árvore; o tempo lido conta para o dia do mesmo jeito.
export function finishSession(s, { giveUp = false, now = Date.now() } = {}) {
  const a = s.active;
  if (!a) return null;
  const st = sessionState(s, now);
  const early = a.mode === 'livre' ? st.elapsed < RULES.minMinutes * 60 : !st.complete;
  if (early && st.elapsed < RULES.graceSec) { s.active = null; return { cancelled: true }; }

  const alive = !giveUp && !early;
  const segs = clipSegs(a, now);
  const sec = Math.round(segs.reduce((t, [x, y]) => t + (y - x), 0) / 1000);
  const before = streak(s, now);
  const finished = credit(s, segs);
  const session = { id: a.id, t: segs[0][0], e: segs[segs.length - 1][1], s: sec, sp: a.species, ok: alive, x: a.strict, b: a.book, m: a.mode };
  s.sessions.push(session);
  s.active = null;

  let leaves = 0;
  if (alive) {
    leaves = leavesFor(sec / 60, { strict: a.strict, boost: s.boost > 0 });
    if (s.boost > 0) s.boost--;
  }
  leaves += finished.length * RULES.dayLeaves;
  const diamonds = finished.length * RULES.dayDiamonds;
  s.leaves += leaves;
  s.diamonds += diamonds;

  const today = dayKey(now), n = streak(s, now);
  s.bestStreak = Math.max(s.bestStreak, n, ...finished.map((k) => streakEndingAt(s, k)));
  return {
    session, alive, leaves, diamonds, finished,
    dayDone: finished.includes(today) || (finished.length > 0 && n > before),
    streak: n,
    stageUp: streakStage(n).index > streakStage(before).index,
  };
}

/* ---------- virada do dia, da semana e do mês ---------- */

export function reconcile(s, now = Date.now()) {
  if (s.active) return [];
  const today = dayKey(now), events = [];

  if (s.lastSeen < today) {
    for (let k = s.lastSeen; k < today; k = addDays(k, 1)) {
      if (s.days[k]?.st) continue;
      const run = streakEndingAt(s, addDays(k, -1));
      if (!run) continue;
      if (s.freezes > 0) {
        s.freezes--;
        s.days[k] = { s: 0, goal: goalFor(s, k), ...s.days[k], st: 'ice' };
        events.push({ type: 'ice', day: k, streak: run });
      } else {
        events.push({ type: 'lost', day: k, streak: run });
      }
    }
    s.lastSeen = today;
  }
  if (s.nextGoal && s.nextGoal.from <= today) { s.goal = s.nextGoal.min; s.nextGoal = null; }

  const pact = pactState(s, now);
  if (pact?.lost) { events.push({ type: 'pact-lost', pact: s.pact }); s.pact = null; }
  else if (pact?.won) {
    s.diamonds += s.pact.prize;
    s.pactsWon++;
    events.push({ type: 'pact-won', pact: s.pact });
    s.pact = null;
  }

  // Recompensa cumprida e não resgatada nunca se perde: cai sozinha na virada.
  const wk = weekStart(today);
  if (!s.week || s.week.id !== wk) {
    if (s.week) {
      const got = weeklyChallenges(s).filter((c) => c.done && !c.claimed);
      const sum = got.reduce((t, c) => t + c.pay, 0);
      if (sum) { s.diamonds += sum; events.push({ type: 'week-paid', diamonds: sum }); }
    }
    s.week = { id: wk, goal: goalFor(s, today), claimed: [] };
  }
  const mo = monthOf(today);
  if (!s.month || s.month.id !== mo) {
    if (s.month) {
      const m = monthEpic(s);
      if (m.done && !m.claimed) { s.diamonds += m.pay; events.push({ type: 'month-paid', diamonds: m.pay }); }
    }
    const left = monthLength(mo) - Number(today.slice(8)) + 1;
    s.month = { id: mo, hours: Math.max(3, Math.ceil((goalFor(s, today) * left * 1.25) / 60)), from: today, claimed: false };
  }
  return events;
}

/* ---------- números ---------- */

export const totalHours = (s) => s.sessions.reduce((t, x) => t + x.s, 0) / 3600;
const secondsIn = (s, keys) => keys.reduce((t, k) => t + (s.days[k]?.s || 0), 0);

export function stats(s) {
  let run = 0, flawless = 0, trees = 0, long = 0, dawn = 0;
  for (const x of s.sessions) {
    if (!x.ok) { run = 0; continue; }
    trees++;
    flawless = Math.max(flawless, ++run);
    if (x.s >= 5400) long++;
    const h = new Date(x.t).getHours();
    if (h >= 4 && h < 7 && x.s >= 1800) dawn++;
  }
  const done = Object.keys(s.days).filter((k) => s.days[k].st === 'done').sort();
  const weeks = new Map(), months = new Map();
  for (const k of done) {
    const w = weekStart(k), m = monthOf(k);
    weeks.set(w, (weeks.get(w) || 0) + 1);
    months.set(m, (months.get(m) || 0) + 1);
  }
  return {
    streak: s.bestStreak,
    hours: Math.floor(totalHours(s)),
    trees, flawless, long, dawn,
    day: Math.floor(Math.max(0, ...Object.values(s.days).map((d) => d.s + 0.5)) / 3600),
    books: s.books.filter((b) => b.done).length,
    weeks: [...weeks.values()].filter((n) => n === 7).length,
    months: [...months].filter(([m, n]) => n === monthLength(m)).length,
  };
}

export function rank(s) {
  const h = totalHours(s);
  let i = 0;
  RANKS.forEach((r, j) => { if (h >= r.hours) i = j; });
  const next = RANKS[i + 1] || null;
  return { name: RANKS[i].name, next, hours: h, progress: next ? (h - RANKS[i].hours) / (next.hours - RANKS[i].hours) : 1 };
}

/* ---------- metas ---------- */

export function journeys(s) {
  const st = stats(s);
  return JOURNEYS.map((j) => {
    const value = st[j.id];
    const reached = j.at.filter((n) => value >= n).length;
    const claimed = s.claimed[j.id] || 0;
    const step = Math.min(claimed < reached ? claimed : reached, j.at.length - 1);
    return {
      ...j, value, reached, claimed,
      target: j.at[step],
      reward: j.pay[step],
      ready: claimed < reached,
      complete: claimed >= j.at.length,
      progress: Math.min(1, value / j.at[step]),
    };
  });
}

export function claimJourney(s, id) {
  const j = journeys(s).find((x) => x.id === id);
  if (!j?.ready) return 0;
  s.claimed[id] = j.claimed + 1;
  s.diamonds += j.reward;
  return j.reward;
}

const hash = (str) => {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
export const seeded = (str) => {
  let a = hash(str);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export function weeklyChallenges(s) {
  if (!s.week) return [];
  const days = weekDays(s.week.id), G = s.week.goal;
  const list = s.sessions.filter((x) => { const k = dayKey(x.t); return k >= days[0] && k <= days[6]; });
  const ok = list.filter((x) => x.ok);
  const secs = days.map((k) => s.days[k]?.s || 0);
  const hoursTarget = Math.ceil((G * 7 * 1.4) / 60);
  const peak = Math.max(3, Math.ceil((G * 3) / 60));
  let clean = 0;
  for (const x of list) clean = x.ok ? clean + 1 : 0;

  const pool = {
    full: { text: 'Cumpra a meta nos 7 dias', value: days.filter((k) => isDone(s, k)).length, target: 7, pay: 20 },
    long: { text: 'Faça 4 sessões de 90 minutos', value: ok.filter((x) => x.s >= 5400).length, target: 4, pay: 18 },
    double: { text: 'Dobre a meta do dia 4 vezes', value: secs.filter((x) => x + 0.5 >= G * 120).length, target: 4, pay: 18 },
    strict: { text: 'Plante 7 árvores em foco total', value: ok.filter((x) => x.x && x.s >= 1800).length, target: 7, pay: 16 },
    clean: { text: 'Plante 15 árvores sem secar nenhuma', value: clean, target: 15, pay: 18 },
    peak: { text: `Leia ${peak} horas num só dia`, value: Math.floor((Math.max(...secs) + 0.5) / 360) / 10, target: peak, pay: 16, unit: 'h' },
    dawn: { text: 'Leia antes das 7h em 4 dias', value: new Set(ok.filter((x) => { const h = new Date(x.t).getHours(); return h >= 4 && h < 7; }).map((x) => dayKey(x.t))).size, target: 4, pay: 18 },
  };
  const rnd = seeded('semana' + s.week.id);
  const ids = Object.keys(pool).map((id) => [rnd(), id]).sort((a, b) => a[0] - b[0]).slice(0, 2).map((x) => x[1]);
  const picked = [
    { id: 'hours', text: `Leia ${hoursTarget} horas nesta semana`, value: Math.floor(secs.reduce((a, b) => a + b, 0) / 360) / 10, target: hoursTarget, pay: 20, unit: 'h' },
    ...ids.map((id) => ({ id, ...pool[id] })),
  ];
  return picked.map((c) => ({ ...c, done: c.value >= c.target, claimed: s.week.claimed.includes(c.id), progress: Math.min(1, c.value / c.target) }));
}

export function claimWeekly(s, id) {
  const c = weeklyChallenges(s).find((x) => x.id === id);
  if (!c?.done || c.claimed) return 0;
  s.week.claimed.push(id);
  s.diamonds += c.pay;
  return c.pay;
}

export function monthEpic(s) {
  if (!s.month) return null;
  const hours = secondsIn(s, monthDays(s.month.id).filter((k) => k >= s.month.from)) / 3600;
  return { id: s.month.id, hours, target: s.month.hours, pay: 80, done: hours + 0.001 >= s.month.hours, claimed: s.month.claimed, progress: Math.min(1, hours / s.month.hours) };
}

export function claimMonth(s) {
  const m = monthEpic(s);
  if (!m?.done || m.claimed) return 0;
  s.month.claimed = true;
  s.diamonds += m.pay;
  return m.pay;
}

/* ---------- pacto ---------- */

export function sealPact(s, days, now = Date.now()) {
  const p = PACTS.find((x) => x.days === days);
  if (!p || s.pact) return 'busy';
  if (s.diamonds < p.stake) return 'poor';
  const today = dayKey(now);
  s.diamonds -= p.stake;
  s.pact = { ...p, start: isDone(s, today) ? addDays(today, 1) : today };
  return 'ok';
}

export function pactState(s, now = Date.now()) {
  if (!s.pact) return null;
  const today = dayKey(now);
  let kept = 0, lost = false;
  for (let i = 0; i < s.pact.days; i++) {
    const k = addDays(s.pact.start, i);
    if (k > today) break;
    if (isDone(s, k)) kept++;
    else if (k < today) { lost = true; break; }
  }
  return { ...s.pact, kept, lost, won: !lost && kept >= s.pact.days };
}

/* ---------- loja ---------- */

const GOODS = new Map([
  ...SPECIES.map((x) => [x.id, { ...x, slot: 'species' }]),
  ...FLAMES.map((x) => [x.id, { ...x, coin: 'diamonds', slot: 'flame' }]),
  ...AVATARS.map((x) => [x.id, { ...x, coin: 'diamonds', slot: 'avatar' }]),
  ...FRAMES.map((x) => [x.id, { ...x, coin: 'diamonds', slot: 'frame' }]),
  ...BANNERS.map((x) => [x.id, { ...x, coin: 'diamonds', slot: 'banner' }]),
]);
export const good = (id) => GOODS.get(id);

// 'ok' | 'poor' | 'full' | 'owned' | 'locked'
export function buy(s, id) {
  const pack = PACKS.find((p) => p.id === id);
  if (pack) {
    if (s.leaves < pack.price) return 'poor';
    s.leaves -= pack.price;
    s.diamonds += pack.diamonds;
    return 'ok';
  }
  const item = ITEMS[id] || GOODS.get(id);
  if (!item) return 'locked';
  if (id === 'freeze' && s.freezes >= RULES.maxFreezes) return 'full';
  if (id === 'boost' && s.boost > 0) return 'full';
  if (s.owned.includes(id)) return 'owned';
  if (item.hours && totalHours(s) < item.hours) return 'locked';
  if (s[item.coin] < item.price) return 'poor';
  s[item.coin] -= item.price;
  if (id === 'freeze') s.freezes++;
  else if (id === 'boost') s.boost = RULES.boostSessions;
  else s.owned.push(id);
  return 'ok';
}

export function equip(s, id) {
  const g = GOODS.get(id);
  if (!g || !s.owned.includes(id)) return false;
  if (g.slot === 'species') s.prefs.species = id;
  else s.profile[g.slot] = id;
  return true;
}

/* ---------- livros ---------- */

// Em que parte da estante o livro está: 'lendo', 'ler' ou 'fim'.
export function bookShelf(s, b) {
  if (b.done) return 'fim';
  if (b.status) return b.status === 'ler' ? 'ler' : 'lendo';
  // livro de antes da estante em partes: se já foi aberto, está sendo lido
  return b.page > 0 || s.prefs.book === b.id || s.sessions.some((x) => x.b === b.id) ? 'lendo' : 'ler';
}

export function moveBook(s, id, shelf, now = Date.now()) {
  const b = s.books.find((x) => x.id === id);
  if (!b) return false;
  if (shelf === 'fim') return finishBook(s, id, now);
  if (b.done) { b.done = null; b.page = 0; }
  b.status = shelf === 'ler' ? 'ler' : 'lendo';
  if (b.status === 'lendo') s.prefs.book = id;
  else if (s.prefs.book === id) s.prefs.book = null;
  return true;
}

export function addBook(s, { title, author = '', pages = 0, color = 'verde', cover = '', src = '', shelf = 'lendo' }, now = Date.now()) {
  const b = { id: 'b' + now.toString(36) + Math.random().toString(36).slice(2, 6), cover: safeCover(cover), src, title: title.trim().slice(0, 80), author: author.trim().slice(0, 60), pages: Math.min(20000, Math.max(0, Math.floor(pages) || 0)), page: 0, color, added: now, done: null, status: shelf === 'ler' ? 'ler' : 'lendo' };
  if (!b.title) return null;
  s.books.push(b);
  if (shelf === 'fim') { b.done = now; b.page = b.pages; }
  else if (shelf !== 'ler') s.prefs.book = b.id;
  return b;
}

export function removeBook(s, id) {
  s.books = s.books.filter((b) => b.id !== id);
  delete s.photos[id];
  s.removed.push(id);
  if (s.prefs.book === id) s.prefs.book = null;
}

export function setPage(s, id, page, now = Date.now()) {
  const b = s.books.find((x) => x.id === id);
  if (!b) return null;
  b.page = Math.max(0, Math.floor(page) || 0);
  if (b.pages) b.page = Math.min(b.page, b.pages);
  if (b.page > 0) b.status = 'lendo';
  if (b.pages && b.page >= b.pages) finishBook(s, id, now);
  return b;
}

export function finishBook(s, id, now = Date.now()) {
  const b = s.books.find((x) => x.id === id);
  if (!b || b.done) return false;
  b.done = now;
  if (b.pages) b.page = b.pages;
  if (s.prefs.book === id) s.prefs.book = null;
  return true;
}

/* ---------- juntar dois aparelhos ---------- */

// Nada de leitura se perde: sessões, dias, livros e compras somam. Saldos e ajustes vêm do mais recente.
export function merge(a, b) {
  const [newer, older] = (a.savedAt || 0) >= (b.savedAt || 0) ? [a, b] : [b, a];
  const out = structuredClone(newer);
  const byId = (list) => new Map(list.map((x) => [x.id, x]));

  out.sessions = [...new Map([...byId(older.sessions), ...byId(newer.sessions)]).values()].sort((x, y) => x.t - y.t);

  out.removed = [...new Set([...(older.removed || []), ...(newer.removed || [])])];
  const books = byId(older.books);
  for (const bk of newer.books) {
    const old = books.get(bk.id);
    books.set(bk.id, old ? { ...old, ...bk, page: Math.max(old.page, bk.page), done: bk.done || old.done } : bk);
  }
  out.books = [...books.values()].filter((bk) => !out.removed.includes(bk.id));
  out.photos = { ...older.photos, ...newer.photos };
  for (const id of out.removed) delete out.photos[id];

  out.owned = [...new Set([...older.owned, ...newer.owned])];
  for (const [k, v] of Object.entries(older.claimed)) out.claimed[k] = Math.max(v, out.claimed[k] || 0);
  out.bestStreak = Math.max(a.bestStreak, b.bestStreak);
  out.pactsWon = Math.max(a.pactsWon, b.pactsWon);
  out.startDay = a.startDay < b.startDay ? a.startDay : b.startDay;
  out.lastSeen = a.lastSeen > b.lastSeen ? a.lastSeen : b.lastSeen;
  out.onboarded = a.onboarded || b.onboarded;

  const read = {};
  for (const x of out.sessions) read[dayKey(x.t)] = (read[dayKey(x.t)] || 0) + x.s;
  for (const k of new Set([...Object.keys(a.days), ...Object.keys(b.days)])) {
    const x = newer.days[k], y = older.days[k];
    const d = { ...y, ...x, s: Math.max(x?.s || 0, y?.s || 0, read[k] || 0) };
    const done = x?.st === 'done' || y?.st === 'done' || (d.goal && d.s + 0.5 >= d.goal * 60);
    if (done) d.st = 'done';
    else if (x?.st === 'ice' || y?.st === 'ice') d.st = 'ice';
    out.days[k] = d;
  }

  if (older.week && out.week?.id === older.week.id) out.week.claimed = [...new Set([...older.week.claimed, ...out.week.claimed])];
  if (older.month && out.month?.id === older.month.id) out.month.claimed ||= older.month.claimed;
  return out;
}

/* ---------- floresta ---------- */

export function forestRange(period, k) {
  if (period === 'dia') return [k, k];
  if (period === 'semana') { const w = weekDays(k); return [w[0], w[6]]; }
  if (period === 'mes') { const m = monthOf(k); return [`${m}-01`, `${m}-${monthLength(m)}`]; }
  return [`${k.slice(0, 4)}-01-01`, `${k.slice(0, 4)}-12-31`];
}

export const sessionsIn = (s, [a, b]) => s.sessions.filter((x) => { const k = dayKey(x.t); return k >= a && k <= b; });
export { dayKey, addDays, diffDays, fromKey };
