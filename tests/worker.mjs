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
  for (const n of ['r1', 'r2']) { await call('/me', { b: { ...U(n), pseudo: 'Rep ' + n } }); await call('/report', { b: { ...U(n), t: tg.uid } }); }
  assert.equal(JSON.parse(env.DB.m.get('u:' + tg.uid).v).p, 'Bizarre');
  await call('/me', { b: { ...U('r3'), pseudo: 'Rep r3' } }); await call('/report', { b: { ...U('r3'), t: tg.uid } });
  const u = JSON.parse(env.DB.m.get('u:' + tg.uid).v); assert.ok(/^Sportif /.test(u.p) && u.mod); assert.ok(/^Sportif /.test(env.DB.m.get('pub:' + tg.uid).md.p));
  assert.equal((await call('/report', { b: { uid: 'x'.repeat(20), key: 'y'.repeat(24), t: tg.uid } })).status, 403);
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
console.log(`\n${ok} tests serveur réussis`);
