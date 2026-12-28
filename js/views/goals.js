import { store } from '../store.js';
import { isWeekly, journeys, weeklyChallenges, monthEpic, pactState, claimJourney, claimWeekly, claimMonth, sealPact, dayKey } from '../engine.js';
import { JOURNEYS, PACTS, TIERS } from '../catalog.js';
import { diffDays, addDays, monthName, monthLength } from '../dates.js';
import { ico } from '../art/index.js';
import { weekMeter } from './streak.js';
import { bar, coin, dec, num, plural, sheet, toast, leafRain, confirmSheet } from '../dom.js';

const amount = (c) => (c.unit === 'h' ? `${dec(c.value)} / ${c.target} h` : `${num(Math.min(c.value, c.target))} / ${num(c.target)}`);
const claimBtn = (act, id, pay) => `<button class="btn gold small" data-act="${act}" data-id="${id}">Pegar ${coin('diamonds', pay, 20)}</button>`;

export function weeklyList(s) {
  return `<ul class="weekly">${weeklyChallenges(s).map((c) => `
    <li class="${c.claimed ? 'claimed' : ''}">
      <div class="row"><b>${c.text}</b>${c.claimed ? `<span class="have">${ico('g-check', 18)}</span>` : c.done ? claimBtn('claim-week', c.id, c.pay) : coin('diamonds', c.pay, 18)}</div>
      ${bar(c.progress, c.done ? 'fire' : '', c.text)}
      <small>${amount(c)}</small>
    </li>`).join('')}</ul>`;
}

export function pactCard(s) {
  const p = pactState(s);
  if (p) {
    const dots = p.days <= 30;
    return `<div class="pact on">
      ${ico('pact', 76)}
      <div class="grow"><h3>Pacto de ${p.days} dias</h3>
        ${dots ? `<div class="beads" aria-hidden="true">${Array.from({ length: p.days }, (_, i) => `<i class="${i < p.kept ? 'on' : ''}"></i>`).join('')}</div>` : bar(p.kept / p.days, 'fire', 'Pacto')}
        <div class="row"><span>${p.kept} de ${p.days}</span>${coin('diamonds', p.prize, 20)}</div>
      </div></div>`;
  }
  return `<div class="pact">
    ${ico('pact', 76)}
    <div class="grow"><h3>Selar um pacto</h3><p>Um dia sem cumprir a meta e o depósito é perdido. Bloqueio não vale.</p></div>
    <div class="pact-opts">${PACTS.map((x) => `
      <button class="stake" data-act="pact" data-id="${x.days}"><b>${x.days} dias</b><span>deposita ${coin('diamonds', x.stake, 16)}</span><span class="win">volta ${coin('diamonds', x.prize, 16)}</span></button>`).join('')}
    </div></div>`;
}

const medal = (j, size, tier = j.claimed) => `<span class="medal t${tier}">${ico(j.art, size)}</span>`;

function journeyCard(j) {
  return `<article class="journey ${j.ready ? 'ready' : ''}">
    <button class="journey-b" data-act="journey" data-id="${j.id}">
      ${medal(j, 84)}
      <b>${j.name}</b>
      <span>${j.complete ? TIERS[4] : `${num(j.value)} / ${num(j.target)}`}</span>
      <small>${plural(j.target, j.unit)}</small>
      ${bar(j.complete ? 1 : j.progress, j.ready || j.complete ? 'fire' : '', j.name)}
    </button>
    ${j.ready ? claimBtn('claim-journey', j.id, j.reward) : ''}
  </article>`;
}

export function goalsView(s) {
  const m = monthEpic(s), today = dayKey(), left = monthLength(m.id) - Number(today.slice(8)), wLeft = diffDays(today, addDays(s.week.id, 6));
  const list = journeys(s).sort((a, b) => b.ready - a.ready);
  return `
  <section class="epic" aria-label="Meta do mês">
    <div class="epic-art">${ico(m.done ? 'bd-months' : 'bd-day', 110, `medal ${m.done ? 't3' : 't1'}`)}</div>
    <div class="grow">
      <h1>${monthName(m.id)}: ${m.target} horas</h1>
      ${bar(m.progress, 'fire big', 'Meta do mês')}
      <div class="row"><span><b>${dec(m.hours)} h</b> lidas, ${left === 0 ? 'último dia' : `${left} ${left === 1 ? 'dia restante' : 'dias restantes'}`}</span>${m.claimed ? `<span class="have">${ico('g-check', 18)}</span>` : m.done ? claimBtn('claim-month', 'm', m.pay) : coin('diamonds', m.pay, 20)}</div>
    </div>
  </section>
  <section class="panel" aria-labelledby="h-week">
    <div class="head"><h2 id="h-week">Esta semana</h2><span>${wLeft === 0 ? 'acaba hoje' : `${wLeft} ${wLeft === 1 ? 'dia' : 'dias'}`}</span></div>
    ${isWeekly(s) ? weekMeter(s) : ''}
    ${weeklyList(s)}
  </section>
  ${isWeekly(s) ? '' : `<section class="panel" aria-label="Pacto">${pactCard(s)}</section>`}
  <section aria-labelledby="h-journeys">
    <h2 id="h-journeys" class="lone">Jornadas</h2>
    <div class="journeys">${list.map(journeyCard).join('')}</div>
  </section>`;
}

const paid = (n) => { if (n) { leafRain(18); toast(`Mais ${n} diamantes`, 'diamond'); } };

export const goalsActions = {
  'claim-week': (d, { state }) => paid(claimWeekly(state, d.id)),
  'claim-journey': (d, { state }) => paid(claimJourney(state, d.id)),
  'claim-month': (d, { state }) => paid(claimMonth(state)),
  journey: (d, { state }) => {
    const j = journeys(state).find((x) => x.id === d.id), base = JOURNEYS.find((x) => x.id === d.id);
    sheet(`
      <div class="sheet-art">${medal(j, 150, Math.max(1, j.claimed))}</div>
      <h2>${j.name}</h2>
      <ol class="tiers">${base.at.map((n, i) => `
        <li class="${j.value >= n ? 'hit' : ''}">${medal(j, 44, j.value >= n ? i + 1 : 0)}<span><b>${num(n)}</b> ${plural(n, j.unit)}</span>${i < j.claimed ? ico('g-check', 20) : coin('diamonds', base.pay[i], 18)}</li>`).join('')}
      </ol>
      <div class="sheet-btns"><button class="btn flat" data-close="">Fechar</button></div>`, { label: j.name });
    return false;
  },
  pact: (d, { state, commit }) => {
    const p = PACTS.find((x) => x.days === Number(d.id));
    if (state.diamonds < p.stake) { toast(`Faltam ${p.stake - state.diamonds} diamantes para esse pacto`, 'diamond'); return false; }
    confirmSheet({
      art: ico('pact', 140), title: `Pacto de ${p.days} dias`,
      text: `Cumpra a meta todos os dias. Falhou uma vez, os ${p.stake} diamantes se vão. Até o fim, você não pode baixar a meta.`,
      yes: 'Selar', no: 'Pensar melhor',
    }).then((ok) => { if (ok && sealPact(store.state, p.days) === 'ok') { commit(); toast('Pacto selado', 'pact'); } });
    return false;
  },
};
