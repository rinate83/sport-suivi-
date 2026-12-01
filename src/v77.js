// ===================== v7.6 — Relief sur la carte, altitude précise, indicateurs GPS personnalisables =====================

// ---------- Relief : ombrage + courbes de niveau (données d’altitude libres, sans clé) ----------
const DEM_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', DEM_ATTR = 'Relief © Mapzen / AWS Terrain Tiles';
const reliefOn = () => S.mapRelief !== false;
function demSrc() {
  if (window.__demSrc || !window.mlcontour || !window.maplibregl) return window.__demSrc || null;
  try { const d = new mlcontour.DemSource({ url: DEM_URL, encoding: 'terrarium', maxzoom: 13, worker: true }); d.setupMaplibre(maplibregl); window.__demSrc = d; } catch (e) { window.__demSrc = null; }
  return window.__demSrc;
}
function reliefAdd(m) {
  if (m.getSource('dem')) return; const d = demSrc(), L = m.getStyle().layers || [], vis = reliefOn() ? 'visible' : 'none';
  const firstLine = (L.find(l => l.type === 'line') || {}).id, firstSym = (L.find(l => l.type === 'symbol') || {}).id;
  m.addSource('dem', { type: 'raster-dem', encoding: 'terrarium', tiles: [d ? d.sharedDemProtocolUrl : DEM_URL], tileSize: 256, maxzoom: 13, attribution: DEM_ATTR });
  m.addLayer({ id: 'relief', type: 'hillshade', source: 'dem', layout: { visibility: vis }, paint: { 'hillshade-exaggeration': .45, 'hillshade-shadow-color': '#000000', 'hillshade-highlight-color': 'rgba(255,255,255,.18)', 'hillshade-accent-color': '#000000' } }, firstLine);
  if (!d) return;
  m.once('idle', () => { try { if (m.getSource('contours')) return; const L2 = m.getStyle().layers || [], firstSym = (L2.find(l => l.type === 'symbol') || {}).id, tf = ((L2.find(l => l.type === 'symbol' && l.layout && l.layout['text-font']) || {}).layout || {})['text-font'] || ['Noto Sans Regular'], vis = reliefOn() ? 'visible' : 'none'; // courbes ajoutées une fois la carte prête (sinon tuiles vides)
    m.addSource('contours', { type: 'vector', maxzoom: 15, tiles: [d.contourProtocolUrl({ multiplier: 1, thresholds: { 11: [100, 500], 12: [50, 250], 13: [20, 100], 14: [10, 50], 15: [5, 25] }, elevationKey: 'ele', levelKey: 'level', contourLayer: 'contours' })] });
    m.addLayer({ id: 'courbes', type: 'line', source: 'contours', 'source-layer': 'contours', layout: { visibility: vis, 'line-join': 'round' }, paint: { 'line-color': 'rgba(214,180,120,.55)', 'line-width': ['match', ['get', 'level'], 1, 1.1, .5] } }, firstSym);
    m.addLayer({ id: 'courbes-txt', type: 'symbol', source: 'contours', 'source-layer': 'contours', filter: ['>', ['get', 'level'], 0], layout: { visibility: vis, 'symbol-placement': 'line', 'text-size': 10, 'text-field': ['concat', ['number-format', ['get', 'ele'], {}], ' m'], 'text-font': tf }, paint: { 'text-color': '#e7c98f', 'text-halo-color': 'rgba(0,0,0,.7)', 'text-halo-width': 1.2 } }, firstSym);
  } catch (e) {} });
}
function reliefToggle() {
  S.mapRelief = !reliefOn(); save(); const v = reliefOn() ? 'visible' : 'none';
  [G && G.map, window.__trkMap].forEach(m => { try { m && ['relief', 'courbes', 'courbes-txt'].forEach(id => m.getLayer(id) && m.setLayoutProperty(id, 'visibility', v)); } catch (e) {} });
  document.querySelectorAll('.relief-btn').forEach(b => b.classList.toggle('on', reliefOn()));
  toast(reliefOn() ? '⛰️ Relief et courbes de niveau affichés' : 'Relief masqué');
}
const reliefBtn = () => `<button class="relief-btn ${reliefOn() ? 'on' : ''}" onclick="event.stopPropagation();reliefToggle()" title="Relief">⛰️</button>`;

