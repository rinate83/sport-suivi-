// ===================== v36.4 : MES MOUVEMENTS EN OCTOGONE =====================
// Demandé par Nat (31/12/2026) : un seul dessin qui montre au moins 8 mouvements à la fois, en haut de Suivi › Aperçu (à partir de 3 mouvements notés).
// Une pointe = un mouvement. Du centre au bord : débutant, intermédiaire, confirmé, selon les barèmes déjà utilisés par les tests (RM_BW, TESTS), donc le poids, l’âge et le sexe.
// Rien d’inventé : meilleure série des 60 derniers jours (sinon des 150), test de force et test de capacités compris. Jamais fait = pas de point. Séries en tempo et sans tempo jamais mélangées.
// [nom, exercices du même geste], dans l’ordre du tour : épaules en haut à droite, jambes en bas, dos à gauche
const OC_F = { epaules: ['Épaules', ['dm', 'dmassis', 'dmh']], couche: ['Couché', ['dc', 'dcincl', 'dch', 'dih']], pompes: ['Pompes', ['pompe']], curl: ['Curl', ['curl']], squat: ['Squat', ['squat', 'squatfront', 'goblet', 'squath']], presse: ['Presse', ['presse']], fentes: ['Fentes', ['fentes']], hip: ['Hip thrust', ['hipthrust', 'pontbarre']], terre: ['Terre', ['sdt', 'sdtr']], gainage: ['Gainage', ['gainage']], rowing: ['Rowing', ['rowb', 'rowh']], tractions: ['Tractions', ['tractions', 'tracsup']] };
const OC_D = ['squat', 'couche', 'terre', 'tractions', 'epaules', 'rowing', 'hip', 'pompes'], OC_BAS = ['squat', 'presse', 'fentes', 'hip', 'terre']; // complètent quand il manque des mouvements ; bas du corps (barème femme)
const OC_T = { pompe: 'pompes', tractions: 'tractions', tracsup: 'tractions', gainage: 'gainage' }; // au poids du corps : barème du test de capacités
// ce que vaut une série : maximum estimé en kg, répétitions (tractions lestées ramenées au poids du corps) ou secondes
function ocVal(it, z, bw) {
  const t = OC_T[it.mv], r = +z.reps || 0; if (t === 'gainage') return +z.sec || 0; if (t === 'tractions' && r && +z.kg > 0) return bw ? 30 * ((bw + +z.kg) / bw * (1 + r / 30) - 1) : r;
  return t ? r : +z.kg && r ? e1rm(+z.kg, r) / (setSlow(it, z) ? tpFac(it.tempo) : 1) : 0;
}
// tout ce qui a été fait : { exercice: [[jours, valeur, en tempo]] }
function ocData() {
  const H = {}, bw = bodyKg(), put = (mv, d, v, l) => { const j = daysSince(d); if (v > 0 && j >= 0 && j <= 150) (H[mv] = H[mv] || []).push([j, v, l]); }, ok = new Set(Object.values(OC_F).flatMap(f => f[1]));
  S.sessions.forEach(s => (s.items || []).forEach(it => { if (!ok.has(it.mv)) return; const b = [0, 0]; (it.sets || []).filter(tpW).forEach(z => { const l = +setSlow(it, z); b[l] = Math.max(b[l], ocVal(it, z, bw)); }); b.forEach((v, l) => put(it.mv, s.date, v, l)); }));
  (S.tmods || []).filter(m => m.k === 'force').forEach(m => Object.entries(m.res || {}).forEach(([mv, x]) => ok.has(mv) && put(mv, m.date, x.e1, 0))); (S.tests || []).forEach(t => [['pompes', 'pompe'], ['tractions', 'tractions'], ['gainage', 'gainage']].forEach(([k, mv]) => t.res && put(mv, t.date, +t.res[k], 0)));
  return H;
}
function ocTh(mv, bas) {
  const f = S.profile.sexe === 'f', a = TM_AGE(), t = OC_T[mv], bw = bodyKg(); if (t) return TESTS.find(x => x.id === t)[f ? 'f' : 'h'].slice(1).map(v => t === 'tractions' ? v : v * (1 - .08 * a));
  return bw ? RM_BW[mv].map(v => v * bw * (f ? bas ? .75 : .6 : 1) * (1 - .06 * a)) : null;
}
// place sur la pointe : un tiers par niveau
const ocLv = (v, [d, i, c]) => v < d ? v / d / 3 : v < i ? (1 + (v - d) / (i - d)) / 3 : Math.min(1, (2 + (v - i) / (c - i)) / 3);
function ocAxes() {
  const H = ocData(), old = Math.max(0, ...Object.values(H).flat().map(p => p[0])), per = old >= 84 ? 84 : 28, mx = (P, a, b) => Math.max(0, ...P.filter(p => p[0] >= a && p[0] <= b).map(p => p[1]));
  const A = Object.entries(OC_F).map(([k, [nom, M]], o) => {
    const L = M.filter(mv => H[mv]).map(mv => { const n = H[mv].length, th = ocTh(mv, OC_BAS.includes(k)), P0 = H[mv].filter(p => !p[2]), P = P0.length ? P0 : H[mv], v = mx(P, 0, 60) || mx(P, 0, 150), a = mx(P, per, per + 60); return { mv, n, v, a, lv: th ? ocLv(v, th) : null, la: th && a ? ocLv(a, th) : null }; });
    const b = L.sort((x, y) => (y.lv ?? 0) - (x.lv ?? 0) || y.n - x.n)[0]; return { k, o, nom, mv: M[0], v: 0, n: 0, lv: null, la: null, ...b, tot: L.reduce((s, x) => s + x.n, 0) };
  });
  const T = A.filter(a => a.v).sort((x, y) => y.tot - x.tot || x.o - y.o).slice(0, 8); for (const k of OC_D) { const a = A.find(x => x.k === k); if (T.length < 8 && !T.includes(a)) T.push(a); }
  return { per, A: T.sort((x, y) => x.o - y.o) };
}
const ocTx = a => !a.v ? 'pas encore' : a.mv === 'gainage' ? secTxt(Math.round(a.v)) : OC_T[a.mv] ? Math.floor(a.v + .01) + ' rép.' : nFr(Math.round(a.v)) + ' kg';
const ocNiv = lv => lv >= .995 ? fem('Confirmé') : lv >= 2 / 3 ? 'Intermédiaire' : lv >= 1 / 3 ? fem('Débutant') : 'début';
function octo() {
  const { per, A } = ocAxes(); if (A.filter(a => a.v).length < 3) return '';
  const R = 102, pt = (i, r) => { const t = (22.5 + 45 * i) * Math.PI / 180; return [160 + R * r * Math.sin(t), 148 - R * r * Math.cos(t)].map(v => v.toFixed(1)); }, ring = L => 'M' + L.map((r, i) => pt(i, r).join(' ')).join('L') + 'Z', B = A.filter(a => a.lv != null), d = B.length > 2 ? ring(A.map(a => a.lv || 0)) : '';
  const g = B.filter(a => a.a && a.v > a.a * 1.02).sort((x, y) => y.v / y.a - x.v / x.a)[0], up = stuckLifts().slice(0, 2).length, sub = g ? `${g.nom} : +${Math.round((g.v / g.a - 1) * 100)} % en ${per / 7} semaines` : up ? `${csNb(up, 'charges')} à monter` : 'ce qui monte, ce qui stagne';
  return `<section class="oc"><button class="oc-t" onclick="${suGo('prog')}"><span><b>Mes progrès</b><small>${sub}</small></span>${ic('right')}</button>
    <div class="oc-g"><svg viewBox="0 0 320 296" aria-hidden="true"><defs><linearGradient id="ocN" gradientUnits="userSpaceOnUse" x1="70" y1="48" x2="250" y2="248"><stop stop-color="#5cf2ff"/><stop offset="1" stop-color="#d36bff"/></linearGradient></defs><path class="oc-r" d="${[1, 2].map(k => ring(A.map(() => k / 3))).join('') + A.map((_, i) => `M160 148L${pt(i, 1).join(' ')}`).join('')}"/><path class="oc-b" d="${ring(A.map(() => 1))}"/>
      <g class="oc-s" data-d="${d}">${d ? `<path class="oc-n1" d="${d}"/><path class="oc-n2" d="${d}"/><path class="oc-f" d="${d}"/>` : ''}${A.map((a, i) => (a.la != null && Math.abs(a.la - a.lv) > .03 ? `<circle class="oc-a" r="4" cx="${pt(i, a.la)[0]}" cy="${pt(i, a.la)[1]}"/>` : '') + (a.lv != null ? `<circle class="oc-p" r="4.6" cx="${pt(i, a.lv)[0]}" cy="${pt(i, a.lv)[1]}"/>` : '')).join('')}</g></svg>
      ${A.map((a, i) => `<button class="oc-l oc-${i}${a.v ? '' : ' no'}" onclick="openMv('${a.mv}')" aria-label="${esc(mvName({ mv: a.mv }))} : ${ocTx(a)}${a.lv != null ? ', niveau ' + ocNiv(a.lv).toLowerCase() : ''}"><b>${a.nom}</b><span>${ocTx(a)}</span></button>`).join('')}</div>
    ${bodyKg() ? `<p class="oc-k">${A.some(a => a.la != null && Math.abs(a.la - a.lv) > .03) ? `<i></i>il y a ${per / 7} semaines<br>` : ''}Les 3 lignes : niveaux débutant, intermédiaire et confirmé pour ton poids et ton âge. Charges : ton maximum estimé.</p>` : `<p class="oc-k">Ton poids sert à situer tes charges.</p><button class="btn pri w" onclick="mesStart()">Noter mon poids</button>`}</section>`;
}
// la forme s’ouvre une fois, puis seulement si un chiffre change
function ocInit() { const g = $('#view .oc-s'); if (g && g.dataset.d && mvFrom('octo', g.dataset.d, g) != null) mvAnim(g, [{ transform: 'scale(.35)', opacity: .5 }, { transform: 'none', opacity: 1 }], 700); }
