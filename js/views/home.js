import { store } from '../store.js';
import { SPECIES, RULES } from '../catalog.js';
import { sessionState } from '../engine.js';
import { minutesLabel } from '../dates.js';
import { ico } from '../art/index.js';
import { $, esc, sheet, closeSheet } from '../dom.js';
import { gauge, paintGauge, paintPlant, bindDial, growth, digits, minutesToP } from './gauge.js';
import { streakPanel } from './streak.js';
import { calendarPanel } from './calendar.js';
import { shopPanel } from './shop.js';
import { coverView } from './books.js';

const speciesName = (id) => SPECIES.find((x) => x.id === id)?.name || '';
const TABS = [
  { id: 'ofensiva', name: 'Ofensiva', art: 'flame', draw: streakPanel },
  { id: 'calendario', name: 'Calendário', art: 'tab-calendar', draw: calendarPanel },
  { id: 'loja', name: 'Loja', art: 'tab-shop', draw: shopPanel },
];
export const ui = { tab: 'ofensiva' };

/* ---------- antes de ler ---------- */

function setup(s) {
  const p = s.prefs, free = p.mode === 'livre';
  const book = s.books.find((b) => b.id === p.book && !b.done);
  return `
  <section class="timer" aria-label="Cronômetro de leitura">
    <div class="seg" role="group" aria-label="Modo">
      <button data-act="mode" data-id="timer" aria-pressed="${!free}">Timer</button>
      <button data-act="mode" data-id="livre" aria-pressed="${free}">Livre</button>
    </div>
    <div class="dial ${free ? 'free' : ''}">
      ${free ? '' : `<input class="sr dial-range" type="range" min="${RULES.minMinutes}" max="${RULES.maxMinutes}" step="${RULES.stepMinutes}" value="${p.minutes}" aria-label="Minutos de leitura" aria-valuetext="${minutesLabel(p.minutes)}">`}
      ${gauge({ p: free ? 0 : minutesToP(p.minutes), species: p.species, live: free })}
      <button class="plant-pick" data-act="pick-species" aria-label="Trocar árvore. Agora: ${esc(speciesName(p.species))}"></button>
      <div class="clock-row">
        ${free ? '' : `<button class="round" data-act="step" data-id="-1" aria-label="Menos 5 minutos">${ico('g-minus', 22)}</button>`}
        <div class="clock" aria-hidden="true">${digits(free ? 0 : p.minutes * 60)}</div>
        ${free ? '' : `<button class="round" data-act="step" data-id="1" aria-label="Mais 5 minutos">${ico('g-plus', 22)}</button>`}
      </div>
    </div>
    <div class="chips">
      <button class="chip" data-act="pick-species">${ico(p.species, 40)}<span>${esc(speciesName(p.species))}</span></button>
      <button class="chip" data-act="pick-book">${book ? coverView(book, 27) : ico('book', 36)}<span>${book ? esc(book.title) : 'Livro'}</span></button>
      <button class="chip" data-act="strict" aria-pressed="${p.strict}">${ico('dome', 38)}<span>Foco total</span></button>
    </div>
    <p class="hint" ${p.strict ? '' : 'hidden'}>Sair do app por ${RULES.strictLeaveSec} segundos seca a árvore. Rende 50% mais folhas.</p>
    <button class="btn green big" data-act="start">Plantar e ler</button>
  </section>`;
}

/* ---------- lendo ---------- */

function live(s) {
  const a = s.active, st = sessionState(s), free = a.mode === 'livre';
  const book = s.books.find((b) => b.id === a.book);
  return `
  <section class="timer live ${st.paused ? 'paused' : ''}" aria-label="Lendo agora">
    <h1 class="live-title">${book ? esc(book.title) : 'Boa leitura'}</h1>
    <div class="dial">
      ${gauge({ p: st.progress, species: a.species, live: true, livePlant: growth(st.progress, a.species) })}
      <div class="clock-row"><div class="clock" role="timer">${digits(free ? st.elapsed : st.remaining)}</div></div>
    </div>
    <p class="live-note" data-note>${liveNote(s, st)}</p>
    <div class="live-btns">
      ${free
        ? `<button class="btn green big" data-act="finish-free">${st.elapsed >= RULES.minMinutes * 60 ? 'Concluir' : 'Encerrar'}</button>`
        : ''}
      <button class="btn dark big" data-act="pause" ${st.pauseLeft <= 0 && !st.paused ? 'disabled' : ''}>${ico(st.paused ? 'g-play' : 'g-pause', 22)}${st.paused ? 'Voltar' : 'Pausar'}</button>
      ${free ? '' : `<button class="btn ghost" data-act="give-up">Desistir</button>`}
    </div>
  </section>`;
}

