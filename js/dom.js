import { ico } from './art/index.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const num = (n) => Math.round(n).toLocaleString('pt-BR');
export const dec = (n) => (Math.floor(n * 10) / 10).toLocaleString('pt-BR');
export const plural = (n, [one, many]) => (n === 1 ? one : many);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const bar = (p, cls = '', label = '') =>
  `<div class="bar ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p * 100)}"${label ? ` aria-label="${esc(label)}"` : ''}><i style="width:${p <= 0 ? 0 : Math.max(5, p * 100)}%"></i></div>`;

export const coin = (kind, n, size = 20) =>
  `<span class="coin">${ico(kind === 'leaves' ? 'leaf' : 'diamond', size)}<b>${num(n)}</b><span class="sr">${kind === 'leaves' ? 'folhas' : 'diamantes'}</span></span>`;

/* ---------- avisos curtos ---------- */
let toastTimer;
export function toast(text, icon = '') {
  const el = $('#toast');
  el.innerHTML = `${icon ? ico(icon, 26) : ''}<span>${esc(text)}</span>`;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 3200);
}

/* ---------- folhas de diálogo, uma por vez ---------- */
let chain = Promise.resolve();
export function sheet(html, { cls = '', onOpen, label = '', over = false } = {}) {
  const open = () => new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = `sheet ${cls}`;
    if (label) d.setAttribute('aria-label', label);
    d.innerHTML = `<div class="sheet-in">${html}</div>`;
    d.addEventListener('click', (e) => {
      const close = e.target.closest('[data-close]');
      if (close) d.close(close.dataset.close);
      else if (e.target === d) d.close('');
    });
    d.addEventListener('close', () => { d.remove(); resolve(d.returnValue); }, { once: true });
    document.body.append(d);
    d.showModal();
    onOpen?.(d);
  });
  if (over) return open(); // abre por cima do diálogo atual
  const p = chain.then(open);
  chain = p.catch(() => {});
  return p;
}
export const closeSheet = (value = '') => [...document.querySelectorAll('dialog.sheet[open]')].pop()?.close(value);

export const confirmSheet = async ({ art = '', title, text = '', yes, no = 'Cancelar', danger = false }) =>
  (await sheet(`
    ${art ? `<div class="sheet-art">${art}</div>` : ''}
    <h2>${esc(title)}</h2>
    ${text ? `<p>${esc(text)}</p>` : ''}
    <div class="sheet-btns">
      <button class="btn ${danger ? 'red' : 'green'}" data-close="yes">${esc(yes)}</button>
      <button class="btn flat" data-close="">${esc(no)}</button>
    </div>`, { label: title })) === 'yes';

/* ---------- chuva de folhas ---------- */
export function leafRain(n = 26) {
  if (calm()) return;
  const host = document.querySelector('dialog.sheet[open]') || document.body;
  const box = document.createElement('div');
  box.className = 'rain';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = Array.from({ length: n }, () => {
    const r = Math.random;
    return `<i style="left:${r() * 100}%;--d:${(r() * 0.9).toFixed(2)}s;--t:${(2.2 + r() * 1.6).toFixed(2)}s;--x:${Math.round(r() * 120 - 60)}px;--r:${Math.round(r() * 720 - 360)}deg">${ico('leaf', 16 + r() * 16)}</i>`;
  }).join('');
  host.append(box);
  setTimeout(() => box.remove(), 5200);
}
