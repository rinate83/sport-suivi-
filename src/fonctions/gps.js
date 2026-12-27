// ===================== Sorties GPS, cartes, fractionné, carte de chaleur =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

function heatZone(k) { const v = Math.round(weekZones()[k] * 10) / 10; toast(`${ZN[k]} : ${v} série${v > 1 ? 's' : ''} cette semaine`); }
// v22.2 : la durée affichée est la somme des étapes (30 s par muscle, le reste en cardio léger)
function warmPlan() { const min = warmMin(L), Z = sessZones().filter(k => WARM[k]).slice(0, min <= 3 ? 3 : 4); return { min, Z, card: min * 60 - Z.length * 30, ap: approachMin(L.items) }; }
function warmCard() {
  if (!L || L.tplMode || !L.items || !L.items.length || L.warmDone || L.sport === 'mobilite') return '';
  const W = warmPlan(); if (!W.min) return '';
  return `<div class="card warm"><div class="row" style="justify-content:space-between"><b>🔥 Échauffement ciblé · ${W.min} min</b><button class="btn sm ghost" onclick="L.warmDone=1;renderLive()">Passer</button></div>
    <ol class="how" style="margin:6px 0"><li>${warmCardioTxt(W.card)}</li>${W.Z.map(k => `<li>${warmTxt(k)} <span class="mu tiny">(${ZN[k]} · 30 s)</span></li>`).join('')}${W.ap ? `<li>Puis les séries d’approche du 1er gros exercice <span class="mu tiny">(≈ ${W.ap} min en plus)</span></li>` : ''}</ol>
    <div class="grid2"><button class="btn sm" onclick="countdown(${W.min * 60},'Échauffement',()=>{L.warmDone=1;renderLive()})">${ic('play')}Minuteur ${W.min} min</button><button class="btn sm pri" onclick="L.warmDone=1;renderLive();toast('🔥 Échauffé, c’est parti !')">${ic('check')}C’est fait</button></div></div>`;
}
async function loadMap() {
  if (window.maplibregl) return window.maplibregl;
  if (!document.querySelector('link[data-v="maplibre"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/maplibre-gl.css'; l.dataset.v = 'maplibre'; document.head.appendChild(l); }
  await loadVendor('vendor/maplibre-gl.js'); if (!window.maplibregl) throw new Error('maplibre'); maplibregl.setWorkerUrl(new URL('vendor/maplibre-gl-worker.js', location.href).href); if (typeof apxProtocol === 'function') apxProtocol();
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
  (typeof mapStyle === 'function' ? mapStyle() : Promise.reject()).then(st => { m.__real = 1; m.setStyle(frLabels(st), { diff: false }); }).catch(() => { m.__real = 1; m.setStyle(MAP_STYLES[1], { diff: false }); });
  return m;
}
// noms de lieux en français quand la carte les a (sinon le nom local), au lieu de l'anglais
function frLabels(st) {
  try { const fr = ['coalesce', ['get', 'name:fr'], ['get', 'name_fr'], ['get', 'name']];
    (st.layers || []).forEach(l => { const t = l.layout && l.layout['text-field']; if (!t) return; const j = JSON.stringify(t); if (/name/.test(j)) l.layout['text-field'] = fr; }); } catch (e) {}
  return st;
}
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
// ---------- tracé dans le détail d’une séance ----------
function trkHtml(s) {
  if (!s.trk) return '';
  return `<h3 class="sec">🗺️ Parcours ${typeof reliefBtn === 'function' ? reliefBtn() : ''}</h3>${trkSpeedLine(s)}<div class="trkmap" id="trkMap"><div class="mu small" style="padding:40px;text-align:center">Chargement de la carte…</div></div>
    <canvas id="trkAlt" class="trkalt" height="110"></canvas>${s.altSrc !== 'dem' ? `<button class="btn sm ghost w" style="margin:4px 0" onclick="demFixSession('${s.id}',1)">⛰️ Corriger l’altitude avec le relief (plus précis que le GPS du téléphone)</button>` : '<div class="mu tiny" style="margin:2px 0 6px">⛰️ Altitude lue sur le relief (modèle de terrain)</div>'}${s.id !== '_shared_' ? `<button class="btn sm w" style="margin:4px 0" onclick="rtFromSession('${s.id}')">🧭 Refaire ce parcours${s.ghost != null ? '' : ' (contre mon fantôme)'}</button>` : ''}${s.ghost != null ? `<div class="mu small" style="margin:4px 0">👻 Fantôme : <b style="color:${s.ghost <= 0 ? 'var(--acT2)' : '#fbbf24'}">${s.ghost <= 0 ? fmtClock(-s.ghost) + ' d’avance' : fmtClock(s.ghost) + ' de retard'}</b></div>` : ''}<div id="trkSplits"></div>`;
}
async function trkDraw(s) {
  const P = await trkGet(s.id), el = $('#trkMap'); if (!el) return; if (!P || P.length < 2) { el.innerHTML = '<div class="mu small" style="padding:20px;text-align:center">Tracé indisponible sur ce téléphone.</div>'; return; }
  const st = trkStats(P);
  // temps au kilomètre
  const best = Math.min(...st.splits.filter(x => !x.part).map(x => x.sec));
  $('#trkSplits').innerHTML = st.splits.length ? `<h3 class="sec">⏱️ Temps au kilomètre</h3>${st.splits.map(x => { const per = x.part ? x.sec / x.frac : x.sec, w = Math.max(8, Math.min(100, best / per * 100));
    return `<div class="split"><span>${x.part ? fr(x.km, 2) : x.km}</span><div class="split-b"><i style="width:${w}%;${!x.part && x.sec === best ? 'background:var(--ac)' : ''}"></i></div><b>${pace(per / 60)}</b><small>${x.dz ? 'D+ ' + x.dz + ' m' : ''}</small></div>`; }).join('')}` : '';
  // profil d’altitude
  const cv = $('#trkAlt'); if (cv && st.alt.some(v => v != null)) { const W = cv.width = cv.clientWidth * 2, H = cv.height = 220, c = cv.getContext('2d'), A = st.alt.map((v, i) => [st.d[i], v]).filter(x => x[1] != null), mn = Math.min(...A.map(x => x[1])), mx = Math.max(...A.map(x => x[1])), rg = Math.max(10, mx - mn), D = st.dist || 1;
    const X = x => x / D * W, Y = y => H - 18 - (y - mn) / rg * (H - 44);
    c.beginPath(); c.moveTo(0, H); A.forEach(([x, y]) => c.lineTo(X(x), Y(y))); c.lineTo(W, H); c.closePath(); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(34,197,94,.55)'); g.addColorStop(1, 'rgba(34,197,94,.03)'); c.fillStyle = g; c.fill();
    c.beginPath(); A.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); c.strokeStyle = '#4ade80'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#94a3b8'; c.font = '22px -apple-system,system-ui'; c.fillText(`${Math.round(mx)} m`, 8, 26); c.fillText(`${Math.round(mn)} m`, 8, H - 26); c.textAlign = 'right'; c.fillText(`D+ ${st.dplus} m · ${fr(D / 1000, 2)} km`, W - 8, 26); } else if (cv) cv.remove();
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
// v20.0 : choisir « Course » quand elle est déconseillée demande une confirmation explicite
async function gsPick(b, k) {
  if (!(await gpsAsk(k)) || !document.body.contains(b)) return;
  $$('[data-gs]').forEach(x => x.classList.remove('pri')); b.classList.add('pri');
}
function gpsSheet() {
  GPS_OK = ''; const bad = Object.keys(GSP).filter(k => sportRisk(k)), sp0 = bad.includes('course') ? 'marche' : 'course', rb = bad.length ? careWhy() : '';
  if (!('geolocation' in navigator)) return ask('GPS indisponible sur cet appareil\n\nTu peux quand même découvrir l’écran avec une simulation (rien n’est enregistré).', { ok: '🧪 Simulation', no: 'Fermer' }).then(o => { if (o) simSheet(); });
  const gr = typeof guideRisk === 'function' ? guideRisk({ sp: 'course' }) : '';
  sheet(`<h2>🛰️ Sortie GPS</h2>${IOS ? `<div class="tip" style="border-color:rgba(245,158,11,.6);margin-bottom:8px">📱 <b>Sur iPhone, ne verrouille pas l’écran</b> pendant la sortie : le GPS d’une appli web s’arrête dès que l’écran s’éteint, et la distance devient fausse. L’appli garde l’écran allumé. Tu cours avec une montre ? Mieux vaut l’importer par Strava.</div>` : ''}<p class="mu small" style="line-height:1.5">Tracé sur carte avec relief, chrono, vitesse, allure, pente et dénivelé en direct. <b>Garde l’écran allumé et l’appli ouverte</b> : sur iPhone, le GPS s’arrête si l’écran se verrouille (l’appli empêche la mise en veille).</p>
    ${gr && !rb ? `<div class="tip" style="border-color:rgba(244,63,94,.5)">⚠️ ${esc(gr)}</div>` : ''}
    ${rb ? `<div class="tip" style="margin-top:10px;border-color:rgba(251,191,36,.6)">🛡️ <b>${repOn() ? 'Bloqué pendant ta reprise' : 'Déconseillé pour l’instant'} : ${bad.map(k => GSP[k].n.toLowerCase()).join(' et ')}</b> (${esc(rb)}). Marche ou vélo conseillés.</div>` : ''}
    <div class="grid2" style="margin:12px 0">${Object.entries(GSP).map(([k, v]) => `<button class="btn ${k === sp0 ? 'pri' : ''}${bad.includes(k) ? ' gs-no' : ''}" data-gs="${k}" onclick="gsPick(this,'${k}')"${bad.includes(k) ? ` aria-label="${v.n} : ${repOn() ? 'bloqué' : 'déconseillé'}"` : ''}>${v.ic} ${v.n}${bad.includes(k) ? DOOR_BAD : ''}</button>`).join('')}</div>
    <label class="row tgl"><span style="flex:1">Pause automatique à l’arrêt</span><input type="checkbox" id="gAP" checked></label>
    <label class="row tgl"><span style="flex:1">Annonces vocales</span><input type="checkbox" id="gVo" ${S.voice !== false ? 'checked' : ''}></label>
    ${typeof rtBanner === 'function' ? rtBanner() : ''}
    <div class="grid2" style="margin-top:8px"><button class="btn" onclick="gmSheet(($('[data-gs].pri')||{}).dataset.gs||'course')">📊 Indicateurs</button><button class="btn" onclick="vocSheet(($('[data-gs].pri')||{}).dataset.gs||'course')">🔊 Annonces</button></div>
    <button class="btn w" style="margin-top:8px" onclick="offSheet()">📥 Cartes hors ligne</button>
    <button class="btn w" style="margin-top:8px" onclick="ivSheet()">⚡ Fractionné guidé ${bad.includes('course') ? '(vélo, course déconseillée)' : '(allure annoncée à la voix)'}</button>
    <button class="btn ghost w" style="margin-top:8px" onclick="simSheet()">🧪 Simulation sans GPS (démo, rien n’est enregistré)</button>
    <button class="btn pri w" style="margin-top:12px;font-size:17px;padding:15px" onclick="gpsStart(($('[data-gs].pri')||{}).dataset?.gs||'marche',$('#gAP').checked,$('#gVo').checked)">▶ Démarrer</button>`);
}
document.addEventListener('visibilitychange', () => {
  if (!G || !G.go || G.noGps) return;
  if (document.hidden) { G.hidAt = Date.now(); return; }
  if (G.hidAt) { const s = (Date.now() - G.hidAt) / 1000; G.hidAt = null; if (!G.paused && s > 20) { G.hid = (G.hid || 0) + s; toast(`⚠️ GPS coupé pendant ${s >= 90 ? Math.round(s / 60) + ' min' : Math.round(s) + ' s'} (écran verrouillé) : la distance sera sous-estimée. Garde l’écran allumé.`, 5000); } }
});
let GPS_OK = ''; // activité déconseillée déjà confirmée sur cet écran
function gpsStart(sp, ap, vo, iv) {
  if (GPS_OK !== sp && sportRisk(sp)) { gpsAsk(sp, !!iv).then(o => { if (o) gpsStart(sp, ap, vo, iv); }); return; }
  GPS_OK = ''; closeSheet(); G = { sp, ap, vo, iv: iv || null, route: typeof rtLive === 'function' && !iv ? rtLive() : null, t0: Date.now(), run: 0, pausedAt: null, paused: false, auto: false, pts: [], dist: 0, alt: [], dplus: 0, dminus: 0, vmax: 0, cs: null, dem: false, start: Date.now(), ref: null, splits: [], lastAcc: null, stillSince: null, map: null, line: null, dot: null };
  awakeOn(); gpsRender(); if (typeof gpsWarmStart === 'function') gpsWarmStart(); else gpsCount(3);
}
function gpsCount(n) {
  const el = $('#gpsCd'); if (n <= 0) { if (el) el.remove(); G.t0 = Date.now(); G.go = true; if (G.vo) say('C’est parti'); if (G.sim) { if (!G.simT) simWatch(); return; } if (G.wid == null) gpsWatch(); return; }
  if (el) el.textContent = n; if (G.vo) say(String(n)); setTimeout(() => gpsCount(n - 1), 1000);
}
function gpsWatch() {
  if (!navigator.geolocation) { gpsDenied('absent'); return; }
  G.wid = navigator.geolocation.watchPosition(gpsPos, e => { if (!G) return; if (e.code === 1) return gpsDenied(); G.err = 'Signal GPS perdu'; gpsUi(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  G.tick = setInterval(gpsUi, 1000);
}
// position refusée (ou pas de GPS) : on ne laisse jamais l'utilisateur dans une impasse
function gpsLocTip() { const ios = /iPhone|iPad|iPod/.test(navigator.userAgent); return ios ? 'Sur iPhone : Réglages › Confidentialité et sécurité › Service de localisation, puis autorise ton navigateur (ou l’appli Bogatyr) « Lorsque l’app est active ».' : 'Autorise la position pour ce site dans les réglages de ton navigateur (icône à gauche de l’adresse) ou du téléphone.'; }
function gpsDenied(why) {
  if (!G || G.noGps) return; G.denied = true; G.err = 'Position refusée';
  if (G.wid != null) { try { navigator.geolocation.clearWatch(G.wid); } catch (e) {} G.wid = null; }
  clearInterval(G.warmT); if (G.warm) G.warm.done = true;
  let cd = $('#gpsCd'); if (!cd) { cd = document.createElement('div'); cd.id = 'gpsCd'; cd.className = 'gps-cd'; const g = $('#gps'); if (g) g.appendChild(cd); }
  cd.className = 'gps-cd warm';
  cd.innerHTML = `<div class="gw"><div class="gw-i" style="animation:none">📍</div><b>${why === 'absent' ? 'Pas de GPS sur cet appareil' : 'Position refusée'}</b><p class="gw-t gw-err">Sans la position, Bogatyr ne peut mesurer ni la distance ni le parcours. ${why === 'absent' ? '' : esc(gpsLocTip())}</p>
    <button class="btn pri w" onclick="gpsNoGps()">⏱️ Chrono seul (sans distance)</button>
    <button class="btn w" style="margin-top:8px" onclick="gpsRetry()">↻ Réessayer</button>
    <button class="btn ghost w" style="margin-top:8px" onclick="gpsEnd();gpsClear()">Annuler</button></div>`;
}
function gpsRetry() { if (!G) return; G.denied = false; G.err = null; G.noGps = false; if (G.warm) { G.warm.done = false; G.warm.t = Date.now(); } const cd = $('#gpsCd'); if (cd) cd.remove(); const n = document.createElement('div'); n.id = 'gpsCd'; n.className = 'gps-cd'; $('#gps').appendChild(n); gpsWarmStart(); }
// mode « chrono seul » : clairement étiqueté, la carte est cachée, Terminer propose d'enregistrer la durée
function gpsNoGps() {
  if (!G) return; G.noGps = true; G.err = null; const cd = $('#gpsCd'); if (cd) cd.remove();
  const g = $('#gps'); if (g) g.classList.add('nogps'); const sg = $('#gpsSig'); if (sg) sg.textContent = '⏱️ Chrono seul · sans GPS';
  G.t0 = Date.now(); G.go = true; if (G.vo) say('C’est parti'); clearInterval(G.tick); G.tick = setInterval(gpsUi, 1000); gpsUi();
}
function gpsPos(pos) {
  if (!G) return; if (!G.go) { if (G.warm && typeof gpsWarm === 'function') gpsWarm(pos); return; } const c = pos.coords, p = [Math.round(c.latitude * 1e6) / 1e6, Math.round(c.longitude * 1e6) / 1e6, c.altitude != null ? Math.round(c.altitude * 10) / 10 : null, Math.round(gpsElapsed())];
  G.lastAcc = c.accuracy; G.err = null; G.here = p; if (typeof gpsSpeedIn === 'function') gpsSpeedIn(c);
  if (c.accuracy > 35) return gpsUi(); // trop imprécis : on attend un meilleur signal
  let kh = -1; // filtre de Kalman : position lissée, points aberrants écartés
  if (typeof kfStep === 'function' && S.gpsKf !== false && !G.sim) { if (!G.kf) G.kf = kfNew(c.latitude, c.longitude, pos.timestamp, KF_SA[G.sp] || 1.5); const f = kfStep(G.kf, c.latitude, c.longitude, c.accuracy, pos.timestamp, c.speed, c.heading); if (!f) return gpsUi(); p[0] = Math.round(f.lat * 1e6) / 1e6; p[1] = Math.round(f.lon * 1e6) / 1e6; kh = f.h; }
  const last = G.pts.at(-1), v = GSP[G.sp];
  if (last) {
    const d = hav2(last, p), dt = Math.max(1, (pos.timestamp - (G.lastTs || pos.timestamp)) / 1000), spd = d / dt;
    if (spd > v.vmax * 1.6) { G.rej = (G.rej || 0) + 1; if (G.rej < 4) return; G.pts.push(p); G.lastTs = pos.timestamp; G.rej = 0; return gpsUi(); } // saut GPS : ignoré, mais après 4 refus de suite on repart de ce point (ex. reprise après interruption)
    G.rej = 0;
    // pause automatique
    if (G.ap) { if (spd < v.ap) { G.stillSince = G.stillSince || Date.now(); if (!G.paused && Date.now() - G.stillSince > 12000) gpsPause(true); }
      else { G.stillSince = null; if (G.paused && G.auto) gpsResume(); } }
    if (G.paused || d < (kh >= 0 ? 1.5 : 3)) { G.lastTs = pos.timestamp; return gpsUi(); }
    if (dt > 25) { G.gap = (G.gap || 0) + dt; G.gapN = (G.gapN || 0) + 1; } // GPS coupé (écran verrouillé, appli en arrière-plan) : le trajet entre deux points est une ligne droite, la distance est sous-estimée
    G.dist += d;
  }
  G.lastTs = pos.timestamp; G.pts.push(p); if (kh >= 0 && G.kf.hist[kh]) G.kf.hist[kh].idx = G.pts.length - 1; if (G.route && typeof rtStep === 'function') rtStep(p, c.accuracy);
  // dénivelé (altitude lissée, seuil de 3 m)
  if (typeof gpsDem === 'function' && !G.sim) { const was = G.dem; gpsDem(p); if (G.dem && !was) { /* recalcul déjà fait */ } else gpsAltStep(p[2]); } else if (p[2] != null) gpsAltStep(p[2]);
  // kilomètre passé
  const km = Math.floor(G.dist / 1000); if (km > G.splits.length) { const t = gpsElapsed(), prev = G.splits.length ? G.splits.at(-1).t : 0, sec = Math.round(t - prev); G.splits.push({ km, sec, t });
    if (G.vo && typeof vocTick !== 'function') say(`Kilomètre ${km}. ${Math.floor(sec / 60)} minutes ${sec % 60}. Total ${Math.floor(t / 60)} minutes.`); haptic([30, 60, 30]); }
  if (G.pts.length % 10 === 0) gpsPersist();
  gpsUi(); gpsMapUpd();
}
// pente sur les ~80 derniers mètres
function gpsGrade() { const P = G.pts; if (P.length < 4 || P.at(-1)[2] == null) return null; let d = 0, i = P.length - 1; while (i > 0 && d < 80) { d += hav2(P[i - 1], P[i]); i--; } if (d < 30 || P[i][2] == null) return null; return Math.max(-30, Math.min(30, (P.at(-1)[2] - P[i][2]) / d * 100)); }
function gpsCurPace() { const P = G.pts; if (P.length < 3) return null; let d = 0, i = P.length - 1; while (i > 0 && P.at(-1)[3] - P[i - 1][3] <= 30) { d += hav2(P[i - 1], P[i]); i--; } const dt = P.at(-1)[3] - P[i][3]; return dt >= 8 && d > 10 ? dt / d * 1000 : null; }
function gpsPause(auto) { if (!G || G.paused) return; if (G.sim) G.sim.pauses++; G.run = gpsElapsed(); G.paused = true; G.auto = !!auto; if (G.vo) say(auto ? 'Pause automatique' : 'Pause'); gpsUi(); gpsPersist(); }
function gpsResume() { if (!G || !G.paused) return; G.t0 = Date.now(); G.paused = false; G.auto = false; G.stillSince = null; if (G.vo) say('Reprise'); gpsUi(); }
function gpsPersist() { if (G && G.sim) return; try { localStorage.setItem(GPS_KEY, JSON.stringify({ sp: G.sp, ap: G.ap, vo: G.vo, run: gpsElapsed(), pts: G.pts, dist: G.dist, dplus: G.dplus, dminus: G.dminus, vmax: G.vmax, splits: G.splits, at: Date.now() })); } catch (e) {} }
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
  const sig = $('#gpsSig'); if (sig) { sig.classList.toggle('gps-warn', !!G.err); sig.classList.toggle('sim-tag', !!G.sim); sig.textContent = G.sim ? '🧪 SIMULATION · sans GPS' : G.noGps ? '⏱️ Chrono seul · sans GPS' : G.err ? '⚠️ ' + G.err : G.lastAcc == null ? '📡 recherche du signal…' : (G.lastAcc <= 12 ? '📡 GPS précis' : G.lastAcc <= 35 ? '📡 GPS moyen' : '📡 GPS faible') + ` ±${Math.round(G.lastAcc)} m`; }
  const pb = $('#gpsPB'); if (pb) pb.textContent = G.paused ? (G.auto ? '▶ Reprendre (pause auto)' : '▶ Reprendre') : '⏸ Pause';
  $('#gps').classList.toggle('paused', G.paused);
}
async function gpsStop() {
  if (!G) return; if (G.sim) return simEnd(); const t = gpsElapsed();
  // « Terminer » répond toujours : sans tracé exploitable, on propose d'enregistrer la durée seule ou de ne rien garder
  if (G.noGps || G.dist < 50) {
    if (!G.noGps && !(await ask('Presque aucune distance captée\n\nLe GPS n’a enregistré que ' + Math.round(G.dist) + ' m. Terminer quand même ?', { ok: 'Terminer', no: 'Continuer' }))) return;
    if (!G) return; gpsPause(); gpsEnd(); const sp = G.sp === 'marche' ? 'marche' : G.sp;
    sheet(`<h2>⏱️ ${G.noGps ? 'Sortie au chrono' : 'Sortie sans tracé'}</h2><p class="mu small">Temps : <b>${fmtClock(t)}</b>. ${G.noGps ? 'Pas de GPS : ni parcours ni distance mesurés.' : 'Le GPS n’a pas capté de parcours.'} Tu peux enregistrer la durée (et la distance si tu la connais), ou ne rien garder.</p>
      <label class="f">Distance connue (km, facultatif)<input class="in" id="gDk" inputmode="decimal" placeholder="ex. 5"></label>
      ${rpeField('gR')}
      <div class="grid2" style="margin-top:12px"><button class="btn ghost" onclick="gpsClear();closeSheet();toast('Rien n’a été enregistré')">Ne rien enregistrer</button><button class="btn pri" onclick="gpsSaveTime('${sp}',${Math.round(t)})">Enregistrer la durée</button></div>`);
    return;
  }
  gpsEnd();
  gpsPause(); const sp = G.sp === 'marche' ? 'marche' : G.sp, lost = Math.round(Math.max(G.gap || 0, G.hid || 0)), bad = lost >= Math.max(90, t * .08);
  sheet(`<h2>🏁 Bravo !</h2>${bad ? `<div class="tip" style="border-color:rgba(245,158,11,.6);margin-bottom:8px">⚠️ <b>Le GPS a été coupé pendant ${Math.round(lost / 60)} min</b> (écran verrouillé ou appli en arrière-plan). Sur iPhone, une appli web ne peut pas suivre ta position écran éteint : la distance et l’allure sont <b>sous-estimées</b>.<label class="f" style="margin-top:8px">Distance réelle (km, celle de ta montre ou de Strava)<input class="in" id="gDx" inputmode="decimal" placeholder="ex. 9,79"></label></div>` : ''}<div class="grid3" style="margin:10px 0"><div class="kpi"><div class="l">Distance</div><div class="v">${fr(G.dist / 1000, 2)}<small> km</small></div></div><div class="kpi"><div class="l">Temps</div><div class="v">${fmtClock(t)}</div></div><div class="kpi"><div class="l">${['velo', 'ski'].includes(G.sp) ? 'Vitesse moy.' : 'Allure'}</div><div class="v">${['velo', 'ski'].includes(G.sp) ? kmh(G.dist / Math.max(1, t)) + '<small> km/h</small>' : fmtPace(t, G.dist)}</div></div></div>
    <label class="f">Nom<input class="in" id="gN" value="${G.iv ? esc(G.iv.n) : GSP[G.sp].n + ' ' + (new Date().getHours() < 12 ? 'du matin' : new Date().getHours() < 18 ? 'de l’après-midi' : 'du soir')}"></label>
    ${rpeField('gR')}
    <div class="grid2" style="margin-top:12px"><button class="btn ghost" onclick="ask('Supprimer cette sortie ?').then(o=>{if(o){gpsClear();closeSheet()}})">Supprimer</button><button class="btn pri" onclick="gpsSave('${sp}')">Enregistrer</button></div>`);
}
async function gpsSaveTime(sp, sec) {
  if (!(await shortOk(sec))) { gpsClear(); closeSheet(); return toast('Sortie non enregistrée'); }
  const km = parseFloat(String(($('#gDk') || {}).value || '').replace(',', '.'));
  const s = { id: uid(), date: today(), sport: sp, nom: (GSP[G && G.sp] || GSP.course).n + ' (chrono)', dur: exactDur(sec), secR: sec, sec, rpe: rpeGet('gR'), notes: 'Sans GPS', ...(km > 0 && km < 500 ? { dist: +km.toFixed(2) } : {}) };
  S.sessions.push(s); if (typeof actShare === 'function') setTimeout(() => actShare(s, true), 500); gpsClear(); save(); closeSheet(); render(); toast(`✅ ${fmtClock(sec)} enregistré${s.dist ? ' · ' + fr(s.dist, 2) + ' km' : ' (sans distance)'}`, 3200);
}
function gpsEnd() { try { G.map && G.map.remove(); } catch (e) {} G.map = null; if (G.wid != null) navigator.geolocation.clearWatch(G.wid); clearInterval(G.tick); clearInterval(G.warmT); clearInterval(G.simT); const el = $('#gps'); if (el) el.remove(); document.body.style.overflow = ''; if (!S.awakeAll) awakeOff(); }
function gpsClear() { try { localStorage.removeItem(GPS_KEY); } catch (e) {} G = null; }
async function gpsSave(sp) {
  if (G && gpsElapsed() < 120 && (G.dist || 0) < 300 && !(await shortOk(gpsElapsed()))) { gpsClear(); closeSheet(); return toast('Sortie non enregistrée'); }
  if (typeof gpsSmoothApply === 'function') gpsSmoothApply();
  const P = trkSimplify(G.pts), st = trkStats(P), id = uid(), t = gpsElapsed(), vmax = G.vmax, dem = G.dem, dmin = G.dminus;
  const s = { id, date: today(), sport: sp, nom: ($('#gN').value || GSP[G.sp].n).slice(0, 60), dur: exactDur(t), secR: Math.round(t), dist: +(G.dist / 1000).toFixed(2), rpe: rpeGet('gR'), notes: typeof ivNotes === 'function' ? ivNotes(G.iv) : '', ...(G.iv && G.iv.res.length ? { iv: G.iv.res } : {}), trk: P.length,
    ext: { src: 'gps', start: new Date(Date.now() - t * 1000).toISOString().slice(0, 16) }, splits: st.splits.filter(x => !x.part).map(x => x.sec) };
  if (SPORTS[sp] && SPORTS[sp].deniv) s.deniv = st.dplus; s.sec = Math.round(t);
  const fx = parseFloat(String(($('#gDx') || {}).value || '').replace(',', '.')); if (fx > s.dist && fx < 500) { s.distGps = s.dist; s.dist = +fx.toFixed(2); s.splits = []; s.notes = (s.notes ? s.notes + ' · ' : '') + 'Distance corrigée (GPS coupé)'; }
  if (G.gap >= 90) s.gpsGap = Math.round(G.gap);
  if (G.route) { s.route = G.route.n; const g = rtGhostGap(); if (g != null) s.ghost = Math.round(g); }
  if (vmax) s.vmax = +(vmax * 3.6).toFixed(1); if (st.dminus) s.dminus = st.dminus; if (dem) s.altSrc = 'dem';
  await trkPut(id, P); gpsClear(); closeSheet(); addSession(s); setTimeout(() => openSession(id), 400); if (typeof demFixSession === 'function') setTimeout(() => demFixSession(id), 1500);
}
// reprise après fermeture accidentelle de l’appli
function gpsResumeCheck() {
  let o; try { o = JSON.parse(localStorage.getItem(GPS_KEY) || 'null'); } catch (e) {} if (!o || !o.pts || !o.pts.length) return;
  if (Date.now() - o.at > 6 * 36e5) { localStorage.removeItem(GPS_KEY); return; }
  setTimeout(() => sheet(`<h2>🛰️ Sortie en cours</h2><p class="small">Une sortie GPS de <b>${fr(o.dist / 1000, 2)} km</b> (${fmtClock(o.run)}) a été interrompue.</p>
    <div class="grid2"><button class="btn" onclick="localStorage.removeItem('${GPS_KEY}');closeSheet()">Abandonner</button><button class="btn pri" onclick="closeSheet();gpsRestore()">Reprendre</button></div>`), 900);
}
function gpsRestore() {
  const o = JSON.parse(localStorage.getItem(GPS_KEY)); G = { sp: o.sp, ap: o.ap, vo: o.vo, t0: Date.now(), run: o.run, paused: true, auto: false, pts: o.pts, dist: o.dist, alt: o.pts.map(p => p[2]).filter(x => x != null).slice(-5), dplus: o.dplus, dminus: o.dminus || 0, vmax: o.vmax || 0, start: Date.now() - o.run * 1000, ref: null, splits: o.splits || [], go: true };
  G.here = o.pts.at(-1); G.lastTs = o.at || Date.now(); awakeOn(); gpsRender(); const cd = $('#gpsCd'); if (cd) cd.remove(); gpsWatch(); gpsUi();
}
// ---------- import de fichiers : on garde aussi le tracé ----------
function trkFromImport(a) {
  if (!a || !a.trk || a.trk.length < 2) return null; const t0 = a.trk[0][3]; return trkSimplify(a.trk.map(p => [p[0], p[1], p[2], Math.round(p[3] - t0)]));
}
async function stravaConnect() {
  if (!(await consentOk('strava'))) return;
  if (!SRV()) return toast('Services en ligne coupés : réactive-les dans Moi › Données');
  if (!(S.consent || {}).strava) { if (!await ask('Bogatyr va importer tes activités Strava (parcours, durée, distance, pouls). Le serveur Bogatyr garde un accès en lecture seule à Strava, que tu peux retirer à tout moment. Ces données ne sont visibles que par toi.\n\nContinuer ?')) return; S.consent = Object.assign(S.consent || {}, { strava: today() }); }
  S.strava = Object.assign({ k: rid(40) }, S.strava || {}); save();
  try { const r = await api('/strava/init', { k: S.strava.k, r: location.origin + location.pathname }); S.strava.pend = r.s; S.strava.pendT = Date.now(); save(); location.href = r.url; } catch (e) { toast('⚠️ ' + e.message, 5000); }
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
        if (starts.has(start + sport) || (a.start && starts.has(String(a.start).slice(0, 16) + sport))) continue; // déjà importée par fichier (heure locale ou UTC)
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
async function stravaOff() { if (!await ask('Déconnecter Strava ? Les activités déjà importées restent dans Bogatyr.')) return; try { await api('/strava/off', { k: STV().k }); } catch (e) {} delete S.strava; save(); render(); toast('Strava déconnecté'); }
// connexion finie dans un autre navigateur (ex. iPhone) : Strava affiche un code à recopier ici (sécurité : personne d'autre ne peut rattacher ton compte)
async function stravaClaim() {
  const c = ($('#stvCode') || {}).value || ''; if (!/^\d{6}$/.test(c.trim())) return toast('Saisis le code à 6 chiffres affiché après Strava');
  try { const r = await api('/strava/claim', { k: STV().k, s: STV().pend, code: c.trim() }); S.strava.on = true; S.strava.n = r.n; delete S.strava.pend; save(); render(); toast('🟧 Strava connecté : import des activités…', 3000); stravaSync(); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
function stravaCard() {
  const V = STV();
  if (!V.on && V.pend && Date.now() - (V.pendT || 0) < 15 * 6e4) return `<div class="card" style="border-color:rgba(252,82,0,.5)"><b>🟧 Terminer la connexion Strava</b><div class="mu tiny" style="margin:4px 0 8px">Si une page t’a affiché un code à 6 chiffres après Strava, saisis-le ici.</div><div class="row" style="gap:8px"><input class="in" id="stvCode" inputmode="numeric" maxlength="6" placeholder="123456" style="flex:1"><button class="btn pri sm" onclick="stravaClaim()">Valider</button></div><a class="mu tiny" onclick="delete S.strava.pend;save();render()">Annuler</a></div>`;
  if (V.on) return `<div class="card row" style="gap:12px;border-color:rgba(252,82,0,.5)"><span style="font-size:26px">🟧</span><div style="flex:1"><b>Strava connecté${V.n ? ' · ' + esc(V.n) : ''}</b><div class="mu tiny">Import automatique · dernier : ${V.at ? new Date(V.at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'jamais'}</div></div><div style="display:flex;flex-direction:column;gap:4px"><button class="btn sm" onclick="stravaSync(1)">Synchroniser</button><button class="btn sm ghost" onclick="stravaOff()">Déconnecter</button></div></div>`;
  return `<div class="card row" style="gap:12px;border-color:rgba(252,82,0,.5)"><span style="font-size:26px">🟧</span><div style="flex:1"><b>Connecter Strava</b><div class="mu tiny">Tes sorties (montre Garmin, Apple Watch, Coros…) arrivent toutes seules, avec parcours et pouls.</div></div><button class="btn sm pri" style="background:#c94000;border-color:#c94000;color:#fff" onclick="stravaConnect()">Connecter</button></div>`;
}
function stravaBoot() {
  const q = new URLSearchParams(location.search); if (q.get('strava') === 'ok') { history.replaceState(null, '', location.pathname); setTimeout(() => toast('🟧 Strava connecté : import des activités…', 3000), 600); }
  if (STV().k) { stravaStatus().then(() => { if (STV().on && Date.now() - (STV().at || 0) > 36e5) stravaSync(); }); }
  if (typeof statsSend === 'function') setTimeout(() => statsSend(), 8000);
}
function trkSpeedLine(s) {
  if (!s.dist || !s.dur) return ''; const v = s.dist / ((s.sec ? s.sec / 60 : s.dur || 1) / 60);
  return `<div class="mu small" style="margin:-4px 0 8px">🚀 Vitesse moy. <b>${fr(v, 1)} km/h</b>${s.vmax ? ` · max <b>${String(s.vmax).replace('.', ',')} km/h</b>` : ''}${s.deniv != null ? ` · D+ <b>${s.deniv} m</b>` : ''}${s.dminus ? ` · D− <b>${s.dminus} m</b>` : ''}</div>`;
}
function ivTarget(k) { const p = IVP[k]; if (!p.pct) return 0; const v = typeof perf === 'function' ? perf().vma : 0; return v ? Math.round(3600 / (v * p.pct)) : 0; }
// v26.0 : même garde-fou que la sortie GPS. Un fractionné course déconseillé n’est sélectionné qu’après « Continuer quand même » ; sinon la sélection reste sur le vélo
const ivBike = () => Object.keys(IVP).find(x => IVP[x].sp === 'velo');
async function ivPick(k) { if (!(await gpsAsk(IVP[k].sp, true))) { if (IVP[IVSEL].sp === 'course') ivSheet(ivBike()); return; } if ($('#ivT')) ivSheet(k); }
function ivSheet(k) {
  if (!('geolocation' in navigator)) return toast('GPS indisponible sur cet appareil');
  if (!k) GPS_OK = ''; const cr = doorRisk('iv'); if (k) IVSEL = k; if (cr && IVP[IVSEL].sp === 'course' && GPS_OK !== 'course') IVSEL = ivBike(); const p = IVP[IVSEL], tg = ivTarget(IVSEL), vma = typeof perf === 'function' ? perf().vma : 0;
  const rep = p.list ? p.list.join('-') + ' m' : `${p.reps} × ${p.on.m ? p.on.m + ' m' : hmin2(p.on.s)}`;
  sheet(`<h2>⚡ Fractionné GPS guidé</h2>${cr ? careTip(p.sp === 'course' ? `<b>Tu as choisi la course malgré cette raison.</b> Le vélo donne le même travail, sans choc : tu peux encore changer. Arrête si la douleur monte.` : `Fractionné en course ${repOn() ? 'bloqué' : 'déconseillé'} : <b>vélo sélectionné</b>.`) : ''}<p class="mu small" style="line-height:1.5">L’appli enchaîne échauffement, répétitions et récupérations, et <b>t’annonce à voix haute</b> l’allure à tenir, le temps de chaque répétition et quand accélérer ou ralentir.</p>
    <div class="chips" style="margin:10px 0">${Object.entries(IVP).map(([id, x]) => `<button class="chip ${id === IVSEL ? 'on' : ''}" onclick="ivPick('${id}')">${x.sp === 'velo' ? '🚴' : '🏃'} ${esc(x.n)}${cr && x.sp === 'course' ? DOOR_BAD : ''}</button>`).join('')}</div>
    <div class="card" style="padding:12px"><b>${esc(p.n)}</b><div class="mu small" style="margin-top:4px;line-height:1.6">Échauffement ${Math.round(p.wu / 60)} min · ${rep} · récupération ${hmin2(p.off)} · retour au calme ${Math.round(p.cd / 60)} min</div></div>
    <label class="f">${p.sp === 'velo' ? 'Vitesse cible (km/h, facultatif)' : 'Allure cible par km (min:s)'}<input class="in" id="ivT" inputmode="decimal" placeholder="${p.sp === 'velo' ? 'ex. 32' : 'ex. 4:00'}" value="${tg ? (p.sp === 'velo' ? '' : pace(tg / 60)) : ''}"></label>
    ${p.sp === 'course' && !vma ? '<p class="mu tiny">Astuce : renseigne ta VMA (S’entraîner › Sports › Course) et l’allure sera calculée pour toi.</p>' : p.pct ? `<p class="mu tiny">Calculée sur ta VMA de ${String(vma).replace('.', ',')} km/h (${Math.round(p.pct * 100)} %).</p>` : ''}
    <button class="btn pri w" style="margin-top:12px;font-size:17px;padding:15px" onclick="ivGo()">▶ Démarrer le fractionné</button>`);
}
function ivParse(v, sp) {
  v = String(v || '').trim().replace(',', '.'); if (!v) return 0;
  if (sp === 'velo') { const k = +v; return k > 5 ? Math.round(3600 / k) : 0; }
  const m = v.match(/^(\d{1,2})[:'h.](\d{1,2})$/); if (m) return +m[1] * 60 + +m[2]; const n = +v; return n ? Math.round(n * 60) : 0;
}
function ivBuild(k, tgt) {
  const p = IVP[k], ph = [{ k: 'wu', s: p.wu }], list = p.list || Array.from({ length: p.reps }, () => p.on.m);
  list.forEach((m, i) => { ph.push(m ? { k: 'on', m, tgt, n: i + 1, of: list.length } : { k: 'on', s: p.on.s, tgt, n: i + 1, of: list.length }); if (i < list.length - 1) ph.push({ k: 'off', s: p.off }); });
  ph.push({ k: 'cd', s: p.cd }); return { id: k, n: p.n, ph, i: -1, res: [], cue: 0 };
}
async function ivGo() { const p = IVP[IVSEL]; const tgt = ivParse($('#ivT').value, p.sp); gpsStart(p.sp, false, true, ivBuild(IVSEL, tgt)); }
function ivNext() {
  const iv = G.iv; iv.i++; const p = iv.ph[iv.i];
  if (!p) { iv.done = true; say('Fractionné terminé, bravo ! Appuie sur Terminer pour enregistrer.'); haptic([60, 80, 60]); return ivUi(); }
  iv.t = gpsElapsed(); iv.d = G.dist; iv.cue = iv.t; iv.warn = 0; beep(p.k === 'on' ? 1046 : 660, 220); haptic([40, 60, 40]);
  const tg = p.tgt ? `, allure ${ivSay(p.tgt)}` : '';
  say(p.k === 'on' ? `Répétition ${p.n} sur ${p.of}. ${p.m ? p.m + ' mètres' : hmin2(p.s)}${tg}. Go !` : p.k === 'off' ? `Récupération ${hmin2(p.s)}. Trottine.` : p.k === 'wu' ? `Échauffement ${Math.round(p.s / 60)} minutes, tranquille.` : `Retour au calme ${Math.round(p.s / 60)} minutes.`);
  ivUi();
}
function ivSay(sec) { return G.sp === 'velo' ? `${Math.round(3600 / sec)} kilomètres heure` : `${Math.floor(sec / 60)} minutes ${sec % 60 ? sec % 60 : ''}`.trim(); }
function ivTick() {
  const iv = G && G.iv; if (!iv || iv.done || !G.go) return; if (iv.i < 0) return ivNext();
  const p = iv.ph[iv.i], t = gpsElapsed() - iv.t, d = G.dist - iv.d;
  const left = p.m ? p.m - d : p.s - t;
  if (p.s && left <= 3 && left > 0 && Math.ceil(left) !== iv.bp) { iv.bp = Math.ceil(left); beep(880, 90); }
  if (p.k === 'on' && p.tgt && t > 15 && t - iv.cue >= 20) { // conseil d’allure toutes les 20 s
    const cp = gpsCurPace(); iv.cue = t;
    if (cp) { const r = cp / p.tgt; if (r > 1.05) say(G.sp === 'velo' ? 'Plus vite' : 'Accélère'); else if (r < .93) say(G.sp === 'velo' ? 'Un peu moins vite' : 'Ralentis un peu'); else if (!iv.warn++) say('Bonne allure'); }
  }
  if (left <= 0) {
    if (p.k === 'on') { const sec = Math.round(t), dist = Math.round(d), pc = dist > 20 ? Math.round(sec / dist * 1000) : 0; iv.res.push({ n: p.n, sec, m: dist, pc });
      say(`Temps ${Math.floor(sec / 60) ? Math.floor(sec / 60) + ' minute ' : ''}${sec % 60} secondes${pc ? ', allure ' + ivSay(pc) : ''}.`); }
    return ivNext();
  }
  ivUi();
}
function ivSkip() { if (G && G.iv && !G.iv.done) ivNext(); }
function ivUi() {
  const el = $('#gpsIv'), iv = G && G.iv; if (!el || !iv) return;
  if (iv.done || iv.i < 0) { el.innerHTML = `<div class="iv-ph">${iv.done ? '✅ Fractionné terminé' : '⏳ Préparation…'}</div>${ivResHtml(iv)}`; return; }
  const p = iv.ph[iv.i], t = gpsElapsed() - iv.t, d = G.dist - iv.d, left = p.m ? Math.max(0, p.m - d) : Math.max(0, p.s - t), cp = gpsCurPace();
  const last = iv.res.at(-1), ok = p.tgt && cp ? Math.abs(cp / p.tgt - 1) <= .05 : null;
  el.innerHTML = `<div class="iv-ph iv-${p.k}">${p.k === 'on' ? `⚡ ${p.n}/${p.of}` : IVLAB[p.k]} <b>${p.m ? Math.round(left) + ' m' : fmtClock(Math.ceil(left))}</b><button class="btn sm ghost" onclick="ivSkip()">Passer ▶</button></div>
    ${p.k === 'on' && p.tgt ? `<div class="iv-tg">Cible ${ivPaceTxt(p.tgt, G.sp)} · actuelle <b style="color:${ok == null ? '#94a3b8' : ok ? 'var(--acT2)' : '#fbbf24'}">${cp ? ivPaceTxt(Math.round(cp), G.sp) : '—'}</b></div>` : ''}
    ${last ? `<div class="iv-tg mu">Dernière : ${fmtClock(last.sec)}${last.pc ? ' · ' + ivPaceTxt(last.pc, G.sp) : ''}</div>` : ''}`;
}
function ivResHtml(iv) { return iv.res.length ? `<div class="iv-tg mu">${iv.res.map(r => `${r.n}. ${fmtClock(r.sec)}${r.pc ? ' (' + ivPaceTxt(r.pc, G.sp) + ')' : ''}`).join(' · ')}</div>` : ''; }
function ivNotes(iv) {
  if (!iv || !iv.res.length) return ''; const tg = iv.ph.find(p => p.tgt);
  return `${iv.n}${tg ? ' — cible ' + ivPaceTxt(tg.tgt, G.sp) : ''}\n` + iv.res.map(r => `${r.n}. ${r.m} m en ${fmtClock(r.sec)}${r.pc ? ' — ' + ivPaceTxt(r.pc, G.sp) : ''}`).join('\n');
}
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
  const Q = await demFix(P); if (!Q) { if (ask) toast('Relief indisponible (connexion ?) : réessaie plus tard'); return; }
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
function gmUpdate() { gmActive().forEach(k => { const e = $('#gm_' + k); if (e) { let v = '—'; try { v = GM[k].v(); } catch (x) {} e.textContent = v; } }); }
function gmSheet(sp) {
  sp = sp || (G && G.sp) || 'course'; GMSEL = GMSEL && GMSEL.sp === sp ? GMSEL : { sp, l: gmList(sp).slice() }; const L = GMSEL.l;
  sheet(`<h2>📊 Indicateurs en direct</h2><p class="mu small">${GSP[sp].ic} ${GSP[sp].n} · choisis jusqu’à 9 indicateurs, dans l’ordre où tu les touches.</p>
    <div class="gm-pick">${Object.entries(GM).map(([k, m]) => { const i = L.indexOf(k); return `<button class="${i >= 0 ? 'on' : ''}" onclick="gmPick('${k}')">${i >= 0 ? `<i>${i + 1}</i>` : ''}<b>${m.n}</b><small>${m.u}</small></button>`; }).join('')}</div>
    <button class="btn w" style="margin-top:12px" onclick="vocSheet('${sp}')">🔊 Annonces vocales</button>
    <div class="grid2" style="margin-top:8px"><button class="btn ghost" onclick="GMSEL.l=GM_DEF['${sp}'].slice();gmSheet('${sp}')">Par défaut</button><button class="btn pri" onclick="gmSave()">${ic('check')}Enregistrer</button></div>`);
}
function gmPick(k) { const L = GMSEL.l, i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else if (L.length >= 9) return toast('9 indicateurs maximum : retires-en un'); else L.push(k); gmSheet(GMSEL.sp); }
function gmSave() {
  if (GMSEL.l.length < 2) return toast('Choisis au moins 2 indicateurs'); S.gpsMet = S.gpsMet || {}; S.gpsMet[GMSEL.sp] = GMSEL.l.slice(); save(); closeSheet();
  const g = $('#gpsGrid'); if (g && G) { g.innerHTML = gmGrid(); gmUpdate(); } toast('✅ Indicateurs enregistrés'); GMSEL = null;
}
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
  RSEL = rtMake(s.nom || 'Mon parcours', P, s.sport, best ? { P: best.P, who: sim.length > 1 ? `ton record (${fmtDate(best.s.date, { day: 'numeric', month: 'short' })})` : 'ta sortie du ' + fmtDate(best.s.date, { day: 'numeric', month: 'short' }) } : null);
  closeSheet(); setTimeout(gpsSheet, 250);
}
function rtUseShared() {
  const o = window.__sharedRoute; if (!o) return; const P = window.__sharedTrk;
  RSEL = rtMake(o.n || 'Parcours partagé', P, o.sp, P.at(-1)[3] > 0 ? { P, who: o.f || 'ton ami' } : null); closeSheet(); setTimeout(gpsSheet, 250);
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
      toast(`🧭 ${nm} : ${fr(RSEL.tot / 1000, 1)} km chargés`);
    } catch (e) { toast('Fichier GPX illisible'); }
  }; rd.readAsText(f);
}
async function rtPick() {
  const L = S.sessions.filter(s => s.trk).slice(-30).reverse();
  sheet(`<h2>🧭 Suivre un parcours</h2><p class="mu small" style="line-height:1.5">L’appli trace le parcours sur la carte, te prévient (voix + vibration) si tu en sors et annonce la distance restante. Sur un parcours déjà fait, tu cours contre ton <b>fantôme</b> : ta meilleure sortie sur ce même parcours.</p>
    <label class="btn w" style="margin:10px 0">📂 Importer un fichier GPX<input type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml" style="display:none" onchange="rtGpx(this)"></label>
    ${RSEL ? `<button class="btn ghost w" onclick="RSEL=null;closeSheet();setTimeout(gpsSheet,250)">Retirer le parcours « ${esc(RSEL.n)} »</button>` : ''}
    <h3 class="sec">Refaire une de mes sorties</h3>${L.length ? L.map(s => `<button class="li" onclick="rtFromSession('${s.id}')"><span class="em">${(SPORTS[s.sport] || SPORTS.autre).ic}</span><span class="t"><b>${esc(s.nom || 'Sortie')}</b><small>${fmtDate(s.date, { day: 'numeric', month: 'short' })} · ${String(s.dist || 0).replace('.', ',')} km${s.dur ? ' · ' + hmin(s.dur) : ''}</small></span>${ic('right')}</button>`).join('') : '<p class="mu small">Pas encore de sortie GPS enregistrée.</p>'}`);
}
function rtBanner() {
  if (!RSEL) return `<button class="btn w" style="margin-top:8px" onclick="rtPick()">🧭 Suivre un parcours / courir contre mon fantôme</button>`;
  return `<div class="card" style="padding:10px 12px;margin:10px 0 0;border-color:rgba(251,146,60,.6)"><div class="row" style="gap:10px"><span style="font-size:24px">🧭</span><div style="flex:1"><b>${esc(RSEL.n)}</b><div class="mu tiny">${fr(RSEL.tot / 1000, 1)} km${RSEL.gh ? ` · 👻 fantôme : ${esc(RSEL.gh.who)} (${fmtClock(RSEL.gh.sec)})` : ''}</div></div><button class="btn sm ghost" onclick="rtPick()">Changer</button></div></div>`;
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
  if (b.d > thr) { if (++R.offN === 2 && !R.off) { R.off = true; haptic([200, 100, 200]); if (G.vo !== false) say(`Attention, tu quittes le parcours. Il est à ${Math.round(b.d / 10) * 10} mètres.`); } }
  else { if (R.off && b.d < thr * .7) { R.off = false; if (G.vo !== false) say('De retour sur le parcours'); haptic(40); } R.offN = 0; }
  if (!R.done && R.tot - R.prog < 30 && R.prog > R.tot * .9) { R.done = true; haptic([60, 60, 60, 60, 200]); const g = rtGhostGap(); say(`Parcours terminé !${g != null ? ` ${Math.abs(Math.round(g))} secondes ${g <= 0 ? 'd’avance sur' : 'de retard sur'} ${R.gh.who}.` : ''} Appuie sur Terminer pour enregistrer.`); }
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
function rtLayers(m) {
  const R = G && G.route; if (!R || m.getSource('route')) return;
  m.addSource('route', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: R.P.map(ll) } } });
  m.addLayer({ id: 'route-c', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#05080f', 'line-width': 9, 'line-opacity': .5 } }, m.getLayer('trk') ? 'trk' : undefined);
  m.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fb923c', 'line-width': 5, 'line-dasharray': [1.6, 1.2] } }, m.getLayer('trk') ? 'trk' : undefined);
  if (R.gh) { m.addSource('ghost', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }); m.addLayer({ id: 'ghost', type: 'circle', source: 'ghost', paint: { 'circle-radius': 8, 'circle-color': '#c084fc', 'circle-opacity': .85, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } }); }
  if (!G.here) { const bb = R.P.reduce((b, p) => [Math.min(b[0], p[1]), Math.min(b[1], p[0]), Math.max(b[2], p[1]), Math.max(b[3], p[0])], [180, 90, -180, -90]); m.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding: 30, duration: 0 }); }
}
function rtMapUpd(m) { const R = G && G.route; if (!R || !R.gh || !m.getSource('ghost') || !G.go) return; const t = gpsElapsed(); if (t > R.gh.sec + 5) return; m.getSource('ghost').setData({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: ll(ghPos(R.gh, t)) } }); }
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
function vocSheet(sp) {
  sp = sp || (G && G.sp) || 'course'; if (!VOCSEL || VOCSEL.sp !== sp) VOCSEL = { sp, ...JSON.parse(JSON.stringify(vocCfg(sp))) }; const C = VOCSEL;
  sheet(`<h2>🔊 Annonces vocales</h2><p class="mu small">${GSP[sp].ic} ${GSP[sp].n} · quand et quoi annoncer (écouteurs conseillés).</p>
    <h3 class="sec">Quand</h3><div class="chips" style="flex-wrap:wrap">${Object.entries(VOC_F).map(([k, x]) => `<button class="chip ${C.f === k ? 'on' : ''}" onclick="VOCSEL.f='${k}';vocSheet('${sp}')">${x.n}</button>`).join('')}</div>
    <h3 class="sec">Quoi (dans l’ordre)</h3><div class="gm-pick">${Object.entries(VOC_IT).map(([k, n]) => { const i = C.it.indexOf(k); return `<button class="${i >= 0 ? 'on' : ''}" onclick="vocPick('${k}')">${i >= 0 ? `<i>${i + 1}</i>` : ''}<b style="font-size:12px">${n}</b></button>`; }).join('')}</div>
    <button class="btn w" style="margin-top:12px" onclick="vocTest()">▶️ Écouter un exemple</button>
    <div class="grid2" style="margin-top:8px"><button class="btn ghost" onclick="VOCSEL=null;S.voc&&delete S.voc['${sp}'];save();vocSheet('${sp}')">Par défaut</button><button class="btn pri" onclick="S.voc=S.voc||{};S.voc['${sp}']={f:VOCSEL.f,it:VOCSEL.it.slice()};save();closeSheet();if(G){G.vocN=null}toast('✅ Annonces enregistrées')">${ic('check')}Enregistrer</button></div>`);
}
function vocPick(k) { const L = VOCSEL.it, i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else L.push(k); vocSheet(VOCSEL.sp); }
function vocTest() { const st = VOC_F[VOCSEL.f]; if (!st.m && !st.s) return toast('Annonces désactivées'); say(vocText(VOCSEL, st, { mark: st.m ? st.m * 3 : 0, dist: st.m ? st.m * 3 : 3400, t: 1012, segT: 331, segD: 1100, cur: 318, vit: 3.2, dplus: 42, rest: 2400, gap: -14, who: 'ton record' })); }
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
async function offDownload(bb, n) {
  if (typeof caches === 'undefined') return toast('Stockage hors ligne indisponible sur ce navigateur');
  if (!navigator.onLine) return toast('Connecte-toi à Internet pour télécharger la carte');
  let L; try { L = await offUrls(bb); } catch (e) { return toast('Carte indisponible : réessaie plus tard'); }
  const all = [...L.fixed, ...L.tiles]; if (L.tiles.length > 6000) return toast('Zone trop grande : choisis un rayon plus petit');
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
  const c = await caches.open(MAPC); OFFDL = { n: all.length, ok: 0, bytes: 0, stop: false }; offProgress();
  let i = 0; const worker = async () => { while (i < all.length && !OFFDL.stop) { const u = all[i++]; try { if (!(await c.match(u))) { const r = await fetch(u, { mode: 'cors' }); if (r.ok || r.status === 204) { const b = await r.clone().arrayBuffer(); OFFDL.bytes += b.byteLength; await c.put(u, r); } } } catch (e) {} OFFDL.ok++; if (OFFDL.ok % 15 === 0) offProgress(); } };
  await Promise.all(Array.from({ length: 6 }, worker));
  if (OFFDL.stop) { OFFDL = null; return offSheet(); }
  S.offMaps = (S.offMaps || []).concat({ id: uid(), n, bb, date: today(), tiles: L.tiles.length, kb: Math.round(OFFDL.bytes / 1024) }); save(); OFFDL = null;
  haptic([40, 60, 40]); toast(`✅ Carte « ${n} » disponible hors ligne`); offSheet();
}
function offProgress() { const e = $('#offP'); if (!e || !OFFDL) return; e.innerHTML = `<div class="pbar" style="height:8px"><i style="width:${Math.round(OFFDL.ok / OFFDL.n * 100)}%"></i></div><div class="mu small" style="margin-top:6px">${OFFDL.ok} / ${OFFDL.n} éléments · ${fr(OFFDL.bytes / 1048576, 1)} Mo</div><button class="btn sm ghost" style="margin-top:6px" onclick="OFFDL.stop=true">Arrêter</button>`; }
async function offDelete(id) {
  const Z = (S.offMaps || []).find(z => z.id === id); if (!Z || !await ask(`Supprimer la carte « ${Z.n} » ?`)) return;
  try { const keep = new Set(); for (const o of S.offMaps) if (o.id !== id) (await offUrls(o.bb)).tiles.forEach(u => keep.add(u)); const c = await caches.open(MAPC), L = await offUrls(Z.bb); await Promise.all(L.tiles.filter(u => !keep.has(u)).map(u => c.delete(u))); } catch (e) {}
  S.offMaps = S.offMaps.filter(z => z.id !== id); save(); offSheet();
}
async function offSheet() {
  let est = ''; try { const e = await navigator.storage.estimate(); est = `Espace utilisé par l’appli : ${(e.usage / 1048576).toFixed(0)} Mo`; } catch (x) {}
  const Z = S.offMaps || [];
  sheet(`<h2>📥 Cartes hors ligne</h2><p class="mu small" style="line-height:1.5">Télécharge une zone avant de partir (trail, montagne, étranger) : la carte, le relief et les courbes de niveau s’afficheront sans réseau. Le GPS, lui, fonctionne toujours sans réseau.</p>
    <div id="offP"></div>
    <h3 class="sec">Autour de ma position</h3><div class="grid3">${[5, 10, 20].map(k => `<button class="btn" onclick="offHere(${k})">${k} km</button>`).join('')}</div><p class="mu tiny">≈ ${[5, 10, 20].map(k => `${k} km : ${offEst(k)} Mo`).join(' · ')}</p>
    ${RSEL ? `<button class="btn w" style="margin-top:8px" onclick="offRoute()">🧭 Autour du parcours « ${esc(RSEL.n)} »</button>` : ''}
    <h3 class="sec">Mes zones</h3>${Z.length ? Z.map(z => `<div class="li"><span class="em">🗺️</span><span class="t"><b>${esc(z.n)}</b><small>${fmtDate(z.date, { day: 'numeric', month: 'short' })} · ${fr(z.kb / 1024, 1)} Mo</small></span><button class="btn sm ghost" onclick="offDelete('${z.id}')">Supprimer</button></div>`).join('') : '<p class="mu small">Aucune zone téléchargée.</p>'}
    <p class="mu tiny" style="margin-top:10px">${est}${est ? ' · ' : ''}Sur iPhone, ouvre l’appli de temps en temps : iOS peut effacer les données d’un site inutilisé pendant plusieurs semaines.</p>`);
  if (OFFDL) offProgress();
}
function offHere(km) {
  toast('📡 Recherche de ta position…');
  navigator.geolocation.getCurrentPosition(p => offDownload(bbAround(p.coords.latitude, p.coords.longitude, km), `Rayon ${km} km · ${fmtDate(today(), { day: 'numeric', month: 'short' })}`), () => toast('Position introuvable : autorise la localisation'), { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  setTimeout(() => { const e = $('#offP'); if (e) e.innerHTML = '<div class="mu small">Préparation…</div>'; }, 50);
}
function offRoute() { const P = RSEL.P, bb = P.reduce((b, p) => [Math.min(b[0], p[1]), Math.min(b[1], p[0]), Math.max(b[2], p[1]), Math.max(b[3], p[0])], [180, 90, -180, -90]), m = .015; offDownload([bb[0] - m, bb[1] - m, bb[2] + m, bb[3] + m], RSEL.n); }
function defiBoard(rows, mePseudo) {
  const [k, n, u] = defiCur(); rows = [...(rows || [])];
  if (rows.length && rows.every(r => r.ms === undefined)) return '<div class="mu small" style="padding:8px 0">Le serveur se met à jour : le défi apparaîtra d’ici quelques minutes.</div>';
  rows = rows.filter(r => r.mo === moKey() || r.me).sort((a, b) => (b[k] || 0) - (a[k] || 0)); if (!rows.length) return '<div class="mu small" style="padding:8px 0">Personne n’a encore marqué de points ce mois-ci.</div>';
  return rows.map((r, i) => { const me = r.me || (mePseudo && r.p === mePseudo); return `<div class="lb ${me ? 'me' : ''}"><span class="lb-n">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="lb-a">${emo(r.a || '💪')}</span><span class="lb-p"><b>${esc(r.p)}</b></span><span class="lb-v"><b>${defiVal(r, k)}</b><small>${u}</small></span></div>`; }).join('');
}
function defiHead() {
  const [k, n, u, icn] = defiCur(), d = new Date(), end = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate(), me = monthStats();
  return `<div class="row" style="gap:10px;margin:2px 0 8px"><span style="font-size:26px">${icn}</span><div style="flex:1"><b>Défi de ${d.toLocaleDateString('fr-FR', { month: 'long' })} : ${n.toLowerCase()}</b><div class="mu tiny">${end ? `Encore ${end} jour${end > 1 ? 's' : ''}` : 'Dernier jour !'} · toi : <b>${defiVal(me, k)} ${u}</b> · les sorties Strava ne comptent pas</div></div></div>`;
}
function pdfSheet() {
  const d = new Date(), M = [0, 1, 2, 3].map(i => moKey(new Date(d.getFullYear(), d.getMonth() - i, 15)));
  sheet(`<h2>📄 Bilan mensuel (PDF)</h2><p class="mu small" style="line-height:1.5">Un document clair à garder ou à envoyer à ton coach, kiné ou médecin : séances, sports, régularité, corps, tests et records du mois. Il est créé sur ton téléphone : rien n’est envoyé à un serveur.</p>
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
  T(`${P.prenom || ''}${P.age ? ' · ' + P.age + ' ans' : ''}${P.obj ? ' · objectif : ' + (OBJ[P.obj] || P.obj) : ''}`, M, 30.5, { s: 9, c: [148, 163, 184] }); T(`Généré le ${fmtDate(today(), { day: 'numeric', month: 'long', year: 'numeric' })}`, W - M, 30.5, { s: 8, c: [148, 163, 184], al: 'right' });
  y = 44;
  // chiffres clés
  const K = [['Séances', ms.ms, ms.ms - mp.ms], ['Heures', Math.round(ms.mm / 6) / 10, Math.round((ms.mm - mp.mm) / 6) / 10], ['Kilomètres', ms.mk, ms.mk - mp.mk], ['Jours actifs', ms.mj, ms.mj - mp.mj]], bw = (W - 2 * M - 9) / 4;
  K.forEach(([l, v, dv], i) => { const x = M + i * (bw + 3); doc.setFillColor(241, 245, 249); doc.roundedRect(x, y, bw, 22, 2, 2, 'F'); T(String(v).replace('.', ','), x + bw / 2, y + 10, { b: 1, s: 16, al: 'center', c: [15, 23, 42] }); T(l, x + bw / 2, y + 15.5, { s: 8, al: 'center', c: [100, 116, 139] }); if (LP.length) T(`${dv >= 0 ? '+' : ''}${String(dv).replace('.', ',')} vs mois préc.`, x + bw / 2, y + 19.5, { s: 7, al: 'center', c: dv >= 0 ? [5, 150, 105] : [220, 38, 38] }); });
  y += 30;
  const weeks = Math.max(1, (new Date(dEnd) - new Date(d0)) / 864e5 / 7 + 1 / 7), per = ms.ms / weeks, nD = Math.max(1, Math.round(weeks * 7)), want = Math.round([...Array(nD)].reduce((a, _, i) => a + goalOn(ymdAdd(d0, i)), 0) / nD * 10) / 10, soft = [...Array(nD)].some((_, i) => goalOn(ymdAdd(d0, i)) < (+S.profile.jours || 3));
  T(`Régularité : ${fr(per, 1)} séance(s) par semaine en moyenne (objectif : ${fr(want, 1).replace(/,0$/, '')}${soft ? ', adapté à ta reprise' : ''}). ${per >= want * .9 ? 'Objectif tenu, bravo.' : per >= want * .6 ? 'Presque : vise une séance de plus par semaine.' : soft ? 'Rien à rattraper : reprends à ton rythme.' : 'À renforcer : des séances courtes mais régulières valent mieux que rien.'}`, M, y, { s: 9.5 }); y += 4;
  // histogramme par semaine (lundi → dimanche, heure locale)
  function addD(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  H2('Activité semaine par semaine');
  const wk = []; for (let d = monday(parseD(d0)); ymd(d) <= dEnd; d = addD(d, 7)) { const a = ymd(d), b = ymd(addD(d, 6)); const X = L.filter(s => s.date >= a && s.date <= b); wk.push({ l: fmtDate(a < d0 ? d0 : a, { day: 'numeric', month: 'short' }), n: X.length, m: X.reduce((t, s) => t + (+s.dur || 0), 0) }); }
  const mx = Math.max(60, ...wk.map(w => w.m)), ch = 34, cw = (W - 2 * M) / wk.length; need(ch + 12);
  wk.forEach((w, i) => { const h = w.m / mx * ch, x = M + i * cw + cw * .2; doc.setFillColor(16, 185, 129); doc.rect(x, y + ch - h, cw * .6, h, 'F'); T(w.m ? (w.m < 60 ? `${w.m} min` : `${String(Math.round(w.m / 6) / 10).replace('.', ',')} h`) : '-', x + cw * .3, y + ch - h - 1.5, { s: 7.5, al: 'center', c: [71, 85, 105] }); T(`sem. du ${w.l}`, x + cw * .3, y + ch + 4.5, { s: 7, al: 'center', c: [100, 116, 139] }); T(`${w.n} séance${w.n > 1 ? 's' : ''}`, x + cw * .3, y + ch + 8, { s: 7, al: 'center', c: [100, 116, 139] }); });
  doc.setDrawColor(203, 213, 225); doc.line(M, y + ch, W - M, y + ch); y += ch + 12;
  // par sport
  H2('Par sport'); const by = {}; L.forEach(s => { const b = by[s.sport] = by[s.sport] || { n: 0, m: 0, d: 0, z: 0 }; b.n++; b.m += +s.dur || 0; b.d += distKm(s); b.z += +s.deniv || 0; });
  const cols = [M, M + 62, M + 88, M + 118, M + 150]; [['Sport', 'Séances', 'Durée', 'Distance', 'D+']].concat(Object.entries(by).sort((a, b) => b[1].m - a[1].m).map(([k, b]) => [(SPORTS[k] || SPORTS.autre).nom, b.n, hmin(b.m), b.d ? fr(b.d, 1) + ' km' : '-', b.z ? Math.round(b.z) + ' m' : '-'])).forEach((r, i) => { need(7); if (i === 0) { doc.setFillColor(241, 245, 249); doc.rect(M, y - 4.5, W - 2 * M, 6.5, 'F'); } r.forEach((c, j) => T(c, cols[j] + 1, y, { s: 9, b: i === 0 })); y += 6.5; });
  if (!L.length) { T('Aucune séance ce mois-ci.', M, y, { s: 9.5 }); y += 6; }
  // records
  H2('Records et progrès du mois'); const rec = [];
  const before = S.sessions.filter(s => s.date < d0), bestE = (A, mv) => { let b = 0; const slow = mvSlow(mv); A.forEach(s => (s.items || []).forEach(it => it.mv === mv && tpKeep(it, slow).forEach(z => { if (z.done && z.w !== 'E' && +z.kg && +z.reps && +z.reps <= 12) b = Math.max(b, e1rm(+z.kg, +z.reps)); }))); return b; };
  const mvs = [...new Set(L.flatMap(s => (s.items || []).map(it => it.mv)))]; mvs.forEach(mv => { const a = bestE(L, mv), b = bestE(before, mv); if (a && a > b * 1.005) rec.push([`${mvName({ mv })} : 1RM estimé ${Math.round(a)} kg`, b ? `+${Math.round(a - b)} kg` : 'premier record']); });
  const runs = L.filter(s => ['course', 'velo', 'marche', 'ski', 'ergo', 'natation'].includes(s.sport) && s.dist && s.dur); const far = runs.slice().sort((a, b) => distKm(b) - distKm(a))[0]; if (far) rec.push([`Plus longue sortie : ${(SPORTS[far.sport] || {}).nom} ${fr(distKm(far), 1)} km en ${hmin(far.dur)}`, fmtDate(far.date, { day: 'numeric', month: 'short' })]);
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
  if (RD.length || rpe.length) { H2('Forme et ressenti'); if (rpe.length) { T(`Effort moyen ressenti (RPE) : ${fr(rpe.reduce((a, b) => a + b, 0) / rpe.length, 1)} / 10`, M + 1, y, { s: 9.5 }); y += 6; }
    if (RD.length) { const av = k => fr(RD.reduce((a, r) => a + (+r[k] || 3), 0) / RD.length, 1); T(`Bilans de forme : ${RD.length} · sommeil ${av('sleep')}/5 · énergie ${av('energy')}/5 · courbatures ${av('sore')}/5 · stress ${av('stress')}/5`, M + 1, y, { s: 9.5 }); y += 6; } }
  if (S.prog) { const p = PROGRAMS.find(x => x.id === S.prog.id); if (p) { H2('Programme suivi'); T(`${p.nom} : ${S.prog.done.length} séance(s) faites au total`, M + 1, y, { s: 9.5 }); y += 6; } }
  if (withH && typeof healthZones === 'function') { const z = healthZones(); if (z.length) { H2('Santé'); T(`Zones à protéger déclarées : ${z.map(k => (H_ZONES()[k] || k)).join(', ')}`, M + 1, y, { s: 9.5 }); y += 6; } }
  // pied de page
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); T(`Bogatyr · bilan de ${mName} · document personnel, sans valeur médicale · page ${i}/${n}`, W / 2, 291, { s: 7.5, al: 'center', c: [148, 163, 184] }); }
  const name = `Bogatyr-bilan-${mo}.pdf`, blob = doc.output('blob'), file = new File([blob], name, { type: 'application/pdf' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: `Bilan Bogatyr — ${mName}` }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast('✅ Bilan PDF créé');
}
function kfNew(lat, lon, tms, sa) {
  const r = lat * Math.PI / 180;
  return { lat0: lat, lon0: lon, kx: 111412.84 * Math.cos(r) - 93.5 * Math.cos(3 * r), ky: 111132.92 - 559.82 * Math.cos(2 * r) + 1.175 * Math.cos(4 * r), t: tms, sa, n: 0, rej: 0, ax: null, ay: null, hist: [] };
}
function kfPred(a, dt, sa) {
  const [x, v] = a.x, P = a.P, q = sa * sa, d2 = dt * dt, d3 = d2 * dt, d4 = d3 * dt;
  return { x: [x + v * dt, v], P: [[P[0][0] + dt * (P[1][0] + P[0][1]) + d2 * P[1][1] + q * d4 / 4, P[0][1] + dt * P[1][1] + q * d3 / 2], [P[1][0] + dt * P[1][1] + q * d3 / 2, P[1][1] + q * d2]] };
}
function kfUpdPos(a, z, R) { const P = a.P, S = P[0][0] + R, K0 = P[0][0] / S, K1 = P[1][0] / S, e = z - a.x[0]; return { x: [a.x[0] + K0 * e, a.x[1] + K1 * e], P: [[(1 - K0) * P[0][0], (1 - K0) * P[0][1]], [P[1][0] - K1 * P[0][0], P[1][1] - K1 * P[0][1]]] }; }
function kfUpdVel(a, z, R) { const P = a.P, S = P[1][1] + R, K0 = P[0][1] / S, K1 = P[1][1] / S, e = z - a.x[1]; return { x: [a.x[0] + K0 * e, a.x[1] + K1 * e], P: [[P[0][0] - K0 * P[1][0], P[0][1] - K0 * P[1][1]], [(1 - K1) * P[1][0], (1 - K1) * P[1][1]]] }; }
// une mesure GPS → position filtrée (ou null si point aberrant)
function kfStep(K, lat, lon, acc, tms, spd, hdg) {
  const zx = (lon - K.lon0) * K.kx, zy = (lat - K.lat0) * K.ky, R = Math.max(3, acc || 10) ** 2;
  let dt = (tms - K.t) / 1000; if (!(dt > 0)) dt = .2;
  if (!K.ax || dt > 30 || K.rej >= 6) { // (ré)initialisation : premier point, longue coupure ou trop de rejets d’affilée (sortie de tunnel)
    K.ax = { x: [zx, 0], P: [[R, 0], [0, 9]] }; K.ay = { x: [zy, 0], P: [[R, 0], [0, 9]] }; K.t = tms; K.rej = 0; K.n++;
    K.hist.push({ fx: kfCopy(K.ax), fy: kfCopy(K.ay), px: kfCopy(K.ax), py: kfCopy(K.ay), dt: 0, reset: 1, idx: -1 });
    return { lat, lon, h: K.hist.length - 1 };
  }
  const px = kfPred(K.ax, dt, K.sa), py = kfPred(K.ay, dt, K.sa), ex = zx - px.x[0], ey = zy - py.x[0];
  const m2 = ex * ex / (px.P[0][0] + R) + ey * ey / (py.P[0][0] + R);
  if (m2 > 13.8 && K.n > 3) { K.rej++; return null; } // hors de l’ellipse à 99,9 % : saut GPS
  K.rej = 0; let ax = kfUpdPos(px, zx, R), ay = kfUpdPos(py, zy, R);
  if (spd != null && spd >= 0) { // vitesse Doppler : bien plus fiable que la position pour la vitesse
    if (spd < .3) { const Rv = .09; ax = kfUpdVel(ax, 0, Rv); ay = kfUpdVel(ay, 0, Rv); }
    else if (hdg != null && !isNaN(hdg) && hdg >= 0) { const Rv = (.3 + .05 * spd) ** 2, h = hdg * Math.PI / 180; ax = kfUpdVel(ax, spd * Math.sin(h), Rv); ay = kfUpdVel(ay, spd * Math.cos(h), Rv); }
  }
  K.ax = ax; K.ay = ay; K.t = tms; K.n++;
  K.hist.push({ fx: kfCopy(ax), fy: kfCopy(ay), px, py, dt, idx: -1 }); if (K.hist.length > 40000) K.hist.shift();
  return { lat: K.lat0 + ay.x[0] / K.ky, lon: K.lon0 + ax.x[0] / K.kx, h: K.hist.length - 1 };
}
// lissage arrière (RTS) : chaque point profite aussi des mesures qui suivent
function kfSmooth(K) {
  const H = K.hist, n = H.length; if (n < 3) return H.map(h => [K.lat0 + h.fy.x[0] / K.ky, K.lon0 + h.fx.x[0] / K.kx]);
  const sm = (key, pk) => {
    const out = new Array(n); out[n - 1] = kfCopy(H[n - 1][key]);
    for (let k = n - 2; k >= 0; k--) {
      const f = H[k][key], nx = H[k + 1]; if (nx.reset) { out[k] = kfCopy(f); continue; }
      const p = nx[pk], dt = nx.dt, Pf = f.P, Pp = p.P, det = Pp[0][0] * Pp[1][1] - Pp[0][1] * Pp[1][0]; if (Math.abs(det) < 1e-12) { out[k] = kfCopy(f); continue; }
      const iP = [[Pp[1][1] / det, -Pp[0][1] / det], [-Pp[1][0] / det, Pp[0][0] / det]];
      const PF = [[Pf[0][0] + Pf[0][1] * dt, Pf[0][1]], [Pf[1][0] + Pf[1][1] * dt, Pf[1][1]]]; // Pf·Fᵀ
      const C = [[PF[0][0] * iP[0][0] + PF[0][1] * iP[1][0], PF[0][0] * iP[0][1] + PF[0][1] * iP[1][1]], [PF[1][0] * iP[0][0] + PF[1][1] * iP[1][0], PF[1][0] * iP[0][1] + PF[1][1] * iP[1][1]]];
      const d0 = out[k + 1].x[0] - p.x[0], d1 = out[k + 1].x[1] - p.x[1];
      out[k] = { x: [f.x[0] + C[0][0] * d0 + C[0][1] * d1, f.x[1] + C[1][0] * d0 + C[1][1] * d1], P: Pf };
    }
    return out;
  };
  const X = sm('fx', 'px'), Y = sm('fy', 'py');
  return H.map((h, i) => [K.lat0 + Y[i].x[0] / K.ky, K.lon0 + X[i].x[0] / K.kx]);
}
// au moment d’enregistrer : remplace le tracé par sa version lissée et recalcule la distance
function gpsSmoothApply() {
  if (!G || !G.kf || G.smoothed) return; G.smoothed = true;
  try {
    const sm = kfSmooth(G.kf); G.kf.hist.forEach((h, i) => { if (h.idx >= 0 && G.pts[h.idx]) { G.pts[h.idx][0] = Math.round(sm[i][0] * 1e6) / 1e6; G.pts[h.idx][1] = Math.round(sm[i][1] * 1e6) / 1e6; } });
    let d = 0; for (let i = 1; i < G.pts.length; i++) d += hav2(G.pts[i - 1], G.pts[i]);
    if (d > 0 && Math.abs(d - G.dist) < G.dist * .1) G.dist = d; // garde-fou : on ne remplace que si l’écart reste raisonnable
  } catch (e) {}
}
// simplification qui garde les virages (Douglas-Peucker) au lieu d’un échantillonnage régulier
function trkDP(P, eps) {
  if (P.length < 3) return P; const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; const st = [[0, P.length - 1]];
  const k = Math.cos(P[0][0] * Math.PI / 180) * 111320, ky = 110540;
  while (st.length) { const [a, b] = st.pop(); let md = 0, mi = -1; const ax = P[a][1] * k, ay = P[a][0] * ky, bx = P[b][1] * k, by = P[b][0] * ky, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9;
    for (let i = a + 1; i < b; i++) { const px = P[i][1] * k, py = P[i][0] * ky, f = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)), d = Math.hypot(px - ax - f * dx, py - ay - f * dy); if (d > md) { md = d; mi = i; } }
    if (md > eps && mi > 0) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
  return P.filter((p, i) => keep[i]);
}
// ---------- calibrage avant le départ ----------
function gpsWarmStart() {
  G.warm = { t: Date.now(), good: 0, done: false }; gpsWatch();
  const cd = $('#gpsCd'); if (cd) { cd.classList.add('warm'); cd.innerHTML = `<div class="gw"><div class="gw-i">📡</div><b>Calibrage du GPS</b><div class="gw-a" id="gwA">recherche…</div><div class="gw-t" id="gwT">Reste immobile à l’extérieur, quelques secondes</div><button class="btn sm" onclick="gpsGo()">Partir maintenant</button></div>`; }
  G.warmT = setInterval(() => { if (!G || G.warm.done) return clearInterval(G && G.warmT); const s = (Date.now() - G.warm.t) / 1000;
    if (G.warm.okAt && Date.now() - G.warm.okAt > 3500) gpsGo(); // signal précis stable (l’iPhone n’envoie pas toujours une position par seconde à l’arrêt)
    else if (s > 20 && G.lastAcc != null && G.lastAcc <= 30) gpsGo();
    else if (s > 12 && (G.lastAcc == null || G.lastAcc > 80)) { const t = $('#gwT'); if (t) { t.classList.add('gw-err'); t.textContent = 'Signal faible : éloigne-toi des bâtiments, ou vérifie que la position exacte est autorisée. ' + gpsLocTip(); } } }, 1000);
}
function gpsWarm(pos) {
  const c = pos.coords; G.lastAcc = c.accuracy; G.err = null; G.here = [c.latitude, c.longitude, null, 0];
  if (!G.kf) G.kf = kfNew(c.latitude, c.longitude, pos.timestamp, KF_SA[G.sp] || 1.5);
  if (c.accuracy <= 50) kfStep(G.kf, c.latitude, c.longitude, c.accuracy, pos.timestamp, c.speed, c.heading); // le filtre converge pendant l’attente
  const tg = ['velo', 'ski'].includes(G.sp) ? 20 : 15; G.warm.good = c.accuracy <= tg ? G.warm.good + 1 : 0; if (c.accuracy <= tg) G.warm.okAt = G.warm.okAt || Date.now(); else G.warm.okAt = 0;
  const a = $('#gwA'); if (a) { a.textContent = `précision ±${Math.round(c.accuracy)} m`; a.style.color = c.accuracy <= tg ? '#4ade80' : c.accuracy <= 30 ? '#fbbf24' : '#f87171'; }
  try { gpsMapUpd(); } catch (e) {}
  if (G.warm.good >= 3) gpsGo();
}
function gpsGo() {
  if (!G || !G.warm || G.warm.done) return; G.warm.done = true; clearInterval(G.warmT);
  if (G.kf) G.kf.hist.length = 0; // on repart d’un historique propre (le filtre, lui, a déjà convergé)
  const cd = $('#gpsCd'); if (cd) { cd.classList.remove('warm'); cd.textContent = '3'; } gpsCount(3);
}
// ---------- échauffement cardio adapté ----------
// v20.0 : échauffement adapté au matériel et aux jambes douloureuses (pas de fentes ni de montées sur pointes)
function warmTxt(k) {
  const leg = lowerRisk().some(z => ['cheville', 'jambe', 'genou'].includes(z)), M = S.profile.mat || ['aucun'], band = M.includes('salle') || M.includes('elastique');
  if (leg && k === 'quadris') return '10 squats lents, amplitude confortable, sans douleur';
  if (leg && k === 'mollets') return 'cercles de chevilles assis : 20 s par pied';
  if (!band && k === 'dorsaux') return M.includes('barre') ? '20 s de suspension à la barre' : '10 « superman » au sol + cercles de bras';
  if (!band && k === 'milieudos') return '10 Y-T-W allongé sur le ventre, sans charge';
  return WARM[k];
}
function warmCardioTxt(sec = 90) {
  const low = lowerRisk().length > 0; // antécédent ou douleur du jour aux jambes : pas de sauts à l’échauffement
  const d = secTxt(sec); return low ? `${d} de cardio léger sans sauter (marche sur place, vélo ou rameur)` : `${d} de cardio léger (jumping jacks, corde, rameur)`;
}
function heatSheet() {
  const has = S.sessions.filter(s => s.trk).length;
  const chips = (A, key) => A.map(([k, l]) => `<button class="chip ${HEAT[key] === k ? 'on' : ''}" onclick="HEAT.${key}=${typeof k === 'string' ? `'${k}'` : k};heatSheet()">${l}</button>`).join('');
  sheet(`<h2>🔥 Carte de chaleur</h2><p class="mu small">Toutes tes sorties GPS superposées : plus un trait est vif, plus tu y passes souvent.</p>
    ${has ? `<div class="chips" style="margin:8px 0 4px">${chips([['all', 'Tout'], ['course', '🏃 Course'], ['velo', '🚴 Vélo'], ['marche', '🚶 Marche'], ['autre', 'Autres']], 'sp')}</div>
    <div class="chips" style="margin:0 0 8px">${chips([[90, '3 mois'], [365, '1 an'], [0, 'Depuis le début']], 'per')}</div>
    <div class="trkmap" id="heatMap" style="height:56vh"><div class="mu small" style="padding:40px;text-align:center">Chargement de tes parcours…</div></div><div class="mu tiny" id="heatInfo" style="margin-top:6px"></div>`
    : `<div class="card mu small" style="text-align:center;padding:24px">Aucune sortie avec tracé GPS pour l’instant.<br>Enregistre une sortie avec <b>Sortie GPS</b> ou importe-les depuis Strava ou un fichier GPX.</div>`}`);
  if (has) setTimeout(heatDraw, 60);
}
async function heatDraw() {
  const el = $('#heatMap'); if (!el) return; const from = HEAT.per ? ymd(new Date(Date.now() - HEAT.per * 864e5)) : '';
  const L = S.sessions.filter(s => s.trk && s.date >= from && (HEAT.sp === 'all' || s.sport === HEAT.sp || (HEAT.sp === 'autre' && !['course', 'velo', 'marche'].includes(s.sport))));
  const T = []; for (const s of L) { const P = await trkGet(s.id); if (P && P.length > 1) T.push({ s, P: P.length > 600 ? P.filter((_, i) => i % Math.ceil(P.length / 600) === 0 || i === P.length - 1) : P }); }
  if (!$('#heatMap')) return;
  if (!T.length) { el.innerHTML = '<div class="mu small" style="padding:30px;text-align:center">Aucun parcours pour ce filtre.</div>'; $('#heatInfo').textContent = ''; return; }
  // zone principale : le secteur (≈ 50 km) où démarrent le plus de sorties, pour ne pas dézoomer sur un voyage
  const cell = p => Math.round(p[0] * 2) + ':' + Math.round(p[1] * 2), cnt = {}; T.forEach(t => cnt[cell(t.P[0])] = (cnt[cell(t.P[0])] || 0) + 1);
  const home = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0], near = T.filter(t => cell(t.P[0]) === home);
  const bb = near.flatMap(t => t.P).reduce((b, p) => [Math.min(b[0], p[1]), Math.min(b[1], p[0]), Math.max(b[2], p[1]), Math.max(b[3], p[0])], [180, 90, -180, -90]);
  const km = T.reduce((a, t) => a + distKm(t.s), 0);
  $('#heatInfo').innerHTML = `${T.length} sortie${T.length > 1 ? 's' : ''} · ${Math.round(km).toLocaleString('fr-FR')} km${near.length < T.length ? ` · carte centrée sur ton secteur principal (${near.length} sorties), dézoome pour voir les autres` : ''}`;
  const gj = { type: 'FeatureCollection', features: T.map(t => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: t.P.map(ll) } })) };
  try { await loadMap(); } catch (e) { el.innerHTML = heatSvg(near.length ? near : T); return; }
  if (!$('#heatMap')) return; el.innerHTML = '';
  try { window.__heatMap && window.__heatMap.remove(); } catch (e) {}
  try {
    window.__heatMap = mkMap(el, { bounds: [[bb[0], bb[1]], [bb[2], bb[3]]], fitBoundsOptions: { padding: 24 }, interactive: true }, m => {
      if (m.getSource('heat')) return; m.addSource('heat', { type: 'geojson', data: gj });
      m.addLayer({ id: 'heat-glow', type: 'line', source: 'heat', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ff3d00', 'line-width': 7, 'line-opacity': .08, 'line-blur': 4 } });
      m.addLayer({ id: 'heat', type: 'line', source: 'heat', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffb020', 'line-width': 2.2, 'line-opacity': Math.max(.18, Math.min(.6, 3 / Math.sqrt(T.length))) } });
    });
  } catch (e) { el.innerHTML = heatSvg(near.length ? near : T); return; }
  // hors ligne / fond de carte injoignable : on bascule sur le dessin simple
  setTimeout(() => { const m = window.__heatMap; if ($('#heatMap') && m && !(m.getSource && m.getSource('heat'))) { try { m.remove(); } catch (e) {} $('#heatMap').innerHTML = heatSvg(near.length ? near : T); } }, 7000);
}
// secours sans carte : traits superposés en SVG
function heatSvg(T) {
  const P = T.flatMap(t => t.P), a0 = Math.min(...P.map(p => p[0])), a1 = Math.max(...P.map(p => p[0])), o0 = Math.min(...P.map(p => p[1])), o1 = Math.max(...P.map(p => p[1]));
  const k = Math.cos(a0 * Math.PI / 180), w = (o1 - o0) * k || 1e-4, h = a1 - a0 || 1e-4, sc = 300 / Math.max(w, h);
  return `<svg viewBox="-10 -10 ${w * sc + 20} ${h * sc + 20}" style="width:100%;height:100%;background:#0d1320">${T.map(t => `<polyline fill="none" stroke="#ffb020" stroke-opacity=".35" stroke-width="1.6" stroke-linejoin="round" points="${t.P.map(p => `${((p[1] - o0) * k * sc).toFixed(1)},${((a1 - p[0]) * sc).toFixed(1)}`).join(' ')}"/>`).join('')}</svg>`;
}
