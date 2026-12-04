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
console.log(`\n${ok} tests serveur réussis`);
