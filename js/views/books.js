// Estante, cadastro de livros e capas.
import { store } from '../store.js';
import { addBook, setPage, finishBook, removeBook, moveBook, bookShelf, dayKey } from '../engine.js';
import { BOOK_COLORS } from '../catalog.js';
import { longDay } from '../dates.js';
import { ico } from '../art/index.js';
import { $, bar, esc, sheet, closeSheet, toast, confirmSheet, leafRain } from '../dom.js';
import { pickFile, cropImage } from '../photo.js';

const bookVars = (id) => (BOOK_COLORS.find((c) => c.id === id) || BOOK_COLORS[0]).c.map((c, i) => `--b${i + 1}:${c}`).join(';');

// Com capa, aparece a capa direto. O livro desenhado só entra quando não há imagem (ou ela falha).
export function coverView(b, width) {
  const src = store.state.photos[b.id] || b.cover;
  const img = src ? `<img src="${esc(src)}" ${src.startsWith('http') ? 'crossorigin="anonymous"' : ''} alt="" decoding="sync">` : '';
  return `<span class="cover-box ${src ? 'has' : ''}" style="--w:${width}px;${bookVars(b.color)}">${ico('book', width)}${img}</span>`;
}
document.addEventListener('error', (e) => {
  if (!e.target.matches?.('.cover-box img')) return;
  e.target.parentNode.classList.remove('has');
  e.target.remove();
}, true);

/* ---------- linha da estante ---------- */

export function shelfRow(b) {
  const p = b.pages ? b.page / b.pages : 0, queued = bookShelf(store.state, b) === 'ler';
  return `<button class="book-row ${b.done ? 'done' : ''}" data-act="book" data-id="${b.id}">
    ${coverView(b, 46)}
    <span class="grow"><b>${esc(b.title)}</b>${b.author ? `<span>${esc(b.author)}</span>` : ''}${b.done ? '' : queued ? (b.pages ? `<span>${b.pages} páginas</span>` : '') : b.pages ? bar(p, '', b.title) : ''}</span>
    <span class="pg">${b.done ? ico('g-check', 22) : queued ? '' : b.pages ? `${Math.floor(p * 100)}%` : b.page ? `p. ${b.page}` : ''}</span></button>`;
}

/* ---------- capa: foto do seu exemplar ou um livrinho ---------- */

const coverPicker = (color) => `
  <div class="picker">
    <div class="picker-view" data-view></div>
    <button type="button" class="btn dark small" data-shot>${ico('g-camera', 20)}<span>Carregar foto</span></button>
    <fieldset><legend>Ou escolha um livrinho</legend>
      <div class="covers">${BOOK_COLORS.map((c) => `<label class="cover" style="${bookVars(c.id)}"><input class="sr" type="radio" name="color" value="${c.id}" ${c.id === color ? 'checked' : ''} aria-label="Livrinho ${c.id}">${ico('book', 40)}</label>`).join('')}</div>
    </fieldset>
  </div>`;

// Devolve o que está escolhido; a tela se atualiza sozinha.
function bindPicker(d, color, image) {
  const pick = { color, image };
  const view = $('[data-view]', d), label = $('[data-shot] span', d), radios = d.querySelectorAll('input[name=color]');
  const paint = () => {
    view.innerHTML = pick.image ? `<img src="${esc(pick.image)}" alt="Capa escolhida">` : `<span style="${bookVars(pick.color)}">${ico('book', 116)}</span>`;
    label.textContent = pick.image ? 'Trocar foto' : 'Carregar foto';
    radios.forEach((r) => { r.checked = !pick.image && r.value === pick.color; });
  };
  $('[data-shot]', d).addEventListener('click', async () => {
    const file = await pickFile();
    const data = file && (await cropImage(file, { width: 320, height: 480, title: 'Enquadre a capa' }));
    if (data) { pick.image = data; paint(); }
  });
  radios.forEach((r) => r.addEventListener('change', () => { pick.color = r.value; pick.image = ''; paint(); }));
  paint();
  return pick;
}

/* ---------- cadastro ---------- */

