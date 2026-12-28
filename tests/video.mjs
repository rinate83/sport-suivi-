// Tests du moteur d'analyse vidéo par REJEU de séquences de points simulées (squat, pompes) :
// comptage, répétitions partielles, perte de détection, bruit, vitesse, fautes. Lancer : node tests/video.mjs
import fs from 'fs'; import vm from 'vm';
const ctx = { Math, console, isFinite, Number, Object, Array, JSON }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../src/video/va-moteur.js', import.meta.url), 'utf8') + '\n;this.VA_FICHES=VA_FICHES;this.vaEngine=vaEngine;this.vaRep=vaRep;this.vaFauteTxt=vaFauteTxt;this.vaMeasure=vaMeasure;this.vaSmoother=vaSmoother;this.vaSummary=vaSummary;this.vaCalib=vaCalib;this.vaCoach=vaCoach;this.vaBody=vaBody;this.vaDetail=vaDetail;', ctx);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return u - 3; };
let fails = 0, tests = 0; const ok = (n, c, x = '') => { tests++; if (!c) { fails++; console.log('✗', n, x); } };

// squelette de profil (pixels) pour un angle de genou donné : hanche recule, genou avance, buste penche
function squatPose(knee, tiltExtra = 0, W = 480, H = 640) {
  const th = (180 - knee) * Math.PI / 180, shin = 120, thigh = 125, torso = 150, ank = { x: 240, y: 560 }, sA = th * .45;
  const kneeP = { x: ank.x + Math.sin(sA) * shin, y: ank.y - Math.cos(sA) * shin };
  const fa = Math.atan2(ank.y - kneeP.y, ank.x - kneeP.x), k = knee * Math.PI / 180;
  const c1 = { x: kneeP.x + Math.cos(fa + k) * thigh, y: kneeP.y + Math.sin(fa + k) * thigh }, c2 = { x: kneeP.x + Math.cos(fa - k) * thigh, y: kneeP.y + Math.sin(fa - k) * thigh };
  const hip = c1.x < c2.x ? c1 : c2;
  const lean = (th / 2) * 0.9 + tiltExtra * Math.PI / 180, sh = { x: hip.x + Math.sin(lean) * torso, y: hip.y - Math.cos(lean) * torso };
  const P = []; for (let i = 0; i < 33; i++) P[i] = { x: 240, y: 300, z: 0, v: 0.95 };
  const put = (i, p) => P[i] = { x: p.x, y: p.y, z: 0, v: 0.95 };
  [[11, sh], [12, sh], [23, hip], [24, hip], [25, kneeP], [26, kneeP], [27, ank], [28, ank], [31, { x: ank.x + 40, y: ank.y }], [32, { x: ank.x + 40, y: ank.y }]].forEach(([i, p]) => put(i, p));
  return P;
}
function pushPose(elbow, sag = 0) {
  const th = (180 - elbow) * Math.PI / 180, arm = 130, wr = { x: 140, y: 560 }, up = Math.cos(th / 2) * arm * 1.0 + 20;
  const sh = { x: wr.x + 10, y: wr.y - up }, el = { x: wr.x + 10 + Math.sin(th / 2) * 60, y: wr.y - up / 2 };
  const ank = { x: sh.x + 330, y: 560 - 25 }, hip = { x: (sh.x + ank.x) / 2, y: (sh.y + ank.y) / 2 + sag * 330 }, knee = { x: (hip.x + ank.x) / 2, y: (hip.y + ank.y) / 2 };
  const P = []; for (let i = 0; i < 33; i++) P[i] = { x: 240, y: 300, z: 0, v: 0.95 };
  const put = (i, p) => P[i] = { x: p.x, y: p.y, z: 0, v: 0.95 };
  [[11, sh], [12, sh], [13, el], [14, el], [15, wr], [16, wr], [23, hip], [24, hip], [25, knee], [26, knee], [27, ank], [28, ank]].forEach(([i, p]) => put(i, p));
  return P;
}
// joue une série : reps = liste de { bas (angle mini), dDesc (s), dMont (s), pause (s), tilt, sag }, fps, bruit (px), pertes
function play(fk, reps, { fps = 24, noise = 2, drop = [], cal = null } = {}) {
  const F = ctx.VA_FICHES[fk], E = ctx.vaEngine(F, cal), sm = ctx.vaSmoother(); let t = 0; const dt = 1000 / fps;
  const top = F.metric === 'genou' ? 172 : 165, frames = [];
  const hold = (a, s, o) => { for (let k = 0; k < s * fps; k++) frames.push({ a, ...o }); };
  hold(top, 1.2, {});
  reps.forEach(r => { const n1 = Math.max(2, Math.round(r.dDesc * fps)), n2 = Math.max(2, Math.round(r.dMont * fps));
    for (let k = 0; k < n1; k++) frames.push({ a: top - (top - r.bas) * (0.5 - 0.5 * Math.cos(Math.PI * k / n1)), ...r });
    hold(r.bas, r.hold || 0.1, r);
    for (let k = 0; k < n2; k++) frames.push({ a: r.bas + (top - r.bas) * (0.5 - 0.5 * Math.cos(Math.PI * k / n2)), ...r });
    hold(top, r.pause ?? 0.5, {}); });
  frames.forEach((fr, i) => {
    t += dt; const lost = drop.some(([a, b]) => i >= a && i < b);
    let P = F.metric === 'genou' ? squatPose(fr.a, fr.tilt || 0) : pushPose(fr.a, fr.sag || 0);
    P = P.map(p => ({ x: p.x + gauss() * noise, y: p.y + gauss() * noise, z: 0, v: lost ? 0.1 : p.v }));
    const S = sm(P, t, 'p'), mz = ctx.vaMeasure(F, S, null); E.step(lost ? { ok: false } : mz, t);
  });
  return E.reps;
}
const R = (n, o = {}) => Array.from({ length: n }, () => ({ bas: 80 + rnd() * 15, dDesc: 1 + rnd() * .5, dMont: .8 + rnd() * .4, ...o }));

