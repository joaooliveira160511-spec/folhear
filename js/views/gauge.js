// O mostrador: um arco com a planta crescendo dentro e o relógio na abertura de baixo.
import { ART } from '../art/index.js';
import { RULES } from '../catalog.js';
import { clock } from '../dates.js';

const C = { x: 160, y: 160, r: 136 }, SPREAD = 131;
const rad = (deg) => (deg * Math.PI) / 180;
const point = (deg, r = C.r) => [C.x + r * Math.sin(rad(deg)), C.y - r * Math.cos(rad(deg))];
const f = (n) => n.toFixed(1);

const [sx, sy] = point(-SPREAD), [ex, ey] = point(SPREAD);
const ARC = `M${f(sx)} ${f(sy)}A${C.r} ${C.r} 0 1 1 ${f(ex)} ${f(ey)}`;

export const angleFor = (p) => -SPREAD + p * SPREAD * 2;
export const minutesToP = (m) => m / RULES.maxMinutes;

export const digits = (sec) =>
  [...clock(sec)].map((c) => (c === ':' ? '<i class="col">:</i>' : `<i>${c}</i>`)).join('');

// Qual desenho aparece em cada fase do crescimento, e em que tamanho.
export function growth(p, species) {
  if (p < 0.06) return { art: 'seed', k: 1.05 };
  if (p < 0.28) return { art: 'sprout', k: 0.95 + (p - 0.06) * 1.4 };
  if (p < 0.6) return { art: 'sapling', k: 1.05 + (p - 0.28) * 1.1 };
  return { art: species, k: 1.1 + (p - 0.6) * 1.2 };
}

const plantSvg = ({ art, k }) => {
  const a = ART[art];
  if (!a) return '';
  return `<g class="plant" style="--k:${k.toFixed(3)}"><svg x="${160 - 48}" y="${222 - 104}" width="96" height="112" viewBox="${a.vb}" overflow="visible"><use href="#a-${art}"/></svg></g>`;
};

const ticks = Array.from({ length: 13 }, (_, i) => {
  const deg = angleFor(i / 12), [a, b] = point(deg, 113), [c, d] = point(deg, i % 2 ? 110 : 106);
  return `<path d="M${f(a)} ${f(b)}L${f(c)} ${f(d)}"/>`;
}).join('');

export function gauge({ p, species, live = false, livePlant = null }) {
  const [kx, ky] = point(angleFor(p));
  return `
  <svg class="gauge" viewBox="0 0 320 272" aria-hidden="true">
    <path class="g-track" d="${ARC}" pathLength="100"/>
    <path class="g-fill" d="${ARC}" pathLength="100" stroke-dasharray="${f(p * 100)} 200"/>
    ${live ? '' : `<g class="g-ticks">${ticks}</g>`}
    <svg x="66" y="198" width="188" height="56.4" viewBox="${ART.mound?.vb || '0 0 200 60'}"><use href="#a-mound"/></svg>
    <g class="g-plant">${plantSvg(livePlant || { art: species, k: 1.58 })}</g>
    ${live ? '' : `<path class="g-hit" d="${ARC}"/><g class="g-knob" transform="translate(${f(kx)} ${f(ky)})"><circle class="halo" r="24"/><circle class="k1" cy="3" r="17"/><circle class="k2" r="17"/><circle class="k3" r="7"/></g>`}
  </svg>`;
}

export function paintGauge(root, p) {
  root.querySelector('.g-fill')?.setAttribute('stroke-dasharray', `${f(p * 100)} 200`);
  const [x, y] = point(angleFor(p));
  root.querySelector('.g-knob')?.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
}

export function paintPlant(root, plant) {
  const g = root.querySelector('.g-plant');
  if (!g) return;
  if (g.dataset.art === plant.art) g.firstElementChild?.style.setProperty('--k', plant.k.toFixed(3));
  else { g.innerHTML = plantSvg(plant); g.dataset.art = plant.art; }
}

// Arrastar o botão pelo arco. Pulos para o outro lado da abertura são ignorados.
export function bindDial(root, get, set) {
  const svg = root.querySelector('.gauge');
  const targets = root.querySelectorAll('.g-hit, .g-knob');
  if (!svg || !targets.length) return;
  const read = (e) => {
    const b = svg.getBoundingClientRect(), s = 320 / b.width;
    const x = (e.clientX - b.left) * s - C.x, y = (e.clientY - b.top) * s - C.y;
    const deg = (Math.atan2(x, -y) * 180) / Math.PI;
    const p = (Math.max(-SPREAD, Math.min(SPREAD, deg)) + SPREAD) / (SPREAD * 2);
    const m = Math.round((p * RULES.maxMinutes) / RULES.stepMinutes) * RULES.stepMinutes;
    return Math.min(RULES.maxMinutes, Math.max(RULES.minMinutes, m));
  };
  let dragging = false;
  targets.forEach((t) => t.addEventListener('pointerdown', (e) => {
    dragging = true;
    svg.setPointerCapture(e.pointerId);
    svg.classList.add('drag');
    set(read(e));
    e.preventDefault();
  }));
  svg.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const m = read(e);
    if (Math.abs(m - get()) <= 70) set(m);
  });
  const stop = () => { dragging = false; svg.classList.remove('drag'); };
  svg.addEventListener('pointerup', stop);
  svg.addEventListener('pointercancel', stop);
}
