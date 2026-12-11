// ===================== v12.3 — les 5 dernières secondes se voient =====================
// Pour tous les chronos : fin d’effort = pulsation ROUGE sur les bords de l’écran + gros compte à rebours,
// fin de récupération = pulsation VERTE (« ça repart »).
// Règle de sécurité (WCAG 2.3.1, épilepsie photosensible) : pas plus de 3 flashs par seconde, le rouge étant le plus à risque.
// → ici 1 seule pulsation douce par seconde, limitée aux bords (vignette), jamais un écran plein qui clignote ;
// si le téléphone demande « réduire les animations », le cadre reste fixe sans pulser. Désactivable dans Profil › Affichage.
let FFX = { n: 0, k: '' };
function ffNow() {
  const now = Date.now(), r = (end, k) => ({ rem: (end - now) / 1000, k });
  try {
    if (typeof CT !== 'undefined' && CT && !CT.pause && CT.ph[CT.i]) return r(CT.end, CT.ph[CT.i][0] === 'w' ? 'eff' : 'rec');
    if (typeof AB !== 'undefined' && AB && !AB.pause && AB.ph[AB.i]) return r(AB.end, AB.ph[AB.i][0] === 'w' ? 'eff' : 'rec');
    if (typeof GD !== 'undefined' && GD && !GD.pause && GD.ph[GD.i]) { const t = GD.ph[GD.i][2]; if (t === 'w' || t === 'r') return r(GD.end, t === 'w' ? 'eff' : 'rec'); }
    if (typeof WT !== 'undefined' && WT && !WT.done && document.getElementById('wCl')) {
      if (WT.cd > 0) return { rem: WT.cd, k: 'rec' };
      if (WT.t0) { const el = (now - WT.t0) / 1000, w = WT.w;
        if (w.type === 'emom') return { rem: 60 - el % 60, k: 'eff' };
        if (w.type === 'tabata') { const p = el % 30; return p < 20 ? { rem: 20 - p, k: 'eff' } : { rem: 30 - p, k: 'rec' }; }
        if (WT.tot && w.type !== 'time') return { rem: WT.tot - el, k: 'eff' }; } }
    if (rest && rest.end && document.getElementById('restbar')) return r(rest.end, rest.hold ? 'eff' : 'rec');
    if (typeof G !== 'undefined' && G && G.iv && !G.iv.done && G.go && G.iv.i >= 0) { const p = G.iv.ph[G.iv.i]; if (p && p.s && !p.m && (p.k === 'on' || p.k === 'off')) return { rem: p.s - (gpsElapsed() - G.iv.t), k: p.k === 'on' ? 'eff' : 'rec' }; }
    if (window.__qtEnd && document.getElementById('qtC')) return r(window.__qtEnd, 'rec');
  } catch (e) {}
  return null;
}
function ffPoll() {
  if (S.ffx === false) return ffHide();
  const x = ffNow(); if (!x || !(x.rem > 0.05) || x.rem > 5) return ffHide();
  const n = Math.ceil(x.rem); let el = document.getElementById('ffx');
  if (!el) { el = document.createElement('div'); el.id = 'ffx'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<b></b>'; document.body.appendChild(el); }
  if (n !== FFX.n || x.k !== FFX.k) { FFX = { n, k: x.k }; el.className = 'on ' + x.k; el.firstChild.textContent = n; void el.offsetWidth; el.classList.add('pulse'); haptic(x.k === 'eff' ? 35 : 20); }
}
function ffHide() { if (!FFX.n) return; FFX = { n: 0, k: '' }; const el = document.getElementById('ffx'); if (el) el.className = ''; }
const FF_IV = setInterval(ffPoll, 100); if (FF_IV && FF_IV.unref) FF_IV.unref();
function ffSetting() {
  return `<div class="row" style="justify-content:space-between;gap:10px;margin-top:10px"><div><b>🔴 Fin de chrono visible</b><div class="mu tiny">5 dernières secondes : bords rouges qui pulsent en fin d’effort, verts en fin de récup, gros compte à rebours.</div></div>
    <button class="chip ${S.ffx === false ? '' : 'on'}" onclick="S.ffx=S.ffx===false?true:false;save();render()">${S.ffx === false ? 'Non' : 'Oui'}</button></div>`;
}
