import { forestRange, sessionsIn, seeded, dayKey, addDays, totalHours } from '../engine.js';
import { SPECIES } from '../catalog.js';
import { monthOf, monthName, shiftMonth, shortDay, longDay, minutesLabel } from '../dates.js';
import { ico } from '../art/index.js';
import { esc, sheet, num } from '../dom.js';

export const forest = { period: 'semana', at: null };
const PERIODS = [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']];
const W = 88, H = 44;

const sizeOf = (sec) => 0.62 + Math.min(1, sec / 7200) * 0.42;

// Tabuleiro isométrico xadrez. Cada sessão ocupa uma casa sorteada, sempre a mesma para o mesmo período.
export function plot(list, seed, { min = 5, interactive = true, label = 'Floresta' } = {}) {
  const n = Math.max(min, Math.ceil(Math.sqrt(list.length * 1.35)));
  const rnd = seeded('mata' + seed);
  const cells = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) cells.push([i, j]);
  for (let i = cells.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [cells[i], cells[k]] = [cells[k], cells[i]]; }

  const px = (i, j) => (i - j) * (W / 2), py = (i, j) => (i + j) * (H / 2);
  const half = (n * W) / 2, deep = 20;
  const tiles = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = px(i, j), y = py(i, j);
    tiles.push(`<path class="${(i + j) % 2 ? 'ta' : 'tb'}" d="M${x} ${y}l${W / 2} ${H / 2}l${-W / 2} ${H / 2}l${-W / 2} ${-H / 2}z"/>`);
  }
  const bottom = n * H, mid = (n * H) / 2;
  const soil = `
    <path class="s1" d="M${-half} ${mid}L0 ${bottom}V${bottom + deep}L${-half} ${mid + deep}z"/>
    <path class="s2" d="M${half} ${mid}L0 ${bottom}V${bottom + deep}L${half} ${mid + deep}z"/>
    <path class="s3" d="M${-half} ${mid}L0 ${bottom}V${bottom + 7}L${-half} ${mid + 7}z"/>
    <path class="s4" d="M${half} ${mid}L0 ${bottom}V${bottom + 7}L${half} ${mid + 7}z"/>`;

  const things = list.map((x, idx) => ({ x, c: cells[idx] }));
  const tufts = cells.slice(list.length, list.length + Math.ceil(n * 0.9)).map((c, i) => ({ tuft: i % 3, c }));
  const order = [...things, ...tufts].sort((a, b) => a.c[0] + a.c[1] - b.c[0] - b.c[1] || a.c[0] - b.c[0]);
  const last = list[list.length - 1]?.id;
  const objects = order.map(({ x, c, tuft }) => {
    const cx = px(...c), cy = py(...c) + H / 2;
    if (!x) return tuft === 0
      ? `<g transform="translate(${cx} ${cy})"><circle class="fl1" cx="-7" cy="1" r="3"/><circle class="fl2" cx="6" cy="-3" r="2.4"/><circle class="fl1" cx="3" cy="6" r="2"/></g>`
      : tuft === 1 ? `<path class="gr" transform="translate(${cx} ${cy})" d="M-8 3q1-7-3-10M-5 3q2-9 5-11M-2 3q3-5 8-6"/>`
      : `<g transform="translate(${cx} ${cy})"><ellipse class="st2" cx="1" cy="3" rx="10" ry="5.5"/><ellipse class="st1" cx="0" cy="0" rx="9" ry="5.5"/></g>`;
    const k = x.ok ? sizeOf(x.s) : 0.62;
    return `<g class="tree ${x.id === last ? 'fresh' : ''}" transform="translate(${cx} ${cy})" ${interactive ? `data-act="tree" data-id="${x.id}"` : ''}><g class="pop"><svg x="${-48 * k}" y="${-104 * k}" width="${96 * k}" height="${112 * k}" viewBox="0 0 96 112" overflow="visible"><use href="#a-${x.ok ? x.sp : 'dead'}"/></svg></g></g>`;
  }).join('');

  const top = 92;
  return `<svg class="plot" viewBox="${-half - 8} ${-top} ${half * 2 + 16} ${bottom + deep + top + 10}" role="img" aria-label="${esc(label)}">${soil}${tiles.join('')}${objects}</svg>`;
}

