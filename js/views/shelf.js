// Tela da estante: os livros separados em Lendo, A ler e Finalizados.
import { store } from '../store.js';
import { bookShelf } from '../engine.js';
import { BOOK_COLORS } from '../catalog.js';
import { ico } from '../art/index.js';
import { shelfRow } from './books.js';

const SHELVES = [
  { id: 'lendo', name: 'Lendo', art: 'book-open', empty: 'Nenhum livro aberto agora.' },
  { id: 'ler', name: 'A ler', art: 'book', empty: 'Guarde aqui o que você quer ler depois.' },
  { id: 'fim', name: 'Finalizados', art: 'trophy', empty: 'Os livros terminados aparecem aqui.' },
];

function split(s) {
  const out = { lendo: [], ler: [], fim: [] };
  for (const b of s.books) out[bookShelf(s, b)].push(b);
  out.fim.sort((a, b) => b.done - a.done);
  return out;
}

// A barrinha do perfil, com as lombadas dos livros.
export function shelfBar(s) {
  const by = split(s);
  const text = s.books.length
    ? `${by.lendo.length} lendo · ${by.ler.length} a ler · ${by.fim.length} ${by.fim.length === 1 ? 'finalizado' : 'finalizados'}`
    : 'Cadastre seu primeiro livro';
  const spines = [...by.lendo, ...by.ler, ...by.fim].slice(0, 7);
  const tones = spines.length ? spines.map((b) => b.color) : BOOK_COLORS.map((c) => c.id);
  return `<button class="shelf-bar" data-act="go" data-id="estante">
    <span class="spines" aria-hidden="true">${tones.map((id, i) => `<i style="--c:${(BOOK_COLORS.find((c) => c.id === id) || BOOK_COLORS[0]).c[0]};--h:${[34, 28, 38, 30, 36, 26, 32][i % 7]}px"></i>`).join('')}</span>
    <span class="grow"><b>Estante</b><span>${text}</span></span>
    ${ico('g-right', 20)}
  </button>`;
}

export function shelfView(s) {
  const by = split(s);
  return `<div class="shelf-page">
    <div class="shelf-head">
      <button class="round" data-act="go" data-id="perfil" aria-label="Voltar ao perfil">${ico('g-left', 20)}</button>
      <h1>Estante</h1>
      <button class="btn green small" data-act="new-book">${ico('g-plus', 18)}Livro</button>
    </div>
    <div class="shelf-tabs" role="group" aria-label="Partes da estante">
      ${SHELVES.map((x) => `<button data-act="shelf-go" data-id="${x.id}">${ico(x.art, 30)}<span>${x.name}</span><b>${by[x.id].length}</b></button>`).join('')}
    </div>
    ${SHELVES.map((x) => `<section class="panel shelf" id="estante-${x.id}" aria-labelledby="h-${x.id}">
      <h2 id="h-${x.id}">${x.name}</h2>
      ${by[x.id].length ? `<div class="book-list">${by[x.id].map(shelfRow).join('')}</div>` : `<div class="empty">${ico(x.art, 64)}<p>${x.empty}</p></div>`}
    </section>`).join('')}
  </div>`;
}

// O botão aceso acompanha a parte que está na tela.
let picked = null; // quem foi tocado manda até a rolagem terminar
export function mountShelf(root) {
  const tabs = root.querySelector('.shelf-tabs');
  const parts = SHELVES.map((x) => root.querySelector(`#estante-${x.id}`));
  const spy = () => {
    if (!tabs.isConnected) return removeEventListener('scroll', spy);
    const line = tabs.getBoundingClientRect().bottom + 48;
    let at = 0;
    parts.forEach((p, i) => { if (p.getBoundingClientRect().top <= line) at = i; });
    const id = picked || SHELVES[at].id;
    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === id)));
  };
  addEventListener('scroll', spy, { passive: true });
  addEventListener('scrollend', () => { picked = null; }, { once: true });
  spy();
}

export const shelfActions = {
  'shelf-go': (d) => {
    picked = d.id;
    document.querySelectorAll('.shelf-tabs button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === d.id)));
    addEventListener('scrollend', () => { picked = null; }, { once: true });
    setTimeout(() => { picked = null; }, 900);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(`estante-${d.id}`)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    return false;
  },
};
