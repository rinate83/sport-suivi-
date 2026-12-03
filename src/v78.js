// ===================== v7.7 — Suivre un parcours, fantôme, annonces vocales, cartes hors ligne, bilan PDF, défi du mois =====================

// ---------- 1. Style de carte servi depuis le cache (cartes hors ligne) ----------
const MAPC = 'apexfit-map';
let STYLE_P = null; const STYLE_META = new WeakMap(); // infos hors style (MapLibre refuse les propriétés inconnues)
function apxProtocol() {
  if (window.__apx || !window.maplibregl) return; window.__apx = 1;
  maplibregl.addProtocol('apx', async (params, ab) => {
    const u = params.url.slice(6); let r = null;
    try { if (typeof caches !== 'undefined') r = await (await caches.open(MAPC)).match(u, { ignoreVary: true }); } catch (e) {}
    if (!r) { r = await fetch(u, { signal: ab && ab.signal }); if (!r.ok && r.status !== 204) throw new Error('HTTP ' + r.status); }
    return { data: await r.arrayBuffer() };
  });
}
async function mapStyleObj(i = 0) {
  const url = MAP_STYLES[i]; const st = await (await fetch(url)).json(), meta = { url, tpl: [], maxz: 14 };
  for (const [k, s] of Object.entries(st.sources || {})) {
    if (s.type !== 'vector' || !s.url) continue;
    const tj = await (await fetch(s.url)).json();
    const ns = { type: 'vector', tiles: tj.tiles.map(t => 'apx://' + t), minzoom: tj.minzoom || 0, maxzoom: tj.maxzoom || 14 }; if (tj.attribution || s.attribution) ns.attribution = tj.attribution || s.attribution; if (Array.isArray(tj.bounds)) ns.bounds = tj.bounds; st.sources[k] = ns;
    meta.tpl = meta.tpl.concat(tj.tiles); meta.maxz = tj.maxzoom || 14;
  }
  STYLE_META.set(st, meta); return st;
}
function mapStyle() {
  if (!STYLE_P) STYLE_P = mapStyleObj(0).catch(() => mapStyleObj(1)).catch(e => { STYLE_P = null; throw e; });
  return STYLE_P;
}

