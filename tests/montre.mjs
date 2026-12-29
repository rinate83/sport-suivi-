// Appli de la montre, sans montre : logique, écrans, coupures, échanges avec le vrai serveur. Usage : node tests/montre.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import { montre } from './montre-sim.mjs';
const SRV = (await import('../serveur/worker.js')).default; let ok = 0; const t = async (n, f) => { try { await f(); ok++; console.log('✓ ' + n); } catch (e) { console.log('✗ ' + n + '\n  ' + (e.stack || e).split('\n').slice(0, 5).join('\n  ')); process.exitCode = 1; } };
// mêmes fonctions de chiffrement que Bogatyr, lues dans son code
const src = fs.readFileSync(new URL('../src/fonctions/montre.js', import.meta.url), 'utf8'), cut = src.slice(src.indexOf('const wtHex'), src.indexOf('// la montre n’a ni emoji'));
const X = vm.createContext({ crypto: globalThis.crypto, TextEncoder, TextDecoder, Uint8Array, WTK: {}, b64e: u => Buffer.from(u).toString('base64'), b64d: s => new Uint8Array(Buffer.from(s, 'base64')), console }); vm.runInContext(cut + ';this.K=wtKeys;this.S=wtSeal;this.O=wtOpen;', X);
const kv = () => { const m = new Map(); return { get: async k => m.get(k) ?? null, getWithMetadata: async k => ({ value: m.get(k) ?? null, metadata: null }), put: async (k, v) => { m.set(k, v); }, delete: async k => { m.delete(k); }, list: async () => ({ keys: [], list_complete: true }) }; };
const env = { DB: kv() }; let ip = 0;
const net = async (url, b) => { const r = await SRV.fetch(new Request(url, { method: 'POST', body: b, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '9.9.' + (ip >> 8 & 255) + '.' + (ip++ & 255) } }), env, { waitUntil() {} }); return [r.status, await r.json()]; };
const post = async (K, q, o) => net(`https://x.workers.dev/api/montre/${K.id}/${q}`, JSON.stringify(o));
const T0 = Math.floor(Date.now() / 1000);
const PLAN = (k = '111', o = {}) => [`B|1|${k}|${T0}|185|${o.r0 || 0}||0|0|`, `S|${o.nom || 'Full body A'}|70|${o.ech ?? 0}|5`,
  'E|Squat barre|120|0|1|0|1||2|8|Tempo 3-1-1|0|kg', 's|0|8|60||', 's|0|8|60||', 's|0|8|60||',
  'E|Développé couché haltères incliné|90|1|1|1|0|||10||0|kg/halt.', 's|0|10|22||', 's|0|10|22||',
  'E|Tractions|90|0|0|0|1|||6||0|kg', 's|0|6|||', 's|0|6|||',
  'E|Planche latérale|45|0|0|0|0|côté||0||1|kg', 's|1|30|||', 's|1|30|||'].join('\n');
const pret = (p = PLAN(), o) => { const w = montre(o); w.app.chargerPlan(); w.D.stock.set('lie', true); w.D.stock.set('plan', p); w.app.chargerPlan(); w.dessiner(); return w; };
const A = w => w.app, SE = w => w.M.Seance, ph = w => A(w).phase, z = (w, i, j) => SE(w).X[i][12][j];

