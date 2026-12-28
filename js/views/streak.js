import { streak, streakStage, dayStatus, goalFor, weekState, dayKey } from '../engine.js';
import { weekDays, WEEK_LETTERS, WEEK_NAMES, minutesLabel, missing } from '../dates.js';
import { ico, art } from '../art/index.js';
import { bar } from '../dom.js';

export const DAY_ART = { done: 'mini-done', ice: 'mini-ice', rest: 'mini-rest', missed: 'mini-out', today: 'mini-today', 'today-done': 'mini-today-done' };
export const DAY_TEXT = { done: 'cumprido', ice: 'salvo por bloqueio', rest: 'sem leitura, chama acesa', missed: 'perdido', today: 'hoje, falta cumprir', 'today-done': 'hoje, cumprido', future: '', before: '' };

export function weekStrip(s, size = 34) {
  return `<ol class="week">${weekDays(dayKey()).map((k, i) => {
    const st = dayStatus(s, k);
    return `<li class="${st}"><span aria-hidden="true">${WEEK_LETTERS[i]}</span><span class="sr">${WEEK_NAMES[i]}: ${DAY_TEXT[st] || 'sem registro'}</span>${DAY_ART[st] ? ico(DAY_ART[st], size) : '<i class="dot"></i>'}</li>`;
  }).join('')}</ol>`;
}

export function heroFlame(n, size) {
  const { stage } = streakStage(n);
  return art(stage ? stage.art : 'hero-out', size, 'hero-flame');
}

export function weekMeter(s) {
  const w = weekState(s);
  return `<div class="day-meter ${w.met ? 'ok' : ''}">
    <div class="row"><b>${w.met ? 'Semana garantida' : missing(w.left)}</b><span>${minutesLabel(w.read + 0.01)} / ${minutesLabel(w.goal)}</span></div>
    ${bar(w.progress, w.met ? 'fire' : '', 'Meta da semana')}
    <p>${w.met ? 'A próxima começa no domingo' : w.daysLeft === 1 ? 'Acaba hoje, à meia-noite' : `${w.daysLeft} dias até domingo`}</p>
  </div>`;
}

export function todayMeter(s) {
  if (weekState(s)) return weekMeter(s);
  const k = dayKey(), goal = goalFor(s, k), min = Math.floor((s.days[k]?.s || 0) / 60 + 0.01);
  const done = s.days[k]?.st === 'done';
  return `<div class="day-meter ${done ? 'ok' : ''}">
    <div class="row"><b>${done ? 'Hoje está garantido' : missing(Math.max(1, goal - min))}</b><span>${min} / ${goal} min</span></div>
    ${bar(Math.min(1, min / goal), done ? 'fire' : '', 'Meta de hoje')}
  </div>`;
}

export function streakPanel(s) {
  const n = streak(s), { next } = streakStage(n), done = s.days[dayKey()]?.st === 'done' || weekState(s)?.met;
  return `
  <div class="streak">
    <div class="streak-top ${n && !done ? 'waiting' : ''}">
      ${heroFlame(n, 168)}
      <div class="streak-num">
        <strong>${n}</strong>
        <span>${n === 1 ? 'dia de ofensiva' : 'dias de ofensiva'}</span>
        ${next ? `<em>${next.name} em ${next.from - n} ${next.from - n === 1 ? 'dia' : 'dias'}</em>` : '<em>Chama máxima</em>'}
      </div>
    </div>
    ${weekStrip(s)}
    ${todayMeter(s)}
    <div class="mini-stats">
      <div>${ico('freeze', 34)}<b>${s.freezes}</b><span>${s.freezes === 1 ? 'bloqueio' : 'bloqueios'}</span></div>
      <div>${ico('trophy', 34)}<b>${s.bestStreak}</b><span>recorde</span></div>
    </div>
  </div>`;
}