// ---------- 2. Suivre un parcours + fantôme ----------
let RSEL = null; // parcours choisi pour la prochaine sortie
const FAM = sp => ['course', 'marche'].includes(sp) ? 'pied' : sp;
function rtCum(P) { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + hav2(P[i - 1], P[i])); return c; }
function rtMake(n, P, sp, gh) {
  const cum = rtCum(P), r = { n, sp, P, cum, tot: cum.at(-1) };
  if (gh && gh.P && gh.P.length > 1 && gh.P.at(-1)[3] > 0) { const gc = rtCum(gh.P); r.gh = { P: gh.P, cum: gc, tot: gc.at(-1), who: gh.who, sec: gh.P.at(-1)[3] }; }
  return r;
}
async function rtSimilar(s, P) { // sorties sur le même parcours (départ, arrivée, distance)
  const out = []; for (const x of S.sessions) {
    if (!x.trk || FAM(x.sport) !== FAM(s.sport) || !x.dist || Math.abs(x.dist - s.dist) > s.dist * .12) continue;
    const Q = x.id === s.id ? P : await trkGet(x.id); if (!Q || Q.length < 2) continue;
    if (hav2(Q[0], P[0]) < 250 && hav2(Q.at(-1), P.at(-1)) < 250) out.push({ s: x, P: Q });
  } return out;
}
async function rtFromSession(id) {
  const s = S.sessions.find(x => x.id === id), P = s && await trkGet(id); if (!P || P.length < 2) return toast('Parcours indisponible');
  const sim = await rtSimilar(s, P), best = sim.filter(x => x.P.at(-1)[3] > 0).sort((a, b) => a.P.at(-1)[3] / a.s.dist - b.P.at(-1)[3] / b.s.dist)[0];
  RSEL = rtMake(s.nom || 'Mon parcours', P, s.sport, best ? { P: best.P, who: sim.length > 1 ? `votre record (${fmtDate(best.s.date, { day: 'numeric', month: 'short' })})` : 'votre sortie du ' + fmtDate(best.s.date, { day: 'numeric', month: 'short' }) } : null);
  closeSheet(); setTimeout(gpsSheet, 250);
}
function rtUseShared() {
  const o = window.__sharedRoute; if (!o) return; const P = window.__sharedTrk;
  RSEL = rtMake(o.n || 'Parcours partagé', P, o.sp, P.at(-1)[3] > 0 ? { P, who: o.f || 'votre ami' } : null); closeSheet(); setTimeout(gpsSheet, 250);
}
function rtGpx(inp) {
  const f = inp.files && inp.files[0]; if (!f) return; const rd = new FileReader();
  rd.onload = () => {
    try {
      const x = new DOMParser().parseFromString(rd.result, 'application/xml'); let pts = [...x.getElementsByTagName('trkpt')]; if (pts.length < 2) pts = [...x.getElementsByTagName('rtept')];
      let t0 = null; const P = pts.map(e => { const tm = e.getElementsByTagName('time')[0], el = e.getElementsByTagName('ele')[0], ts = tm ? Date.parse(tm.textContent) : NaN; if (t0 == null && !isNaN(ts)) t0 = ts; return [+e.getAttribute('lat'), +e.getAttribute('lon'), el ? +el.textContent : null, !isNaN(ts) && t0 != null ? Math.round((ts - t0) / 1000) : 0]; }).filter(p => p[0] && p[1]);
      if (P.length < 2) return toast('Aucun tracé trouvé dans ce fichier');
      const Q = trkSimplify(P, 900), nm = ((x.getElementsByTagName('name')[0] || {}).textContent || f.name.replace(/\.gpx$/i, '')).slice(0, 40), timed = Q.at(-1)[3] > 60;
      RSEL = rtMake(nm, Q, 'course', timed ? { P: Q, who: 'la trace du fichier' } : null); closeSheet(); setTimeout(gpsSheet, 250);
      toast(`🧭 ${nm} : ${(RSEL.tot / 1000).toFixed(1).replace('.', ',')} km chargés`);
    } catch (e) { toast('Fichier GPX illisible'); }
  }; rd.readAsText(f);
}
async function rtPick() {
  const L = S.sessions.filter(s => s.trk).slice(-30).reverse();
  sheet(`<h2>🧭 Suivre un parcours</h2><p class="mu small" style="line-height:1.5">L’appli trace le parcours sur la carte, vous prévient (voix + vibration) si vous en sortez et annonce la distance restante. Sur un parcours déjà fait, vous courez contre votre <b>fantôme</b> : votre meilleure sortie sur ce même parcours.</p>
    <label class="btn w" style="margin:10px 0">📂 Importer un fichier GPX<input type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml" style="display:none" onchange="rtGpx(this)"></label>
    ${RSEL ? `<button class="btn ghost w" onclick="RSEL=null;closeSheet();setTimeout(gpsSheet,250)">Retirer le parcours « ${esc(RSEL.n)} »</button>` : ''}
    <h3 class="sec">Refaire une de mes sorties</h3>${L.length ? L.map(s => `<button class="li" onclick="rtFromSession('${s.id}')"><span class="em">${(SPORTS[s.sport] || SPORTS.autre).ic}</span><span class="t"><b>${esc(s.nom || 'Sortie')}</b><small>${fmtDate(s.date, { day: 'numeric', month: 'short' })} · ${String(s.dist || 0).replace('.', ',')} km${s.dur ? ' · ' + hmin(s.dur) : ''}</small></span>${ic('right')}</button>`).join('') : '<p class="mu small">Pas encore de sortie GPS enregistrée.</p>'}`);
}
function rtBanner() {
  if (!RSEL) return `<button class="btn w" style="margin-top:8px" onclick="rtPick()">🧭 Suivre un parcours / courir contre mon fantôme</button>`;
  return `<div class="card" style="padding:10px 12px;margin:10px 0 0;border-color:rgba(251,146,60,.6)"><div class="row" style="gap:10px"><span style="font-size:24px">🧭</span><div style="flex:1"><b>${esc(RSEL.n)}</b><div class="mu tiny">${(RSEL.tot / 1000).toFixed(1).replace('.', ',')} km${RSEL.gh ? ` · 👻 fantôme : ${esc(RSEL.gh.who)} (${fmtClock(RSEL.gh.sec)})` : ''}</div></div><button class="btn sm ghost" onclick="rtPick()">Changer</button></div></div>`;
}
function rtLive() { const r = RSEL; RSEL = null; if (!r) return null; return Object.assign({}, r, { idx: 0, prog: 0, dOff: 0, off: false, offN: 0, done: false }); }
// projection de la position sur le parcours (mètres, repère local)
function rtProj(R, p, from, to) {
  const k = Math.cos(p[0] * Math.PI / 180) * 111320, ky = 110540; let best = { d: 1e9, i: 0, f: 0 };
  for (let i = Math.max(0, from); i < Math.min(R.P.length - 1, to); i++) {
    const a = R.P[i], b = R.P[i + 1], ax = (a[1] - p[1]) * k, ay = (a[0] - p[0]) * ky, bx = (b[1] - p[1]) * k, by = (b[0] - p[0]) * ky, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    const f = L2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L2)) : 0, x = ax + f * dx, y = ay + f * dy, d = Math.hypot(x, y);
    if (d < best.d) best = { d, i, f };
  } return best;
}
function rtStep(p, acc) {
  const R = G.route; if (!R || R.done) return; const thr = (FAM(G.sp) === 'pied' ? 35 : 50) + Math.min(30, (acc || 10) / 2);
  let b = rtProj(R, p, R.idx - 30, R.idx + 300); if (b.d > thr) { const all = rtProj(R, p, 0, R.P.length); if (all.d < b.d - 10) b = all; }
  R.dOff = b.d; if (b.d <= thr) { R.idx = b.i; R.prog = R.cum[b.i] + b.f * (R.cum[b.i + 1] - R.cum[b.i]); }
  if (b.d > thr) { if (++R.offN === 2 && !R.off) { R.off = true; haptic([200, 100, 200]); if (G.vo !== false) say(`Attention, vous quittez le parcours. Il est à ${Math.round(b.d / 10) * 10} mètres.`); } }
  else { if (R.off && b.d < thr * .7) { R.off = false; if (G.vo !== false) say('De retour sur le parcours'); haptic(40); } R.offN = 0; }
  if (!R.done && R.tot - R.prog < 30 && R.prog > R.tot * .9) { R.done = true; haptic([60, 60, 60, 60, 200]); const g = rtGhostGap(); say(`Parcours terminé !${g != null ? ` ${Math.abs(Math.round(g))} secondes ${g <= 0 ? 'd’avance sur' : 'de retard sur'} ${R.gh.who}.` : ''} Appuyez sur Terminer pour enregistrer.`); }
}
function ghAt(gh, key, v) { // interpolation sur la trace du fantôme : key 't' (temps → distance) ou 'd' (distance → temps)
  const P = gh.P, C = gh.cum; let lo = 0, hi = P.length - 1; const val = i => key === 't' ? P[i][3] : C[i];
  if (v <= val(0)) return key === 't' ? 0 : P[0][3]; if (v >= val(hi)) return key === 't' ? C[hi] : P[hi][3];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (val(m) <= v) lo = m; else hi = m; }
  const f = (v - val(lo)) / Math.max(1e-6, val(hi) - val(lo)); return key === 't' ? C[lo] + f * (C[hi] - C[lo]) : P[lo][3] + f * (P[hi][3] - P[lo][3]);
}
function ghPos(gh, t) { const P = gh.P; let i = 0; while (i < P.length - 2 && P[i + 1][3] < t) i++; const a = P[i], b = P[i + 1], f = Math.max(0, Math.min(1, (t - a[3]) / Math.max(1, b[3] - a[3]))); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
// écart avec le fantôme en secondes (négatif = en avance)
function rtGhostGap() { const R = G && G.route; if (!R || !R.gh || G.dist < 50) return null; const d = Math.min(G.dist, R.gh.tot); return gpsElapsed() - ghAt(R.gh, 'd', d); }
const gapTxt = g => g == null ? '—' : (g <= 0 ? '▲ ' : '▼ ') + fmtClock(Math.abs(Math.round(g)));
GM.rest = { n: 'Reste (parcours)', u: 'km', v: () => G.route ? (Math.max(0, G.route.tot - G.route.prog) / 1000).toFixed(2).replace('.', ',') : '—' };
GM.ghost = { n: 'Fantôme', u: '▲ avance', v: () => gapTxt(rtGhostGap()) };
function rtLayers(m) {
  const R = G && G.route; if (!R || m.getSource('route')) return;
  m.addSource('route', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: R.P.map(ll) } } });
  m.addLayer({ id: 'route-c', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#05080f', 'line-width': 9, 'line-opacity': .5 } }, m.getLayer('trk') ? 'trk' : undefined);
  m.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fb923c', 'line-width': 5, 'line-dasharray': [1.6, 1.2] } }, m.getLayer('trk') ? 'trk' : undefined);
  if (R.gh) { m.addSource('ghost', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }); m.addLayer({ id: 'ghost', type: 'circle', source: 'ghost', paint: { 'circle-radius': 8, 'circle-color': '#c084fc', 'circle-opacity': .85, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } }); }
  if (!G.here) { const bb = R.P.reduce((b, p) => [Math.min(b[0], p[1]), Math.min(b[1], p[0]), Math.max(b[2], p[1]), Math.max(b[3], p[0])], [180, 90, -180, -90]); m.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding: 30, duration: 0 }); }
}
function rtMapUpd(m) { const R = G && G.route; if (!R || !R.gh || !m.getSource('ghost') || !G.go) return; const t = gpsElapsed(); if (t > R.gh.sec + 5) return; m.getSource('ghost').setData({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: ll(ghPos(R.gh, t)) } }); }