// 1) comptage de séries « propres » à plusieurs vitesses et niveaux de bruit
let exact = 0, near = 0, total = 0;
for (const fk of ['squat', 'squatchaise', 'pompe', 'pompegenoux']) for (const fps of [15, 24, 30]) for (const noise of [1, 3, 6]) for (const n of [5, 10, 15]) {
  const bas = fk === 'squatchaise' ? 100 : fk.startsWith('pompe') ? 75 : 85;
  const reps = play(fk, R(n, { bas }), { fps, noise }); total++; const d = Math.abs(reps.length - n); if (!d) exact++; if (d <= 1) near++;
  if (d > 1) console.log('  écart', fk, fps, noise, n, '→', reps.length);
}
console.log(`Comptage simulé : ${exact}/${total} exacts, ${near}/${total} à ±1 (${Math.round(near / total * 100)} %)`);
ok('comptage ±1 ≥ 95 % sur séquences simulées', near / total >= .95, `${near}/${total}`);

// 2) répétitions partielles : comptées mais « non validées », jamais en silence
{ const reps = play('squat', [...R(3, { bas: 85 }), ...R(3, { bas: 135 })], {}); ok('partielles comptées', reps.length === 6, reps.length); ok('3 non validées (amplitude)', reps.filter(r => !r.valid).length === 3 && reps.filter(r => !r.valid).every(r => r.f.includes('amplitude'))); }
// 3) perte de détection pendant une répétition : rien d'inventé
{ const fps = 24, reps = play('squat', R(6, { bas: 85 }), { fps, drop: [[Math.round(fps * 1.2 + fps * 1.5), Math.round(fps * 1.2 + fps * 2.6)]] }); ok('perte de détection : aucune rép. inventée', reps.length <= 6 && reps.length >= 5, reps.length); }
// 4) petits mouvements parasites (balancement) : pas de répétition
{ const reps = play('squat', R(5, { bas: 158 }), {}); ok('balancement non compté', reps.length === 0, reps.length); }
// 5) répétitions trop rapides : signalées
{ const reps = play('squat', R(5, { bas: 85, dDesc: .35, dMont: .35 }), { fps: 30 }); ok('rapides comptées', reps.length === 5, reps.length); ok('faute « rapide » signalée', reps.filter(r => r.f.includes('rapide')).length >= 4); }
// 6) buste trop penché
{ const reps = play('squat', R(5, { bas: 85, tilt: 35 }), {}); ok('buste trop penché détecté', reps.filter(r => r.f.includes('buste')).length >= 4, JSON.stringify(reps.map(r => r.tilt))); }
{ const reps = play('squat', R(5, { bas: 85 }), {}); ok('pas de fausse alerte buste (squat normal)', reps.filter(r => r.f.includes('buste')).length === 0, JSON.stringify(reps.map(r => r.tilt))); }
// 7) pompes : hanches qui tombent / fesses en l'air
{ const reps = play('pompe', R(5, { bas: 75, sag: .25 }), {}); ok('hanches qui tombent détectées', reps.filter(r => r.f.includes('hanches')).length >= 4, reps.length); }
{ const reps = play('pompe', R(5, { bas: 75, sag: -.3 }), {}); ok('fesses trop hautes détectées', reps.filter(r => r.f.includes('fesses')).length >= 4, reps.length); }
{ const reps = play('pompe', R(5, { bas: 75 }), {}); ok('pompes propres : pas de faute d’alignement', reps.every(r => !r.f.includes('hanches') && !r.f.includes('fesses')), JSON.stringify(reps.map(r => r.f))); }
// 8) calibration : mobilité réduite → seuil assoupli, dans la borne de sécurité
{ const F = ctx.VA_FICHES.squat, c = ctx.vaCalib(F, [168, 170, 169, 171], 112); ok('calibration assouplit le seuil', c.basValide >= 118 && c.basValide <= F.seuils.basValideMax, JSON.stringify(c));
  const c2 = ctx.vaCalib(F, [168, 170], 150); ok('calibration bornée (sécurité)', c2.basValide === F.seuils.basValideMax, JSON.stringify(c2)); }
