// =====================================================================
// Bogatyr v7.1 : tracé GPS
//  • Course GPS en direct : carte, chrono, distance, allure, temps au km annoncés, pente, dénivelé, pause auto
//  • Tracé des séances (GPS, fichiers GPX/TCX/FIT, Strava) : carte colorée selon la vitesse, profil d’altitude, temps au km
//  • Connexion Strava : import automatique des activités (via le serveur, jetons en lecture seule)
// Les tracés sont gardés dans la base du téléphone (IndexedDB), pas dans la sauvegarde principale (trop lourds).
// =====================================================================
// Fond de carte : OpenFreeMap (données OpenStreetMap) — gratuit, sans clé, sans compte, sans cookie.
const MAP_STYLES = ['https://tiles.openfreemap.org/styles/dark', 'https://tiles.openfreemap.org/styles/liberty'];
async function loadMap() {
  if (window.maplibregl) return window.maplibregl;
  if (!document.querySelector('link[data-v="maplibre"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/maplibre-gl.css'; l.dataset.v = 'maplibre'; document.head.appendChild(l); }
  await loadVendor('vendor/maplibre-gl.js'); if (!window.maplibregl) throw new Error('maplibre'); if (typeof apxProtocol === 'function') apxProtocol();
  try { await loadVendor('vendor/maplibre-contour.js'); typeof demSrc === 'function' && demSrc(); } catch (e) {} // courbes de niveau (facultatif) — à préparer AVANT la 1re carte
  return window.maplibregl;
}
// crée la carte ; si le style sombre ne répond pas, bascule sur le style clair ; onStyle() (re)pose nos calques
function mkMap(el, opt, onStyle) {
  const ml = window.maplibregl, blank = { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#0d1320' } }] };
  const m = new ml.Map(Object.assign({ container: el, style: blank, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, fadeDuration: 0 }, opt));
  m.touchZoomRotate && m.touchZoomRotate.disableRotation();
  m.on('style.load', () => { if (!m.__real) return; try { typeof reliefAdd === 'function' && reliefAdd(m); } catch (e) {} try { onStyle && onStyle(m); } catch (e) {} });
  // style chargé à part : ses tuiles passent par le cache (cartes hors ligne)
  (typeof mapStyle === 'function' ? mapStyle() : Promise.reject()).then(st => { m.__real = 1; m.setStyle(st, { diff: false }); }).catch(() => { m.__real = 1; m.setStyle(MAP_STYLES[1], { diff: false }); });
  return m;
}
const ll = p => [p[1], p[0]]; // [lat, lon] → [lon, lat]
// ---------- calculs sur un tracé : points [lat, lon, altitude|null, secondes] ----------
const hav2 = (a, b) => { const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(x))); };
function trkSimplify(P, maxN = 4000) {
  if (!P || P.length < 2) return P || []; let out = [P[0]];
  for (let i = 1; i < P.length - 1; i++) if (hav2(out.at(-1), P[i]) >= 2) out.push(P[i]);
  out.push(P.at(-1)); if (typeof trkDP === 'function') { let e = 1; out = trkDP(out, e); while (out.length > maxN && e < 200) { e *= 1.6; out = trkDP(out, e); } return out; }
  if (out.length <= maxN) return out;
  const step = (out.length - 1) / (maxN - 1), r = []; for (let i = 0; i < maxN; i++) r.push(out[Math.round(i * step)]); return r;
}
// altitude lissée (médiane glissante) : le GPS du téléphone est bruité
function altSmooth(P) { const a = P.map(p => p[2]); return a.map((v, i) => { const w = a.slice(Math.max(0, i - 3), i + 4).filter(x => x != null).sort((x, y) => x - y); return w.length ? w[w.length >> 1] : null; }); }
function trkStats(P) {
  const n = P.length, d = [0], alt = altSmooth(P); for (let i = 1; i < n; i++) d.push(d[i - 1] + hav2(P[i - 1], P[i]));
  let up = 0, dn = 0, ref = null; const cu = alt.map(v => { if (v != null) { if (ref == null) ref = v; if (v - ref >= 3) { up += v - ref; ref = v; } else if (ref - v >= 3) { dn += ref - v; ref = v; } } return up; }); // un seul calcul de D+ pour tout l’écran
  const splits = []; let k = 1, i0 = 0;
  for (let i = 1; i < n; i++) if (d[i] >= k * 1000) { const f = (k * 1000 - d[i - 1]) / Math.max(1, d[i] - d[i - 1]), t = P[i - 1][3] + f * (P[i][3] - P[i - 1][3]), t0 = splits.length ? splits.at(-1).t : P[0][3];
    splits.push({ km: k, sec: Math.round(t - t0), t, dz: Math.round(cu[i] - cu[i0]) }); k++; i0 = i; }
  const rest = d[n - 1] - (k - 1) * 1000; if (rest > 100 && n > 1) splits.push({ km: +((k - 1) + rest / 1000).toFixed(2), frac: rest / 1000, sec: Math.round(P[n - 1][3] - (splits.length ? splits.at(-1).t : P[0][3])), part: true, dz: Math.round(cu[n - 1] - cu[i0]) });
  return { dist: d[n - 1] || 0, dplus: Math.round(up), dminus: Math.round(dn), splits, d, alt, sec: n ? P[n - 1][3] - P[0][3] : 0 };
}
async function trkPut(id, P) { try { await idbPut('trk_' + id, P); } catch (e) {} }
async function trkGet(id) { if (id === '_shared_') return window.__sharedTrk; try { return await idbGet('trk_' + id); } catch (e) { return null; } }
const fmtPace = (sec, m) => m > 0 ? pace(sec / 60 / (m / 1000)) : '—';
const fmtClock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60); };

