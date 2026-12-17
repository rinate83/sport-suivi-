// Tests du moteur d'analyse vidéo par REJEU de séquences de points simulées (squat, pompes) :
// comptage, répétitions partielles, perte de détection, bruit, vitesse, fautes. Lancer : node tests/video.mjs
import fs from 'fs'; import vm from 'vm';
const ctx = { Math, console, isFinite, Number, Object, Array, JSON }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../src/video/va-moteur.js', import.meta.url), 'utf8') + '\n;this.VA_FICHES=VA_FICHES;this.vaEngine=vaEngine;this.vaRep=vaRep;this.vaFauteTxt=vaFauteTxt;this.vaMeasure=vaMeasure;this.vaSmoother=vaSmoother;this.vaSummary=vaSummary;this.vaCalib=vaCalib;this.vaCoach=vaCoach;', ctx);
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

console.log(fails ? `${fails}/${tests} tests vidéo en échec` : `${tests} tests vidéo réussis`); process.exit(fails ? 1 : 0);
