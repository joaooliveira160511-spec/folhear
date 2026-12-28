import { store } from '../store.js';
import { buy, equip, good, totalHours } from '../engine.js';
import { RULES, ITEMS, PACKS, SPECIES, FLAMES, AVATARS, FRAMES, BANNERS } from '../catalog.js';
import { ico, art } from '../art/index.js';
import { coin, esc, toast, sheet, num } from '../dom.js';

export const shop = { shelf: 'itens' };
const SHELVES = [['itens', 'Itens'], ['diamantes', 'Diamantes'], ['sementes', 'Sementes'], ['perfil', 'Perfil']];

export const flameVars = (id) => (FLAMES.find((f) => f.id === id) || FLAMES[0]).c.map((c, i) => `--f${i + 1}:${c}`).join(';');
export const avatarView = (avatar, frame, size) => {
  const photo = avatar === 'foto' && store.state.photos.avatar;
  const face = photo ? `<img class="ico" src="${photo}" alt="" width="${size}" height="${size}">` : ico(avatar === 'foto' ? 'av-book' : avatar, size);
  return `<span class="ava fr-${frame}" style="--s:${size}px">${face}</span>`;
};

const photoTile = (s) => {
  const has = !!s.photos.avatar, on = has && s.profile.avatar === 'foto';
  return `<button class="tile" data-act="${has && !on ? 'use-photo' : 'pick-photo'}">
    <span class="tile-art">${has ? avatarView('foto', 'madeira', 60) : `<span class="photo-slot">${ico('g-camera', 30)}</span>`}</span>
    <b>Sua foto</b><span class="${on ? 'have' : 'use'}">${on ? 'Trocar' : has ? 'Usar' : 'Escolher'}</span></button>`;
};

const price = (s, x) => `<span class="price ${s[x.coin || 'diamonds'] < x.price ? 'poor' : ''}">${coin(x.coin || 'diamonds', x.price, 18)}</span>`;

const itemText = (s, it) => (s.mode === 'semanal' && it.weekText) || it.text;

function itemRow(s, it, status) {
  return `<button class="ware" data-act="buy" data-id="${it.id}">
    ${ico(it.art, 64)}
    <span class="ware-t"><b>${it.name}</b><span>${itemText(s, it)}</span></span>
    ${status ? `<span class="have">${status}</span>` : price(s, it)}
  </button>`;
}

function preview(id, size) {
  const g = good(id);
  if (!g) return '';
  if (g.slot === 'species') return ico(id, size);
  if (g.slot === 'flame') return `<span style="${flameVars(id)}">${size > 100 ? art('hero-2', size) : ico('flame', size)}</span>`;
  if (g.slot === 'avatar') return `<span class="ava bare" style="--s:${size}px">${ico(id, size)}</span>`;
  if (g.slot === 'frame') return avatarView(store.state.profile.avatar, id, Math.round(size * 0.82));
  return `<span class="bn">${ico(id, size > 100 ? 300 : 132)}</span>`;
}

const inUse = (s, g) => (g.slot === 'species' ? s.prefs.species : s.profile[g.slot]) === g.id;

function tile(s, x) {
  const g = good(x.id), own = s.owned.includes(x.id), locked = !own && x.hours && totalHours(s) < x.hours;
  const foot = inUse(s, g) ? '<span class="have">Em uso</span>' : own ? '<span class="use">Usar</span>' : locked ? `<span class="lock">${ico('g-lock', 15)}${x.hours} h lidas</span>` : price(s, x);
  return `<button class="tile k-${g.slot} ${own ? 'own' : ''} ${locked ? 'locked' : ''}" data-act="${own ? 'equip' : 'buy'}" data-id="${x.id}">
    <span class="tile-art">${preview(x.id, g.slot === 'species' ? 88 : 64)}</span><b>${x.name}</b>${foot}</button>`;
}

const group = (s, title, list, cls = '', first = '') => `<h3>${title}</h3><div class="tiles ${cls}">${first}${list.map((x) => tile(s, x)).join('')}</div>`;

