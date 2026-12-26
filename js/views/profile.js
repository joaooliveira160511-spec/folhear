import { store } from '../store.js';
import { rank, stats, goalFor, changeGoal, addBook, setPage, finishBook, dayKey, addDays } from '../engine.js';
import { DAILY_GOALS, BOOK_COLORS } from '../catalog.js';
import { fromKey, longDay, minutesLabel, WEEK_LETTERS } from '../dates.js';
import { ico } from '../art/index.js';
import { $, bar, esc, num, dec, sheet, closeSheet, toast, confirmSheet, leafRain } from '../dom.js';
import { avatarView } from './shop.js';
import { install } from '../pwa.js';

const bookVars = (id) => (BOOK_COLORS.find((c) => c.id === id) || BOOK_COLORS[0]).c.map((c, i) => `--b${i + 1}:${c}`).join(';');

/* ---------- gráfico dos últimos 14 dias ---------- */

function chart(s) {
  const today = dayKey(), days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const mins = days.map((k) => Math.floor((s.days[k]?.s || 0) / 60 + 0.01)), goal = goalFor(s, today);
  const step = [15, 30, 60, 120, 180, 240].find((x) => x * 3 >= Math.max(goal * 1.15, ...mins)) || 300;
  const max = step * 3, y = (m) => 150 - (m / max) * 136, bw = 15, gap = 294 / 14;
  const label = (m) => (m >= 60 ? `${dec(m / 60)}h` : String(m));
  return `
  <div class="chart" data-chart>
    <svg viewBox="0 0 330 176" role="group" aria-label="Minutos lidos por dia, últimos 14 dias">
      ${[0, 1, 2, 3].map((i) => `<path class="${i ? 'grid' : 'base'}" d="M30 ${y(i * step)}H326"/><text class="ax" x="24" y="${y(i * step) + 3.5}" text-anchor="end">${i ? label(i * step) : 0}</text>`).join('')}
      ${days.map((k, i) => {
        const x = 32 + i * gap + (gap - bw) / 2, h = Math.max(0, 150 - y(mins[i])), r = Math.min(4, h);
        return `<g class="col" tabindex="0" role="img" aria-label="${longDay(k)}: ${mins[i]} minutos" data-tip="${minutesLabel(mins[i])}|${longDay(k)}" data-x="${((x + bw / 2) / 330) * 100}" data-y="${(y(mins[i]) / 176) * 100}">
          <rect class="hit" x="${32 + i * gap}" y="8" width="${gap}" height="164"/>
          ${h ? `<path class="mark" d="M${x} 150v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>` : ''}
          <text class="ax ${k === today ? 'now' : ''}" x="${x + bw / 2}" y="168" text-anchor="middle">${WEEK_LETTERS[fromKey(k).getDay()]}</text></g>`;
      }).join('')}
      <path class="goal" d="M30 ${y(goal)}H326"/>
    </svg>
    <div class="tip" hidden></div>
    <p class="goal-key"><i></i>Meta: ${goal} min</p>
  </div>`;
}

export function mountProfile(root) {
  const box = $('[data-chart]', root), tip = box && $('.tip', box);
  if (!box) return;
  const show = (g) => {
    const [v, d] = g.dataset.tip.split('|');
    tip.replaceChildren(Object.assign(document.createElement('b'), { textContent: v }), Object.assign(document.createElement('span'), { textContent: d }));
    tip.hidden = false;
    tip.style.left = `${Math.min(80, Math.max(20, g.dataset.x))}%`;
    tip.style.top = `calc((100% - 28px) * ${g.dataset.y / 100})`;
  };
  box.querySelectorAll('.col').forEach((g) => {
    g.addEventListener('pointerenter', () => show(g));
    g.addEventListener('focus', () => show(g));
    g.addEventListener('blur', () => { tip.hidden = true; });
  });
  box.addEventListener('pointerleave', () => { tip.hidden = true; });
}

/* ---------- estante ---------- */

function shelfRow(b) {
  const p = b.pages ? b.page / b.pages : 0;
  return `<button class="book-row ${b.done ? 'done' : ''}" data-act="book" data-id="${b.id}">
    <span style="${bookVars(b.color)}">${ico('book', 52)}</span>
    <span class="grow"><b>${esc(b.title)}</b>${b.author ? `<span>${esc(b.author)}</span>` : ''}${b.done ? '' : b.pages ? bar(p, '', b.title) : ''}</span>
    <span class="pg">${b.done ? ico('g-check', 22) : b.pages ? `${Math.floor(p * 100)}%` : b.page ? `p. ${b.page}` : ''}</span></button>`;
}

