// Estante, capas e a livraria de onde se escolhe o que ler.
import { store } from '../store.js';
import { addBook, setPage, finishBook, removeBook, dayKey, safeCover } from '../engine.js';
import { BOOK_COLORS, LIBRARY, SHELVES, coverUrl } from '../catalog.js';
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

/* ---------- estante no perfil ---------- */

function shelfRow(b) {
  const p = b.pages ? b.page / b.pages : 0;
  return `<button class="book-row ${b.done ? 'done' : ''}" data-act="book" data-id="${b.id}">
    ${coverView(b, 46)}
    <span class="grow"><b>${esc(b.title)}</b>${b.author ? `<span>${esc(b.author)}</span>` : ''}${b.done ? '' : b.pages ? bar(p, '', b.title) : ''}</span>
    <span class="pg">${b.done ? ico('g-check', 22) : b.pages ? `${Math.floor(p * 100)}%` : b.page ? `p. ${b.page}` : ''}</span></button>`;
}

export function shelfList(s) {
  const all = [...s.books.filter((b) => !b.done), ...s.books.filter((b) => b.done).reverse()];
  return `<div class="book-list">${all.map(shelfRow).join('') || `<div class="empty">${ico('book-open', 72)}<p>Nenhum livro por aqui ainda.</p></div>`}</div>`;
}

/* ---------- livraria ---------- */

const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const JUNK = /^(resumo|resumen|summary|analise|analysis|workbook|libro de trabajo)\b/;

// Apple Books traz as capas oficiais das editoras, em português e em boa resolução.
async function searchApple(q, signal) {
  const params = new URLSearchParams({ term: q, country: 'br', media: 'ebook', limit: '24' });
  const res = await fetch(`https://itunes.apple.com/search?${params}`, { signal });
  if (!res.ok) throw new Error(res.status);
  return (await res.json()).results.map((d) => ({
    src: `ap-${d.trackId}`,
    title: d.trackName,
    author: d.artistName || '',
    pages: 0,
    cover: safeCover((d.artworkUrl100 || '').replace(/\/\d+x\d+bb\./, '/400x600bb.')),
  }));
}

// Reserva para o que não está na Apple Books (livros só impressos, por exemplo).
async function searchOpenLibrary(q, signal) {
  const params = new URLSearchParams({ q, lang: 'pt', limit: '18', fields: 'key,title,author_name,cover_i,number_of_pages_median,editions,editions.title,editions.cover_i,editions.language' });
  const res = await fetch(`https://openlibrary.org/search.json?${params}`, { signal });
  if (!res.ok) throw new Error(res.status);
  return (await res.json()).docs.map((d) => {
    const edition = d.editions?.docs?.[0], pt = edition?.language?.includes('por') ? edition : null;
    // Só a capa da edição em português: capa de outra língua não é a do livro que a pessoa tem.
    return { src: d.key, title: pt?.title || d.title, author: d.author_name?.[0] || '', pages: d.number_of_pages_median || 0, cover: pt?.cover_i ? coverUrl(pt.cover_i, 'L') : '' };
  });
}

async function searchOnline(q, signal) {
  const seen = new Set();
  const clean = (list) => list.filter((x) => (JUNK.test(plain(q)) || !JUNK.test(plain(x.title))) && !seen.has(plain(x.title)) && seen.add(plain(x.title)));
  let found = [];
  try { found = clean(await searchApple(q, signal)); } catch (e) { if (e.name === 'AbortError') throw e; }
  if (found.length) return found;
  return clean(await searchOpenLibrary(q, signal)).sort((a, b) => !!b.cover - !!a.cover);
}

