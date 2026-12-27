import { store } from '../store.js';
import { rank, stats, goalFor, changeGoal, dayKey, addDays } from '../engine.js';
import { DAILY_GOALS } from '../catalog.js';
import { fromKey, longDay, minutesLabel, WEEK_LETTERS } from '../dates.js';
import { ico } from '../art/index.js';
import { $, bar, esc, num, dec, sheet, closeSheet, toast, confirmSheet } from '../dom.js';
import { avatarView } from './shop.js';
import { install } from '../pwa.js';
import { shelfBar } from './shelf.js';
import { accountCard } from './account.js';
import { cloud } from '../cloud.js';
import { pickFile, cropImage } from '../photo.js';
import { preview } from '../alarm.js';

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

/* ---------- tela ---------- */

export function profileView(s) {
  const r = rank(s), st = stats(s), p = s.profile, goal = goalFor(s, dayKey());
  return `
  <section class="me" aria-label="Perfil">
    <div class="banner">${ico(p.banner, 480)}</div>
    <button class="me-photo" data-act="pick-photo" aria-label="Trocar sua foto">${avatarView(p.avatar, p.frame, 112)}<i>${ico('g-camera', 20)}</i></button>
    <h1>${esc(p.name || 'Sem nome')}<button class="round tiny" data-act="rename" aria-label="Mudar nome">${ico('g-edit', 16)}</button></h1>
    <div class="rank"><b>${r.name}</b>${bar(r.progress, '', 'Próxima patente')}<span>${r.next ? `${r.next.name} com ${num(r.next.hours)} h` : 'Patente máxima'}</span></div>
    <button class="btn dark" data-act="dress">Personalizar</button>
  </section>
  ${accountCard()}
  <section class="stats4" aria-label="Números">
    <div>${ico('hourglass', 40)}<b>${num(Math.floor(r.hours))}</b><span>horas</span></div>
    <div>${ico('carvalho', 44)}<b>${num(st.trees)}</b><span>árvores</span></div>
    <div>${ico('flame', 40)}<b>${num(s.bestStreak)}</b><span>recorde</span></div>
    <div>${ico('books', 42)}<b>${num(st.books)}</b><span>livros</span></div>
  </section>
  <section class="panel"><h2>Últimos 14 dias</h2>${chart(s)}</section>
  ${shelfBar(s)}
  <section class="panel" aria-labelledby="h-goal">
    <h2 id="h-goal">Meta diária</h2>
    <div class="goals5" role="group" aria-label="Meta diária">${DAILY_GOALS.map((g) => `<button data-act="goal" data-id="${g.min}" aria-pressed="${g.min === goal}"><b>${g.min}</b><span>${g.name}</span></button>`).join('')}</div>
    ${s.nextGoal ? `<p class="hint">A partir de amanhã: ${s.nextGoal.min} min</p>` : ''}
  </section>
  <section class="panel rows" aria-label="Ajustes">
    ${window.FolhearNative ? '' : `<button class="set" data-act="install">${ico('phone', 36)}<span class="grow">Instalar no celular</span>${ico('g-right', 18)}</button>`}
    <button class="set" data-act="alarm" role="switch" aria-checked="${s.prefs.alarm}">${ico('alarm', 36)}<span class="grow">Alarme no fim do tempo</span><i class="switch"></i></button>
    ${window.FolhearNative ? '' : `<button class="set" data-act="notify" role="switch" aria-checked="${s.prefs.notify}">${ico('hourglass', 36)}<span class="grow">Notificação no fim</span><i class="switch"></i></button>`}
    <button class="set" data-act="export">${ico('g-download', 24)}<span class="grow">Salvar uma cópia dos dados</span></button>
    <button class="set" data-act="import">${ico('g-upload', 24)}<span class="grow">Restaurar uma cópia</span></button>
    <button class="set danger" data-act="wipe">${ico('g-trash', 24)}<span class="grow">Apagar tudo</span></button>
  </section>`;
}

export const profileActions = {
  'pick-photo': (d, { commit }) => {
    pickFile().then(async (file) => {
      const data = file && (await cropImage(file, { width: 256, height: 256, round: true, title: 'Ajuste sua foto' }));
      if (!data) return;
      store.state.photos.avatar = data;
      store.state.profile.avatar = 'foto';
      commit();
      toast('Foto nova no perfil', 'gift');
    });
    return false;
  },
  'use-photo': (d, { state }) => { state.profile.avatar = 'foto'; },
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
  alarm: (d, { state }) => {
    state.prefs.alarm = !state.prefs.alarm;
    if (state.prefs.alarm) preview(); // para ouvir como é
  },
  notify: async (d, { state, commit }) => {
    if (!state.prefs.notify) {
      if (!('Notification' in window)) return toast('Este navegador não mostra avisos', 'g-info');
      if ((await Notification.requestPermission()) !== 'granted') return toast('Os avisos estão bloqueados no navegador', 'g-info');
    }
    store.state.prefs.notify = !store.state.prefs.notify;
    commit();
  },
  export: (d, { state }) => {
    // No app Android, quem grava o arquivo é o próprio aparelho.
    if (window.FolhearNative) { window.FolhearNative.saveFile(`folhear-${dayKey()}.json`, JSON.stringify(state)); return false; }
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
      .then((ok) => { if (ok) { cloud.signOut(); localStorage.removeItem('folhear:owner'); store.reset(); location.reload(); } });
    return false;
  },
};

export const profileForms = {
  name: (f, { state }) => { state.profile.name = String(f.get('name')).trim().slice(0, 24); closeSheet(); },
};
