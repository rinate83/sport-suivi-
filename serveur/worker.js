// =====================================================================
// Bogatyr — serveur gratuit (Cloudflare Workers)
// Rôle : 1) envoyer les rappels (séances, pesée du mois) en notification
//        2) garder une sauvegarde CHIFFRÉE sur le téléphone (le serveur ne peut pas la lire)
// Installation : voir serveur/LISEZMOI.md
//   - Liaison KV nommée  DB   (Workers KV)
//   - Déclencheur Cron   */15 * * * *
// Aucune clé à créer : le serveur fabrique lui-même ses clés de notification au premier appel.
// =====================================================================
const VERSION = '5.6';
const YMD = /^\d{4}-\d{2}-\d{2}$/;
const CONTACT = 'https://rinate83.github.io/sport-suivi-/';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,X-Stamp,X-Dev,X-Uid,X-Key,X-Member,X-Admin', 'Access-Control-Expose-Headers': 'X-Stamp,X-Dev,X-Read,X-Recv,X-State' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, ...SEC, 'Content-Type': 'application/json' } });
// seuls les vrais services de notification (Apple, Google, Mozilla, Microsoft) : empêche d’utiliser le serveur pour frapper d’autres sites
const PUSH_HOSTS = /^(web\.push\.apple\.com|fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;
const pushUrlOk = e => { try { const u = new URL(e); return u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname) && e.length < 600; } catch (x) { return false; } };
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
/* RGPD : durée de conservation. Toute donnée non mise à jour pendant 13 mois est effacée automatiquement (renouvelée à chaque utilisation). */
const KEEP = { expirationTtl: 400 * 86400 };
const MAX_SYNC = 10 * 1024 * 1024; // sauvegarde compressée : ~100 Ko + les tracés GPS (≈ 10-30 Ko chacun) ; limite KV = 25 Mo
// limite de débit par adresse IP (par instance du serveur) : freine les abus qui épuiseraient le quota gratuit
const RL = new Map();
function limited(req, kind, max, per = 60000) {
  const ip = req.headers.get('CF-Connecting-IP') || '?', k = kind + ':' + ip, now = Date.now(), r = RL.get(k) || { n: 0, t: now };
  if (now - r.t > per) { r.n = 0; r.t = now; } r.n++; RL.set(k, r); if (RL.size > 5000) RL.clear(); return r.n > max;
}
const ID = /^[a-z0-9]{16,64}$/;

// ---------- v5.4 : garde du quota du jour ----------
// Offre gratuite de Cloudflare KV : 1 000 écritures, 1 000 effacements et 1 000 listes par jour, pour tout le monde. Un seul robot pouvait tout consommer.
// Le compte est tenu par un petit objet à part (Durable Object « Garde »), qui n’utilise pas KV. Remise à zéro à minuit UTC, comme chez Cloudflare.
// Connexion : empreinte salée de l’adresse IP (sel tiré au sort chaque jour), jamais l’adresse ; tout est effacé au changement de jour.
// Offre payante : ajouter la variable QUOTA_JOUR (nombre d’écritures par jour) dans Cloudflare, les limites suivent.
// Ne jamais retirer la classe Garde ni sa ligne « migrations » de wrangler.jsonc : Cloudflare refuserait la mise en ligne.
const G_HEURE = 40, G_JOUR = 60; // nouveaux profils (ou sauvegardes, rappels…) par connexion : assez pour un club entier sur le même wifi
export class Garde {
  constructor(state) { this.s = state.storage; this.J = null; this.M = new Map(); }
  async fetch(req) { return new Response(JSON.stringify(await this.faire(await req.json())), { headers: { 'Content-Type': 'application/json' } }); }
  async faire(o) {
    const now = o.now || Date.now(), d = new Date(now).toISOString().slice(0, 10), max = Math.max(1000, +o.max || 0);
    if (!this.J) this.J = (await this.s.get('jour')) || { d: '' };
    if (this.J.d !== d) { this.J = { d, sel: b64u(crypto.getRandomValues(new Uint8Array(16))), w: 0, x: 0, l: 0, nv: 0, no: 0 }; this.M = new Map(); await this.s.deleteAll(); await this.s.put('jour', this.J); }
    const J = this.J, etat = () => ({ d: J.d, w: J.w, x: J.x, l: J.l, nv: J.nv, no: J.no, max });
    if (o.op === 'etat') return etat();
    let k = '', m = null; if (o.ip) { k = 'c:' + b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(J.sel + o.ip))).slice(0, 22); if (!this.M.has(k)) { const v = await this.s.get(k); if (!this.M.has(k)) this.M.set(k, v || { w: 0, x: 0, l: 0, n: {} }); } m = this.M.get(k); }
    const non = async why => { J.no++; await this.s.put('jour', J); return { ok: false, why }; };
    if (o.op === 'plus') { ['w', 'x', 'l'].forEach(c => { const n = Math.max(0, +o[c] || 0); J[c] += n; if (m) m[c] += n; }); await this.s.put('jour', J); if (m) await this.s.put(k, m); return { ok: true }; }
    if (o.op === 'voir') return m && m[o.c] >= max * (o.c === 'l' ? .5 : .25) ? non('connexion') : { ok: true };
    if (o.op === 'neuf') { // nouveau profil, nouvelle sauvegarde… : refusé en premier, pour garder 20 % du quota aux personnes déjà inscrites
      if (J.w >= max * .8) return non('jour'); const h = Math.floor(now / 36e5);
      if (m) { const c = m.n[o.k] || (m.n[o.k] = { h, a: 0, j: 0 }); if (c.h !== h) { c.h = h; c.a = 0; } if (c.a >= G_HEURE || c.j >= G_JOUR) return non(c.j >= G_JOUR ? 'connexion' : 'heure'); c.a++; c.j++; await this.s.put(k, m); }
      if (o.k === 'profil') { J.nv++; await this.s.put('jour', J); } return { ok: true };
    }
    return { ok: false };
  }
}
// ---------- v5.5 : boîte de la montre ----------
// Une petite boîte par liaison téléphone-montre (Durable Object) : la montre voit une séance dès qu’elle est envoyée, sans l’attente de KV ni ses écritures.
// Contenu chiffré par le téléphone et la montre avec une clé que le serveur n’a pas. L’adresse (128 bits, tirée du code) sert de droit d’accès. Effacée après 60 jours sans usage.
const M_ID = /^[0-9a-f]{32}$/, M_B64 = /^[A-Za-z0-9+/=]+$/, M_VIE = 60 * 864e5;
export class Montre {
  constructor(state) { this.s = state.storage; this.att = {}; this.vu = {}; this.dir = null; }
  async alarm() { await this.s.deleteAll(); }
  async fetch(req) { return new Response(JSON.stringify(await this.faire(await req.json())), { headers: { 'Content-Type': 'application/json' } }); }
  async faire(o) {
    const m = (await this.s.get('m')) || null, S = this.s, now = Date.now(), vit = async () => { if (S.setAlarm && (!m || now - (m.al || 0) > 864e5)) { await S.setAlarm(now + M_VIE); return now; } return (m || {}).al || 0; };
    if (o.op === 'dir') return this.direct(o, m);
    if (o.op === 'efface') { this.dir = null; for (const w in this.att) this.att[w](); await S.deleteAll(); if (S.deleteAlarm) await S.deleteAlarm(); return { ok: true }; }
    if (o.op === 'plan') { // téléphone : dépose la séance
      if (!m && !o.neuf) return { ok: false, neuf: 1 };
      const v = String(Math.max(now, m ? +m.v + 1 : 0)); await S.put('d', o.d); await S.put('m', { ...(m || {}), v, al: await vit() }); return { ok: true, v };
    }
    if (!m) return { ok: false, err: 'inconnu' };
    if (o.op === 'get') { // montre : demande la séance
      const n = o.v !== m.v; if (n || now - (m.vu || 0) > 6e4) await S.put('m', { ...m, vu: now, pris: m.v, al: await vit() });
      return { ok: true, v: m.v, ...(n ? { d: await S.get('d') } : {}) };
    }
    if (o.op === 'put') { // montre : dépose un morceau de résultat ; le même morceau renvoyé deux fois ne compte qu’une fois
      const R = (await S.get('r')) || {}; if (!R[o.k]) { if (Object.keys(R).length >= 20) return { ok: false, err: 'boîte pleine' }; R[o.k] = o.n; await S.put('r', R); }
      if (o.i >= R[o.k]) return { ok: false, err: 'morceau invalide' }; await S.put(`p:${o.k}:${String(o.i).padStart(3, '0')}`, o.d); if (o.i === R[o.k] - 1) { const D = this.dir || (await S.get('dm')); if (D && D.n && +o.k * 1000 > +D.k) { this.dir = D; D.fini = o.k; await S.put('dm', D); } if (this.att.t) this.att.t(); } return { ok: true };
    }
    if (o.op === 'out') { // téléphone : efface ce qu’il a bien reçu, puis relève les résultats complets
      const R = (await S.get('r')) || {}; let ch = 0;
      for (const k of o.ack) if (R[k]) { for (let i = 0; i < R[k]; i++) await S.delete(`p:${k}:${String(i).padStart(3, '0')}`); delete R[k]; ch = 1; }
      if (ch) await S.put('r', R); const V = this.dir || (await S.get('dm')); if (V && V.fini && o.ack.includes(V.fini)) { this.dir = V; const n = V.n; V.n = 0; delete V.fini; await S.put('dm', V); for (let i = 1; i <= n; i++) await S.delete('e:' + i); } // séance finie et reçue : le suivi en direct est effacé aussi
      const L = [];
      for (const k of Object.keys(R)) { const P = []; for (let i = 0; i < R[k]; i++) { const d = await S.get(`p:${k}:${String(i).padStart(3, '0')}`); if (!d) break; P.push(d); } if (P.length === R[k]) L.push({ k, p: P }); if (L.length >= 5) break; }
      return { ok: true, v: m.v, pris: m.pris || '', vu: m.vu || 0, r: L, ...(await (async () => { const d = this.dir || (await S.get('dm')); return d && d.n ? { dk: d.k, dn: d.n } : {}; })()) };
    }
    return { ok: false, err: 'inconnu' };
  }
  // v5.6 : séance suivie en direct. Chaque changement est un message chiffré numéroté ; `w` = m (montre) ou t (téléphone), `c` = dernier numéro reçu.
  // Sans nouveauté, la demande reste ouverte `h` secondes : la réponse part dès que l’autre valide. `ph` = l’autre a donné signe de vie il y a moins de 45 s.
  async direct(o, m) {
    const S = this.s, au = o.w === 'm' ? 't' : 'm'; if (!m) return { ok: false, err: 'inconnu' };
    if (!this.dir) { const x = (await S.get('dm')) || { k: '0', n: 0 }; if (!this.dir) this.dir = x; }
    let D = this.dir;
    if (+o.k > +D.k) { const vieux = D.n; this.dir = D = { k: o.k, n: 0 }; for (const w in this.att) this.att[w](); await S.put('dm', D); for (let i = 1; i <= vieux; i++) await S.delete('e:' + i); }
    if (o.k !== D.k) return { ok: true, vieux: 1, c: o.c, me: 0, e: [], ph: 0, t: Math.floor(Date.now() / 1000) };
    this.vu[o.w] = Date.now(); if (this.att[o.w]) this.att[o.w](); // une nouvelle demande du même côté remplace la précédente
    let me = 0; if (o.d) { if (D.n >= 1500) return { ok: false, err: 'séance trop longue' }; me = ++D.n; await Promise.all([S.put('e:' + me, { w: o.w, d: o.d }), S.put('dm', D)]); if (this.att[au]) this.att[au](); }
    const max = o.w === 'm' ? 4 : 60, lire = async () => { const E = []; let c = o.c, g = 0; for (let i = o.c + 1; i <= D.n && E.length < max; i++) { const x = await S.get('e:' + i); if (!x) break; c = i; if (x.w !== o.w) { E.push([i, x.d]); if (o.w === 'm' && (g += x.d.length) > 5000) break; } } return { E, c }; };
    let r = await lire();
    if (!r.E.length && o.h > 0 && this.dir === D) { let t = 0; await new Promise(f => { const fin = () => { clearTimeout(t); if (this.att[o.w] === fin) delete this.att[o.w]; f(); }; this.att[o.w] = fin; t = setTimeout(fin, o.h * 1000); }); r = await lire(); }
    const now = Date.now(); if (o.h > 0) this.vu[o.w] = now; return { ok: true, c: r.c, me, e: r.E, ...(o.w === 't' && Object.keys((await S.get('r')) || {}).length ? { res: 1 } : {}), ph: now - (this.vu[au] || 0) < 45000 ? 1 : 0, t: Math.floor(now / 1000) };
  }
}
const M_LOC = new Map(); // tests et serveur local : mêmes boîtes, en mémoire
async function mCall(env, id, o) {
  if (env.MONTRE) { const r = await env.MONTRE.get(env.MONTRE.idFromName(id)).fetch('https://montre/', { method: 'POST', body: JSON.stringify(o) }); if (!r.ok) throw new Error('montre'); return r.json(); }
  let b = M_LOC.get(id); if (!b) M_LOC.set(id, b = new Montre({ storage: memStore() })); return b.faire(o);
}
async function montre(req, env, id, quoi) {
  if (!M_ID.test(id || '')) return json({ ok: false, err: 'adresse invalide' }, 400);
  if (limited(req, quoi === 'dir' ? 'montred' : 'montre', quoi === 'dir' ? 300 : 90)) return json({ ok: false, err: 'trop de demandes' }, 429);
  if (req.method === 'DELETE') return json(await mCall(env, id, { op: 'efface' }));
  if (req.method !== 'POST') return json({ ok: false, err: 'inconnu' }, 404);
  if (+(req.headers.get('Content-Length') || 0) > 60000) return json({ ok: false, err: 'trop gros' }, 413);
  const txt = await req.text(); if (txt.length > 60000) return json({ ok: false, err: 'trop gros' }, 413);
  let o; try { o = JSON.parse(txt); } catch (e) { return json({ ok: false, err: 'données invalides' }, 400); }
  if (!o || typeof o !== 'object') return json({ ok: false, err: 'données invalides' }, 400);
  const dOk = mx => typeof o.d === 'string' && o.d.length >= 80 && o.d.length <= mx && M_B64.test(o.d);
  if (quoi === 'plan') { if (!dOk(16000)) return json({ ok: false, err: 'données invalides' }, 400); let r = await mCall(env, id, { op: 'plan', d: o.d }); if (r.neuf) { await env.G.neuf('montre'); r = await mCall(env, id, { op: 'plan', d: o.d, neuf: 1 }); } return json(r); }
  if (quoi === 'get') { const r = await mCall(env, id, { op: 'get', v: String(o.v || '0').slice(0, 20) }); return json(r, r.ok ? 200 : 404); }
  if (quoi === 'put') { if (!dOk(30000) || !/^\d{1,12}$/.test(o.k) || !Number.isInteger(o.i) || o.i < 0 || !Number.isInteger(o.n) || o.n < 1 || o.n > 12) return json({ ok: false, err: 'données invalides' }, 400); const r = await mCall(env, id, { op: 'put', k: String(o.k), i: o.i, n: o.n, d: o.d }); return json(r, r.ok ? 200 : r.err === 'inconnu' ? 404 : 409); }
  if (quoi === 'dir') { if ((o.d != null && !dOk(9000)) || !/^\d{1,15}$/.test(o.k) || !['m', 't'].includes(o.w) || !Number.isInteger(o.c) || o.c < 0) return json({ ok: false, err: 'données invalides' }, 400); const r = await mCall(env, id, { op: 'dir', k: String(o.k), w: o.w, c: o.c, h: Math.max(0, Math.min(25, +o.h || 0)), ...(o.d ? { d: o.d } : {}) }); return json(r, r.ok ? 200 : r.err === 'inconnu' ? 404 : 409); }
  if (quoi === 'out') { const r = await mCall(env, id, { op: 'out', ack: Array.isArray(o.ack) ? o.ack.filter(k => /^\d{1,12}$/.test(k)).slice(0, 20) : [] }); return json(r, r.ok ? 200 : 404); }
  return json({ ok: false, err: 'inconnu' }, 404);
}
class Refus extends Error { constructor(why) { super('garde'); this.why = why; } }
const G_TXT = { heure: 'Beaucoup d’inscriptions depuis cette connexion : réessaie dans une heure.', connexion: 'Limite du jour atteinte pour cette connexion. Tes données restent sur ton téléphone : réessaie demain.', jour: 'Le serveur est très demandé aujourd’hui : réessaie demain. L’appli marche sans lui, tes données restent sur ton téléphone.' };
// une box ou un téléphone en IPv6 change souvent la fin de son adresse : on garde le début (/64)
const ipKey = req => { const ip = req.headers.get('CF-Connecting-IP') || ''; if (!ip.includes(':')) return ip; const [a, b = ''] = ip.split('::'), A = a.split(':').filter(Boolean), B = b.split(':').filter(Boolean); return (ip.includes('::') ? [...A, ...Array(Math.max(0, 8 - A.length - B.length)).fill('0'), ...B] : A).slice(0, 4).map(x => x.replace(/^0+(?=.)/, '').toLowerCase()).join(':'); };
const G_LOC = new WeakMap(); // sans Durable Object (tests, panne) : même compte, gardé par cette instance du serveur
const memStore = () => { const m = new Map(); return { get: async k => m.get(k), put: async (k, v) => { m.set(k, v); }, deleteAll: async () => m.clear(), delete: async k => m.delete(k) }; };
async function gCall(env, o) {
  o.max = +env.QUOTA_JOUR || 0;
  if (env.GARDE) try { const r = await env.GARDE.get(env.GARDE.idFromName('jour')).fetch('https://garde/', { method: 'POST', body: JSON.stringify(o) }); if (r.ok) return await r.json(); } catch (e) { console.error('garde', e); }
  let g = G_LOC.get(env.DB); if (!g) G_LOC.set(env.DB, g = new Garde({ storage: memStore() })); return g.faire(o);
}
// enveloppe la base : chaque écriture, effacement ou liste est compté ; le premier de chaque sorte demande d’abord l’accord
function garder(env, ip, erase) {
  const n = { w: 0, x: 0, l: 0 }, vu = {}, D = env.DB;
  const ok = async c => { n[c]++; if (!ip || (c === 'w' && erase)) return; const r = await (vu[c] || (vu[c] = gCall(env, { op: 'voir', c, ip }))); if (!r.ok) { n[c]--; throw new Refus(r.why); } }; // effacer ses données n’est jamais bloqué par le compte des écritures
  const DB = { get: (...a) => D.get(...a), getWithMetadata: (...a) => D.getWithMetadata(...a), put: async (...a) => { await ok('w'); return D.put(...a); }, delete: async (...a) => { await ok('x'); return D.delete(...a); }, list: async (...a) => { await ok('l'); return D.list(...a); } };
  const G = { neuf: async k => { const r = await gCall(env, { op: 'neuf', k, ip }); if (!r.ok) throw new Refus(r.why); }, etat: () => gCall(env, { op: 'etat' }), fin: async force => { if (force || n.w + n.x + n.l) { const o = { op: 'plus', ip, ...n }; n.w = n.x = n.l = 0; await gCall(env, o); } } };
  return new Proxy(env, { get: (t, k) => (k === 'DB' ? DB : k === 'G' ? G : t[k]) });
}

