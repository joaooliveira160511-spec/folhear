// Ícones de loja, navegação e interface do Folhear. Tudo desenhado à mão em SVG.
// Regras: sem gradiente, sem id, sem clip. A luz vem do alto à esquerda.

/* ---------- peças reaproveitadas ---------- */

const at = (x, y, s, r, inner, cx = 0, cy = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s}) translate(${-cx} ${-cy})">${inner}</g>`;

const line = (d, c, w, extra = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;

// estrelinha de brilho, pontas arredondadas
const star = (x, y, s, c = '#FFFFFF') =>
  at(x, y, s, 0, `<path d="M0-6.4C.7-2.2 2.2-.7 6.4 0C2.2.7.7 2.2 0 6.4C-.7 2.2-2.2.7-6.4 0C-2.2-.7-.7-2.2 0-6.4Z" fill="${c}" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>`);

// folhinha gorda: nasce em 0,0 e aponta para cima
const G = ['#8CC152', '#6BA03A', '#C4E886'];
const G2 = ['#A3D65C', '#8CC152', '#DDF3AE'];
const G3 = ['#6BA03A', '#4B7A2B', '#A3D65C'];
const lf = (x, y, s, r, [a, b, c] = G, veins = false) => at(x, y, s, r,
  `<path d="M0 0C-6-.8-8.8-5.2-7-9.6C-5.8-12.4-3.6-13.8-2-15.3Q0-17 2-15.3C3.6-13.8 5.8-12.4 7-9.6C8.8-5.2 6-.8 0 0Z" fill="${a}"/>` +
  `<path d="M0 0C6-.8 8.8-5.2 7-9.6C5.8-12.4 3.6-13.8 2-15.3Q1-16.1 0-16.1Z" fill="${b}"/>` +
  `<path d="M0-1.4V-12${veins ? 'M0-4L-3-6.6M0-4L3-6.6M0-8L-2.2-10M0-8L2.2-10' : ''}" stroke="${c}" stroke-width="${veins ? 1.2 : 1.5}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`);

// folha gravada: emblema de uma cor com nervuras vazadas, centro em 0,0
const mark = (x, y, s, r, fill, vein) => at(x, y, s, r,
  `<path d="M-7 8C-12-2-5.4-11.4 10-10.4C12.4 2 5 9.6-4.4 6.8Z" fill="${fill}" stroke="${fill}" stroke-width="1.6" stroke-linejoin="round"/>` +
  line('M-8.4 10.4L4-4.4M-2.2 3V-3M-.6 1.2L5.4 1', vein, 2.4));

// diamante facetado, desenhado num quadro de 64
const GEM = 'M20.5 8H43.5Q47.5 8 50 11.1L59 22.4Q61.6 25.8 58.6 29.2L38 52.8Q32 59.6 26 52.8L5.4 29.2Q2.4 25.8 5 22.4L14 11.1Q16.5 8 20.5 8Z';
const gemBody =
  `<path d="${GEM}" fill="#2E97CC"/>` +
  '<path d="M3.8 25.8Q3.9 27.5 5.4 29.2L26 52.8Q29 56.2 32 56.2L20 25.8Z" fill="#56C7F0"/>' +
  '<path d="M20 25.8H44L32 56.2Z" fill="#41B4E3"/>' +
  '<path d="M58.6 29.2L38 52.8Q35 56.2 32 56.2L34.4 50.6L55 27.8Q56 26.8 56.2 25.8H60.2Q60.1 27.5 58.6 29.2Z" fill="#1D6A9B"/>' +
  '<path d="M3.8 25.8Q3.7 24.1 5 22.4L14 11.1Q15.3 9.6 16.9 8.8L20 25.8Z" fill="#A5E6FF"/>' +
  '<path d="M16.9 8.8Q18.5 8 20.5 8H32L20 25.8Z" fill="#E3F8FF"/>' +
  '<path d="M32 8L44 25.8H20Z" fill="#A5E6FF"/>' +
  '<path d="M47.1 8.8Q45.5 8 43.5 8H32L44 25.8Z" fill="#7BD6F7"/>' +
  '<path d="M60.2 25.8Q60.3 24.1 59 22.4L50 11.1Q48.7 9.6 47.1 8.8L44 25.8Z" fill="#56C7F0"/>';
const gem = (x, y, s, r = 0, halo = '#1D6A9B') => at(x, y, s, r,
  (halo ? `<path d="${GEM}" fill="${halo}" stroke="${halo}" stroke-width="5" stroke-linejoin="round"/>` : '') +
  gemBody + line('M11 31.5L18 40', '#E3F8FF', 3.6), 32, 32);

// a "folha", moeda do app: folha gorda com a ponta dobrada como página
const COIN = 'M35 7.5C17.6 8.4 6.5 19.6 6.5 36.2C6.5 43 7.8 47.8 10 51Q11.6 53.2 14 54.4C17.8 56.4 22.6 57.4 27.6 57.4C44.6 57.4 55.8 46 56.5 29Z';
const coinBody = (veins = true) =>
  line('M13 52L6.8 58.2', '#6BA03A', 5.4) +
  `<path d="${COIN}" fill="#8CC152"/>` +
  '<path d="M12.2 53.2Q13 53.9 14 54.4C17.8 56.4 22.6 57.4 27.6 57.4C44.6 57.4 55.8 46 56.5 29L36 29Z" fill="#6BA03A"/>' +
  '<path d="M19 56.3C21.7 57 24.6 57.4 27.6 57.4C44.6 57.4 55.8 46 56.5 29L52 28C51 43 40.6 53 19 56.3Z" fill="#4B7A2B"/>' +
  '<path d="M30.8 8.1C32.2 7.8 33.6 7.6 35 7.5L56.5 29L55.9 34H37Q30.8 34 30.8 27.8Z" fill="#4B7A2B"/>' +
  line('M12.2 31.5C13.4 23.6 18 17.6 25.2 14.8', '#C4E886', 3.6) +
  line('M8.5 56.5L33.6 31.4', '#D8F0A6', 3.8) +
  (veins ? line('M20.4 44.6L19.4 33', '#C4E886', 3.2) + line('M20.4 44.6L33 45.6M28 37H41', '#A3D65C', 3.2) : '') +
  '<path d="M35 7.5L56.5 29H41.4Q35 29 35 22.6Z" fill="#F5F0E1" stroke="#F5F0E1" stroke-width="2.4" stroke-linejoin="round"/>' +
  '<path d="M35 7.5L56.5 29H50.6L35 13.4Z" fill="#DDD3B8" stroke="#DDD3B8" stroke-width="1.6" stroke-linejoin="round"/>';
const coin = (x, y, s, r = 0, veins = false) => at(x, y, s, r,
  `<path d="${COIN}" fill="#35591F" stroke="#35591F" stroke-width="5" stroke-linejoin="round"/>` + coinBody(veins), 32, 33);

// versão mais escura da folha, para as que ficam atrás no monte
const DIM = { '#8CC152': '#6BA03A', '#6BA03A': '#4B7A2B', '#4B7A2B': '#3D6623', '#C4E886': '#8CC152', '#D8F0A6': '#A3D65C', '#A3D65C': '#6BA03A', '#F5F0E1': '#DDD3B8', '#DDD3B8': '#B8AB8A' };
const dim = (svg) => svg.replace(/#[0-9A-F]{6}/g, (c) => DIM[c] || c);

const vb = '0 0 64 64', nv = '0 0 40 40', gv = '0 0 24 24';
const art = (svg) => ({ vb, svg });
const nav = (svg) => ({ vb: nv, svg });
const glyph = (d, solid = '') => ({
  vb: gv,
  svg: (d ? `<path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : '') + solid,
});

/* ---------- livro em pé ---------- */

const B1 = 'style="fill:var(--b1,#4B7A2B)"', B2 = 'style="fill:var(--b2,#6BA03A)"', B3 = 'style="fill:var(--b3,#A3D65C)"';

/* ---------- livro deitado da pilha ---------- */

const lying = (x, y, w, h, [dark, base, light]) => {
  const r = x + w, b = y + h, t = 4.4;
  return `<rect x="${x + 5}" y="${y}" width="${w - 7.5}" height="${h}" fill="#F5F0E1"/>` +
    `<rect x="${x + 5}" y="${y + h / 2 + 1}" width="${w - 7.5}" height="${h / 2 - 1}" fill="#DDD3B8"/>` +
    line(`M${x + 12} ${y + h / 2}H${r - 5}`, '#B8AB8A', 1.4) +
    `<path d="M${x} ${y + 5}Q${x} ${y} ${x + 5} ${y}H${x + 10}V${b}H${x + 5}Q${x} ${b} ${x} ${b - 5}Z" fill="${base}"/>` +
    line(`M${x + 6} ${b}H${r}`, dark, t) +
    line(`M${r} ${y}H${x + 5}Q${x} ${y} ${x} ${y + 5}V${b - 5}Q${x} ${b} ${x + 5} ${b}`, base, t) +
    line(`M${x + 9} ${y - 1}H${r - 5}`, light, 1.6) +
    line(`M${x} ${y + 5}V${y + h / 2}`, light, 1.8);
};

/* ---------- dentes da engrenagem ---------- */

const teeth = (fill, dx = 0, dy = 0) => [0, 45, 90, 135, 180, 225, 270, 315]
  .map((a) => `<rect x="${25.6 + dx}" y="${4 + dy}" width="12.8" height="15" rx="4.6" fill="${Array.isArray(fill) ? fill[a / 45] : fill}" transform="rotate(${a} ${32 + dx} ${32 + dy})"/>`).join('');

export default {
  /* ================= A) ILUSTRADOS ================= */

  'diamond': art(
    gemBody +
    line('M22 12.4H25.6', '#FFFFFF', 3) +
    line('M10.8 31.6L18.4 40.4', '#E3F8FF', 3.6) + line('M21.6 44.1L21.8 44.3', '#E3F8FF', 3.6) +
    line('M27 31.4L30.8 41.6', '#7BD6F7', 2.8) +
    star(50, 14.4, 1.1) + star(9.6, 49.6, 0.6, '#A5E6FF') + '<circle cx="54.5" cy="45" r="1.8" fill="#E3F8FF"/>'),

  'diamond-few': art(
    gem(19.6, 20.4, 0.5, -16) + gem(48, 24.4, 0.4, 18) + gem(34.4, 42.4, 0.7, 5) +
    line('M29.6 28.8H31.4', '#FFFFFF', 2) + line('M24.4 41.8L27.4 45.6', '#7BD6F7', 1.8) +
    star(37, 9, 0.6) + star(9, 45, 0.6, '#A5E6FF') + '<circle cx="58" cy="44" r="1.7" fill="#E3F8FF"/>'),

  'diamond-bag': art(
    '<path d="M12.6 22C14 15 50 15 51.4 22C51 29 13 29 12.6 22Z" fill="#3D4D20"/>' +
    gem(20.5, 17.5, 0.3, -20) + gem(44, 17.5, 0.3, 20) + gem(32, 14, 0.4, 4) +
    '<path d="M20 32C10 37 4.6 45.5 5.4 52.6C6.1 58 11.6 60 20 60H44C52.4 60 57.9 58 58.6 52.6C59.4 45.5 54 37 44 32Z" fill="#7E9444"/>' +
    '<path d="M44 32C54 37 59.4 45.5 58.6 52.6C57.9 58 52.4 60 44 60H20C16 60 12.6 59.5 10.1 58.4C28 58.4 46 54 46.4 40C46.4 37 45.4 34.6 42 32Z" fill="#5E7131"/>' +
    '<path d="M20 34.5C13 38.6 8.6 45 8.8 50.4C11 43.6 15.6 38.6 23 35.4Z" fill="#A3B867"/>' +
    '<path d="M12.6 21.6C14.6 19.4 17.6 21 19.4 23.4C21.4 25.6 24.2 23.4 26.6 25.4C29.4 27.6 34.6 27.6 37.4 25.4C39.8 23.4 42.6 25.6 44.6 23.4C46.4 21 49.4 19.4 51.4 21.6C52.4 26 47 30 44 34H20C17 30 11.6 26 12.6 21.6Z" fill="#8FA653"/>' +
    '<path d="M51.4 21.6C52.4 26 47 30 44 34H34C40 32 44 28 44.6 23.4C46.4 21 49.4 19.4 51.4 21.6Z" fill="#5E7131"/>' +
    line('M15.4 23.6C16.6 26.4 19 28.4 21 30.6', '#B9CC7E', 2.2) +
    line('M27 38.5C25.6 40.6 24.8 42.6 24.6 44.6M38 38.6C39.6 40.8 40.4 42.8 40.6 45', '#4B5C26', 2.2) +
    mark(26.4, 49.6, 0.7, 0, '#C9D994', '#5E7131') +
    line('M19 33.4Q32 38 45 33.4', '#B87A17', 5.4) + line('M19 32.6Q32 37 45 32.6', '#FFCF4D', 3.6) +
    line('M42 34.6C46.6 36.4 47.4 39 48.6 41M42 34.6C42.4 39 39.6 41 39.8 44.4', '#E8A72B', 2.8) +
    '<circle cx="49.2" cy="42.2" r="2.8" fill="#FFCF4D"/><circle cx="39.8" cy="45.8" r="2.8" fill="#FFCF4D"/><circle cx="48.4" cy="41.4" r="0.9" fill="#FFE9A3"/><circle cx="39" cy="45" r="0.9" fill="#FFE9A3"/>' +
    '<circle cx="42" cy="34.6" r="3.8" fill="#FFCF4D"/><circle cx="41" cy="33.6" r="1.3" fill="#FFE9A3"/>' +
    gem(17, 25, 0.3, -32) + gem(52.6, 53.4, 0.3, 14) +
    star(56, 9, 0.5) + star(8, 11, 0.4, '#A5E6FF')),

  'diamond-chest': art(
    '<path d="M8 36V18C8 9.6 13 4.6 21 4.6H43C51 4.6 56 9.6 56 18V36Z" fill="#84562F"/>' +
    '<path d="M8 32V18C8 9.6 13 4.6 21 4.6H43C45 4.6 46.8 4.9 48.4 5.5C24 6 14 12 13 36H8Z" fill="#C99762"/>' +
    '<path d="M12.6 36V19.4C12.6 12.6 16.4 9 22.6 9H41.4C47.6 9 51.4 12.6 51.4 19.4V36Z" fill="#5F3C20"/>' +
    line('M16.6 16.4H47.4', '#4A2D16', 1.6) +
    '<rect x="15.4" y="3.6" width="6.4" height="7.4" rx="2" fill="#FFCF4D"/><rect x="42.2" y="3.6" width="6.4" height="7.4" rx="2" fill="#E8A72B"/>' +
    gem(18.6, 28, 0.3, -18) + gem(46, 28, 0.3, 16) + gem(25.6, 22, 0.3, 10) + gem(39, 21.6, 0.3, -12) + gem(32, 27.6, 0.4, 0) +
    '<path d="M5 38Q5 34 9 34H55Q59 34 59 38V54Q59 59.6 53.4 59.6H10.6Q5 59.6 5 54Z" fill="#A87445"/>' +
    '<path d="M5 51H59V54Q59 59.6 53.4 59.6H10.6Q5 59.6 5 54Z" fill="#84562F"/>' +
    '<path d="M5 38Q5 34 9 34H55Q59 34 59 38V39.6H5Z" fill="#C99762"/>' +
    line('M24 45.2H28M36 46H40.6M24.6 55H31M37 55H39', '#5F3C20', 1.8, ' opacity="0.7"') +
    '<rect x="10.6" y="33" width="8.4" height="27.4" rx="2.6" fill="#FFCF4D"/><path d="M15.6 33H16.4Q19 33 19 35.6V57.8Q19 60.4 16.4 60.4H13.2Q15.6 58 15.6 54Z" fill="#E8A72B"/>' +
    '<rect x="45" y="33" width="8.4" height="27.4" rx="2.6" fill="#E8A72B"/><path d="M50.4 33H50.8Q53.4 33 53.4 35.6V57.8Q53.4 60.4 50.8 60.4H47.6Q50.4 58 50.4 54Z" fill="#B87A17"/>' +
    line('M13.2 37V43', '#FFE9A3', 2) + line('M47.6 37V41', '#FFE9A3', 1.8) +
    '<circle cx="14.6" cy="55" r="1.5" fill="#B87A17"/><circle cx="48.8" cy="55" r="1.5" fill="#FFE9A3"/>' +
    '<path d="M25 38.6Q25 36.4 27.2 36.4H36.8Q39 36.4 39 38.6V44.6C39 48.4 36 51 32 51C28 51 25 48.4 25 44.6Z" fill="#B87A17"/>' +
    '<path d="M25 37.6Q25 35.4 27.2 35.4H36.8Q39 35.4 39 37.6V43C39 46.8 36 49.2 32 49.2C28 49.2 25 46.8 25 43Z" fill="#FFCF4D"/>' +
    '<path d="M32 47C29.4 46.6 28.6 44.2 29.6 42.4Q30.4 41.2 32 39.4Q33.6 41.2 34.4 42.4C35.4 44.2 34.6 46.6 32 47Z" fill="#5F3C20" stroke="#5F3C20" stroke-width="0.8" stroke-linejoin="round"/>' + line('M28 38.4H29.6', '#FFE9A3', 2) +
    star(55.6, 12, 0.5) + star(32, 13.4, 0.4)),

  'leaf': art(coinBody()),

  'leaf-pile': art(
    dim(coin(21, 28, 0.5, -34) + coin(45, 30, 0.5, 30)) + coin(33, 21.6, 0.5, 4) +
    coin(14.6, 46, 0.4, -30, true) + coin(50, 46.4, 0.4, 32, true) + coin(32, 42.4, 0.6, 0, true) +
    lf(52, 17.6, 0.7, 34, G2) + lf(8, 27, 0.5, -30, G)),

  'dome': art(
    '<path d="M12.4 47V28C12.4 15 20.6 7.4 32 7.4C43.4 7.4 51.6 15 51.6 28V47Z" fill="#9ADBF2" fill-opacity="0.2"/>' +
    '<path d="M51.6 47V28C51.6 18.6 47.4 12 40.8 9C46 15 46.6 22 46.4 30C46.2 38 44 43 38 47Z" fill="#63B4D9" fill-opacity="0.3"/>' +
    '<path d="M18 48C20 41.6 26 39.6 32 39.6C38 39.6 44 41.6 46 48Z" fill="#84562F"/><path d="M18 48C20 41.6 26 39.6 32 39.6C28 41 24.6 43.6 23.6 48Z" fill="#A87445"/>' +
    '<circle cx="37.6" cy="44" r="1.2" fill="#5F3C20"/><circle cx="29.4" cy="44.6" r="1" fill="#5F3C20"/>' +
    line('M32 42C31.6 37 32.6 33 32 28.6', '#6BA03A', 3.4) +
    lf(32, 32.6, 0.9, -62) + lf(32, 30.4, 0.9, 56, G) + lf(32, 29, 0.6, -4, G2) +
    '<path d="M12.4 47V28C12.4 15 20.6 7.4 32 7.4C43.4 7.4 51.6 15 51.6 28V47" fill="none" stroke="#9ADBF2" stroke-width="2.8"/>' +
    line('M18.2 34V28C18.2 21 21 16.4 25.8 14.2', '#F2FCFF', 3.4) + line('M18.2 40.4V40.6', '#F2FCFF', 3.4) + line('M46 24.6V31', '#F2FCFF', 2.2, ' opacity="0.5"') +
    '<circle cx="32" cy="5.4" r="3.8" fill="#63B4D9"/><circle cx="31.4" cy="4.9" r="3" fill="#CDEFFA"/>' +
    '<rect x="6" y="51.4" width="52" height="9.4" rx="4.7" fill="#84562F"/><rect x="9.4" y="46" width="45.2" height="8" rx="4" fill="#A87445"/>' +
    line('M13.6 48.6H36', '#C99762', 2) + line('M12 57.4H22M27 57.4H30', '#5F3C20', 1.6) + line('M11 54.6H18', '#A87445', 1.6) +
    '<path d="M40 52.6H50Q51.4 52.6 51.4 54V55.4Q51.4 58 48.8 58H41.2Q38.6 58 38.6 55.4V54Q38.6 52.6 40 52.6Z" fill="#E8A72B"/>' + line('M41.6 54.8H45.4', '#FFE9A3', 1.6)),

  'alarm': art(
    line('M20 52L15.5 58M44 52L48.5 58', '#84562F', 5) +
    '<path d="M9.5 23C7 13.5 15.5 6.5 23.5 9Z" fill="#F2B84B" stroke="#F2B84B" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M54.5 23C57 13.5 48.5 6.5 40.5 9Z" fill="#D9932B" stroke="#D9932B" stroke-width="4" stroke-linejoin="round"/>' +
    '<circle cx="32" cy="34" r="23" fill="#E5604D"/>' +
    '<path d="M48.3 17.7A23 23 0 0 1 15.7 50.3Z" fill="#C4463A"/>' +
    '<circle cx="32" cy="34" r="16.5" fill="#FFF6E3"/>' +
    line('M32 24V34L39.5 38', '#3B3A33', 4.4) +
    line('M16.6 29C18 23 22 19 27.6 17.2', '#FFFFFF', 3, ' opacity="0.55"')),
  'hourglass': art(
    line('M10.6 13V51', '#A87445', 4) + line('M53.4 13V51', '#84562F', 4) +
    '<path d="M16.4 12H47.6V17C47.6 25.4 36.8 27.6 36.8 32C36.8 36.4 47.6 38.6 47.6 47V52H16.4V47C16.4 38.6 27.2 36.4 27.2 32C27.2 27.6 16.4 25.4 16.4 17Z" fill="#9ADBF2" fill-opacity="0.3"/>' +
    '<path d="M19 20.4C21 25 28.6 26.6 31 30.8Q32 32.2 33 30.8C35.4 26.6 43 25 45 20.4Q32 24 19 20.4Z" fill="#4B7A2B"/>' +
    lf(26, 25.4, 0.5, -52, G) + lf(38, 25.4, 0.5, 52, G3) + lf(29.4, 27, 0.6, -26, G2) + lf(35.6, 27, 0.6, 24, G) + lf(32, 30, 0.6, 2, G2) +
    lf(30.4, 40, 0.4, 28, G2) +
    '<path d="M18.6 51V49.6C20.6 43.4 26.4 41 32 41C37.6 41 43.4 43.4 45.4 49.6V51Z" fill="#4B7A2B"/>' +
    lf(26, 51, 0.6, -58, G) + lf(38, 51, 0.6, 58, G3) + lf(28.6, 50.6, 0.6, -28, G2) + lf(35.6, 50.6, 0.6, 28, G) + lf(32, 51.4, 0.6, 0, G2) +
    '<path d="M16.4 12V17C16.4 25.4 27.2 27.6 27.2 32C27.2 36.4 16.4 38.6 16.4 47V52M47.6 12V17C47.6 25.4 36.8 27.6 36.8 32C36.8 36.4 47.6 38.6 47.6 47V52" fill="none" stroke="#CDEFFA" stroke-width="2.8"/>' +
    line('M21.2 16.6V17.6', '#FFFFFF', 2.6) + line('M21.6 43.6C22.4 42 23.6 40.8 25.2 39.8', '#FFFFFF', 2.6) + line('M43 16.8V17.6', '#FFFFFF', 2, ' opacity="0.6"') +
    '<circle cx="10.6" cy="32" r="3.8" fill="#A87445"/><circle cx="10" cy="31.4" r="2.6" fill="#C99762"/><circle cx="53.4" cy="32" r="3.8" fill="#84562F"/><circle cx="52.8" cy="31.4" r="2.6" fill="#A87445"/>' +
    '<rect x="5" y="4" width="54" height="10.4" rx="5.2" fill="#84562F"/><rect x="5" y="4" width="54" height="7.4" rx="3.7" fill="#A87445"/>' + line('M10 6.8H31M36 6.8H37', '#C99762', 2.2) +
    '<rect x="5" y="49.8" width="54" height="10.4" rx="5.2" fill="#84562F"/><rect x="5" y="49.8" width="54" height="7" rx="3.5" fill="#A87445"/>' + line('M10 52.6H26M31 52.6H32', '#C99762', 2.2) +
    line('M44 58H50', '#5F3C20', 1.6)),

  'book': art(
    '<path d="M39 48H48V61.4Q48 63 46.6 62.2L43.5 60L40.4 62.2Q39 63 39 61.4Z" fill="#C9401C"/>' +
    `<path d="M19 3.4H51Q56 3.4 56 8.4V52.6Q56 57.4 51 57.4H19Q8 57.4 8 46.4V14.4Q8 3.4 19 3.4Z" ${B1}/>` +
    '<path d="M19 44.4H53.4V54H19Q12 54 12 49.2Q12 44.4 19 44.4Z" fill="#F5F0E1"/>' +
    '<path d="M12 49.2Q12 44.4 19 44.4H53.4V47.6H19Q14 47.6 12.2 50.6Q12 50 12 49.2Z" fill="#DDD3B8"/>' +
    line('M20 51H36M50 51H51', '#B8AB8A', 1.4) +
    '<path d="M39 46H48V56.4L43.5 57.4L39 56.4Z" fill="#F0573A"/><path d="M44.6 46H48V61.4Q48 63 46.6 62.2L44.6 60.8Z" fill="#C9401C"/><path d="M39 54H44.6V60.8L43.5 60L40.4 62.2Q39 63 39 61.4Z" fill="#F0573A"/>' +
    `<path d="M19 3.4H51Q56 3.4 56 8.4V45.6H19Q11.6 45.6 8.4 50.4Q8 48.6 8 46.4V14.4Q8 3.4 19 3.4Z" ${B2}/>` +
    `<path d="M19 3.4V45.6Q11.6 45.6 8.4 50.4Q8 48.6 8 46.4V14.4Q8 3.4 19 3.4Z" ${B1}/>` +
    `<path d="M56 36V45.6H19V43.8H44Q53 43.6 56 36Z" ${B1} opacity="0.7"/>` +
    '<path d="M12.8 40V22M12.8 12.4Q13.4 10 15.6 8.8" fill="none" style="stroke:var(--b2,#6BA03A)" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M8 15.4Q13 13.4 19 13.4V17.4Q13 17.4 8 19.4ZM8 33.4Q13 31.4 19 31.4V35.4Q13 35.4 8 37.4Z" fill="#FFCF4D"/>' +
    `<path d="M24 7H48Q50 7 50 8.4T48 9.8H24Q22.6 9.8 22.6 8.4T24 7Z" ${B3}/>` +
    '<path d="M46 3.4H51Q56 3.4 56 8.4V13.4Q46 13.4 46 3.4Z" fill="#E8A72B"/><path d="M46 3.4H51Q53 3.4 54.4 4.8Q51 9 47.4 8.4Q46 6 46 3.4Z" fill="#FFCF4D"/>' +
    `<path d="M29 36C24 26 30.6 16.8 44.4 17.4Q46.2 17.6 46.4 19.4C47.6 30.6 41 37.6 31.6 34.8Z" ${B3}/>` +
    `<path d="M27.6 38.4L40 23.6M33.8 31V25M35.4 29.2L41.4 29" fill="none" style="stroke:var(--b1,#4B7A2B)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`),

  'book-open': art(
    '<path d="M3 20Q3 16.4 6.6 16.4H57.4Q61 16.4 61 20V52Q61 56 57 55.4C49 54 41 54.4 36.4 57.4Q32 60.6 27.6 57.4C23 54.4 15 54 7 55.4Q3 56 3 52Z" fill="#84562F"/>' +
    '<path d="M3 20Q3 16.4 6.6 16.4H7V50Q5.4 52 3 52.4Z" fill="#A87445"/>' +
    '<path d="M32 19C26 14 16 14 8.6 15.6Q6.4 16 6.4 18.4V49.4Q6.4 52 9 51.6C17 50.2 26 50.6 32 55.6C38 50.6 47 50.2 55 51.6Q57.6 52 57.6 49.4V18.4Q57.6 16 55.4 15.6C48 14 38 14 32 19Z" fill="#B8AB8A"/>' +
    '<path d="M32 15.6C26 9.6 16 9 9 10.8Q6.4 11.4 6.4 14V46Q6.4 48.8 9 48.4C17 46.8 26 47.4 32 52.8Z" fill="#FFFAEC"/>' +
    '<path d="M32 15.6C38 9.6 48 9 55 10.8Q57.6 11.4 57.6 14V46Q57.6 48.8 55 48.4C47 46.8 38 47.4 32 52.8Z" fill="#F5F0E1"/>' +
    '<path d="M32 15.6C30 13.6 27.6 12.2 25 11.3C27.6 18 28 38 26 48.8C28.2 49.8 30.2 51.1 32 52.8Z" fill="#DDD3B8" opacity="0.7"/>' +
    '<path d="M32 15.6C33.4 14.2 35 13.1 36.8 12.2C35 18 34.8 40 36 49.8C34.6 50.6 33.2 51.6 32 52.8Z" fill="#DDD3B8"/>' +
    '<rect x="10.4" y="16" width="7" height="7.4" rx="2.4" fill="#FF9F2E"/>' +
    line('M21 17.4L24.6 18.2M21 22.4L24.8 23.2M11.6 28.6C16 27.8 20.4 28 24.8 29.2M11.6 34.4C16 33.6 20.4 33.8 24.8 35M11.6 40.2C14 39.8 16.4 39.7 18.8 39.9', '#B8AB8A', 2.6) +
    line('M39.4 35.6C43.6 34.4 48 34.2 52.4 35M39.4 41.4C42 40.6 44.6 40.3 47.4 40.4', '#B8AB8A', 2.6) +
    line('M34.6 14.6L31 8', '#6BA03A', 3) + lf(34.4, 14, 1.4, 146, G, true)),

  'books': art(
    lying(6, 45, 51, 12, ['#A83C5E', '#DB5C80', '#FFC9D6']) +
    lying(11, 29, 45, 11, ['#B87A17', '#FFB52E', '#FFE9A3']) +
    lying(6, 14, 43, 10, ['#1D6A9B', '#2E97CC', '#A5E6FF']) +
    line('M13 47.4V55', '#FFCF4D', 2.2) + line('M18 31.4V38', '#F26B21', 2.2) + line('M13 16.4V22', '#E3F8FF', 2.2) +
    '<path d="M35.6 17H43V39.4Q43 41.6 41.4 40.2L39.3 37.6L37.2 40.2Q35.6 41.6 35.6 39.4Z" fill="#F0573A"/><path d="M40.4 17H43V39.4Q43 41.6 41.4 40.2L40.4 39Z" fill="#C9401C"/><path d="M35.6 17H43V19H35.6Z" fill="#C9401C"/>' +
    lf(18, 11.4, 0.8, 66, G, true)),

  'gift': art(
    '<path d="M9 30H55V53.6Q55 59.6 49 59.6H15Q9 59.6 9 53.6Z" fill="#DB5C80"/>' +
    '<path d="M55 30V53.6Q55 59.6 49 59.6H15Q12 59.6 10.4 57.8C30 57 46 52 47 30Z" fill="#A83C5E"/>' +
    '<path d="M9 32H55V36.4H9Z" fill="#A83C5E"/>' +
    '<circle cx="16" cy="43" r="2.2" fill="#FFC9D6"/><circle cx="21.4" cy="51" r="2.2" fill="#FFC9D6"/><circle cx="43.6" cy="51" r="2.2" fill="#F58CA8"/><circle cx="48.6" cy="42.6" r="2.2" fill="#F58CA8"/>' +
    '<path d="M27 32H37V59.6H27Z" fill="#A3D65C"/><path d="M33.4 32H37V59.6H33.4Z" fill="#6BA03A"/><path d="M27 32H37V36.4H27Z" fill="#4B7A2B"/>' +
    '<rect x="5" y="21.6" width="54" height="12.4" rx="4.6" fill="#DB5C80"/><path d="M5 26.2Q5 21.6 9.6 21.6H54.4Q59 21.6 59 26.2V28.6H5Z" fill="#F58CA8"/>' + line('M10 25H22', '#FFC9D6', 2.6) +
    '<path d="M26.4 21.6H37.6V34H26.4Z" fill="#8CC152"/><path d="M26.4 21.6H37.6V28.6H26.4Z" fill="#A3D65C"/>' +
    lf(32, 21.6, 1.3, -66, G3) + lf(32, 21.6, 1.3, 66, ['#6BA03A', '#4B7A2B', '#8CC152']) + lf(32, 21, 1.1, -26, G2) + lf(32, 21, 1.1, 26, G) +
    '<circle cx="32" cy="20.6" r="4.6" fill="#F26B21"/><circle cx="31.6" cy="20" r="3.8" fill="#FF9F2E"/><circle cx="30.4" cy="18.8" r="1.3" fill="#FFF1B8"/>'),

  'trophy': art(
    line('M27 57C17 57 11 49 10 37', '#4B7A2B', 2.8) + line('M37 57C47 57 53 49 54 37', '#4B7A2B', 2.8) +
    lf(20, 55.6, 0.6, -98, G3) + lf(14, 51, 0.6, -70, G) + lf(13.8, 50.6, 0.6, 16, G2) + lf(10.8, 45.4, 0.6, -50, G) + lf(10.6, 44.8, 0.6, 30, G) + lf(10, 38.6, 0.7, -8, G2) +
    lf(44, 55.6, 0.6, 98, G3) + lf(50, 51, 0.6, 70, G3) + lf(50.2, 50.6, 0.6, -16, G) + lf(53.2, 45.4, 0.6, 50, G) + lf(53.4, 44.8, 0.6, -30, G) + lf(54, 38.6, 0.7, 8, G) +
    line('M18 12.6H12.6Q9.4 12.6 9.8 16C10.6 22.6 15 26.4 21.6 26.6', '#E8A72B', 4.6) + line('M46 12.6H51.4Q54.6 12.6 54.2 16C53.4 22.6 49 26.4 42.4 26.6', '#B87A17', 4.6) +
    '<path d="M27.6 36H36.4V40C36.4 43 38.6 44.6 41 46H23C25.4 44.6 27.6 43 27.6 40Z" fill="#E8A72B"/><path d="M33 36H36.4V40C36.4 43 38.6 44.6 41 46H33Z" fill="#B87A17"/>' +
    '<path d="M16.4 8H47.6V20C47.6 32 41 38.6 32 38.6C23 38.6 16.4 32 16.4 20Z" fill="#FFCF4D"/>' +
    '<path d="M47.6 8V20C47.6 32 41 38.6 32 38.6C30.4 38.6 28.8 38.4 27.4 38C36 35.4 41 28 41 8Z" fill="#E8A72B"/>' +
    line('M21.4 14.6V20C21.4 24.4 22.6 27.6 24.6 30', '#FFE9A3', 3.6) +
    '<rect x="13.6" y="4" width="36.8" height="7.6" rx="3.8" fill="#FFCF4D"/><path d="M42 4H46.6Q50.4 4 50.4 7.8T46.6 11.6H19Q40 11 42 4Z" fill="#E8A72B"/>' + line('M18.6 6.8H31', '#FFE9A3', 2.4) +
    mark(34, 22.6, 0.6, 0, '#B87A17', '#FFCF4D') +
    '<rect x="20.6" y="44" width="22.8" height="5.6" rx="2.6" fill="#FFCF4D"/><rect x="17" y="48.6" width="30" height="11.4" rx="3.6" fill="#84562F"/><path d="M17 52.2Q17 48.6 20.6 48.6H43.4Q47 48.6 47 52.2V54.4H17Z" fill="#A87445"/>' + line('M21 51.4H25', '#C99762', 2) +
    '<rect x="27" y="51.6" width="10" height="5.2" rx="1.8" fill="#FFCF4D"/>'),

  'crown': art(
    '<path d="M12.6 50L7.6 23.6Q7 20 10.4 21.8L20.4 29.4Q22.8 31 24 28.4L30 14.6Q32 11 34 14.6L40 28.4Q41.2 31 43.6 29.4L53.6 21.8Q57 20 56.4 23.6L51.4 50Z" fill="#FFCF4D"/>' +
    '<path d="M32 12Q33.2 12.6 34 14.6L40 28.4Q41.2 31 43.6 29.4L53.6 21.8Q57 20 56.4 23.6L51.4 50H40C42 38 37 26 32 12Z" fill="#E8A72B"/>' +
    line('M14 31L16.4 42', '#FFE9A3', 3.4) +
    '<circle cx="8.6" cy="18.6" r="5" fill="#FFCF4D"/><circle cx="55.4" cy="18.6" r="5" fill="#E8A72B"/><circle cx="32" cy="9.6" r="6" fill="#FFCF4D"/>' +
    '<path d="M36.4 5.6A6 6 0 0 1 28 14.2C32.4 14.4 36 11 36.4 5.6Z" fill="#E8A72B"/><circle cx="30.2" cy="7.8" r="1.7" fill="#FFE9A3"/><circle cx="7.2" cy="17.2" r="1.5" fill="#FFE9A3"/><circle cx="54" cy="17.2" r="1.5" fill="#FFE9A3"/>' +
    lf(32, 42, 1.1, 0, ['#8CC152', '#6BA03A', '#D8F0A6'], true) +
    '<rect x="9" y="43.4" width="46" height="14.6" rx="7.3" fill="#B87A17"/><rect x="9" y="43.4" width="46" height="11.8" rx="5.9" fill="#FFCF4D"/>' + line('M14.6 46.4H22', '#FFE9A3', 2.4) +
    gem(32, 50.4, 0.2, 0, '#1D6A9B') + '<circle cx="19.6" cy="50.4" r="2.8" fill="#DB5C80"/><circle cx="18.8" cy="49.6" r="1" fill="#FFC9D6"/><circle cx="44.4" cy="50.4" r="2.8" fill="#DB5C80"/><circle cx="43.6" cy="49.6" r="1" fill="#FFC9D6"/>'),

  'phone': art(
    '<rect x="13" y="3.6" width="37" height="57" rx="9" fill="#B8AB8A"/><rect x="10.6" y="3.4" width="36.4" height="57" rx="9" fill="#F5F0E1"/>' +
    line('M14 47V12.6Q14 6.8 19.6 6.8', '#FFFFFF', 2.2) +
    '<rect x="15.4" y="10" width="26.8" height="41" rx="4.6" fill="#35591F"/><path d="M15.4 40C22 34 34 34 42.2 39V46.4Q42.2 51 37.6 51H20Q15.4 51 15.4 46.4Z" fill="#4B7A2B"/>' +
    line('M24.6 6.8H33', '#B8AB8A', 1.8) + line('M25 55.8H32.6', '#B8AB8A', 2.6) +
    coin(28.6, 25, 0.3, 0) +
    '<circle cx="46.4" cy="47.2" r="13.4" fill="#C9401C"/><circle cx="45.8" cy="46.2" r="12.8" fill="#F26B21"/><circle cx="45" cy="45.2" r="11.4" fill="#FF9F2E"/>' +
    line('M37.4 42.4C38.4 39.8 40 38.2 42.2 37.2', '#FFD257', 2.4) +
    line('M45.6 40.2V51.4M40.4 46.8L45.6 52L50.8 46.8', '#FFFAEC', 4)),

  'gear': art(
    teeth('#5F3C20', 1, 1.6) + '<circle cx="33" cy="33.6" r="21.4" fill="#5F3C20"/>' +
    teeth(['#C99762', '#A87445', '#84562F', '#84562F', '#84562F', '#A87445', '#C99762', '#C99762']) +
    '<circle cx="32" cy="32" r="21.4" fill="#A87445"/>' +
    '<path d="M47.1 16.9A21.4 21.4 0 0 1 16.9 47.1C30 49 49 34 47.1 16.9Z" fill="#84562F"/>' +
    line('M15.6 32C15.6 23 22 16.4 30 15.6', '#E2B988', 3) +
    '<circle cx="32" cy="32" r="13" fill="#B87A17"/><circle cx="31.6" cy="31.4" r="12" fill="#FFCF4D"/><circle cx="32" cy="32" r="7.4" fill="#5F3C20"/>' +
    line('M23.4 28.6C24.4 26 26.4 24.2 29 23.4', '#FFE9A3', 2.4) +
    line('M48.2 28C49 31 49 34 48 37M45.4 42L43.4 44.2M20.4 45.4C21.6 46.4 22.8 47.2 24.2 47.9', '#5F3C20', 1.8) +
    line('M43.4 21.4L46 17', '#6BA03A', 2.8) + lf(45, 18.6, 0.9, 38, G, true) + lf(44, 20.2, 0.5, -34, G2)),

  /* ================= B) NAVEGAÇÃO ================= */

  'nav-read': nav(
    '<path d="M2 13Q2 10.6 4.4 10.6H35.6Q38 10.6 38 13V31.6Q38 34.6 35 34.2C30 33.4 25.4 33.6 22.6 35.4Q20 37 17.4 35.4C14.6 33.6 10 33.4 5 34.2Q2 34.6 2 31.6Z" fill="#6BA03A"/><path d="M20 12H35.6Q38 12 38 14V31.6Q38 34.6 35 34.2C30 33.4 25.4 33.6 22.6 35.4Q21.4 36.2 20 36.2Z" fill="#4B7A2B"/>' +
    '<path d="M20 9.6C16 5.6 10.4 5.2 6 6.2Q4.2 6.6 4.2 8.4V28Q4.2 30.4 6.6 30C11.4 29.2 16.4 29.6 20 32.8Z" fill="#FFFAEC"/><path d="M20 9.6C24 5.6 29.6 5.2 34 6.2Q35.8 6.6 35.8 8.4V28Q35.8 30.4 33.4 30C28.6 29.2 23.6 29.6 20 32.8Z" fill="#DDD3B8"/>' +
    line('M8.4 12.8C11 12.4 13.4 12.8 15.8 13.8M8.4 18.4C11 18 13.4 18.4 15.8 19.4M8.4 24C10 23.8 11.4 23.9 12.8 24.2', '#B8AB8A', 2.2) +
    '<path d="M25.4 5.8Q28 5.3 30.8 5.6V18.8Q30.8 20.2 29.6 19.4L28.1 18.2L26.6 19.4Q25.4 20.2 25.4 18.8Z" fill="#F26B21"/>'),

  'nav-forest': nav(
    '<rect x="3" y="32.4" width="34" height="5" rx="2.5" fill="#4B7A2B"/>' +
    line('M28 26V34', '#84562F', 4) +
    '<path d="M26.2 9.4Q28 6.4 29.8 9.4L33.4 15.4Q34.6 17.8 32.6 18L36 23.4Q38 27.8 33.4 28.4H22.6Q18 27.8 20 23.4L23.4 18Q21.4 17.8 22.6 15.4Z" fill="#4F8230"/><path d="M28 7.9Q29 8 29.8 9.4L33.4 15.4Q34.6 17.8 32.6 18L36 23.4Q38 27.8 33.4 28.4H27C32 25 31 16 28 7.9Z" fill="#3D6623"/>' +
    line('M13.4 24V34', '#A87445', 4.6) + line('M13.4 28.4L17 25.4', '#A87445', 2.6) +
    '<path d="M13.6 3.4C18 3.2 20.6 6 20.6 9C24 10.4 25 14 23.4 17C23.6 21.4 20 24.2 16 23.4C13.6 25.4 9.6 25 7.6 22.8C3.6 22.6 1.4 18.8 2.8 15.4C1.8 11.6 4 8.6 7 8.2C8 5.2 10.4 3.5 13.6 3.4Z" fill="#8CC152"/>' +
    '<path d="M20.6 9C24 10.4 25 14 23.4 17C23.6 21.4 20 24.2 16 23.4C13.6 25.4 9.6 25 7.6 22.8C7 22.8 6.4 22.6 5.8 22.4C13 21.6 20 18 20.6 9Z" fill="#6BA03A"/>' +
    line('M7.4 13.4C8 11.2 9.4 9.4 11.8 8.6', '#C4E886', 2.8) + '<circle cx="14.6" cy="15" r="1.9" fill="#FF9F2E"/><circle cx="8.8" cy="18.6" r="1.6" fill="#FF9F2E"/>'),

  'nav-goals': nav(
    '<path d="M3.4 37.4Q1 37.4 2.2 33.8L16.6 15Q19 11.6 21.4 15L37.8 33.8Q39 37.4 36.6 37.4Z" fill="#8A66D6"/>' +
    '<path d="M19 13Q20.4 13.4 21.4 15L37.8 33.8Q39 37.4 36.6 37.4H19C26 31 25 20 19 13Z" fill="#6243A8"/>' +
    '<path d="M16.6 15Q19 11.6 21.4 15L27 21.4Q24.6 24.4 22 22Q19.6 25.4 16.6 22.4Q13.8 24.6 11.4 21.8Z" fill="#FFFAEC"/><path d="M19.4 13Q20.6 13.6 21.4 15L27 21.4Q24.6 24.4 22 22C22.4 19 21.4 16 19.4 13Z" fill="#DCCBFF"/>' +
    line('M9.6 29.6L12.6 25.8', '#B294F0', 2.8) +
    '<path d="M1.2 34.6C1.4 31.4 5.8 30.6 8 32.4C9.6 29.8 14 30.4 14.6 33.4C16.4 32.8 18 34 18 35.6Q18 37.4 16 37.4H4Q1 37.4 1.2 34.6Z" fill="#8CC152"/><path d="M22 35.6C22 33.4 24.4 32.4 26 33.4C27.4 30 32.4 30 33.6 33C35.8 32 38.8 32.8 38.8 35.2Q38.8 37.4 36.4 37.4H24Q22 37.4 22 35.6Z" fill="#6BA03A"/>' +
    line('M19 14V4', '#C99762', 2.6) + '<path d="M19.6 3.6C23 1.6 25.6 5.4 30.4 3.4Q31.6 3 31.4 4.4V9.8C26.4 12.4 23.4 8.6 19.6 10.6Z" fill="#FF9F2E"/><path d="M19.6 8C23.4 6 26.4 9.8 31.4 7.4V9.8C26.4 12.4 23.4 8.6 19.6 10.6Z" fill="#F26B21"/>'),

  'nav-profile': nav(
    '<path d="M20 2.6C23.6 5.4 28.4 6.6 32.4 6.4Q35.4 6.4 35.4 9.4V18C35.4 28 29.6 34.4 21.6 37.6Q20 38.2 18.4 37.6C10.4 34.4 4.6 28 4.6 18V9.4Q4.6 6.4 7.6 6.4C11.6 6.6 16.4 5.4 20 2.6Z" fill="#FFCF4D"/>' +
    '<path d="M20 2.6C23.6 5.4 28.4 6.6 32.4 6.4Q35.4 6.4 35.4 9.4V18C35.4 28 29.6 34.4 21.6 37.6Q20.8 37.9 20 37.9Z" fill="#E8A72B"/>' +
    '<path d="M20 7.4C23.4 9.4 27.4 10.4 31 10.4V18C31 25.6 26.8 30.6 20 33.6C13.2 30.6 9 25.6 9 18V10.4C12.6 10.4 16.6 9.4 20 7.4Z" fill="#4B7A2B"/><path d="M20 7.4C23.4 9.4 27.4 10.4 31 10.4V18C31 25.6 26.8 30.6 20 33.6Z" fill="#35591F"/>' +
    mark(20.4, 19.8, 0.7, 0, '#C4E886', '#4B7A2B') + line('M7.6 12V17', '#FFE9A3', 2)),

  'tab-calendar': nav(
    '<rect x="3.4" y="6" width="33.2" height="32" rx="6.4" fill="#B8AB8A"/><rect x="3.4" y="6" width="33.2" height="29.6" rx="6.4" fill="#F5F0E1"/>' +
    '<path d="M3.4 12.4Q3.4 6 9.8 6H30.2Q36.6 6 36.6 12.4V15.6H3.4Z" fill="#8CC152"/><path d="M30.2 6Q36.6 6 36.6 12.4V15.6H22Q32 14 30.2 6Z" fill="#6BA03A"/>' +
    line('M12 3.6V9.4M28 3.6V9.4', '#FFFAEC', 3.6) + line('M13.2 6V9.6M29.2 6V9.6', '#B8AB8A', 1.4) +
    '<rect x="8" y="19" width="5.4" height="5" rx="1.7" fill="#DDD3B8"/><rect x="8" y="27" width="5.4" height="5" rx="1.7" fill="#DDD3B8"/><rect x="26.8" y="27" width="5.4" height="5" rx="1.7" fill="#DDD3B8"/><rect x="26.8" y="19" width="5.4" height="5" rx="1.7" fill="#DDD3B8"/>' +
    '<rect x="15.2" y="19.6" width="9.6" height="11.8" rx="3" fill="#F26B21"/><rect x="15.2" y="19.6" width="9.6" height="9.8" rx="3" fill="#FF9F2E"/>' + line('M18 22.4H19', '#FFF1B8', 2.2)),

  'tab-shop': nav(
    '<path d="M6 16H34V34Q34 37 31 37H9Q6 37 6 34Z" fill="#A87445"/><path d="M34 16V34Q34 37 31 37H24Q29 34 29 16Z" fill="#84562F"/>' +
    '<rect x="9.6" y="18" width="20.8" height="11" rx="2" fill="#5F3C20"/>' + gem(20, 24, 0.2, 0, '') +
    '<rect x="4" y="27.4" width="32" height="4.8" rx="2.4" fill="#C99762"/>' +
    '<path d="M7.4 4H32.6Q34.6 4 35.2 5.8L38 14V16.4A3.6 3.6 0 0 1 30.8 16.4A3.6 3.6 0 0 1 23.6 16.4A3.6 3.6 0 0 1 16.4 16.4A3.6 3.6 0 0 1 9.2 16.4A3.6 3.6 0 0 1 2 16.4V14L4.8 5.8Q5.4 4 7.4 4Z" fill="#6BA03A"/>' +
    '<path d="M11.4 4H16.8L16.4 14V16.4A3.6 3.6 0 0 1 9.2 16.4V14ZM23.2 4H28.6L30.8 14V16.4A3.6 3.6 0 0 1 23.6 16.4V14Z" fill="#F5F0E1"/>' +
    '<path d="M28.6 4H32.6Q34.6 4 35.2 5.8L38 14V16.4A3.6 3.6 0 0 1 30.8 16.4V14Z" fill="#4B7A2B"/><path d="M26.6 4H28.6L30.8 14V16.4A3.6 3.6 0 0 1 27.2 20C28.4 18 28.4 12 26.6 4Z" fill="#DDD3B8"/>' + line('M7.6 7.4L6.4 11', '#A3D65C', 2)),

  /* ================= C) GLIFOS ================= */

  'g-check': glyph('M4.8 12.8L9.8 17.8L19.4 7.2'),
  'g-close': glyph('M6.2 6.2L17.8 17.8M17.8 6.2L6.2 17.8'),
  'g-plus': glyph('M12 4.8V19.2M4.8 12H19.2'),
  'g-minus': glyph('M4.8 12H19.2'),
  'g-left': glyph('M15 5L8 12L15 19'),
  'g-right': glyph('M9 5L16 12L9 19'),
  'g-down': glyph('M5 9L12 16L19 9'),
  'g-pause': glyph('', '<rect x="5.6" y="4.4" width="4.8" height="15.2" rx="2.2" fill="currentColor"/><rect x="13.6" y="4.4" width="4.8" height="15.2" rx="2.2" fill="currentColor"/>'),
  'g-play': glyph('', '<path d="M8 5.6V18.4L18.6 12Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  'g-lock': glyph('M8 10.6V8A4 4 0 0 1 16 8V10.6', '<path d="M7.4 9.6H16.6Q19.8 9.6 19.8 12.8V18Q19.8 21.2 16.6 21.2H7.4Q4.2 21.2 4.2 18V12.8Q4.2 9.6 7.4 9.6ZM12 13A1.5 1.5 0 0 0 10.5 14.5V16.3A1.5 1.5 0 0 0 13.5 16.3V14.5A1.5 1.5 0 0 0 12 13Z" fill="currentColor" fill-rule="evenodd"/>'),
  'g-edit': glyph('M4.8 19.2L5.8 14.6L14.8 5.6Q16.6 3.8 18.4 5.6T18.4 9.2L9.4 18.2Z'),
  'g-trash': glyph('M4.4 7H19.6M10.2 5.2H13.8M6.4 7L7.2 17.8Q7.4 20.2 9.8 20.2H14.2Q16.6 20.2 16.8 17.8L17.6 7'),
  'g-download': glyph('M12 3.8V14M6.8 9.4L12 14.6L17.2 9.4M4.8 20H19.2'),
  'g-upload': glyph('M12 14.6V4.4M6.8 9.2L12 4L17.2 9.2M4.8 20H19.2'),
  'g-clock': glyph('M12 3.9A8.1 8.1 0 1 1 12 20.1A8.1 8.1 0 1 1 12 3.9ZM12 8V12.2L14.8 14'),
  'g-info': glyph('M12 3.9A8.1 8.1 0 1 1 12 20.1A8.1 8.1 0 1 1 12 3.9ZM12 12.2V15.8', '<circle cx="12" cy="8.2" r="1.7" fill="currentColor"/>'),
  'g-more': glyph('', '<circle cx="5" cy="12" r="2.3" fill="currentColor"/><circle cx="12" cy="12" r="2.3" fill="currentColor"/><circle cx="19" cy="12" r="2.3" fill="currentColor"/>'),
  'g-camera': glyph('M8.4 6.8L9.6 4.6H14.4L15.6 6.8H18.4Q20.4 6.8 20.4 8.8V17.4Q20.4 19.4 18.4 19.4H5.6Q3.6 19.4 3.6 17.4V8.8Q3.6 6.8 5.6 6.8ZM12 9.8A3.2 3.2 0 1 1 12 16.2A3.2 3.2 0 1 1 12 9.8Z'),
  'g-search': glyph('M10.6 4.4A6.2 6.2 0 1 1 10.6 16.8A6.2 6.2 0 1 1 10.6 4.4ZM15.4 15.4L19.8 19.8'),
  'g-swap': glyph('M4.6 8H19.2M15.6 4.2L19.4 8L15.6 11.6M19.4 16H4.8M8.4 12.4L4.6 16L8.4 19.8'),
};
