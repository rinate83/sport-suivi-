/* v16.0 — Analyse vidéo du mouvement : moteur (sans écran, testable seul : tests/video.mjs).
   Le modèle de pose (MediaPipe, sur le téléphone) donne 33 points du corps à chaque image. Tout le reste est à Bogatyr :
   lissage, angles, fiches d'exercices, machine à états (comptage), calibration, score, fautes et conseils.
   Rien ne quitte le téléphone : ni image, ni vidéo, ni point de pose, ni score. */

// ---------- points utiles (numéros MediaPipe Pose) ----------
const VP = { nez: 0, epG: 11, epD: 12, coG: 13, coD: 14, poG: 15, poD: 16, haG: 23, haD: 24, geG: 25, geD: 26, chG: 27, chD: 28, taG: 29, taD: 30, piG: 31, piD: 32 };
const VA_SIDES = { G: { ep: 11, co: 13, po: 15, ha: 23, ge: 25, ch: 27, pi: 31 }, D: { ep: 12, co: 14, po: 16, ha: 24, ge: 26, ch: 28, pi: 32 } };
const VA_BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [27, 29], [28, 30]];
const vaClamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- géométrie ----------
// angle au point b (degrés), en 2D ou en 3D (coordonnées « monde » en mètres quand on les a)
function vaAng(a, b, c) {
  if (!a || !b || !c) return NaN; const ux = a.x - b.x, uy = a.y - b.y, uz = (a.z || 0) - (b.z || 0), vx = c.x - b.x, vy = c.y - b.y, vz = (c.z || 0) - (b.z || 0);
  const d = Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz); return d ? Math.acos(vaClamp((ux * vx + uy * vy + uz * vz) / d, -1, 1)) * 180 / Math.PI : NaN;
}
const vaMid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: ((a.z || 0) + (b.z || 0)) / 2 });
const vaDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// inclinaison d'un segment par rapport à la verticale de l'image (0° = debout), téléphone tenu droit
function vaTilt(bas, haut) { const dx = haut.x - bas.x, dy = bas.y - haut.y; return Math.atan2(Math.abs(dx), dy) * 180 / Math.PI; }
// écart signé du point p à la droite a–b, rapporté à la longueur a–b (positif = sous la droite, l'axe y de l'image descend)
function vaSag(a, p, b) { const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy); if (!L) return 0; const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (L * L), qy = a.y + t * dy; return (p.y - qy) / L; }

// ---------- lissage « One Euro » (Casiez 2012) : enlève le tremblement sans retarder les vrais mouvements ----------
function vaOneEuro(minC = 1.4, beta = 0.04, dC = 1.0) {
  let xp = null, dxp = 0, tp = null; const al = (c, dt) => { const r = 2 * Math.PI * c * dt; return r / (r + 1); };
  return (x, t) => { if (xp === null || !isFinite(xp)) { xp = x; tp = t; return x; } const dt = Math.max(1e-3, (t - tp) / 1000); tp = t;
    const dx = (x - xp) / dt; dxp = dxp + al(dC, dt) * (dx - dxp); const c = minC + beta * Math.abs(dxp); xp = xp + al(c, dt) * (x - xp); return xp; };
}
function vaSmoother() { const F = {}; return (pts, t, key) => pts.map((p, i) => { if (!p) return p; const k = key + i; F[k] = F[k] || [vaOneEuro(), vaOneEuro(), vaOneEuro()]; return { x: F[k][0](p.x, t), y: F[k][1](p.y, t), z: F[k][2](p.z || 0, t), v: p.v }; }); }