// ---------- base64url ----------
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const txt64u = s => b64u(new TextEncoder().encode(s));

// ---------- clés VAPID (créées une fois, gardées dans KV) ----------
async function vapid(env) {
  let v = await env.DB.get('vapid', 'json');
  if (!v) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    v = { priv: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)) };
    await env.DB.put('vapid', JSON.stringify(v));
  }
  return v;
}
async function jwtFor(aud, v, cache) {
  if (cache[aud]) return cache[aud];
  const key = await crypto.subtle.importKey('jwk', v.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const data = txt64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + txt64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: CONTACT }));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(data));
  return (cache[aud] = data + '.' + b64u(sig));
}
// notification « vide » : le téléphone vient ensuite chercher le texte avec /msg/:id (pas besoin de chiffrer un contenu)
async function push(env, id, endpoint, msg, v, cache) {
  await env.DB.put('msg:' + id, JSON.stringify(msg), { expirationTtl: 86400 });
  const aud = new URL(endpoint).origin, t = await jwtFor(aud, v, cache);
  const r = await fetch(endpoint, { method: 'POST', headers: { TTL: '43200', Urgency: 'normal', Authorization: `vapid t=${t}, k=${v.pub}`, 'Content-Length': '0' } });
  if (r.status === 404 || r.status === 410) await env.DB.delete('sub:' + id); // abonnement expiré (appli supprimée…)
  return r.status;
}

// ---------- heure locale de l’utilisateur ----------
function local(tz, d = new Date()) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz || 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
    return { day: +p.day, min: +p.hour * 60 + +p.minute, wd: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday), ymd: `${p.year}-${p.month}-${p.day}` };
  } catch (e) { return local('Europe/Paris', d); }
}
const hm = s => { const [h, m] = String(s || '').split(':').map(Number); return h * 60 + (m || 0); };
const inWin = (now, t) => t != null && now >= t && now < t + 15; // le Cron passe toutes les 15 minutes

// ---------- tâche programmée : qui doit recevoir un rappel maintenant ? ----------
async function tick(env) {
  const v = await vapid(env), cache = {}; let cursor, sent = 0;
  do {
    const L = await env.DB.list({ prefix: 'sub:', cursor }); cursor = L.list_complete ? null : L.cursor;
    for (const k of L.keys) {
      const m = k.metadata || {}, id = k.name.slice(4), now = local(m.tz), out = [];
      if (m.md && now.day === m.md && inWin(now.min, hm(m.mt || '07:30'))) out.push(['⚖️ Pesée et mensurations du mois', 'À jeun, avant le petit-déjeuner : 2 minutes pour suivre ton évolution.', './?a=pesee']);
      const seance = m.sd && m.sd.includes(now.wd) && inWin(now.min, hm(m.st));
      if (seance) out.push(['💪 Séance du jour', 'Ta séance Bogatyr t’attend : elle est déjà adaptée à ta forme et à tes articulations.', './?a=jour']);
      // v3.3 rappels intelligents (seulement des dates, jamais le contenu des séances)
      const ddiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5), nudge = { ...m };
      if (m.ni && m.ls && !seance && ddiff(now.ymd, m.ls) >= 3 && (!m.nl || ddiff(now.ymd, m.nl) >= 3) && inWin(now.min, hm(m.st || '18:00'))) { out.push([`⏱️ ${ddiff(now.ymd, m.ls)} jours sans séance`, 'Une séance express de 15 minutes ? Ça suffit pour garder le rythme.', './?a=jour&min=15']); nudge.nl = now.ymd; }
      if (m.td && m.td === now.ymd && inWin(now.min, hm('18:00'))) out.push(['📋 Ton test de capacités a 3 mois', 'Refais-le pour ajuster tes charges et tes programmes à tes progrès.', './?a=test']);
      if (m.wb && now.wd === 6 && inWin(now.min, hm('19:00'))) out.push(['📊 Ton bilan de la semaine est prêt', 'Séances, records, articulations et un conseil pour la semaine qui vient.', './?a=bilan']);
      if (!out.length) continue;
      try { await push(env, id, m.e, { title: out.map(o => o[0]).join(' · '), body: out.map(o => o[1]).join('\n'), url: out[0][2] }, v, cache); sent++; if (nudge.nl !== m.nl) await env.DB.put(k.name, '1', { ...KEEP, metadata: nudge }); } catch (e) {}
    }
  } while (cursor);
  return sent;
}


