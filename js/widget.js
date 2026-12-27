// Widget do app Android: o próprio app desenha a imagem (hoje e os próximos dias)
// e o celular só troca de imagem quando a data muda.
import { widgetDays } from './engine.js';
import { FLAMES } from './catalog.js';
import { WEEK_LETTERS } from './dates.js';
import { ART } from './art/index.js';

const W = 720, H = 344;
const FONT = 'Fredoka, "Nunito", system-ui, sans-serif';

// Os desenhos do app viram imagem, já com as cores da chama escolhida.
const cache = new Map();
function picture(name, colors) {
  const key = name + colors.join();
  if (!cache.has(key)) {
    const a = ART[name], [, , w, h] = a.vb.split(' ').map(Number);
    const body = a.svg.replace(/var\(--f([1-5]),\s*#[0-9A-Fa-f]+\)/g, (_, i) => colors[i - 1]);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${a.vb}" width="${w * 4}" height="${h * 4}">${body}</svg>`;
    cache.set(key, new Promise((ok, fail) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = fail;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }));
  }
  return cache.get(key);
}

// Copa de árvore espiando por baixo: só a parte de cima aparece.
const TREE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 250" width="440" height="500">
  <path d="M101 250v-62l-30-28 9-8 24 22v-36h16v56l26-24 9 9-34 34v37z" fill="#8A5E36"/>
  <g fill="#3F6B2C"><circle cx="56" cy="166" r="52"/><circle cx="164" cy="170" r="50"/><circle cx="110" cy="118" r="78"/><circle cx="62" cy="120" r="46"/><circle cx="160" cy="122" r="46"/><ellipse cx="110" cy="190" rx="92" ry="44"/></g>
  <g fill="#5B9440"><circle cx="52" cy="154" r="42"/><circle cx="162" cy="156" r="40"/><circle cx="106" cy="106" r="68"/><circle cx="66" cy="112" r="36"/><circle cx="152" cy="112" r="36"/><ellipse cx="108" cy="172" rx="78" ry="34"/></g>
  <g fill="#7FBA4E"><circle cx="90" cy="88" r="40"/><circle cx="54" cy="130" r="24"/><circle cx="134" cy="100" r="26"/><circle cx="120" cy="158" r="22"/><circle cx="162" cy="142" r="16"/></g>
  <g fill="#A8D86B"><circle cx="78" cy="72" r="15"/><circle cx="102" cy="62" r="9"/><circle cx="44" cy="120" r="8"/><circle cx="142" cy="90" r="8"/></g>
  <g fill="#F2A33C"><circle cx="64" cy="160" r="10"/><circle cx="142" cy="130" r="10"/><circle cx="104" cy="126" r="9"/><circle cx="172" cy="180" r="9"/></g>
  <g fill="#FFD98A"><circle cx="61" cy="156" r="3.4"/><circle cx="139" cy="126" r="3.4"/><circle cx="101" cy="122" r="3"/><circle cx="169" cy="176" r="3"/></g>
  <path d="M108 40c0-16 10-25 26-25 0 16-10 25-26 25zM108 40C106 28 98 21 86 22c1 13 9 19 22 18z" fill="#A8D86B"/>
</svg>`;

let tree;
const treePicture = () => tree || (tree = new Promise((ok) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(TREE);
}));

const DAY_ART = { done: 'mini-done', 'today-done': 'mini-today-done', today: 'mini-today', missed: 'mini-out', ice: 'mini-ice' };

function box(g, x, y, w, h, r, fill) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
}

export async function drawWidget(d, colors) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  box(g, 0, 0, W, H, 52, '#15170F');
  box(g, 0, 0, W, H - 10, 52, '#2B2E26');

  g.save();
  g.beginPath();
  g.roundRect(0, 0, W, H - 10, 52);
  g.clip();
  g.drawImage(await treePicture(), -22, 92, 250, 284);
  g.restore();

  if (d.note) { // usado quando o app fica muito tempo sem ser aberto
    g.textAlign = 'center';
    g.fillStyle = '#F6F2E4';
    g.font = `700 46px ${FONT}`;
    g.fillText(d.note[0], 462, 156);
    g.fillStyle = '#B9B9A7';
    g.font = `600 30px ${FONT}`;
    g.fillText(d.note[1], 462, 206);
    return canvas.toDataURL('image/png');
  }

  const lit = d.done, alive = d.streak > 0;
  g.drawImage(await picture(lit ? 'flame' : alive ? 'mini-today' : 'mini-out', colors), 232, 26, 108, 108);
  g.textBaseline = 'alphabetic';
  g.fillStyle = alive ? '#F6F2E4' : '#9A9C90';
  g.font = `700 104px ${FONT}`;
  g.fillText(String(d.streak), 352, 120);
  const after = 352 + g.measureText(String(d.streak)).width + 18;
  g.font = `600 30px ${FONT}`;
  g.fillStyle = '#B9B9A7';
  g.fillText(d.streak === 1 ? 'dia de' : 'dias de', after, 76);
  g.fillText('ofensiva', after, 112);

  g.textAlign = 'center';
  for (let i = 0; i < 7; i++) {
    const st = d.week[i], x = 232 + i * 67, now = st === 'today' || st === 'today-done';
    g.font = `700 26px ${FONT}`;
    g.fillStyle = now ? '#F6F2E4' : '#8F9283';
    g.fillText(WEEK_LETTERS[i], x + 29, 176);
    box(g, x, 190, 58, 66, 18, st === 'done' || st === 'today-done' ? '#4A5540' : '#1E201B');
    if (now) {
      g.lineWidth = 4;
      g.strokeStyle = '#93CB56';
      g.stroke();
    }
    if (DAY_ART[st]) g.drawImage(await picture(DAY_ART[st], colors), x + 5, 199, 48, 48);
    else box(g, x + 23, 217, 12, 12, 6, '#4A5042');
  }
  g.font = `600 28px ${FONT}`;
  g.fillStyle = lit ? '#93CB56' : '#FFC45C';
  g.fillText(lit ? 'Leitura de hoje feita' : alive ? 'Leia hoje para manter o fogo' : 'Leia hoje para acender o fogo', 462, 304);
  return canvas.toDataURL('image/png');
}

let sent = '', timer = 0;
export function syncWidget(s) {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const colors = (FLAMES.find((f) => f.id === s.profile.flame) || FLAMES[0]).c;
    const days = widgetDays(s);
    const key = JSON.stringify([days, colors]);
    if (key === sent) return;
    await document.fonts.load('700 104px Fredoka').catch(() => {});
    const out = {};
    for (const d of days) out[d.day] = (await drawWidget(d, colors)).split(',')[1];
    window.FolhearNative.widget(JSON.stringify(out));
    sent = key;
  }, 600);
}