// ---------- base de mouvements Bogatyr (fiches) ----------
// Les seuils sont des VALEURS DE DÉPART, à calibrer sur des vidéos réelles. La calibration personnelle les ajuste dans des bornes sûres.
const VA_FICHES = {
  squat: {
    id: 'squat-poids-du-corps', nom: 'Squat', mv: 'xbodyweightsquat', mvAlt: 'squat', metric: 'genou', vue: 'diagonale',
    consigne: 'Pose ton téléphone debout, à 2–3 m, un peu en diagonale devant toi. Tout ton corps doit être visible, des pieds à la tête.',
    pts: ['ha', 'ge', 'ch'], tronc: true,
    seuils: { haut: 160, basCible: 95, basValide: 118, hyst: 8, phaseMin: 170, basValideMax: 128 },
    scoring: { amplitude: .4, tempo: .2, symetrie: .2, stabilite: .2 },
    zones: { genou: { variante: 'squatchaise', conseil: 'Descends seulement dans une amplitude sans douleur.' }, dos: { conseil: 'Garde le buste fier, arrête si le dos tire.' } },
    securite: ['Arrête la série si une douleur apparaît.', 'Garde les talons au sol pendant tout le mouvement.'],
    validation: { statut: 'à valider', precision: null, notes: 'Seuils de départ réglés sur séquences simulées ; à calibrer sur vidéos réelles.' }
  },
  squatchaise: {
    id: 'squat-chaise', nom: 'Squat sur chaise (amplitude réduite)', mv: 'squatchaise', metric: 'genou', vue: 'diagonale',
    consigne: 'Place une chaise derrière toi. Téléphone debout à 2–3 m, en diagonale devant toi, corps entier visible.',
    pts: ['ha', 'ge', 'ch'], tronc: true,
    seuils: { haut: 160, basCible: 105, basValide: 125, hyst: 8, phaseMin: 170, basValideMax: 135 },
    scoring: { amplitude: .35, tempo: .25, symetrie: .2, stabilite: .2 },
    zones: {}, securite: ['Arrête la série si une douleur apparaît.', 'Touche la chaise sans t’y laisser tomber.'],
    validation: { statut: 'à valider', precision: null, notes: 'Variante débutant / genou sensible.' }
  },
  pompe: {
    id: 'pompes', nom: 'Pompes', mv: 'pompe', metric: 'coude', vue: 'profil', horiz: true, ligne: 'ch',
    consigne: 'Pose ton téléphone au sol, à 2 m, sur le côté : on doit te voir de profil, des mains aux pieds.',
    pts: ['ep', 'co', 'po', 'ha', 'ch'],
    seuils: { haut: 150, basCible: 85, basValide: 108, hyst: 8, phaseMin: 150, basValideMax: 118 },
    scoring: { amplitude: .45, tempo: .2, symetrie: 0, stabilite: .35 },
    zones: { poignet: { variante: 'pompegenoux', conseil: 'Mains un peu plus larges, et arrête si le poignet fait mal.' }, epaule: { variante: 'pompegenoux', conseil: 'Coudes à 45° du corps, sans forcer en bas.' } },
    securite: ['Arrête la série si une douleur apparaît.', 'Garde le corps gainé, de la tête aux pieds.'],
    validation: { statut: 'à valider', precision: null, notes: 'Vue de profil obligatoire pour l’alignement du corps.' }
  },
  pompegenoux: {
    id: 'pompes-genoux', nom: 'Pompes sur les genoux', mv: 'pompegenoux', metric: 'coude', vue: 'profil', horiz: true, ligne: 'ge',
    consigne: 'Pose ton téléphone au sol, à 2 m, sur le côté : on doit te voir de profil, des mains aux genoux.',
    pts: ['ep', 'co', 'po', 'ha', 'ge'],
    seuils: { haut: 150, basCible: 90, basValide: 112, hyst: 8, phaseMin: 150, basValideMax: 122 },
    scoring: { amplitude: .45, tempo: .2, symetrie: 0, stabilite: .35 },
    zones: {}, securite: ['Arrête la série si une douleur apparaît.', 'Pose les genoux sur un tapis ou une serviette.'],
    validation: { statut: 'à valider', precision: null, notes: 'Variante débutant / poignet ou épaule sensible.' }
  }
};
// fautes détectées (seulement celles mesurables de façon répétable) et conseils, au tutoiement
const VA_FAUTES = {
  amplitude: { sev: 2, txt: 'Descends un peu plus bas', squat: 'Descends un peu plus bas, hanches vers l’arrière.', pompe: 'Descends la poitrine plus près du sol.', voix: 'Un peu plus bas.' },
  buste: { sev: 2, txt: 'Redresse le buste', squat: 'Redresse le buste, regard devant toi.', voix: 'Buste fier.' },
  rapide: { sev: 1, txt: 'Ralentis la descente', squat: 'Ralentis la descente : compte 2 secondes en descendant.', pompe: 'Ralentis la descente : 2 secondes jusqu’en bas.', voix: 'Ralentis la descente.' },
  asym: { sev: 1, txt: 'Répartis le poids sur les deux jambes', squat: 'Répartis le poids sur les deux jambes, genoux dans l’axe des pieds.', voix: 'Les deux jambes pareil.' },
  hanches: { sev: 3, txt: 'Gaine-toi, hanches dans l’alignement', pompe: 'Serre les fessiers et le ventre : les hanches ne doivent pas tomber.', voix: 'Gaine, hanches alignées.' },
  fesses: { sev: 2, txt: 'Descends un peu les fesses', pompe: 'Descends les fesses : le corps forme une planche bien droite.', voix: 'Fesses plus basses.' }
};
const VA_PTS = (F) => F.metric === 'coude' ? 'pompe' : 'squat';

