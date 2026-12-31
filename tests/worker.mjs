// Tests du serveur (Cloudflare Worker) avec une base KV simulée en mémoire.
import assert from 'node:assert/strict';
const W = (await import(new URL('../serveur/worker.js', import.meta.url))).default;
function KV() {
  const m = new Map();
  return { m,
    async get(k, type) { const x = m.get(k); if (!x) return null; return type === 'json' ? JSON.parse(x.v) : type === 'arrayBuffer' ? x.v : x.v; },
    async getWithMetadata(k, type) { const x = m.get(k); return x ? { value: type === 'stream' ? null : x.v, metadata: x.md || null } : { value: null, metadata: null }; },
    async put(k, v, o = {}) { if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) v = v instanceof ArrayBuffer ? v : v.buffer; m.set(k, { v, md: o.metadata, ttl: o.expirationTtl }); },
    async delete(k) { m.delete(k); },
    async list({ prefix = '' } = {}) { return { keys: [...m.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name, metadata: m.get(name).md })), list_complete: true }; } };
}
const env = { DB: KV() };
let ip = 0; const call = (path, o = {}) => W.fetch(new Request('https://x.workers.dev/api' + path, { method: o.m || (o.b ? 'POST' : 'GET'), headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.' + (++ip % 250), ...(o.h || {}) }, body: o.raw || (o.b ? JSON.stringify(o.b) : undefined) }), env);
let ok = 0; const t = async (n, f) => { try { await f(); ok++; console.log('✓', n); } catch (e) { console.log('✗', n, '\n ', e.message); process.exitCode = 1; } };

await t('accueil et santé du serveur', async () => {
  assert.equal((await (await call('/')).json()).ok, true);
  const h = await (await call('/health')).json(); assert.equal(h.ok, true); assert.equal(h.kv, true);
});
await t('sauvegarde chiffrée : dépôt, lecture, effacement, conservation 13 mois', async () => {
  const id = 'a'.repeat(40), body = new Uint8Array(64).fill(7);
  const r = await call('/sync/' + id, { m: 'PUT', raw: body, h: { 'Content-Type': 'application/octet-stream', 'X-Stamp': '123' } }); assert.equal(r.status, 200, await r.text());
  assert.equal(env.DB.m.get('sync:' + id).ttl, 400 * 86400);
  const g = await call('/sync/' + id); assert.equal(g.status, 200); assert.equal((await g.arrayBuffer()).byteLength, 64);
  assert.equal((await call('/sync/' + id, { m: 'DELETE' })).status, 200); assert.ok(!env.DB.m.has('sync:' + id));
});
const U = (n) => ({ uid: n.padEnd(20, '0'), key: 'k'.repeat(24) + n });
await t('profil classement : pseudo injurieux refusé, pseudo correct accepté avec conservation limitée', async () => {
  for (const p of ['Connard', 'p0rn', 'Fils de PD', 'Hitl3r', 'gros con']) { const r = await call('/me', { b: { ...U('bad'), pseudo: p, pub: true } }); assert.equal(r.status, 400, p); }
  for (const p of ['Constance', 'Conrad', 'Bassem', 'Léa_cycliste']) { const r = await call('/me', { b: { ...U('ok' + p.length), pseudo: p, pub: true } }); assert.equal(r.status, 200, p); }
  assert.equal(env.DB.m.get('u:' + U('ok9').uid).ttl, 400 * 86400);
});
await t('signalement : 3 personnes différentes → pseudo remplacé ; on ne peut pas se signaler soi-même', async () => {
  const tg = U('cible'); await call('/me', { b: { ...tg, pseudo: 'Bizarre', pub: true } });
  assert.equal((await call('/report', { b: { ...tg, t: tg.uid } })).status, 400);
  const age = n => { const k = 'u:' + U(n).uid, o = JSON.parse(env.DB.m.get(k).v); o.c0 = Date.now() - 10 * 864e5; env.DB.m.get(k).v = JSON.stringify(o); }; // profils de plus de 7 jours
  await call('/me', { b: { ...U('r0'), pseudo: 'Rep neuf' } }); await call('/report', { b: { ...U('r0'), t: tg.uid } }); // profil neuf : non compté
  for (const n of ['r1', 'r2']) { await call('/me', { b: { ...U(n), pseudo: 'Rep ' + n } }); age(n); await call('/report', { b: { ...U(n), t: tg.uid } }); }
  assert.equal(JSON.parse(env.DB.m.get('u:' + tg.uid).v).p, 'Bizarre');
  await call('/me', { b: { ...U('r3'), pseudo: 'Rep r3' } }); age('r3'); await call('/report', { b: { ...U('r3'), t: tg.uid } });
  const u = JSON.parse(env.DB.m.get('u:' + tg.uid).v); assert.ok(/^Sportif /.test(u.p) && u.mod); assert.ok(/^Sportif /.test(env.DB.m.get('pub:' + tg.uid).md.p));
  assert.equal((await call('/report', { b: { uid: 'x'.repeat(20), key: 'y'.repeat(24), t: tg.uid } })).status, 403);
  await call('/me', { b: { ...tg, pseudo: 'Bizarre', pub: true } }); assert.ok(/^Sportif /.test(JSON.parse(env.DB.m.get('u:' + tg.uid).v).p), 'pseudo modéré verrouillé 30 jours');
});
await t('v3.5 sécurité : Strava lié à l’appareil, pseudo prénom accepté, fil coupé, filtre', async () => {
  for (const p of ['Dominique', 'Violette', 'Nazim']) assert.equal((await call('/me', { b: { ...U('pp' + p.toLowerCase()), pseudo: p } })).status, 200, p);
  assert.equal((await call('/me', { b: { ...U('ppbad'), pseudo: 'nique ta' } })).status, 400);
});
await t('droit à l’effacement du profil', async () => {
  const me = U('efface'); await call('/me', { b: { ...me, pseudo: 'Temp', pub: true } });
  assert.equal((await call('/me', { m: 'DELETE', b: me })).status, 200); assert.ok(!env.DB.m.has('u:' + me.uid) && !env.DB.m.has('pub:' + me.uid));
});
await t('amis : recherche volontaire, demande, acceptation, fil réservé aux amis, réactions, blocage, effacement', async () => {
  const A = U('ami1'), B = U('ami2'), C = U('ami3'), j = async (p, b, m) => { const r = await call(p, { b, m }); return { s: r.status, o: await r.json() }; };
  assert.equal((await j('/me', { ...A, pseudo: 'Léa Runner', find: true })).s, 200);
  assert.equal((await j('/me', { ...B, pseudo: 'Max', find: false })).s, 200);
  assert.equal((await j('/me', { ...C, pseudo: 'Leana', find: true })).s, 200);
  assert.equal((await j('/fr/find', { ...B, q: 'le' })).s, 400, '3 caractères minimum');
  let f = await j('/fr/find', { ...B, q: 'lea' }); assert.deepEqual(f.o.rows.map(r => r.p).sort(), ['Leana', 'Léa Runner'], 'accents ignorés, seulement les trouvables');
  assert.equal((await j('/fr/find', { ...A, q: 'max' })).o.rows.length, 0, 'Max n’a pas choisi d’être trouvable');
  assert.equal((await j('/fr/req', { ...B, t: A.uid })).o.st, 'envoyee');
  assert.equal((await j('/act', { ...A, sid: 's1', ts: Date.now(), act: { d: '2026-12-17', sp: 'muscu', n: 'Jambes <b>', dur: 45, ex: [{ n: 'Squat', s: 4, r: 40, kg: 80 }], pr: ['Squat 80 kg'] } })).s, 200);
  let fd = await j('/feed', B); assert.equal(fd.o.rows.length, 0, 'pas encore ami : rien de visible');
  assert.equal((await j('/react', { ...B, t: A.uid, k: '0', e: '🔥' })).s, 400);
  assert.equal((await j('/fr/ok', { ...A, t: B.uid })).o.st, 'ami');
  fd = await j('/feed', B); assert.equal(fd.o.rows.length, 1); const a0 = fd.o.rows[0]; assert.equal(a0.n, 'Jambes b', 'texte nettoyé'); assert.equal(a0.ex[0].kg, 80); assert.equal(a0.who.p, 'Léa Runner');
  assert.ok(!('pain' in a0) && !('gps' in a0), 'aucune donnée de santé ni GPS');
  assert.equal((await j('/react', { ...B, t: A.uid, k: a0.k, e: '🔥' })).s, 200); fd = await j('/feed', A); assert.equal(fd.o.rows[0].r['🔥'], 1);
  assert.equal((await j('/react', { ...C, t: A.uid, k: a0.k, e: '🔥' })).s, 403, 'réactions réservées aux amis');
  const ttl = [...env.DB.m.entries()].find(([k]) => k.startsWith('a:' + A.uid)); assert.ok(ttl[1].ttl <= 30 * 86400, 'activité effacée après 30 jours');
  assert.equal((await j('/fr/block', { ...A, t: C.uid })).s, 200); assert.equal((await j('/fr/req', { ...C, t: A.uid })).o.st, 'envoyee', 'blocage silencieux');
  assert.equal((await j('/fr/list', A)).o.rq.length, 0, 'demande d’une personne bloquée ignorée');
  assert.equal((await j('/me', { ...A }, 'DELETE')).s, 200); assert.ok(![...env.DB.m.keys()].some(k => k.startsWith('a:' + A.uid) || k.includes(':' + A.uid) && k.startsWith('fd:')), 'effacement complet');
  assert.equal((await j('/fr/list', B)).o.fr.length, 0, 'l’ami supprimé disparaît de la liste');
});
await t('rappels intelligents : seulement des dates, données invalides ignorées', async () => {
  const id = 'r'.repeat(32), r = await call('/sub', { b: { id, sub: { endpoint: 'https://web.push.apple.com/abc' }, plan: { tz: 'Europe/Paris', sd: [0, 2], st: '18:00', ls: '2026-12-10', td: '2027-03-01', wb: true, ni: true, nom: 'Dupont', prog: 'secret' } } });
  assert.equal(r.status, 200, await r.clone().text()); const md = env.DB.m.get('sub:' + id).md;
  assert.equal(md.ls, '2026-12-10'); assert.equal(md.td, '2027-03-01'); assert.equal(md.wb, true); assert.equal(md.ni, true); assert.ok(!('nom' in md) && !('prog' in md), 'rien d’autre que des dates et des réglages');
  await call('/sub', { b: { id, sub: { endpoint: 'https://web.push.apple.com/abc' }, plan: { ls: '<script>', td: 'demain', ni: 0 } } }); const m2 = env.DB.m.get('sub:' + id).md;
  assert.equal(m2.ls, null); assert.equal(m2.td, null); assert.equal(m2.ni, false);
});
await t('défis : officiels du mois, défi entre amis sur invitation, plafond par jour, classement', async () => {
  const A = U('cha'), B = U('chb'), C = U('chc'), j = async (p, b, m) => { const r = await call(p, { b, m }); return { s: r.status, o: await r.json() }; };
  for (const [X, p] of [[A, 'Alpha'], [B, 'Bravo'], [C, 'Charlie']]) assert.equal((await j('/me', { ...X, pseudo: p })).s, 200);
  assert.equal((await j('/ch/list', U('chz'))).s, 403, 'profil obligatoire');
  await j('/fr/req', { ...A, t: B.uid }); let l = await j('/ch/list', A); assert.equal(l.o.rows.filter(c => c.off).length, 2, '2 défis officiels');
  const mo = new Date().toISOString().slice(0, 7), off = l.o.rows.find(c => c.off), d0 = new Date().toISOString().slice(0, 10);
  assert.equal((await j('/ch/score', { ...A, c: off.id, days: { [d0]: 10 } })).s, 400, 'rejoindre d’abord');
  assert.equal((await j('/ch/join', { ...A, c: off.id })).s, 200);
  const sc = await j('/ch/score', { ...A, c: off.id, days: { [d0]: 99999, [mo + '-01']: 5, '1999-01-01': 50, bad: 3 } }); const cap = { pompes: 500, tractions: 150, squats: 600, dips: 300 }[off.k] ?? { gainage: 3600, dplus: 3000, jours: 1, km: 200 }[off.k];
  assert.ok(sc.o.t <= cap + 5 && sc.o.t > 0, 'plafond par jour et dates hors défi ignorées');
  let n = await j('/ch/new', { ...A, k: 'pompes', days: 7, goal: 1000, n: 'Pompes <b>potes', all: true }); assert.equal(n.s, 200, 'B pas encore ami : rien à inviter, mais on peut créer'); const c1 = n.o.c.id;
  assert.equal((await j('/ch/join', { ...C, c: c1 })).s, 403, 'non invité');
  assert.equal((await j('/ch/join', { ...B, c: c1 })).s, 403, 'demande d’ami pas encore acceptée');
  await j('/fr/ok', { ...B, t: A.uid }); n = await j('/ch/new', { ...A, k: 'tractions', days: 14, all: true }); const c2 = n.o.c.id;
  l = await j('/ch/list', B); const inv = l.o.rows.find(c => c.id === c2); assert.ok(inv && inv.inv && !inv.joined, 'invitation, pas d’inscription automatique');
  assert.equal((await j('/ch/join', { ...B, c: c2 })).s, 200); await j('/ch/score', { ...B, c: c2, days: { [d0]: 40 } }); await j('/ch/score', { ...A, c: c2, days: { [d0]: 25 } });
  const bd = await j('/ch/board', { ...A, c: c2 }); assert.deepEqual(bd.o.rows.map(r => [r.p, r.t]), [['Bravo', 40], ['Alpha', 25]]); assert.ok(!('id' in bd.o.rows[0]), 'aucun identifiant exposé');
  assert.equal((await j('/ch/board', { ...C, c: c2 })).s, 403);
  assert.equal((await j('/ch/leave', { ...B, c: c2 })).s, 200); assert.equal((await j('/ch/board', { ...A, c: c2 })).o.rows.length, 1);
  assert.equal((await j('/me', { ...A }, 'DELETE')).s, 200); assert.ok(![...env.DB.m.keys()].some(k => k.startsWith('cs:') && k.endsWith(A.uid)), 'scores effacés avec le profil');
});
await t('v3.6 statistiques anonymes : dépôt nettoyé, tableau admin protégé, effacement', async () => {
  const mo = new Date().toISOString().slice(0, 7), id = 'a1b2c3d4e5f60718';
  const r = await call('/stats', { b: { id, m: mo, d: { v: '18.9', os: 'ios', n: 6, sp: { course: 2, muscu: 4 }, failPct: 10, feel: { f: 3, j: 5, d: 2 }, nom: 'Ryan', err: [{ m: '<b>Boom</b> @ x.js:1', c: 2 }] } } });
  assert.equal(r.status, 200); const v = JSON.parse(env.DB.m.get(`sx:${mo}:${id}`).v); assert.ok(!('nom' in v), 'champ inconnu ignoré'); assert.ok(!v.err[0].m.includes('<'));
  assert.equal((await call('/stats', { b: { id: 'pas-hex', m: mo, d: {} } })).status, 400);
  assert.equal((await call('/stats/admin', { m: 'GET' })).status, 403, 'sans clé admin');
  env.ADMIN_KEY = 'cle-test'; const A = await W.fetch(new Request('https://x.workers.dev/api/stats/admin', { headers: { 'X-Admin': 'cle-test' } }), env, { waitUntil() {} }).then(x => x.json());
  const H = k => W.fetch(new Request('https://x.workers.dev/api/stats/admin', { headers: { 'X-Admin': k } }), env, { waitUntil() {} }).then(x => x.status);
  assert.equal(await H(' Cle-Test '), 200, 'majuscule iPhone et espaces tolérés'); assert.equal(await H(encodeURIComponent('cle\u2014test')), 200, 'tiret long du clavier'); assert.equal(await H('autre'), 403, 'mauvaise clé refusée');
  const D = await W.fetch(new Request('https://x.workers.dev/api/stats/admin', { headers: { 'X-Admin': 'autre' } }), env, { waitUntil() {} }).then(x => x.json()); assert.equal(D.code, 'bad'); assert.ok(!('len' in D) && !('fp' in D), 'ni longueur ni empreinte'); assert.ok(!JSON.stringify(D).includes('cle-test'), 'la clé ne fuit pas');
  assert.equal(A.cur.users, 1); assert.equal(A.cur.sp.muscu, 4); assert.equal(A.err[0].c, 2); delete env.ADMIN_KEY;
  await call('/stats', { b: { ids: [{ m: mo, id }] }, m: 'DELETE' }); assert.ok(!env.DB.m.has(`sx:${mo}:${id}`), 'effacé au retrait de l’accord');
});
await t('v3.9 signalements : envoi sans compte, nettoyé, lu et classé seulement avec la clé admin, effacement', async () => {
  const r = await call('/bug', { b: { t: 'Le chrono <b>reste</b> bloqué', v: '19.8', os: 'iPhone', scr: 'séance', err: ['Boom x.js:1'], shot: 'data:image/jpeg;base64,AAAA', pirate: 1 } }); assert.equal(r.status, 200);
  const id = (await r.json()).id, rec = JSON.parse(env.DB.m.get('bg:' + id).v); assert.ok(!rec.t.includes('<') && rec.shot && !('pirate' in rec)); assert.ok(env.DB.m.get('bg:' + id).ttl <= 180 * 86400);
  assert.equal((await call('/bug', { b: { t: 'x' } })).status, 400, 'texte trop court');
  assert.equal((await call('/bug', { b: { t: 'Image piégée', shot: 'javascript:alert(1)' } })).status, 200); assert.ok(![...env.DB.m.keys()].some(k => k.startsWith('bs:') && env.DB.m.get(k).v.startsWith('javascript')));
  assert.equal((await call('/bug/admin')).status, 403, 'liste protégée');
  env.ADMIN_KEY = 'cle-test'; const A = { 'X-Admin': 'cle-test' };
  const L = await (await call('/bug/admin', { h: A })).json(); assert.equal(L.list.length, 2); assert.equal(L.open, 2);
  assert.ok((await (await call('/bug/shot?id=' + id, { h: A })).json()).shot.startsWith('data:image/jpeg'));
  assert.equal((await (await call('/bug/done?id=' + id, { h: A, m: 'POST', b: {} })).json()).done, true);
  await call('/bug/del?id=' + id, { h: A, m: 'POST', b: {} }); assert.ok(!env.DB.m.has('bg:' + id) && !env.DB.m.has('bs:' + id)); delete env.ADMIN_KEY;
});
await t('v5.1 analyse d’assiette retirée : plus de route', async () => { assert.equal((await call('/plate', { b: { img: 'x' } })).status, 404); });
await t('v4.2 coach : envoi, reçu, lu, appliqué, historique, retrait, nouvel envoi = ancien « remplacé »', async () => {
  const co = U('coacha'), cl = U('clienta'); await call('/me', { b: { ...co, pseudo: 'Marcus' } }); await call('/me', { b: { ...cl, pseudo: 'Juliette' } });
  const cr = await (await call('/coach', { b: { ...co, name: 'Coach A' } })).json(), id = cr.id; assert.ok(id, JSON.stringify(cr));
  assert.equal((await call(`/coach/${id}/join`, { b: cl })).status, 200);
  const H = (o, x = {}) => ({ 'X-Uid': o.uid, 'X-Key': o.key, ...x }), blob = new Uint8Array(64).fill(3);
  const put = await (await call(`/coach/${id}/msg`, { m: 'PUT', raw: blob, h: H(co, { 'X-Member': cl.uid, 'Content-Type': 'application/octet-stream' }) })).json(); assert.ok(put.t);
  let g = await call(`/coach/${id}/msg`, { h: H(cl) }); assert.equal(g.status, 200); assert.equal(+g.headers.get('X-Stamp'), put.t); assert.equal(g.headers.get('X-Recv'), '0');
  assert.equal((await call(`/coach/${id}/msg`, { b: { ...cl, s: 'recu', t: put.t } })).status, 200);
  assert.equal((await call(`/coach/${id}/msg`, { b: { ...cl, s: 'applique', t: 1 } })).status, 409);
  const ap = await (await call(`/coach/${id}/msg`, { b: { ...cl, s: 'applique', t: put.t } })).json(); assert.equal(ap.st, 'applique'); assert.ok(ap.r && ap.rc && ap.sa);
  const L = (await (await call(`/coach/${id}/list`, { b: co })).json()).list[0]; assert.equal(L.mst, 'applique'); assert.ok(L.mrc);
  assert.equal((await call(`/coach/${id}/msg/hist`, { h: H(cl) })).status, 403, 'le client ne lit pas l’historique du coach');
  const put2 = await (await call(`/coach/${id}/msg`, { m: 'PUT', raw: blob, h: H(co, { 'X-Member': cl.uid, 'Content-Type': 'application/octet-stream' }) })).json();
  assert.equal((await call(`/coach/${id}/msg`, { m: 'DELETE', h: H(co, { 'X-Member': cl.uid }) })).status, 200);
  assert.equal((await call(`/coach/${id}/msg`, { h: H(cl) })).status, 404);
  const hist = (await (await call(`/coach/${id}/msg/hist`, { h: H(co, { 'X-Member': cl.uid }) })).json()).hist;
  assert.deepEqual(hist.map(h => h.st), ['applique', 'retire']); assert.equal(hist[1].t, put2.t); assert.ok(!JSON.stringify(hist).includes('note'));
  assert.equal((await call(`/coach/${id}/leave`, { b: cl })).status, 200); assert.ok(![...env.DB.m.keys()].some(k => k.startsWith(`cmh:${id}:`)));
});
await t('v4.3 coach : nom visible avant l’accord, code inconnu → 404', async () => {
  const co = U('coachb'); await call('/me', { b: { ...co, pseudo: 'Martine' } }); const { id } = await (await call('/coach', { b: { ...co, name: 'Coach Martine' } })).json();
  const r = await (await call(`/coach/${id}/info`)).json(); assert.equal(r.n, 'Coach Martine'); assert.equal(Object.keys(r).sort().join(), 'n,ok');
  assert.equal((await call('/coach/ZZZZZZZZ/info')).status, 404); assert.equal((await call(`/coach/${id}/del`, { b: co })).status, 200); assert.equal((await call(`/coach/${id}/info`)).status, 404);
});
await t('v5.0 clé admin : bloquée après 5 essais ratés, même avec la bonne clé ensuite', async () => {
  env.ADMIN_KEY = 'cle-test'; const go = k => W.fetch(new Request('https://x.workers.dev/api/stats/admin', { headers: { 'X-Admin': k, 'CF-Connecting-IP': '7.7.7.7' } }), env, { waitUntil() {} });
  for (let i = 0; i < 5; i++) assert.equal((await go('faux' + i)).status, 403); assert.equal((await go('faux')).status, 429); assert.equal((await go('cle-test')).status, 429); delete env.ADMIN_KEY;
});
await t('v5.0 signalements : 60 par jour et 20 captures au plus', async () => {
  let ok = 0, last; for (let i = 0; i < 70; i++) { last = await W.fetch(new Request('https://x.workers.dev/api/bug', { method: 'POST', headers: { 'CF-Connecting-IP': '8.8.1.' + i }, body: JSON.stringify({ t: 'essai de plafond', shot: 'data:image/png;base64,AAAA' }) }), env, { waitUntil() {} }); if (last.status === 200) ok++; }
  assert.ok(ok <= 60 && last.status === 429); assert.ok([...env.DB.m.keys()].filter(k => k.startsWith('bs:')).length <= 20);
});
await t('v5.0 coach : une réponse sur un envoi lu en retard n’écrase jamais le nouvel envoi', async () => {
  // deux régions Cloudflare : la seconde garde ses lectures 60 s en mémoire
  const m = env.DB.m, seen = new Map(), late = { ...env, DB: { ...env.DB, async get(k, ty) { if (!seen.has(k)) seen.set(k, m.get(k)); const x = seen.get(k); return !x ? null : ty === 'json' ? JSON.parse(x.v) : x.v; }, async getWithMetadata(k) { if (!seen.has(k)) seen.set(k, m.get(k)); const x = seen.get(k); return x ? { value: x.v, metadata: x.md || x.metadata || null } : { value: null, metadata: null }; }, async put(k, v, o) { await env.DB.put(k, v, o); seen.set(k, m.get(k)); }, async delete(k) { await env.DB.delete(k); seen.delete(k); }, list: a => env.DB.list(a) } };
  const co = U('coachz'), cl = U('clientz'), H = (o, x = {}) => ({ 'X-Uid': o.uid, 'X-Key': o.key, ...x }); await call('/me', { b: { ...co, pseudo: 'Armand' } }); await call('/me', { b: { ...cl, pseudo: 'Louise' } });
  const { id } = await (await call('/coach', { b: { ...co, name: 'Armand' } })).json(); await call(`/coach/${id}/join`, { b: cl });
  const send = n => call(`/coach/${id}/msg`, { m: 'PUT', raw: new Uint8Array(64).fill(n), h: H(co, { 'X-Member': cl.uid, 'Content-Type': 'application/octet-stream' }) }).then(r => r.json());
  const loin = (p, o) => W.fetch(new Request('https://x.workers.dev/api' + p, o), late, { waitUntil() {} });
  const p1 = await send(1); await loin(`/coach/${id}/msg`, { headers: H(cl) }); const p2 = await send(2); assert.ok(p2.t > p1.t);
  await loin(`/coach/${id}/msg`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...cl, s: 'applique', t: p1.t }) });
  const g = await call(`/coach/${id}/msg`, { h: H(cl) }); assert.equal(+g.headers.get('X-Stamp'), p2.t, 'le nouvel envoi est toujours là'); assert.equal(new Uint8Array(await g.arrayBuffer())[0], 2);
  const hist = (await (await call(`/coach/${id}/msg/hist`, { h: H(co, { 'X-Member': cl.uid }) })).json()).hist; assert.equal(hist[0].st, 'applique', 'la réponse à l’envoi 1 est gardée dans l’historique');
  // effacer le profil du client efface aussi ce qu'il partageait
  await call(`/coach/${id}/data`, { m: 'PUT', raw: new Uint8Array(64).fill(9), h: H(cl, { 'Content-Type': 'application/octet-stream' }) }); await call('/me', { m: 'DELETE', b: cl });
  assert.deepEqual([...m.keys()].filter(k => k.includes(cl.uid)), [], 'plus aucune trace du client'); assert.ok(!JSON.parse(m.get('cs:' + id).v).m.includes(cl.uid));
  await call('/me', { m: 'DELETE', b: co }); assert.deepEqual([...m.keys()].filter(k => k.includes(id)), [], 'plus aucune trace de l’espace coach');
});
await t('v5.2 coach : inscriptions rapprochées, personne n’est perdu ; anciens clients gardés ; retrait et suppression sans trace', async () => {
  // une seule région, mais chaque lecture reste 60 s en mémoire, y compris « clé absente » (pire cas de Cloudflare KV)
  const m = env.DB.m, seen = new Map(); let now = 0; const G = k => { const x = seen.get(k); if (x && now - x.at < 60) return x.v; const v = m.get(k); seen.set(k, { at: now, v }); return v; };
  const late = { ...env, DB: { ...env.DB, async get(k, ty) { const x = G(k); return !x ? null : ty === 'json' ? JSON.parse(x.v) : x.v; }, async getWithMetadata(k) { const x = G(k); return x ? { value: x.v, metadata: x.md || null } : { value: null, metadata: null }; } } };
  let ip2 = 0; const slow = (p, b, o = {}) => W.fetch(new Request('https://x.workers.dev/api' + p, { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '9.9.9.' + (++ip2) }, body: JSON.stringify(b), ...o }), late, { waitUntil() {} });
  const co = U('coachq'), E = ['elq', 'emq', 'enq', 'eoq'].map(U), H = (o, x = {}) => ({ 'X-Uid': o.uid, 'X-Key': o.key, ...x });
  for (const [i, x] of [co, ...E].entries()) assert.equal((await call('/me', { b: { ...x, pseudo: 'Sportif' + 'abcde'[i] } })).status, 200);
  const { id } = await (await call('/coach', { b: { ...co, name: 'Coach Q' } })).json();
  const C = JSON.parse(m.get('cs:' + id).v); C.m = [E[3].uid]; m.get('cs:' + id).v = JSON.stringify(C); // client inscrit avant la v5.2
  for (const x of E.slice(0, 3)) { assert.equal((await slow(`/coach/${id}/join`, x)).status, 200); now += 5; } now += 90;
  for (const x of E) assert.equal((await slow(`/coach/${id}/data`, null, { method: 'PUT', headers: H(x, { 'CF-Connecting-IP': '9.9.8.1' }), body: new Uint8Array(64).fill(5) })).status, 200, 'partage accepté');
  const L = async () => (await (await call(`/coach/${id}/list`, { b: co })).json()).list.map(x => x.id).sort(); assert.deepEqual(await L(), E.map(x => x.uid).sort());
  assert.equal((await call(`/coach/${id}/join`, { b: co })).status, 400, 'le coach ne se suit pas lui-même');
  const msg = w => call(`/coach/${id}/msg`, { m: 'PUT', raw: new Uint8Array(64).fill(1), h: H(co, { 'X-Member': w.uid }) }); assert.equal((await msg(E[0])).status, 200); assert.equal((await msg(U('inconnu'))).status, 403);
  assert.equal((await call(`/coach/${id}/leave`, { b: { ...co, member: E[0].uid } })).status, 200); assert.equal((await call(`/coach/${id}/leave`, { b: E[3] })).status, 200); assert.deepEqual(await L(), [E[1].uid, E[2].uid].sort());
  assert.equal((await call(`/coach/${id}/data`, { m: 'PUT', raw: new Uint8Array(64), h: H(E[0]) })).status, 403, 'client retiré : partage refusé');
  await call('/me', { m: 'DELETE', b: E[1] }); assert.deepEqual([...m.keys()].filter(k => k.includes(E[1].uid)), []);
  assert.equal((await call(`/coach/${id}/del`, { b: co })).status, 200); assert.deepEqual([...m.keys()].filter(k => k.includes(id) && !k.startsWith('u:')), []);
});
await t('v24.1 coach : nom changé par le coach seul ; profil d’amis supprimé sans détacher les clients', async () => {
  const m = env.DB.m, co = U('coachr'), a = U('elr'), H = o => ({ 'X-Uid': o.uid, 'X-Key': o.key });
  for (const [x, p] of [[co, 'Vrai pseudo'], [a, 'Sportif']]) assert.equal((await call('/me', { b: { ...x, pseudo: p, pub: true, st: { xp: 500 } } })).status, 200);
  const { id } = await (await call('/coach', { b: { ...co, name: 'Coach R' } })).json(); assert.equal(JSON.parse(m.get('u:' + co.uid).v).p, 'Vrai pseudo', 'le nom de coach ne touche pas le pseudo');
  await call(`/coach/${id}/join`, { b: a }); const put = async () => (await (await call(`/coach/${id}/data`, { m: 'PUT', raw: new Uint8Array(64).fill(5), h: H(a) })).json()).n;
  assert.equal(await put(), 'Coach R'); assert.equal((await call(`/coach/${id}/name`, { b: { ...a, name: 'Pirate' } })).status, 403); assert.equal((await call(`/coach/${id}/name`, { b: { ...co, name: 'x' } })).status, 400);
  assert.equal((await call(`/coach/${id}/name`, { b: { ...co, name: 'Coach Rémi' } })).status, 200); assert.equal(await put(), 'Coach Rémi');
  assert.equal((await (await call('/me', { m: 'DELETE', b: { ...co, keep: 1 } })).json()).kept, 1); const u = JSON.parse(m.get('u:' + co.uid).v); assert.deepEqual([u.p, u.pub, u.st.xp, u.own], ['Sportif', false, 0, [id]]); assert.ok(!m.has('pub:' + co.uid));
  assert.equal((await (await call(`/coach/${id}/list`, { b: co })).json()).list.length, 1, 'client gardé'); assert.equal((await call('/me', { m: 'DELETE', b: { ...a, keep: 1 } })).status, 200); assert.equal(await put(), 'Coach Rémi', 'client toujours lié');
  await call('/me', { m: 'DELETE', b: a }); await call('/me', { m: 'DELETE', b: co }); assert.deepEqual([...m.keys()].filter(k => k.includes(id) || k.includes(co.uid) || k.includes(a.uid)), [], 'suppression complète');
});
// ---------- v5.4 : garde du quota du jour ----------
const { Garde } = await import(new URL('../serveur/worker.js', import.meta.url));
function monde(extra = {}) { // serveur neuf avec un vrai objet Garde à part, et un décompte exact de ce que reçoit la base
  const D = KV(), vus = { w: 0, x: 0, l: 0 }, st = new Map(), g = new Garde({ storage: { get: async k => structuredClone(st.get(k)), put: async (k, v) => { st.set(k, structuredClone(v)); }, deleteAll: async () => st.clear() } });
  const DB = { ...D, put: (...a) => { vus.w++; return D.put(...a); }, delete: (...a) => { vus.x++; return D.delete(...a); }, list: (...a) => { vus.l++; return D.list(...a); } };
  const env = { DB, GARDE: { idFromName: n => n, get: () => ({ fetch: (u, o) => g.fetch(new Request(u, o)) }) }, ...extra };
  const go = (path, b, ip, o = {}) => W.fetch(new Request('https://x.workers.dev/api' + path, { method: o.m || (b ? 'POST' : 'GET'), headers: { 'Content-Type': 'application/json', ...(ip ? { 'CF-Connecting-IP': ip } : {}), ...(o.h || {}) }, body: b ? JSON.stringify(b) : undefined }), env);
  return { env, D, vus, st, g, go, etat: () => g.faire({ op: 'etat' }) };
}
const P = (n, x = {}) => ({ uid: ('zz' + n).padEnd(20, 'q'), key: 'k'.repeat(24) + n, pseudo: 'Sportif ' + n, ...x }), sansMinute = async f => { const R = Date.now; let d = new Date(R()).setUTCHours(10, 30, 0, 0) - R(); /* toujours 10 h 30 : sinon le test passait minuit après 23 h et échouait */ Date.now = () => R() + d; try { await f(() => { d += 61000; }); } finally { Date.now = R; } };
await t('v5.4 garde : un robot sur une connexion est arrêté, les inscrits et les autres continuent', async () => {
  const M = monde(); await sansMinute(async minute => {
    assert.equal((await M.go('/me', P('ami'), '9.9.9.9')).status, 200); let bon = 0, last;
    for (let i = 0; i < 900; i++) { if (i % 15 === 0) minute(); last = await M.go('/me', P('bot' + i), '6.6.6.6'); if (last.status === 200) bon++; }
    assert.ok(bon <= 60, 'créations acceptées : ' + bon); const o = await last.json(); assert.ok(o.code === 'quota' && /réessaie/.test(o.err), JSON.stringify(o));
    assert.equal((await M.go('/me', P('ami', { pseudo: 'Toujours là' }), '9.9.9.9')).status, 200); assert.equal((await M.go('/me', P('club'), '7.7.7.7')).status, 200);
    const e = await M.etat(); assert.equal(e.w, M.vus.w, 'compte exact des écritures'); assert.equal(e.nv, bon + 2); assert.ok(e.no >= 800);
  });
});
await t('v5.4 garde : 30 joueurs d’un club sur le même wifi passent, écritures d’une connexion plafonnées, effacer reste possible', async () => {
  const M = monde(); await sansMinute(async minute => {
    for (let i = 0; i < 30; i++) { if (i % 10 === 0) minute(); assert.equal((await M.go('/me', P('j' + i), '5.5.5.5')).status, 200, 'joueur ' + i); }
    let r; for (let i = 0; i < 400; i++) { if (i % 15 === 0) minute(); r = await M.go('/me', P('j1'), '5.5.5.5'); if (r.status !== 200) break; }
    assert.equal(r.status, 503); assert.ok(M.vus.w <= 255, 'écritures ' + M.vus.w); minute();
    assert.equal((await M.go('/me', { uid: P('j2').uid, key: P('j2').key }, '5.5.5.5', { m: 'DELETE' })).status, 200); assert.ok(!M.D.m.has('u:' + P('j2').uid));
  });
});
await t('v5.4 garde : à 80 % du quota, plus de nouveaux ; remise à zéro le lendemain, adresse jamais gardée', async () => {
  const M = monde(); await M.go('/me', P('a'), '1.2.3.4'); await M.g.faire({ op: 'plus', w: 800 });
  assert.equal((await M.go('/me', P('b'), '2.2.2.2')).status, 503); assert.equal((await M.go('/me', P('a'), '1.2.3.4')).status, 200);
  const s0 = JSON.stringify([...M.st]); assert.ok(!s0.includes('1.2.3.4') && [...M.st.keys()].some(k => k.startsWith('c:')));
  const e = await M.g.faire({ op: 'plus', now: Date.now() + 864e5, w: 0 }); assert.ok(e.ok); assert.deepEqual([...M.st.keys()], ['jour']); assert.equal((await M.g.faire({ op: 'etat', now: Date.now() + 864e5 })).w, 0);
  const G2 = monde({ QUOTA_JOUR: '30000' }); await G2.g.faire({ op: 'plus', w: 5000 }); assert.equal((await G2.go('/me', P('c'), '2.2.2.2')).status, 200, 'offre payante : limites plus hautes');
});
await t('v5.4 garde : IPv6 d’une même box regroupées, panne de la garde sans effet pour les gens, quota lu par l’admin', async () => {
  const M = monde({ ADMIN_KEY: 'cle-test-assez-longue' }); await sansMinute(async minute => { let bon = 0; for (let i = 0; i < 90; i++) { if (i % 15 === 0) minute(); if ((await M.go('/me', P('v' + i), `2a01:e0a:12:3400:${(i * 77).toString(16)}::${i.toString(16)}`)).status === 200) bon++; } assert.ok(bon <= 60 && bon >= 40, 'IPv6 ' + bon); });
  const a = await (await M.go('/stats/admin', null, '3.3.3.3', { h: { 'X-Admin': 'cle-test-assez-longue' } })).json(); assert.ok(a.ok && a.quota.max === 1000 && a.quota.w === M.vus.w && a.quota.nv >= 40, JSON.stringify(a.quota));
  const X = monde(); X.env.GARDE = { idFromName: n => n, get: () => ({ fetch: async () => { throw new Error('panne'); } }) }; const ce = console.error; console.error = () => {}; try { assert.equal((await X.go('/me', P('p'), '4.4.4.4')).status, 200); } finally { console.error = ce; }
});
await t('v5.4 limites par minute ajoutées : amis, coach, effacements', async () => {
  const M = monde(); await M.go('/me', P('x'), '8.8.8.1'); await M.go('/me', P('y'), '8.8.8.2'); let n = 0; for (let i = 0; i < 60; i++) if ((await M.go('/fr/unblock', { ...P('x'), t: P('y').uid }, '8.8.8.1')).status === 429) n++; assert.equal(n, 20);
  n = 0; for (let i = 0; i < 12; i++) if ((await M.go('/sync/' + 'c'.repeat(40), null, '8.8.8.3', { m: 'DELETE' })).status === 429) n++; assert.equal(n, 6);
});

console.log(`\n${ok} tests serveur réussis`);