// 9) conseils : affichés à chaque répétition imparfaite, voix sans répétition immédiate
{ const F = ctx.VA_FICHES.squat, C = ctx.vaCoach(F), outs = [1, 2, 3, 4].map(() => C.onRep({ f: ['buste'], valid: true, q: 'moyen' })); ok('conseil visible à chaque rép., voix 1 fois sur 3', outs.every(o => o && o.court === 'BUSTE DROIT') && outs.filter(o => o.voix).length === 2, JSON.stringify(outs)); }
// 9b) jugement : une répétition moyenne n'est pas « bien »
{ const F = ctx.VA_FICHES.squat, T = { haut: 160, basCible: 95, basValide: F.seuils.basValide }, base = { t0: 0, tMin: 1100, min: 96, tilt: 30, sagMax: -1, sagMin: 1, sym: [6, 6, 6], top: 168, ref: 170, heelMax: -1e9 };
  const good = ctx.vaRep(F, T, { ...base }, 2100), lean = ctx.vaRep(F, T, { ...base, tilt: 64 }, 2100), half = ctx.vaRep(F, T, { ...base, min: 118 }, 2100), knees = ctx.vaRep(F, T, { ...base, valg: .6 }, 2100), lock = ctx.vaRep(F, T, { ...base, top: 150 }, 2100);
  ok('qualité : bien / moyen / mauvais', good.q === 'bien' && lean.q === 'moyen' && half.q === 'mauvais' && knees.f.includes('genoux') && lock.f.includes('verrou') && lean.score < good.score, JSON.stringify([good.q, good.score, lean.q, lean.score, half.q, knees.f, lock.f])); }
// 10) bilan
{ const reps = play('squat', [...R(4, { bas: 85 }), ...R(2, { bas: 135 })], {}), B = ctx.vaSummary(ctx.VA_FICHES.squat, reps); ok('bilan cohérent', B.n === 6 && B.valid === 4 && B.nonValid === 2 && B.axe, JSON.stringify(B)); }

