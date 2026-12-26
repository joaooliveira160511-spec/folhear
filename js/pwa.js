import { ico } from './art/index.js';
import { sheet, toast } from './dom.js';

let deferred = null;
let lock = null;

export function setupPwa() {
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  addEventListener('appinstalled', () => { deferred = null; toast('Folhear instalado', 'phone'); });
}

export async function install() {
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return toast('Você já está no app instalado', 'phone');
  if (deferred) { deferred.prompt(); deferred = null; return; }
  const apple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/mac/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  await sheet(`
    <div class="sheet-art">${ico('phone', 120)}</div>
    <h2>Instalar no celular</h2>
    <p>${apple ? 'No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.' : 'No menu do navegador, toque em Instalar app ou Adicionar à tela inicial.'}</p>
    <div class="sheet-btns"><button class="btn green" data-close="">Entendi</button></div>`, { label: 'Instalar' });
}

// Mantém a tela acesa no foco total, para o bloqueio automático não secar a árvore.
export async function keepAwake(on) {
  try {
    if (on && !lock && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock?.request('screen');
      lock?.addEventListener('release', () => { lock = null; });
    } else if (!on && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
}

export async function notifyDone(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const opt = { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'folhear', lang: 'pt-BR' };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, opt); else new Notification(title, opt);
  } catch { /* sem aviso, o resultado aparece ao voltar */ }
}

// Guarda as capas da livraria em segundo plano, para elas abrirem na hora.
export function warmCovers(urls) {
  if (!('caches' in window) || navigator.connection?.saveData) return;
  const run = async () => {
    const cache = await caches.open('folhear-capas');
    for (let i = 0; i < urls.length; i += 6) {
      await Promise.all(urls.slice(i, i + 6).map(async (u) => { if (!(await cache.match(u))) await cache.add(u).catch(() => {}); }));
    }
  };
  setTimeout(run, 2500);
}