// ---------- Altitude précise : lue sur le modèle de terrain plutôt que sur le GPS du téléphone (±10-20 m) ----------
const DEM_Z = 13, DEMT = new Map();
function demTile(x, y) {
  const k = x + '/' + y; if (DEMT.has(k)) return DEMT.get(k);
  const pr = new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, 256, 256).data, a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768; pr.v = a; res(a); } catch (e) { pr.v = null; res(null); } };
    im.onerror = () => { pr.v = null; res(null); }; im.src = DEM_URL.replace('{z}', DEM_Z).replace('{x}', x).replace('{y}', y); });
  DEMT.set(k, pr); if (DEMT.size > 60) DEMT.delete(DEMT.keys().next().value); return pr;
}
function demXY(lat, lon) { const n = 2 ** DEM_Z, x = (lon + 180) / 360 * n, r = lat * Math.PI / 180, y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n; return [x, y]; }
function demSample(a, fx, fy) { // interpolation bilinéaire dans une tuile
  const px = Math.min(254.999, Math.max(0, fx * 256 - .5)), py = Math.min(254.999, Math.max(0, fy * 256 - .5)), x0 = px | 0, y0 = py | 0, dx = px - x0, dy = py - y0, i = y0 * 256 + x0;
  return a[i] * (1 - dx) * (1 - dy) + a[i + 1] * dx * (1 - dy) + a[i + 256] * (1 - dx) * dy + a[i + 257] * dx * dy;
}
// renvoie l’altitude si la tuile est déjà chargée (sinon lance le chargement et renvoie undefined)
function demAt(lat, lon) {
  if (S.demAlt === false) return undefined; const [x, y] = demXY(lat, lon), tx = Math.floor(x), ty = Math.floor(y), pr = demTile(tx, ty);
  if (!('v' in pr) || !pr.v) return undefined; const v = demSample(pr.v, x - tx, y - ty); return v > -500 && v < 9000 ? Math.round(v * 10) / 10 : undefined;
}
async function demFix(P) {
  const need = new Set(P.map(p => { const [x, y] = demXY(p[0], p[1]); return Math.floor(x) + '/' + Math.floor(y); }));
  if (need.size > 40) return null; const ok = await Promise.all([...need].map(k => { const [x, y] = k.split('/'); return demTile(+x, +y); }));
  if (ok.some(a => !a)) return null; return P.map(p => { const a = demAt(p[0], p[1]); return [p[0], p[1], a != null ? a : p[2], p[3]]; });
}
async function demFixSession(id, ask) {
  const s = S.sessions.find(x => x.id === id), P = await trkGet(id); if (!s || !P) return;
  if (ask) toast('⛰️ Lecture du relief…');
  const Q = await demFix(P); if (!Q) { if (ask) toast('Relief indisponible (connexion ?) : réessayez plus tard'); return; }
  const st = trkStats(Q); await trkPut(id, Q); s.altSrc = 'dem'; if (SPORTS[s.sport] && SPORTS[s.sport].deniv || s.deniv != null) s.deniv = Math.round(st.dplus); save();
  if (ask) { toast(`✅ Altitude corrigée : D+ ${Math.round(st.dplus)} m`); openSession(id); }
}
// pendant la sortie : remplace l’altitude GPS par celle du relief et recalcule D+ / D−
function gpsDem(p) {
  const a = demAt(p[0], p[1]); if (a == null) return;
  p[2] = a; if (G.dem) return; G.dem = true; // première valeur : on réécrit tout ce qui précède
  G.pts.forEach(q => { const b = demAt(q[0], q[1]); q[2] = b != null ? b : null; }); gpsAltRecalc();
}
function gpsAltRecalc() { G.alt = []; G.ref = null; G.dplus = 0; G.dminus = 0; G.pts.forEach(q => gpsAltStep(q[2])); }
function gpsAltStep(v) {
  if (v == null) return; G.alt.push(v); const w = G.alt.slice(-5).slice().sort((a, b) => a - b), a = w[w.length >> 1];
  if (G.ref == null) G.ref = a; if (a - G.ref >= 3) { G.dplus += a - G.ref; G.ref = a; } else if (G.ref - a >= 3) { G.dminus = (G.dminus || 0) + G.ref - a; G.ref = a; } G.altNow = a;
}

