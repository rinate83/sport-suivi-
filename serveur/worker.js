// =====================================================================
// ApexFit — serveur gratuit (Cloudflare Workers)
// Rôle : 1) envoyer les rappels (séances, pesée du mois) en notification
//        2) garder une sauvegarde CHIFFRÉE sur le téléphone (le serveur ne peut pas la lire)
// Installation : voir serveur/LISEZMOI.md
//   - Liaison KV nommée  DB   (Workers KV)
//   - Déclencheur Cron   */15 * * * *
// Aucune clé à créer : le serveur fabrique lui-même ses clés de notification au premier appel.
// =====================================================================
const VERSION = '2.0';
const CONTACT = 'https://rinate83.github.io/sport-suivi-/';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,X-Stamp,X-Dev,X-Uid,X-Key,X-Member', 'Access-Control-Expose-Headers': 'X-Stamp,X-Dev,X-Read' };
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


// =====================================================================
// v2 : classements (amis et général) + mode coach
// Identité sans compte : un identifiant aléatoire + une clé secrète gardée sur le téléphone (le serveur n’en garde qu’une empreinte).
// Classement : seulement un pseudo et des chiffres d’entraînement (séances, minutes, XP, rang, série). Jamais de santé.
// Coach : les données partagées par le client sont chiffrées avec la clé contenue dans le code d’invitation (le serveur ne peut pas les lire).
// =====================================================================
const UID = /^[a-z0-9]{16,40}$/, GCODE = /^[A-Z2-9]{6}$/, CID = /^[A-Z2-9]{8}$/;
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rcode = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => AB[b % AB.length]).join('');
const PSEUDO = s => String(s || '').normalize('NFC').replace(/[<>&"'`\\/{}\[\]]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
const AVATARS = ['💪', '🏃', '🚴', '🏊', '🧘', '🥊', '🏋️', '⚡', '🔥', '🦁', '🐺', '🦅', '🐉', '🌟', '🎯', '🏔️'];
async function auth(env, uid, key) {
  if (!UID.test(uid || '') || typeof key !== 'string' || key.length < 20) return null;
  const u = await env.DB.get('u:' + uid, 'json'); if (!u || u.th !== await sha(key)) return null; return u;
}
function cleanStats(s) {
  s = s || {}; const n = (v, max) => Math.max(0, Math.min(max, Math.round(+v || 0)));
  return { w: /^\d{4}-W\d{2}$/.test(s.w || '') ? s.w : '', s: n(s.s, 21), m: n(s.m, 2000), xp: n(s.xp, 1e7), rk: n(s.rk, 20), str: n(s.str, 3650), b: n(s.b, 500) };
}
const weekKey = (d = new Date()) => { const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7); return `${y}-W${String(w).padStart(2, '0')}`; };
// score de la semaine : la régularité compte plus que le volume (pas de prime au surentraînement)
const wScore = st => Math.min(st.s, 6) * 100 + Math.min(st.m, 360) / 3;
const pubRow = (u, uid, me) => ({ p: u.p, a: u.a, w: u.st.w, s: u.st.w === weekKey() ? u.st.s : 0, m: u.st.w === weekKey() ? u.st.m : 0, xp: u.st.xp, rk: u.st.rk, str: u.st.str, b: u.st.b, me: me && uid === me || undefined });

async function social(req, env, a, b, c) {
  const body = ['POST', 'PUT', 'DELETE'].includes(req.method) ? await req.clone().json().catch(() => ({})) : {};
  // ----- profil public (pseudo + chiffres) -----
  if (a === 'me' && req.method === 'POST') {
    if (limited(req, 'me', 20)) return json({ ok: false, err: 'trop de demandes' }, 429);
    const { uid, key } = body; if (!UID.test(uid || '') || typeof key !== 'string' || key.length < 20) return json({ ok: false, err: 'identifiant invalide' }, 400);
    let u = await env.DB.get('u:' + uid, 'json'); const th = await sha(key);
    if (u && u.th !== th) return json({ ok: false, err: 'clé incorrecte' }, 403);
    const p = PSEUDO(body.pseudo); if (p.length < 2) return json({ ok: false, err: 'pseudo trop court' }, 400);
    u = Object.assign(u || { g: [], c: [] }, { th, p, a: AVATARS.includes(body.av) ? body.av : '💪', pub: !!body.pub, st: cleanStats(body.st), t: Date.now() });
    await env.DB.put('u:' + uid, JSON.stringify(u));
    if (u.pub) await env.DB.put('pub:' + uid, '1', { metadata: pubRow(u) }); else await env.DB.delete('pub:' + uid);
    return json({ ok: true, groups: u.g });
  }
  if (a === 'me' && req.method === 'DELETE') { // droit à l’effacement : profil, groupes, classement
    const u = await auth(env, body.uid, body.key); if (!u) return json({ ok: false, err: 'non autorisé' }, 403);
    for (const g of u.g || []) { const G = await env.DB.get('g:' + g, 'json'); if (G) { G.m = G.m.filter(x => x !== body.uid); G.m.length ? await env.DB.put('g:' + g, JSON.stringify(G)) : await env.DB.delete('g:' + g); } }
    await env.DB.delete('u:' + body.uid); await env.DB.delete('pub:' + body.uid); return json({ ok: true });
  }
  // ----- groupes d’amis -----
  if (a === 'grp') {
    const u = await auth(env, body.uid, body.key); if (!u) return json({ ok: false, err: 'profil inconnu : enregistrez d’abord votre pseudo' }, 403);
    if (!b && req.method === 'POST') { // créer
      if (limited(req, 'grp', 5)) return json({ ok: false, err: 'trop de demandes' }, 429);
      if ((u.g || []).length >= 10) return json({ ok: false, err: '10 groupes maximum' }, 400);
      let code; do { code = rcode(6); } while (await env.DB.get('g:' + code));
      await env.DB.put('g:' + code, JSON.stringify({ n: PSEUDO(body.name) || 'Mes amis', o: body.uid, m: [body.uid], t: Date.now() }));
      u.g = [...new Set([...(u.g || []), code])]; await env.DB.put('u:' + body.uid, JSON.stringify(u)); return json({ ok: true, code });
    }
    if (!GCODE.test(b || '')) return json({ ok: false, err: 'code de groupe invalide' }, 400);
    const G = await env.DB.get('g:' + b, 'json'); if (!G) return json({ ok: false, err: 'groupe introuvable' }, 404);
    if (c === 'join') {
      if (limited(req, 'join', 10)) return json({ ok: false, err: 'trop de demandes' }, 429);
      if (!G.m.includes(body.uid)) { if (G.m.length >= 50) return json({ ok: false, err: 'groupe complet (50)' }, 400); G.m.push(body.uid); await env.DB.put('g:' + b, JSON.stringify(G)); }
      u.g = [...new Set([...(u.g || []), b])].slice(-10); await env.DB.put('u:' + body.uid, JSON.stringify(u)); return json({ ok: true, n: G.n });
    }
    if (!G.m.includes(body.uid)) return json({ ok: false, err: 'vous ne faites pas partie de ce groupe' }, 403);
    if (c === 'leave') {
      G.m = G.m.filter(x => x !== body.uid); G.m.length ? await env.DB.put('g:' + b, JSON.stringify(G)) : await env.DB.delete('g:' + b);
      u.g = (u.g || []).filter(x => x !== b); await env.DB.put('u:' + body.uid, JSON.stringify(u)); return json({ ok: true });
    }
    if (c === 'view') {
      const rows = (await Promise.all(G.m.map(async id => { const x = await env.DB.get('u:' + id, 'json'); return x && pubRow(x, id, body.uid); }))).filter(Boolean);
      return json({ ok: true, n: G.n, code: b, owner: G.o === body.uid, rows });
    }
  }
  // ----- classement général (calculé toutes les 15 min) -----
  if (a === 'top') return json((await env.DB.get('top', 'json')) || { t: 0, week: [], xp: [] });
  // ----- mode coach -----
  if (a === 'coach') {
    const uid = body.uid || req.headers.get('X-Uid'), key = body.key || req.headers.get('X-Key'), u = await auth(env, uid, key);
    if (!u) return json({ ok: false, err: 'profil inconnu : enregistrez d’abord un pseudo' }, 403);
    if (!b && req.method === 'POST') { // créer un espace coach
      if (limited(req, 'coachc', 3)) return json({ ok: false, err: 'trop de demandes' }, 429);
      let id; do { id = rcode(8); } while (await env.DB.get('cs:' + id));
      await env.DB.put('cs:' + id, JSON.stringify({ o: uid, n: PSEUDO(body.name) || u.p, m: [], t: Date.now() })); return json({ ok: true, id });
    }
    if (!CID.test(b || '')) return json({ ok: false, err: 'code coach invalide' }, 400);
    const C = await env.DB.get('cs:' + b, 'json'); if (!C) return json({ ok: false, err: 'espace coach introuvable' }, 404);
    const owner = C.o === uid, member = C.m.includes(uid), d = req.headers.get('X-Member') || body.member;
    if (c === 'join') { if (!member) { if (C.m.length >= 200) return json({ ok: false, err: 'espace complet' }, 400); C.m.push(uid); await env.DB.put('cs:' + b, JSON.stringify(C)); } return json({ ok: true, n: C.n }); }
    if (c === 'leave') {
      const who = owner && d ? d : uid; if (!owner && who !== uid) return json({ ok: false }, 403);
      C.m = C.m.filter(x => x !== who); await env.DB.put('cs:' + b, JSON.stringify(C)); await env.DB.delete(`cd:${b}:${who}`); await env.DB.delete(`cm:${b}:${who}`); return json({ ok: true });
    }
    if (c === 'list' && owner) { const L = await Promise.all(C.m.map(async id => { const r = await env.DB.getWithMetadata(`cd:${b}:${id}`, 'stream'); if (r.value) r.value.cancel && r.value.cancel(); const m = await env.DB.getWithMetadata(`cm:${b}:${id}`, 'stream'); if (m.value) m.value.cancel && m.value.cancel(); return { id, t: (r.metadata || {}).t || 0, mt: (m.metadata || {}).t || 0, mr: (m.metadata || {}).r || 0 }; })); return json({ ok: true, n: C.n, list: L }); }
    // données du client (chiffrées) : le client écrit les siennes, le coach les lit
    if (c === 'data') {
      const who = owner ? d : uid; if (!owner && !member) return json({ ok: false, err: 'non membre' }, 403); if (!UID.test(who || '')) return json({ ok: false }, 400);
      if (req.method === 'PUT' && who === uid) { const buf = await req.arrayBuffer(); if (buf.byteLength > 512 * 1024 || buf.byteLength < 29) return json({ ok: false, err: 'taille invalide' }, 413); await env.DB.put(`cd:${b}:${uid}`, buf, { metadata: { t: Date.now() } }); return json({ ok: true }); }
      if (req.method === 'GET') { const r = await env.DB.getWithMetadata(`cd:${b}:${who}`, 'arrayBuffer'); return r.value ? new Response(r.value, { headers: { ...CORS, ...SEC, 'Content-Type': 'application/octet-stream', 'X-Stamp': String((r.metadata || {}).t || 0) } }) : json({ ok: false }, 404); }
    }
    // message / programme du coach (chiffré) : le coach écrit, le client lit puis confirme la lecture
    if (c === 'msg') {
      const who = owner ? d : uid; if (!owner && !member) return json({ ok: false }, 403); if (!UID.test(who || '')) return json({ ok: false }, 400);
      if (req.method === 'PUT' && owner) { const buf = await req.arrayBuffer(); if (buf.byteLength > 256 * 1024 || buf.byteLength < 29) return json({ ok: false, err: 'taille invalide' }, 413); await env.DB.put(`cm:${b}:${who}`, buf, { metadata: { t: Date.now(), r: 0 } }); return json({ ok: true }); }
      if (req.method === 'GET') { const r = await env.DB.getWithMetadata(`cm:${b}:${who}`, 'arrayBuffer'); return r.value ? new Response(r.value, { headers: { ...CORS, ...SEC, 'Content-Type': 'application/octet-stream', 'X-Stamp': String((r.metadata || {}).t || 0), 'X-Read': String((r.metadata || {}).r || 0) } }) : json({ ok: false }, 404); }
      if (req.method === 'POST' && !owner) { const r = await env.DB.getWithMetadata(`cm:${b}:${uid}`, 'arrayBuffer'); if (r.value) await env.DB.put(`cm:${b}:${uid}`, r.value, { metadata: { t: r.metadata.t, r: Date.now() } }); return json({ ok: true }); }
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
  await env.DB.put('top', JSON.stringify({ t: Date.now(), wk, n: cur.length, week, xp }));
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (!env.DB) return json({ ok: false, err: 'Liaison KV « DB » manquante (voir LISEZMOI)' }, 500);
    const u0 = new URL(req.url);
    // appli hébergée sur le même projet : une adresse inconnue (ex. /sport-suivi-/, ancien lien) renvoie vers l’appli au lieu d’une page 404
    if (env.ASSETS && !/^\/(api|vapid|sub|test|msg|sync|me|grp|top|coach)(\/|$)/.test(u0.pathname) && req.method === 'GET') return Response.redirect(u0.origin + '/' + u0.search, 302);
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
      if (['me', 'grp', 'top', 'coach'].includes(a)) { const r = await social(req, env, a, b, u.pathname.replace(/^\/api/, '').split('/')[3]); if (r) return r; }
      return json({ ok: false, err: 'inconnu' }, 404);
    } catch (e) { console.error(e); return json({ ok: false, err: 'erreur du serveur' }, 500); }
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(Promise.all([tick(env), topTick(env).catch(() => {})])); },
};