// =====================================================================
// v2 : classements (amis et général) + mode coach
// Identité sans compte : un identifiant aléatoire + une clé secrète gardée sur le téléphone (le serveur n’en garde qu’une empreinte).
// Classement : seulement un pseudo et des chiffres d’entraînement (séances, minutes, XP, rang, série). Jamais de santé.
// Coach : les données partagées par le client sont chiffrées avec la clé contenue dans le code d’invitation (le serveur ne peut pas les lire).
// =====================================================================
const UID = /^[a-z0-9]{16,40}$/, GCODE = /^[A-Z2-9]{6}$/, CID = /^[A-Z2-9]{8}$/;
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rcode = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => AB[b % AB.length]).join('');
/* modération : pseudos injurieux, haineux ou sexuels refusés (comparaison sans accents, chiffres « leet » convertis) */
const BAD_LONG = ['connard', 'connasse', 'salope', 'salaud', 'encule', 'batard', 'putain', 'pute', 'niquer', 'nique', 'negre', 'nazi', 'hitler', 'bite', 'couille', 'chatte', 'porn', 'sexe', 'fuck', 'shit', 'bitch', 'cunt', 'nigger', 'nigga', 'whore', 'dick', 'pussy', 'merde', 'tapette', 'pedale', 'pedophile', 'pedo', 'isis', 'daech', 'terroris', 'viol', 'suicide', 'gouine', 'bougnoul', 'youpin', 'chinetoque', 'bamboula'];
const BAD_WORD = ['con', 'cons', 'pd', 'fdp', 'ntm', 'tg', 'cul', 'ass', 'kkk', 'ss'];
function pseudoBad(p) {
  const t = String(p || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/4|@/g, 'a').replace(/5|\$/g, 's').replace(/7/g, 't');
  const flat = t.replace(/[^a-z]/g, ''), words = t.split(/[^a-z]+/).filter(Boolean);
  // v3.5 : les mots ambigus (nique, viol, nazi, isis…) ne comptent qu'en mot entier : Dominique, Violette, Nazim passent
  const AMB = ['nique', 'viol', 'nazi', 'isis', 'bite', 'pute', 'sexe', 'porn'];
  return BAD_LONG.some(w => AMB.includes(w) ? words.some(x => x === w || x === w + 's') : flat.includes(w)) || words.some(w => BAD_WORD.includes(w));
}
const PSEUDO = s => String(s || '').normalize('NFC').replace(/[<>&"'`\\/{}\[\]]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
const AVATARS = ['💪', '🏃', '🚴', '🏊', '🧘', '🥊', '🏋️', '⚡', '🔥', '🦁', '🐺', '🦅', '🐉', '🌟', '🎯', '🏔️'];
async function auth(env, uid, key) {
  if (!UID.test(uid || '') || typeof key !== 'string' || key.length < 20) return null;
  const u = await env.DB.get('u:' + uid, 'json'); if (!u || u.th !== await sha(key)) return null; return u;
}
function cleanStats(s) {
  s = s || {}; const n = (v, max) => Math.max(0, Math.min(max, Math.round(+v || 0)));
  return { w: /^\d{4}-W\d{2}$/.test(s.w || '') ? s.w : '', s: n(s.s, 21), m: n(s.m, 2000), xp: n(s.xp, 1e7), rk: n(s.rk, 20), str: n(s.str, 3650), b: n(s.b, 500),
    // défi du mois : séances, minutes, km, D+, jours actifs (plafonnés pour rester crédibles)
    mo: /^\d{4}-\d{2}$/.test(s.mo || '') ? s.mo : '', ms: n(s.ms, 93), mm: n(s.mm, 9000), mk: n(s.mk, 3000), md: n(s.md, 60000), mj: n(s.mj, 31) };
}
const weekKey = (d = new Date()) => { const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7); return `${y}-W${String(w).padStart(2, '0')}`; };
// score de la semaine : la régularité compte plus que le volume (pas de prime au surentraînement)
const wScore = st => Math.min(st.s, 6) * 100 + Math.min(st.m, 360) / 3;
const monthKey = (d = new Date()) => d.toISOString().slice(0, 7);
// défi du mois : même rotation que l’appli (séances, km, jours actifs, D+, heures)
const DEFI_M = ['ms', 'mk', 'mj', 'md', 'mm'], defiKey = (mo = monthKey()) => DEFI_M[(+mo.slice(0, 4) * 12 + +mo.slice(5, 7) - 1) % DEFI_M.length];
const monthOf = st => { const ok = st.mo === monthKey(); return { mo: ok ? st.mo : '', ms: ok ? st.ms || 0 : 0, mm: ok ? st.mm || 0 : 0, mk: ok ? st.mk || 0 : 0, md: ok ? st.md || 0 : 0, mj: ok ? st.mj || 0 : 0 }; };
const pubRow = (u, uid, me) => ({ ...monthOf(u.st), id: uid || undefined, p: u.p, a: u.a, w: u.st.w, s: u.st.w === weekKey() ? u.st.s : 0, m: u.st.w === weekKey() ? u.st.m : 0, xp: u.st.xp, rk: u.st.rk, str: u.st.str, b: u.st.b, me: me && uid === me || undefined });

// =====================================================================
// v3.2 : amis mutuels, recherche par pseudo (volontaire), fil d'activités (30 jours), réactions
// Un ami = demande acceptée des deux côtés. Le fil n'est visible que des amis acceptés.
// Contenu d'une activité : sport, nom, durée, date, exercices (séries, répétitions, charge max), records. Jamais de santé, de GPS, ni de Strava.
// =====================================================================
const norm = p => String(p || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const tag = uid => uid.slice(0, 4).toUpperCase();
const ACT_TTL = { expirationTtl: 30 * 86400 }, EMO = ['👏', '🔥', '💪'];
const txt = (v, n) => { const t = String(v || '').normalize('NFC').replace(/[<>&"`\\{}\[\]]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); return pseudoBad(t) ? '' : t; };
function cleanAct(a) {
  a = a || {}; const n = (v, max) => Math.max(0, Math.min(max, Math.round((+v || 0) * 10) / 10));
  return { d: /^\d{4}-\d{2}-\d{2}$/.test(a.d || '') ? a.d : new Date().toISOString().slice(0, 10), sp: /^[a-z]{2,14}$/.test(a.sp || '') ? a.sp : 'muscu', n: txt(a.n, 40) || 'Séance', dur: n(a.dur, 600), km: n(a.km, 500),
    ex: (Array.isArray(a.ex) ? a.ex : []).slice(0, 12).map(e => ({ n: txt(e && e.n, 40), s: n(e && e.s, 40), r: n(e && e.r, 2000), kg: n(e && e.kg, 600), sec: n(e && e.sec, 36000) })).filter(e => e.n),
    pr: (Array.isArray(a.pr) ? a.pr : []).slice(0, 5).map(x => txt(x, 50)).filter(Boolean) };
}
async function frUnlink(env, other, me) { const o = await env.DB.get('u:' + other, 'json'); if (!o) return; ['fr', 'rq', 'sq'].forEach(k => { o[k] = (o[k] || []).filter(x => x !== me); }); await env.DB.put('u:' + other, JSON.stringify(o), KEEP); }
const card = (x, id) => ({ id, p: x.p, a: x.a, tag: tag(id) });
async function friends(req, env, a, b, body) {
  const u = await auth(env, body.uid, body.key); if (!u) return json({ ok: false, err: 'profil inconnu : enregistre d’abord ton pseudo' }, 403);
  const me = body.uid, put = (id, x) => env.DB.put('u:' + id, JSON.stringify(x), KEEP);
  ['fr', 'rq', 'sq', 'bl'].forEach(k => { u[k] = u[k] || []; });
  if (a === 'fr') {
    if (['ok', 'no', 'del', 'block', 'unblock'].includes(b) && limited(req, 'frw', 40)) return json({ ok: false, err: 'trop de demandes, patiente une minute' }, 429);
    if (b === 'find') { // recherche : 3 caractères minimum, 10 résultats, profils trouvables seulement
      if (limited(req, 'find', 20)) return json({ ok: false, err: 'trop de recherches, réessaie dans une minute' }, 429);
      const q = norm(body.q); if (q.length < 3) return json({ ok: false, err: 'tape au moins 3 caractères' }, 400);
      const L = await env.DB.list({ prefix: 'fd:' + q, limit: 20 });
      const rows = L.keys.map(k => { const id = k.name.split(':').pop(); return { id, p: (k.metadata || {}).p, a: (k.metadata || {}).a, tag: tag(id) }; }).filter(r => r.id !== me && !u.bl.includes(r.id)).slice(0, 10)
        .map(r => ({ ...r, st: u.fr.includes(r.id) ? 'ami' : u.sq.includes(r.id) ? 'envoyee' : u.rq.includes(r.id) ? 'recue' : '' }));
      return json({ ok: true, rows });
    }
    if (b === 'list') {
      const get = async ids => (await Promise.all(ids.map(async id => { const x = await env.DB.get('u:' + id, 'json'); return x && card(x, id); }))).filter(Boolean);
      return json({ ok: true, fr: await get(u.fr), rq: await get(u.rq), sq: await get(u.sq), find: !!u.find, feed: u.feed !== false });
    }
    const t = String(body.t || ''); if (!UID.test(t) || t === me) return json({ ok: false, err: 'personne invalide' }, 400);
    const o = await env.DB.get('u:' + t, 'json'); if (!o) return json({ ok: false, err: 'personne introuvable' }, 404); ['fr', 'rq', 'sq', 'bl'].forEach(k => { o[k] = o[k] || []; });
    if (b === 'req') {
      if (limited(req, 'freq', 20)) return json({ ok: false, err: 'trop de demandes' }, 429);
      if (u.fr.includes(t)) return json({ ok: true, st: 'ami' });
      if (o.bl.includes(me) || u.bl.includes(t)) return json({ ok: true, st: 'envoyee' }); // silencieux : on ne révèle pas un blocage
      if (u.fr.length >= 200 || o.fr.length >= 200) return json({ ok: false, err: '200 amis maximum' }, 400);
      if (u.rq.includes(t)) { u.rq = u.rq.filter(x => x !== t); o.sq = o.sq.filter(x => x !== me); u.fr.push(t); o.fr.push(me); await put(me, u); await put(t, o); return json({ ok: true, st: 'ami' }); } // demande croisée : amis directement
      if (o.rq.length >= 50) return json({ ok: false, err: 'cette personne a trop de demandes en attente' }, 400);
      if (!o.rq.includes(me)) o.rq.push(me); if (!u.sq.includes(t)) u.sq.push(t); await put(me, u); await put(t, o); return json({ ok: true, st: 'envoyee' });
    }
    if (b === 'ok') { if (!u.rq.includes(t)) return json({ ok: false, err: 'aucune demande de cette personne' }, 400); u.rq = u.rq.filter(x => x !== t); o.sq = o.sq.filter(x => x !== me); if (!u.fr.includes(t)) u.fr.push(t); if (!o.fr.includes(me)) o.fr.push(me); await put(me, u); await put(t, o); return json({ ok: true, st: 'ami' }); }
    if (b === 'no' || b === 'del' || b === 'block') {
      ['fr', 'rq', 'sq'].forEach(k => { u[k] = u[k].filter(x => x !== t); o[k] = o[k].filter(x => x !== me); });
      if (b === 'block' && !u.bl.includes(t)) u.bl.push(t); await put(me, u); await put(t, o); return json({ ok: true });
    }
    if (b === 'unblock') { u.bl = u.bl.filter(x => x !== t); await put(me, u); return json({ ok: true }); }
    return json({ ok: false, err: 'action inconnue' }, 400);
  }
  if (a === 'act') {
    if (req.method === 'DELETE') { if (limited(req, 'actd', 30)) return json({ ok: false, err: 'trop de demandes, patiente une minute' }, 429); if (body.all) { const A = await env.DB.list({ prefix: 'a:' + me + ':' }); await Promise.all(A.keys.map(k => env.DB.delete(k.name))); } else if (/^\d{13}-[a-z0-9]{1,24}$/.test(body.k || '')) await env.DB.delete('a:' + me + ':' + body.k); return json({ ok: true }); }
    if (u.feed === false) return json({ ok: false, err: 'partage du fil désactivé' }, 400);
    if (limited(req, 'act', 30)) return json({ ok: false, err: 'trop de demandes' }, 429);
    const sid = String(body.sid || '').replace(/[^a-z0-9]/gi, '').slice(0, 24) || rcode(8).toLowerCase(), ts = Math.max(0, Math.min(Date.now(), +body.ts || Date.now()));
    const k = String(9999999999999 - ts).padStart(13, '0') + '-' + sid.toLowerCase(), old = await env.DB.get('a:' + me + ':' + k, 'json');
    await env.DB.put('a:' + me + ':' + k, JSON.stringify({ ...cleanAct(body.act), ts, r: (old && old.r) || {} }), ACT_TTL); return json({ ok: true, k });
  }
  if (a === 'feed') {
    if (limited(req, 'feed', 30)) return json({ ok: false, err: 'trop de demandes' }, 429);
    const ids = [me, ...u.fr.slice(0, 200)], out = [];
    await Promise.all(ids.map(async id => { const L = await env.DB.list({ prefix: 'a:' + id + ':', limit: 6 }); const x = id === me ? u : await env.DB.get('u:' + id, 'json'); if (!x || (id !== me && x.feed === false)) return; // partage coupé : plus rien n'est montré
      for (const kk of L.keys) out.push({ id, kk: kk.name, who: card(x, id) }); }));
    out.sort((p, q) => p.kk.split(':')[2].localeCompare(q.kk.split(':')[2]));
    const rows = (await Promise.all(out.slice(0, 40).map(async o => { const v = await env.DB.get(o.kk, 'json'); if (!v) return null; const R = v.r || {}, cnt = {}; Object.values(R).forEach(e => { cnt[e] = (cnt[e] || 0) + 1; });
      return { k: o.kk.split(':')[2], who: o.who, me: o.id === me, ...v, r: cnt, mine: R[me] || null }; }))).filter(Boolean);
    return json({ ok: true, rows, rq: u.rq.length });
  }
  if (a === 'ch') return challenges(req, env, b, body, u, me);
  if (a === 'react') {
    if (limited(req, 'react', 60)) return json({ ok: false, err: 'trop de demandes' }, 429);
    const t = String(body.t || ''), k = String(body.k || ''); if (!UID.test(t) || !/^\d{13}-[a-z0-9]{1,24}$/.test(k)) return json({ ok: false, err: 'activité invalide' }, 400);
    if (t !== me && !u.fr.includes(t)) return json({ ok: false, err: 'réservé aux amis' }, 403);
    const key = 'a:' + t + ':' + k, v = await env.DB.get(key, 'json'); if (!v) return json({ ok: false, err: 'activité expirée' }, 404);
    v.r = v.r || {}; if (!body.e || v.r[me] === body.e) delete v.r[me]; else if (EMO.includes(body.e)) v.r[me] = body.e;
    const left = Math.max(60, Math.round((v.ts + 30 * 864e5 - Date.now()) / 1000)); await env.DB.put(key, JSON.stringify(v), { expirationTtl: left }); return json({ ok: true });
  }
  return null;
}


// =====================================================================
// v3.4 : défis — 2 défis officiels par mois (même rotation que l'appli) + défis lancés entre amis
// Le serveur ne reçoit que des totaux par jour pour l'exercice du défi (plafonnés par jour) : jamais le détail des séances.
// =====================================================================
const CH_CAP = { pompes: 500, tractions: 150, squats: 600, dips: 300, gainage: 3600, dplus: 3000, km: 200, jours: 1 };
const CH_A = ['pompes', 'tractions', 'squats', 'dips'], CH_B = ['gainage', 'dplus', 'jours', 'km'];
const CH_NOM = { pompes: 'Pompes', tractions: 'Tractions', squats: 'Squats', dips: 'Dips', gainage: 'Gainage', dplus: 'Dénivelé positif', km: 'Kilomètres', jours: 'Jours actifs' };
const lastDay = mo => new Date(Date.UTC(+mo.slice(0, 4), +mo.slice(5, 7), 0)).toISOString().slice(0, 10);
function chOfficial(mo) { const i = +mo.slice(0, 4) * 12 + +mo.slice(5, 7) - 1; return [CH_A[i % 4], CH_B[i % 4]].map(k => ({ id: `O-${mo}-${k}`, off: 1, k, n: `${CH_NOM[k]} de ${['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][+mo.slice(5, 7) - 1]}`, from: mo + '-01', to: lastDay(mo) })); }
const CHID = /^[A-Z2-9]{8}$/, OFFID = /^O-(\d{4}-\d{2})-([a-z]+)$/, YMD2 = /^\d{4}-\d{2}-\d{2}$/;
async function chGet(env, id) {
  const m = OFFID.exec(id || ''); if (m) { const o = chOfficial(m[1]).find(x => x.id === id); return o || null; }
  if (!CHID.test(id || '')) return null; return env.DB.get('ch:' + id, 'json');
}
const chTtl = c => ({ expirationTtl: Math.max(3600, Math.round((Date.parse(c.to) + 45 * 864e5 - Date.now()) / 1000)) });
function chClean(c, days) {
  const out = {}; let t = 0, d = 0; const cap = CH_CAP[c.k] || 0, max = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  Object.entries(days && typeof days === 'object' ? days : {}).slice(0, 62).forEach(([day, v]) => { if (!YMD2.test(day) || day < c.from || day > c.to || day > max) return; const x = Math.max(0, Math.min(cap, Math.round((+v || 0) * 10) / 10)); if (x > 0) { out[day] = x; t += x; d++; } });
  return { t: Math.round(t * 10) / 10, d };
}
async function chBoard(env, c, ids) { return (await Promise.all(ids.map(async id => { const [x, sc] = await Promise.all([env.DB.get('u:' + id, 'json'), env.DB.get('cs:' + c.id + ':' + id, 'json')]); return x && sc && sc.j ? { id, p: x.p, a: x.a, t: sc.t || 0, d: sc.d || 0 } : null; }))).filter(Boolean).sort((a, b) => b.t - a.t || b.d - a.d); }
const chPub = (c, extra) => ({ id: c.id, off: c.off || 0, k: c.k, n: c.n, from: c.from, to: c.to, goal: c.goal || 0, ...extra });
async function challenges(req, env, b, body, u, me) {
  const put = x => env.DB.put('u:' + me, JSON.stringify(x), KEEP), today = new Date().toISOString().slice(0, 10);
  u.chj = (u.chj || []).filter(Boolean); u.chi = (u.chi || []).filter(Boolean);
  if (b === 'list') {
    if (limited(req, 'chl', 40)) return json({ ok: false, err: 'trop de demandes' }, 429);
    const mo = today.slice(0, 7), off = chOfficial(mo), ids = [...new Set([...u.chj, ...u.chi, ...off.map(o => o.id)])], rows = [], keep = [];
    for (const id of ids) {
      const c = await chGet(env, id); if (!c || (c.to < today && Date.parse(c.to) < Date.now() - 30 * 864e5)) continue; if (!c.off) keep.push(id);
      const sc = await env.DB.get('cs:' + id + ':' + me, 'json'), joined = !!(sc && sc.j), mates = c.off ? [me, ...u.fr.slice(0, 49)] : (c.m || []), B = await chBoard(env, c, mates.slice(0, 50));
      const by = c.by && c.by !== me ? await env.DB.get('u:' + c.by, 'json') : null;
      rows.push(chPub(c, { joined, inv: !joined && u.chi.includes(id), t: sc ? sc.t || 0 : 0, d: sc ? sc.d || 0 : 0, rank: B.findIndex(r => r.id === me) + 1, n0: B.length, lead: B[0] ? { p: B[0].p, a: B[0].a, t: B[0].t } : null, by: c.by === me ? 'toi' : by ? by.p : '' }));
    }
    if (keep.length !== u.chj.filter(x => !OFFID.test(x)).length + u.chi.length) { u.chj = u.chj.filter(x => keep.includes(x) || OFFID.test(x)); u.chi = u.chi.filter(x => keep.includes(x)); await put(u); }
    return json({ ok: true, rows });
  }
  if (b === 'new') {
    if (limited(req, 'chn', 6)) return json({ ok: false, err: 'trop de défis créés, réessaie plus tard' }, 429);
    if (!CH_CAP[body.k]) return json({ ok: false, err: 'exercice inconnu' }, 400);
    if (u.chj.filter(x => !OFFID.test(x)).length >= 10) return json({ ok: false, err: '10 défis entre amis en cours au maximum' }, 400);
    const dur = Math.max(3, Math.min(62, Math.round(+body.days || 7))), to = new Date(Date.now() + (dur - 1) * 864e5).toISOString().slice(0, 10);
    const inv = (body.all ? u.fr : (Array.isArray(body.inv) ? body.inv : [])).filter(x => u.fr.includes(x)).slice(0, 49);
    const c = { id: rcode(8), k: body.k, n: txt(body.n, 40) || CH_NOM[body.k], goal: Math.max(0, Math.min(1e6, Math.round(+body.goal || 0))), from: today, to, by: me, m: [me], i: inv, t: Date.now() };
    await env.DB.put('ch:' + c.id, JSON.stringify(c), chTtl(c)); await env.DB.put('cs:' + c.id + ':' + me, JSON.stringify({ j: 1, t: 0, d: 0 }), chTtl(c));
    u.chj.push(c.id); await put(u);
    for (const f of inv) { const o = await env.DB.get('u:' + f, 'json'); if (!o || (o.bl || []).includes(me)) continue; o.chi = [...new Set([...(o.chi || []), c.id])].slice(-30); await env.DB.put('u:' + f, JSON.stringify(o), KEEP); }
    return json({ ok: true, c: chPub(c, { joined: true }) });
  }
  const c = await chGet(env, body.c); if (!c) return json({ ok: false, err: 'défi introuvable ou terminé' }, 404);
  const sk = 'cs:' + c.id + ':' + me, sc = await env.DB.get(sk, 'json');
  if (b === 'join') {
    if (c.to < today) return json({ ok: false, err: 'ce défi est terminé' }, 400);
    if (!c.off) { if (!(c.i || []).includes(me) && !(c.m || []).includes(me)) return json({ ok: false, err: 'défi réservé aux amis invités' }, 403); if ((c.m || []).length >= 50) return json({ ok: false, err: 'défi complet (50 personnes)' }, 400);
      if (!c.m.includes(me)) { c.m.push(me); await env.DB.put('ch:' + c.id, JSON.stringify(c), chTtl(c)); } }
    await env.DB.put(sk, JSON.stringify({ ...(sc || { t: 0, d: 0 }), j: 1 }), chTtl(c)); u.chj = [...new Set([...u.chj, c.id])]; u.chi = u.chi.filter(x => x !== c.id); await put(u); return json({ ok: true });
  }
  if (b === 'leave') {
    await env.DB.delete(sk); u.chj = u.chj.filter(x => x !== c.id); u.chi = u.chi.filter(x => x !== c.id); await put(u);
    if (!c.off && (c.m || []).includes(me)) { c.m = c.m.filter(x => x !== me); c.m.length ? await env.DB.put('ch:' + c.id, JSON.stringify(c), chTtl(c)) : await env.DB.delete('ch:' + c.id); }
    return json({ ok: true });
  }
  if (b === 'score') {
    if (limited(req, 'chs', 60)) return json({ ok: false, err: 'trop de demandes' }, 429);
    if (!sc || !sc.j) return json({ ok: false, err: 'rejoins d’abord ce défi' }, 400);
    const r = chClean(c, body.days); await env.DB.put(sk, JSON.stringify({ j: 1, ...r }), chTtl(c)); return json({ ok: true, ...r });
  }
  if (b === 'board') {
    if (limited(req, 'chb', 40)) return json({ ok: false, err: 'trop de demandes' }, 429);
    if (!c.off && !(c.m || []).includes(me) && !(c.i || []).includes(me)) return json({ ok: false, err: 'défi réservé aux amis invités' }, 403);
    const rows = (await chBoard(env, c, (c.off ? [me, ...u.fr.slice(0, 99)] : c.m).slice(0, 100))).map(r => ({ p: r.p, a: r.a, t: r.t, d: r.d, me: r.id === me || undefined }));
    return json({ ok: true, c: chPub(c, { by: c.by === me ? 'toi' : '' }), rows });
  }
  return json({ ok: false, err: 'action inconnue' }, 400);
}


// =====================================================================
// v3.6 : statistiques anonymes « Aider à améliorer Bogatyr » (sur accord, identifiant tiré au hasard chaque mois)
// =====================================================================
const SID = /^[a-f0-9]{16}$/, SMO = /^\d{4}-\d{2}$/;
const adminNorm = k => String(k || '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D\u00AB\u00BB]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim().toLowerCase();
// contrôle de la clé admin (partagé par les stats et les signalements)
// v5.0 : 5 essais ratés par adresse et 30 au total par tranche de 10 minutes ; la réponse ne dit plus rien de la clé attendue
const ADM = { n: 0, t: 0 };
async function adminDeny(req, env) {
  if (!env.ADMIN_KEY) return json({ ok: false, err: 'ADMIN_KEY absente du serveur : ajoute-la dans Workers › sport-suivi › Settings › Variables and Secrets (type Secret), pas dans Build.', code: 'nokey', v: VERSION }, 403);
  const ip = 'adm:' + (req.headers.get('CF-Connecting-IP') || '?'), now = Date.now(), W = 600000; if (now - ADM.t > W) { ADM.n = 0; ADM.t = now; }
  const r = RL.get(ip), nb = r && now - r.t < W ? r.n : 0; if (nb >= 5 || ADM.n >= 30) return json({ ok: false, err: 'Trop d’essais : réessaie dans 10 minutes.', code: 'wait', v: VERSION }, 429);
  let h = req.headers.get('X-Admin') || ''; try { h = decodeURIComponent(h); } catch (e) { /* clé envoyée telle quelle */ }
  if ((await sha(adminNorm(h))) === (await sha(adminNorm(env.ADMIN_KEY)))) return null;
  ADM.n++; RL.set(ip, { n: nb + 1, t: nb ? r.t : now }); return json({ ok: false, err: 'clé admin refusée', code: 'bad', left: 4 - nb, v: VERSION }, 403);
}
// =====================================================================
// v3.9 : signalements de problèmes envoyés depuis l’appli (sans compte) — lus dans le tableau de bord admin, gardés 6 mois
// =====================================================================
const BID = /^[a-z0-9]{8,30}$/, BTTL = 180 * 86400;
async function bug(req, env, b) {
  if (req.method === 'POST' && !b) {
    if (limited(req, 'bug', 4, 600000)) return json({ ok: false, err: 'Trop de signalements d’un coup : réessaie dans 10 minutes.' }, 429);
    const t = await req.text(); if (t.length > 450000) return json({ ok: false, err: 'capture trop lourde' }, 413);
    let o; try { o = JSON.parse(t); } catch (e) { return json({ ok: false, err: 'invalide' }, 400); }
    const S2 = (x, n = 60) => String(x == null ? '' : x).replace(/[<>]/g, '').slice(0, n), txt = S2(o.t, 3000).trim(); if (txt.length < 5) return json({ ok: false, err: 'décris le problème' }, 400);
    const shot = typeof o.shot === 'string' && o.shot.length < 420000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(o.shot) ? o.shot : null;
    // v5.0 : 60 signalements et 20 captures par jour au plus, tous téléphones confondus (envoi sans compte : évite de remplir le serveur)
    const dk = 'bgn:' + new Date().toISOString().slice(0, 10), D = (await env.DB.get(dk, 'json')) || { n: 0, s: 0 }; if (D.n >= 60) return json({ ok: false, err: 'Beaucoup de signalements aujourd’hui : réessaie demain.' }, 429);
    const id = (9e12 - Date.now()).toString(36) + Math.random().toString(36).slice(2, 7); // les plus récents d’abord dans la liste
    const rec = { id, at: new Date().toISOString(), t: txt, v: S2(o.v, 20), os: S2(o.os, 80), scr: S2(o.scr, 60), who: S2(o.who, 60), err: (Array.isArray(o.err) ? o.err : []).slice(0, 10).map(e => S2(e, 240)), shot: !!shot && D.s < 20, done: false };
    await env.DB.put('bg:' + id, JSON.stringify(rec), { expirationTtl: BTTL }); if (rec.shot) await env.DB.put('bs:' + id, shot, { expirationTtl: 30 * 86400 });
    await env.DB.put(dk, JSON.stringify({ n: D.n + 1, s: D.s + (rec.shot ? 1 : 0) }), { expirationTtl: 2 * 86400 });
    return json({ ok: true, id });
  }
  const deny = await adminDeny(req, env); if (deny) return deny;
  const u = new URL(req.url), id = u.searchParams.get('id') || '';
  if (b === 'admin' && req.method === 'GET') { const L = await env.DB.list({ prefix: 'bg:', limit: 100 }), R = (await Promise.all(L.keys.map(k => env.DB.get(k.name, 'json')))).filter(Boolean); return json({ ok: true, list: R, open: R.filter(x => !x.done).length }); }
  if (!BID.test(id)) return json({ ok: false, err: 'id invalide' }, 400);
  if (b === 'shot' && req.method === 'GET') return json({ ok: true, shot: await env.DB.get('bs:' + id) });
  if (b === 'done' && req.method === 'POST') { const r0 = await env.DB.get('bg:' + id, 'json'); if (!r0) return json({ ok: false, err: 'introuvable' }, 404); r0.done = !r0.done; await env.DB.put('bg:' + id, JSON.stringify(r0), { expirationTtl: BTTL }); return json({ ok: true, done: r0.done }); }
  if (b === 'del' && req.method === 'POST') { await env.DB.delete('bg:' + id); await env.DB.delete('bs:' + id); return json({ ok: true }); }
  return json({ ok: false, err: 'inconnu' }, 404);
}
async function stats(req, env, b) {
  if (b === 'admin' && req.method === 'GET') {
    const deny = await adminDeny(req, env); if (deny) return deny;
    const mo = new Date().toISOString().slice(0, 7), L = await env.DB.list({ prefix: 'sx:' + mo + ':' }), R = (await Promise.all(L.keys.slice(0, 500).map(k => env.DB.get(k.name, 'json')))).filter(Boolean);
    const avg = f => { const v = R.map(f).filter(x => typeof x === 'number' && isFinite(x)); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; }, pct = f => R.length ? Math.round(R.filter(f).length / R.length * 100) : null, sum = f => R.reduce((a, r) => a + (+f(r) || 0), 0);
    const fe = { f: sum(r => r.feel && r.feel.f), j: sum(r => r.feel && r.feel.j), d: sum(r => r.feel && r.feel.d) }, ft = fe.f + fe.j + fe.d, sp = {}, v = {}, F = {};
    R.forEach(r => { Object.entries(r.sp || {}).forEach(([k, n]) => { sp[k] = (sp[k] || 0) + (+n || 0); }); v[r.v] = (v[r.v] || 0) + 1; Object.entries(r.f || {}).forEach(([k, x]) => { if (k !== 'theme' && x) F[k] = (F[k] || 0) + 1; }); });
    Object.keys(F).forEach(k => { F[k] = Math.round(F[k] / R.length * 100); });
    const E = {}; R.forEach(r => (r.err || []).forEach(e => { const k = String(e.m).slice(0, 160); E[k] = E[k] || { m: k, c: 0, u: 0 }; E[k].c += +e.c || 1; E[k].u++; }));
    return json({ ok: true, quota: await env.G.etat(), mo, weak: adminNorm(env.ADMIN_KEY).length < 16, cur: { users: R.length, n: avg(r => r.n), dur: avg(r => r.dur), livePct: R.length ? Math.round(sum(r => r.live) / Math.max(1, sum(r => r.n)) * 100) : null, failPct: avg(r => r.failPct), rpe: avg(r => r.rpe),
      feel: ft ? { f: Math.round(fe.f / ft * 100), j: Math.round(fe.j / ft * 100), d: Math.round(fe.d / ft * 100) } : null,
      gps: sum(r => r.gps), gpsGap: sum(r => r.gpsGap), pwaPct: pct(r => r.pwa), sp, v, f: F }, err: Object.values(E).sort((a, b) => b.c - a.c).slice(0, 25) });
  }
  if (req.method === 'DELETE') { // retrait de l'accord : on efface tous les rapports de ce téléphone
    if (limited(req, 'statd', 6)) return json({ ok: false, err: 'trop de demandes, patiente une minute' }, 429);
    const o = await req.json().catch(() => ({})); for (const x of (Array.isArray(o.ids) ? o.ids : []).slice(0, 24)) if (x && SID.test(x.id) && SMO.test(x.m)) await env.DB.delete(`sx:${x.m}:${x.id}`);
    return json({ ok: true });
  }
  if (req.method === 'POST') {
    if (limited(req, 'stats', 6)) return json({ ok: false, err: 'trop de demandes' }, 429);
    const t = await req.text(); if (t.length > 8000) return json({ ok: false, err: 'trop gros' }, 413);
    let o; try { o = JSON.parse(t); } catch (e) { return json({ ok: false, err: 'invalide' }, 400); }
    if (!SID.test(o.id || '') || !SMO.test(o.m || '') || !o.d || typeof o.d !== 'object') return json({ ok: false, err: 'invalide' }, 400);
    const d = o.d, N = x => (typeof x === 'number' && isFinite(x) ? Math.max(-1e6, Math.min(1e6, x)) : null), S2 = x => String(x == null ? '' : x).replace(/[<>]/g, '').slice(0, 40), O = (x, f) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).slice(0, 30).map(([k, v]) => [S2(k), f(v)]));
    const clean = { v: S2(d.v), os: S2(d.os), pwa: !!d.pwa, n: N(d.n), sp: O(d.sp, N), dur: N(d.dur), live: N(d.live), sets: N(d.sets), failPct: N(d.failPct), feel: O(d.feel, N), rpe: N(d.rpe), rpeN: N(d.rpeN),
      gps: N(d.gps), gpsGap: N(d.gpsGap), distFix: N(d.distFix), va: N(d.va), prog: d.prog == null || /^(reh_|inj|bless)/.test(String(d.prog)) ? null : S2(d.prog), adj: (Array.isArray(d.adj) ? d.adj : []).slice(0, 6).map(S2),
      f: O(d.f, x => (typeof x === 'number' ? N(x) : typeof x === 'boolean' ? x : S2(x))), err: (Array.isArray(d.err) ? d.err : []).slice(0, 15).map(e => ({ m: String((e && e.m) || '').replace(/[<>]/g, '').slice(0, 160), c: N(e && e.c) || 1 })) };
    if (!(await env.DB.get(`sx:${o.m}:${o.id}`))) await env.G.neuf('stats');
    await env.DB.put(`sx:${o.m}:${o.id}`, JSON.stringify(clean), { expirationTtl: 400 * 864e5 / 1000 }); return json({ ok: true });
  }
  return json({ ok: false, err: 'action inconnue' }, 400);
}

// espace coach : cd = données du client, cm = envoi du coach, cmh = historique (écrit par le coach seul), cms = statuts (écrits par le client seul)
// v5.2 : cj = inscription d’un client, une clé par personne. Avant, tous les clients réécrivaient la même liste (cs.m) : avec le délai de lecture
// de Cloudflare KV (60 s), deux inscriptions rapprochées s’effaçaient. cs.m reste lu pour les clients inscrits avant.
const CKEYS = ['cd:', 'cm:', 'cmh:', 'cms:', 'cj:'], coachWipe = (env, id, who) => Promise.all(CKEYS.map(p => env.DB.delete(`${p}${id}:${who}`)));
const coachIn = async (env, C, id, who) => !!who && ((C.m || []).includes(who) || !!(await env.DB.get(`cj:${id}:${who}`)));
const coachAll = async (env, C, id) => { const K = await env.DB.list({ prefix: `cj:${id}:` }); return [...new Set([...(C.m || []), ...K.keys.map(k => k.name.slice(4 + id.length))])]; };
async function social(req, env, a, b, c, c2) {
  const body = ['POST', 'PUT', 'DELETE'].includes(req.method) ? await req.clone().json().catch(() => ({})) : {};
  // ----- profil public (pseudo + chiffres) -----
  if (a === 'me' && req.method === 'POST') {
    if (limited(req, 'me', 20)) return json({ ok: false, err: 'trop de demandes' }, 429);
    const { uid, key } = body; if (!UID.test(uid || '') || typeof key !== 'string' || key.length < 20) return json({ ok: false, err: 'identifiant invalide' }, 400);
    let u = await env.DB.get('u:' + uid, 'json'); const th = await sha(key);
    if (u && u.th !== th) return json({ ok: false, err: 'clé incorrecte' }, 403);
    if (u && u.mod && Date.now() - u.mod < 30 * 864e5 && PSEUDO(body.pseudo) !== u.p) body.pseudo = u.p; // pseudo modéré : verrouillé 30 jours
    const p = PSEUDO(body.pseudo); if (p.length < 2) return json({ ok: false, err: 'pseudo trop court' }, 400); if (pseudoBad(p)) return json({ ok: false, err: 'pseudo refusé : choisis un pseudo respectueux' }, 400);
    if (!u) await env.G.neuf('profil');
    const wasPub = !!(u && u.pub);
    u = Object.assign(u || { g: [], c: [], c0: Date.now() }, { th, p, a: AVATARS.includes(body.av) ? body.av : '💪', pub: !!body.pub, st: cleanStats(body.st), t: Date.now() });
    if ('find' in body) u.find = !!body.find; if ('feed' in body) u.feed = !!body.feed;
    // v3.2 recherche : seulement les profils qui ont choisi d'être trouvables (clé d'index = pseudo normalisé)
    const fk = u.find ? 'fd:' + norm(u.p) + ':' + uid : null; const fs = fk && fk + u.a; if (u.fk && u.fk !== fk) await env.DB.delete(u.fk); if (fk && (u.fs !== fs || Date.now() - (u.ft || 0) > 30 * 864e5)) { await env.DB.put(fk, '1', { ...KEEP, metadata: { p: u.p, a: u.a } }); u.ft = Date.now(); } u.fk = fk; u.fs = fs;
    await env.DB.put('u:' + uid, JSON.stringify(u), KEEP);
    if (u.pub) await env.DB.put('pub:' + uid, '1', { ...KEEP, metadata: pubRow(u, uid) }); else if (wasPub) await env.DB.delete('pub:' + uid);
    return json({ ok: true, groups: u.g, rq: (u.rq || []).length });
  }
  if (a === 'me' && req.method === 'DELETE') { // droit à l’effacement : profil, groupes, classement
    if (limited(req, 'med', 10)) return json({ ok: false, err: 'trop de demandes, patiente une minute' }, 429);
    const u = await auth(env, body.uid, body.key); if (!u) return json({ ok: false, err: 'non autorisé' }, 403);
    for (const g of u.g || []) { const G = await env.DB.get('g:' + g, 'json'); if (G) { G.m = G.m.filter(x => x !== body.uid); G.m.length ? await env.DB.put('g:' + g, JSON.stringify(G), KEEP) : await env.DB.delete('g:' + g); } }
    for (const f of u.fr || []) await frUnlink(env, f, body.uid); for (const r of [...(u.rq || []), ...(u.sq || [])]) await frUnlink(env, r, body.uid);
    if (u.fk) await env.DB.delete(u.fk); const A = await env.DB.list({ prefix: 'a:' + body.uid + ':' }); await Promise.all(A.keys.map(k => env.DB.delete(k.name)));
    for (const id of u.chj || []) { await env.DB.delete('cs:' + id + ':' + body.uid); const C = CHID.test(id) && await env.DB.get('ch:' + id, 'json'); if (C) { C.m = (C.m || []).filter(x => x !== body.uid); C.m.length ? await env.DB.put('ch:' + id, JSON.stringify(C), chTtl(C)) : await env.DB.delete('ch:' + id); } }
    if (body.keep && ((u.own || []).length || (u.cj || []).length)) { // v5.3 : le profil d’amis disparaît, le lien avec un coach ou des clients reste (identifiant sans pseudo ni chiffres)
      await env.DB.put('u:' + body.uid, JSON.stringify({ th: u.th, p: 'Sportif', a: '💪', g: [], c: [], c0: u.c0, pub: false, st: cleanStats({}), own: u.own, cj: u.cj, t: Date.now() }), KEEP); await env.DB.delete('pub:' + body.uid); return json({ ok: true, kept: 1 });
    }
    for (const id of u.own || []) { const C = await env.DB.get('cs:' + id, 'json'); if (C && C.o === body.uid) { for (const pre of CKEYS) { const K = await env.DB.list({ prefix: pre + id + ':' }); await Promise.all(K.keys.map(k => env.DB.delete(k.name))); } await env.DB.delete('cs:' + id); } } // espace coach possédé : effacé avec le profil
    for (const id of new Set([...(u.cj || []), CID.test(body.coach || '') ? body.coach : ''].filter(Boolean))) { const C = await env.DB.get('cs:' + id, 'json'); if (C && C.m.includes(body.uid)) { C.m = C.m.filter(x => x !== body.uid); await env.DB.put('cs:' + id, JSON.stringify(C), KEEP); } await coachWipe(env, id, body.uid); } // v5.0 : données partagées avec un coach, effacées avec le profil
    await env.DB.delete('u:' + body.uid); await env.DB.delete('pub:' + body.uid); return json({ ok: true });
  }
  if (['fr', 'act', 'feed', 'react', 'ch'].includes(a)) { const r = await friends(req, env, a, b, body); if (r) return r; }
  // ----- groupes d’amis -----
  if (a === 'grp') {
    const u = await auth(env, body.uid, body.key); if (!u) return json({ ok: false, err: 'profil inconnu : enregistre d’abord ton pseudo' }, 403);
    if (!b && req.method === 'POST') { // créer
      if (limited(req, 'grp', 5)) return json({ ok: false, err: 'trop de demandes' }, 429);
      if ((u.g || []).length >= 10) return json({ ok: false, err: '10 groupes maximum' }, 400);
      await env.G.neuf('groupe'); let code; do { code = rcode(6); } while (await env.DB.get('g:' + code));
      await env.DB.put('g:' + code, JSON.stringify({ n: (pseudoBad(body.name) ? '' : PSEUDO(body.name)) || 'Mes amis', o: body.uid, m: [body.uid], t: Date.now() }), KEEP);
      u.g = [...new Set([...(u.g || []), code])]; await env.DB.put('u:' + body.uid, JSON.stringify(u), KEEP); return json({ ok: true, code });
    }
    if (!GCODE.test(b || '')) return json({ ok: false, err: 'code de groupe invalide' }, 400);
    const G = await env.DB.get('g:' + b, 'json'); if (!G) return json({ ok: false, err: 'groupe introuvable' }, 404);
    if (c === 'join') {
      if (limited(req, 'join', 10)) return json({ ok: false, err: 'trop de demandes' }, 429);
      if (!G.m.includes(body.uid)) { if (G.m.length >= 50) return json({ ok: false, err: 'groupe complet (50)' }, 400); G.m.push(body.uid); await env.DB.put('g:' + b, JSON.stringify(G), KEEP); }
      if ((u.g || []).length >= 10 && !(u.g || []).includes(b)) return json({ ok: false, err: '10 groupes maximum : quitte un groupe d’abord' }, 400);
      u.g = [...new Set([...(u.g || []), b])]; await env.DB.put('u:' + body.uid, JSON.stringify(u), KEEP); return json({ ok: true, n: G.n });
    }
    if (!G.m.includes(body.uid)) return json({ ok: false, err: 'tu ne fais pas partie de ce groupe' }, 403);
    if (c === 'leave') {
      if (limited(req, 'gleave', 20)) return json({ ok: false, err: 'trop de demandes, patiente une minute' }, 429);
      G.m = G.m.filter(x => x !== body.uid); G.m.length ? await env.DB.put('g:' + b, JSON.stringify(G), KEEP) : await env.DB.delete('g:' + b);
      u.g = (u.g || []).filter(x => x !== b); await env.DB.put('u:' + body.uid, JSON.stringify(u), KEEP); return json({ ok: true });
    }
    if (c === 'view') {
      const rows = (await Promise.all(G.m.map(async id => { const x = await env.DB.get('u:' + id, 'json'); return x && pubRow(x, id, body.uid); }))).filter(Boolean);
      return json({ ok: true, n: G.n, code: b, owner: G.o === body.uid, rows });
    }
  }
  // ----- signalement d’un pseudo : à 3 signalements de personnes différentes, le pseudo est remplacé -----
  if (a === 'report' && req.method === 'POST') {
    if (limited(req, 'report', 10)) return json({ ok: false, err: 'trop de demandes' }, 429);
    const me = await auth(env, body.uid, body.key); if (!me) return json({ ok: false, err: 'profil requis' }, 403);
    const t = String(body.t || ''); if (!UID.test(t) || t === body.uid) return json({ ok: false, err: 'signalement invalide' }, 400);
    if (me.c0 && Date.now() - me.c0 < 7 * 864e5) return json({ ok: true }); // profils de moins de 7 jours : signalement non compté (anti faux comptes)
    const tu = await env.DB.get('u:' + t, 'json'); if (!tu) return json({ ok: true });
    await env.DB.put(`rp:${t}:${body.uid}`, '1', { expirationTtl: 30 * 86400 });
    const L = await env.DB.list({ prefix: `rp:${t}:` });
    if (L.keys.length >= 3) {
      const oldP = tu.p; tu.p = 'Sportif ' + t.slice(0, 4).toUpperCase(); tu.mod = Date.now(); await env.DB.put('u:' + t, JSON.stringify(tu), KEEP);
      try { await env.DB.delete('fd:' + norm(oldP) + ':' + t); if (tu.find) await env.DB.put('fd:' + norm(tu.p) + ':' + t, '1', KEEP); } catch (e) {}
      if (tu.pub) await env.DB.put('pub:' + t, '1', { ...KEEP, metadata: pubRow(tu, t) });
      await Promise.all(L.keys.map(k => env.DB.delete(k.name)));
    }
    return json({ ok: true });
  }
  // ----- classement général (calculé toutes les 15 min) -----
  if (a === 'top') return json((await env.DB.get('top', 'json')) || { t: 0, week: [], xp: [] });
  // ----- mode coach -----
  if (a === 'coach') {
    // v4.3 : nom du coach montré au client AVANT son accord de partage (seulement le nom affiché)
    if (c === 'info' && req.method === 'GET') { if (limited(req, 'coachi', 30)) return json({ ok: false, err: 'trop de demandes' }, 429); const C = /^[A-Z0-9]{8}$/.test(b || '') && await env.DB.get('cs:' + b, 'json'); return C ? json({ ok: true, n: C.n }) : json({ ok: false, err: 'code coach inconnu ou changé' }, 404); }
    const uid = body.uid || req.headers.get('X-Uid'), key = body.key || req.headers.get('X-Key'), u = await auth(env, uid, key);
    if (!u) return json({ ok: false, err: 'profil inconnu' }, 403);
    if (!b && req.method === 'POST') { // créer un espace coach
      if (limited(req, 'coachc', 3)) return json({ ok: false, err: 'trop de demandes' }, 429);
      await env.G.neuf('coach'); let id; do { id = rcode(8); } while (await env.DB.get('cs:' + id));
      await env.DB.put('cs:' + id, JSON.stringify({ o: uid, n: (pseudoBad(body.name) ? '' : PSEUDO(body.name)) || u.p, m: [], t: Date.now() }), KEEP); u.own = [...(u.own || []), id].slice(-5); await env.DB.put('u:' + uid, JSON.stringify(u), KEEP); return json({ ok: true, id });
    }
    if (!CID.test(b || '')) return json({ ok: false, err: 'code coach invalide' }, 400);
    const C = await env.DB.get('cs:' + b, 'json'); if (!C) return json({ ok: false, err: 'espace coach introuvable' }, 404);
    if (['join', 'leave', 'del', 'name'].includes(c) && limited(req, 'cadm', 60)) return json({ ok: false, err: 'trop de demandes, patiente une minute' }, 429);
    if (req.method !== 'GET' && (c === 'data' || c === 'msg') && limited(req, 'c' + c, 240)) return json({ ok: false, err: 'trop de demandes, patiente une minute' }, 429); // large : un coach écrit à toute une équipe, une équipe partage le même wifi
    const owner = C.o === uid, member = !owner && await coachIn(env, C, b, uid), d = req.headers.get('X-Member') || body.member;
    if (c === 'join') {
      if (owner) return json({ ok: false, err: 'c’est ton propre espace coach' }, 400);
      if (!member && (await coachAll(env, C, b)).length >= 200) return json({ ok: false, err: 'espace complet' }, 400);
      if (!(C.m || []).includes(uid)) await env.DB.put(`cj:${b}:${uid}`, '1', { ...KEEP, metadata: { t: Date.now() } });
      if (!(u.cj || []).includes(b)) { u.cj = [...(u.cj || []), b].slice(-10); await env.DB.put('u:' + uid, JSON.stringify(u), KEEP); } return json({ ok: true, n: C.n });
    }
    if (c === 'leave') {
      const who = owner && d ? d : uid; if (!owner && who !== uid) return json({ ok: false }, 403);
      if ((C.m || []).includes(who)) { C.m = C.m.filter(x => x !== who); await env.DB.put('cs:' + b, JSON.stringify(C), KEEP); } await coachWipe(env, b, who); return json({ ok: true });
    }
    if (c === 'del' && owner) { for (const m of await coachAll(env, C, b)) await coachWipe(env, b, m); await env.DB.delete('cs:' + b); return json({ ok: true }); } // effacement de l’espace coach et de tout ce qu’il contient
    if (c === 'name' && owner && req.method === 'POST') { const n = pseudoBad(body.name) ? '' : PSEUDO(body.name); if (n.length < 2) return json({ ok: false, err: 'nom refusé : 2 à 20 caractères, respectueux' }, 400); if (n !== C.n) { C.n = n; await env.DB.put('cs:' + b, JSON.stringify(C), KEEP); } return json({ ok: true, n }); }
    if (c === 'list' && owner) {
      if (Date.now() - (C.r || C.t || 0) > 60 * 864e5) { C.r = Date.now(); await env.DB.put('cs:' + b, JSON.stringify(C), KEEP); } // espace utilisé : la conservation (13 mois) repart
      const L = await Promise.all((await coachAll(env, C, b)).map(async id => { const r = await env.DB.getWithMetadata(`cd:${b}:${id}`, 'stream'); if (r.value) r.value.cancel && r.value.cancel(); const m = await env.DB.getWithMetadata(`cm:${b}:${id}`, 'stream'); if (m.value) m.value.cancel && m.value.cancel(); const m0 = m.metadata || {}, mm = m0.t ? { ...m0, ...(((await env.DB.get(`cms:${b}:${id}`, 'json')) || {})[m0.t] || {}) } : {}; return { id, t: (r.metadata || {}).t || 0, mt: mm.t || 0, mr: mm.r || 0, mrc: mm.rc || 0, mst: mm.st || '', msa: mm.sa || 0 }; })); return json({ ok: true, n: C.n, list: L }); }
    // données du client (chiffrées) : le client écrit les siennes, le coach les lit
    if (c === 'data') {
      const who = owner ? d : uid; if (!owner && !member) return json({ ok: false, err: 'non membre' }, 403); if (!UID.test(who || '')) return json({ ok: false }, 400);
      if (req.method === 'PUT' && who === uid && !owner) { const J = (C.m || []).includes(uid) ? null : await env.DB.getWithMetadata(`cj:${b}:${uid}`); if (J && J.metadata && Date.now() - J.metadata.t > 60 * 864e5) await env.DB.put(`cj:${b}:${uid}`, '1', { ...KEEP, metadata: { t: Date.now() } });
        const buf = await req.arrayBuffer(); if (buf.byteLength > 512 * 1024 || buf.byteLength < 29) return json({ ok: false, err: 'taille invalide' }, 413); await env.DB.put(`cd:${b}:${uid}`, buf, { ...KEEP, metadata: { t: Date.now() } }); return json({ ok: true, n: C.n }); }
      if (req.method === 'GET') { const r = await env.DB.getWithMetadata(`cd:${b}:${who}`, 'arrayBuffer'); return r.value ? new Response(r.value, { headers: { ...CORS, ...SEC, 'Content-Type': 'application/octet-stream', 'X-Stamp': String((r.metadata || {}).t || 0) } }) : json({ ok: false }, 404); }
    }
    // message / programme du coach (chiffré) : le coach écrit, le client lit puis confirme la lecture
    if (c === 'msg') {
      const who = owner ? d : uid; if (!owner && !member) return json({ ok: false }, 403); if (!UID.test(who || '')) return json({ ok: false }, 400);
      if (req.method === 'PUT' && owner && !(await coachIn(env, C, b, who))) return json({ ok: false, err: 'pas membre de cet espace' }, 403);
      // v5.0 : chaque donnée n’a qu’un seul auteur. Le coach écrit l’envoi (cm) et l’historique (cmh) ; le client écrit seulement ses statuts (cms).
      // Avant, la réponse du client réécrivait l’envoi : avec le délai de lecture de Cloudflare KV (60 s), un nouvel envoi pouvait être écrasé.
      const ST = async () => (await env.DB.get(`cms:${b}:${who}`, 'json')) || {}, H = async () => (await env.DB.get(`cmh:${b}:${who}`, 'json')) || [], HS = L => env.DB.put(`cmh:${b}:${who}`, JSON.stringify(L.slice(-20)), KEEP);
      const merge = (h, s) => { const x = s[h.t] || {}, o = { ...h, rc: x.rc || h.rc || 0, r: x.r || h.r || 0 }; if (h.st === 'retire') return o; if (x.st) { o.st = x.st; o.sa = x.sa; } return o; };
      if (req.method === 'PUT' && owner) { const buf = await req.arrayBuffer(); if (buf.byteLength > 256 * 1024 || buf.byteLength < 29) return json({ ok: false, err: 'taille invalide' }, 413); const L = await H(), t = Math.max(Date.now(), ...L.map(x => x.t + 1)); await env.DB.put(`cm:${b}:${who}`, buf, { ...KEEP, metadata: { t } }); L.forEach(x => { if (!x.st) { x.st = 'remplace'; x.sa = t; } }); L.push({ t, rc: 0, r: 0, st: '', sa: 0 }); await HS(L); return json({ ok: true, t }); }
      if (req.method === 'DELETE' && owner) { const L = await H(), x = L.at(-1); await env.DB.delete(`cm:${b}:${who}`); if (x && x.st !== 'retire') { x.st = 'retire'; x.sa = Date.now(); await HS(L); } return json({ ok: true }); }
      if (req.method === 'GET' && c2 === 'hist') { if (!owner) return json({ ok: false }, 403); const s = await ST(); return json({ ok: true, hist: (await H()).map(h => merge(h, s)) }); }
      if (req.method === 'GET') { const r = await env.DB.getWithMetadata(`cm:${b}:${who}`, 'arrayBuffer'); if (!r.value) return json({ ok: false }, 404); const m0 = r.metadata || {}, md = { ...m0, ...((await ST())[m0.t] || {}) }; return new Response(r.value, { headers: { ...CORS, ...SEC, 'Content-Type': 'application/octet-stream', 'X-Stamp': String(md.t || 0), 'X-Read': String(md.r || 0), 'X-Recv': String(md.rc || 0), 'X-State': String(md.st || '') } }); }
      if (req.method === 'POST' && !owner) {
        const st = ['recu', 'lu', 'applique', 'refuse', 'plus_tard'].includes(body.s) ? body.s : 'lu', r = await env.DB.getWithMetadata(`cm:${b}:${uid}`, 'stream'); if (r.value && r.value.cancel) r.value.cancel(); if (!r.metadata) return json({ ok: false, err: 'envoi retiré ou remplacé' }, 404);
        const t = r.metadata.t, now = Date.now(), s = await ST(); if (body.t && +body.t !== t) return json({ ok: false, err: 'envoi remplacé' }, 409);
        const x = { rc: r.metadata.rc || 0, r: r.metadata.r || 0, st: r.metadata.st || '', sa: r.metadata.sa || 0, ...(s[t] || {}) }, was = JSON.stringify(x);
        if (!x.rc) x.rc = now; if (st !== 'recu' && !x.r) x.r = now; if (['applique', 'refuse', 'plus_tard'].includes(st) && x.st !== st) { x.st = st; x.sa = now; }
        if (JSON.stringify(x) !== was) { s[t] = x; await env.DB.put(`cms:${b}:${uid}`, JSON.stringify(Object.fromEntries(Object.entries(s).sort((p, q) => q[0] - p[0]).slice(0, 20))), KEEP); }
        return json({ ok: true, t, ...x });
      }
    }
    return json({ ok: false, err: 'non autorisé' }, 403);
  }
  return null;
}
// classement général : recalculé par la tâche programmée (une seule lecture de liste)
async function topTick(env) {
  const rows = []; let cursor; do { const L = await env.DB.list({ prefix: 'pub:', cursor }); cursor = L.list_complete ? null : L.cursor; L.keys.forEach(k => k.metadata && rows.push(k.metadata)); } while (cursor && rows.length < 20000);
  const wk = weekKey(), cur = rows.map(r => ({ ...r, s: r.w === wk ? r.s : 0, m: r.w === wk ? r.m : 0 })).filter(r => r.p);
  const week = cur.filter(r => r.s > 0).sort((x, y) => wScore(y) - wScore(x)).slice(0, 50), xp = [...cur].sort((x, y) => y.xp - x.xp).slice(0, 50);
  const mo = monthKey(), dk = defiKey(mo), month = cur.map(r => r.mo === mo ? r : { ...r, ms: 0, mm: 0, mk: 0, md: 0, mj: 0 }).filter(r => r[dk] > 0).sort((x, y) => y[dk] - x[dk]).slice(0, 50);
  await env.DB.put('top', JSON.stringify({ t: Date.now(), wk, n: cur.length, week, xp, mo, dk, month }));
}

// =====================================================================
// v3 : connexion Strava (facultative). Secrets à ajouter dans Cloudflare : STRAVA_ID et STRAVA_SECRET.
// Le téléphone garde une clé secrète ; le serveur ne garde que son empreinte, avec les jetons Strava (lecture seule).
// Les données Strava sont renvoyées uniquement au sportif qui les a autorisées (règles de l’API Strava).
// =====================================================================
const SKEY = /^[a-z0-9]{32,64}$/;
const hx = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cleanReturn = r => { const u = new URL(r); return u.origin + u.pathname.replace(/[^\w\-./~]/g, ''); };
const cookieOf = (req, n) => ((req.headers.get('Cookie') || '').split(/;\s*/).find(c => c.startsWith(n + '=')) || '').slice(n.length + 1);
const okReturn = (r, origin) => { try { const u = new URL(r); return u.protocol === 'https:' && (u.origin === origin || /^[a-z0-9-]+\.github\.io$/.test(u.hostname)); } catch (e) { return false; } };
const html = (t, b, s = 200) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t}</title><body style="font-family:-apple-system,system-ui,sans-serif;background:#070b14;color:#e5e7eb;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px"><div style="max-width:420px">${b}</div></body>`, { status: s, headers: { 'Content-Type': 'text/html;charset=utf-8', ...SEC } });
async function stravaToken(env, h) {
  const T = await env.DB.get('st:' + h, 'json'); if (!T) return null;
  if (T.exp > Date.now() / 1000 + 120) return T;
  const r = await fetch('https://www.strava.com/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client_id: env.STRAVA_ID, client_secret: env.STRAVA_SECRET, grant_type: 'refresh_token', refresh_token: T.rt }) });
  if (!r.ok) { if (r.status === 400 || r.status === 401) await env.DB.delete('st:' + h); return null; }
  const o = await r.json(); Object.assign(T, { at: o.access_token, rt: o.refresh_token, exp: o.expires_at }); await env.DB.put('st:' + h, JSON.stringify(T), KEEP); return T;
}
// réduit un tracé à ~n points, en gardant le début et la fin
const thin = (arr, n) => { if (!arr || arr.length <= n) return arr || []; const out = [], step = (arr.length - 1) / (n - 1); for (let i = 0; i < n; i++) out.push(arr[Math.round(i * step)]); return out; };
async function strava(req, env, b) {
  const u = new URL(req.url);
  if (!env.STRAVA_ID || !env.STRAVA_SECRET) return b === 'cb' || b === 'start' ? html('Strava', '<h2>Strava pas encore configuré</h2><p>Le propriétaire du serveur doit ajouter STRAVA_ID et STRAVA_SECRET dans Cloudflare.</p>', 501) : json({ ok: false, err: 'Strava n’est pas encore configuré sur le serveur' }, 501);
  if (b === 'init' && req.method === 'POST') { // le téléphone prépare la connexion avec sa clé (jamais dans une adresse web)
    if (limited(req, 'sinit', 10)) return json({ ok: false, err: 'trop de demandes' }, 429);
    const o = await req.json().catch(() => ({})); if (!SKEY.test(o.k || '') || !okReturn(o.r, u.origin)) return json({ ok: false, err: 'données invalides' }, 400);
    // v3.5 sécurité : le lien est lié à l'appareil qui l'a demandé (cookie), sinon un code à recopier dans l'appli est exigé
    const st = rcode(24).toLowerCase(), nc = rcode(24); await env.DB.put('sn:' + st, JSON.stringify({ h: await sha(o.k), r: cleanReturn(o.r), nc }), { expirationTtl: 900 });
    const res = json({ ok: true, s: st, url: `${u.origin}/api/strava/start?s=${st}` }); res.headers.append('Set-Cookie', `stv=${nc}; Max-Age=900; Path=/api/strava; HttpOnly; Secure; SameSite=Lax`); return res;
  }
  if (b === 'start') {
    const st = u.searchParams.get('s') || ''; if (!/^[a-z0-9]{24}$/.test(st) || !(await env.DB.get('sn:' + st))) return html('Strava', '<h2>Lien expiré</h2><p>Reviens dans Bogatyr et touche à nouveau « Connecter Strava ».</p>', 400);
    const q = new URLSearchParams({ client_id: env.STRAVA_ID, response_type: 'code', redirect_uri: `${u.origin}/api/strava/cb`, approval_prompt: 'auto', scope: 'read,activity:read_all', state: st });
    return Response.redirect('https://www.strava.com/oauth/authorize?' + q, 302);
  }
  if (b === 'cb') {
    const st = u.searchParams.get('state') || '', P = /^[a-z0-9]{24}$/.test(st) && await env.DB.get('sn:' + st, 'json'); if (!P) return html('Strava', '<h2>Lien expiré</h2><p>Recommence depuis Bogatyr.</p>', 400);
    await env.DB.delete('sn:' + st); const back = `<p><a href="${hx(P.r)}?strava=ok" style="display:inline-block;margin-top:16px;padding:14px 22px;border-radius:14px;background:#22c55e;color:#04210f;font-weight:800;text-decoration:none">Revenir dans Bogatyr</a></p>`;
    if (u.searchParams.get('error') || !u.searchParams.get('code')) return html('Strava', '<h2>Connexion annulée</h2><p>Aucune donnée n’a été partagée.</p>' + back.replace('?strava=ok', ''));
    if (!/activity:read/.test(u.searchParams.get('scope') || '')) return html('Strava', '<h2>Autorisation incomplète</h2><p>Coche « Voir les données de vos activités » pour que Bogatyr puisse importer tes séances.</p>' + back.replace('?strava=ok', ''));
    const r = await fetch('https://www.strava.com/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client_id: env.STRAVA_ID, client_secret: env.STRAVA_SECRET, code: u.searchParams.get('code'), grant_type: 'authorization_code' }) });
    if (!r.ok) return html('Strava', '<h2>Strava a refusé la connexion</h2><p>Réessaie dans quelques minutes.</p>' + back.replace('?strava=ok', ''), 502);
    const o = await r.json(), ath = o.athlete || {};
    const T = { at: o.access_token, rt: o.refresh_token, exp: o.expires_at, id: ath.id, n: String(ath.firstname || '').slice(0, 30), t: Date.now() }; /* RGPD : minimisation, seul le prénom est gardé */
    if (!P.nc || cookieOf(req, 'stv') !== P.nc) { // ouvert dans un autre navigateur que celui qui a demandé la connexion : on n'active qu'avec un code recopié dans l'appli
      const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000)); await env.DB.put('sp:' + st, JSON.stringify({ T, h: P.h, code, f: 0 }), { expirationTtl: 900 });
      return html('Strava', `<div style="font-size:48px">🔐</div><h2>Dernière étape</h2><p>Pour terminer, retourne dans Bogatyr et saisis ce code :</p><p style="font-size:40px;font-weight:800;letter-spacing:6px;margin:10px 0">${code}</p><p style="color:#94a3b8;font-size:13px">Si tu n’as pas demandé à connecter Strava à Bogatyr, ferme cette page : rien ne sera partagé.</p>`);
    }
    await env.DB.put('st:' + P.h, JSON.stringify(T), KEEP);
    return html('Strava connecté', `<div style="font-size:56px">✅</div><h2>Strava est connecté</h2><p>Tes activités arriveront automatiquement dans Bogatyr.</p>${back}<p style="color:#94a3b8;font-size:13px">Si Bogatyr est installé sur l’écran d’accueil, ferme cette page et rouvre l’appli depuis son icône.</p>`);
  }
  if (b === 'claim' && req.method === 'POST') {
    if (limited(req, 'sclaim', 10)) return json({ ok: false, err: 'trop d’essais, réessaie dans une minute' }, 429);
    const o = await req.json().catch(() => ({})); if (!SKEY.test(o.k || '') || !/^[a-z0-9]{24}$/.test(o.s || '')) return json({ ok: false, err: 'données invalides' }, 400);
    const Pd = await env.DB.get('sp:' + o.s, 'json'); if (!Pd || Pd.h !== await sha(o.k)) return json({ ok: false, err: 'code expiré : recommence la connexion' }, 404);
    if (String(o.code || '').trim() !== Pd.code) { Pd.f++; Pd.f >= 5 ? await env.DB.delete('sp:' + o.s) : await env.DB.put('sp:' + o.s, JSON.stringify(Pd), { expirationTtl: 900 }); return json({ ok: false, err: 'code incorrect' }, 403); }
    await env.DB.delete('sp:' + o.s); await env.DB.put('st:' + Pd.h, JSON.stringify(Pd.T), KEEP); return json({ ok: true, n: Pd.T.n });
  }
  const o = await req.json().catch(() => ({})); if (!SKEY.test(o.k || '')) return json({ ok: false, err: 'clé invalide' }, 400);
  if (limited(req, 'sreq', 30)) return json({ ok: false, err: 'trop de demandes, patiente une minute' }, 429);
  const h = await sha(o.k);
  if (b === 'status') { const T = await env.DB.get('st:' + h, 'json'); return json({ ok: true, on: !!T, n: T ? T.n : '' }); }
  if (b === 'off') {
    const T = await env.DB.get('st:' + h, 'json'); if (T) { try { await fetch('https://www.strava.com/oauth/deauthorize', { method: 'POST', headers: { Authorization: 'Bearer ' + T.at } }); } catch (e) {} await env.DB.delete('st:' + h); }
    return json({ ok: true });
  }
  if (b === 'acts') {
    if (limited(req, 'sacts', 8)) return json({ ok: false, err: 'patiente une minute' }, 429);
    const T = await stravaToken(env, h); if (!T) return json({ ok: false, off: true, err: 'Strava déconnecté : reconnecte-le' }, 401);
    const H = { Authorization: 'Bearer ' + T.at }, after = Math.max(0, Math.floor(+o.after || 0)), max = Math.min(5, Math.max(0, +o.max || 3));
    const lr = await fetch(`https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=30`, { headers: H }); if (!lr.ok) return json({ ok: false, err: 'Strava indisponible (' + lr.status + ')' }, 502);
    const L = (await lr.json()).sort((a, b) => a.start_date.localeCompare(b.start_date)); const out = [];
    for (const a of L) {
      const x = { id: String(a.id), name: String(a.name || '').slice(0, 80), type: a.sport_type || a.type, start: a.start_date, local: a.start_date_local, sec: a.moving_time, el: a.elapsed_time, m: a.distance, asc: a.total_elevation_gain, hr: a.average_heartrate || null, hrmax: a.max_heartrate || null, kj: a.kilojoules || null, pw: a.device_watts ? a.average_watts || null : null, np: a.device_watts ? a.weighted_average_watts || null : null, pmax: a.device_watts ? a.max_watts || null : null, cad: a.average_cadence || null };
      if (out.filter(y => y.trk).length < max && (a.map && a.map.summary_polyline || a.has_heartrate || a.device_watts)) {
        try { const sr = await fetch(`https://www.strava.com/api/v3/activities/${a.id}/streams?keys=latlng,altitude,time,heartrate,watts&key_by_type=true`, { headers: H });
          if (sr.ok) { const s = await sr.json(), t = (s.time || {}).data || [], ll = (s.latlng || {}).data || [], al = (s.altitude || {}).data || [], hrd = (s.heartrate || {}).data || [];
            const pts = ll.map((p, i) => [Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5, al[i] != null ? Math.round(al[i] * 10) / 10 : null, t[i] || 0]);
            x.trk = thin(pts, 900); x.hrs = thin(hrd.map((v, i) => [t[i] || 0, v]), 300); const wd = (s.watts || {}).data || []; if (wd.length > 30) x.best = bestPow(t, wd); } } catch (e) {}
      }
      out.push(x);
    }
    return json({ ok: true, n: T.n, acts: out, more: L.length === 30 });
  }
  return json({ ok: false, err: 'inconnu' }, 404);
}