export function library() {
  const picked = new Map();
  let shelf = SHELVES[0][0], query = '', results = null, controller = null;

  return sheet(`
    <h2>Adicionar livros</h2>
    <form class="search" role="search">
      <input type="search" name="q" placeholder="Título ou autoria" aria-label="Buscar livro" autocomplete="off" enterkeyhint="search">
      <button class="round" aria-label="Buscar">${ico('g-search', 20)}</button>
    </form>
    <div class="shelves" role="group" aria-label="Prateleira">${SHELVES.map(([id, n]) => `<button data-shelf="${id}">${n}</button>`).join('')}</div>
    <p class="hint" data-status aria-live="polite"></p>
    <div class="lib-grid" data-grid></div>
    <div class="lib-foot">
      <button class="btn green" data-add disabled>Pôr na estante</button>
      <button class="btn flat" data-manual>Cadastrar à mão</button>
      <small>Capas: Apple Books e Open Library</small>
    </div>`,
  {
    label: 'Adicionar livros',
    cls: 'wide library',
    onOpen: (d) => {
      const grid = $('[data-grid]', d), status = $('[data-status]', d), add = $('[data-add]', d), input = $('input[name=q]', d);
      let shown = [];
      const have = (x) => store.state.books.some((b) => b.src === x.src || plain(b.title) === plain(x.title));
      const card = (x) => {
        const mine = have(x), on = picked.has(x.src);
        return `<button class="lib-card" data-pick="${esc(x.src)}" aria-pressed="${on}" ${mine ? 'disabled' : ''}>
          ${coverView({ id: x.src, cover: x.cover, color: BOOK_COLORS[x.title.length % BOOK_COLORS.length].id }, 84)}
          <b>${esc(x.title)}</b><span>${esc(mine ? 'Na estante' : x.author)}</span><i>${ico('g-check', 18)}</i></button>`;
      };
      const local = () => LIBRARY.filter((x) => (query ? plain(`${x.title} ${x.author}`).includes(plain(query)) : x.shelf === shelf));
      const draw = () => {
        const mine = local();
        const extra = (results || []).filter((r) => !mine.some((m) => plain(m.title) === plain(r.title) || m.cover === r.cover));
        shown = [...mine, ...extra];
        grid.innerHTML = shown.map(card).join('');
        d.querySelectorAll('[data-shelf]').forEach((b) => b.setAttribute('aria-pressed', !query && b.dataset.shelf === shelf));
        add.disabled = !picked.size;
        add.textContent = picked.size > 1 ? `Pôr ${picked.size} na estante` : 'Pôr na estante';
      };
      const search = async () => {
        query = input.value.trim();
        results = null;
        controller?.abort();
        status.textContent = '';
        draw();
        if (query.length < 3) return;
        controller = new AbortController();
        status.textContent = 'Procurando...';
        try {
          results = await searchOnline(query, controller.signal);
          status.textContent = results.length || shown.length ? '' : 'Nada encontrado. Cadastre à mão.';
        } catch (e) {
          if (e.name === 'AbortError') return;
          status.textContent = 'Sem conexão com o catálogo.';
        }
        draw();
      };

      $('form', d).addEventListener('submit', (e) => { e.preventDefault(); input.blur(); search(); });
      input.addEventListener('input', () => { if (!input.value) search(); });
      d.addEventListener('click', (e) => {
        const s = e.target.closest('[data-shelf]'), p = e.target.closest('[data-pick]');
        if (s) { shelf = s.dataset.shelf; input.value = ''; search(); s.scrollIntoView({ inline: 'center', block: 'nearest' }); d.querySelector('[data-grid]').scrollIntoView({ block: 'nearest' }); }
        else if (p) {
          const x = shown.find((y) => y.src === p.dataset.pick);
          if (picked.has(x.src)) picked.delete(x.src); else picked.set(x.src, x);
          p.setAttribute('aria-pressed', picked.has(x.src));
          add.disabled = !picked.size;
          add.textContent = picked.size > 1 ? `Pôr ${picked.size} na estante` : 'Pôr na estante';
        } else if (e.target.closest('[data-manual]')) { d.close(); bookForm(); }
        else if (e.target.closest('[data-add]')) {
          const s2 = store.state, current = s2.prefs.book;
          const added = [...picked.values()].map((x, i) => addBook(s2, { ...x, color: BOOK_COLORS[(s2.books.length + i) % BOOK_COLORS.length].id }));
          s2.prefs.book = current || added[0]?.id || null;
          d.close();
          hooks.commit();
          toast(added.length > 1 ? `${added.length} livros na estante` : 'Livro na estante', 'books');
        }
      });
      draw();
    },
  });
}

