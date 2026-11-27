// =====================================================================
// ApexFit — serveur gratuit (Cloudflare Workers)
// Rôle : 1) envoyer les rappels (séances, pesée du mois) en notification
//        2) garder une sauvegarde CHIFFRÉE sur le téléphone (le serveur ne peut pas la lire)
// Installation : voir serveur/LISEZMOI.md
//   - Liaison KV nommée  DB   (Workers KV)
//   - Déclencheur Cron   */15 * * * *
// Aucune clé à créer : le serveur fabrique lui-même ses clés de notification au premier appel.
// =====================================================================
const VERSION = '1.1';
const CONTACT = 'https://rinate83.github.io/sport-suivi-/';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,X-Stamp,X-Dev', 'Access-Control-Expose-Headers': 'X-Stamp,X-Dev' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, ...SEC, 'Content-Type': 'application/json' } });
// seuls les vrais services de notification (Apple, Google, Mozilla, Microsoft) : empêche d’utiliser le serveur pour frapper d’autres sites
const PUSH_HOSTS = /^(web\.push\.apple\.com|fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;
const pushUrlOk = e => { try { const u = new URL(e); return u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname) && e.length < 600; } catch (x) { return false; } };
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_SYNC = 3 * 1024 * 1024; // une sauvegarde compressée pèse ~100 Ko ; 3 Mo laisse de la marge
// limite de débit par adresse IP (par instance du serveur) : freine les abus qui épuiseraient le quota gratuit
const RL = new Map();
function limited(req, kind, max, per = 60000) {
  const ip = req.headers.get('CF-Connecting-IP') || '?', k = kind + ':' + ip, now = Date.now(), r = RL.get(k) || { n: 0, t: now };
  if (now - r.t > per) { r.n = 0; r.t = now; } r.n++; RL.set(k, r); if (RL.size > 5000) RL.clear(); return r.n > max;
}
const ID = /^[a-z0-9]{16,64}$/;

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
    return { day: +p.day, min: +p.hour * 60 + +p.minute, wd: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) };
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
      if (m.md && now.day === m.md && inWin(now.min, hm(m.mt || '07:30'))) out.push(['⚖️ Pesée et mensurations du mois', 'À jeun, avant le petit-déjeuner : 2 minutes pour suivre votre évolution.', './?a=pesee']);
      if (m.sd && m.sd.includes(now.wd) && inWin(now.min, hm(m.st))) out.push(['💪 Séance du jour', 'C’est l’heure de votre séance ApexFit.', './?a=jour']);
      if (!out.length) continue;
      try { await push(env, id, m.e, { title: out.map(o => o[0]).join(' · '), body: out.map(o => o[1]).join('\n'), url: out[0][2] }, v, cache); sent++; } catch (e) {}
    }
  } while (cursor);
  return sent;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (!env.DB) return json({ ok: false, err: 'Liaison KV « DB » manquante (voir LISEZMOI)' }, 500);
    const u = new URL(req.url), [, a, b] = u.pathname.replace(/^\/api(?=\/|$)/, '').split('/'); // accepte /api/… (appli et serveur sur le même projet)
    try {
      if (!a) return json({ ok: true, app: 'ApexFit', v: VERSION });
      if (a === 'vapid') return json({ key: (await vapid(env)).pub });
      // ----- abonnement aux rappels -----
      if (a === 'sub' && req.method === 'POST') {
        if (limited(req, 'sub', 10)) return json({ ok: false, err: 'trop de demandes' }, 429);
        const o = await req.json(); if (!ID.test(o.id || '') || !pushUrlOk((o.sub || {}).endpoint || '')) return json({ ok: false, err: 'données invalides' }, 400);
        const p = o.plan || {}, meta = { e: o.sub.endpoint, tz: /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(p.tz || '') ? p.tz : 'Europe/Paris', md: p.md ? Math.min(28, Math.max(1, Math.round(+p.md) || 1)) : 0, mt: HM.test(p.mt || '') ? p.mt : '07:30',
          sd: Array.isArray(p.sd) ? [...new Set(p.sd.map(Number).filter(x => Number.isInteger(x) && x >= 0 && x <= 6))] : null, st: HM.test(p.st || '') ? p.st : null };
        if (JSON.stringify(meta).length > 1000) return json({ ok: false, err: 'adresse de notification trop longue' }, 400);
        await env.DB.put('sub:' + o.id, '1', { metadata: meta }); return json({ ok: true });
      }
      if (a === 'sub' && req.method === 'DELETE' && ID.test(b || '')) { await env.DB.delete('sub:' + b); return json({ ok: true }); }
      if (a === 'test' && req.method === 'POST' && ID.test(b || '')) {
        if (limited(req, 'test', 3)) return json({ ok: false, err: 'patientez une minute' }, 429);
        const k = await env.DB.getWithMetadata('sub:' + b); if (!k.metadata) return json({ ok: false, err: 'pas abonné' }, 404);
        const st = await push(env, b, k.metadata.e, { title: '✅ Notifications ApexFit actives', body: 'Vous recevrez vos rappels de séance et de pesée.', url: './' }, await vapid(env), {});
        return json({ ok: st < 300, status: st });
      }
      if (a === 'msg' && ID.test(b || '')) return json((await env.DB.get('msg:' + b, 'json')) || { title: 'ApexFit', body: 'Ouvrez l’appli', url: './' });
      // ----- sauvegarde chiffrée (le serveur ne voit que des données illisibles) -----
      if (a === 'sync' && ID.test(b || '')) {
        if (req.method === 'PUT') {
          if (limited(req, 'sync', 6)) return json({ ok: false, err: 'trop de demandes' }, 429);
          if (+(req.headers.get('Content-Length') || 0) > MAX_SYNC) return json({ ok: false, err: 'trop gros' }, 413);
          const old = await env.DB.getWithMetadata('sync:' + b, 'stream'); if (old.value) old.value.cancel && old.value.cancel();
          if (old.metadata && Date.now() - old.metadata.w < 30000) return json({ ok: false, err: 'trop rapproché' }, 429);
          const body = await req.arrayBuffer(); if (body.byteLength > MAX_SYNC || body.byteLength < 29) return json({ ok: false, err: 'taille invalide' }, 413);
          const t = Math.min(+req.headers.get('X-Stamp') || Date.now(), Date.now() + 864e5), dev = (req.headers.get('X-Dev') || '').replace(/[^a-z0-9]/g, '').slice(0, 24);
          await env.DB.put('sync:' + b, body, { metadata: { t, w: Date.now(), dev, n: body.byteLength } }); return json({ ok: true, t });
        }
        if (req.method === 'DELETE') { await env.DB.delete('sync:' + b); return json({ ok: true }); }
        if (u.searchParams.has('meta')) { const r = await env.DB.getWithMetadata('sync:' + b, 'stream'); if (r.value) r.value.cancel && r.value.cancel(); return json(r.metadata || { t: 0 }); }
        const r = await env.DB.getWithMetadata('sync:' + b, 'arrayBuffer'); if (!r.value) return json({ ok: false, err: 'aucune sauvegarde' }, 404);
        if (limited(req, 'get', 30)) return json({ ok: false, err: 'trop de demandes' }, 429);
        return new Response(r.value, { headers: { ...CORS, ...SEC, 'Content-Type': 'application/octet-stream', 'X-Stamp': String(r.metadata.t), 'X-Dev': r.metadata.dev || '' } });
      }
      return json({ ok: false, err: 'inconnu' }, 404);
    } catch (e) { console.error(e); return json({ ok: false, err: 'erreur du serveur' }, 500); }
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(tick(env)); },
};