// ---------- lecture d'une image : points lissés → mesures ----------
// lm2 : points image (x,y en pixels), lm3 : points « monde » (mètres) ; chacun avec v = visibilité 0–1
function vaMeasure(F, lm2, lm3, vis = 0.5) {
  const ok = s => F.pts.every(k => lm2[VA_SIDES[s][k]] && lm2[VA_SIDES[s][k]].v >= vis), sides = ['G', 'D'].filter(ok);
  if (!sides.length) return { ok: false };
  const ang = s => { const S = VA_SIDES[s], P = lm3 && lm3[S.ha] ? lm3 : lm2; return F.metric === 'genou' ? vaAng(P[S.ha], P[S.ge], P[S.ch]) : vaAng(P[S.ep], P[S.co], P[S.po]); };
  const A = sides.map(ang).filter(isFinite); if (!A.length) return { ok: false };
  const best = sides.length === 2 ? (lm2[VA_SIDES.G.ha].v + lm2[VA_SIDES.G[F.pts[1]]].v >= lm2[VA_SIDES.D.ha].v + lm2[VA_SIDES.D[F.pts[1]]].v ? 'G' : 'D') : sides[0];
  // deux côtés bien vus et cohérents : on fait la moyenne ; sinon le côté le mieux vu (l'autre est souvent caché)
  const m = A.length === 2 && Math.abs(A[0] - A[1]) < 25 ? (A[0] + A[1]) / 2 : ang(best);
  const out = { ok: true, m, side: best, sym: A.length === 2 ? Math.abs(A[0] - A[1]) : null };
  const S = VA_SIDES[best], ep = lm2[S.ep], ha = lm2[S.ha];
  if (F.tronc && ep && ha && ep.v >= vis) out.tilt = vaTilt(ha, ep);
  if (F.horiz) {
    const bout = lm2[S[F.ligne]]; if (ep && ha && bout && bout.v >= vis * .8) { out.sag = vaSag(ep, ha, bout); out.flat = Math.atan2(Math.abs(bout.y - ep.y), Math.abs(bout.x - ep.x)) * 180 / Math.PI; }
  }
  return out;
}