/* ---------- cadastro à mão ---------- */

export function bookForm() {
  let photo = '';
  return sheet(`
    <h2>Novo livro</h2>
    <form class="form">
      <button type="button" class="photo-drop" data-shot>${ico('g-camera', 30)}<span>Foto da capa</span></button>
      <label>Título<input name="title" required maxlength="80" autocomplete="off"></label>
      <label>Autoria<input name="author" maxlength="60" autocomplete="off"></label>
      <label>Páginas<input name="pages" type="number" inputmode="numeric" min="1" max="20000"></label>
      <fieldset><legend>Cor</legend><div class="covers">${BOOK_COLORS.map((c, i) => `<label class="cover" style="${bookVars(c.id)}"><input class="sr" type="radio" name="color" value="${c.id}" ${i ? '' : 'checked'}><span class="sr">${c.id}</span>${ico('book', 40)}</label>`).join('')}</div></fieldset>
      <button class="btn green">Pôr na estante</button>
    </form>`,
  {
    label: 'Novo livro',
    onOpen: (d) => {
      const shot = $('[data-shot]', d);
      shot.addEventListener('click', async () => {
        const file = await pickFile();
        const data = file && (await cropImage(file, { width: 240, height: 360, title: 'Enquadre a capa' }));
        if (!data) return;
        photo = data;
        shot.innerHTML = `<img src="${data}" alt="Capa escolhida">`;
      });
      $('form', d).addEventListener('submit', (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const b = addBook(store.state, { ...Object.fromEntries(f), pages: Number(f.get('pages')) });
        if (!b) return;
        if (photo) store.state.photos[b.id] = photo;
        d.close();
        hooks.commit();
      });
    },
  });
}

/* ---------- livro atual do cronômetro ---------- */

export function bookSheet(s) {
  const open = s.books.filter((b) => !b.done);
  if (!open.length) return library();
  return sheet(`
    <h2>Qual livro?</h2>
    <div class="book-list">
      ${open.map((b) => `<button class="book-row" data-act="set-book" data-id="${b.id}" aria-pressed="${b.id === s.prefs.book}">${coverView(b, 40)}<span class="grow"><b>${esc(b.title)}</b></span>${b.id === s.prefs.book ? ico('g-check', 22) : ''}</button>`).join('')}
    </div>
    <div class="sheet-btns"><button class="btn green" data-act="new-book">Adicionar livros</button>${s.prefs.book ? '<button class="btn flat" data-act="set-book" data-id="">Ler sem livro</button>' : ''}</div>`, { label: 'Escolher livro' });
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
  'set-book': (d, { state }) => { state.prefs.book = d.id || null; closeSheet(); },
  'new-book': () => { closeSheet(); library(); return false; },
  book: (d, { state }) => {
    const b = state.books.find((x) => x.id === d.id);
    if (!b) return false;
    sheet(`
      <div class="sheet-art">${coverView(b, 128)}</div>
      <h2>${esc(b.title)}</h2>
      ${b.done ? `<p>Terminado em ${longDay(dayKey(b.done))}</p>` : pageStep(b, true)}
      <div class="sheet-btns">
        ${b.done ? '' : `<button class="btn gold" data-act="finish-book" data-id="${b.id}">Terminei este livro</button>`}
        <button class="btn dark" data-act="cover-photo" data-id="${b.id}">${ico('g-camera', 20)}Foto da capa</button>
        <button class="btn flat" data-act="drop-book" data-id="${b.id}">Tirar da estante</button>
      </div>`, { label: b.title });
    return false;
  },
  'cover-photo': (d, { commit }) => {
    pickFile().then(async (file) => {
      const data = file && (await cropImage(file, { width: 240, height: 360, title: 'Enquadre a capa' }));
      if (!data) return;
      store.state.photos[d.id] = data;
      closeSheet();
      commit();
      toast('Capa nova', 'books');
    });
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