await t('premier lancement : un code de 12 caractères, puis liaison et séance reçue du vrai serveur', async () => {
  const w = montre(); const c = w.M.Lien.code; assert.match(c, /^[A-HJ-NP-Z2-9]{12}$/); await w.reseau(net); assert.equal(A(w).net.etat, '');
  const K = await X.K(c); assert.equal(K.id, w.M.Lien.id, 'même adresse des deux côtés');
  let r = await post(K, 'plan', { d: await X.S('B|1||' + T0 + '|185|0||0|0|', K) }); assert.equal(r[0], 200); w.avancer(13); await w.reseau(net); assert.ok(w.textes().includes('Pas de séance'));
  await post(K, 'plan', { d: await X.S(PLAN(), K) }); w.avancer(13); await w.reseau(net); assert.ok(w.textes().some(x => x.includes('Full body A')), w.textes().join('/')); assert.ok(w.textes().includes('4 exercices, 70 min'));
  r = await post(K, 'out', { ack: [] }); assert.ok(r[1].vu > 0 && r[1].pris === r[1].v);
});
await t('séance entière : enchaînement, superset, exercice chronométré, repos, résultat lu par Bogatyr', async () => {
  const w = pret(); const K = await X.K(w.M.Lien.code); await post(K, 'plan', { d: await X.S(PLAN(), K) }); w.touche('start'); assert.equal(ph(w), 2);
  w.avancer(30); w.touche('start'); assert.equal(ph(w), 5); assert.ok(w.textes().includes('Cette série ?')); w.touche('start'); assert.ok(w.textes().includes('On garde la même charge')); w.avancer(120); assert.equal(ph(w), 2); assert.equal(SE(w).j, 1);
  for (const n of [1, 2]) { w.touche('start'); if (n < 2) w.touche('start'); w.touche('start'); }
  assert.deepEqual([SE(w).i, SE(w).j], [1, 0]); w.touche('start'); assert.deepEqual([SE(w).i, SE(w).j, ph(w)], [2, 0, 2], 'superset sans repos'); assert.ok(w.textes().includes('Enchaîne !'));
  w.touche('start'); assert.equal(ph(w), 5); assert.deepEqual([SE(w).i, SE(w).j], [1, 1]); w.touche('start'); w.touche('start'); w.touche('start'); w.touche('start'); w.touche('start'); assert.deepEqual([SE(w).i, SE(w).j], [3, 0]);
  w.touche('start'); assert.equal(ph(w), 3); w.avancer(5); assert.equal(ph(w), 4); w.avancer(30); assert.equal(ph(w), 5); w.avancer(45); w.touche('start'); w.touche('start'); w.avancer(20); w.touche('start'); assert.equal(ph(w), 6, 'effort'); assert.equal(z(w, 3, 1)[1], 20, 'tenue arrêtée à 20 s');
  w.touche('haut'); w.touche('haut'); assert.equal(A(w).effort, 7); w.touche('start'); assert.equal(ph(w), 7); await w.reseau(net); assert.ok(w.textes().includes('Bien reçue'), w.textes().join('/'));
  assert.deepEqual(w.D.fit, [['save', 10, 0]]); const r = (await post(K, 'out', { ack: [] }))[1].r; assert.equal(r.length, 1); const txt = await X.O(r[0].p[0], K); assert.match(txt, /^R\|1\|\d+\|S\|\d+\|\d+\|7\|123\|120\|120\|0\|111\|0\n/); assert.equal(txt.split('\n').filter(l => /^s\|\d\|\d\|1/.test(l)).length, 9);
  assert.equal((await post(K, 'out', { ack: [r[0].k] }))[1].r.length, 0); w.touche('start'); assert.ok(w.textes().includes('Pas de séance'), 'la séance faite n’est plus proposée');
});
await t('charges : mêmes règles que Bogatyr (facile, à fond, réglage à la main reporté)', async () => {
  let w = pret(); w.touche('start'); w.touche('start'); w.touche('haut'); assert.equal(z(w, 0, 1)[2].v, 65); assert.equal(z(w, 0, 2)[2].v, 65); assert.ok(w.textes().includes('On monte : 65 kg'));
  w = pret(); w.touche('start'); w.touche('start'); w.touche('bas'); assert.equal(z(w, 0, 1)[2].v, 55); assert.equal(SE(w).X[0][1], 150, 'repos rallongé'); assert.ok(A(w).reste() >= 149);
  w = pret(); w.touche('start'); w.touche('retour'); w.touche('haut'); assert.equal(z(w, 0, 0)[2].v, 62.5); assert.equal(z(w, 0, 2)[2].v, 62.5, 'reportée'); assert.ok(w.textes().includes('62') && w.textes().includes(',5')); w.touche('retour'); w.touche('bas'); assert.equal(z(w, 0, 0)[1], 7);
  w.touche('start'); w.touche('retour'); assert.equal(ph(w), 2); assert.equal(z(w, 0, 0)[5], false, 'correction de la dernière série');
  const x = (eq, gros) => ['', 0, false, true, eq, gros]; const ar = (e, v) => SE(w).arrondi(x(e, false), new w.F(v)).v; assert.deepEqual([ar(0, 61), ar(1, 7.4), ar(1, 21), ar(2, 13), ar(2, 1)], [60, 7, 22, 14, 4]);
});
await t('poids du corps et dernière série : répétitions ajustées, pas de question inutile', async () => {
  const p = [`B|1|5|${T0}|185|0||0|0|`, 'S|Pompes|10|0|5', 'E|Pompes|60|0|0|0|0|||12||0|kg', 's|0|12|||', 's|0|12|||'].join('\n'), w = pret(p); w.touche('start'); w.touche('start'); w.touche('haut'); assert.equal(z(w, 0, 1)[1], 14); w.touche('start'); w.touche('start'); assert.equal(ph(w), 6);
});
await t('montre éteinte en pleine séance : tout est retrouvé, l’arrêt ne compte pas', async () => {
  let w = pret(); w.touche('start'); w.avancer(60); w.touche('start'); w.touche('start'); w.avancer(10); const st = w.eteindre(), t1 = w.D.t; assert.deepEqual(w.D.fit, [['save', 10, 0]]);
  w = montre({ stock: st, t: t1 + 3600 }); assert.equal(ph(w), 2); assert.ok(w.textes().includes('En pause')); assert.equal(z(w, 0, 0)[5], true); w.touche('start'); assert.ok(SE(w).temps() <= 71, String(SE(w).temps())); assert.deepEqual([SE(w).i, SE(w).j], [0, 1]);
  w.touche('start'); assert.equal(ph(w), 5);
});
await t('sans réseau : la séance attend dans la montre et part plus tard, une seule fois', async () => {
  const w = pret(), K = await X.K(w.M.Lien.code); await post(K, 'plan', { d: await X.S(PLAN(), K) }); w.D.reseau = false; w.touche('start'); w.touche('start'); w.touche('menu'); w.choisir('Terminer'); assert.equal(ph(w), 6); w.touche('start'); await w.reseau(net); assert.ok(A(w).net.etat === 'Téléphone absent' && w.textes().includes('Gardée ici'));
  const st = w.eteindre(), w2 = montre({ stock: st, t: w.D.t + 999 }); await w2.reseau(net); await w2.reseau(net); const r = (await post(K, 'out', { ack: [] }))[1].r; assert.equal(r.length, 1); assert.equal(w2.M.Lien.file().length, 0);
  const [q, b] = [`https://x.workers.dev/api/montre/${K.id}/put`, JSON.stringify({ k: r[0].k, i: 0, n: 2, d: r[0].p[0] })]; assert.equal((await net(q, b))[0], 200); assert.equal((await post(K, 'out', { ack: [] }))[1].r.length, 1, 'renvoi sans doublon');
});
await t('menu : pause, choix d’un exercice, douleur, abandon', async () => {
  const w = pret(); w.touche('start'); w.avancer(5); w.touche('menu'); w.choisir('Pause'); w.avancer(100); assert.equal(SE(w).temps(), 5); w.touche('start'); assert.equal(SE(w).temps(), 5);
  w.touche('menu'); w.choisir('Les exercices'); w.choisir('Tractions'); assert.equal(SE(w).i, 2); w.touche('menu'); w.choisir("J'ai mal"); assert.equal(SE(w).mal, 1); assert.equal(SE(w).i, 3); assert.equal(SE(w).total(), 7); w.app.allerA(0); for (let q = 0; q < 40 && ph(w) !== 6; q++) { assert.notEqual(SE(w).i, 2, 'jamais renvoyé sur l’exercice qui fait mal'); w.touche('start'); w.avancer(4); } assert.equal(ph(w), 6); w.touche('menu'); w.choisir('Abandonner'); w.repondre(true); w.touche('start');
  w.touche('menu'); w.choisir('Abandonner'); w.repondre(false); assert.equal(ph(w), 2); w.touche('menu'); w.choisir('Abandonner'); w.repondre(true); assert.equal(ph(w), 0); assert.equal(w.D.stock.has('live'), false); assert.equal(w.D.fit.at(-1)[0], 'discard'); assert.ok(w.textes().some(x => x.includes('Full body')), 'la séance reste disponible');
  w.touche('retour'); assert.ok(w.D.sorti);
});
const courir = (w, s, v = 3) => { let d = 0; w.D.info.speed = v; w.avancer(s, i => { d += v; w.D.info.distance += v; const a = d / 1000; w.D.gps = [48.85 + Math.sin(a) * .01, 2.35 + Math.cos(a) * .012]; w.D.gpsQ = 4; w.D.hr = 140 + i % 20; }); };
await t('sortie GPS : distance, kilomètres, pause, parcours envoyé et relu', async () => {
  const w = pret(), K = await X.K(w.M.Lien.code); await post(K, 'plan', { d: await X.S(PLAN(), K) }); w.touche('bas'); w.touche('start'); assert.equal(ph(w), 8); w.D.gps = [48.85, 2.362]; w.D.gpsQ = 4; w.avancer(3); assert.ok(w.textes().includes('GPS prêt')); w.touche('start');
  courir(w, 1200); assert.equal(w.M.Sortie.km, 3); assert.equal(w.D.fitS.laps, 3); w.touche('start'); w.avancer(500); assert.equal(w.M.Sortie.temps(), 1200); w.touche('start'); courir(w, 60); w.touche('bas'); w.touche('bas'); w.touche('start'); w.touche('retour'); w.choisir('Terminer'); w.touche('haut'); w.touche('menu'); w.choisir('Terminer'); assert.equal(ph(w), 7, 'Terminer enregistre aussi depuis l’effort');
  await w.reseau(net); assert.ok(w.textes().includes('Bien reçue')); const r = (await post(K, 'out', { ack: [] }))[1].r[0], tx = []; for (const p of r.p) tx.push(await X.O(p, K)); assert.match(tx[0], /\|G\|.*\|course\|3780\|0\nH\|/); let n = 0, a = 0; tx.slice(1).forEach(p => { let q = 0; p.slice(2).split(';').forEach(c => { const [d, x] = c.split(',').map(Number); q += d; a = q; n++; }); }); assert.ok(n > 250 && a >= 1255, n + ' ' + a);
  assert.deepEqual(w.D.fit, [['save', 1, 3]]);
  w.touche('start'); w.touche('start'); w.touche('menu'); w.choisir('Terminer'); assert.equal(ph(w), 0, 'séance vide après une sortie : rien à enregistrer'); w.touche('start'); w.touche('start'); w.touche('menu'); w.choisir('Terminer'); w.touche('start'); assert.ok(w.textes().some(x => x.startsWith('1 série,')));
});
await t('sortie de 5 h : mémoire tenue, envoi en morceaux acceptés ; coupure en route retrouvée', async () => {
  let w = pret(); const K = await X.K(w.M.Lien.code); await post(K, 'plan', { d: await X.S(PLAN(), K) }); w.touche('bas'); w.touche('bas'); w.touche('start'); w.touche('start'); courir(w, 9000, 7); assert.ok(w.M.Sortie.T.length <= 800);
  const st = w.eteindre(); w = montre({ stock: st, t: w.D.t + 600 }); assert.equal(ph(w), 8); const d0 = w.M.Sortie.dist.v; assert.ok(d0 > 62000); w.touche('start'); courir(w, 9000, 7); assert.ok(w.M.Sortie.dist.v > d0 + 62000, String(w.M.Sortie.dist.v)); w.touche('start'); w.touche('retour'); w.choisir('Terminer'); w.touche('start'); await w.reseau(net);
  assert.equal(w.M.Lien.file().length, 0); assert.ok(w.D.maxReq < 6500, 'demande de ' + w.D.maxReq); assert.ok(w.D.maxStock < 8000);
});
await t('course déconseillée ou bloquée selon la douleur connue de Bogatyr', async () => {
  let w = pret(PLAN('1', { r0: 1 })); w.touche('bas'); assert.ok(w.textes().includes('Déconseillé')); w.touche('start'); w.repondre(true); assert.equal(ph(w), 8); w.touche('retour'); assert.equal(ph(w), 0);
  w = pret(PLAN('1', { r0: 2 })); w.touche('bas'); assert.ok(w.textes().includes('Bloqué : mode reprise')); w.touche('start'); w.repondre(true); assert.equal(ph(w), 0);
});
await t('en direct : chaque côté reçoit l’autre, la demande ouverte répond dès la validation, exercice déplacé et changements croisés', async () => {
  const w = pret(), K = await X.K(w.M.Lien.code); await post(K, 'plan', { d: await X.S(PLAN(), K) }); let c = 0;
  const dir = async (txt, h = 0) => { const [s, r] = await post(K, 'dir', { k: '111', w: 't', c, h, ...(txt ? { d: await X.S(txt, K) } : {}) }); assert.equal(s, 200, JSON.stringify(r)); c = r.c; let L = {}; for (const [, d] of r.e) (await X.O(d, K)).split('\n').forEach(l => { L[l.slice(0, l.indexOf('='))] = l.slice(l.indexOf('=') + 1); }); return { ...r, L }; };
  const une = async () => { w.annules(); while (w.D.req.length) { await w.une(net); w.annules(); if (A(w).direct.occupe && !A(w).direct.envoi) break; } };
  w.touche('start'); assert.equal(A(w).direct.actif, true); await w.une(net); let r = await dir(); assert.ok(r.L.z > 0 && r.ph === 1);
  let t = performance.now(); const att = dir('', 8); await new Promise(q => setTimeout(q, 150)); w.touche('start'); await une(); r = await att; assert.ok(performance.now() - t < 2000, 'réponse immédiate'); assert.match(r.L['0.0'], /^1\|8\|60\.00\|/); assert.ok(+r.L.r.split('|')[1] === 120 || r.L.r);
  w.touche('start'); w.annules(); w.D.req = []; A(w).direct.occupe = false; await dir('0.1=1|7|62.50|j|200\nc=0|2\nr=0'); w.avancer(25); await une(); assert.equal(z(w, 0, 1)[5], true); assert.equal(z(w, 0, 1)[2].v, 62.5); assert.deepEqual([SE(w).i, SE(w).j, ph(w)], [0, 2, 2]);
  // la montre valide hors réseau pendant que le téléphone fait passer le squat en deuxième : la série reste au squat
  w.D.reseau = false; w.touche('start'); await une(); const P = PLAN().split('\n').slice(2), sq = P.slice(0, 4), dc = P.slice(4, 7), re = P.slice(7);
  await dir('v=1\nm=1,0,2,3\nT=' + [...dc, ...sq, ...re].join('~') + '\n1.0=1|8|60.00|j|10\n1.1=1|7|62.50|j|200\n1.2=0|8|60.00||0\nc=0|0\nr=0'); w.D.reseau = true; for (let i = 0; i < 6; i++) { w.avancer(13); await une(); }
  assert.equal(SE(w).vers, 1); assert.ok(SE(w).X[1][0].startsWith('Squat')); assert.equal(z(w, 1, 2)[5], true, 'validée hors réseau, gardée'); assert.equal(z(w, 0, 0)[5], false); r = await dir(); assert.match(r.L['1.2'] || r.L['0.2'] || '', /^1\|/);
  // une réponse « introuvable » (serveur mis à jour pendant la séance) ne coupe pas le direct
  w.D.reseau = true; SE(w).sale = true; SE(w).X[3][1] = 50; A(w).direct.voir(); w.annules(); while (w.D.req.length) await w.une(async () => [404, { ok: false, err: 'inconnu' }]); w.annules(); assert.equal(A(w).direct.actif, true); w.avancer(16); await une(); r = await dir(); assert.equal(r.L.x3, '50|0', 'renvoyé après la panne');
  // terminé sur le téléphone : la montre envoie son résultat et s’arrête
  await dir('f=1'); w.avancer(25); await une(); await w.reseau(net); assert.equal(ph(w), 7); assert.equal(A(w).direct.actif, false); assert.equal((await post(K, 'out', { ack: [] }))[1].r.length, 1);
  const res = (await post(K, 'out', { ack: [] }))[1]; assert.ok(res.r.length === 1); assert.equal((await post(K, 'dir', { k: '1', w: 't', c: 0, h: 0 }))[1].vieux, 1); assert.equal((await post(K, 'dir', { k: 'x', w: 't', c: 0 }))[0], 400); assert.equal((await post(K, 'dir', { k: '1', w: 't', c: 0, d: 'Squat 60 kg' }))[0], 400);
});
await t('messages abîmés, d’un autre téléphone ou incomplets : refusés sans planter', async () => {
  const w = pret(), K = await X.K(w.M.Lien.code), Z = await X.K('ABCDEFGHJKLM'), K2 = await X.K(w.M.Lien.code); const bon = await X.S(PLAN('9'), K2); assert.equal(w.M.Lien.ouvrir(await X.S('x', await X.K('ABCDEFGHJKLM'))), null); assert.equal(w.M.Lien.ouvrir(bon.slice(0, 40) + (bon[40] === 'A' ? 'B' : 'A') + bon.slice(41)), null); assert.equal(w.M.Lien.ouvrir('AAAA'), null); assert.ok(w.M.Lien.ouvrir(bon).includes('Full body'));
  assert.equal(SE(w).lire('n’importe quoi\nE|x\ns|\n||||'), false); void K; void Z;
  for (const c of [[500, null], [200, null], [200, { ok: false }], [-300, null], [429, { ok: false }]]) { A(w).net.lancer(); await w.reseau(async () => c); } assert.equal(ph(w), 0);
});
await t('serveur : adresse invalide, contenu illisible refusé, effacement', async () => {
  assert.equal((await net('https://x.workers.dev/api/montre/abc/get', '{}'))[0], 400); const K = await X.K('BCDEFGHJKLMN'); assert.equal((await post(K, 'get', {}))[0], 404); assert.equal((await post(K, 'plan', { d: 'Squat 60 kg' }))[0], 400); assert.equal((await post(K, 'put', { k: '1', i: 0, n: 1, d: 'A'.repeat(100) }))[0], 404);
  assert.equal((await post(K, 'plan', { d: await X.S('a', K) }))[0], 200); assert.equal((await post(K, 'put', { k: '1', i: 3, n: 2, d: 'A'.repeat(100) }))[0], 409); const r = await SRV.fetch(new Request(`https://x.workers.dev/api/montre/${K.id}`, { method: 'DELETE' }), env, { waitUntil() {} }); assert.equal(r.status, 200); assert.equal((await post(K, 'get', {}))[0], 404);
});
await t('écrans : rien ne se chevauche ni ne sort du cadran (3 tailles de montre, 3 tailles de police)', async () => {
  const E = new Set(); for (const taille of [240, 260, 280]) for (const police of [.9, 1, 1.08]) {
    const v = (w, n) => { w.defauts().forEach(e => E.add(`${taille} ×${police} ${n} : ${e}`)); w.textes().filter(x => /\.\.\.$/.test(x) && !/^(J'attends|Envoi|Recherche GPS|Développé|couché|Haut du|poussée|haltères)/.test(x)).forEach(x => E.add(`${taille} ×${police} ${n} : coupé « ${x} »`)); }; let w = montre({ taille, police }); v(w, 'code');
    const long = PLAN('1', { nom: 'Haut du corps, poussée et tirage', ech: 8 }).replace('8|60||', '12|102.5||'); w = montre({ taille, police }); w.D.stock.set('lie', true); v(w, 'vide'); w.D.stock.set('plan', long); w.app.chargerPlan(); v(w, 'accueil');
    for (const p of [1, 2, 3]) { w.touche('bas'); v(w, 'page ' + p); } w.touche('bas'); w.touche('start'); v(w, 'échauffement'); w.touche('start'); v(w, 'série'); w.touche('retour'); v(w, 'série kg'); w.D.t += 3700; w.touche('start'); v(w, 'ressenti'); w.touche('haut'); v(w, 'repos'); w.touche('start'); w.touche('start'); w.touche('bas'); v(w, 'repos baisse'); w.touche('start'); w.touche('start'); v(w, 'repos vers le suivant'); w.touche('start'); v(w, 'haltères');
    w.touche('start'); v(w, 'tractions'); w.touche('start'); w.app.allerA(3); v(w, 'planche'); w.touche('start'); v(w, 'placement'); w.avancer(5); v(w, 'chrono'); w.touche('menu'); w.choisir('Pause'); v(w, 'pause'); w.touche('retour'); w.app.terminer(); v(w, 'effort vide'); w.touche('haut'); w.touche('haut'); w.touche('haut'); w.touche('haut'); w.touche('haut'); v(w, 'effort 10'); w.D.reseau = false; w.touche('start'); v(w, 'fin'); await w.reseau(net); v(w, 'fin hors ligne');
    w = pret(PLAN(), { taille, police }); w.touche('bas'); w.touche('start'); v(w, 'gps'); w.touche('start'); courir(w, 340); v(w, 'course'); w.M.Sortie.dist = new w.F(42195); w.D.info.distance = 42195; v(w, 'course 42 km'); w.touche('bas'); v(w, 'pouls'); w.touche('bas'); v(w, 'parcours'); w.touche('start'); w.touche('bas'); v(w, 'pause gps');
  }
  assert.deepEqual([...E].slice(0, 25), []);
});
console.log(`\n${ok} tests de la montre réussis`);