// ---------- machine à états : haut → descente → bas → montée → haut = 1 répétition ----------
function vaEngine(F, cal) {
  const s0 = F.seuils, T = { haut: (cal && cal.haut) || s0.haut, basCible: (cal && cal.basCible) || s0.basCible, basValide: (cal && cal.basValide) || s0.basValide, H: s0.hyst, pm: s0.phaseMin };
  const E = { F, T, phase: 'attente', reps: [], cur: null, lostAt: null, lockUntil: 0, lastOk: 0, events: [] };
  E.step = (mz, t) => {
    const ev = [];
    if (!mz || !mz.ok) { // détection perdue : on ne compte rien, la répétition en cours est annulée
      if (E.lostAt === null) E.lostAt = t;
      if (t - E.lostAt > 350 && E.phase !== 'perdu') { if (E.cur) ev.push({ k: 'annule' }); E.cur = null; E.phase = 'perdu'; ev.push({ k: 'perdu' }); }
      return ev;
    }
    E.lostAt = null; E.lastOk = t; const m = mz.m;
    if (F.horiz && mz.flat != null && mz.flat > 40) { // pompes : il faut être en position de planche
      if (E.cur) { E.cur = null; ev.push({ k: 'annule' }); } if (E.phase !== 'attente') { E.phase = 'attente'; ev.push({ k: 'position' }); } return ev;
    }
    if (E.phase === 'attente' || E.phase === 'perdu') { if (m >= T.haut - T.H) { E.phase = 'haut'; ev.push({ k: 'pret' }); } return ev; }
    if (E.phase === 'haut') {
      if (m < T.haut - T.H - 2 && t >= E.lockUntil) { E.phase = 'descente'; E.cur = { t0: t, min: m, tMin: t, tilt: mz.tilt || 0, sagMax: -1, sagMin: 1, sym: [], top: m }; }
      return ev;
    }
    const c = E.cur; if (!c) { E.phase = 'haut'; return ev; }
    if (mz.tilt != null) c.tilt = Math.max(c.tilt, mz.tilt);
    if (mz.sag != null) { c.sagMax = Math.max(c.sagMax, mz.sag); c.sagMin = Math.min(c.sagMin, mz.sag); }
    if (E.phase === 'descente') {
      if (m < c.min) { c.min = m; c.tMin = t; if (mz.sym != null) c.sym.push(mz.sym); }
      if (m > c.min + T.H) E.phase = 'montee';
      if (m >= T.haut - T.H) { E.phase = 'haut'; E.cur = null; } // remonté sans vraie descente : rien
      return ev;
    }
    if (E.phase === 'montee') {
      if (m < c.min - 2) { E.phase = 'descente'; c.min = m; c.tMin = t; return ev; }
      if (m >= T.haut - T.H) {
        E.phase = 'haut'; E.cur = null;
        const depth = T.haut - c.min, d1 = c.tMin - c.t0, d2 = t - c.tMin;
        if (depth < 22 || d1 < T.pm || d2 < T.pm * .8) return ev; // petit mouvement ou bruit : ni compté ni signalé
        const r = vaRep(F, T, c, t); E.reps.push(r); E.lockUntil = t + 250; ev.push({ k: 'rep', r });
      }
    }
    return ev;
  };
  return E;
}
// bilan d'une répétition : validité, fautes, sous-scores
function vaRep(F, T, c, tEnd) {
  const kind = VA_PTS(F), f = [], d1 = (c.tMin - c.t0) / 1000, d2 = (tEnd - c.tMin) / 1000;
  const valid = c.min <= T.basValide;
  if (!valid) f.push('amplitude');
  if (kind === 'squat' && c.tilt > 58) f.push('buste');
  if (d1 < (kind === 'squat' ? .55 : .45)) f.push('rapide');
  const sb = c.sym.slice(-3).sort((a, b) => a - b), sym = sb.length ? sb[sb.length >> 1] : null; if (kind === 'squat' && sym != null && sym > 28) f.push('asym'); // médiane près du bas : un point isolé ne suffit pas
  if (kind === 'pompe') { if (c.sagMax > .16) f.push('hanches'); else if (c.sagMin < -.2) f.push('fesses'); }
  const W = F.scoring, sc = {};
  sc.amplitude = vaClamp((T.haut - c.min) / Math.max(10, T.haut - T.basCible), 0, 1);
  sc.tempo = d1 >= 1 ? 1 : d1 <= .4 ? .35 : .35 + (d1 - .4) / .6 * .65;
  if (W.symetrie) sc.symetrie = sym == null ? null : vaClamp(1 - (sym - 8) / 25, 0, 1);
  sc.stabilite = kind === 'squat' ? vaClamp(1 - (c.tilt - 45) / 25, 0, 1) : vaClamp(1 - (Math.max(c.sagMax, -c.sagMin) - .08) / .2, 0, 1);
  let tot = 0, w = 0; Object.keys(sc).forEach(k => { if (sc[k] != null && W[k]) { tot += W[k] * sc[k]; w += W[k]; } });
  const score = Math.round(w ? tot / w * 100 : 0);
  return { t0: c.t0, tMin: c.tMin, t1: tEnd, min: Math.round(c.min), valid, f, sc, score, d1: +d1.toFixed(2), d2: +d2.toFixed(2), tilt: Math.round(c.tilt), sym: sym == null ? null : Math.round(sym) };
}