export const bookForm = () => sheet(`
  <h2>Novo livro</h2>
  <form class="form" data-form="book">
    <label>Título<input name="title" required maxlength="80" autocomplete="off"></label>
    <label>Autoria<input name="author" maxlength="60" autocomplete="off"></label>
    <label>Páginas<input name="pages" type="number" inputmode="numeric" min="1" max="20000"></label>
    <fieldset><legend>Capa</legend><div class="covers">${BOOK_COLORS.map((c, i) => `<label class="cover" style="${bookVars(c.id)}"><input class="sr" type="radio" name="color" value="${c.id}" ${i ? '' : 'checked'}><span class="sr">${c.id}</span>${ico('book', 44)}</label>`).join('')}</div></fieldset>
    <button class="btn green">Pôr na estante</button>
  </form>`, { label: 'Novo livro' });

export function bookSheet(s) {
  const open = s.books.filter((b) => !b.done);
  if (!open.length) return bookForm();
  return sheet(`
    <h2>Qual livro?</h2>
    <div class="book-list">
      ${open.map((b) => `<button class="book-row" data-act="set-book" data-id="${b.id}" aria-pressed="${b.id === s.prefs.book}"><span style="${bookVars(b.color)}">${ico('book', 46)}</span><span class="grow"><b>${esc(b.title)}</b></span>${b.id === s.prefs.book ? ico('g-check', 22) : ''}</button>`).join('')}
    </div>
    <div class="sheet-btns"><button class="btn green" data-act="new-book">Novo livro</button>${s.prefs.book ? '<button class="btn flat" data-act="set-book" data-id="">Ler sem livro</button>' : ''}</div>`, { label: 'Escolher livro' });
}

/* ---------- tela ---------- */

export function profileView(s) {
  const r = rank(s), st = stats(s), p = s.profile, goal = goalFor(s, dayKey());
  const reading = s.books.filter((b) => !b.done), done = s.books.filter((b) => b.done);
  return `
  <section class="me" aria-label="Perfil">
    <div class="banner">${ico(p.banner, 480)}</div>
    ${avatarView(p.avatar, p.frame, 112)}
    <h1>${esc(p.name || 'Sem nome')}<button class="round tiny" data-act="rename" aria-label="Mudar nome">${ico('g-edit', 16)}</button></h1>
    <div class="rank"><b>${r.name}</b>${bar(r.progress, '', 'Próxima patente')}<span>${r.next ? `${r.next.name} com ${num(r.next.hours)} h` : 'Patente máxima'}</span></div>
    <button class="btn dark" data-act="dress">Personalizar</button>
  </section>
  <section class="stats4" aria-label="Números">
    <div>${ico('hourglass', 40)}<b>${num(Math.floor(r.hours))}</b><span>horas</span></div>
    <div>${ico('carvalho', 44)}<b>${num(st.trees)}</b><span>árvores</span></div>
    <div>${ico('flame', 40)}<b>${num(s.bestStreak)}</b><span>recorde</span></div>
    <div>${ico('books', 42)}<b>${num(st.books)}</b><span>livros</span></div>
  </section>
  <section class="panel"><h2>Últimos 14 dias</h2>${chart(s)}</section>
  <section class="panel" aria-labelledby="h-shelf">
    <div class="head"><h2 id="h-shelf">Estante</h2><button class="btn green small" data-act="new-book">${ico('g-plus', 18)}Livro</button></div>
    <div class="book-list">${[...reading, ...done.reverse()].map(shelfRow).join('') || `<div class="empty">${ico('book-open', 72)}<p>Nenhum livro por aqui ainda.</p></div>`}</div>
  </section>
  <section class="panel" aria-labelledby="h-goal">
    <h2 id="h-goal">Meta diária</h2>
    <div class="goals5" role="group" aria-label="Meta diária">${DAILY_GOALS.map((g) => `<button data-act="goal" data-id="${g.min}" aria-pressed="${g.min === goal}"><b>${g.min}</b><span>${g.name}</span></button>`).join('')}</div>
    ${s.nextGoal ? `<p class="hint">A partir de amanhã: ${s.nextGoal.min} min</p>` : ''}
  </section>
  <section class="panel rows" aria-label="Ajustes">
    <button class="set" data-act="install">${ico('phone', 36)}<span class="grow">Instalar no celular</span>${ico('g-right', 18)}</button>
    <button class="set" data-act="notify" role="switch" aria-checked="${s.prefs.notify}">${ico('hourglass', 36)}<span class="grow">Avisar quando o tempo acabar</span><i class="switch"></i></button>
    <button class="set" data-act="export">${ico('g-download', 24)}<span class="grow">Salvar uma cópia dos dados</span></button>
    <button class="set" data-act="import">${ico('g-upload', 24)}<span class="grow">Restaurar uma cópia</span></button>
    <button class="set danger" data-act="wipe">${ico('g-trash', 24)}<span class="grow">Apagar tudo</span></button>
  </section>`;
}

