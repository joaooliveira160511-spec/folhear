import { store, STORE_KEY } from './store.js';
import { reconcile, startSession, finishSession, sessionState, pauseSession, resumeSession, strictBreak, streak, weekState, setMode, changeWeekGoal, dayKey } from './engine.js';
import { SPECIES, FLAMES, DAILY_GOALS, RULES } from './catalog.js';
import { clock, minutesLabel, missing } from './dates.js';
import { mountArt, ico, art } from './art/index.js';
import { $, sheet, closeSheet, toast, coin, confirmSheet, leafRain, num } from './dom.js';
import { homeView, mountHome, tickLive, homeActions, ui } from './views/home.js';
import { shopActions, shop } from './views/shop.js';
import { calendarActions } from './views/calendar.js';
import { goalsView, goalsActions, weeklyList } from './views/goals.js';
import { forestView, forestActions, forest, plot } from './views/forest.js';
import { profileView, mountProfile, profileActions, profileForms } from './views/profile.js';
import { bookActions, bookForms, pageStep, hooks as bookHooks } from './views/books.js';
import { accountActions, authSheet, statusText, hooks as accountHooks } from './views/account.js';
import { cloud } from './cloud.js';
import { heroFlame, weekStrip, weekMeter } from './views/streak.js';
import { modeActions, modeForms, modeCards, hoursPick, mountHours, firstWeekNote } from './views/mode.js';
import { sessionsIn } from './engine.js';
import { setupPwa, keepAwake, notifyDone } from './pwa.js';
import { shelfView, mountShelf, shelfActions } from './views/shelf.js';
import { syncWidget } from './widget.js';
import * as alarm from './alarm.js';

const ROUTES = {
  ler: { name: 'Ler', art: 'nav-read', view: homeView, mount: mountHome },
  floresta: { name: 'Floresta', art: 'nav-forest', view: forestView },
  metas: { name: 'Metas', art: 'nav-goals', view: goalsView },
  perfil: { name: 'Perfil', art: 'nav-profile', view: profileView, mount: mountProfile },
  estante: { name: 'Estante', view: shelfView, mount: mountShelf, under: 'perfil' },
};
const route = () => (store.state.active ? 'ler' : ROUTES[location.hash.slice(1)] ? location.hash.slice(1) : 'ler');
let today = dayKey();

/* ---------- desenho da tela ---------- */

function chrome(s, r) {
  const lit = s.days[dayKey()]?.st === 'done' || weekState(s)?.met;
  $('#purse').innerHTML = `
    <button class="stat" data-act="open-tab" data-id="ofensiva" aria-label="Ofensiva: ${streak(s)} dias">${ico(lit ? 'flame' : streak(s) ? 'mini-today' : 'mini-out', 28)}<b>${streak(s)}</b></button>
    <button class="stat" data-act="open-shop" data-id="itens" aria-label="${s.leaves} folhas">${ico('leaf', 26)}<b>${num(s.leaves)}</b></button>
    <button class="stat" data-act="open-shop" data-id="diamantes" aria-label="${s.diamonds} diamantes">${ico('diamond', 26)}<b>${num(s.diamonds)}</b></button>`;
  $('#nav').innerHTML = Object.entries(ROUTES).filter(([, x]) => !x.under).map(([id, x]) =>
    `<a href="#${id}" ${id === (ROUTES[r].under || r) ? 'aria-current="page"' : ''}>${ico(x.art, 34)}<span>${x.name}</span></a>`).join('');
}

function rail(s) {
  const k = dayKey(), list = sessionsIn(s, [k, k]);
  return `
    <section class="panel"><div class="head"><h2>Esta semana</h2><a class="more" href="#metas">Metas</a></div>${weeklyList(s)}</section>
    <section class="panel"><div class="head"><h2>Floresta de hoje</h2><a class="more" href="#floresta">Abrir</a></div>${plot(list, 'dia' + k, { min: 4, label: `${list.length} árvores hoje` })}</section>`;
}

let lastRoute = '';