// ---------- calibration personnelle : position de départ tenue 2 s, puis 1 répétition lente ----------
function vaCalib(F, topSamples, trialMin) {
  const s = F.seuils, srt = topSamples.slice().sort((a, b) => a - b), top = srt[srt.length >> 1];
  const haut = vaClamp(Math.min(s.haut, top - 12), s.haut - 25, s.haut);
  if (!isFinite(trialMin)) return { haut, basCible: s.basCible, basValide: s.basValide, partial: true };
  // la mobilité réelle assouplit le seuil, jamais au-delà de la borne de sécurité de la fiche
  const basValide = vaClamp(Math.max(s.basValide, trialMin + 12), s.basCible + 5, s.basValideMax), basCible = vaClamp(Math.max(s.basCible, trialMin), s.basCible, basValide - 5);
  return { haut: Math.round(haut), basCible: Math.round(basCible), basValide: Math.round(basValide) };
}

// ---------- conseils : un seul à la fois, le plus important, sans répéter ----------
function vaCoach(F) {
  const C = { said: {}, n: 0, good: 0 }, kind = VA_PTS(F);
  C.onRep = (r) => {
    C.n++; if (!r.f.length) { C.good++; return C.good % 4 === 0 ? { k: 'bien', txt: 'Belle répétition', voix: 'Bien.' } : null; }
    C.good = 0; const top = r.f.slice().sort((a, b) => VA_FAUTES[b].sev - VA_FAUTES[a].sev)[0], FA = VA_FAUTES[top];
    if (FA.sev < 3 && C.said[top] != null && C.n - C.said[top] < 3) return null; // même conseil au plus toutes les 3 répétitions (sauf sécurité)
    C.said[top] = C.n; return { k: top, txt: FA[kind] || FA.txt, voix: FA.voix };
  };
  return C;
}

// ---------- bilan d'une série ----------
function vaSummary(F, reps, cal) {
  const kind = VA_PTS(F), v = reps.filter(r => r.valid), n = reps.length;
  if (!n) return { n: 0, valid: 0, nonValid: 0, reasons: {}, score: 0 };
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, reasons = {};
  reps.filter(r => !r.valid).forEach(r => reasons.amplitude = (reasons.amplitude || 0) + 1);
  const cnt = {}; reps.forEach(r => r.f.forEach(k => cnt[k] = (cnt[k] || 0) + 1));
  const subs = {}; ['amplitude', 'tempo', 'symetrie', 'stabilite'].forEach(k => { const a = reps.map(r => r.sc[k]).filter(x => x != null); if (a.length) subs[k] = avg(a); });
  const fortN = { amplitude: 'Amplitude régulière', tempo: 'Tempo contrôlé', symetrie: 'Bon équilibre gauche / droite', stabilite: kind === 'squat' ? 'Buste stable' : 'Corps bien gainé' };
  const best = Object.entries(subs).sort((a, b) => b[1] - a[1])[0], worstF = Object.entries(cnt).sort((a, b) => VA_FAUTES[b[0]].sev * b[1] - VA_FAUTES[a[0]].sev * a[1])[0];
  const axe = worstF ? (VA_FAUTES[worstF[0]][kind] || VA_FAUTES[worstF[0]].txt) : null;
  return {
    n, valid: v.length, nonValid: n - v.length, reasons, fautes: cnt, subs,
    ampl: Math.round(avg(reps.map(r => r.sc.amplitude)) * 100), d1: +avg(reps.map(r => r.d1)).toFixed(1), d2: +avg(reps.map(r => r.d2)).toFixed(1),
    score: Math.round(avg(reps.map(r => r.score))), fort: best && best[1] >= .7 ? fortN[best[0]] : null,
    axe, prochaine: axe ? axe : 'Garde ce rythme, et ajoute une ou deux répétitions à la prochaine série.', calibre: !!(cal && !cal.partial)
  };
}
