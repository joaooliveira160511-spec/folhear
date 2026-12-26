// Cartão de conta no perfil e o diálogo de entrar.
import { cloud, authMessage } from '../cloud.js';
import { ico } from '../art/index.js';
import { $, esc, sheet, toast, confirmSheet } from '../dom.js';

const STATUS = { ok: 'Tudo salvo na sua conta', sync: 'Salvando...', offline: 'Sem internet, salva depois', error: 'Não consegui salvar agora' };
export const statusText = () => STATUS[cloud.status];

export function accountCard() {
  if (!cloud.ready) return '';
  if (!cloud.email) {
    return `<section class="panel account" aria-labelledby="h-acc"><h2 id="h-acc">Conta</h2>
      <p class="hint">Entre com seu email para levar tudo para outro aparelho.</p>
      <button class="btn green" data-act="login">Entrar ou criar conta</button></section>`;
  }
  return `<section class="panel account" aria-labelledby="h-acc"><h2 id="h-acc">Conta</h2>
    <b class="who">${esc(cloud.email)}</b>
    <p class="hint" data-sync aria-live="polite">${statusText()}</p>
    <div class="acc-btns"><button class="btn dark small" data-act="logout">Sair</button><button class="btn flat small" data-act="destroy-account">Excluir conta</button></div>
  </section>`;
}

export function authSheet({ over = false } = {}) {
  let create = false;
  return sheet(`
    <h2 data-title>Entrar</h2>
    <form class="form">
      <label>Email<input name="email" type="email" required autocomplete="email" inputmode="email"></label>
      <label>Senha<input name="password" type="password" required minlength="6" autocomplete="current-password"></label>
      <p class="form-error" role="alert" hidden></p>
      <button class="btn green" data-go>Entrar</button>
    </form>
    <div class="sheet-btns">
      <button class="btn flat" data-switch>Criar uma conta</button>
      <button class="btn flat" data-forgot>Esqueci a senha</button>
    </div>`,
  {
    label: 'Conta',
    over,
    onOpen: (d) => {
      const form = $('form', d), error = $('.form-error', d), go = $('[data-go]', d);
      const say = (t) => { error.textContent = t; error.hidden = !t; };
      $('[data-switch]', d).addEventListener('click', (e) => {
        create = !create;
        $('[data-title]', d).textContent = create ? 'Criar conta' : 'Entrar';
        go.textContent = create ? 'Criar conta' : 'Entrar';
        e.target.textContent = create ? 'Já tenho conta' : 'Criar uma conta';
        form.password.autocomplete = create ? 'new-password' : 'current-password';
        say('');
      });
      $('[data-forgot]', d).addEventListener('click', async () => {
        if (!form.email.value || !form.email.checkValidity()) return say('Escreva seu email primeiro.');
        try {
          await cloud.resetPassword(form.email.value.trim());
          say('Se houver conta, o link foi para o seu email.');
        } catch (e) { say(authMessage(e)); }
      });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        say('');
        go.disabled = true;
        try {
          await cloud.signIn(form.email.value.trim(), form.password.value, create);
          d.close('ok');
          toast(create ? 'Conta criada' : 'Você entrou', 'gift');
          hooks.changed();
        } catch (err) {
          say(authMessage(err));
          go.disabled = false;
        }
      });
    },
  });
}

export const hooks = { changed: () => {} };

export const accountActions = {
  login: () => { authSheet(); return false; },
  logout: () => {
    confirmSheet({ title: 'Sair da conta?', text: 'Os dados continuam neste aparelho, só param de sincronizar.', yes: 'Sair' })
      .then((ok) => { if (ok) { cloud.signOut(); hooks.changed(); } });
    return false;
  },
  'destroy-account': () => {
    confirmSheet({ art: ico('dead', 120), title: 'Excluir a conta?', text: 'A cópia na nuvem é apagada para sempre. Os dados deste aparelho ficam.', yes: 'Excluir conta', danger: true })
      .then(async (ok) => {
        if (!ok) return;
        try { await cloud.destroy(); toast('Conta excluída', 'g-check'); } catch (e) { toast(authMessage(e), 'g-info'); }
        hooks.changed();
      });
    return false;
  },
};
