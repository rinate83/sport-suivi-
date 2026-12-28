// ---------- v28.0 : un seul moteur pour toutes les courbes ----------
// En tête : la valeur et son évolution ; dessous : la courbe, peu de repères, le record marqué. Glisser le doigt lit chaque point.
// series = [{ n, pts: [[x, y]], col, dash, nodots }] ; x = date en ms (ou toute grandeur avec opt.tlab).
const CHQ = new WeakMap();
const chNum = (v, u) => { const a = Math.abs(v), d = a >= 100 || Math.abs(v - Math.round(v)) < .05 ? 0 : 1; return (u === 'min' && a >= 60 ? hmin(Math.round(v)) : fr(v, d) + (u ? '\u202f' + u : '')); };
function chTicks(lo, hi, n = 3) {
  const raw = (hi - lo) / n || 1, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= raw * .99) || raw, out = [];
  for (let v = Math.floor(lo / st) * st; v <= hi + st * .999; v += st) out.push(Math.round(v * 1e6) / 1e6); return out;
}
// courbe lissée qui passe par chaque point sans jamais dépasser entre deux (monotone) : aucun faux sommet
function chPath(g, P) {
  const n = P.length; g.moveTo(P[0][0], P[0][1]); if (n < 3) { P.slice(1).forEach(p => g.lineTo(p[0], p[1])); return; }
  const d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / Math.max(1e-6, P[i + 1][0] - P[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  for (let i = 0; i < n - 1; i++) { const h = (P[i + 1][0] - P[i][0]) / 3; g.bezierCurveTo(P[i][0] + h, P[i][1] + m[i] * h, P[i + 1][0] - h, P[i + 1][1] - m[i + 1] * h, P[i + 1][0], P[i + 1][1]); }
}
function chInk() { const c = getComputedStyle(document.body), v = (k, d) => (c.getPropertyValue(k) || '').trim() || d; return { tx: v('--tx', '#eef2f9'), mu: v('--mu', '#93a0b8'), line: v('--line', '#1f2a3d'), card: v('--card', '#111827'), ac: v('--acT', v('--ac', '#22c55e')), light: document.body.classList.contains('light') }; }
const chDay = (t, y) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', ...(y ? { year: 'numeric' } : {}) });
function chDraw(c, series, opt = {}) {
  if (!c) return; const ser = series.map(s => ({ ...s, pts: [...s.pts].filter(p => isFinite(p[1])).sort((a, b) => a[0] - b[0]).reduce((L, p) => { const q = L.at(-1); if (q && q[0] === p[0] && !opt.bars) { if (!opt.rec || p[1] > q[1]) L[L.length - 1] = p; } else L.push(p); return L; }, []) })); // deux séances le même jour : un seul point
  const Q = { ser, opt, cur: null, k: 1 }; CHQ.set(c, Q); chPaint(c); chTouch(c);
  // v30.0 : la courbe se trace la première fois qu’elle est vue ; ensuite seulement si ses données changent
  const sig = 'ch' + JSON.stringify(ser.map(s => s.pts)); if (MV.done.has(sig) || reduced() || !ser.some(s => s.pts.length > 1)) return;
  mvSee(c, () => { if (MV.done.has(sig) || mvHid(c) || CHQ.get(c) !== Q) return; MV.done.add(sig); mvRun(700, k => { if (CHQ.get(c) !== Q) return; Q.k = Q.cur != null ? 1 : k; chPaint(c); }, c); });
}
function chPaint(c) {
  const Q = CHQ.get(c); if (!Q) return; const { ser, opt } = Q, w = c.clientWidth || 320, h = opt.h || 210, k = Math.min(3, window.devicePixelRatio || 2), g = c.getContext('2d'), I = chInk(), F = (z, b = 500) => `${b} ${z}px -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,Roboto,sans-serif`;
  c.width = Math.round(w * k); c.height = Math.round(h * k); c.style.height = h + 'px'; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
  const main = ser.filter(s => !s.dash && s.pts.length), all = ser.flatMap(s => s.pts), col = (s, i) => !s.col || s.col === 'ac' ? (ser.length > 1 ? PAL[i % PAL.length] : I.ac) : s.col;
  if (!all.length || !main.length) { g.fillStyle = I.mu; g.font = F(13); g.textAlign = 'center'; g.fillText(opt.vide || 'Pas encore assez de données', w / 2, h / 2); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Pas encore assez de données'); return; }
  const S0 = main[0], one = opt.head !== false && main.length === 1, top = one ? 58 : main.length > 1 ? 26 : 16, bot = 24, u = opt.u || '', tl = opt.tlab || (t => chDay(t));
  let t0 = Math.min(...all.map(p => p[0])), t1 = Math.max(...all.map(p => p[0])); const lo0 = Math.min(...all.map(p => p[1])), hi0 = Math.max(...all.map(p => p[1])), sp = hi0 - lo0 || Math.max(1, Math.abs(hi0) * .1);
  const T = opt.ticks || (opt.bars ? chTicks(0, hi0 || 1) : chTicks(Math.max(lo0 >= 0 ? 0 : -1e9, lo0 - sp * .12), hi0 + sp * .05)), lo = T[0], hi = T.at(-1);
  g.font = F(11); const gut = Math.max(...T.map(v => g.measureText(chNum(v)).width)) + 10, L = 2, R = w - gut, B = h - bot, n0 = S0.pts.length, bw = opt.bars ? (R - L) / n0 : 0;
  if (t0 === t1) { t0 -= 864e5; t1 += 864e5; }
  const X = opt.bars ? (t, i) => L + bw * (i + .5) : t => L + 7 + (t - t0) / (t1 - t0) * (R - L - 14), Y = v => B - (v - lo) / (hi - lo || 1) * (B - top);
  // repères : traits fins, valeurs à droite (là où la courbe se termine)
  g.lineWidth = 1; g.textAlign = 'right'; g.textBaseline = 'middle';
  T.forEach((v, i) => { g.strokeStyle = I.line; g.globalAlpha = i ? .75 : 1; g.beginPath(); g.moveTo(L, Math.round(Y(v)) + .5); g.lineTo(R, Math.round(Y(v)) + .5); g.stroke(); g.globalAlpha = 1; g.fillStyle = I.mu; g.fillText(chNum(v), w - 1, Y(v)); });
  g.textBaseline = 'alphabetic'; let edge = -1e9;
  const labs = opt.bars ? S0.pts.map((p, i) => [X(p[0], i), tl(p[0])]).filter((_, i) => i % Math.max(1, Math.ceil(n0 / 4)) === 0) : [0, 1, 2, 3].map(i => t0 + (t1 - t0) * i / 3).map(t => [X(t), tl(t)]);
  labs.filter((x, i) => !i || x[1] !== labs[i - 1][1]).forEach(([x, s]) => { const z = g.measureText(s).width, p = Math.max(L, Math.min(R - z, x - z / 2)); if (p < edge + 10) return; g.textAlign = 'left'; g.fillText(s, p, h - 6); edge = p + z; });
  const cur = Q.cur;
  if (opt.bars) {
    const av = S0.pts.reduce((a, p) => a + p[1], 0) / n0, cc = col(S0, 0), wd = Math.min(24, bw * .62);
    S0.pts.forEach((p, i) => { const on = cur != null ? i === cur : i === n0 - 1, y = B - (B - Y(p[1])) * Q.k, hh = B - y; g.globalAlpha = on ? 1 : .42; g.fillStyle = cc; if (p[1] > 0) { g.beginPath(); const r = Math.min(4, wd / 2, hh), x = X(p[0], i) - wd / 2; g.moveTo(x, B); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.lineTo(x + wd - r, y); g.quadraticCurveTo(x + wd, y, x + wd, y + r); g.lineTo(x + wd, B); g.fill(); } g.globalAlpha = 1; });
    if (av > 0) { g.setLineDash([3, 4]); g.strokeStyle = I.mu; g.beginPath(); g.moveTo(L, Y(av)); g.lineTo(R, Y(av)); g.stroke(); g.setLineDash([]); }
    const p = S0.pts[cur ?? n0 - 1], ref = av; chHead(g, F, I, w, chNum(p[1], u), cur == null ? (opt.now || 'Cette semaine') : 'Semaine du ' + chDay(p[0]), `moyenne ${chNum(ref, u)}`, I.mu);
  } else {
    if (Q.k < 1) { g.save(); g.beginPath(); g.rect(0, 0, L + (w - L) * Q.k, h); g.clip(); }
    ser.forEach((s, i) => { if (!s.pts.length) return; const cc = col(s, i), P = s.pts.map(p => [X(p[0]), Y(p[1])]);
      if (main.length === 1 && !s.dash) { const G = g.createLinearGradient(0, top, 0, B); G.addColorStop(0, chA(cc, .28)); G.addColorStop(1, chA(cc, 0)); g.beginPath(); chPath(g, P); g.lineTo(P.at(-1)[0], B); g.lineTo(P[0][0], B); g.closePath(); g.fillStyle = G; g.fill(); }
      if (s.dash) g.setLineDash([5, 5]); g.beginPath(); chPath(g, P); g.strokeStyle = cc; g.lineWidth = s.dash ? 1.5 : 2.25; g.lineJoin = g.lineCap = 'round'; g.stroke(); g.setLineDash([]);
      if (s.dash || s.nodots) return; const dot = (p, r, f) => { g.beginPath(); g.arc(p[0], p[1], r + 2, 0, 7); g.fillStyle = I.card; g.fill(); g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fillStyle = f; g.fill(); };
      if (main.length === 1 && P.length <= 14) P.forEach(p => dot(p, 2.2, cc)); if (cur == null) dot(P.at(-1), 4.5, cc);
      if (one && opt.rec && P.length > 2) { let b = 0; s.pts.forEach((p, j) => { if (p[1] > s.pts[b][1]) b = j; }); if (cur == null) { const gold = I.light ? '#9a6700' : '#fbbf24'; dot(P[b], 4.5, gold); if (b < P.length - 1) { g.font = F(11, 700); g.fillStyle = gold; const t = 'Record ' + chNum(s.pts[b][1], u), z = g.measureText(t).width; g.textAlign = 'left'; g.fillText(t, Math.max(L, Math.min(R - z, P[b][0] - z / 2)), P[b][1] - 10); } } } });
    if (Q.k < 1) g.restore();
    const at = (s, t) => s.pts.reduce((b, p) => Math.abs(p[0] - t) < Math.abs(b[0] - t) ? p : b, s.pts[0]);
    if (cur != null) {
      const x = X(cur); g.strokeStyle = I.mu; g.lineWidth = 1; g.beginPath(); g.moveTo(x, top - 4); g.lineTo(x, B); g.stroke();
      const rows = main.map(s => [s, at(s, cur)]).filter(([s, p]) => main.length === 1 || Math.abs(X(p[0]) - x) < 24 || s.nodots);
      rows.forEach(([s, p]) => { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 7, 0, 7); g.fillStyle = I.card; g.fill(); g.beginPath(); g.arc(X(p[0]), Y(p[1]), 5, 0, 7); g.fillStyle = col(s, ser.indexOf(s)); g.fill(); });
      if (!one && rows.length) { g.font = F(12, 650); const W = Math.max(...rows.map(([s, p]) => g.measureText(chCut(s.n) + '  ' + chNum(p[1], u)).width)) + 34, H = 26 + rows.length * 18, x0 = x + 12 + W > w ? Math.max(0, x - 12 - W) : x + 12, y0 = top;
        g.fillStyle = I.card; g.strokeStyle = I.line; rr(g, x0, y0, W, H, 10); g.fill(); g.stroke(); g.textAlign = 'left'; g.fillStyle = I.mu; g.font = F(11); g.fillText(tl(rows[0][1][0]), x0 + 10, y0 + 16);
        rows.forEach(([s, p], i) => { const y = y0 + 34 + i * 18; g.beginPath(); g.arc(x0 + 14, y - 4, 4, 0, 7); g.fillStyle = col(s, ser.indexOf(s)); g.fill(); g.font = F(12); g.fillStyle = I.tx; g.textAlign = 'left'; g.fillText(chCut(s.n), x0 + 24, y); g.font = F(12, 700); g.textAlign = 'right'; g.fillText(chNum(p[1], u), x0 + W - 10, y); }); }
    }
    if (one) { const P = S0.pts, a = P[0], z = cur != null ? at(S0, cur) : P.at(-1), d = z[1] - a[1], pc = a[1] ? Math.round(d / a[1] * 100) : 0, good = opt.sens ? d * opt.sens > 0 : null;
      if (opt.head) chHead(g, F, I, w, ...opt.head(z, cur != null)); else chHead(g, F, I, w, chNum(z[1], u), cur != null ? chDay(z[0], 1) : (opt.lab || ''), P.length < 2 ? '' : `${d >= 0 ? '+' : '−'}${chNum(Math.abs(d), u)}${pc && opt.pc !== false ? ` (${d >= 0 ? '+' : '−'}${Math.abs(pc)}\u202f%)` : ''} depuis le ${chDay(a[0])}`, good == null || !d ? I.mu : good ? I.ac : I.light ? '#be123c' : '#fb7185'); }
  }
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', main.map(s => `${s.n || opt.lab || 'Courbe'} : de ${chNum(s.pts[0][1], u)} à ${chNum(s.pts.at(-1)[1], u)}, ${s.pts.length} points`).join('. '));
}
const chCut = t => { t = String(t || ''); return t.length > 22 ? t.slice(0, 21) + '…' : t; };
const chA = (c, a) => { const m = /^#([0-9a-f]{6})$/i.exec(c); return m ? `rgba(${[0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)).join(',')},${a})` : /^rgb\(/.test(c) ? c.replace('rgb(', 'rgba(').replace(')', `,${a})`) : c; };
function chHead(g, F, I, w, big, lab, sub, cc) {
  g.textAlign = 'left'; g.fillStyle = I.tx; g.font = F(26, 750); g.fillText(big, 2, 25); const x = 2 + g.measureText(big).width + 10; g.font = F(12, 600); g.fillStyle = I.mu;
  let t = lab; while (t && g.measureText(t).width > w - x - 4 && t.length > 4) t = t.slice(0, -2) + '…'; g.fillText(t || '', x, 24); if (sub) { g.font = F(12, 650); g.fillStyle = cc; g.fillText(sub, 2, 43); }
}
// lecture au doigt : horizontal seulement, la page continue de défiler à la verticale
function chTouch(c) {
  if (c.dataset.cht) return; c.dataset.cht = 1; c.style.touchAction = 'pan-y'; let raf = 0;
  const mv = e => { const Q = CHQ.get(c); if (!Q) return; const main = Q.ser.filter(s => !s.dash && s.pts.length); if (!main.length) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; let v;
    if (Q.opt.bars) { const n = main[0].pts.length; v = Math.max(0, Math.min(n - 1, Math.floor(x * 1.12 * n))); } else { const A = Q.ser.flatMap(s => s.pts).map(p => p[0]), a = Math.min(...A), b = Math.max(...A), t = a + Math.max(0, Math.min(1, x * 1.12)) * (b - a), M = main.flatMap(s => s.pts); v = M.reduce((q, p) => Math.abs(p[0] - t) < Math.abs(q - t) ? p[0] : q, M[0][0]); }
    if (v === Q.cur) return; Q.cur = v; haptic(4); cancelAnimationFrame(raf); raf = requestAnimationFrame(() => chPaint(c)); };
  const out = () => { const Q = CHQ.get(c); if (Q && Q.cur != null) { Q.cur = null; chPaint(c); } };
  c.addEventListener('pointerdown', mv); c.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !e.pressure && !e.buttons) return; mv(e); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => c.addEventListener(k, () => setTimeout(out, 900)));
}
// anciennes portes : mêmes appels, nouveau dessin. pts = [[AAAA-MM-JJ, valeur]]
function drawLine(c, pts, col, bars, zoom, opt = {}) { chDraw(c, [{ pts: pts.map(p => [parseD(p[0]).getTime(), p[1]]), col }], { h: 210, bars: !!bars, ...opt }); }
function multiLine(c, series, opt = {}) { chDraw(c, series, { ...opt, h: (opt.h || 440) / 2 }); }
