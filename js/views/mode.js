// Modo de jogo: diário ou semanal, e a meta de cada um.
import { store } from '../store.js';
import { MODES, DAILY_GOALS, RULES } from '../catalog.js';
import { setMode, changeWeekGoal, weekShare, weekPay, weekState, goalFor, dayKey } from '../engine.js';
import { minutesLabel } from '../dates.js';
import { ico } from '../art/index.js';
import { $, coin, plural, sheet, closeSheet, toast, confirmSheet } from '../dom.js';

const hoursText = (min) => `${min / 60} ${plural(min / 60, ['hora', 'horas'])}`;
const perDay = (min) => `cerca de ${minutesLabel(Math.round(min / 7))} por dia`;

/* ---------- peças ---------- */

export const modeCards = (mode, radio = false) => `<div class="modes" ${radio ? '' : 'role="group" aria-label="Modo de jogo"'}>${MODES.map((m) => {
  const body = `${ico(m.art, 44)}<b>${m.name}</b><span>${m.text}</span>`;
  return radio
    ? `<label class="mode"><input class="sr" type="radio" name="mode" value="${m.id}" ${m.id === mode ? 'checked' : ''}>${body}</label>`
    : `<button class="mode" data-act="play-mode" data-id="${m.id}" aria-pressed="${m.id === mode}">${body}</button>`;
}).join('')}</div>`;

export const hoursPick = (min) => `
  <div class="hours">
    <div class="hours-row">
      <button type="button" class="round" data-step="-1" aria-label="Menos 1 hora">${ico('g-minus', 22)}</button>
      <div class="hours-n" aria-hidden="true"><b></b><span></span></div>
      <button type="button" class="round" data-step="1" aria-label="Mais 1 hora">${ico('g-plus', 22)}</button>
    </div>
    <input class="hours-range" type="range" name="hours" min="${RULES.weekMinHours}" max="${RULES.weekMaxHours}" value="${min / 60}" aria-label="Horas por semana">
    <p class="hint" data-note></p>
  </div>`;

// `note(minutos)` escreve a linha de baixo a cada mudança.
export function mountHours(root, note = perDay) {
  const range = $('.hours-range', root), n = $('.hours-n', root);
  const show = () => {
    const h = Number(range.value);
    $('b', n).textContent = h;
    $('span', n).textContent = plural(h, ['hora', 'horas']);
    range.setAttribute('aria-valuetext', hoursText(h * 60));
    range.style.setProperty('--p', `${((h - range.min) / (range.max - range.min)) * 100}%`);
    $('[data-note]', root).innerHTML = note(h * 60);
  };
  range.addEventListener('input', show);
  root.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    range.value = Number(range.value) + Number(b.dataset.step);
    show();
  }));
  show();
}

// Linha da primeira semana, quando ela já começou.
export const firstWeekNote = (min) => {
  const today = dayKey(), share = weekShare(min, today);
  return `${perDay(min)}${share < min ? `<br>Esta semana já começou: até domingo são ${minutesLabel(share)}` : ''}`;
};

/* ---------- painel do perfil ---------- */

export function modePanel(s) {
  const goal = goalFor(s, dayKey());
  return `
  <section class="panel" aria-labelledby="h-mode">
    <h2 id="h-mode">Modo de jogo</h2>
    ${modeCards(s.mode)}
    ${s.nextMode ? '<p class="hint">O modo diário começa no domingo. Para continuar no semanal, toque nele.</p>' : ''}
    ${s.mode === 'semanal' ? `
    <h3>Meta semanal</h3>
    <div class="goal-now"><div><b>${hoursText(s.weekGoal)}</b><span>${perDay(s.weekGoal)}</span></div><button class="btn dark small" data-act="week-goal">Mudar</button></div>
    ${s.nextWeekGoal ? `<p class="hint">A partir de domingo: ${hoursText(s.nextWeekGoal.min)}</p>` : ''}` : `
    <h3>Meta diária, em minutos</h3>
    <div class="goals5" role="group" aria-label="Meta diária">${DAILY_GOALS.map((g) => `<button data-act="goal" data-id="${g.min}" aria-pressed="${g.min === goal}"><b>${g.min}</b><span>${g.name}</span></button>`).join('')}</div>
    ${s.nextGoal ? `<p class="hint">A partir de amanhã: ${s.nextGoal.min} min</p>` : ''}`}
  </section>`;
}

function weekGoalSheet(s, entering) {
  const w = weekState(s), free = w && w.from === dayKey() && !w.met; // semana que começou hoje ainda aceita baixar
  const when = (min) => {
    if (entering) return firstWeekNote(min);
    if (min === s.weekGoal) return perDay(min);
    return `${perDay(min)}<br>${w?.met || (min < s.weekGoal && !free) ? 'Começa no domingo' : 'Vale já, nesta semana'}`;
  };
  const from = entering ? dayKey() : w?.partial && !w.met ? w.from : null; // primeira semana, menor, paga pela parte dela
  const note = (min) => {
    const pay = weekPay(from ? weekShare(min, from) : min);
    return `${when(min)}<br>Prêmio ao fechar a semana:<span class="loot"><span>+${coin('leaves', pay.leaves, 24)}</span><span>+${coin('diamonds', pay.diamonds, 24)}</span></span>`;
  };
  sheet(`
    <h2>${entering ? 'Quantas horas por semana?' : 'Meta da semana'}</h2>
    ${entering ? '<p>De domingo a domingo. Cada dia com 10 minutos de leitura soma na ofensiva, e ela só acaba se a semana fechar sem a meta.</p>' : ''}
    <form class="form" data-form="week-goal">
      ${hoursPick((s.nextWeekGoal || { min: s.weekGoal }).min)}
      <button class="btn green">${entering ? 'Entrar no modo semanal' : 'Salvar meta'}</button>
      <button type="button" class="btn flat" data-close="">Cancelar</button>
    </form>`, { label: 'Meta da semana', onOpen: (d) => mountHours(d, note) });
}

export const modeActions = {
  'play-mode': (d, { state, commit }) => {
    if (d.id === state.mode) {
      if (setMode(state, d.id) !== 'stay') return false;
      toast(`Você continua no modo ${d.id}`, 'g-check');
      return;
    }
    if (d.id === 'semanal') {
      if (state.pact) toast('Com um pacto valendo, o modo não muda', 'pact');
      else weekGoalSheet(state, true);
      return false;
    }
    const w = weekState(state), now = !w || (w.from === dayKey() && !w.met);
    confirmSheet({
      title: 'Ir para o modo diário?',
      text: now ? `A meta de hoje passa a ser ${state.goal} minutos.` : 'Ele começa no domingo. Até lá, a meta desta semana continua valendo.',
      yes: 'Trocar de modo', no: 'Ficar no semanal',
    }).then((ok) => {
      if (!ok) return;
      const r = setMode(store.state, 'diario');
      commit();
      toast(r === 'now' ? 'Modo diário, valendo já' : 'O modo diário começa no domingo', 'flame');
    });
    return false;
  },
  'week-goal': (d, { state }) => { weekGoalSheet(state, false); return false; },
};

export const modeForms = {
  'week-goal': (f, { state }) => {
    const entering = state.mode !== 'semanal';
    const r = changeWeekGoal(state, Number(f.get('hours')) * 60);
    if (entering) setMode(state, 'semanal');
    closeSheet();
    if (entering) toast('Modo semanal valendo', 'tab-calendar');
    else if (r === 'now') toast('Meta nova, valendo já', 'flame');
    else if (r === 'sunday') toast('A meta nova começa no domingo', 'hourglass');
  },
};