function render() {
  const s = store.state, r = route(), view = $('#view');
  const focus = document.activeElement?.closest?.('#view [data-act]')?.dataset;
  document.body.classList.toggle('reading', !!s.active);
  document.body.dataset.route = r;
  FLAMES.find((f) => f.id === s.profile.flame)?.c.forEach((c, i) => document.documentElement.style.setProperty(`--f${i + 1}`, c));
  chrome(s, r);
  document.body.style.minHeight = r === lastRoute && !s.active ? `${scrollY + innerHeight}px` : '';
  lastRoute = r;
  view.innerHTML = ROUTES[r].view(s);
  $('#rail').innerHTML = r === 'ler' && !s.active ? rail(s) : '';
  ROUTES[r].mount?.(view);
  if (focus) view.querySelector(`[data-act="${focus.act}"]${focus.id !== undefined ? `[data-id="${CSS.escape(focus.id)}"]` : ''}`)?.focus({ preventScroll: true });
  if (!s.active) document.title = r === 'ler' ? 'Folhear' : `${ROUTES[r].name} · Folhear`;
}

// Durante uma leitura: tela acesa quando precisa e o alarme já marcado.
function aids() {
  const s = store.state, a = s.active;
  keepAwake(!!a && (a.strict || (a.mode === 'timer' && s.prefs.alarm)));
  armAlarm();
}
function armAlarm() {
  const s = store.state;
  const st = s.active?.mode === 'timer' && s.prefs.alarm ? sessionState(s) : null;
  if (st && !st.paused && !st.complete) alarm.arm(st.remaining);
  else alarm.disarm();
}

function refresh() {
  aids();
  if (window.FolhearNative) syncWidget(store.state);
  store.save();
  if (store.saveFailed) toast('Sem espaço para salvar neste aparelho', 'g-info');
  render();
}

// Depois de uma ação da pessoa: salva, redesenha e manda para a conta se algo mudou.
function commit() {
  cloud.changed();
  refresh();
}

/* ---------- sessão ---------- */

function start() {
  const s = store.state, p = s.prefs;
  if (p.alarm) alarm.unlock(); // ainda dentro do toque em Começar
  startSession(s, { mode: p.mode, minutes: p.minutes, species: p.species, book: p.book, strict: p.strict });
  commit();
  scrollTo(0, 0);
}

function finish(opt = {}) {
  const r = finishSession(store.state, opt);
  if (!r) return;
  // Toca quando o tempo acaba; quem só volta bem depois vê o resultado em silêncio.
  const due = r.alive && r.session.m === 'timer' && store.state.prefs.alarm && Date.now() - r.session.e < 90_000;
  if (due) alarm.ring();
  else alarm.stop();
  closeSheet();
  const events = reconcile(store.state);
  commit();
  scrollTo(0, 0);
  if (r.cancelled) return toast('Cancelado a tempo, nada secou', 'seed');
  if (document.hidden && store.state.prefs.notify) notifyDone(r.alive ? 'Sua árvore cresceu' : 'A árvore secou', `${minutesLabel(r.session.s / 60)} de leitura`);
  showResult(r).then(() => showEvents(events));
}

