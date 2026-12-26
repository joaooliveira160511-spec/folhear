// Funciona sem internet: tenta a rede primeiro e cai para o que foi guardado.
const CACHE = 'folhear-4';
const FONTS = 'folhear-fontes';
const COVERS = 'folhear-capas';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/base.css', 'css/views.css',
  'js/app.js', 'js/catalog.js', 'js/dates.js', 'js/dom.js', 'js/engine.js', 'js/pwa.js', 'js/store.js', 'js/config.js', 'js/cloud.js', 'js/photo.js',
  'js/art/index.js', 'js/art/flames.js', 'js/art/trees-a.js', 'js/art/trees-b.js', 'js/art/ui.js', 'js/art/badges.js',
  'js/views/home.js', 'js/views/gauge.js', 'js/views/streak.js', 'js/views/calendar.js', 'js/views/shop.js', 'js/views/goals.js', 'js/views/forest.js', 'js/views/profile.js', 'js/views/books.js', 'js/views/account.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('folhear-') && k !== CACHE && k !== FONTS && k !== COVERS).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const timeout = (ms) => new Promise((_, no) => setTimeout(no, ms));

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    // Revalida sempre, para uma atualização nunca misturar arquivos velhos com novos.
    const res = await Promise.race([fetch(req, { cache: 'no-cache' }), timeout(3000)]);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    const hit = (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' && (await cache.match('index.html')));
    return hit || fetch(req);
  }
}

async function cacheFirst(req, name) {
  const cache = await caches.open(name), hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Capa não muda: sai direto do que já está guardado, sem esperar a rede.
  if (url.origin === location.origin && url.pathname.includes('/capas/')) e.respondWith(cacheFirst(e.request, COVERS));
  else if (url.origin === location.origin) e.respondWith(networkFirst(e.request));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) e.respondWith(cacheFirst(e.request, FONTS));
  else if (url.hostname === 'covers.openlibrary.org' || url.hostname.endsWith('.mzstatic.com')) e.respondWith(cacheFirst(e.request, COVERS));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => (ws[0] ? ws[0].focus() : self.clients.openWindow('./'))));
});