// 11) toutes les fiches (v16.1) : rejeu direct de l'angle mesuré, avec bruit, à 30 images/s
for (const [k, F] of Object.entries(ctx.VA_FICHES)) {
  const S = F.seuils, ph = F.rapide === 0 ? .35 : .9, E = ctx.vaEngine(F, null); let t = 0;
  const run = (from, to, sec) => { const n = Math.round(sec * 30); for (let i = 1; i <= n; i++) { const m = from + (to - from) * (0.5 - Math.cos(Math.PI * i / n) / 2) + gauss() * 1.2; E.step({ ok: true, m }, t += 1000 / 30); } };
  const rest = S.haut + 12; run(rest, rest, 1);
  for (let r = 0; r < 8; r++) { run(rest, S.basCible - 3, ph); run(S.basCible - 3, rest, ph); run(rest, rest, .3); }
  for (let r = 0; r < 2; r++) { const half = S.haut - (S.haut - S.basValide) * .45; run(rest, half, ph); run(half, rest, ph); run(rest, rest, .3); }
  const v = E.reps.filter(x => x.valid).length;
  ok('fiche ' + k + ' : 8 validées', v === 8, JSON.stringify({ n: E.reps.length, v, f: E.reps.map(x => x.f.join('+')) }));
  ok('fiche ' + k + ' : vitesse définie', !!F.vp && !!F.conc);
  ok('fiche ' + k + ' : conseils écrits', ['amplitude', 'rapide', 'asym', 'buste'].every(f => typeof ctx.vaFauteTxt(F, f) === 'string') && !!F.place && !!F.cat && !!F.consigne);
}

// 12) v29.0 : même mouvement en 3D filmé sous 5 angles et 2 hauteurs, avec une profondeur mal estimée : même compte, bonnes acceptées, moitiés refusées
{ const RAD = Math.PI / 180, IX = { G: { ep: 11, co: 13, po: 15, ha: 23, ge: 25, ch: 27, ta: 29, pi: 31 }, D: { ep: 12, co: 14, po: 16, ha: 24, ge: 26, ch: 28, ta: 30, pi: 32 } };
  const squat = k => { const th = (180 - k) * RAD, a = th * .42, L = (4 + (174 - k) * .36) * RAD, kn = [Math.sin(a) * .43, .08 + Math.cos(a) * .43], hi = [kn[0] - Math.sin(th - a) * .43, kn[1] + Math.cos(th - a) * .43], sh = [hi[0] + Math.sin(L) * .5, hi[1] + Math.cos(L) * .5]; return s => ({ ep: [sh[0], sh[1], s * .19], ha: [hi[0], hi[1], s * .11], ge: [kn[0], kn[1], s * .16], ch: [0, .08, s * .16], ta: [-.05, .02, s * .16], pi: [.18, .02, s * .2], co: [sh[0] + .2, sh[1] - .12, s * .22], po: [sh[0] + .42, sh[1] - .05, s * .18] }); };
  const curl = e => s => { const f = (180 - e) * RAD; return { ep: [0, 1.4, s * .19], co: [.02, 1.11, s * .21], po: [.02 + Math.sin(f) * .26, 1.11 - Math.cos(f) * .26, s * .21], ha: [0, .92, s * .12], ge: [.02, .5, s * .12], ch: [0, .08, s * .12], ta: [-.05, .02, s * .12], pi: [.18, .02, s * .14] }; };
  const shoot = (body, az, h) => { const a = az * RAD, dist = 2.6, pt = Math.atan2(h - .75, dist), l2 = [], l3 = []; for (let i = 0; i < 33; i++) { l2[i] = { x: 0, y: 0, z: 0, v: .9 }; l3[i] = { x: 0, y: 0, z: 0, v: .9 }; }
    for (const [S, s] of [['G', 1], ['D', -1]]) { const B = body(s); for (const k in IX[S]) { const [x, y, z] = B[k], X = -x * Math.sin(a) + z * Math.cos(a), zc = dist - (x * Math.cos(a) + z * Math.sin(a)), yc = y - h, Y = yc * Math.cos(pt) + zc * Math.sin(pt), Z = zc * Math.cos(pt) - yc * Math.sin(pt); l2[IX[S][k]] = { x: 240 + 520 * X / Z + gauss() * 1.5, y: 320 - 520 * Y / Z + gauss() * 1.5, z: 0, v: .9 }; l3[IX[S][k]] = { x: X + gauss() * .006, y: -Y + gauss() * .006, z: (Z - dist) * .6 + gauss() * .02, v: .9 }; } } return [l2, l3]; };
  const film = (fk, body, top, bas, az, h) => { const F = ctx.VA_FICHES[fk], E = ctx.vaEngine(F, null), sm = ctx.vaSmoother(), B = ctx.vaBody(), Q = []; let t = 0; const hold = (a, s) => { for (let i = 0; i < s * 24; i++) Q.push(a); }; hold(top, 1); for (let r = 0; r < 8; r++) { for (let i = 0; i < 30; i++) Q.push(top - (top - bas) * (.5 - .5 * Math.cos(Math.PI * i / 30))); hold(bas, .15); for (let i = 0; i < 24; i++) Q.push(bas + (top - bas) * (.5 - .5 * Math.cos(Math.PI * i / 24))); hold(top, .5); }
    Q.forEach(a => { t += 1000 / 24; const [l2, l3] = shoot(body(a), az, h); E.step(ctx.vaMeasure(F, sm(l2, t, 'a'), sm(l3, t, 'w'), .5, B), t); }); return E.reps; };
  for (const h of [.3, 1.1]) for (const az of [0, 20, 45, 70, 90]) for (const [fk, b, top, bas, mi] of [['squat', squat, 174, 85, 130], ['curl', curl, 168, 48, 105]]) {
    const R1 = film(fk, b, top, bas, az, h), R2 = film(fk, b, top, mi, az, h); ok(`${fk}, caméra à ${az}° et ${h} m : 8 comptées et validées`, R1.length === 8 && R1.every(r => r.valid), JSON.stringify(R1.map(r => r.min)));
    ok(`${fk} à moitié, ${az}° et ${h} m : comptées, jamais validées`, R2.length === 8 && R2.every(r => !r.valid), JSON.stringify(R2.map(r => r.min))); }
  const N = film('squat', squat, 174, 85, 90, 1.1); ok('de profil, les genoux sont « non jugés », jamais notés au hasard', N.every(r => r.nj.includes('genoux') && !r.f.includes('genoux')) && ctx.vaDetail(ctx.VA_FICHES.squat, N, null, 'squat').nj.length > 0); }