async function showResult(r) {
  const s = store.state, sp = SPECIES.find((x) => x.id === r.session.sp), min = Math.max(1, r.session.s / 60);
  const book = s.books.find((b) => b.id === r.session.b && !b.done);
  await sheet(`
    <div class="sheet-art grow-in">${ico(r.alive ? r.session.sp : 'dead', 190)}${ico('mound', 190, 'under')}</div>
    <h2>${r.alive ? `${sp.name} na floresta` : 'Esta secou'}</h2>
    <p>${r.alive ? `${minutesLabel(min)} de leitura` : `Os ${minutesLabel(min)} lidos contam para o dia.`}</p>
    ${r.leaves || r.diamonds ? `<div class="loot">${r.leaves ? `<span>+${coin('leaves', r.leaves, 30)}</span>` : ''}${r.diamonds ? `<span>+${coin('diamonds', r.diamonds, 30)}</span>` : ''}</div>` : ''}
    ${book ? pageStep(book) : ''}
    <div class="sheet-btns"><button class="btn ${book ? 'flat' : 'green'}" data-close="">Continuar</button></div>`,
  { label: 'Sessão encerrada', onOpen: () => r.alive && leafRain(22) });
  if (r.dayDone) await sheet(`
    <div class="sheet-art">${heroFlame(r.streak, 210)}</div>
    <div class="big-n">${r.streak}</div>
    <h2>${r.streak === 1 ? 'dia de ofensiva' : 'dias de ofensiva'}</h2>
    ${r.stageUp ? '<p>Sua chama evoluiu.</p>' : ''}
    ${weekStrip(s, 36)}
    ${weekState(s) && !r.weekDone ? weekMeter(s) : ''}
    <div class="sheet-btns"><button class="btn green" data-close="">Continuar</button></div>`, { label: 'Ofensiva', cls: 'fire' });
  if (r.weekDone) await sheet(`
    <div class="sheet-art">${ico('bd-weeks', 160)}</div>
    <h2>Semana cumprida</h2>
    <p>A chama está garantida até domingo.</p>
    <div class="loot"><span>+${coin('leaves', r.weekDone.leaves, 30)}</span><span>+${coin('diamonds', r.weekDone.diamonds, 30)}</span></div>
    <div class="sheet-btns"><button class="btn green" data-close="">Continuar</button></div>`, { label: 'Semana cumprida', onOpen: () => leafRain(36) });
}

async function showEvents(events) {
  const ice = events.filter((e) => e.type === 'ice'), lost = events.find((e) => e.type === 'lost');
  const one = (img, title, text, btn = 'Continuar') => sheet(`
    <div class="sheet-art">${img}</div><h2>${title}</h2><p>${text}</p>
    <div class="sheet-btns"><button class="btn green" data-close="">${btn}</button></div>`, { label: title });
  if (ice.length && !lost) await one(ico('freeze', 150), 'Ofensiva salva', `${ice.length === 1 ? 'Um bloqueio segurou' : `${ice.length} bloqueios seguraram`} seus ${ice[0].streak} dias.`);
  if (lost) await one(art('hero-out', 190, 'hero-flame'), 'A chama apagou', `${lost.week ? `${missing(lost.short, true)} para fechar a semana. ` : ''}Foram ${lost.streak} ${lost.streak === 1 ? 'dia' : 'dias'}. A brasa ainda está quente.`, 'Reacender');
  for (const e of events) {
    if (e.type === 'pact-won') { await sheet(`<div class="sheet-art">${ico('pact', 150)}</div><h2>Pacto cumprido</h2><p>${e.pact.days} dias sem falhar.</p><div class="loot"><span>+${coin('diamonds', e.pact.prize, 30)}</span></div><div class="sheet-btns"><button class="btn green" data-close="">Continuar</button></div>`, { label: 'Pacto cumprido', onOpen: () => leafRain(36) }); }
    if (e.type === 'pact-lost') await one(ico('pact', 150, 'faded'), 'Pacto quebrado', `Os ${e.pact.stake} diamantes do depósito se foram.`);
    if (e.type === 'week-paid' || e.type === 'month-paid') toast(`Metas cumpridas: mais ${e.diamonds} diamantes`, 'diamond');
  }
}

// Virada de dia: não é ação de ninguém, então não vai para a conta sozinha.
function turn() {
  if (store.state.active) return render();
  const events = reconcile(store.state);
  today = dayKey();
  cloud.baseline();
  refresh();
  if (events.length) showEvents(events);
}

// Coloca tudo em dia ao abrir, ao voltar para o app e na virada da meia-noite.
async function settle() {
  const s = store.state;
  if (s.active) {
    const broke = strictBreak(s);
    if (broke) return finish({ giveUp: true, now: broke });
    s.active.hiddenAt = null;
    if (sessionState(s).complete) return finish();
    refresh();
    cloud.sync();
    return;
  }
  today = dayKey();
  // Com conta, busca o outro aparelho antes de julgar se a chama apagou.
  if (cloud.email && navigator.onLine) {
    render();
    await Promise.race([cloud.sync(), new Promise((ok) => setTimeout(ok, 5000))]);
  }
  turn();
}

