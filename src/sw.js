// Cache hors ligne (généré par build.sh) : tout s’ouvre depuis le téléphone d’abord ; la version suivante se prépare en arrière-plan.
// Les photos vont dans un cache permanent (gardé d'une version à l'autre) ; seules les photos de base sont préchargées,
// (préchargement des ~5 Mo d’images de base seulement en Wi-Fi) les 1 400 photos de la bibliothèque complète s'enregistrent à la consultation ou via « Télécharger toutes les photos ».
const CACHE = 'apexfit-/*HASH*/', IMGC = 'apexfit-img-v1', MPC = 'apexfit-mp-0.10.35-lite1', VOXC = 'apexfit-voix', OCRC = 'apexfit-ocr-7.0.0'; // MPC : moteur d'analyse vidéo (téléchargé à la première utilisation seulement)
const CORE = ['./', 'manifest.webmanifest', 'icons/icon.svg?v=bog4', 'icons/icon-192.png?v=bog4', 'icons/apple-touch-icon.png?v=bog4', 'fonts/RussoOne.ttf', 'icons/logo.svg', 'fonts/Anton.woff2', 'fonts/BarlowCondensed.woff2', 'fonts/Barlow-500.ttf', 'fonts/Barlow-700.ttf', 'fonts/BarlowCondensed-700.ttf', ...[...Array(9)].flatMap((_, i) => ['', '-1', '-2', '-3'].map(g => `rangs/${i}${g}.webp`)), 'rangs/9.webp', ...'audio balance ballon barre barres batterie bloc bouclier calc camera chrono cible coeur crayon disque etoile feuille flamme galets kettle loupe maison metre pans pin pions pousse rames roue sifflet tapis trophee'.split(' ').map(n => `objets/${n}.webp`), 'confidentialite.html', 'mentions-legales.html', 'cgu.html', 'legal/style.css', 'libx-consignes.json'];
const IMGS = /*IMGS*/;
// v25.3 : une page « redirigée » (l’hébergeur renvoie index.html vers /) est refusée par les téléphones quand elle sort du cache → on en garde une copie simple
const plain = async r => { if (!r.redirected) return r; const h = new Headers(r.headers); h.delete('content-encoding'); h.delete('content-length'); return new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: h }); };
self.addEventListener('install', e => {
  // tout ou rien : la nouvelle version ne remplace l’ancienne que si tous ses fichiers sont arrivés
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(async u => { const r = await fetch(new Request(u, { cache: 'reload' })); if (!r.ok) throw new Error(u + ' ' + r.status); return c.put(u, await plain(r)); })))); self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE && x !== IMGC && x !== MPC && x !== VOXC && x !== OCRC && x !== 'apexfit-cfg' && x !== 'apexfit-map').map(x => caches.delete(x)))).then(() => self.clients.claim()));
  const cn = self.navigator && navigator.connection; if (cn && (cn.saveData || cn.type === 'cellular' || /2g/.test(cn.effectiveType || ''))) return; /* pas de préchargement des photos en 4G ou économie de données */
  caches.open(IMGC).then(async c => { for (let i = 0; i < IMGS.length; i += 20) await Promise.all(IMGS.slice(i, i + 20).map(u => c.match(u).then(m => m || c.add(u)).catch(() => {}))); });
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
// notifications (serveur facultatif) : le message est vide, on va chercher le texte sur le serveur
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let m = { title: 'Bogatyr', body: 'Ouvrez l’appli', url: './' };
    try { const c = await (await caches.open('apexfit-cfg')).match('cfg'), cfg = c && await c.json(); if (cfg) m = await (await fetch(cfg.srv + '/msg/' + cfg.id)).json(); } catch (x) {}
    return self.registration.showNotification(m.title, { body: m.body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: m.url || './' }, tag: 'apexfit' });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL((e.notification.data || {}).url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => { const w = L.find(c => c.url.startsWith(self.registration.scope)); return w ? w.navigate(url).then(x => (x || w).focus()) : self.clients.openWindow(url); }));
});
// v25.3 : ouverture depuis le téléphone, sans attendre le réseau. Chaque version a son propre cache, rempli en entier à l’installation (en arrière-plan) :
// une nouvelle version publiée change sw.js, le navigateur la prépare, et elle s’affiche à l’ouverture suivante.
// Toujours par le réseau : « ?maj= » (bouton Installer) et tout ce que l’appli demande en « no-store » (vérifier la version).
async function fromPhone(req, u) {
  const c = await caches.open(CACHE), dir = new URL(self.registration.scope).pathname, p = u.pathname.slice(dir.length), app = req.mode === 'navigate' && /^(index(\.html)?)?$/.test(p);
  if (req.cache === 'no-store') return fetch(req);
  const key = app ? './' : req.mode === 'navigate' && /^[a-z-]+$/.test(p) ? p + '.html' : req, force = app && u.searchParams.has('maj'), hit = force ? null : await c.match(key, { ignoreSearch: req.mode === 'navigate' }); if (hit) return hit;
  try { const r = await fetch(req); if (r.ok) { const k = await plain(r.clone()); await c.put(key, k).catch(() => {}); } return r; } catch (x) { return (await c.match(key, { ignoreSearch: true })) || Response.error(); }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // cartes hors ligne : tuiles, polices et relief déjà téléchargés servis depuis le cache
  if (e.request.method === 'GET' && (/(^|\.)openfreemap\.org$/.test(u.hostname) || (u.hostname === 's3.amazonaws.com' && u.pathname.startsWith('/elevation-tiles-prod/')))) {
    const json = /\.json$|\/styles\/|\/planet$/.test(u.pathname) && !/sprite/.test(u.pathname);
    e.respondWith(caches.open('apexfit-map').then(c => c.match(e.request, { ignoreVary: true }).then(m => json ? fetch(e.request).then(r => r.ok ? r : (m || r)).catch(() => m || Response.error()) : (m || fetch(e.request))))); return;
  }
  // analyse vidéo : aucune statistique d'usage envoyée à Google (bloqué par sécurité, même si la version utilisée n'en envoie pas)
  if (/(^|\.)(odml\.pa\.googleapis\.com|play\.googleapis\.com|firebaselogging-pa\.googleapis\.com)$/.test(u.hostname)) { e.respondWith(new Response(null, { status: 204 })); return; }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/^\/(api|sync|me|top|coach|strava|fr|feed|msg|grp|ch|act|react|health|vapid)(\/|$)/.test(u.pathname)) return; // réponses du serveur : jamais en cache (sauvegarde, classement…)
  if (u.pathname.includes('/mp/')) { e.respondWith(caches.open(MPC).then(c => c.match(e.request, { ignoreSearch: true }).then(m => m || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return; }
  if (u.pathname.includes('/ocr/')) { e.respondWith(caches.open(OCRC).then(c => c.match(e.request, { ignoreSearch: true }).then(m => m || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return; } // lecture des captures : téléchargée une fois, puis hors ligne
  if (u.pathname.includes('/voix/')) { e.respondWith(caches.open(VOXC).then(c => c.match(e.request).then(m => m || fetch(e.request).then(async r => { if (r.ok) { const p = u.pathname.split('/').pop().split('-')[0] + '-'; for (const k of await c.keys()) if (new URL(k.url).pathname.split('/').pop().startsWith(p)) await c.delete(k); c.put(e.request, r.clone()); } return r; })))); return; }
  if (u.pathname.includes('/img/')) { e.respondWith(caches.open(IMGC).then(c => c.match(e.request).then(m => m || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return; }
  e.respondWith(fromPhone(e.request, u));
});