const drawShelf = {
  itens: (s) => `
    ${itemRow(s, ITEMS.freeze, s.freezes >= RULES.maxFreezes ? `${s.freezes} de ${RULES.maxFreezes}` : '')}
    ${itemRow(s, ITEMS.boost, s.boost ? `${s.boost} ${s.boost === 1 ? 'sessão' : 'sessões'}` : '')}`,
  diamantes: (s) => `<div class="tiles packs">${PACKS.map((p) => `
    <button class="tile pack" data-act="buy" data-id="${p.id}"><span class="tile-art">${ico(p.art, 84)}</span><b>${p.diamonds} diamantes</b>${price(s, { ...p, coin: 'leaves' })}</button>`).join('')}</div>`,
  sementes: (s) => `<div class="tiles">${SPECIES.map((x) => tile(s, x)).join('')}</div>`,
  perfil: (s) => group(s, 'Cor da chama', FLAMES) + group(s, 'Emblema', AVATARS, '', photoTile(s)) + group(s, 'Moldura', FRAMES) + group(s, 'Cenário', BANNERS, 'scenes'),
};

export function shopPanel(s) {
  return `
  <div class="shop">
    <div class="purse">${coin('leaves', s.leaves, 26)}${coin('diamonds', s.diamonds, 26)}</div>
    <div class="seg small" role="group" aria-label="Prateleira">
      ${SHELVES.map(([id, n]) => `<button data-act="shelf" data-id="${id}" aria-pressed="${shop.shelf === id}">${n}</button>`).join('')}
    </div>
    <div class="shelf">${drawShelf[shop.shelf](s)}</div>
  </div>`;
}

async function buyFlow(id, { state, commit }) {
  const pack = PACKS.find((p) => p.id === id), item = ITEMS[id], g = good(id);
  const x = pack ? { ...pack, coin: 'leaves', name: `${pack.diamonds} diamantes` } : item || g;
  if (!x) return;
  if (id === 'freeze' && state.freezes >= RULES.maxFreezes) return toast(`Você só pode guardar ${RULES.maxFreezes} bloqueios`, 'freeze');
  if (id === 'boost' && state.boost) return toast('O adubo atual ainda está rendendo', 'leaf-pile');
  if (x.hours && totalHours(state) < x.hours) return toast(`Abre com ${x.hours} horas lidas. Você tem ${num(Math.floor(totalHours(state)))}.`, 'g-lock');
  const lack = x.price - state[x.coin];
  const icon = pack || item ? ico(x.art, 132) : preview(id, 150);
  const kind = x.coin === 'leaves' ? 'folhas' : 'diamantes';
  const answer = await sheet(`
    <div class="sheet-art">${icon}</div>
    <h2>${esc(x.name)}</h2>
    ${lack > 0 ? `<p>${lack === 1 ? 'Falta' : 'Faltam'} ${num(lack)} ${lack === 1 ? kind.slice(0, -1) : kind}.</p>` : item ? `<p>${itemText(state, item)}</p>` : ''}
    <div class="sheet-btns">
      ${lack > 0
        ? `<button class="btn green" data-close="${x.coin === 'leaves' ? 'read' : 'goals'}">${x.coin === 'leaves' ? 'Ler para ganhar' : 'Ver metas'}</button>`
        : `<button class="btn green" data-close="yes">Comprar ${coin(x.coin, x.price, 22)}</button>`}
      <button class="btn flat" data-close="">Agora não</button>
    </div>`, { label: x.name });
  if (answer === 'read') { scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (answer === 'goals') { location.hash = 'metas'; return; }
  if (answer !== 'yes') return;
  if (buy(store.state, id) !== 'ok') return;
  if (g) equip(store.state, id);
  commit();
  toast(pack ? `Mais ${pack.diamonds} diamantes` : id === 'freeze' ? 'Bloqueio guardado' : id === 'boost' ? 'Adubo na terra' : `${x.name} é seu`, pack ? 'diamond' : item ? x.art : g.slot === 'flame' ? 'flame' : 'gift');
}

export const shopActions = {
  shelf: (d) => { shop.shelf = d.id; },
  buy: (d, ctx) => { buyFlow(d.id, ctx); return false; },
  equip: (d, { state }) => { equip(state, d.id); },
};