const mmss = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
function liveNote(s, st) {
  if (st.paused) return `Pausa: ${mmss(st.pauseLeft)}`;
  if (s.active.mode === 'livre' && st.elapsed < RULES.minMinutes * 60) return `Vinga a partir de ${RULES.minMinutes} minutos`;
  if (s.active.strict) return 'Foco total: fique no app';
  return esc(speciesName(s.active.species));
}

let shown = {};
export function tickLive(root) {
  const s = store.state, st = sessionState(s);
  if (!st) return;
  const free = s.active.mode === 'livre';
  const sec = Math.ceil(free ? st.elapsed : st.remaining);
  const flip = shown.id !== s.active.id || shown.paused !== st.paused || (free && (shown.sec < 600) !== (sec < 600));
  if (flip) { shown = { id: s.active.id, paused: st.paused, sec }; return true; }
  if (shown.sec !== sec) {
    shown.sec = sec;
    const c = $('.clock', root);
    if (c) c.innerHTML = digits(sec);
    paintGauge(root, st.progress);
    paintPlant(root, growth(st.progress, s.active.species));
  }
  const note = $('[data-note]', root);
  if (note && note.innerHTML !== liveNote(s, st)) note.innerHTML = liveNote(s, st);
  return false;
}

/* ---------- tela ---------- */

export function homeView(s) {
  if (s.active) return live(s);
  const tab = TABS.find((t) => t.id === ui.tab);
  return `
    ${setup(s)}
    <section class="panel seq" aria-label="Sequência">
      <div class="tabs" role="tablist">
        ${TABS.map((t) => `<button role="tab" id="tab-${t.id}" aria-controls="tabpanel" aria-selected="${t.id === tab.id}" data-act="tab" data-id="${t.id}">${ico(t.art, 28)}<span>${t.name}</span></button>`).join('')}
      </div>
      <div class="tabpanel" role="tabpanel" id="tabpanel" aria-labelledby="tab-${tab.id}">
        <div>${tab.draw(s)}</div>
        ${tab.id === 'calendario' ? '' : `<div class="tab-size" aria-hidden="true" inert>${calendarPanel(s)}</div>`}
      </div>
    </section>`;
}

let setMinutes = () => {};

export function mountHome(root) {
  const s = store.state;
  if (s.active) return;
  const range = $('.dial-range', root);
  if (!range) return;
  const set = (m) => {
    if (s.prefs.minutes === m) return;
    s.prefs.minutes = m;
    range.value = m;
    range.setAttribute('aria-valuetext', minutesLabel(m));
    paintGauge(root, minutesToP(m));
    $('.clock', root).innerHTML = digits(m * 60);
    store.save();
  };
  bindDial(root, () => s.prefs.minutes, set);
  range.addEventListener('input', () => set(Number(range.value)));
  setMinutes = set;
}

/* ---------- escolher árvore e livro ---------- */

export function speciesSheet(s) {
  const mine = SPECIES.filter((x) => s.owned.includes(x.id));
  return sheet(`
    <h2>Qual árvore?</h2>
    <div class="pick-grid">
      ${mine.map((x) => `<button class="pick" data-act="set-species" data-id="${x.id}" aria-pressed="${x.id === s.prefs.species}">${ico(x.id, 84)}<b>${x.name}</b></button>`).join('')}
      ${mine.length < SPECIES.length ? `<button class="pick more" data-act="go-seeds">${ico('g-plus', 34)}<b>Mais sementes</b></button>` : ''}
    </div>`, { label: 'Escolher árvore', cls: 'wide' });
}

export const homeActions = {
  mode: (d, { state }) => { state.prefs.mode = d.id; },
  step: (d, { state }) => {
    setMinutes(Math.min(RULES.maxMinutes, Math.max(RULES.minMinutes, state.prefs.minutes + Number(d.id) * RULES.stepMinutes)));
    return false;
  },
  strict: (d, { state }) => { state.prefs.strict = !state.prefs.strict; },
  tab: (d) => { ui.tab = d.id; },
  'pick-species': (d, { state }) => { speciesSheet(state); return false; },
  'set-species': (d, { state }) => { state.prefs.species = d.id; closeSheet(); },
};