// 13) vraies vidéos (points relevés par le modèle sur des projets sous licence MIT, voir tests/donnees/video-reelles.json)
{ const D = JSON.parse(fs.readFileSync(new URL('./donnees/video-reelles.json', import.meta.url), 'utf8'));
  for (const c of D.clips) { const F = ctx.VA_FICHES[c.fk], E = ctx.vaEngine(F, null), sm = ctx.vaSmoother(), B = ctx.vaBody();
    c.f.forEach((f, i) => { const t = (i + 1) * 1000 / 15; if (!f) return E.step({ ok: false }, t); const a = [], w = []; for (let k = 0; k < 33; k++) { a[k] = { x: 0, y: 0, z: 0, v: 0 }; w[k] = { x: 0, y: 0, z: 0, v: 0 }; } D.pts.forEach((p, j) => { const q = f.slice(j * 6, j * 6 + 6), v = q[2] / 100; a[p] = { x: q[0] / 1000 * c.W, y: q[1] / 1000 * c.H, z: 0, v }; w[p] = { x: q[3] / 1000, y: q[4] / 1000, z: q[5] / 1000, v }; }); E.step(ctx.vaMeasure(F, sm(a, t, 'a'), sm(w, t, 'w'), .5, B), t); }); E.fin(c.f.length * 1000 / 15);
    ok(`vraie vidéo, ${c.nom} : ${c.n} répétitions`, E.reps.length === c.n, E.reps.length); } }

console.log(fails ? `${fails}/${tests} tests vidéo en échec` : `${tests} tests vidéo réussis`); process.exit(fails ? 1 : 0);
