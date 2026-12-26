// Cartão de conta no perfil e o diálogo de entrar.
import { cloud, authMessage } from '../cloud.js';
import { ico } from '../art/index.js';
import { $, esc, sheet, toast, confirmSheet } from '../dom.js';

const STATUS = { ok: 'Tudo salvo na sua conta', sync: 'Salvando...', offline: 'Sem internet, salva depois', error: 'Não consegui salvar agora' };
export const statusText = () => STATUS[cloud.status];

export function accountCard() {
  if (!cloud.email) {
    return `<section class="panel account invite" aria-labelledby="h-acc">
      <h2 id="h-acc">Cadastre seu email</h2>
      <p class="hint">Sua ofensiva, floresta e livros salvos em qualquer aparelho.</p>
      <button class="btn green" data-act="signup">Cadastrar email</button>
      <button class="btn flat" data-act="login">Já tenho conta</button></section>`;
  }
  return `<section class="panel account" aria-labelledby="h-acc"><h2 id="h-acc">Sua conta</h2>
    <b class="who">${esc(cloud.email)}</b>
    <p class="hint" data-sync aria-live="polite">${statusText()}</p>
    <div class="acc-btns"><button class="btn dark small" data-act="logout">Sair</button><button class="btn flat small" data-act="destroy-account">Excluir conta</button></div>
  </section>`;
}

// Enquanto o servidor de contas não é ligado, diz isso com clareza em vez de falhar.
const notReady = () => sheet(`
  <h2>Falta pouco</h2>
  <p>O cadastro por email ainda não foi ligado. Enquanto isso, guarde uma cópia dos seus dados.</p>
  <div class="sheet-btns">
    <button class="btn green" data-act="export" data-close="">Salvar uma cópia</button>
    <button class="btn flat" data-close="">Fechar</button>
  </div>`, { label: 'Cadastro por email' });

export function authSheet({ over = false, create = false } = {}) {
  if (!cloud.ready) return notReady();
  return sheet(`
    <h2 data-title>${create ? 'Criar conta' : 'Entrar'}</h2>
    <form class="form">
      <label>Email<input name="email" type="email" required autocomplete="email" inputmode="email"></label>
      <label>Senha<input name="password" type="password" required minlength="6" autocomplete="${create ? 'new-password' : 'current-password'}"></label>
      <p class="form-error" role="alert" hidden></p>
      <button class="btn green" data-go>${create ? 'Criar conta' : 'Entrar'}</button>
    </form>
    <div class="sheet-btns">
      <button class="btn flat" data-switch>${create ? 'Já tenho conta' : 'Criar uma conta'}</button>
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
  signup: () => { authSheet({ create: true }); return false; },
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
