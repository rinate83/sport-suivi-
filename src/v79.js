// ===================== v7.8 — GPS haute précision =====================
// 1) le GPS démarre AVANT le compte à rebours et attend un signal précis (calibrage)
// 2) filtre de Kalman (position + vitesse Doppler) : supprime le bruit et les points aberrants en direct
// 3) lissage avant/arrière (Rauch-Tung-Striebel) à l’enregistrement : tracé final encore plus fidèle
// 4) tracé gardé jusqu’à 4 000 points (simplification qui conserve les virages)

const KF_SA = { course: 1.2, marche: .8, velo: 2.5, ski: 3.5 }; // accélération typique (m/s²)
function kfNew(lat, lon, tms, sa) {
  const r = lat * Math.PI / 180;
  return { lat0: lat, lon0: lon, kx: 111412.84 * Math.cos(r) - 93.5 * Math.cos(3 * r), ky: 111132.92 - 559.82 * Math.cos(2 * r) + 1.175 * Math.cos(4 * r), t: tms, sa, n: 0, rej: 0, ax: null, ay: null, hist: [] };
}
const kfCopy = a => ({ x: a.x.slice(), P: [a.P[0].slice(), a.P[1].slice()] });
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
  const cd = $('#gpsCd'); if (cd) { cd.classList.add('warm'); cd.innerHTML = `<div class="gw"><div class="gw-i">📡</div><b>Calibrage du GPS</b><div class="gw-a" id="gwA">recherche…</div><div class="gw-t" id="gwT">Restez immobile à l’extérieur, quelques secondes</div><button class="btn sm" onclick="gpsGo()">Partir maintenant</button></div>`; }
  G.warmT = setInterval(() => { if (!G || G.warm.done) return clearInterval(G && G.warmT); const s = (Date.now() - G.warm.t) / 1000;
    if (G.warm.okAt && Date.now() - G.warm.okAt > 3500) gpsGo(); // signal précis stable (l’iPhone n’envoie pas toujours une position par seconde à l’arrêt)
    else if (s > 20 && G.lastAcc != null && G.lastAcc <= 30) gpsGo();
    else if (s > 12 && (G.lastAcc == null || G.lastAcc > 80)) { const t = $('#gwT'); if (t) t.innerHTML = 'Signal faible. Sur iPhone, vérifiez <b>Réglages › Confidentialité › Service de localisation › Sites Safari › Position exacte</b>, et éloignez-vous des bâtiments.'; } }, 1000);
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