const SRV = {
  async fetch(req, env0, ctx) {
    const env = env0.DB ? garder(env0, ipKey(req), req.method === 'DELETE') : env0;
    try { return await SRV.repondre(req, env); }
    finally { if (env.G) { const p = env.G.fin().catch(() => {}); if (ctx && ctx.waitUntil) ctx.waitUntil(p); else await p; } }
  },
  async repondre(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (!env.DB) return json({ ok: false, err: 'Liaison KV « DB » manquante (voir LISEZMOI)' }, 500);
    const u0 = new URL(req.url);
    // appli hébergée sur le même projet : une adresse inconnue (ex. /sport-suivi-/, ancien lien) renvoie vers l’appli au lieu d’une page 404
    if (env.ASSETS && !/^\/(api|vapid|sub|test|msg|sync|me|grp|top|coach|strava|fr|act|feed|react|ch|health|stats|bug|montre)(\/|$)/.test(u0.pathname) && req.method === 'GET') return Response.redirect(u0.origin + '/' + u0.search, 302);
    const u = new URL(req.url), [, a, b] = u.pathname.replace(/^\/api(?=\/|$)/, '').split('/'); // accepte /api/… (appli et serveur sur le même projet)
    try {
      if (!a) return json({ ok: true, app: 'Bogatyr', v: VERSION });
      if (a === 'vapid') return json({ key: (await vapid(env)).pub });
      // ----- abonnement aux rappels -----
      if (a === 'sub' && req.method === 'POST') {
        if (limited(req, 'sub', 10)) return json({ ok: false, err: 'trop de demandes' }, 429);
        const o = await req.json(); if (!ID.test(o.id || '') || !pushUrlOk((o.sub || {}).endpoint || '')) return json({ ok: false, err: 'données invalides' }, 400);
        const p = o.plan || {}, meta = { e: o.sub.endpoint, tz: /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(p.tz || '') ? p.tz : 'Europe/Paris', md: p.md ? Math.min(28, Math.max(1, Math.round(+p.md) || 1)) : 0, mt: HM.test(p.mt || '') ? p.mt : '07:30',
          sd: Array.isArray(p.sd) ? [...new Set(p.sd.map(Number).filter(x => Number.isInteger(x) && x >= 0 && x <= 6))] : null, st: HM.test(p.st || '') ? p.st : null,
          ls: YMD.test(p.ls || '') ? p.ls : null, td: YMD.test(p.td || '') ? p.td : null, wb: !!p.wb, ni: !!p.ni };
        const old = await env.DB.getWithMetadata('sub:' + o.id); if (old && old.metadata && old.metadata.nl) meta.nl = old.metadata.nl;
        if (JSON.stringify(meta).length > 1000) return json({ ok: false, err: 'adresse de notification trop longue' }, 400);
        if (!old || !old.metadata) await env.G.neuf('rappel');
        await env.DB.put('sub:' + o.id, '1', { ...KEEP, metadata: meta }); return json({ ok: true });
      }
      if (a === 'sub' && req.method === 'DELETE' && ID.test(b || '')) { if (limited(req, 'subd', 10)) return json({ ok: false, err: 'trop de demandes, patiente une minute' }, 429); await env.DB.delete('sub:' + b); return json({ ok: true }); }
      if (a === 'test' && req.method === 'POST' && ID.test(b || '')) {
        if (limited(req, 'test', 3)) return json({ ok: false, err: 'patiente une minute' }, 429);
        const k = await env.DB.getWithMetadata('sub:' + b); if (!k.metadata) return json({ ok: false, err: 'pas abonné' }, 404);
        const st = await push(env, b, k.metadata.e, { title: '✅ Notifications Bogatyr actives', body: 'Tu recevras tes rappels de séance, de pesée et de bilan.', url: './' }, await vapid(env), {});
        return json({ ok: st < 300, status: st });
      }
      if (a === 'msg' && ID.test(b || '')) return json((await env.DB.get('msg:' + b, 'json')) || { title: 'Bogatyr', body: 'Ouvre l’appli', url: './' });
      // ----- sauvegarde chiffrée (le serveur ne voit que des données illisibles) -----
      if (a === 'sync' && ID.test(b || '')) {
        if (req.method === 'PUT') {
          if (limited(req, 'sync', 6)) return json({ ok: false, err: 'trop de demandes' }, 429);
          if (+(req.headers.get('Content-Length') || 0) > MAX_SYNC) return json({ ok: false, err: 'trop gros' }, 413);
          const old = await env.DB.getWithMetadata('sync:' + b, 'stream'); if (old.value) old.value.cancel && old.value.cancel();
          if (old.metadata && Date.now() - old.metadata.w < 30000) return json({ ok: false, err: 'trop rapproché' }, 429);
          const body = await req.arrayBuffer(); if (body.byteLength > MAX_SYNC || body.byteLength < 29) return json({ ok: false, err: 'taille invalide' }, 413);
          const t = Math.min(+req.headers.get('X-Stamp') || Date.now(), Date.now() + 864e5), dev = (req.headers.get('X-Dev') || '').replace(/[^a-z0-9]/g, '').slice(0, 24);
          if (!old.metadata) await env.G.neuf('sauvegarde');
          await env.DB.put('sync:' + b, body, { ...KEEP, metadata: { t, w: Date.now(), dev, n: body.byteLength } }); return json({ ok: true, t });
        }
        if (req.method === 'DELETE') { if (limited(req, 'syncd', 6)) return json({ ok: false, err: 'trop de demandes, patiente une minute' }, 429); await env.DB.delete('sync:' + b); return json({ ok: true }); }
        if (u.searchParams.has('meta')) { const r = await env.DB.getWithMetadata('sync:' + b, 'stream'); if (r.value) r.value.cancel && r.value.cancel(); return json(r.metadata || { t: 0 }); }
        const r = await env.DB.getWithMetadata('sync:' + b, 'arrayBuffer'); if (!r.value) return json({ ok: false, err: 'aucune sauvegarde' }, 404);
        if (limited(req, 'get', 30)) return json({ ok: false, err: 'trop de demandes' }, 429);
        return new Response(r.value, { headers: { ...CORS, ...SEC, 'Content-Type': 'application/octet-stream', 'X-Stamp': String(r.metadata.t), 'X-Dev': r.metadata.dev || '' } });
      }
      if (a === 'strava') return await strava(req, env, b);
      if (a === 'health') { const t0 = Date.now(); let kv = true; try { await env.DB.get('health'); } catch (e) { kv = false; } return json({ ok: kv, v: VERSION, kv, ms: Date.now() - t0, t: new Date().toISOString() }, kv ? 200 : 503); } // surveillance (ex. UptimeRobot)
      if (a === 'stats') return stats(req, env, b);
      if (a === 'bug') return bug(req, env, b);
      if (a === 'montre') return await montre(req, env, b, u.pathname.replace(/^\/api/, '').split('/')[3]);
      if (['me', 'grp', 'top', 'coach', 'report', 'fr', 'act', 'feed', 'react', 'ch'].includes(a)) { const r = await social(req, env, a, b, u.pathname.replace(/^\/api/, '').split('/')[3], u.pathname.replace(/^\/api/, '').split('/')[4]); if (r) return r; }
      return json({ ok: false, err: 'inconnu' }, 404);
    } catch (e) { if (e instanceof Refus) return json({ ok: false, err: G_TXT[e.why] || G_TXT.jour, code: 'quota' }, e.why === 'heure' ? 429 : 503); console.error(e); if (/limit exceeded|quota|exceeded/i.test(String(e && e.message))) return json({ ok: false, err: 'Le serveur a atteint sa limite du jour. Tes données restent sur ton téléphone : réessaie demain.', code: 'quota' }, 503); return json({ ok: false, err: 'erreur du serveur' }, 500); }
  },
  // le passage tous les quarts d’heure efface aussi les empreintes de la veille, même sans visite
  async scheduled(ev, env0, ctx) { const env = garder(env0, ''); ctx.waitUntil(Promise.all([tick(env), topTick(env).catch(() => {})]).finally(() => env.G.fin(true).catch(() => {}))); },
};
export default SRV;

/* meilleures puissances moyennes (5 s, 1, 5, 20, 60 min) calculées ici pour ne pas envoyer tout le flux au téléphone */
function bestPow(t, w) {
  const n = Math.min(6 * 3600, Math.round((t[t.length - 1] || 0) - (t[0] || 0)) + 1); if (n < 10) return null;
  const a = new Float32Array(n); let j = 0; for (let s = 0; s < n; s++) { while (j + 1 < t.length && t[j + 1] - t[0] <= s) j++; a[s] = s - (t[j] - t[0]) > 5 ? 0 : (w[j] || 0); }
  const out = {}; for (const d of [5, 60, 300, 1200, 3600]) { if (d > n) break; let sm = 0, b = 0; for (let i = 0; i < n; i++) { sm += a[i]; if (i >= d) sm -= a[i - d]; if (i >= d - 1 && sm > b) b = sm; } out[d] = Math.round(b / d); }
  return out;
}