export function bookForm() {
  const color = BOOK_COLORS[store.state.books.length % BOOK_COLORS.length].id;
  return sheet(`
    <h2>Novo livro</h2>
    <form class="form">
      ${coverPicker(color)}
      <label>Nome do livro<input name="title" required maxlength="80" autocomplete="off"></label>
      <label>Autor<input name="author" maxlength="60" autocomplete="off"></label>
      <label>Páginas<input name="pages" type="number" inputmode="numeric" min="1" max="20000"></label>
      <fieldset><legend>Onde ele fica?</legend>
        <div class="pick3">${[['lendo', 'Lendo'], ['ler', 'A ler'], ['fim', 'Finalizado']].map(([v, t]) => `<label><input class="sr" type="radio" name="shelf" value="${v}" ${v === 'lendo' ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
      </fieldset>
      <button class="btn green">Pôr na estante</button>
    </form>`,
  {
    label: 'Novo livro',
    onOpen: (d) => {
      const pick = bindPicker(d, color, '');
      $('form', d).addEventListener('submit', (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const b = addBook(store.state, { title: f.get('title'), author: f.get('author'), pages: Number(f.get('pages')), color: pick.color, shelf: f.get('shelf') });
        if (!b) return;
        if (pick.image) store.state.photos[b.id] = pick.image;
        d.close();
        hooks.commit();
        toast('Livro na estante', 'books');
      });
    },
  });
}

function coverSheet(book) {
  const before = store.state.photos[book.id] || book.cover || '';
  sheet(`
    <h2>Capa</h2>
    <form class="form">${coverPicker(book.color)}<button class="btn green">Salvar capa</button></form>`,
  {
    label: 'Capa do livro',
    over: true,
    onOpen: (d) => {
      const pick = bindPicker(d, book.color, before);
      $('form', d).addEventListener('submit', (e) => {
        e.preventDefault();
        const b = store.state.books.find((x) => x.id === book.id);
        b.color = pick.color;
        if (pick.image !== before) {
          b.cover = '';
          if (pick.image) store.state.photos[b.id] = pick.image;
          else delete store.state.photos[b.id];
        }
        d.close();
        closeSheet(); // o cartão do livro, que estava por baixo
        hooks.commit();
      });
    },
  });
}

/* ---------- livro atual do cronômetro ---------- */

export function bookSheet(s) {
  const open = s.books.filter((b) => !b.done);
  if (!open.length) return bookForm();
  return sheet(`
    <h2>Qual livro?</h2>
    <div class="book-list">
      ${open.map((b) => `<button class="book-row" data-act="set-book" data-id="${b.id}" aria-pressed="${b.id === s.prefs.book}">${coverView(b, 40)}<span class="grow"><b>${esc(b.title)}</b></span>${b.id === s.prefs.book ? ico('g-check', 22) : ''}</button>`).join('')}
    </div>
    <div class="sheet-btns"><button class="btn green" data-act="new-book">Adicionar livro</button>${s.prefs.book ? '<button class="btn flat" data-act="set-book" data-id="">Ler sem livro</button>' : ''}</div>`, { label: 'Escolher livro' });
}

export function pageStep(b, full = false) {
  return `<form class="form inline" data-form="page" data-id="${b.id}">
    <div class="duo">
      <label>Parou na página<input name="page" type="number" inputmode="numeric" min="0" value="${b.page || ''}" placeholder="0"></label>
      ${full ? `<label>de um total de<input name="pages" type="number" inputmode="numeric" min="0" max="20000" value="${b.pages || ''}"></label>` : ''}
    </div>
    <button class="btn green">Salvar</button></form>`;
}

// O app entrega aqui o seu jeito de salvar e redesenhar.
export const hooks = { commit: () => {} };

export const bookActions = {
  'pick-book': (d, { state }) => { bookSheet(state); return false; },
  'set-book': (d, { state }) => {
    if (d.id) moveBook(state, d.id, 'lendo');
    else state.prefs.book = null;
    closeSheet();
  },
  'move-book': (d, { state }) => { moveBook(state, d.id, d.to); closeSheet(); },
  'new-book': () => { closeSheet(); bookForm(); return false; },
  book: (d, { state }) => {
    const b = state.books.find((x) => x.id === d.id);
    if (!b) return false;
    const where = bookShelf(state, b);
    const move = (to, label, cls) => `<button class="btn ${cls}" data-act="move-book" data-id="${b.id}" data-to="${to}">${label}</button>`;
    sheet(`
      <div class="sheet-art">${coverView(b, 128)}</div>
      <h2>${esc(b.title)}</h2>
      ${where === 'fim' ? `<p>Terminado em ${longDay(dayKey(b.done))}</p>` : where === 'ler' ? '<p>Na fila para ler.</p>' : pageStep(b, true)}
      <div class="sheet-btns">
        ${where === 'ler' ? move('lendo', 'Começar a ler', 'green') : ''}
        ${where === 'lendo' ? `<button class="btn gold" data-act="finish-book" data-id="${b.id}">Terminei este livro</button>${move('ler', 'Deixar para depois', 'flat')}` : ''}
        ${where === 'fim' ? move('lendo', 'Voltar para Lendo', 'flat') : ''}
        <button class="btn dark" data-act="cover" data-id="${b.id}">${ico('g-camera', 20)}Trocar capa</button>
        <button class="btn flat" data-act="drop-book" data-id="${b.id}">Tirar da estante</button>
      </div>`, { label: b.title });
    return false;
  },
  cover: (d, { state }) => {
    const b = state.books.find((x) => x.id === d.id);
    if (b) coverSheet(b);
    return false;
  },
  'finish-book': (d, { state }) => { finishBook(state, d.id); closeSheet(); leafRain(); toast('Livro terminado', 'trophy'); },
  'drop-book': (d, { commit }) => {
    closeSheet();
    confirmSheet({ title: 'Tirar da estante?', text: 'O livro some da lista. As árvores ficam.', yes: 'Tirar', danger: true }).then((ok) => {
      if (!ok) return;
      removeBook(store.state, d.id);
      commit();
    });
    return false;
  },
};

export const bookForms = {
  page: (f, { state }, form) => {
    const b = state.books.find((x) => x.id === form.dataset.id);
    if (!b) return;
    if (f.has('pages')) b.pages = Math.min(20000, Math.max(0, Math.floor(Number(f.get('pages'))) || 0));
    setPage(state, b.id, Number(f.get('page')));
    if (b.done) { leafRain(); toast('Livro terminado', 'trophy'); }
    closeSheet('page');
  },
};
