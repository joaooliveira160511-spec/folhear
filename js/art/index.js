// Junta todos os desenhos num só lugar e injeta como <symbol>, para reusar sem repetir o SVG.
import flames from './flames.js';
import treesA from './trees-a.js';
import treesB from './trees-b.js';
import ui from './ui.js';
import badges from './badges.js';

export const ART = { ...flames, ...treesA, ...treesB, ...ui, ...badges };

export function mountArt() {
  const holder = document.createElement('div');
  holder.setAttribute('aria-hidden', 'true');
  holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  holder.innerHTML = `<svg width="0" height="0">${Object.entries(ART).map(([n, a]) => `<symbol id="a-${n}" viewBox="${a.vb}" overflow="visible">${a.svg}</symbol>`).join('')}</svg>`;
  document.body.prepend(holder);
}

const box = (name, size) => {
  const [, , w, h] = ART[name].vb.split(' ').map(Number);
  const r = size / Math.max(w, h);
  return `width="${+(w * r).toFixed(1)}" height="${+(h * r).toFixed(1)}" viewBox="${ART[name].vb}"`;
};

// Desenho reaproveitado: leve, ideal para ícones e para a floresta.
export const ico = (name, size = 24, cls = '') =>
  ART[name] ? `<svg class="ico ${cls}" ${box(name, size)} aria-hidden="true"><use href="#a-${name}"/></svg>` : '';

// Desenho por extenso: usado onde o CSS precisa animar as camadas de dentro.
export const art = (name, size, cls = '') =>
  ART[name] ? `<svg class="ico ${cls}" ${box(name, size)} aria-hidden="true">${ART[name].svg}</svg>` : '';
