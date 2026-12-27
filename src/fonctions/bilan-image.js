// ---------- v28.0 : fin de séance en images à partager, puis « Suivant » vers le détail ----------
// Tout est dessiné sur le téléphone (canvas) ; rien ne part sans toucher « Partager ». Chaque image a sa propre mise en scène.
// Une image n’existe que si la séance a de quoi la remplir : jamais de chiffre inventé.
let RC = null;
const RCW = 1080, RCH = { story: 1920, post: 1350 };
const RF = (z, b = 700) => `${b} ${z}px -apple-system,BlinkMacSystemFont,"SF Pro Display",Inter,Roboto,sans-serif`, RR = z => `${z}px "Russo One",-apple-system,sans-serif`, RM_ = (z, b = 500) => `${b} ${z}px ui-monospace,Menlo,"Roboto Mono",monospace`;
const rcN = v => String(v).replace(/[\u202f\u00a0]/g, ' ');
// texte qui se réduit pour tenir dans la largeur (jamais sous 60 %), puis se coupe
function rt(g, s, x, y, o = {}) {
  s = rcN(s); const ff = o.f || RF; let z = o.z || 40; g.textAlign = o.a || 'left'; g.font = ff(z, o.b); const m = o.m || 1e9;
  while (g.measureText(s).width > m && z > (o.z || 40) * .6) { z -= 2; g.font = ff(z, o.b); } if (g.measureText(s).width > m) { while (s.length > 3 && g.measureText(s + '…').width > m) s = s.slice(0, -1); s = s.trim() + '…'; }
  g.fillStyle = o.c || '#fff'; g.fillText(s, x, y); return g.measureText(s).width;
}
const rcBar = (g, x, y, w, h, r) => { rr(g, x, y, Math.max(w, 2 * r), h, r); g.fill(); };
// objets connus, poids courants : l’ordre de grandeur est juste, d’où « environ »
const RC_OBJ = [[6000, 'éléphant d’Afrique', 'éléphants d’Afrique'], [1200, 'petite voiture', 'petites voitures'], [500, 'piano à queue', 'pianos à queue'], [180, 'gorille', 'gorilles'], [35, 'sac de ciment', 'sacs de ciment']];
function rcObj(kg) { const o = RC_OBJ.find(x => kg >= x[0] * .95); if (!o) return ''; const n = kg / o[0], v = n >= 3 ? Math.round(n) : Math.max(1, Math.round(n * 2) / 2); return `environ ${String(v).replace('.', ',')} ${v >= 2 ? o[2] : o[1]}`; }
const rcSets = s => doneItems(s).map(it => ({ it, n: mvName(it), Z: setsArr(it).filter(z => z.done && z.w !== 'E') })).filter(x => x.Z.length && !x.it.soin);
// enchaînement : les exercices d’un même superset partagent un numéro de bloc
function rcSteps(s) {
  const w = s.wod && WODS.find(x => x.id === s.wod); if (w) { const A = (w[s.lv || (((S.wods || {})[w.id] || []).at(-1) || {}).lv] || w.rx || []), h = A.find(t => /:\s*$/.test(t)); return { wod: w, h: (h || '').replace(/\s*(de)?\s*:\s*$/, ''), L: A.filter(t => t !== h).map(t => ({ n: t })) }; }
  let b = 0; const all = rcSets(s), L = all.map(({ it, n, Z }, i) => { if (i && !all[i - 1].it.ss) b++; const r = Z.map(z => +z.reps || 0), sec = Z.some(z => z.sec != null); return { n, b, d: `${Z.length} × ${sec ? secTxt(Math.max(...Z.map(z => +z.sec || 0))) : r.every(x => x === r[0]) ? r[0] : Math.min(...r) + '–' + Math.max(...r)}${Z.some(z => +z.kg) ? ' · ' + kgTxt(Math.max(...Z.map(z => +z.kg || 0))) + ' kg' : ''}`, k: Z.length }; });
  L.forEach(x => x.ss = L.filter(y => y.b === x.b).length > 1); const nb = new Set(L.filter(x => x.ss).map(x => x.b)).size; return { L, ss: nb, sets: L.reduce((a, x) => a + x.k, 0) };
}
function rcPhases(s) {
  if (s.prof && s.prof.length > 3) return s.prof; if (s.cardio && s.cardio.length) { const P = s.cardio.flatMap(c => ctPh({ k: c.k, w: c.w / 60, r: (c.r || 0) / 60 })); if (P.length > 3) return P; } return null;
}
const rcSplits = s => (s.splits && s.splits.length ? s.splits : (s.kmt || []).map(x => x.sec)).map(Number).filter(x => x > 60 && x < 3600);
function rcKinds(s, P) {
  const sp = SPORTS[s.sport] || SPORTS.autre, K = [], sets = rcSets(s), vol = volKg(s), kgs = sets.flatMap(x => x.Z).filter(z => +z.kg), st = s.items ? sessStats(s) : null, C = rcSteps(s), D = C.L.length;
  if (P && P.length > 1) K.push(['trace', 'Parcours']); if (rcSplits(s).length >= 3) K.push(['allure', 'Allures']); if (P && +s.deniv >= 50) K.push(['relief', 'Dénivelé']);
  if (vol >= 100) K.push(['tonnes', 'Tonnage']); if (st && st.prs.length) K.push(['record', 'Record']); if (C.wod || D >= 3) K.push(['circuit', C.wod ? 'WOD' : C.ss ? 'Circuit' : 'Enchaînement']);
  if (kgs.length >= 5) K.push(['sommets', 'Sommets']); if (st && Object.keys(rcMus(s)).length >= 2) K.push(['corps', 'Muscles']); if (rcPhases(s)) K.push(['rythme', 'Rythme']); if (vol >= 100 && D >= 2) K.push(['ticket', 'Ticket']);
  if (s.dist && !P && distKm(s) > 0) K.unshift(['distance', 'Distance']); if (K.length < 2 && s.dur) K.push(['temps', sp.nom]); return K;
}
function rcMus(s) { const Z = {}; rcSets(s).forEach(({ it, Z: L }) => { const m = mvById(it.mv); if (!m) return; (m.pk || []).forEach(k => Z[k] = (Z[k] || 0) + L.length); (m.sk || []).forEach(k => Z[k] = (Z[k] || 0) + L.length / 2); }); return Z; }
// ---------- éléments communs ----------
function rcBase(g, H, s, c1, c2, o = {}) {
  const ph = RC && !o.plain ? RC.photo : null; if (ph) { const k = Math.max(RCW / ph.width, H / ph.height), w = ph.width * k, h = ph.height * k; g.drawImage(ph, (RCW - w) / 2, (H - h) / 2, w, h); const G = g.createLinearGradient(0, 0, 0, H); G.addColorStop(0, 'rgba(4,8,14,.72)'); G.addColorStop(.45, 'rgba(4,8,14,.5)'); G.addColorStop(1, 'rgba(4,8,14,.86)'); g.fillStyle = G; g.fillRect(0, 0, RCW, H); }
  else { const G = g.createLinearGradient(0, 0, 0, H); G.addColorStop(0, c1); G.addColorStop(1, c2); g.fillStyle = G; g.fillRect(0, 0, RCW, H); }
  const y = H > 1500 ? 190 : 110, ink = o.ink || '#fff', w = rt(g, 'BOGA', 80, y, { f: RR, z: 40, c: ink }); rt(g, 'TYR', 80 + w, y, { f: RR, z: 40, c: o.ac || rcAc() }); rt(g, fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'long' }), RCW - 80, y, { z: 32, b: 600, a: 'right', c: o.dim || 'rgba(255,255,255,.72)' });
}
function rcFoot(g, H, s, o = {}) {
  const y = H > 1500 ? H - 230 : H - 110, sp = SPORTS[s.sport] || SPORTS.autre, D = [s.dur ? durTxt(s) : '', s.items && rcSets(s).length ? `${rcSets(s).reduce((a, x) => a + x.Z.length, 0)} séries` : '', s.dist && o.dist !== 0 ? rcDist(s) : '', s.rpe ? `effort ${s.rpe}/10` : ''].filter(Boolean).join('  ·  ');
  rt(g, s.nom || sp.nom, 80, y, { z: 50, b: 750, m: RCW - 160, c: o.ink || '#fff' }); rt(g, D, 80, y + 56, { z: 34, b: 600, m: RCW - 160, c: o.dim || 'rgba(255,255,255,.72)' });
}
const rcAc = () => (THEMES[S.theme] || THEMES.vert).ac2 || '#4ade80', rcDist = s => (SPORTS[s.sport] || {}).dist === 'm' ? s.dist + ' m' : fr(+s.dist, 2) + ' km';
const rcBox = H => H > 1500 ? [270, H - 330] : [170, H - 210];
// ---------- les images ----------
const RCD = {
  tonnes(g, H, s) { // le poids total, en très grand, comme gravé dans la fonte
    rcBase(g, H, s, '#0c3a26', '#04110b'); const [T, B] = rcBox(H), v = volKg(s), big = v >= 1000, tall = H > 1500, L = rcSets(s).map(x => [x.n, x.Z.reduce((a, z) => a + (+z.kg || 0) * (+z.reps || 0), 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), n = tall ? 5 : 4, mx = L[0][1];
    let y = T + (tall ? 330 : 240); rt(g, big ? fr(v / 1000, v >= 1e4 ? 1 : 2) : nf(v), 70, y, { f: RR, z: tall ? 380 : 300, m: RCW - 140 }); y += tall ? 100 : 80; rt(g, big ? 'tonnes soulevées' : 'kilos soulevés', 80, y, { z: 64, b: 750, c: rcAc() }); const o = rcObj(v); if (o) rt(g, o, 80, y += 62, { z: 40, b: 600, m: RCW - 160, c: 'rgba(255,255,255,.75)' });
    const y0 = y + (tall ? 130 : 90), h = Math.min(tall ? 140 : 108, (B - y0) / Math.min(n, L.length)); L.slice(0, n).forEach(([t, k], i) => { const yy = y0 + i * h; rt(g, t, 80, yy, { z: 36, b: 650, m: 660 }); rt(g, nf(k) + ' kg', RCW - 80, yy, { z: 36, b: 750, a: 'right' }); g.fillStyle = 'rgba(255,255,255,.14)'; rcBar(g, 80, yy + 20, RCW - 160, 14, 7); g.fillStyle = rcAc(); rcBar(g, 80, yy + 20, (RCW - 160) * k / mx, 14, 7); });
    rcFoot(g, H, s);
  },
  sommets(g, H, s) { // chaque série est un sommet : la séance devient une chaîne de montagnes
    rcBase(g, H, s, '#1c2350', '#d9825b'); const [T, B] = rcBox(H), pts = rcSets(s).flatMap(x => x.Z.filter(z => +z.kg).map(z => ({ n: x.n, kg: +z.kg, r: +z.reps || 0 }))), mx = Math.max(...pts.map(p => p.kg)), top = T + (H > 1500 ? 470 : 330), base = H, n = pts.length, X = i => 60 + (RCW - 120) * (n === 1 ? .5 : i / (n - 1)), hi = pts.findIndex(p => p.kg === mx), Y = p => top + (1 - p.kg / mx) * (B - top) * .72;
    if (!(RC && RC.photo)) { g.fillStyle = 'rgba(255,226,196,.9)'; g.beginPath(); g.arc(X(hi) > 540 ? 250 : 830, top + 60, 92, 0, 7); g.fill(); }
    [[-46, 120, 'rgba(98,79,120,.55)'], [28, 60, 'rgba(56,52,96,.75)'], [0, 0, '#141a38']].forEach(([dx, dy, c], q) => { g.fillStyle = c; g.beginPath(); g.moveTo(-80, base); g.lineTo(-80, B - 60 + (q ? 60 : 0)); pts.forEach((p, i) => { const x = X(i) + dx, y = Y(p) - (q === 2 ? 0 : -dy * .6), nx = pts[i + 1]; g.lineTo(x, q === 2 ? y : y + (i % 3) * 26); if (nx) g.lineTo((X(i) + X(i + 1)) / 2 + dx, Math.max(y, Y(nx) + dy * .6) + (q === 2 ? 90 : 60)); }); g.lineTo(RCW + 80, B); g.lineTo(RCW + 80, base); g.fill(); });
    const sp = n > 1 ? (X(1) - X(0)) / 2 : 60, val = i => i < 0 || i >= n - 1 ? Y(pts[Math.max(0, Math.min(n - 1, i))]) + 150 : Math.max(Y(pts[i]), Y(pts[i + 1])) + 90; g.fillStyle = 'rgba(255,255,255,.92)'; pts.forEach((p, i) => { const x = X(i), y = Y(p), a = i ? .34 : .16, c = i < n - 1 ? .34 : .2, dl = val(i - 1) - y, dr = val(i) - y, sl = i ? sp : 60 + 80, sr = i < n - 1 ? sp : 140; const kl = Math.min(a, 46 / dl), kr = Math.min(c, 46 / dr); g.beginPath(); g.moveTo(x, y); g.lineTo(x + sr * kr, y + dr * kr); g.lineTo(x + sr * kr * .3, y + dr * kr * .72); g.lineTo(x - sl * kl * .25, y + dl * kl * 1.05); g.lineTo(x - sl * kl, y + dl * kl); g.fill(); });
    const x = X(hi), y = Y(pts[hi]); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 96); g.stroke(); g.fillStyle = rcAc(); g.beginPath(); g.moveTo(x, y - 96); g.lineTo(x + 62, y - 74); g.lineTo(x, y - 50); g.fill();
    let yy = T + (H > 1500 ? 120 : 100); rt(g, kgTxt(mx) + ' kg', 80, yy, { f: RR, z: 150, m: 920 }); rt(g, `${pts[hi].n} × ${pts[hi].r}, le sommet du jour`, 80, yy += 64, { z: 40, b: 650, m: 920 }); rt(g, 'Un pic par série, plus haut quand la charge monte', 80, yy + 52, { z: 32, b: 550, m: 920, c: 'rgba(255,255,255,.8)' }); rcFoot(g, H, s, { dim: 'rgba(255,255,255,.8)' });
  },
  ticket(g, H, s) { // le ticket de caisse de la séance
    rcBase(g, H, s, '#23303a', '#161e25', { plain: 1 }); const [T, B] = rcBox(H), L = rcSets(s).map(x => [x.n, x.Z.length, x.Z.reduce((a, z) => a + (+z.kg || 0) * (+z.reps || 0), 0), x.Z.reduce((a, z) => a + (+z.reps || 0), 0)]), n = H > 1500 ? 8 : 5, more = L.length - n, R = more > 0 ? L.slice(0, n - 1) : L, rows = R.length + (more > 0 ? 1 : 0), ph = Math.min(B - T, 610 + rows * 82), x0 = 150, w = RCW - 300, y0 = T + (B - T - ph) / 2, ink = '#1d1d1b';
    g.save(); g.translate(RCW / 2, y0 + ph / 2); g.rotate(-.022); g.translate(-RCW / 2, -(y0 + ph / 2)); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 60; g.shadowOffsetY = 24; g.fillStyle = '#f7f6f2'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + w, y0); g.lineTo(x0 + w, y0 + ph); for (let i = 0; i < 26; i++) g.lineTo(x0 + w - w / 26 * (i + .5), y0 + ph - (i % 2 ? 0 : 20)); g.lineTo(x0, y0 + ph); g.closePath(); g.fill(); g.shadowColor = 'transparent';
    const l = x0 + 56, r = x0 + w - 56, cx = RCW / 2, dash = y => { g.strokeStyle = '#8b8a84'; g.lineWidth = 3; g.setLineDash([10, 9]); g.beginPath(); g.moveTo(l, y); g.lineTo(r, y); g.stroke(); g.setLineDash([]); }; let y = y0 + 96; rt(g, 'BOGATYR', cx, y, { f: RR, z: 60, a: 'center', c: ink }); rt(g, s.nom || 'Séance', cx, y += 50, { f: RM_, z: 32, a: 'center', c: ink, m: r - l }); dash(y += 36); y += 58;
    R.forEach(([t, k, kg, rp]) => { rt(g, `${k} × ${t}`, l, y, { f: RM_, z: 32, m: r - l - 210, c: ink }); rt(g, kg ? nf(kg) + ' kg' : rp ? rp + ' rép.' : '—', r, y, { f: RM_, z: 32, b: 700, a: 'right', c: ink }); y += 82; }); if (more > 0) { rt(g, `+ ${L.length - R.length} autres exercices`, l, y, { f: RM_, z: 32, c: '#5b5a55' }); rt(g, nf(L.slice(R.length).reduce((a, x) => a + x[2], 0)) + ' kg', r, y, { f: RM_, z: 32, b: 700, a: 'right', c: ink }); y += 82; }
    dash(y -= 24); rt(g, 'TOTAL', l, y += 84, { f: RM_, z: 58, b: 800, c: ink }); rt(g, nf(volKg(s)) + ' kg', r, y, { f: RM_, z: 58, b: 800, a: 'right', c: ink }); rt(g, `Temps passé : ${durTxt(s)}`, l, y += 54, { f: RM_, z: 30, c: '#5b5a55' }); rt(g, 'Payé en sueur, ni repris ni échangé', cx, y += 62, { f: RM_, z: 28, a: 'center', c: ink, m: r - l });
    let q = 7; for (let x = l + 60; x < r - 60;) { q = (q * 37 + 11) % 101; const a = 3 + q % 7; g.fillStyle = ink; g.fillRect(x, y + 34, a, 78); x += a + 4 + q % 5; } g.restore();
  },
  corps(g, H, s) { // les muscles du jour s’allument sur la silhouette
    rcBase(g, H, s, '#171b2e', '#070910'); const [T, B] = rcBox(H), Z = rcMus(s), mx = Math.max(...Object.values(Z)), top = Object.entries(Z).sort((a, b) => b[1] - a[1]), tall = H > 1500, hh = tall ? 900 : 640, k = hh / 220, y0 = T + (tall ? 10 : 0), ac = rcAc();
    ['f', 'b'].forEach((side, i) => { g.save(); g.translate(RCW / 2 + (i ? 1 : -1) * 235 - 50 * k, y0); g.scale(k, k); BODY_DATA[side].forEach(([z, P]) => { const v = z ? Math.max(0, ...z.split('|').map(q => Z[q] || 0)) : 0; P.forEach(pt => { const p = new Path2D(smoothPath(pt)); g.globalAlpha = 1; g.fillStyle = z ? '#2c3350' : '#1f2540'; g.fill(p); if (v) { g.globalAlpha = .35 + .65 * v / mx; g.fillStyle = ac; g.fill(p); } }); }); g.restore(); }); g.globalAlpha = 1;
    let y = y0 + hh + (tall ? 90 : 60); const n = tall ? 4 : 3; rt(g, top.slice(0, 2).map(x => ZN[x[0]]).join(' et '), 80, y, { f: RR, z: 72, m: 920 }); top.slice(0, n).forEach(([z, v], i) => { const yy = y + 66 + i * (tall ? 66 : 50); rt(g, ZN[z], 80, yy, { z: 36, b: 600, m: 400 }); g.fillStyle = 'rgba(255,255,255,.14)'; rcBar(g, 500, yy - 20, 360, 14, 7); g.fillStyle = ac; rcBar(g, 500, yy - 20, 360 * v / mx, 14, 7); rt(g, fr(v, v % 1 ? 1 : 0), RCW - 80, yy, { z: 36, b: 750, a: 'right' }); }); if (tall) rt(g, 'Séries par muscle (muscles secondaires comptés pour moitié)', 80, y + 66 + n * 66, { z: 28, b: 550, c: 'rgba(255,255,255,.65)', m: 920 }); rcFoot(g, H, s);
  },
  circuit(g, H, s) { // un tracé de circuit : chaque poste est une étape de la piste
    rcBase(g, H, s, '#3a1d12', '#0d0705'); const [T, B] = rcBox(H), C = rcSteps(s), r = C.wod ? ((S.wods || {})[C.wod.id] || []).at(-1) : null, big = C.wod ? (r ? wodRes(C.wod, r).split(' · ')[0] : C.wod.n) : C.ss === 1 ? `${Math.max(...C.L.filter(x => x.ss).map(x => x.k))} tours` : C.ss ? `${C.ss} supersets` : `${C.L.length} étapes`, or = '#ff8a4c';
    rt(g, big, 80, T + 120, { f: RR, z: 140, m: 920 }); rt(g, C.wod ? `WOD ${C.wod.n}${C.h ? ', ' + C.h : ''}` : `${C.L.length} exercices, ${C.sets} séries`, 80, T + 182, { z: 40, b: 650, m: 920, c: or });
    const y0 = T + 300, max = Math.max(3, Math.floor((B - 100 - y0) / 142) + 1), M = C.L.length - max, L = M > 0 ? [...C.L.slice(0, max - 1), { n: `+ ${M + 1} autres étapes`, d: '' }] : C.L, st = L.length > 1 ? Math.min(L.length < 4 ? 420 : 300, (B - 100 - y0) / (L.length - 1)) : 0, X = i => i % 2 ? RCW - 170 : 170, Y = i => y0 + i * st;
    const path = () => { g.beginPath(); L.forEach((_, i) => { if (!i) g.moveTo(X(0), Y(0)); else { const m = (Y(i - 1) + Y(i)) / 2; g.bezierCurveTo(X(i - 1), m + 10, X(i - 1), m, (X(i - 1) + X(i)) / 2, m); g.bezierCurveTo(X(i), m, X(i), m - 10, X(i), Y(i)); } }); }; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 44; path(); g.stroke(); g.strokeStyle = or; g.lineWidth = 5; g.setLineDash([22, 20]); path(); g.stroke(); g.setLineDash([]);
    L.forEach((e, i) => { const x = X(i), y = Y(i), rt_ = i % 2; g.beginPath(); g.arc(x, y, 42, 0, 7); g.fillStyle = e.ss ? or : '#fff'; g.fill(); rt(g, String(i + 1), x, y + 15, { f: RR, z: 42, a: 'center', c: '#1c0d07' }); const tx = rt_ ? x - 72 : x + 72, a = rt_ ? 'right' : 'left'; rt(g, e.n, tx, y + (e.d ? -2 : 14), { z: 40, b: 750, a, m: 640 }); if (e.d) rt(g, e.d, tx, y + 40, { z: 32, b: 600, a, m: 640, c: 'rgba(255,255,255,.78)' }); }); rcFoot(g, H, s);
  },
  trace(g, H, s, P) { // le parcours seul, comme une œuvre : aucune carte, départ et arrivée cachés par défaut
    rcBase(g, H, s, '#0a2430', '#040b10'); const [T, B] = rcBox(H), tall = H > 1500; let Q = P; if (RC && RC.hide) Q = rcTrim(P); if (!(RC && RC.photo)) { g.strokeStyle = 'rgba(125,211,252,.07)'; g.lineWidth = 3; for (let i = 0; i < 16; i++) { g.beginPath(); for (let a = 0; a <= 64; a++) { const t = a / 64 * Math.PI * 2, rr_ = 90 + i * 74 + Math.sin(t * 3 + i * .35) * 34 + Math.cos(t * 2 - i * .2) * 40; g.lineTo(760 + Math.cos(t) * rr_, T + 380 + Math.sin(t) * rr_ * .8); } g.stroke(); } }
    const la = Q.map(p => p[0]), lo = Q.map(p => p[1]), a0 = Math.min(...la), a1 = Math.max(...la), o0 = Math.min(...lo), o1 = Math.max(...lo), k = Math.cos(a0 * Math.PI / 180), ww = Math.max((o1 - o0) * k, 1e-5), hh = Math.max(a1 - a0, 1e-5), bt = B - (tall ? 420 : 300), bh = bt - T - 40, sc = Math.min((RCW - 240) / ww, bh / hh), ox = (RCW - ww * sc) / 2, oy = T + 20 + (bh - hh * sc) / 2, X = p => ox + (p[1] - o0) * k * sc, Y = p => oy + (a1 - p[0]) * sc;
    g.lineJoin = g.lineCap = 'round'; const line = () => { g.beginPath(); Q.forEach((p, i) => i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p))); }; g.strokeStyle = 'rgba(56,189,248,.2)'; g.lineWidth = 38; line(); g.stroke(); const G = g.createLinearGradient(ox, oy + hh * sc, ox + ww * sc, oy); G.addColorStop(0, '#38bdf8'); G.addColorStop(1, rcAc()); g.strokeStyle = G; g.lineWidth = 14; line(); g.stroke();
    if (!(RC && RC.hide)) [[Q[0], '#fff'], [Q.at(-1), '#fbbf24']].forEach(([p, c]) => { g.beginPath(); g.arc(X(p), Y(p), 20, 0, 7); g.fillStyle = '#04141c'; g.fill(); g.beginPath(); g.arc(X(p), Y(p), 13, 0, 7); g.fillStyle = c; g.fill(); });
    const y = B - (tall ? 190 : 120); rt(g, rcDist(s), 70, y, { f: RR, z: tall ? 190 : 150, m: 940 }); rcStats(g, s, y + (tall ? 110 : 84)); rcFoot(g, H, s, { dist: 0 });
  },
  allure(g, H, s) { // une barre par kilomètre : plus haute = plus rapide
    rcBase(g, H, s, '#4a1420', '#12060a'); const [T, B] = rcBox(H), L = rcSplits(s), n = L.length, f = Math.min(...L), l = Math.max(...L), hi = L.indexOf(f), top = T + 420, bot = B - 90, bw = (RCW - 160) / n, w = Math.min(90, bw * .7), mn = s.dist && (s.sec || s.dur) ? (+s.sec || s.dur * 60) / s.dist : L.reduce((a, x) => a + x, 0) / n; rt(g, pace(mn / 60), 70, T + 170, { f: RR, z: 220, m: 700 }); rt(g, 'par km en moyenne', 80, T + 240, { z: 48, b: 700, c: '#fda4af' }); rt(g, `Kilomètre le plus rapide : le ${hi + 1}${hi ? 'e' : 'er'}, en ${pace(f / 60)}`, 80, T + 300, { z: 38, b: 600, m: 920 });
    L.forEach((v, i) => { const h = (bot - top) * (.28 + .72 * (l > f ? (l - v) / (l - f) : 1)), x = 80 + i * bw + (bw - w) / 2; g.fillStyle = i === hi ? '#fff' : 'rgba(253,164,175,.55)'; rcBar(g, x, bot - h, w, h, Math.min(14, w / 2)); if (n <= 12) { rt(g, pace(v / 60), x + w / 2, bot - h - 18, { z: 28, b: 700, a: 'center', c: i === hi ? '#fff' : 'rgba(255,255,255,.75)' }); } if (n <= 12 || !(i % 5) || i === n - 1) rt(g, String(i + 1), x + w / 2, bot + 44, { z: 28, b: 600, a: 'center', c: 'rgba(255,255,255,.7)' }); }); rcFoot(g, H, s);
  },
  relief(g, H, s, P) { // le vrai profil d’altitude, en montagne
    rcBase(g, H, s, '#123a5a', '#e9b48a'); const st = trkStats(P), A = st.alt.map((v, i) => [st.d[i], v]).filter(x => x[1] != null), [T, B] = rcBox(H); if (A.length < 2) return rcFoot(g, H, s); const mn = Math.min(...A.map(x => x[1])), mx = Math.max(...A.map(x => x[1])), top = T + 460, X = d => d / st.dist * RCW, Y = v => B - 60 - (v - mn) / Math.max(20, mx - mn) * (B - 60 - top), hi = A.find(x => x[1] === mx);
    [[70, 'rgba(60,72,110,.45)'], [0, '#10202f']].forEach(([dy, c]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); A.forEach(([d, v]) => g.lineTo(dy ? RCW - X(d) : X(d), Y(v) + dy)); g.lineTo(RCW, H); g.fill(); }); g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); A.forEach(([d, v], i) => i ? g.lineTo(X(d), Y(v)) : g.moveTo(X(d), Y(v))); g.stroke(); const hx = Math.min(RCW - 150, Math.max(150, X(hi[0]))); rt(g, Math.round(mx) + ' m', hx, Y(mx) - 34, { z: 40, b: 750, a: 'center' });
    rt(g, '+' + Math.round(+s.deniv) + ' m', 70, T + 170, { f: RR, z: 210, m: 940 }); rt(g, `de montée sur ${rcDist(s)}`, 80, T + 240, { z: 46, b: 650 }); rcFoot(g, H, s, { dim: 'rgba(255,255,255,.8)' });
  },
  rythme(g, H, s) { // l’horloge de la séance : longs rayons = effort, courts = récupération
    rcBase(g, H, s, '#2a1746', '#0a0614'); const ph = rcPhases(s), tot = ph.reduce((a, p) => a + (+p[1] || 0), 0), [T, B] = rcBox(H), tall = H > 1500, cx = RCW / 2, R = tall ? 440 : 360, cy = T + R + 20, r0 = R * .5; let t = 0; const eff = ph.filter(p => p[0] === 'w' || p[0] === 'x');
    ph.forEach(([k, d]) => { const a0 = t / tot * Math.PI * 2 - Math.PI / 2, a1 = (t + +d) / tot * Math.PI * 2 - Math.PI / 2, gp = Math.min(.018, (a1 - a0) * .2), r1 = r0 + (R - r0) * (PROF_H[k] || .5); t += +d; if (k === 'gap') return; g.beginPath(); g.arc(cx, cy, r1, a0 + gp, a1 - gp); g.arc(cx, cy, r0, a1 - gp, a0 + gp, true); g.closePath(); g.fillStyle = k === 'w' || k === 'x' ? '#c4a1ff' : 'rgba(196,161,255,.32)'; g.fill(); });
    rt(g, String(eff.length), cx, cy + 40, { f: RR, z: 170, a: 'center' }); rt(g, 'efforts', cx, cy + 96, { z: 42, b: 650, a: 'center', c: '#c4a1ff' }); const y = cy + R + (tall ? 150 : 110); rt(g, `${durTxt({ secR: 0, dur: Math.round(eff.reduce((a, p) => a + +p[1], 0) / 60) || 1 })} d’effort`, cx, y, { f: RR, z: 76, a: 'center' }); rt(g, `sur ${hmin(Math.max(1, Math.round(tot / 60)))}, récupérations comprises`, cx, y + 58, { z: 38, b: 600, a: 'center', c: 'rgba(255,255,255,.78)' }); rcFoot(g, H, s);
  },
  record(g, H, s) { // la plaque dorée
    rcBase(g, H, s, '#4a3405', '#120c02', { ac: '#fbbf24' }); const [T, B] = rcBox(H), prs = sessStats(s).prs, M = {}; prs.forEach(p => { const i = p.indexOf(' : '), k = p.slice(0, i); (M[k] = M[k] || []).push(p.slice(i + 3)); }); const R = Object.entries(M).map(([k, L]) => [k, L[0]]), tall = H > 1500, n = tall ? 4 : 3, cx = RCW / 2, cy = T + (tall ? 250 : 215), r = tall ? 210 : 140;
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, q = r + 30 + (i % 2 ? 26 : 60); g.strokeStyle = 'rgba(251,191,36,.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx + Math.cos(a) * (r + 18), cy + Math.sin(a) * (r + 18)); g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); g.stroke(); } g.beginPath(); g.arc(cx, cy, r, 0, 7); const G = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); G.addColorStop(0, '#fde68a'); G.addColorStop(.5, '#f5b821'); G.addColorStop(1, '#b7791f'); g.fillStyle = G; g.fill(); rt(g, String(prs.length), cx, cy + (tall ? 40 : 26), { f: RR, z: tall ? 190 : 140, a: 'center', c: '#2b1c00' }); rt(g, prs.length > 1 ? 'records' : 'record', cx, cy + (tall ? 100 : 74), { z: tall ? 48 : 40, b: 800, a: 'center', c: '#2b1c00' });
    const y0 = cy + r + (tall ? 190 : 140), h = Math.min(150, (B - y0) / Math.max(1, Math.min(n, R.length) - .4)); R.slice(0, n).forEach(([t, d], i) => { rt(g, t, 80, y0 + i * h, { z: 48, b: 750, m: 920 }); rt(g, d, 80, y0 + i * h + 52, { z: 38, b: 600, m: 920, c: '#fcd34d' }); }); if (R.length > n) rt(g, `sur ${R.length} exercices`, RCW - 80, y0 - 70, { z: 32, b: 600, a: 'right', c: '#fcd34d' }); rcFoot(g, H, s);
  },
  distance(g, H, s) { rcRings(g, H, s, rcDist(s).split(' ')[0], (SPORTS[s.sport] || {}).dist === 'm' ? 'mètres' : 'kilomètres', '#0b3350', '#040d15', '#7dd3fc'); },
  temps(g, H, s) { rcRings(g, H, s, durTxt(s), (SPORTS[s.sport] || SPORTS.autre).nom, '#123d3a', '#051110', '#5eead4'); },
};
// un anneau par tranche de 10 minutes
function rcRings(g, H, s, big, lab, c1, c2, c) {
  rcBase(g, H, s, c1, c2); const [T, B] = rcBox(H), cx = RCW / 2, cy = (T + B) / 2 - 60, full = (+s.dur || 0) / 10, n = Math.max(1, Math.min(9, Math.ceil(full)));
  g.lineCap = 'round'; for (let i = 0; i < n; i++) { const r = 250 + i * 34; g.lineWidth = 16; g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.strokeStyle = chA(c, 1 - i * .08); g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(.9999, Math.max(.02, full - i))); g.stroke(); }
  rt(g, big, cx, cy + 40, { f: RR, z: 150, a: 'center', m: 420 }); rt(g, lab, cx, cy + 104, { z: 42, b: 650, a: 'center', c, m: 400 }); if (s.dist && (SPORTS[s.sport] || {}).dist !== 'm') rcStats(g, s, B - 110); rcFoot(g, H, s, { dist: 0 });
}
function rcStats(g, s, y) {
  const sp = SPORTS[s.sport] || {}, L = [s.dur ? [durTxt(s), 'durée'] : 0, s.dist && s.dur && sp.dist !== 'm' ? (s.sport === 'velo' ? [fr(s.dist / (s.dur / 60), 1) + ' km/h', 'vitesse'] : [pace((s.sec ? s.sec / 60 : s.dur) / s.dist), 'allure par km']) : 0, +s.deniv ? ['+' + Math.round(s.deniv) + ' m', 'dénivelé'] : 0].filter(Boolean);
  L.forEach(([v, l], i) => { const x = 80 + i * 320; rt(g, v, x, y, { z: 54, b: 750, m: 300 }); rt(g, l, x, y + 42, { z: 30, b: 600, m: 300, c: 'rgba(255,255,255,.72)' }); });
}
// cache les 200 premiers et derniers mètres : personne ne devine d’où tu pars
function rcTrim(P, m = 200) { const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + hav2(P[i - 1], P[i])); const D = d.at(-1), c = Math.min(m, D * .2), Q = P.filter((_, i) => d[i] >= c && d[i] <= D - c); return Q.length > 1 ? Q : P; }
// ---------- l’écran ----------
function rcDraw(c, k, sc) { const H = RCH[RC.fmt], g = c.getContext('2d'); c.width = RCW * sc; c.height = H * sc; g.setTransform(sc, 0, 0, sc, 0, 0); try { RCD[k](g, H, RC.s, RC.P); } catch (e) { console.error('bilan', k, e); } }
async function recapOpen(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; const P = s.trk ? await trkGet(id) : null, K = rcKinds(s, P); if (!K.length) return openSession(id);
  try { await Promise.race([document.fonts.load('40px "Russo One"'), new Promise(r => setTimeout(r, 1200))]); } catch (e) { /* police du système */ }
  recapClose(); closeSheet(); RC = { s, P, K, i: 0, fmt: S.rcFmt === 'post' ? 'post' : 'story', hide: 1, photo: null };
  const d = document.createElement('div'); d.id = 'rcp'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Séance à partager'); document.body.appendChild(d); document.body.style.overflow = 'hidden'; rcRender();
}
function recapClose() { const e = $('#rcp'); if (e) { e.remove(); document.body.style.overflow = ''; } RC = null; }
function recapNext() { const id = RC && RC.s.id; recapClose(); if (id) openSession(id); }
// après l’enregistrement : attend que l’écran soit libre (retour au calme, question, niveau gagné)
function recapSoon(id, n = 0) {
  clearTimeout(recapSoon.t); recapSoon.t = setTimeout(() => { const s = S.sessions.find(x => x.id === id); if (!s || s.mini || n > 1500) return; if (document.querySelector('#sheetBg,#askBg,#zen,#live,#guide,#gps,#wodT,.rankup,.bog-splash')) return recapSoon(id, n + 1); recapOpen(id); }, n ? 400 : 700);
}
function rcRender() {
  const { K, fmt, i } = RC, tr = K[i][0] === 'trace';
  $('#rcp').innerHTML = `<div class="rc-h"><button class="rc-x" onclick="recapClose()" aria-label="Fermer">${ic('x')}</button><b>Ta séance</b><span class="mu small" id="rcN">${i + 1} sur ${K.length}</span></div>
    <div class="rc-tabs" id="rcT" role="tablist">${K.map(([, n], j) => `<button role="tab" class="${j === i ? 'on' : ''}" aria-selected="${j === i}" onclick="rcTo(${j})">${esc(n)}</button>`).join('')}</div>
    <div class="rc-car ${fmt}" id="rcC">${K.map(([k, n]) => `<div class="rc-s"><canvas data-k="${k}" role="img" aria-label="${esc(n)} : ${esc(RC.s.nom || '')}"></canvas></div>`).join('')}</div>
    <div class="rc-o"><button class="chip" onclick="rcFmt()">${fmt === 'story' ? 'Format story' : 'Format publication'}</button><label class="chip ${RC.photo ? 'on' : ''}">${RC.photo ? 'Changer la photo' : 'Ajouter ma photo'}<input type="file" accept="image/*" onchange="rcPhoto(this)" hidden></label>${RC.photo ? '<button class="chip" onclick="rcPhoto(null)">Sans photo</button>' : ''}<button class="chip ${RC.hide ? 'on' : ''}" id="rcHide" ${tr ? '' : 'hidden'} aria-pressed="${!!RC.hide}" onclick="RC.hide=RC.hide?0:1;rcRender()">Départ et arrivée ${RC.hide ? 'cachés' : 'visibles'}</button></div>
    <div class="rc-b"><button class="btn" onclick="recapNext()">Suivant : le détail</button><button class="btn pri" onclick="rcShare()">Partager</button></div>`;
  const C = $('#rcC'); C.scrollLeft = C.clientWidth * i; C.addEventListener('scroll', () => { const j = Math.max(0, Math.min(K.length - 1, Math.round(C.scrollLeft / C.clientWidth))); if (RC && j !== RC.i) { RC.i = j; haptic(5); rcPaint(); } }, { passive: true }); rcPaint();
}
// seules l’image affichée et ses voisines restent en mémoire ; l’image à partager est préparée à l’avance (iPhone exige un partage immédiat)
function rcPaint() {
  const { K, i } = RC; $('#rcN').textContent = `${i + 1} sur ${K.length}`; $$('#rcT button').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-selected', j === i); if (j === i) { const T = $('#rcT'); T.scrollTo({ left: b.offsetLeft - T.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); } }); const h = $('#rcHide'); if (h) h.hidden = K[i][0] !== 'trace';
  $$('#rcC canvas').forEach((c, j) => { if (Math.abs(j - i) > 1) { c.width = c.height = 1; delete c.dataset.d; } else if (!c.dataset.d) { c.dataset.d = 1; rcDraw(c, K[j][0], .6); } }); RC.file = null; clearTimeout(rcPaint.t); rcPaint.t = setTimeout(rcFile, 350);
}
async function rcFile() { if (!RC) return null; const R = RC, i = R.i, c = document.createElement('canvas'); rcDraw(c, R.K[i][0], 1); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); c.width = c.height = 1; if (!b || RC !== R || R.i !== i) return null; return R.file = new File([b], `bogatyr-${R.s.date}-${R.K[i][0]}.jpg`, { type: 'image/jpeg' }); }
async function rcShare() { if (!RC) return; const f = RC.file || await rcFile(); if (f) sendShare({ file: f }); else toast('Image pas encore prête, réessaie'); }
function rcTo(j) { const C = $('#rcC'); C.scrollTo({ left: C.clientWidth * j, behavior: reduced() ? 'auto' : 'smooth' }); }
function rcFmt() { RC.fmt = RC.fmt === 'story' ? 'post' : 'story'; S.rcFmt = RC.fmt; save(); rcRender(); }
function rcPhoto(inp) {
  if (!inp) { RC.photo = null; return rcRender(); } const f = inp.files && inp.files[0]; if (!f) return; const u = URL.createObjectURL(f), im = new Image();
  im.onload = () => { const k = Math.min(1, 1920 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); if (RC) { RC.photo = c; rcRender(); } }; im.onerror = () => { URL.revokeObjectURL(u); toast('Photo illisible : choisis-en une autre'); }; im.src = u;
}
function shareImage(id) { closeSheet(); recapOpen(id); }
