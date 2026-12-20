// ===================== v20.1 : simulation de sortie (démo sans GPS) =====================
// Rejoue une sortie fictive sur une boucle (parc de la Tête d’Or, Lyon) avec le même écran, les mêmes calculs (distance, allure,
// pauses, kilomètres, annonces) qu’une vraie sortie. AUCUNE position réelle n’est lue, et RIEN n’est enregistré :
// ni historique, ni records, ni badges, ni amis, ni statistiques. Le bilan s’affiche puis disparaît.
const SIM_C = [45.7772, 4.8556], SIM_R = 230; // centre et rayon de la boucle (≈ 1,45 km par tour)
let SIMO = { sp: 'course', pace: 360, x: 10, km: 3 };
function simSheet() {
  closeSheet(); const o = SIMO, pTxt = fmtClock(o.pace);
  setTimeout(() => sheet(`<h2>🧪 Simulation de sortie</h2><p class="mu small" style="line-height:1.5">Pour découvrir l’écran GPS sans bouger : un parcours fictif est rejoué avec tes réglages. <b>Aucune position n’est utilisée et rien n’est enregistré</b> (ni historique, ni records, ni badges).</p>
    <div class="grid3" style="margin:10px 0">${['course', 'velo', 'marche'].map(k => `<button class="btn ${o.sp === k ? 'pri' : ''}" data-ss="${k}" onclick="SIMO.sp='${k}';SIMO.pace=${{ course: 360, velo: 144, marche: 720 }[k]};simSheet()">${GSP[k].ic} ${GSP[k].n}</button>`).join('')}</div>
    <label class="f">${o.sp === 'velo' ? 'Vitesse (km/h)' : 'Allure (min:s par km)'}<input class="in" id="simP" inputmode="${o.sp === 'velo' ? 'decimal' : 'text'}" value="${o.sp === 'velo' ? fr(3600 / o.pace, 1) : pTxt}"></label>
    <label class="f">Arrêt automatique à (km)<input class="in" id="simK" inputmode="decimal" value="${fr(o.km, 1)}"></label>
    <div class="seg" style="margin:10px 0" role="group" aria-label="Vitesse de la simulation">${[[1, 'Temps réel'], [10, 'Accéléré ×10'], [30, '×30']].map(([x, l]) => `<button class="${o.x === x ? 'on' : ''}" aria-pressed="${o.x === x}" onclick="SIMO.x=${x};$$('.seg [aria-pressed]').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed','false')});this.classList.add('on');this.setAttribute('aria-pressed','true')">${l}</button>`).join('')}</div>
    <p class="mu tiny" style="line-height:1.45">Pendant la simulation, essaie « Pause » et « Reprendre » : le chrono s’arrête comme en vrai. « Terminer » affiche le bilan.</p>
    <div class="grid2" style="margin-top:10px"><button class="btn ghost" onclick="closeSheet()">Annuler</button><button class="btn pri" onclick="simGo()">▶ Lancer la simulation</button></div>`), 0);
}
function simRead() {
  const v = String(($('#simP') || {}).value || '').trim().replace(',', '.'); let pace = SIMO.pace;
  if (SIMO.sp === 'velo') { const k = parseFloat(v); if (k >= 5 && k <= 60) pace = 3600 / k; }
  else { const m = v.match(/^(\d{1,2})(?:[:'’ ]?(\d{1,2}))?$/); if (m) { const s = +m[1] * 60 + +(m[2] || 0); if (s >= 150 && s <= 1500) pace = s; } }
  const km = parseFloat(String(($('#simK') || {}).value || '').replace(',', '.')); return { pace, km: km > 0 && km <= 100 ? km : SIMO.km };
}
function simGo() {
  const r = simRead(); Object.assign(SIMO, r); if (G) return toast('Une sortie est déjà en cours');
  closeSheet(); G = { sp: SIMO.sp, ap: false, vo: S.voice !== false, iv: null, route: null, t0: Date.now(), run: 0, pausedAt: null, paused: false, auto: false, pts: [], dist: 0, alt: [], dplus: 0, dminus: 0, vmax: 0, cs: null, dem: false, start: Date.now(), ref: null, splits: [], lastAcc: null, stillSince: null, map: null, line: null, dot: null,
    sim: { x: SIMO.x, pace: SIMO.pace, km: SIMO.km, pauses: 0 } };
  awakeOn(); gpsRender(); gpsCount(3);
}
// position fictive à une distance donnée le long de la boucle (+ relief doux pour tester le dénivelé)
function simAt(d) {
  const a = d / SIM_R, dLat = SIM_R * Math.cos(a) / 111320, dLon = SIM_R * Math.sin(a) / (111320 * Math.cos(SIM_C[0] * Math.PI / 180));
  return { lat: SIM_C[0] + dLat - SIM_R / 111320, lon: SIM_C[1] + dLon, alt: 170 + 6 * Math.sin(a * 2) };
}
function simFeed(d, t) { const p = simAt(d); gpsPos({ coords: { latitude: p.lat, longitude: p.lon, altitude: p.alt, accuracy: 4, speed: 1000 / G.sim.pace, heading: null }, timestamp: Math.round(G.start + t * 1000) }); }
function simWatch() {
  G.tick = setInterval(gpsUi, 1000); simFeed(0, 0);
  G.simT = setInterval(() => {
    if (!G || !G.sim || !G.go || G.paused || G.sim.end) return; const end = G.sim.km * 1000; let t = gpsElapsed(), d = t * 1000 / G.sim.pace;
    if (d >= end) { d = end; t = end * G.sim.pace / 1000; G.sim.end = 1; } // arrivée pile à la distance choisie : allure exacte
    simFeed(d, t); if (G.sim.end) { G.run = t; G.paused = true; G.dist = Math.max(G.dist, end); const k = Math.floor(end / 1000); if (k > G.splits.length) { const prev = G.splits.length ? G.splits.at(-1).t : 0; G.splits.push({ km: k, sec: Math.round(t - prev), t }); } gpsStop(); }
  }, 200);
}
function simEnd() {
  const t = gpsElapsed(), km = G.dist / 1000, sp = G.sp, sm = G.sim, splits = G.splits.slice(), dp = Math.round(G.dplus || 0);
  gpsEnd(); G = null;
  const pace = km > 0 ? t / km : 0, line = sp === 'velo' ? `${fr(km / (t / 3600 || 1), 1)} km/h de moyenne` : `${fmtClock(pace)} /km de moyenne`;
  sheet(`<h2>🧪 Bilan de la simulation</h2><div class="tip" style="margin-bottom:10px">Simulation : <b>rien n’a été enregistré</b>. Ni historique, ni records, ni badges.</div>
    <div class="grid3"><div class="kpi"><div class="l">Distance</div><div class="v" style="font-size:19px">${fr(km, 2)} km</div></div><div class="kpi"><div class="l">Temps</div><div class="v" style="font-size:19px">${fmtClock(t)}</div></div><div class="kpi"><div class="l">${sp === 'velo' ? 'Vitesse' : 'Allure'}</div><div class="v" style="font-size:19px">${sp === 'velo' ? fr(km / (t / 3600 || 1), 1) : fmtClock(pace)}</div></div></div>
    <p class="small" style="line-height:1.6;margin-top:10px">${GSP[sp].ic} ${line} (réglage : ${sp === 'velo' ? fr(3600 / sm.pace, 1) + ' km/h' : fmtClock(sm.pace) + ' /km'}) · ${sm.pauses ? `${sm.pauses} pause${sm.pauses > 1 ? 's' : ''}, chrono arrêté pendant ${sm.pauses > 1 ? 'chacune' : 'la pause'}` : 'aucune pause'} · D+ ${dp} m</p>
    ${splits.length ? `<div class="card small">${splits.map(s => `<div class="row" style="justify-content:space-between;padding:2px 0"><span>Km ${s.km}</span><b>${fmtClock(s.sec)}</b></div>`).join('')}</div>` : ''}
    <div class="grid2" style="margin-top:12px"><button class="btn ghost" onclick="closeSheet()">Fermer</button><button class="btn pri" onclick="simSheet()">🔁 Relancer</button></div>`);
}
