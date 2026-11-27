// Cache hors ligne (généré par build.sh) : page en « réseau d'abord », images en « cache d'abord ».
// Les photos vont dans un cache permanent (gardé d'une version à l'autre) ; seules les photos de base sont préchargées,
// les 1 400 photos de la bibliothèque complète s'enregistrent à la consultation ou via « Télécharger toutes les photos ».
const CACHE = 'apexfit-/*HASH*/', IMGC = 'apexfit-img-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
const IMGS = /*IMGS*/;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE && x !== IMGC).map(x => caches.delete(x)))).then(() => self.clients.claim()));
  caches.open(IMGC).then(async c => { for (let i = 0; i < IMGS.length; i += 20) await Promise.all(IMGS.slice(i, i + 20).map(u => c.match(u).then(m => m || c.add(u)).catch(() => {}))); });
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/img/')) { e.respondWith(caches.open(IMGC).then(c => c.match(e.request).then(m => m || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return; }
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
