// =====================================================================
// Bogatyr v6.8 : serveur facultatif (Cloudflare Workers gratuit, voir serveur/LISEZMOI.md)
//  • vraies notifications : rappels de séance et pesée du mois (iPhone : appli installée sur l’écran d’accueil, iOS 16.4+)
//  • sauvegarde en ligne CHIFFRÉE sur le téléphone avec un code secret : le serveur ne peut pas lire les données
// Sans serveur configuré, l’appli fonctionne exactement comme avant (100 % sur le téléphone).
// =====================================================================
const APP_HOST = 'https://sport-suivi.bogatyr.workers.dev'; /* SEULE adresse à changer si le sous-domaine Cloudflare change */
const SRV_DEF = typeof location !== 'undefined' && /\.workers\.dev$/.test(location.hostname) ? location.origin : APP_HOST; // serveur de l’appli (modifiable dans les réglages)
const SRV = () => (S.server == null ? SRV_DEF : S.server).replace(/\/+$/, '').replace(/\/api$/, '');
const rid = (n = 24) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const devId = () => S.devId || (S.devId = rid(12));

// ---------- notifications ----------
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const u8 = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };

// ---------- sauvegarde chiffrée ----------
const CODE_AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => [...crypto.getRandomValues(new Uint8Array(20))].map(b => CODE_AB[b % CODE_AB.length]).join('').match(/.{5}/g).join('-');
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
let SYNC = { busy: false, t: null, k: null };
const SYNC_MAX = 9.5 * 1024 * 1024;
/* Tracés GPS pour la sauvegarde en ligne : allégés (≈ 1 m de précision), du plus récent au plus ancien */
const trkSlim = P => (P || []).map(p => Array.isArray(p) ? p.map((v, i) => typeof v !== 'number' ? v : i < 2 ? Math.round(v * 1e5) / 1e5 : Math.round(v * 10) / 10) : p);