// ---------- 3. Annonces vocales au choix ----------
const VOC_F = { km: { m: 1000, n: 'Chaque km' }, m500: { m: 500, n: '500 m' }, km2: { m: 2000, n: '2 km' }, km5: { m: 5000, n: '5 km' }, s120: { s: 120, n: '2 min' }, s300: { s: 300, n: '5 min' }, s600: { s: 600, n: '10 min' }, off: { n: 'Jamais' } };
const VOC_IT = { dist: 'Distance', time: 'Temps total', split: 'Dernière portion', pace: 'Allure moyenne', cur: 'Allure actuelle', spd: 'Vitesse moyenne', vit: 'Vitesse actuelle', dplus: 'Dénivelé', rest: 'Distance restante (parcours)', ghost: 'Écart avec le fantôme' };
const VOC_DEF = { course: { f: 'km', it: ['dist', 'time', 'split', 'pace', 'ghost'] }, marche: { f: 'km', it: ['dist', 'time', 'spd', 'rest'] }, velo: { f: 'km5', it: ['dist', 'time', 'spd', 'dplus', 'ghost'] }, ski: { f: 's600', it: ['dist', 'time', 'vit', 'dplus'] } };
const vocCfg = sp => Object.assign({}, VOC_DEF[sp] || VOC_DEF.course, (S.voc || {})[sp] || {});
const vDur = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h} heure${h > 1 ? 's' : ''} ${m} minute${m > 1 ? 's' : ''}` : m ? `${m} minute${m > 1 ? 's' : ''}${x ? ' ' + x : ''}` : `${x} secondes`; };
const sayPace = sk => `${Math.floor(sk / 60)} minutes ${Math.round(sk % 60) || ''} au kilomètre`.replace('  ', ' ');
const sayKm = m => m % 1000 === 0 ? `${m / 1000} kilomètre${m >= 2000 ? 's' : ''}` : `${(m / 1000).toFixed(1).replace('.', ',')} kilomètres`;
function vocText(c, st, X) { // X : valeurs (réelles ou exemple)
  const out = [];
  c.it.forEach(k => {
    if (k === 'dist') out.push(st.m ? (st.m >= 1000 ? `Kilomètre ${Math.round(X.mark / 1000)}` : sayKm(X.mark)) : sayKm(Math.round(X.dist / 100) * 100));
    if (k === 'time') out.push(`Temps ${vDur(X.t)}`);
    if (k === 'split' && X.segT > 0) out.push(st.m ? `${st.m >= 1000 ? (st.m === 1000 ? 'Dernier kilomètre' : `Derniers ${st.m / 1000} kilomètres`) : 'Derniers 500 mètres'} en ${vDur(X.segT)}` : `${sayKm(Math.round(X.segD / 100) * 100)} sur les ${Math.round(st.s / 60)} dernières minutes`);
    if (k === 'pace' && X.dist > 100) out.push(`Allure moyenne ${sayPace(X.t / X.dist * 1000)}`);
    if (k === 'cur' && X.cur) out.push(`Allure actuelle ${sayPace(X.cur)}`);
    if (k === 'spd' && X.dist > 100) out.push(`Vitesse moyenne ${Math.round(X.dist / X.t * 3.6)} kilomètres heure`);
    if (k === 'vit' && X.vit) out.push(`Vitesse ${Math.round(X.vit * 3.6)} kilomètres heure`);
    if (k === 'dplus' && X.dplus >= 5) out.push(`Dénivelé ${Math.round(X.dplus)} mètres`);
    if (k === 'rest' && X.rest != null) out.push(`Il reste ${sayKm(Math.round(X.rest / 100) * 100)}`);
    if (k === 'ghost' && X.gap != null) out.push(Math.abs(X.gap) < 3 ? `À égalité avec ${X.who}` : `${vDur(Math.abs(X.gap))} ${X.gap < 0 ? 'd’avance sur' : 'de retard sur'} ${X.who}`);
  });
  return out.join('. ') + '.';
}
function vocTick() {
  if (!G || !G.vo || G.paused || !G.go || G.iv) return; const c = vocCfg(G.sp), st = VOC_F[c.f]; if (!st || (!st.m && !st.s)) return;
  const t = gpsElapsed(), v = st.m ? G.dist : t, step = st.m || st.s; if (G.vocN == null) { G.vocN = step; G.vocL = { d: 0, t: 0 }; }
  if (v < G.vocN) return;
  const R = G.route, X = { mark: G.vocN, dist: G.dist, t, segT: t - G.vocL.t, segD: G.dist - G.vocL.d, cur: gpsCurPace(), vit: typeof gpsSpeed === 'function' ? gpsSpeed() : 0, dplus: G.dplus, rest: R ? Math.max(0, R.tot - R.prog) : null, gap: rtGhostGap(), who: R && R.gh ? R.gh.who : '' };
  G.vocL = { d: G.dist, t }; while (G.vocN <= v) G.vocN += step; say(vocText(c, st, X)); haptic([30, 60, 30]);
}
let VOCSEL = null;
function vocSheet(sp) {
  sp = sp || (G && G.sp) || 'course'; if (!VOCSEL || VOCSEL.sp !== sp) VOCSEL = { sp, ...JSON.parse(JSON.stringify(vocCfg(sp))) }; const C = VOCSEL;
  sheet(`<h2>🔊 Annonces vocales</h2><p class="mu small">${GSP[sp].ic} ${GSP[sp].n} · quand et quoi annoncer (écouteurs conseillés).</p>
    <h3 class="sec">Quand</h3><div class="chips" style="flex-wrap:wrap">${Object.entries(VOC_F).map(([k, x]) => `<button class="chip ${C.f === k ? 'on' : ''}" onclick="VOCSEL.f='${k}';vocSheet('${sp}')">${x.n}</button>`).join('')}</div>
    <h3 class="sec">Quoi (dans l’ordre)</h3><div class="gm-pick">${Object.entries(VOC_IT).map(([k, n]) => { const i = C.it.indexOf(k); return `<button class="${i >= 0 ? 'on' : ''}" onclick="vocPick('${k}')">${i >= 0 ? `<i>${i + 1}</i>` : ''}<b style="font-size:12px">${n}</b></button>`; }).join('')}</div>
    <button class="btn w" style="margin-top:12px" onclick="vocTest()">▶️ Écouter un exemple</button>
    <div class="grid2" style="margin-top:8px"><button class="btn ghost" onclick="VOCSEL=null;S.voc&&delete S.voc['${sp}'];save();vocSheet('${sp}')">Par défaut</button><button class="btn pri" onclick="S.voc=S.voc||{};S.voc['${sp}']={f:VOCSEL.f,it:VOCSEL.it.slice()};save();closeSheet();if(G){G.vocN=null}toast('✅ Annonces enregistrées')">${ic('check')}Enregistrer</button></div>`);
}
function vocPick(k) { const L = VOCSEL.it, i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else L.push(k); vocSheet(VOCSEL.sp); }
function vocTest() { const st = VOC_F[VOCSEL.f]; if (!st.m && !st.s) return toast('Annonces désactivées'); say(vocText(VOCSEL, st, { mark: st.m ? st.m * 3 : 0, dist: st.m ? st.m * 3 : 3400, t: 1012, segT: 331, segD: 1100, cur: 318, vit: 3.2, dplus: 42, rest: 2400, gap: -14, who: 'votre record' })); }

// ---------- 4. Cartes hors ligne ----------
const lon2x = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z), lat2y = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
function offTiles(bb, z0, z1, tpls) {
  const out = []; for (let z = z0; z <= z1; z++) { const x0 = lon2x(bb[0], z), x1 = lon2x(bb[2], z), y0 = lat2y(bb[3], z), y1 = lat2y(bb[1], z);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) tpls.forEach(t => out.push(t.replace('{z}', z).replace('{x}', x).replace('{y}', y))); }
  return out;
}
function bbAround(lat, lon, km) { const dy = km / 110.54, dx = km / (111.32 * Math.cos(lat * Math.PI / 180)); return [lon - dx, lat - dy, lon + dx, lat + dy]; }
function fontStacks(v, out = new Set()) {
  if (Array.isArray(v)) { if (v.length && v.every(x => typeof x === 'string') && /\s/.test(v[0])) out.add(v.join(',')); else v.forEach(x => fontStacks(x, out)); }
  return out;
}
async function offUrls(bb) {
  const st = await mapStyle(), meta = STYLE_META.get(st) || {}, U = [meta.url].filter(Boolean);
  // TileJSON (pour le hors ligne), sprites, polices
  try { const raw = await (await fetch(meta.url)).json(); Object.values(raw.sources || {}).forEach(s => s.url && U.push(s.url)); } catch (e) {}
  const spr = typeof st.sprite === 'string' ? [st.sprite] : (st.sprite || []).map(s => s.url); spr.forEach(b => ['.json', '.png', '@2x.json', '@2x.png'].forEach(x => U.push(b + x)));
  if (st.glyphs) { const F = fontStacks((st.layers || []).map(l => l.layout && l.layout['text-font']).filter(Boolean)); if (!F.size) F.add('Noto Sans Regular'); F.forEach(f => ['0-255', '256-511', '8192-8447'].forEach(r => U.push(st.glyphs.replace('{fontstack}', encodeURIComponent(f).replace(/%2C/g, ',')).replace('{range}', r)))); }
  const vec = offTiles(bb, 0, Math.min(14, meta.maxz || 14), meta.tpl || []), dem = offTiles(bb, 5, 13, [DEM_URL]);
  return { fixed: U, tiles: vec.concat(dem) };
}
let OFFDL = null;
async function offDownload(bb, n) {
  if (typeof caches === 'undefined') return toast('Stockage hors ligne indisponible sur ce navigateur');
  if (!navigator.onLine) return toast('Connectez-vous à Internet pour télécharger la carte');
  let L; try { L = await offUrls(bb); } catch (e) { return toast('Carte indisponible : réessayez plus tard'); }
  const all = [...L.fixed, ...L.tiles]; if (L.tiles.length > 6000) return toast('Zone trop grande : choisissez un rayon plus petit');
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
  const c = await caches.open(MAPC); OFFDL = { n: all.length, ok: 0, bytes: 0, stop: false }; offProgress();
  let i = 0; const worker = async () => { while (i < all.length && !OFFDL.stop) { const u = all[i++]; try { if (!(await c.match(u))) { const r = await fetch(u, { mode: 'cors' }); if (r.ok || r.status === 204) { const b = await r.clone().arrayBuffer(); OFFDL.bytes += b.byteLength; await c.put(u, r); } } } catch (e) {} OFFDL.ok++; if (OFFDL.ok % 15 === 0) offProgress(); } };
  await Promise.all(Array.from({ length: 6 }, worker));
  if (OFFDL.stop) { OFFDL = null; return offSheet(); }
  S.offMaps = (S.offMaps || []).concat({ id: uid(), n, bb, date: today(), tiles: L.tiles.length, kb: Math.round(OFFDL.bytes / 1024) }); save(); OFFDL = null;
  haptic([40, 60, 40]); toast(`✅ Carte « ${n} » disponible hors ligne`); offSheet();
}
function offProgress() { const e = $('#offP'); if (!e || !OFFDL) return; e.innerHTML = `<div class="pbar" style="height:8px"><i style="width:${Math.round(OFFDL.ok / OFFDL.n * 100)}%"></i></div><div class="mu small" style="margin-top:6px">${OFFDL.ok} / ${OFFDL.n} éléments · ${(OFFDL.bytes / 1048576).toFixed(1).replace('.', ',')} Mo</div><button class="btn sm ghost" style="margin-top:6px" onclick="OFFDL.stop=true">Arrêter</button>`; }
async function offDelete(id) {
  const Z = (S.offMaps || []).find(z => z.id === id); if (!Z || !confirm(`Supprimer la carte « ${Z.n} » ?`)) return;
  try { const keep = new Set(); for (const o of S.offMaps) if (o.id !== id) (await offUrls(o.bb)).tiles.forEach(u => keep.add(u)); const c = await caches.open(MAPC), L = await offUrls(Z.bb); await Promise.all(L.tiles.filter(u => !keep.has(u)).map(u => c.delete(u))); } catch (e) {}
  S.offMaps = S.offMaps.filter(z => z.id !== id); save(); offSheet();
}
async function offSheet() {
  let est = ''; try { const e = await navigator.storage.estimate(); est = `Espace utilisé par l’appli : ${(e.usage / 1048576).toFixed(0)} Mo`; } catch (x) {}
  const Z = S.offMaps || [];
  sheet(`<h2>📥 Cartes hors ligne</h2><p class="mu small" style="line-height:1.5">Téléchargez une zone avant de partir (trail, montagne, étranger) : la carte, le relief et les courbes de niveau s’afficheront sans réseau. Le GPS, lui, fonctionne toujours sans réseau.</p>
    <div id="offP"></div>
    <h3 class="sec">Autour de ma position</h3><div class="grid3">${[5, 10, 20].map(k => `<button class="btn" onclick="offHere(${k})">${k} km</button>`).join('')}</div><p class="mu tiny">≈ ${[5, 10, 20].map(k => `${k} km : ${offEst(k)} Mo`).join(' · ')}</p>
    ${RSEL ? `<button class="btn w" style="margin-top:8px" onclick="offRoute()">🧭 Autour du parcours « ${esc(RSEL.n)} »</button>` : ''}
    <h3 class="sec">Mes zones</h3>${Z.length ? Z.map(z => `<div class="li"><span class="em">🗺️</span><span class="t"><b>${esc(z.n)}</b><small>${fmtDate(z.date, { day: 'numeric', month: 'short' })} · ${(z.kb / 1024).toFixed(1).replace('.', ',')} Mo</small></span><button class="btn sm ghost" onclick="offDelete('${z.id}')">Supprimer</button></div>`).join('') : '<p class="mu small">Aucune zone téléchargée.</p>'}
    <p class="mu tiny" style="margin-top:10px">${est}${est ? ' · ' : ''}Sur iPhone, ouvrez l’appli de temps en temps : iOS peut effacer les données d’un site inutilisé pendant plusieurs semaines.</p>`);
  if (OFFDL) offProgress();
}
const offEst = km => Math.max(1, Math.round(km * km * .9));
function offHere(km) {
  toast('📡 Recherche de votre position…');
  navigator.geolocation.getCurrentPosition(p => offDownload(bbAround(p.coords.latitude, p.coords.longitude, km), `Rayon ${km} km · ${fmtDate(today(), { day: 'numeric', month: 'short' })}`), () => toast('Position introuvable : autorisez la localisation'), { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  setTimeout(() => { const e = $('#offP'); if (e) e.innerHTML = '<div class="mu small">Préparation…</div>'; }, 50);
}
function offRoute() { const P = RSEL.P, bb = P.reduce((b, p) => [Math.min(b[0], p[1]), Math.min(b[1], p[0]), Math.max(b[2], p[1]), Math.max(b[3], p[0])], [180, 90, -180, -90]), m = .015; offDownload([bb[0] - m, bb[1] - m, bb[2] + m, bb[3] + m], RSEL.n); }

// ---------- 5. Défi du mois entre amis ----------
const DEFI_M = [['ms', 'Le plus de séances', 'séances', '📅'], ['mk', 'Le plus de kilomètres', 'km', '🛣️'], ['mj', 'Le plus de jours actifs', 'jours', '🔥'], ['md', 'Le plus de dénivelé positif', 'm D+', '⛰️'], ['mm', 'Le plus d’heures d’entraînement', 'h', '⏱️']];
const moKey = (d = new Date()) => ymd(d).slice(0, 7);
const defiCur = (mo = moKey()) => DEFI_M[(+mo.slice(0, 4) * 12 + +mo.slice(5, 7) - 1) % DEFI_M.length];
function monthStats(mo = moKey()) {
  const L = S.sessions.filter(s => (s.date || '').startsWith(mo) && !(s.ext && s.ext.src === 'strava'));
  return { mo, ms: L.length, mm: Math.round(L.reduce((a, s) => a + Math.min(+s.dur || 0, 180), 0)), mk: Math.round(L.reduce((a, s) => a + distKm(s), 0)), md: Math.round(L.reduce((a, s) => a + (+s.deniv || 0), 0)), mj: new Set(L.map(s => s.date)).size };
}
const defiVal = (r, k) => k === 'mm' ? `${Math.round((r.mm || 0) / 6) / 10}`.replace('.', ',') : (r[k] || 0).toLocaleString('fr-FR');
function defiBoard(rows, mePseudo) {
  const [k, n, u] = defiCur(); rows = [...(rows || [])];
  if (rows.length && rows.every(r => r.ms === undefined)) return '<div class="mu small" style="padding:8px 0">Le serveur se met à jour : le défi apparaîtra d’ici quelques minutes.</div>';
  rows = rows.filter(r => r.mo === moKey() || r.me).sort((a, b) => (b[k] || 0) - (a[k] || 0)); if (!rows.length) return '<div class="mu small" style="padding:8px 0">Personne n’a encore marqué de points ce mois-ci.</div>';
  return rows.map((r, i) => { const me = r.me || (mePseudo && r.p === mePseudo); return `<div class="lb ${me ? 'me' : ''}"><span class="lb-n">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="lb-a">${r.a || '💪'}</span><span class="lb-p"><b>${esc(r.p)}</b></span><span class="lb-v"><b>${defiVal(r, k)}</b><small>${u}</small></span></div>`; }).join('');
}
function defiHead() {
  const [k, n, u, icn] = defiCur(), d = new Date(), end = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate(), me = monthStats();
  return `<div class="row" style="gap:10px;margin:2px 0 8px"><span style="font-size:26px">${icn}</span><div style="flex:1"><b>Défi de ${d.toLocaleDateString('fr-FR', { month: 'long' })} : ${n.toLowerCase()}</b><div class="mu tiny">${end ? `Encore ${end} jour${end > 1 ? 's' : ''}` : 'Dernier jour !'} · vous : <b>${defiVal(me, k)} ${u}</b> · les sorties Strava ne comptent pas</div></div></div>`;
}
let GTAB = {};

// ---------- 6. Bilan mensuel PDF ----------
const pdfTxt = s => String(s == null ? '' : s).replace(/[’‘]/g, "'").replace(/[“”«»]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/œ/g, 'oe').replace(/Œ/g, 'OE').replace(/[−]/g, '-').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '').replace(/\s+$/, '');
function pdfSheet() {
  const d = new Date(), M = [0, 1, 2, 3].map(i => moKey(new Date(d.getFullYear(), d.getMonth() - i, 15)));
  sheet(`<h2>📄 Bilan mensuel (PDF)</h2><p class="mu small" style="line-height:1.5">Un document clair à garder ou à envoyer à votre coach, kiné ou médecin : séances, sports, régularité, corps, tests et records du mois. Il est créé sur votre téléphone : rien n’est envoyé à un serveur.</p>
    <div class="grid2" style="margin-top:10px">${M.map((m, i) => `<button class="btn ${i === (d.getDate() <= 7 ? 1 : 0) ? 'pri' : ''}" onclick="pdfMake('${m}')">${new Date(m + '-15').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}${i === 0 ? ' (en cours)' : ''}</button>`).join('')}</div>
    <label class="row tgl" style="margin-top:10px"><span style="flex:1">Inclure poids et mensurations</span><input type="checkbox" id="pdfB" checked></label>
    <label class="row tgl"><span style="flex:1">Inclure le profil santé (zones à protéger)</span><input type="checkbox" id="pdfH"></label>`);
}
async function pdfMake(mo) {
  const withB = !$('#pdfB') || $('#pdfB').checked, withH = $('#pdfH') && $('#pdfH').checked; toast('📄 Création du bilan…');
  try { await loadVendor('vendor/jspdf.js'); } catch (e) { return toast('Module PDF indisponible (connexion ?)'); }
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, M = 14; let y = 0;
  const P = S.profile, d0 = mo + '-01', dEnd = ymd(new Date(+mo.slice(0, 4), +mo.slice(5, 7), 0)), pm = moKey(new Date(+mo.slice(0, 4), +mo.slice(5, 7) - 2, 15));
  const L = S.sessions.filter(s => s.date >= d0 && s.date <= dEnd), LP = S.sessions.filter(s => (s.date || '').startsWith(pm)), ms = monthStats(mo), mp = monthStats(pm);
  const mName = new Date(mo + '-15').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const T = (t, x, yy, o = {}) => { doc.setFont('helvetica', o.b ? 'bold' : 'normal'); doc.setFontSize(o.s || 10); doc.setTextColor(...(o.c || [30, 41, 59])); doc.text(pdfTxt(t), x, yy, o.al ? { align: o.al } : undefined); };
  const need = h => { if (y + h > 282) { doc.addPage(); y = 16; } };
  const H2 = t => { need(14); y += 4; doc.setFillColor(16, 185, 129); doc.rect(M, y - 4, 2, 6, 'F'); T(t, M + 5, y + 1, { b: 1, s: 13, c: [15, 23, 42] }); y += 8; };
  const delta = (a, b, u = '') => b ? ` (${a >= b ? '+' : ''}${(Math.round((a - b) * 10) / 10).toLocaleString('fr-FR')}${u} vs mois précédent)` : '';
  // en-tête
  doc.setFillColor(7, 11, 20); doc.rect(0, 0, W, 34, 'F'); T('Bogatyr', M, 14, { b: 1, s: 20, c: [74, 222, 128] }); T(`Bilan de ${mName}`, M, 24, { b: 1, s: 15, c: [255, 255, 255] });
  T(`${P.prenom || ''}${P.age ? ' · ' + P.age + ' ans' : ''}${P.obj ? ' · objectif : ' + ((typeof OBJ_N !== 'undefined' && OBJ_N[P.obj]) || P.obj) : ''}`, M, 30.5, { s: 9, c: [148, 163, 184] }); T(`Généré le ${fmtDate(today(), { day: 'numeric', month: 'long', year: 'numeric' })}`, W - M, 30.5, { s: 8, c: [148, 163, 184], al: 'right' });
  y = 44;
  // chiffres clés
  const K = [['Séances', ms.ms, ms.ms - mp.ms], ['Heures', Math.round(ms.mm / 6) / 10, Math.round((ms.mm - mp.mm) / 6) / 10], ['Kilomètres', ms.mk, ms.mk - mp.mk], ['Jours actifs', ms.mj, ms.mj - mp.mj]], bw = (W - 2 * M - 9) / 4;
  K.forEach(([l, v, dv], i) => { const x = M + i * (bw + 3); doc.setFillColor(241, 245, 249); doc.roundedRect(x, y, bw, 22, 2, 2, 'F'); T(String(v).replace('.', ','), x + bw / 2, y + 10, { b: 1, s: 16, al: 'center', c: [15, 23, 42] }); T(l, x + bw / 2, y + 15.5, { s: 8, al: 'center', c: [100, 116, 139] }); if (LP.length) T(`${dv >= 0 ? '+' : ''}${String(dv).replace('.', ',')} vs mois préc.`, x + bw / 2, y + 19.5, { s: 7, al: 'center', c: dv >= 0 ? [5, 150, 105] : [220, 38, 38] }); });
  y += 30;
  const weeks = Math.max(1, (new Date(dEnd) - new Date(d0)) / 864e5 / 7 + 1 / 7), per = ms.ms / weeks, want = wantPerWeek();
  T(`Régularité : ${per.toFixed(1).replace('.', ',')} séance(s) par semaine en moyenne (objectif : ${want}). ${per >= want * .9 ? 'Objectif tenu, bravo.' : per >= want * .6 ? 'Presque : visez une séance de plus par semaine.' : 'À renforcer : des séances courtes mais régulières valent mieux que rien.'}`, M, y, { s: 9.5 }); y += 4;
  // histogramme par semaine (lundi → dimanche, heure locale)
  function addD(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  H2('Activité semaine par semaine');
  const wk = []; for (let d = monday(parseD(d0)); ymd(d) <= dEnd; d = addD(d, 7)) { const a = ymd(d), b = ymd(addD(d, 6)); const X = L.filter(s => s.date >= a && s.date <= b); wk.push({ l: fmtDate(a < d0 ? d0 : a, { day: 'numeric', month: 'short' }), n: X.length, m: X.reduce((t, s) => t + (+s.dur || 0), 0) }); }
  const mx = Math.max(60, ...wk.map(w => w.m)), ch = 34, cw = (W - 2 * M) / wk.length; need(ch + 12);
  wk.forEach((w, i) => { const h = w.m / mx * ch, x = M + i * cw + cw * .2; doc.setFillColor(16, 185, 129); doc.rect(x, y + ch - h, cw * .6, h, 'F'); T(w.m ? (w.m < 60 ? `${w.m} min` : `${String(Math.round(w.m / 6) / 10).replace('.', ',')} h`) : '-', x + cw * .3, y + ch - h - 1.5, { s: 7.5, al: 'center', c: [71, 85, 105] }); T(`sem. du ${w.l}`, x + cw * .3, y + ch + 4.5, { s: 7, al: 'center', c: [100, 116, 139] }); T(`${w.n} séance${w.n > 1 ? 's' : ''}`, x + cw * .3, y + ch + 8, { s: 7, al: 'center', c: [100, 116, 139] }); });
  doc.setDrawColor(203, 213, 225); doc.line(M, y + ch, W - M, y + ch); y += ch + 12;
  // par sport
  H2('Par sport'); const by = {}; L.forEach(s => { const b = by[s.sport] = by[s.sport] || { n: 0, m: 0, d: 0, z: 0 }; b.n++; b.m += +s.dur || 0; b.d += distKm(s); b.z += +s.deniv || 0; });
  const cols = [M, M + 62, M + 88, M + 118, M + 150]; [['Sport', 'Séances', 'Durée', 'Distance', 'D+']].concat(Object.entries(by).sort((a, b) => b[1].m - a[1].m).map(([k, b]) => [(SPORTS[k] || SPORTS.autre).nom, b.n, hmin(b.m), b.d ? b.d.toFixed(1).replace('.', ',') + ' km' : '-', b.z ? Math.round(b.z) + ' m' : '-'])).forEach((r, i) => { need(7); if (i === 0) { doc.setFillColor(241, 245, 249); doc.rect(M, y - 4.5, W - 2 * M, 6.5, 'F'); } r.forEach((c, j) => T(c, cols[j] + 1, y, { s: 9, b: i === 0 })); y += 6.5; });
  if (!L.length) { T('Aucune séance ce mois-ci.', M, y, { s: 9.5 }); y += 6; }
  // records
  H2('Records et progrès du mois'); const rec = [];
  const before = S.sessions.filter(s => s.date < d0), bestE = (A, mv) => { let b = 0; A.forEach(s => (s.items || []).forEach(it => it.mv === mv && it.sets.forEach(z => { if (z.done && z.w !== 'E' && +z.kg && +z.reps && +z.reps <= 12) b = Math.max(b, e1rm(+z.kg, +z.reps)); }))); return b; };
  const mvs = [...new Set(L.flatMap(s => (s.items || []).map(it => it.mv)))]; mvs.forEach(mv => { const a = bestE(L, mv), b = bestE(before, mv); if (a && a > b * 1.005) rec.push([`${mvName({ mv })} : 1RM estimé ${Math.round(a)} kg`, b ? `+${Math.round(a - b)} kg` : 'premier record']); });
  const runs = L.filter(s => ['course', 'velo', 'marche', 'ski', 'ergo', 'natation'].includes(s.sport) && s.dist && s.dur); const far = runs.slice().sort((a, b) => distKm(b) - distKm(a))[0]; if (far) rec.push([`Plus longue sortie : ${(SPORTS[far.sport] || {}).nom} ${distKm(far).toFixed(1).replace('.', ',')} km en ${hmin(far.dur)}`, fmtDate(far.date, { day: 'numeric', month: 'short' })]);
  const r5 = L.filter(s => s.sport === 'course' && s.dist >= 5 && s.dur).sort((a, b) => a.dur / a.dist - b.dur / b.dist)[0]; if (r5) rec.push([`Meilleure allure course (5 km et +) : ${pace(r5.dur / r5.dist)}/km`, fmtDate(r5.date, { day: 'numeric', month: 'short' })]);
  const lg = L.slice().sort((a, b) => (+b.dur || 0) - (+a.dur || 0))[0]; if (lg && lg.dur) rec.push([`Séance la plus longue : ${lg.nom || (SPORTS[lg.sport] || {}).nom} (${hmin(lg.dur)})`, fmtDate(lg.date, { day: 'numeric', month: 'short' })]);
  (rec.length ? rec.slice(0, 10) : [['Pas de nouveau record ce mois-ci : la régularité prépare les prochains.', '']]).forEach(([a, b]) => { need(6); T('•  ' + a, M + 1, y, { s: 9.5 }); if (b) T(b, W - M, y, { s: 8.5, al: 'right', c: [5, 150, 105] }); y += 6; });
  // corps
  if (withB) {
    const B = (S.body || []).slice().sort((a, b) => a.date.localeCompare(b.date)), last = (k, lim) => B.filter(b => b[k] != null && b.date <= lim).at(-1), firstIn = k => B.filter(b => b[k] != null && b.date >= d0 && b.date <= dEnd)[0];
    const rows = Object.entries(MES).map(([k, [n, u]]) => { const e = last(k, dEnd), s = last(k, ymd(new Date(new Date(d0).getTime() - 864e5))) || firstIn(k); return e ? [n, `${String(e[k]).replace('.', ',')} ${u}`, s && s !== e ? `${e[k] - s[k] >= 0 ? '+' : ''}${(Math.round((e[k] - s[k]) * 10) / 10).toLocaleString('fr-FR')} ${u}` : ''] : null; }).filter(Boolean);
    const fc = (S.fcLog || []).filter(x => x.date <= dEnd).at(-1); if (fc) rows.push(['Pouls au repos', `${fc.v} bpm`, '']);
    if (rows.length) { H2('Corps'); rows.forEach(r => { need(6); T(r[0], M + 1, y, { s: 9.5 }); T(r[1], M + 70, y, { s: 9.5, b: 1 }); if (r[2]) T(r[2] + ' sur le mois', M + 100, y, { s: 9, c: [100, 116, 139] }); y += 6; }); }
  }
  // tests & niveau
  const Q = typeof qualProfile === 'function' ? qualProfile() : {}, QK = Object.keys(Q);
  if (QK.length || S.tests.length) {
    H2('Niveau par qualité'); QK.forEach(k => { need(7); T(TMQ[k], M + 1, y, { s: 9.5 }); doc.setFillColor(226, 232, 240); doc.roundedRect(M + 40, y - 3, 70, 3.6, 1.5, 1.5, 'F'); doc.setFillColor(16, 185, 129); doc.roundedRect(M + 40, y - 3, 14 * Q[k].s, 3.6, 1.5, 1.5, 'F'); T(`${SC_WORD[Q[k].s]} · ${NIV[qLevelOf(Q[k].s)]}`, M + 115, y, { s: 9 }); y += 6.5; });
    const TT = (S.tmods || []).filter(m => m.date >= d0 && m.date <= dEnd).concat(S.tests.filter(t => t.date >= d0 && t.date <= dEnd).map(t => ({ base: 1, date: t.date, lv: t.levelTxt })));
    TT.forEach(m => { need(6); T('•  ' + (m.base ? `Test de capacités : niveau ${m.lv || ''}` : `${TMOD[m.k].n} : ${tmSummary(m)}`), M + 1, y, { s: 9 }); T(fmtDate(m.date, { day: 'numeric', month: 'short' }), W - M, y, { s: 8.5, al: 'right', c: [100, 116, 139] }); y += 6; });
  }
  // forme & ressenti
  const RD = Object.entries(S.ready || {}).filter(([d]) => d >= d0 && d <= dEnd).map(([, r]) => r), rpe = L.filter(s => +s.rpe).map(s => +s.rpe);
  if (RD.length || rpe.length) { H2('Forme et ressenti'); if (rpe.length) { T(`Effort moyen ressenti (RPE) : ${(rpe.reduce((a, b) => a + b, 0) / rpe.length).toFixed(1).replace('.', ',')} / 10`, M + 1, y, { s: 9.5 }); y += 6; }
    if (RD.length) { const av = k => (RD.reduce((a, r) => a + (+r[k] || 3), 0) / RD.length).toFixed(1).replace('.', ','); T(`Bilans de forme : ${RD.length} · sommeil ${av('sleep')}/5 · énergie ${av('energy')}/5 · courbatures ${av('sore')}/5 · stress ${av('stress')}/5`, M + 1, y, { s: 9.5 }); y += 6; } }
  if (S.prog) { const p = PROGRAMS.find(x => x.id === S.prog.id); if (p) { H2('Programme suivi'); T(`${p.nom} : ${S.prog.done.length} séance(s) faites au total`, M + 1, y, { s: 9.5 }); y += 6; } }
  if (withH && typeof healthZones === 'function') { const z = healthZones(); if (z.length) { H2('Santé'); T(`Zones à protéger déclarées : ${z.map(k => (H_ZONES()[k] || k)).join(', ')}`, M + 1, y, { s: 9.5 }); y += 6; } }
  // pied de page
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); T(`Bogatyr · bilan de ${mName} · document personnel, sans valeur médicale · page ${i}/${n}`, W / 2, 291, { s: 7.5, al: 'center', c: [148, 163, 184] }); }
  const name = `Bogatyr-bilan-${mo}.pdf`, blob = doc.output('blob'), file = new File([blob], name, { type: 'application/pdf' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: `Bilan Bogatyr — ${mName}` }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast('✅ Bilan PDF créé');
}
