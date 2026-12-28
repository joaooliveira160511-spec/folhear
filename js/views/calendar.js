import { dayStatus, dayKey, sessionsIn } from '../engine.js';
import { fromKey, monthOf, monthDays, shiftMonth, monthName, longDay, minutesLabel, WEEK_LETTERS } from '../dates.js';
import { ico } from '../art/index.js';
import { DAY_ART, DAY_TEXT } from './streak.js';

export const cal = { month: null, day: null };

export function calendarPanel(s) {
  const today = dayKey(), current = monthOf(today), first = monthOf(s.startDay);
  const m = (cal.month ||= current);
  const days = monthDays(m), lead = fromKey(days[0]).getDay();
  const states = days.map((k) => dayStatus(s, k));
  const lit = states.filter((x) => x === 'done' || x === 'today-done').length;
  const sel = cal.day && monthOf(cal.day) === m ? cal.day : m === current ? today : null;

  // Sempre seis semanas e uma linha de detalhe: o calendário não muda de altura e serve de medida.
  let detail = '<div class="cal-detail"><div><b>Toque em um dia</b><span>para ver a leitura</span></div></div>';
  if (sel) {
    const min = (s.days[sel]?.s || 0) / 60, trees = sessionsIn(s, [sel, sel]).filter((x) => x.ok).length;
    const st = dayStatus(s, sel);
    detail = `<div class="cal-detail">${DAY_ART[st] ? ico(DAY_ART[st], 40) : ''}<div><b>${longDay(sel)}</b><span>${
      st === 'ice' ? 'Salvo por um bloqueio' : min >= 1 ? `${minutesLabel(min)} de leitura${trees ? `, ${trees} ${trees === 1 ? 'árvore' : 'árvores'}` : ''}` : st === 'missed' ? 'A chama apagou' : st === 'today' ? 'Ainda dá tempo' : st === 'rest' ? 'Sem leitura, mas a semana segura a chama' : 'Sem leitura'
    }</span></div></div>`;
  }

  return `
  <div class="cal">
    <div class="cal-head">
      <button class="round" data-act="cal-month" data-id="-1" aria-label="Mês anterior" ${m <= first ? 'disabled' : ''}>${ico('g-left', 20)}</button>
      <h2>${monthName(m)} <small>${m.slice(0, 4)}</small></h2>
      <button class="round" data-act="cal-month" data-id="1" aria-label="Próximo mês" ${m >= current ? 'disabled' : ''}>${ico('g-right', 20)}</button>
    </div>
    <div class="cal-grid" role="grid" aria-label="${monthName(m)}: ${lit} ${lit === 1 ? 'dia aceso' : 'dias acesos'}">
      ${WEEK_LETTERS.map((d) => `<span class="cal-w" aria-hidden="true">${d}</span>`).join('')}
      ${'<i></i>'.repeat(lead)}
      ${days.map((k, i) => {
        const st = states[i], pos = lead + i, dark = (pos + Math.floor(pos / 7)) % 2;
        const inert = st === 'future' || st === 'before';
        return `<button class="cell ${st} ${dark ? 'alt' : ''} ${k === sel ? 'sel' : ''}" data-act="cal-day" data-id="${k}" ${inert ? 'disabled' : ''} aria-label="${longDay(k)}${DAY_TEXT[st] ? ', ' + DAY_TEXT[st] : ''}">
          ${DAY_ART[st] ? ico(DAY_ART[st], 30) : ''}<span>${i + 1}</span></button>`;
      }).join('')}
      ${'<b class="cell pad" aria-hidden="true"></b>'.repeat(42 - lead - days.length)}
    </div>
    ${detail}
  </div>`;
}

export const calendarActions = {
  'cal-month': (d) => { cal.month = shiftMonth(cal.month, Number(d.id)); cal.day = null; },
  'cal-day': (d) => { cal.day = d.id; },
};