// ---------- tracé dans le détail d’une séance ----------
function trkHtml(s) {
  if (!s.trk) return '';
  return `<h3 class="sec">🗺️ Parcours ${typeof reliefBtn === 'function' ? reliefBtn() : ''}</h3>${trkSpeedLine(s)}<div class="trkmap" id="trkMap"><div class="mu small" style="padding:40px;text-align:center">Chargement de la carte…</div></div>
    <canvas id="trkAlt" class="trkalt" height="110"></canvas>${s.altSrc !== 'dem' ? `<button class="btn sm ghost w" style="margin:4px 0" onclick="demFixSession('${s.id}',1)">⛰️ Corriger l’altitude avec le relief (plus précis que le GPS du téléphone)</button>` : '<div class="mu tiny" style="margin:2px 0 6px">⛰️ Altitude lue sur le relief (modèle de terrain)</div>'}${s.id !== '_shared_' ? `<button class="btn sm w" style="margin:4px 0" onclick="rtFromSession('${s.id}')">🧭 Refaire ce parcours${s.ghost != null ? '' : ' (contre mon fantôme)'}</button>` : ''}${s.ghost != null ? `<div class="mu small" style="margin:4px 0">👻 Fantôme : <b style="color:${s.ghost <= 0 ? 'var(--ac2)' : '#fbbf24'}">${s.ghost <= 0 ? fmtClock(-s.ghost) + ' d’avance' : fmtClock(s.ghost) + ' de retard'}</b></div>` : ''}<div id="trkSplits"></div>`;
}
async function trkDraw(s) {
  const P = await trkGet(s.id), el = $('#trkMap'); if (!el) return; if (!P || P.length < 2) { el.innerHTML = '<div class="mu small" style="padding:20px;text-align:center">Tracé indisponible sur ce téléphone.</div>'; return; }
  const st = trkStats(P);
  // temps au kilomètre
  const best = Math.min(...st.splits.filter(x => !x.part).map(x => x.sec));
  $('#trkSplits').innerHTML = st.splits.length ? `<h3 class="sec">⏱️ Temps au kilomètre</h3>${st.splits.map(x => { const per = x.part ? x.sec / x.frac : x.sec, w = Math.max(8, Math.min(100, best / per * 100));
    return `<div class="split"><span>${x.part ? x.km.toFixed(2).replace('.', ',') : x.km}</span><div class="split-b"><i style="width:${w}%;${!x.part && x.sec === best ? 'background:var(--ac)' : ''}"></i></div><b>${pace(per / 60)}</b><small>${x.dz ? 'D+ ' + x.dz + ' m' : ''}</small></div>`; }).join('')}` : '';
  // profil d’altitude
  const cv = $('#trkAlt'); if (cv && st.alt.some(v => v != null)) { const W = cv.width = cv.clientWidth * 2, H = cv.height = 220, c = cv.getContext('2d'), A = st.alt.map((v, i) => [st.d[i], v]).filter(x => x[1] != null), mn = Math.min(...A.map(x => x[1])), mx = Math.max(...A.map(x => x[1])), rg = Math.max(10, mx - mn), D = st.dist || 1;
    const X = x => x / D * W, Y = y => H - 18 - (y - mn) / rg * (H - 44);
    c.beginPath(); c.moveTo(0, H); A.forEach(([x, y]) => c.lineTo(X(x), Y(y))); c.lineTo(W, H); c.closePath(); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(34,197,94,.55)'); g.addColorStop(1, 'rgba(34,197,94,.03)'); c.fillStyle = g; c.fill();
    c.beginPath(); A.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); c.strokeStyle = '#4ade80'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#94a3b8'; c.font = '22px -apple-system,system-ui'; c.fillText(`${Math.round(mx)} m`, 8, 26); c.fillText(`${Math.round(mn)} m`, 8, H - 26); c.textAlign = 'right'; c.fillText(`D+ ${st.dplus} m · ${(D / 1000).toFixed(2).replace('.', ',')} km`, W - 8, 26); } else if (cv) cv.remove();
  // carte colorée selon la vitesse
  try { await loadMap(); } catch (e) { el.innerHTML = trkSvg(P); return; }
  if (!$('#trkMap')) return; el.innerHTML = '';
  const sp = []; for (let i = 1; i < P.length; i++) { const dt = P[i][3] - P[i - 1][3]; sp.push(dt > 0 ? (st.d[i] - st.d[i - 1]) / dt : null); }
  const ok = sp.filter(v => v != null && v > 0).sort((a, b) => a - b), lo = ok[Math.floor(ok.length * .1)] || 0, hi = ok[Math.floor(ok.length * .9)] || 1;
  const col = v => { if (v == null) return '#94a3b8'; const f = Math.max(0, Math.min(1, (v - lo) / Math.max(.1, hi - lo))); return `hsl(${Math.round(f * 130)},85%,52%)`; };
  const seg = { type: 'FeatureCollection', features: [] }; for (let i = 1; i < P.length; i++) seg.features.push({ type: 'Feature', properties: { c: col(sp[i - 1]) }, geometry: { type: 'LineString', coordinates: [ll(P[i - 1]), ll(P[i])] } });
  const ends = { type: 'FeatureCollection', features: [[P[0], '#22c55e'], [P.at(-1), '#f43f5e']].map(([p, c]) => ({ type: 'Feature', properties: { c }, geometry: { type: 'Point', coordinates: ll(p) } })) };
  const bb = P.reduce((b, p) => [Math.min(b[0], p[1]), Math.min(b[1], p[0]), Math.max(b[2], p[1]), Math.max(b[3], p[0])], [180, 90, -180, -90]);
  try { window.__trkMap && window.__trkMap.remove(); } catch (e) {}
  let map; try {
    map = window.__trkMap = mkMap(el, { bounds: [[bb[0], bb[1]], [bb[2], bb[3]]], fitBoundsOptions: { padding: 22 }, interactive: true }, m => {
      if (m.getSource('seg')) return;
      m.addSource('seg', { type: 'geojson', data: seg }); m.addSource('ends', { type: 'geojson', data: ends });
      m.addLayer({ id: 'seg-casing', type: 'line', source: 'seg', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#05080f', 'line-width': 8, 'line-opacity': .55 } });
      m.addLayer({ id: 'seg', type: 'line', source: 'seg', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 5 } });
      m.addLayer({ id: 'ends', type: 'circle', source: 'ends', paint: { 'circle-radius': 7, 'circle-color': ['get', 'c'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    });
  } catch (e) { el.innerHTML = trkSvg(P); return; } // pas de WebGL : dessin simple
  el.insertAdjacentHTML('beforeend', `<div class="trk-leg"><span style="background:hsl(0,85%,52%)"></span>lent<span style="background:hsl(65,85%,52%)"></span><span style="background:hsl(130,85%,52%)"></span>rapide</div>`);
}
// secours sans carte (hors ligne) : simple dessin du parcours
function trkSvg(P) {
  const la = P.map(p => p[0]), lo = P.map(p => p[1]), a0 = Math.min(...la), a1 = Math.max(...la), o0 = Math.min(...lo), o1 = Math.max(...lo), k = Math.cos(a0 * Math.PI / 180), w = (o1 - o0) * k || 1e-4, h = a1 - a0 || 1e-4, s = 280 / Math.max(w, h);
  const pts = P.map(p => `${10 + (p[1] - o0) * k * s},${10 + (a1 - p[0]) * s}`).join(' ');
  return `<svg viewBox="0 0 ${20 + w * s} ${20 + h * s}" style="width:100%;max-height:300px"><polyline points="${pts}" fill="none" stroke="#4ade80" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg><div class="mu tiny" style="text-align:center">Carte indisponible hors ligne</div>`;
}

// ---------- course GPS en direct ----------
const GPS_KEY = 'apexfit_gps';
let G = null;
const GSP = { course: { n: 'Course', ic: '🏃', vmax: 9, ap: .7 }, velo: { n: 'Vélo', ic: '🚴', vmax: 25, ap: 1.5 }, marche: { n: 'Marche', ic: '🚶', vmax: 4, ap: .35 }, ski: { n: 'Ski', ic: '⛷️', vmax: 40, ap: .5 } };
function gpsSheet() {
  if (!('geolocation' in navigator)) return toast('GPS indisponible sur cet appareil');
  const gr = typeof guideRisk === 'function' ? guideRisk({ sp: 'course' }) : '';
  sheet(`<h2>🛰️ Sortie GPS</h2><p class="mu small" style="line-height:1.5">Tracé sur carte avec relief, chrono, vitesse, allure, pente et dénivelé en direct. <b>Gardez l’écran allumé et l’appli ouverte</b> : sur iPhone, le GPS s’arrête si l’écran se verrouille (l’appli empêche la mise en veille).</p>
    ${gr ? `<div class="tip" style="border-color:rgba(244,63,94,.5)">⚠️ ${esc(gr)}</div>` : ''}
    <div class="grid3" style="margin:12px 0">${Object.entries(GSP).map(([k, v]) => `<button class="btn ${k === 'course' ? 'pri' : ''}" data-gs="${k}" onclick="$$('[data-gs]').forEach(b=>b.classList.remove('pri'));this.classList.add('pri')">${v.ic} ${v.n}</button>`).join('')}</div>
    <label class="row tgl"><span style="flex:1">Pause automatique à l’arrêt</span><input type="checkbox" id="gAP" checked></label>
    <label class="row tgl"><span style="flex:1">Annonces vocales</span><input type="checkbox" id="gVo" ${S.voice !== false ? 'checked' : ''}></label>
    ${typeof rtBanner === 'function' ? rtBanner() : ''}
    <div class="grid2" style="margin-top:8px"><button class="btn" onclick="gmSheet(($('[data-gs].pri')||{}).dataset.gs||'course')">📊 Indicateurs</button><button class="btn" onclick="vocSheet(($('[data-gs].pri')||{}).dataset.gs||'course')">🔊 Annonces</button></div>
    <button class="btn w" style="margin-top:8px" onclick="offSheet()">📥 Cartes hors ligne</button>
    <button class="btn w" style="margin-top:8px" onclick="ivSheet()">⚡ Fractionné guidé (allure annoncée à la voix)</button>
    <button class="btn pri w" style="margin-top:12px;font-size:17px;padding:15px" onclick="gpsStart(($('[data-gs].pri')||{}).dataset?.gs||'course',$('#gAP').checked,$('#gVo').checked)">▶ Démarrer</button>`);
}
function gpsStart(sp, ap, vo, iv) {
  closeSheet(); G = { sp, ap, vo, iv: iv || null, route: typeof rtLive === 'function' && !iv ? rtLive() : null, t0: Date.now(), run: 0, pausedAt: null, paused: false, auto: false, pts: [], dist: 0, alt: [], dplus: 0, dminus: 0, vmax: 0, cs: null, dem: false, start: Date.now(), ref: null, splits: [], lastAcc: null, stillSince: null, map: null, line: null, dot: null };
  awakeOn(); gpsRender(); if (typeof gpsWarmStart === 'function') gpsWarmStart(); else gpsCount(3);
}
function gpsCount(n) {
  const el = $('#gpsCd'); if (n <= 0) { if (el) el.remove(); G.t0 = Date.now(); G.go = true; if (G.vo) say('C’est parti'); if (G.wid == null) gpsWatch(); return; }
  if (el) el.textContent = n; if (G.vo) say(String(n)); setTimeout(() => gpsCount(n - 1), 1000);
}
function gpsWatch() {
  G.wid = navigator.geolocation.watchPosition(gpsPos, e => { G.err = e.code === 1 ? 'Autorisez la localisation pour Safari (Réglages › Confidentialité › Service de localisation)' : 'Signal GPS perdu'; gpsUi(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  G.tick = setInterval(gpsUi, 1000);
}
const gpsElapsed = () => G && G.go !== false && (G.go || !G.warm) ? (G.paused ? G.run : G.run + (Date.now() - G.t0) / 1000) : 0;
function gpsPos(pos) {
  if (!G) return; if (!G.go) { if (G.warm && typeof gpsWarm === 'function') gpsWarm(pos); return; } const c = pos.coords, p = [Math.round(c.latitude * 1e6) / 1e6, Math.round(c.longitude * 1e6) / 1e6, c.altitude != null ? Math.round(c.altitude * 10) / 10 : null, Math.round(gpsElapsed())];
  G.lastAcc = c.accuracy; G.err = null; G.here = p; if (typeof gpsSpeedIn === 'function') gpsSpeedIn(c);
  if (c.accuracy > 35) return gpsUi(); // trop imprécis : on attend un meilleur signal
  let kh = -1; // filtre de Kalman : position lissée, points aberrants écartés
  if (typeof kfStep === 'function' && S.gpsKf !== false) { if (!G.kf) G.kf = kfNew(c.latitude, c.longitude, pos.timestamp, KF_SA[G.sp] || 1.5); const f = kfStep(G.kf, c.latitude, c.longitude, c.accuracy, pos.timestamp, c.speed, c.heading); if (!f) return gpsUi(); p[0] = Math.round(f.lat * 1e6) / 1e6; p[1] = Math.round(f.lon * 1e6) / 1e6; kh = f.h; }
  const last = G.pts.at(-1), v = GSP[G.sp];
  if (last) {
    const d = hav2(last, p), dt = Math.max(1, (pos.timestamp - (G.lastTs || pos.timestamp)) / 1000), spd = d / dt;
    if (spd > v.vmax * 1.6) return; // saut GPS impossible
    // pause automatique
    if (G.ap) { if (spd < v.ap) { G.stillSince = G.stillSince || Date.now(); if (!G.paused && Date.now() - G.stillSince > 12000) gpsPause(true); }
      else { G.stillSince = null; if (G.paused && G.auto) gpsResume(); } }
    if (G.paused || d < (kh >= 0 ? 1.5 : 3)) { G.lastTs = pos.timestamp; return gpsUi(); }
    G.dist += d;
  }
  G.lastTs = pos.timestamp; G.pts.push(p); if (kh >= 0 && G.kf.hist[kh]) G.kf.hist[kh].idx = G.pts.length - 1; if (G.route && typeof rtStep === 'function') rtStep(p, c.accuracy);
  // dénivelé (altitude lissée, seuil de 3 m)
  if (typeof gpsDem === 'function') { const was = G.dem; gpsDem(p); if (G.dem && !was) { /* recalcul déjà fait */ } else gpsAltStep(p[2]); } else if (p[2] != null) gpsAltStep(p[2]);
  // kilomètre passé
  const km = Math.floor(G.dist / 1000); if (km > G.splits.length) { const t = gpsElapsed(), prev = G.splits.length ? G.splits.at(-1).t : 0, sec = Math.round(t - prev); G.splits.push({ km, sec, t });
    if (G.vo && typeof vocTick !== 'function') say(`Kilomètre ${km}. ${Math.floor(sec / 60)} minutes ${sec % 60}. Total ${Math.floor(t / 60)} minutes.`); haptic([30, 60, 30]); }
  if (G.pts.length % 10 === 0) gpsPersist();
  gpsUi(); gpsMapUpd();
}
// pente sur les ~80 derniers mètres
function gpsGrade() { const P = G.pts; if (P.length < 4 || P.at(-1)[2] == null) return null; let d = 0, i = P.length - 1; while (i > 0 && d < 80) { d += hav2(P[i - 1], P[i]); i--; } if (d < 30 || P[i][2] == null) return null; return Math.max(-30, Math.min(30, (P.at(-1)[2] - P[i][2]) / d * 100)); }
function gpsCurPace() { const P = G.pts; if (P.length < 3) return null; let d = 0, i = P.length - 1; while (i > 0 && P.at(-1)[3] - P[i - 1][3] <= 30) { d += hav2(P[i - 1], P[i]); i--; } const dt = P.at(-1)[3] - P[i][3]; return dt >= 8 && d > 10 ? dt / d * 1000 : null; }
function gpsPause(auto) { if (!G || G.paused) return; G.run = gpsElapsed(); G.paused = true; G.auto = !!auto; if (G.vo) say(auto ? 'Pause automatique' : 'Pause'); gpsUi(); gpsPersist(); }
function gpsResume() { if (!G || !G.paused) return; G.t0 = Date.now(); G.paused = false; G.auto = false; G.stillSince = null; if (G.vo) say('Reprise'); gpsUi(); }
function gpsPersist() { try { localStorage.setItem(GPS_KEY, JSON.stringify({ sp: G.sp, ap: G.ap, vo: G.vo, run: gpsElapsed(), pts: G.pts, dist: G.dist, dplus: G.dplus, dminus: G.dminus, vmax: G.vmax, splits: G.splits, at: Date.now() })); } catch (e) {} }
function gpsRender() {
  let el = $('#gps'); if (!el) { el = document.createElement('div'); el.id = 'gps'; document.body.appendChild(el); } document.body.style.overflow = 'hidden';
  const v = GSP[G.sp];
  el.innerHTML = `<div class="gps-map" id="gpsMap"></div><div class="gps-top"><span>${v.ic} ${v.n}</span><span id="gpsSig">📡 recherche…</span>${reliefBtn()}<button class="relief-btn" onclick="gmSheet()" title="Indicateurs">📊</button></div>
    <div class="gps-panel">${G.iv ? '<div id="gpsIv" class="gps-iv"></div>' : ''}<div class="gps-big" id="gpsT">0:00</div>
      <div class="gps-grid" id="gpsGrid">${gmGrid()}</div>
      <div class="gps-btns"><button class="btn" id="gpsPB" onclick="G.paused?gpsResume():gpsPause()">⏸ Pause</button><button class="btn dan" onclick="gpsStop()">■ Terminer</button></div></div>
    <div class="gps-cd" id="gpsCd">3</div>`;
  loadMap().then(() => { if (!G || !$('#gpsMap')) return;
    G.map = mkMap('gpsMap', { center: [2.4, 46.6], zoom: 4.5 }, m => {
      if (m.getSource('trk')) return; m.addSource('trk', { type: 'geojson', data: gpsGeo() }); m.addSource('me', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'trk', type: 'line', source: 'trk', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#4ade80', 'line-width': 6 } });
      m.addLayer({ id: 'me', type: 'circle', source: 'me', paint: { 'circle-radius': 8, 'circle-color': '#38bdf8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } });
      if (typeof rtLayers === 'function') rtLayers(m);
      gpsMapUpd(); });
  }).catch(() => { const m = $('#gpsMap'); if (m) m.innerHTML = '<div class="mu small" style="padding:30px;text-align:center">Carte indisponible : le tracé est quand même enregistré.</div>'; });
}
function gpsGeo() { return { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: (G ? G.pts : []).map(ll) } }; }
function gpsMapUpd() {
  if (!G || !G.map) return; const h = G.here, m = G.map; if (!h || !m.getSource || !m.getSource('trk')) return;
  m.getSource('trk').setData(gpsGeo()); m.getSource('me').setData({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: ll(h) } });
  if (!G.centered) { m.jumpTo({ center: ll(h), zoom: 16 }); G.centered = true; } else m.easeTo({ center: ll(h), duration: 600 });
  if (typeof rtMapUpd === 'function') rtMapUpd(m);
}
function gpsUi() {
  if (!G || !$('#gps')) return; if (G.iv && typeof ivTick === 'function') ivTick(); const t = gpsElapsed(), set = (id, v) => { const e = $('#' + id); if (e) e.textContent = v; };
  set('gpsT', fmtClock(t)); gmUpdate(); if (typeof vocTick === 'function') vocTick();
  const sig = $('#gpsSig'); if (sig) sig.textContent = G.err ? '⚠️ ' + G.err : G.lastAcc == null ? '📡 recherche du signal…' : (G.lastAcc <= 12 ? '📡 GPS précis' : G.lastAcc <= 35 ? '📡 GPS moyen' : '📡 GPS faible') + ` ±${Math.round(G.lastAcc)} m`;
  const pb = $('#gpsPB'); if (pb) pb.textContent = G.paused ? (G.auto ? '▶ Reprendre (pause auto)' : '▶ Reprendre') : '⏸ Pause';
  $('#gps').classList.toggle('paused', G.paused);
}
function gpsStop() {
  if (!G) return; const t = gpsElapsed();
  if (G.dist < 50 && !confirm('Moins de 50 m enregistrés. Arrêter sans enregistrer ?')) return; gpsEnd();
  if (G.dist < 50) { gpsClear(); return; }
  gpsPause(); const sp = G.sp === 'marche' ? 'marche' : G.sp;
  sheet(`<h2>🏁 Bravo !</h2><div class="grid3" style="margin:10px 0"><div class="kpi"><div class="l">Distance</div><div class="v">${(G.dist / 1000).toFixed(2).replace('.', ',')}<small> km</small></div></div><div class="kpi"><div class="l">Temps</div><div class="v">${fmtClock(t)}</div></div><div class="kpi"><div class="l">${['velo', 'ski'].includes(G.sp) ? 'Vitesse moy.' : 'Allure'}</div><div class="v">${['velo', 'ski'].includes(G.sp) ? kmh(G.dist / Math.max(1, t)) + '<small> km/h</small>' : fmtPace(t, G.dist)}</div></div></div>
    <label class="f">Nom<input class="in" id="gN" value="${G.iv ? esc(G.iv.n) : GSP[G.sp].n + ' ' + (new Date().getHours() < 12 ? 'du matin' : new Date().getHours() < 18 ? 'de l’après-midi' : 'du soir')}"></label>
    <label class="f">Effort ressenti (1 = très facile, 10 = maximal)<input type="range" min="1" max="10" value="6" id="gR" oninput="$('#gRv').textContent=this.value" style="width:100%"><b id="gRv">6</b>/10</label>
    <div class="grid2" style="margin-top:12px"><button class="btn ghost" onclick="if(confirm('Supprimer cette sortie ?')){gpsClear();closeSheet()}">Supprimer</button><button class="btn pri" onclick="gpsSave('${sp}')">Enregistrer</button></div>`);
}
function gpsEnd() { try { G.map && G.map.remove(); } catch (e) {} G.map = null; if (G.wid != null) navigator.geolocation.clearWatch(G.wid); clearInterval(G.tick); clearInterval(G.warmT); const el = $('#gps'); if (el) el.remove(); document.body.style.overflow = ''; if (!S.awakeAll) awakeOff(); }
function gpsClear() { try { localStorage.removeItem(GPS_KEY); } catch (e) {} G = null; }
async function gpsSave(sp) {
  if (typeof gpsSmoothApply === 'function') gpsSmoothApply();
  const P = trkSimplify(G.pts), st = trkStats(P), id = uid(), t = gpsElapsed(), vmax = G.vmax, dem = G.dem, dmin = G.dminus;
  const s = { id, date: today(), sport: sp, nom: ($('#gN').value || GSP[G.sp].n).slice(0, 60), dur: Math.max(1, Math.round(t / 60)), dist: +(G.dist / 1000).toFixed(2), rpe: +$('#gR').value, notes: typeof ivNotes === 'function' ? ivNotes(G.iv) : '', ...(G.iv && G.iv.res.length ? { iv: G.iv.res } : {}), trk: P.length,
    ext: { src: 'gps', start: new Date(Date.now() - t * 1000).toISOString().slice(0, 16) }, splits: st.splits.filter(x => !x.part).map(x => x.sec) };
  if (SPORTS[sp] && SPORTS[sp].deniv) s.deniv = st.dplus; s.sec = Math.round(t);
  if (G.route) { s.route = G.route.n; const g = rtGhostGap(); if (g != null) s.ghost = Math.round(g); }
  if (vmax) s.vmax = +(vmax * 3.6).toFixed(1); if (st.dminus) s.dminus = st.dminus; if (dem) s.altSrc = 'dem';
  await trkPut(id, P); gpsClear(); closeSheet(); addSession(s); setTimeout(() => openSession(id), 400); if (typeof demFixSession === 'function') setTimeout(() => demFixSession(id), 1500);
}
// reprise après fermeture accidentelle de l’appli
function gpsResumeCheck() {
  let o; try { o = JSON.parse(localStorage.getItem(GPS_KEY) || 'null'); } catch (e) {} if (!o || !o.pts || !o.pts.length) return;
  if (Date.now() - o.at > 6 * 36e5) { localStorage.removeItem(GPS_KEY); return; }
  setTimeout(() => sheet(`<h2>🛰️ Sortie en cours</h2><p class="small">Une sortie GPS de <b>${(o.dist / 1000).toFixed(2).replace('.', ',')} km</b> (${fmtClock(o.run)}) a été interrompue.</p>
    <div class="grid2"><button class="btn" onclick="localStorage.removeItem('${GPS_KEY}');closeSheet()">Abandonner</button><button class="btn pri" onclick="closeSheet();gpsRestore()">Reprendre</button></div>`), 900);
}
function gpsRestore() {
  const o = JSON.parse(localStorage.getItem(GPS_KEY)); G = { sp: o.sp, ap: o.ap, vo: o.vo, t0: Date.now(), run: o.run, paused: true, auto: false, pts: o.pts, dist: o.dist, alt: o.pts.map(p => p[2]).filter(x => x != null).slice(-5), dplus: o.dplus, dminus: o.dminus || 0, vmax: o.vmax || 0, start: Date.now() - o.run * 1000, ref: null, splits: o.splits || [], go: true };
  G.here = o.pts.at(-1); awakeOn(); gpsRender(); const cd = $('#gpsCd'); if (cd) cd.remove(); gpsWatch(); gpsUi();
}

// ---------- import de fichiers : on garde aussi le tracé ----------
function trkFromImport(a) {
  if (!a || !a.trk || a.trk.length < 2) return null; const t0 = a.trk[0][3]; return trkSimplify(a.trk.map(p => [p[0], p[1], p[2], Math.round(p[3] - t0)]));
}

// ---------- Strava ----------
const STV = () => S.strava || {};
const STRAVA_TYPE = t => { t = String(t || ''); return /Ski|Snowboard|Kitesurf|Surf|Windsurf/.test(t) ? 'ski' : /Tennis|Padel|Badminton|Squash|Pickleball|Racquet/.test(t) ? 'raquette' : /Soccer|Football|Basket|Rugby|Volley|Hockey/.test(t) ? 'collectif' : /Climb/.test(t) ? 'escalade' : /Box|Martial|Judo|Kick/.test(t) ? 'combat' : /Row/.test(t) ? 'ergo' : /Run|Trail/.test(t) ? 'course' : /Ride|Velomobile|Handcycle/.test(t) ? 'velo' : /Swim/.test(t) ? 'natation' : /Walk|Hike/.test(t) ? 'marche' : /Weight|Crossfit|Workout/.test(t) ? (/Weight/.test(t) ? 'muscu' : 'hiit') : /Yoga|Pilates|Stretch/.test(t) ? 'mobilite' : 'autre'; }; // seuls les sports suivis par Bogatyr (les autres vont dans « Autre sport »)
async function stravaConnect() {
  if (!consentOk('strava')) return;
  if (!SRV()) return toast('Indiquez d’abord le serveur (Profil › Notifications et sauvegarde en ligne)');
  if (!(S.consent || {}).strava) { if (!confirm('Bogatyr va importer vos activités Strava (parcours, durée, distance, pouls). Le serveur Bogatyr garde un accès en lecture seule à Strava, que vous pouvez retirer à tout moment. Ces données ne sont visibles que par vous.\n\nContinuer ?')) return; S.consent = Object.assign(S.consent || {}, { strava: today() }); }
  S.strava = Object.assign({ k: rid(40) }, S.strava || {}); save();
  try { const r = await api('/strava/init', { k: S.strava.k, r: location.origin + location.pathname }); location.href = r.url; } catch (e) { toast('⚠️ ' + e.message, 5000); }
}
async function stravaStatus() { if (!STV().k || !SRV()) return; try { const r = await api('/strava/status', { k: STV().k }); S.strava.on = r.on; S.strava.n = r.n; save(); if (r.on && !STV().last) stravaSync(); } catch (e) {} }
async function stravaSync(manual) {
  const V = STV(); if (!V.k || !V.on || !SRV() || V.busy) return; V.busy = true;
  try {
    let added = 0, after = V.last || Math.floor(Date.now() / 1000 - 30 * 864e2), more = true, rounds = 0;
    const known = new Set(S.sessions.filter(x => x.ext && x.ext.strava).map(x => x.ext.strava)), starts = new Set(S.sessions.filter(x => x.ext && x.ext.start).map(x => x.ext.start + x.sport));
    while (more && rounds++ < 4) {
      const r = await api('/strava/acts', { k: V.k, after, max: 4 }); more = r.more;
      for (const a of r.acts) {
        after = Math.max(after, Math.floor(new Date(a.start).getTime() / 1000) + 1); if (known.has(a.id)) continue;
        const sport = STRAVA_TYPE(a.type), sp = SPORTS[sport] || SPORTS.autre, start = (a.local || a.start).slice(0, 16);
        if (starts.has(start + sport)) continue; // déjà importée par fichier
        const s = { id: uid(), date: start.slice(0, 10), sport, nom: a.name || sp.nom, dur: Math.max(1, Math.round((a.sec || a.el || 0) / 60)), rpe: 0, notes: '', ext: { src: 'strava', strava: a.id, start, hr: a.hr ? Math.round(a.hr) : null, hrmax: a.hrmax || null, kcal: a.kj ? Math.round(a.kj) : null } };
        if (sp.dist && a.m) s.dist = sp.dist === 'm' ? Math.round(a.m) : +(a.m / 1000).toFixed(2); if (sp.deniv && a.asc) s.deniv = Math.round(a.asc);
        if (a.hrs && a.hrs.length > 5) s.hrd = { avg: s.ext.hr || Math.round(a.hrs.reduce((x, y) => x + y[1], 0) / a.hrs.length), max: a.hrmax || Math.max(...a.hrs.map(x => x[1])), src: 'strava', pts: a.hrs.map(([t, v]) => [t - a.hrs[0][0], v]) };
        if (a.trk && a.trk.length > 1) { const t0 = a.trk[0][3], P = trkSimplify(a.trk.map(p => [p[0], p[1], p[2], p[3] - t0])); s.trk = P.length; await trkPut(s.id, P); }
        const hrmax = 220 - (+S.profile.age || 35), pct = s.ext.hr ? s.ext.hr / hrmax : 0; s.rpe = !pct ? 5 : pct < .6 ? 3 : pct < .7 ? 4 : pct < .78 ? 5 : pct < .85 ? 6 : pct < .9 ? 7 : 8;
        pwApply(s, a);
        S.sessions.push(s); known.add(a.id); added++; if (Array.isArray(S.profile.sports) && !S.profile.sports.includes(sport)) S.profile.sports.push(sport);
      }
      if (!r.acts.length) break;
    }
    V.last = after; V.at = Date.now(); V.n = V.n || ''; save();
    if (added) { render(); toast(`🟧 ${added} activité${added > 1 ? 's' : ''} Strava importée${added > 1 ? 's' : ''}`, 3500); checkBadges(); }
    else if (manual) toast('Strava : rien de nouveau');
  } catch (e) { if (/déconnecté/.test(e.message)) { V.on = false; save(); } if (manual) toast('⚠️ ' + e.message, 5000); }
  finally { V.busy = false; }
}
async function stravaOff() { if (!confirm('Déconnecter Strava ? Les activités déjà importées restent dans Bogatyr.')) return; try { await api('/strava/off', { k: STV().k }); } catch (e) {} delete S.strava; save(); render(); toast('Strava déconnecté'); }
function stravaCard() {
  const V = STV();
  if (V.on) return `<div class="card row" style="gap:12px;border-color:rgba(252,82,0,.5)"><span style="font-size:26px">🟧</span><div style="flex:1"><b>Strava connecté${V.n ? ' · ' + esc(V.n) : ''}</b><div class="mu tiny">Import automatique · dernier : ${V.at ? new Date(V.at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'jamais'}</div></div><div style="display:flex;flex-direction:column;gap:4px"><button class="btn sm" onclick="stravaSync(1)">Synchroniser</button><button class="btn sm ghost" onclick="stravaOff()">Déconnecter</button></div></div>`;
  return `<div class="card row" style="gap:12px;border-color:rgba(252,82,0,.5)"><span style="font-size:26px">🟧</span><div style="flex:1"><b>Connecter Strava</b><div class="mu tiny">Vos sorties (montre Garmin, Apple Watch, Coros…) arrivent toutes seules, avec parcours et pouls.</div></div><button class="btn sm pri" style="background:#fc5200;border-color:#fc5200" onclick="stravaConnect()">Connecter</button></div>`;
}
function stravaBoot() {
  const q = new URLSearchParams(location.search); if (q.get('strava') === 'ok') { history.replaceState(null, '', location.pathname); setTimeout(() => toast('🟧 Strava connecté : import des activités…', 3000), 600); }
  if (STV().k) { stravaStatus().then(() => { if (STV().on && Date.now() - (STV().at || 0) > 36e5) stravaSync(); }); }
}

function trkSpeedLine(s) {
  if (!s.dist || !s.dur) return ''; const v = s.dist / ((s.sec ? s.sec / 60 : s.dur || 1) / 60);
  return `<div class="mu small" style="margin:-4px 0 8px">🚀 Vitesse moy. <b>${v.toFixed(1).replace('.', ',')} km/h</b>${s.vmax ? ` · max <b>${String(s.vmax).replace('.', ',')} km/h</b>` : ''}${s.deniv != null ? ` · D+ <b>${s.deniv} m</b>` : ''}${s.dminus ? ` · D− <b>${s.dminus} m</b>` : ''}</div>`;
}