function title(period, k) {
  const today = dayKey();
  if (period === 'dia') return k === today ? 'Hoje' : k === addDays(today, -1) ? 'Ontem' : shortDay(k);
  if (period === 'semana') { const [a, b] = forestRange('semana', k); return `${shortDay(a)} a ${shortDay(b)}`; }
  if (period === 'mes') return monthName(monthOf(k));
  return k.slice(0, 4);
}

const move = (period, k, n) =>
  period === 'dia' ? addDays(k, n) : period === 'semana' ? addDays(k, 7 * n)
    : period === 'mes' ? `${shiftMonth(monthOf(k), n)}-01` : `${Number(k.slice(0, 4)) + n}-01-01`;

export function forestView(s) {
  const today = dayKey(), k = (forest.at ||= today);
  const range = forestRange(forest.period, k), list = sessionsIn(s, range);
  const alive = list.filter((x) => x.ok).length, dead = list.length - alive;
  const min = list.reduce((t, x) => t + x.s, 0) / 60;
  const count = new Map();
  for (const x of s.sessions) if (x.ok) count.set(x.sp, (count.get(x.sp) || 0) + 1);
  const hours = totalHours(s);

  return `
  <section class="wood" aria-label="Floresta">
    <div class="seg" role="group" aria-label="Período">${PERIODS.map(([id, n]) => `<button data-act="period" data-id="${id}" aria-pressed="${forest.period === id}">${n}</button>`).join('')}</div>
    <div class="cal-head">
      <button class="round" data-act="forest-move" data-id="-1" aria-label="Anterior" ${range[0] <= s.startDay ? 'disabled' : ''}>${ico('g-left', 20)}</button>
      <h1>${title(forest.period, k)}</h1>
      <button class="round" data-act="forest-move" data-id="1" aria-label="Próximo" ${range[1] >= today ? 'disabled' : ''}>${ico('g-right', 20)}</button>
    </div>
    <div class="plot-box">${plot(list, forest.period + range[0], { label: `${alive} árvores vivas e ${dead} secas` })}
      ${list.length ? '' : `<div class="plot-empty"><button class="btn green" data-act="go" data-id="ler">Plantar a primeira</button></div>`}</div>
    <div class="wood-stats">
      <div>${ico('bd-trees', 40, 'medal t0')}<b>${num(alive)}</b><span>${alive === 1 ? 'viva' : 'vivas'}</span></div>
      <div>${ico('dead', 40)}<b>${num(dead)}</b><span>${dead === 1 ? 'seca' : 'secas'}</span></div>
      <div>${ico('hourglass', 38)}<b>${min < 1 ? '0' : minutesLabel(min)}</b><span>de leitura</span></div>
    </div>
  </section>
  <section aria-labelledby="h-col">
    <h2 id="h-col" class="lone">Coleção</h2>
    <div class="herb">${SPECIES.map((x) => {
      const own = s.owned.includes(x.id), n = count.get(x.id) || 0;
      return `<button class="leafcard ${own ? '' : 'off'}" data-act="species" data-id="${x.id}">${ico(x.id, 92)}<b>${x.name}</b><span>${own ? `${num(n)} ${n === 1 ? 'plantada' : 'plantadas'}` : x.hours && hours < x.hours ? `${x.hours} h lidas` : 'Na loja'}</span></button>`;
    }).join('')}</div>
  </section>`;
}

export const forestActions = {
  period: (d) => { forest.period = d.id; forest.at = null; },
  'forest-move': (d) => { const n = move(forest.period, forest.at, Number(d.id)); forest.at = n > dayKey() ? null : n; },
  tree: (d, { state }) => {
    const x = state.sessions.find((y) => y.id === d.id);
    if (!x) return false;
    const sp = SPECIES.find((y) => y.id === x.sp), book = state.books.find((b) => b.id === x.b), t = new Date(x.t);
    sheet(`
      <div class="sheet-art">${ico(x.ok ? x.sp : 'dead', 150)}</div>
      <h2>${x.ok ? sp.name : `${sp.name}, seca`}</h2>
      <p>${minutesLabel(Math.max(1, x.s / 60))}${book ? ` de ${esc(book.title)}` : ' de leitura'}<br>${longDay(dayKey(x.t))}, ${String(t.getHours()).padStart(2, '0')}h${String(t.getMinutes()).padStart(2, '0')}</p>
      <div class="sheet-btns"><button class="btn flat" data-close="">Fechar</button></div>`, { label: sp.name });
    return false;
  },
};