function tick() {
  const s = store.state;
  if (s.active) {
    if (document.hidden) { const broke = strictBreak(s); if (broke) return finish({ giveUp: true, now: broke }); }
    const st = sessionState(s);
    if (st.complete) return finish();
    if (tickLive($('#view'))) { render(); armAlarm(); }
    document.title = `${clock(s.active.mode === 'livre' ? st.elapsed : st.remaining)} · Folhear`;
  } else if (dayKey() !== today) settle();
}

/* ---------- primeira vez ---------- */

async function welcome() {
  await sheet(`
    <div class="sheet-art">${ico('sapling', 96)}</div>
    <h2>Como você quer jogar?</h2>
    <form class="form" data-form="welcome" data-mode="diario">
      ${modeCards('diario', true)}
      <fieldset class="only-diario"><legend>Minutos por dia</legend>
        <div class="goal-list">${DAILY_GOALS.map((g) => `<label class="goal-opt"><input class="sr" type="radio" name="goal" value="${g.min}" ${g.min === 45 ? 'checked' : ''}><b>${g.min}</b><span>${g.name}</span></label>`).join('')}</div>
      </fieldset>
      <fieldset class="only-semanal"><legend>Horas por semana</legend>${hoursPick(store.state.weekGoal)}</fieldset>
      <label>Seu nome<input name="name" maxlength="24" autocomplete="nickname"></label>
      <button class="btn green">Começar</button>
      ${cloud.ready ? '<button type="button" class="btn dark" data-signup>Cadastrar email</button><button type="button" class="btn flat" data-have-account>Já tenho conta</button>' : ''}
    </form>`, {
    label: 'Boas-vindas',
    cls: 'welcome',
    onOpen: (d) => {
      const form = $('form', d);
      form.addEventListener('change', () => { form.dataset.mode = form.elements.mode.value; });
      mountHours(d, firstWeekNote);
      document.activeElement.blur(); // abre sem nenhum cartão contornado
      $('[data-signup]', d)?.addEventListener('click', () => authSheet({ over: true, create: true }));
      $('[data-have-account]', d)?.addEventListener('click', () => authSheet({ over: true }));
    },
  });
  if (!store.state.onboarded) { store.state.onboarded = true; commit(); }
}

const forms = {
  ...profileForms,
  ...bookForms,
  ...modeForms,
  welcome: (f, { state }) => {
    state.goal = Number(f.get('goal')) || 45;
    if (f.get('mode') === 'semanal') {
      changeWeekGoal(state, Number(f.get('hours')) * 60);
      setMode(state, 'semanal');
    }
    state.profile.name = String(f.get('name')).trim().slice(0, 24);
    state.onboarded = true;
    state.week = state.month = null; // metas da semana e do mês nascem do tamanho da meta escolhida
    reconcile(state);
    closeSheet();
  },
};

/* ---------- ações ---------- */

const jump = (hash, sel) => {
  if (location.hash.slice(1) !== hash) location.hash = hash; else render();
  requestAnimationFrame(() => requestAnimationFrame(() => $(sel)?.scrollIntoView({ behavior: 'smooth', block: 'start' })));
  return false;
};

