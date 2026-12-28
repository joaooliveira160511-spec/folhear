// Widgets do app Android: o próprio app desenha as imagens (hoje e os próximos dias)
// e o celular só troca de imagem quando a data muda.
import { widgetDays, streakStage } from './engine.js';
import { FLAMES } from './catalog.js';
import { WEEK_LETTERS, minutesLabel } from './dates.js';
import { ART } from './art/index.js';

const FONT = 'Fredoka, "Nunito", system-ui, sans-serif';

// Os desenhos do app viram imagem, já com as cores da chama escolhida.
const cache = new Map();
function picture(name, colors) {
  const key = name + colors.join();
  if (!cache.has(key)) {
    const a = ART[name], [, , w, h] = a.vb.split(' ').map(Number), up = Math.max(1, 480 / Math.max(w, h));
    const body = a.svg.replace(/var\(--f([1-5]),\s*#[0-9A-Fa-f]+\)/g, (_, i) => colors[i - 1]);
    cache.set(key, load(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${a.vb}" width="${w * up}" height="${h * up}">${body}</svg>`));
  }
  return cache.get(key);
}
const load = (svg) => new Promise((ok, fail) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = fail;
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
});

// Copa do widget grande, com maçãs, espiando por baixo.
const APPLE_TREE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 250" width="440" height="500">
  <path d="M101 250v-62l-30-28 9-8 24 22v-36h16v56l26-24 9 9-34 34v37z" fill="#8A5E36"/>
  <g fill="#3F6B2C"><circle cx="56" cy="166" r="52"/><circle cx="164" cy="170" r="50"/><circle cx="110" cy="118" r="78"/><circle cx="62" cy="120" r="46"/><circle cx="160" cy="122" r="46"/><ellipse cx="110" cy="190" rx="92" ry="44"/></g>
  <g fill="#5B9440"><circle cx="52" cy="154" r="42"/><circle cx="162" cy="156" r="40"/><circle cx="106" cy="106" r="68"/><circle cx="66" cy="112" r="36"/><circle cx="152" cy="112" r="36"/><ellipse cx="108" cy="172" rx="78" ry="34"/></g>
  <g fill="#7FBA4E"><circle cx="90" cy="88" r="40"/><circle cx="54" cy="130" r="24"/><circle cx="134" cy="100" r="26"/><circle cx="120" cy="158" r="22"/><circle cx="162" cy="142" r="16"/></g>
  <g fill="#A8D86B"><circle cx="78" cy="72" r="15"/><circle cx="102" cy="62" r="9"/><circle cx="44" cy="120" r="8"/><circle cx="142" cy="90" r="8"/></g>
  <g fill="#F2A33C"><circle cx="64" cy="160" r="10"/><circle cx="142" cy="130" r="10"/><circle cx="104" cy="126" r="9"/><circle cx="172" cy="180" r="9"/></g>
  <g fill="#FFD98A"><circle cx="61" cy="156" r="3.4"/><circle cx="139" cy="126" r="3.4"/><circle cx="101" cy="122" r="3"/><circle cx="169" cy="176" r="3"/></g>
  <path d="M108 40c0-16 10-25 26-25 0 16-10 25-26 25zM108 40C106 28 98 21 86 22c1 13 9 19 22 18z" fill="#A8D86B"/>
</svg>`;
let apple;

const DAY_ART = { done: 'mini-done', 'today-done': 'mini-today-done', today: 'mini-today', missed: 'mini-out', ice: 'mini-ice', rest: 'mini-rest' };

/* ---------- peças ---------- */

function box(g, x, y, w, h, r, fill) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
}

function text(g, str, x, y, size, fill, { weight = 700, align = 'left', max = Infinity } = {}) {
  g.textAlign = align;
  do { g.font = `${weight} ${size}px ${FONT}`; size -= 2; } while (g.measureText(str).width > max && size > 14);
  g.fillStyle = fill;
  g.fillText(str, x, y);
  return g.measureText(str).width;
}

// Só a parte de cima da árvore: o resto fica abaixo da borda do widget.
async function crown(g, name, x, y, width, colors) {
  const img = await picture(name, colors);
  g.drawImage(img, x, y, width, width * (112 / 96));
}

const isLit = (d) => d.done || !!d.weekly?.met;
const flameOf = (d) => (isLit(d) ? 'flame' : d.streak > 0 ? 'mini-today' : 'mini-out');

// A meta que está valendo: a da semana no modo semanal, a de hoje no diário.
function goalOf(d) {
  const w = d.weekly;
  if (w) return { p: w.met ? 1 : w.read / w.goal, ok: w.met, big: minutesLabel(w.read), of: `de ${minutesLabel(w.goal)}`, line: w.met ? 'Semana cumprida' : `${minutesLabel(w.read)} de ${minutesLabel(w.goal)}` };
  const t = d.today;
  return { p: d.done ? 1 : t.read / t.goal, ok: d.done, big: minutesLabel(t.read), of: `de ${minutesLabel(t.goal)}`, line: d.done ? 'Hoje está feito' : `${t.read} de ${t.goal} min hoje` };
}

function meter(g, x, y, w, h, goal, c) {
  box(g, x, y, w, h, h / 2, c.lip);
  if (goal.p > 0) box(g, x, y, Math.max(h, w * Math.min(1, goal.p)), h, h / 2, goal.ok ? '#FFC45C' : c.accent);
}

async function week(g, d, c, colors, { x, y, step, w, h, icon, letter }) {
  for (let i = 0; i < 7; i++) {
    const st = d.week[i], at = x + i * step, now = st === 'today' || st === 'today-done';
    text(g, WEEK_LETTERS[i], at + w / 2, y - 14, letter, now ? c.ink : c.soft, { align: 'center' });
    box(g, at, y, w, h, w * 0.31, st === 'done' || st === 'today-done' || st === 'rest' ? c.lift : c.lip);
    if (now) {
      g.lineWidth = 4;
      g.strokeStyle = c.accent;
      g.stroke();
    }
    if (DAY_ART[st]) g.drawImage(await picture(DAY_ART[st], colors), at + (w - icon) / 2, y + (h - icon) / 2, icon, icon);
    else box(g, at + w / 2 - 6, y + h / 2 - 6, 12, 12, 6, c.dot);
  }
}

// Pontinhos de enfeite: pétalas, estrelas ou brasas, conforme o tema.
const specks = (g, list, fill) => { g.fillStyle = fill; for (const [x, y, r] of list) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } };
const petals = (g, list, fill) => { g.fillStyle = fill; for (const [x, y, r, a] of list) { g.beginPath(); g.ellipse(x, y, r, r * 0.6, a, 0, 7); g.fill(); } };

const daysText = (n) => (n === 1 ? 'dia de ofensiva' : 'dias de ofensiva');

/* ---------- modelos ---------- */

// Quadradinho com árvore: chama e número em cima, meta no meio, copa embaixo.
const square = (tree, at) => async (g, d, c, colors) => {
  await crown(g, tree, ...at, colors);
  if (d.note) return notes(g, d, c, 180, 96, 304);
  g.drawImage(await picture(flameOf(d), colors), 24, 22, 86, 86);
  text(g, String(d.streak), 118, 98, 92, d.streak ? c.ink : c.soft, { max: 216 });
  text(g, daysText(d.streak), 30, 140, 27, c.soft, { weight: 600 });
  const goal = goalOf(d);
  meter(g, 28, 158, 304, 16, goal, c);
  text(g, goal.line, 30, 204, 24, goal.ok ? '#FFC45C' : c.ink, { weight: 600, max: 300 });
};

const strip = (tree) => async (g, d, c, colors) => {
  if (tree) await crown(g, tree, -34, 22, 196, colors);
  const x0 = tree ? 156 : 26, x1 = tree ? 338 : 250;
  if (d.note) return notes(g, d, c, (x0 + 694) / 2, 78, 500);
  g.drawImage(await picture(flameOf(d), colors), x0, 40, 82, 82);
  text(g, String(d.streak), x0 + 88, 92, 68, d.streak ? c.ink : c.soft, { max: x1 - x0 - 98 });
  text(g, d.streak === 1 ? 'dia' : 'dias', x0 + 90, 124, 27, c.soft, { weight: 600 });
  const w = tree ? 44 : 52, step = (694 - x1 - w) / 6;
  await week(g, d, c, colors, { x: x1, y: 44, step, w, h: 54, icon: tree ? 38 : 42, letter: 21 });
  const goal = goalOf(d), label = goal.line;
  const wide = text(g, label, 694, 135, 23, goal.ok ? '#FFC45C' : c.ink, { weight: 600, align: 'right' });
  meter(g, x1, 120, 694 - x1 - wide - 16, 15, goal, c);
};

function notes(g, d, c, x, y, max) {
  text(g, d.note[0], x, y, 40, c.ink, { align: 'center', max });
  text(g, d.note[1], x, y + 40, 26, c.soft, { weight: 600, align: 'center', max });
}

async function large(g, d, c, colors) {
  g.drawImage(await (apple ||= load(APPLE_TREE)), -22, 92, 250, 284);
  if (d.note) return notes(g, d, c, 462, 156, 440);
  const alive = d.streak > 0;
  g.drawImage(await picture(flameOf(d), colors), 232, 26, 108, 108);
  const after = 352 + text(g, String(d.streak), 352, 120, 104, alive ? c.ink : '#9A9C90') + 18;
  text(g, d.streak === 1 ? 'dia de' : 'dias de', after, 76, 30, c.soft, { weight: 600 });
  text(g, 'ofensiva', after, 112, 30, c.soft, { weight: 600 });
  await week(g, d, c, colors, { x: 232, y: 190, step: 67, w: 58, h: 66, icon: 48, letter: 26 });
  if (d.weekly) {
    const goal = goalOf(d), wide = text(g, goal.line, 692, 306, 28, goal.ok ? '#FFC45C' : c.ink, { weight: 600, align: 'right' });
    return meter(g, 232, 286, 460 - wide - 18, 20, goal, c);
  }
  text(g, d.done ? 'Leitura de hoje feita' : alive ? 'Leia hoje para manter o fogo' : 'Leia hoje para acender o fogo', 462, 304, 28, d.done ? c.accent : '#FFC45C', { weight: 600, align: 'center' });
}

async function small(g, d, c, colors) {
  await crown(g, 'jacaranda', -32, 54, 180, colors);
  if (d.note) return notes(g, d, c, 242, 74, 200);
  g.drawImage(await picture(flameOf(d), colors), 142, 22, 72, 72);
  text(g, String(d.streak), 220, 86, 74, d.streak ? c.ink : c.soft, { max: 118 });
  const goal = goalOf(d);
  meter(g, 150, 106, 186, 13, goal, c);
  text(g, goal.line, 150, 144, 21, goal.ok ? '#FFC45C' : c.ink, { weight: 600, max: 186 });
}

async function flame(g, d, c, colors) {
  const glow = g.createRadialGradient(180, 120, 10, 180, 120, 190);
  glow.addColorStop(0, colors[1] + '66');
  glow.addColorStop(1, colors[1] + '00');
  g.fillStyle = glow;
  g.fillRect(0, 0, 360, 350);
  const { stage } = streakStage(d.streak);
  g.drawImage(await picture(d.streak && stage ? stage.art : 'hero-out', colors), 98, 12, 164, 180);
  if (d.note) return notes(g, d, c, 180, 246, 304);
  text(g, String(d.streak), 180, 264, 82, d.streak ? c.ink : c.soft, { align: 'center', max: 300 });
  const goal = goalOf(d);
  text(g, goal.line, 180, 298, 24, goal.ok ? '#FFC45C' : c.soft, { weight: 600, align: 'center', max: 300 });
  meter(g, 60, 314, 240, 14, goal, c);
}

async function ring(g, d, c, colors) {
  const goal = d.note ? { p: 0 } : goalOf(d), arc = (p, color) => {
    g.beginPath();
    g.arc(180, 150, 112, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
    g.lineWidth = 28;
    g.lineCap = 'round';
    g.strokeStyle = color;
    g.stroke();
  };
  arc(1, c.lip);
  if (goal.p > 0) arc(Math.min(1, Math.max(0.01, goal.p)), goal.ok ? '#FFC45C' : c.accent);
  if (d.note) return notes(g, d, c, 180, 146, 170);
  text(g, goal.big, 180, 158, 58, c.ink, { align: 'center', max: 166 });
  text(g, goal.of, 180, 194, 26, c.soft, { weight: 600, align: 'center' });
  g.font = `700 34px ${FONT}`;
  const label = `${d.streak} ${d.streak === 1 ? 'dia' : 'dias'}`, wide = g.measureText(label).width + 50;
  g.drawImage(await picture(flameOf(d), colors), 180 - wide / 2, 291, 42, 42);
  text(g, label, 180 - wide / 2 + 50, 324, 34, d.streak ? c.ink : c.soft);
}

// Cada tema: fundo, beirada de baixo, quadradinho aceso, bolinha, texto, texto apagado e destaque.
export const WIDGETS = {
  carvalho: { w: 720, h: 344, scale: 1, r: 52, draw: large, c: { bg: '#2B2E26', lip: '#15170F', lift: '#4A5540', dot: '#4A5042', ink: '#F6F2E4', soft: '#B9B9A7', accent: '#93CB56' } },
  cerejeira: {
    w: 360, h: 360, scale: 1.4, r: 60, draw: square('cerejeira', [34, 208, 292]),
    c: { bg: '#55273F', lip: '#331425', ink: '#FFF1F5', soft: '#E5AFC4', accent: '#F58BAE' },
    deco: (g) => petals(g, [[322, 30, 9, 0.6], [300, 226, 8, -0.5], [38, 246, 9, 0.9], [26, 304, 7, 0.2], [336, 288, 8, 1.2]], '#F7A8C2'),
  },
  ipe: {
    w: 360, h: 360, scale: 1.4, r: 60, draw: square('ipe', [30, 212, 300]),
    c: { bg: '#22365C', lip: '#131F38', ink: '#FFF8E2', soft: '#AFC1E4', accent: '#FFCF4D' },
    deco: (g) => specks(g, [[328, 34, 4], [298, 20, 2.5], [338, 66, 2.5], [22, 236, 3.5], [44, 270, 2.5], [338, 232, 3.5], [320, 256, 2]], '#FFE9A8'),
  },
  jacaranda: {
    w: 360, h: 176, scale: 1.4, r: 50, draw: small,
    c: { bg: '#3A2D69', lip: '#211840', ink: '#F6F1FF', soft: '#BBAEE8', accent: '#A98BF2' },
    deco: (g) => petals(g, [[22, 26, 7, 0.6], [104, 20, 6, -0.4], [58, 34, 5, 1]], '#9C82E4'),
  },
  bordo: {
    w: 720, h: 176, scale: 1.2, r: 50, draw: strip('bordo'),
    c: { bg: '#54281A', lip: '#32140A', lift: '#7A4128', dot: '#7A4630', ink: '#FFF1E2', soft: '#E9B497', accent: '#FF9F4A' },
  },
  chama: {
    w: 360, h: 360, scale: 1.4, r: 60, draw: flame,
    c: { bg: '#2F2320', lip: '#17100E', ink: '#FFF4E3', soft: '#D2B5A4', accent: '#FF9F2E' },
    deco: (g) => specks(g, [[62, 86, 4], [84, 40, 3], [300, 70, 4], [280, 34, 2.5], [48, 148, 3], [316, 138, 3]], '#E98A46'),
  },
  meta: {
    w: 360, h: 360, scale: 1.4, r: 60, draw: ring,
    c: { bg: '#1F4136', lip: '#10261F', ink: '#EFFBEF', soft: '#A4CDB8', accent: '#6FD6A0' },
  },
  faixa: {
    w: 720, h: 176, scale: 1.2, r: 50, draw: strip(null),
    c: { bg: '#1E4258', lip: '#0F2635', lift: '#2F6480', dot: '#3A6680', ink: '#EFF9FF', soft: '#A6CADD', accent: '#5CC8F0' },
  },
};

export async function drawWidget(id, d, colors, type = 'image/webp') {
  const { w, h, scale, r, draw, c, deco } = WIDGETS[id];
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const g = canvas.getContext('2d');
  g.scale(scale, scale);
  g.textBaseline = 'alphabetic';
  box(g, 0, 0, w, h, r, c.lip);
  box(g, 0, 0, w, h - 10, r, c.bg);
  g.save();
  g.beginPath();
  g.roundRect(0, 0, w, h - 10, r);
  g.clip();
  deco?.(g);
  await draw(g, d, c, colors);
  g.restore();
  return canvas.toDataURL(type, 0.92);
}

/* ---------- envio ao celular ---------- */

const base64 = (url) => url.split(',')[1];
const hasWeek = new Set(['carvalho', 'bordo', 'faixa']);
// Dias que ficariam com o mesmo desenho dividem a mesma imagem.
const look = (id, d) => JSON.stringify([d.streak, d.done, goalOf(d), hasWeek.has(id) && d.week]);

export async function pack(days, colors) {
  const images = {}, byDay = {};
  for (const id of Object.keys(WIDGETS)) {
    const seen = new Map();
    byDay[id] = {};
    for (const d of days) {
      const key = look(id, d);
      if (!seen.has(key)) {
        const name = `${id}-${seen.size}`;
        seen.set(key, name);
        images[name] = base64(await drawWidget(id, d, colors));
      }
      byDay[id][d.day] = seen.get(key);
    }
    await new Promise((ok) => setTimeout(ok)); // deixa a tela respirar entre um modelo e outro
  }
  return { images, days: byDay };
}

let sent = '', timer = 0;
export function syncWidget(s) {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const colors = (FLAMES.find((f) => f.id === s.profile.flame) || FLAMES[0]).c;
    const days = widgetDays(s);
    const key = JSON.stringify([days, colors]);
    if (key === sent) return;
    sent = key;
    await Promise.all([600, 700].map((w) => document.fonts.load(`${w} 40px Fredoka`))).catch(() => {});
    const native = window.FolhearNative;
    try {
      let out = {};
      if (native.widgets) out = await pack(days, colors);
      // app instalado antes dos widgets novos: só conhece o grande
      else for (const d of days) out[d.day] = base64(await drawWidget('carvalho', d, colors));
      if (key !== sent) return; // algo mudou durante o desenho e outra leva já vem
      if (native.widgets) native.widgets(JSON.stringify(out));
      else native.widget(JSON.stringify(out));
    } catch (e) {
      sent = ''; // tenta de novo na próxima mudança
      throw e;
    }
  }, 600);
}