export function pageStep(b) {
  return `<form class="form inline" data-form="page" data-id="${b.id}">
    <label>Parou em que página?<input name="page" type="number" inputmode="numeric" min="0" ${b.pages ? `max="${b.pages}"` : ''} value="${b.page || ''}" placeholder="0"></label>
    <button class="btn green">Salvar</button></form>`;
}

export const profileActions = {
  'pick-book': (d, { state }) => { bookSheet(state); return false; },
  'set-book': (d, { state }) => { state.prefs.book = d.id || null; closeSheet(); },
  'new-book': () => { closeSheet(); bookForm(); return false; },
  book: (d, { state }) => {
    const b = state.books.find((x) => x.id === d.id);
    if (!b) return false;
    sheet(`
      <div class="sheet-art" style="${bookVars(b.color)}">${ico('book', 120)}</div>
      <h2>${esc(b.title)}</h2>
      ${b.done ? `<p>Terminado em ${longDay(dayKey(b.done))}</p>` : pageStep(b)}
      <div class="sheet-btns">
        ${b.done ? '' : `<button class="btn gold" data-act="finish-book" data-id="${b.id}">Terminei este livro</button>`}
        <button class="btn flat" data-act="drop-book" data-id="${b.id}">Tirar da estante</button>
      </div>`, { label: b.title });
    return false;
  },
  'finish-book': (d, { state }) => { finishBook(state, d.id); closeSheet(); leafRain(); toast('Livro terminado', 'trophy'); },
  'drop-book': (d, { commit }) => {
    closeSheet();
    confirmSheet({ title: 'Tirar da estante?', text: 'O livro some da lista. As árvores ficam.', yes: 'Tirar', danger: true }).then((ok) => {
      if (!ok) return;
      const st = store.state;
      st.books = st.books.filter((b) => b.id !== d.id);
      if (st.prefs.book === d.id) st.prefs.book = null;
      commit();
    });
    return false;
  },
  rename: (d, { state }) => {
    sheet(`<h2>Seu nome</h2><form class="form" data-form="name"><label>Nome<input name="name" maxlength="24" value="${esc(state.profile.name)}" autocomplete="nickname"></label><button class="btn green">Salvar</button></form>`, { label: 'Seu nome' });
    return false;
  },
  goal: (d, { state }) => {
    const r = changeGoal(state, Number(d.id));
    if (r === 'pact') toast('Com um pacto valendo, a meta não baixa', 'pact');
    if (r === 'tomorrow') toast('A meta menor começa amanhã', 'hourglass');
    if (r === 'now') toast('Meta maior, valendo já', 'flame');
  },
  install: () => { install(); return false; },
  notify: async (d, { state, commit }) => {
    if (!state.prefs.notify) {
      if (!('Notification' in window)) return toast('Este navegador não mostra avisos', 'g-info');
      if ((await Notification.requestPermission()) !== 'granted') return toast('Os avisos estão bloqueados no navegador', 'g-info');
    }
    store.state.prefs.notify = !store.state.prefs.notify;
    commit();
  },
  export: (d, { state }) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
    a.download = `folhear-${dayKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return false;
  },
  import: (d, { commit }) => {
    const i = Object.assign(document.createElement('input'), { type: 'file', accept: 'application/json,.json' });
    i.onchange = async () => {
      let raw = null;
      try { raw = JSON.parse(await i.files[0].text()); } catch { /* arquivo ilegível cai no aviso abaixo */ }
      if (!raw?.days || !Array.isArray(raw.sessions)) return toast('Esse arquivo não é uma cópia do Folhear', 'g-info');
      const ok = await confirmSheet({ title: 'Trocar pelos dados da cópia?', text: `A cópia tem ${raw.sessions.length} sessões. O que está no app agora será substituído.`, yes: 'Trocar', danger: true });
      if (ok && store.replace(raw)) { commit(); toast('Cópia restaurada', 'g-check'); }
    };
    i.click();
    return false;
  },
  wipe: () => {
    confirmSheet({ title: 'Apagar tudo?', text: 'Ofensiva, floresta, diamantes e livros somem deste aparelho. Não dá para desfazer.', yes: 'Apagar tudo', danger: true })
      .then((ok) => { if (ok) { store.reset(); location.reload(); } });
    return false;
  },
};

export const profileForms = {
  book: (f, { state }) => { if (addBook(state, { ...Object.fromEntries(f), pages: Number(f.get('pages')) })) closeSheet(); },
  name: (f, { state }) => { state.profile.name = String(f.get('name')).trim().slice(0, 24); closeSheet(); },
  page: (f, { state }, form) => {
    const b = setPage(state, form.dataset.id, Number(f.get('page')));
    if (b?.done) { leafRain(); toast('Livro terminado', 'trophy'); }
    closeSheet('page');
  },
};