const actions = {
  ...homeActions, ...shopActions, ...calendarActions, ...goalsActions, ...forestActions, ...profileActions, ...bookActions, ...shelfActions, ...modeActions, ...accountActions,
  start: () => { start(); return false; },
  pause: (d, { state }) => { sessionState(state).paused ? resumeSession(state) : pauseSession(state); },
  'finish-free': (d, { state }) => {
    if (sessionState(state).elapsed >= RULES.minMinutes * 60) { finish(); return false; }
    return actions['give-up'](d, { state });
  },
  'give-up': (d, { state }) => {
    if (sessionState(state).elapsed < RULES.graceSec) { finish({ giveUp: true }); return false; }
    confirmSheet({ art: ico('dead', 140), title: 'Deixar secar?', text: 'A árvore morta fica na sua floresta.', yes: 'Desistir', no: 'Continuar lendo', danger: true })
      .then((ok) => ok && store.state.active && finish({ giveUp: true }));
    return false;
  },
  go: (d) => { location.hash = d.id; return false; },
  'open-tab': (d) => { ui.tab = d.id; return jump('ler', '.seq'); },
  'open-shop': (d) => { ui.tab = 'loja'; shop.shelf = d.id; return jump('ler', '.seq'); },
  'go-seeds': () => { closeSheet(); ui.tab = 'loja'; shop.shelf = 'sementes'; return jump('ler', '.seq'); },
  dress: () => { ui.tab = 'loja'; shop.shelf = 'perfil'; return jump('ler', '.seq'); },
  species: (d, { state }) => {
    if (!state.owned.includes(d.id)) return actions.buy(d, ctx);
    state.prefs.species = d.id;
    toast(`Próxima árvore: ${SPECIES.find((x) => x.id === d.id).name}`, d.id);
  },
};

const ctx = { get state() { return store.state; }, commit, root: null };
const run = (fn, ...args) => {
  const out = fn(...args, ctx);
  if (out !== false && !(out instanceof Promise)) commit();
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled && actions[b.dataset.act]) run(actions[b.dataset.act], b.dataset);
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  const fn = forms[f.dataset.form];
  if (fn) { fn(new FormData(f), ctx, f); commit(); }
});

addEventListener('hashchange', () => {
  forest.at = null;
  render();
  scrollTo(0, 0);
});
document.addEventListener('visibilitychange', () => {
  const a = store.state.active;
  if (document.hidden) { if (a) { a.hiddenAt = Date.now(); store.save(); } cloud.sync(); } else settle();
});
addEventListener('pagehide', () => {
  const a = store.state.active;
  if (a && !a.hiddenAt) { a.hiddenAt = Date.now(); store.save(); }
});
addEventListener('online', () => cloud.sync());
// Qualquer toque cala o alarme. Depois de recarregar a página, o primeiro toque religa o som.
const touched = (e) => {
  if (e.type === 'keydown' && alarm.ringing()) return alarm.stop();
  if (store.state.active && store.state.prefs.alarm && !alarm.ready()) { alarm.unlock(); armAlarm(); }
};
addEventListener('pointerdown', () => { if (alarm.ringing()) alarm.stop(); }, true);
addEventListener('pointerup', touched, true);
addEventListener('keydown', touched, true);
addEventListener('storage', (e) => { if (e.key === STORE_KEY) { store.reload(); render(); } });

/* ---------- partida ---------- */

bookHooks.commit = commit;
accountHooks.changed = () => refresh();
cloud.baseline();
// Chegaram dados de outro aparelho.
cloud.onAdopt = () => {
  if (store.state.onboarded) document.querySelector('dialog.welcome')?.close();
  turn();
};
cloud.onStatus = () => {
  const el = $('[data-sync]');
  if (el) el.textContent = statusText();
};

mountArt();
$('#logo').innerHTML = `<img src="icons/icon.svg?v=2" alt="" width="34" height="34"><span>Folhear</span>`;
setupPwa();
// A abertura verde sai quando a tela já está desenhada e as letras chegaram.
function hideSplash() {
  const splash = $('#splash');
  if (!splash) return;
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  Promise.all([wait(450), Promise.race([document.fonts.ready, wait(1500)])]).then(() => {
    splash.classList.add('out');
    document.querySelector('meta[name="theme-color"]').content = '#1E201B';
    setTimeout(() => splash.remove(), 400);
  });
}

const ready = settle();
hideSplash();
ready.then(() => { if (!store.state.onboarded) welcome(); });
setInterval(tick, 250);