// ---------- Vitesse ----------
function gpsSpeed() { // m/s, lissée
  if (!G || G.paused) return 0;
  if (G.cs && Date.now() - G.cs.t < 5000) return G.cs.e;
  const P = G.pts, win = ['velo', 'ski'].includes(G.sp) ? 10 : 20; if (P.length < 3) return 0; let d = 0, i = P.length - 1;
  while (i > 0 && P.at(-1)[3] - P[i - 1][3] <= win) { d += hav2(P[i - 1], P[i]); i--; } const dt = P.at(-1)[3] - P[i][3]; return dt >= 4 ? d / dt : 0;
}
function gpsSpeedIn(c) { // vitesse mesurée par le GPS (effet Doppler), plus réactive
  if (c.speed == null || c.speed < 0 || c.accuracy > 25) return; const v = GSP[G.sp].vmax; if (c.speed > v * 1.3) return;
  G.cs = { v: c.speed, e: G.cs && Date.now() - G.cs.t < 5000 ? G.cs.e * .55 + c.speed * .45 : c.speed, t: Date.now() };
  if (!G.paused && G.go) G.vmax = Math.max(G.vmax || 0, G.cs.e);
}
const kmh = ms => (ms * 3.6).toFixed(1).replace('.', ',');

// ---------- Indicateurs en direct (choisis par l’utilisateur) ----------
const GM = {
  dist: { n: 'Distance', u: 'km', v: () => (G.dist / 1000).toFixed(2).replace('.', ',') },
  spd: { n: 'Vitesse', u: 'km/h', v: () => { const s = gpsSpeed(); return s > .3 ? kmh(s) : '—'; } },
  pace: { n: 'Allure', u: '/km', v: () => { const cp = G.paused ? 0 : gpsCurPace(); return cp ? pace(cp / 60) : '—'; } },
  avgspd: { n: 'Vitesse moy.', u: 'km/h', v: () => { const t = gpsElapsed(); return G.dist > 50 && t ? kmh(G.dist / t) : '—'; } },
  avgpace: { n: 'Allure moy.', u: '/km', v: () => G.dist > 50 ? fmtPace(gpsElapsed(), G.dist) : '—' },
  vmax: { n: 'Vitesse max', u: 'km/h', v: () => G.vmax ? kmh(G.vmax) : '—' },
  lastkm: { n: 'Dernier km', u: 'temps', v: () => G.splits.length ? fmtClock(G.splits.at(-1).sec) : '—' },
  curkm: { n: 'Km en cours', u: 'temps', v: () => fmtClock(Math.round(gpsElapsed() - (G.splits.length ? G.splits.at(-1).t : 0))) },
  grade: { n: 'Pente', u: '%', v: () => { const g = gpsGrade(); return g == null ? '—' : (g > 0 ? '+' : '') + Math.round(g); } },
  dplus: { n: 'D+', u: 'm', v: () => Math.round(G.dplus) },
  dminus: { n: 'D−', u: 'm', v: () => Math.round(G.dminus || 0) },
  alt: { n: 'Altitude', u: 'm', v: () => G.altNow != null ? Math.round(G.altNow) : '—' },
  vam: { n: 'Montée', u: 'm/h', v: () => { const P = G.pts, t = P.length ? P.at(-1)[3] : 0; let j = P.length - 1; while (j > 0 && t - P[j][3] < 300) j--; if (j < 0 || t - (P[j] || [])[3] < 60 || P[j][2] == null || P.at(-1)[2] == null) return '—'; const v = (P.at(-1)[2] - P[j][2]) / (t - P[j][3]) * 3600; return v > 0 ? Math.round(v) : 0; } },
  cal: { n: 'Calories', u: 'kcal ≈', v: () => Math.round(G.dist / 1000 * ((bodyKg && bodyKg()) || 70) * ({ course: 1, marche: .7, velo: .3, ski: .55 }[G.sp] || .8) * (1 + (G.dplus / Math.max(1, G.dist)) * 6)) },
  clock: { n: 'Heure', u: '', v: () => new Date().toTimeString().slice(0, 5) },
  moving: { n: 'Temps total', u: 'pauses incl.', v: () => fmtClock(Math.round((Date.now() - (G.start || Date.now())) / 1000)) }
};
const GM_DEF = { course: ['dist', 'pace', 'spd', 'avgpace', 'lastkm', 'grade', 'dplus', 'alt', 'cal'], marche: ['dist', 'spd', 'pace', 'avgspd', 'grade', 'dplus', 'alt', 'cal', 'clock'], velo: ['dist', 'spd', 'avgspd', 'vmax', 'grade', 'dplus', 'alt', 'vam', 'cal'], ski: ['dist', 'spd', 'vmax', 'avgspd', 'alt', 'dminus', 'dplus', 'grade', 'clock'] };
const gmList = sp => ((S.gpsMet || {})[sp] || GM_DEF[sp] || GM_DEF.course).filter(k => GM[k]);
const gmActive = () => { const L = gmList(G.sp).slice(); if (G.route) { [G.route.gh ? 'ghost' : null, 'rest'].filter(Boolean).forEach(k => { if (!L.includes(k)) L.splice(1, 0, k); }); L.length = Math.min(L.length, 9); } return L; };
const gmGrid = () => gmActive().map(k => `<div><b id="gm_${k}">—</b><small>${GM[k].n}${GM[k].u ? ' · ' + GM[k].u : ''}</small></div>`).join('');
function gmUpdate() { gmActive().forEach(k => { const e = $('#gm_' + k); if (e) { let v = '—'; try { v = GM[k].v(); } catch (x) {} e.textContent = v; } }); }
let GMSEL = null;
function gmSheet(sp) {
  sp = sp || (G && G.sp) || 'course'; GMSEL = GMSEL && GMSEL.sp === sp ? GMSEL : { sp, l: gmList(sp).slice() }; const L = GMSEL.l;
  sheet(`<h2>📊 Indicateurs en direct</h2><p class="mu small">${GSP[sp].ic} ${GSP[sp].n} · choisissez jusqu’à 9 indicateurs, dans l’ordre où vous les touchez.</p>
    <div class="gm-pick">${Object.entries(GM).map(([k, m]) => { const i = L.indexOf(k); return `<button class="${i >= 0 ? 'on' : ''}" onclick="gmPick('${k}')">${i >= 0 ? `<i>${i + 1}</i>` : ''}<b>${m.n}</b><small>${m.u}</small></button>`; }).join('')}</div>
    <button class="btn w" style="margin-top:12px" onclick="vocSheet('${sp}')">🔊 Annonces vocales</button>
    <div class="grid2" style="margin-top:8px"><button class="btn ghost" onclick="GMSEL.l=GM_DEF['${sp}'].slice();gmSheet('${sp}')">Par défaut</button><button class="btn pri" onclick="gmSave()">${ic('check')}Enregistrer</button></div>`);
}
function gmPick(k) { const L = GMSEL.l, i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else if (L.length >= 9) return toast('9 indicateurs maximum : retirez-en un'); else L.push(k); gmSheet(GMSEL.sp); }
function gmSave() {
  if (GMSEL.l.length < 2) return toast('Choisissez au moins 2 indicateurs'); S.gpsMet = S.gpsMet || {}; S.gpsMet[GMSEL.sp] = GMSEL.l.slice(); save(); closeSheet();
  const g = $('#gpsGrid'); if (g && G) { g.innerHTML = gmGrid(); gmUpdate(); } toast('✅ Indicateurs enregistrés'); GMSEL = null;
}
