// ===================== v12.0 — fonctions « premium », gratuites =====================
//  • Récupération par muscle (silhouette colorée, % en temps réel)
//  • Carte de chaleur de toutes les sorties GPS
//  • Comparateur de deux séances
// ---------------------------------------------------------------------------------

// ---------- 1. Récupération par muscle ----------
// Modèle simple et prudent : chaque séance laisse une « fatigue » par muscle (séries × intensité), qui disparaît
// linéairement en 36 à 96 h selon la taille du muscle et le volume. Les sports d’endurance fatiguent aussi les jambes / le dos.
const RECOV_H = { quadris: 72, ischios: 72, fessiers: 72, dorsaux: 60, pecs: 60, lombaires: 72, milieudos: 54, trapezes: 48, epaules: 48, adducteurs: 54, abducteurs: 48,
  biceps: 42, triceps: 42, avantbras: 36, mollets: 42, abdos: 36, cou: 36 };
const RECOV_CARDIO = { course: { quadris: 1, ischios: .8, mollets: 1, fessiers: .6 }, marche: { mollets: .4, quadris: .3 }, velo: { quadris: 1, fessiers: .6, mollets: .4 },
  natation: { dorsaux: .8, epaules: .9, triceps: .4 }, ergo: { dorsaux: .7, quadris: .7, ischios: .5, lombaires: .4 }, ski: { quadris: .9, fessiers: .5 }, escalade: { avantbras: 1, dorsaux: .7, biceps: .6 },
  combat: { epaules: .6, abdos: .4 }, collectif: { quadris: .7, ischios: .6, mollets: .7 }, raquette: { epaules: .5, avantbras: .5, mollets: .5 } };
function sessTime(s) { const t = +(s.start || s.ts || s.t0 || (s.ext && s.ext.start) || 0); if (t > 1e12) return t; if (t > 1e9) return t * 1000; const d = parseD(s.date); d.setHours(18, 0, 0, 0); return Math.min(d.getTime(), Date.now() - (+s.dur || 30) * 6e4); } // heure inconnue : 18 h, ou juste fini si c’est aujourd’hui
function muscleRecov(now = Date.now()) {
  const F = {}; Object.keys(ZN).forEach(k => F[k] = 0);
  const from = now - 5 * 864e5, rf = s => clamp((+s.rpe || 7) / 7, .6, 1.4);
  S.sessions.forEach(s => {
    const t = sessTime(s); if (t < from || t > now + 36e5) return; const h = Math.max(0, (now - t) / 36e5), add = {};
    (s.items || []).forEach(it => { const m = mvById(it.mv); if (!m) return; const n = (it.sets || []).filter(z => z.done && z.w !== 'E').length; if (!n) return;
      (m.pk || []).forEach(k => add[k] = (add[k] || 0) + n); (m.sk || []).forEach(k => add[k] = (add[k] || 0) + n / 2); });
    const C = !s.items && RECOV_CARDIO[s.sport]; if (C) Object.entries(C).forEach(([k, w]) => add[k] = (add[k] || 0) + w * Math.min(8, (+s.dur || 30) / 10));
    Object.entries(add).forEach(([k, n]) => { if (!(k in F)) return; const T = (RECOV_H[k] || 48) * clamp(.55 + n / 12, .55, 1.35), f = Math.min(100, n * 14 * rf(s)); F[k] += f * Math.max(0, 1 - h / T); });
  });
  const R = {}; Object.keys(F).forEach(k => R[k] = clamp(Math.round(100 - F[k]), 0, 100)); return R;
}
const recovCol = v => v >= 95 ? null : v >= 75 ? 'rgba(34,197,94,.8)' : v >= 50 ? 'rgba(245,158,11,.85)' : 'rgba(244,63,94,.85)';
function recovZone(k) { const v = muscleRecov()[k]; toast(`${ZN[k]} : ${v} % récupéré${v < 50 ? ' — à laisser souffler' : v < 75 ? ' — travail léger possible' : v < 95 ? ' — presque prêt' : ' — prêt'}`); }
function recovHtml(mini) {
  const R = muscleRecov(), main = ['pecs', 'dorsaux', 'epaules', 'quadris', 'ischios', 'fessiers', 'abdos', 'biceps', 'triceps', 'mollets'];
  const tired = main.filter(k => R[k] < 75).sort((a, b) => R[a] - R[b]), ready = main.filter(k => R[k] >= 95);
  const leg = `<div class="legend" style="justify-content:center"><span><i style="background:rgba(244,63,94,.85)"></i>&lt; 50 %</span><span><i style="background:rgba(245,158,11,.85)"></i>50–75 %</span><span><i style="background:rgba(34,197,94,.8)"></i>75–95 %</span><span><i class="recov-sw" style="background:#2b3447"></i>prêt</span></div>`;
  const txt = tired.length ? `À ménager : ${tired.slice(0, mini ? 3 : 6).map(k => `<b>${ZN[k]}</b> ${R[k]} %`).join(' · ')}` : '✅ Tous vos muscles sont récupérés : feu vert pour une grosse séance.';
  return `${mini ? '' : leg}<div class="${mini ? 'bodyp recov-mini' : 'bodyp'}">${bodySvg('f', k => recovCol(R[k]), 'recovZone')}${bodySvg('b', k => recovCol(R[k]), 'recovZone')}</div>
    <div class="mu small ${mini ? 'hc-1l' : ''}" style="margin-top:6px;text-align:center">${txt}</div>
    ${mini ? '' : `<div class="mu tiny" style="margin-top:8px;line-height:1.5">Estimation à partir de vos séances des 5 derniers jours (séries, ressenti, sports d’endurance). Prêts : ${ready.length ? ready.map(k => ZN[k]).join(', ') : '—'}. Touchez un muscle pour le détail.</div>`}`;
}
const recovCard = () => `<h3 class="sec">🔋 Récupération par muscle</h3><div class="card">${recovHtml()}</div>`;

// ---------- 2. Carte de chaleur GPS ----------
let HEAT = { sp: 'all', per: 365 };
function heatSheet() {
  const has = S.sessions.filter(s => s.trk).length;
  const chips = (A, key) => A.map(([k, l]) => `<button class="chip ${HEAT[key] === k ? 'on' : ''}" onclick="HEAT.${key}=${typeof k === 'string' ? `'${k}'` : k};heatSheet()">${l}</button>`).join('');
  sheet(`<h2>🔥 Carte de chaleur</h2><p class="mu small">Toutes vos sorties GPS superposées : plus un trait est vif, plus vous y passez souvent.</p>
    ${has ? `<div class="chips" style="margin:8px 0 4px">${chips([['all', 'Tout'], ['course', '🏃 Course'], ['velo', '🚴 Vélo'], ['marche', '🚶 Marche'], ['autre', 'Autres']], 'sp')}</div>
    <div class="chips" style="margin:0 0 8px">${chips([[90, '3 mois'], [365, '1 an'], [0, 'Depuis le début']], 'per')}</div>
    <div class="trkmap" id="heatMap" style="height:56vh"><div class="mu small" style="padding:40px;text-align:center">Chargement de vos parcours…</div></div><div class="mu tiny" id="heatInfo" style="margin-top:6px"></div>`
    : `<div class="card mu small" style="text-align:center;padding:24px">Aucune sortie avec tracé GPS pour l’instant.<br>Enregistrez une sortie avec <b>Sortie GPS</b> ou importez-les depuis Strava ou un fichier GPX.</div>`}`);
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
  $('#heatInfo').innerHTML = `${T.length} sortie${T.length > 1 ? 's' : ''} · ${Math.round(km).toLocaleString('fr-FR')} km${near.length < T.length ? ` · carte centrée sur votre secteur principal (${near.length} sorties), dézoomez pour voir les autres` : ''}`;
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

// ---------- 3. Comparateur de séances ----------
function cmpCands(a) {
  const sim = b => (b.nom && a.nom && b.nom === a.nom ? 4 : 0) + (a.items && b.items ? (a.items.filter(i => b.items.some(j => j.mv === i.mv)).length) : 0)
    + (a.dist && b.dist ? 3 - Math.min(3, Math.abs(a.dist - b.dist) / Math.max(1, a.dist) * 10) : 0);
  return S.sessions.filter(b => b.id !== a.id && b.sport === a.sport).sort((p, q) => sim(q) - sim(p) || q.date.localeCompare(p.date)).slice(0, 25);
}
function cmpPick(id) {
  const a = S.sessions.find(x => x.id === id); if (!a) return; const C = cmpCands(a);
  if (!C.length) return toast('Aucune autre séance de ce sport à comparer');
  sheet(`<h2>⚖️ Comparer avec…</h2><p class="mu small">${esc(a.nom || SPORTS[a.sport].nom)} du ${fmtDate(a.date)}. Les séances les plus proches sont en tête.</p>
    ${C.map(b => `<button class="li" onclick="cmpSheet('${a.id}','${b.id}')"><span class="em">${SPORTS[b.sport].ic}</span><span class="t"><b>${esc(b.nom || SPORTS[b.sport].nom)}</b><small class="cap1">${fmtDate(b.date)} · ${hmin(+b.dur || 0) || '—'}${b.dist ? ' · ' + (+b.dist).toFixed(1).replace('.', ',') + ' ' + (SPORTS[b.sport].dist || 'km') : ''}</small></span>${ic('right')}</button>`).join('')}
    <button class="btn ghost w" style="margin-top:8px" onclick="openSession('${a.id}')">← Retour à la séance</button>`);
}
// meilleure série (force estimée) d’un exercice dans une séance
function cmpBest(s, mv) {
  const it = (s.items || []).find(i => i.mv === mv); if (!it) return null; const D = it.sets.filter(z => z.done && z.w !== 'E'); if (!D.length) return null;
  const kgS = D.filter(z => +z.kg > 0), b = kgS.length ? kgS.reduce((x, z) => e1rm(+z.kg, +z.reps || 1) > e1rm(+x.kg, +x.reps || 1) ? z : x) : D.reduce((x, z) => (+z.reps || +z.sec || 0) > (+x.reps || +x.sec || 0) ? z : x);
  return { t: b.kg ? `${String(b.kg).replace('.', ',')} kg × ${b.reps}` : b.sec ? `${b.sec} s` : `${b.reps} rép.`, v: b.kg ? e1rm(+b.kg, +b.reps || 1) : (+b.reps || +b.sec || 0), n: D.length, vol: D.reduce((x, z) => x + (+z.kg || 0) * (+z.reps || 0), 0) };
}
function cmpSheet(ida, idb) {
  let a = S.sessions.find(x => x.id === ida), b = S.sessions.find(x => x.id === idb); if (!a || !b) return; if (a.date < b.date) [a, b] = [b, a]; // a = la plus récente
  const sp = SPORTS[a.sport], row = (l, va, vb, better) => { const d = better == null ? '' : better > 0 ? '<b style="color:var(--ac2)">▲</b>' : better < 0 ? '<b style="color:#fb7185">▼</b>' : '<span class="mu">=</span>';
    return `<tr><td class="mu small">${l}</td><td><b>${va}</b></td><td>${vb}</td><td style="text-align:center">${d}</td></tr>`; };
  const sg = (x, y, up = 1) => x == null || y == null || !isFinite(x) || !isFinite(y) || Math.abs(x - y) < 1e-9 ? (x == null || y == null ? null : 0) : (x > y ? 1 : -1) * up;
  const pc = s => s.dist && s.dur ? (s.sec ? s.sec / 60 : s.dur) / s.dist : null, K = s => (kcalOf(s) || {}).k || null, hr = s => s.hrd && s.hrd.avg || null;
  let rows = row('Date', `<span class="cap1">${fmtDate(a.date)}</span>`, `<span class="cap1">${fmtDate(b.date)}</span>`, null)
    + row('Durée', hmin(+a.dur || 0) || '—', hmin(+b.dur || 0) || '—', null);
  if (a.dist || b.dist) rows += row('Distance', a.dist ? (+a.dist).toFixed(2).replace('.', ',') + ' ' + (sp.dist || 'km') : '—', b.dist ? (+b.dist).toFixed(2).replace('.', ',') + ' ' + (sp.dist || 'km') : '—', sg(+a.dist, +b.dist));
  if (pc(a) && pc(b) && (sp.dist || 'km') === 'km') rows += a.sport === 'velo' ? row('Vitesse moy.', (60 / pc(a)).toFixed(1).replace('.', ',') + ' km/h', (60 / pc(b)).toFixed(1).replace('.', ',') + ' km/h', sg(pc(b), pc(a))) : row('Allure moy.', pace(pc(a)) + '/km', pace(pc(b)) + '/km', sg(pc(b), pc(a)));
  if (a.deniv || b.deniv) rows += row('Dénivelé +', (a.deniv || 0) + ' m', (b.deniv || 0) + ' m', null);
  if (hr(a) || hr(b)) rows += row('FC moyenne', hr(a) ? hr(a) + ' bpm' : '—', hr(b) ? hr(b) + ' bpm' : '—', pc(a) && pc(b) && hr(a) && hr(b) ? sg(hr(b) / pc(a), hr(a) / pc(b)) : null);
  if (a.items || b.items) rows += row('Volume', Math.round(volKg(a)).toLocaleString('fr-FR') + ' kg', Math.round(volKg(b)).toLocaleString('fr-FR') + ' kg', sg(volKg(a), volKg(b)));
  if (a.rpe || b.rpe) rows += row('Ressenti', a.rpe ? a.rpe + '/10' : '—', b.rpe ? b.rpe + '/10' : '—', a.rpe && b.rpe ? sg(+b.rpe, +a.rpe) : null);
  if (K(a) || K(b)) rows += row('Dépense', K(a) ? kcTxt(K(a)) : '—', K(b) ? kcTxt(K(b)) : '—', null);
  // exercices en commun
  let ex = ''; if (a.items && b.items) {
    const com = a.items.map(i => i.mv).filter((mv, i, A) => A.indexOf(mv) === i && b.items.some(j => j.mv === mv));
    ex = com.map(mv => { const x = cmpBest(a, mv), y = cmpBest(b, mv); if (!x || !y) return ''; const dp = y.v ? Math.round((x.v / y.v - 1) * 100) : 0;
      return `<div class="li" style="cursor:default;padding:8px 4px"><span class="t"><b>${esc(mvName({ mv }))}</b><small>${x.t} (${x.n} séries) ← ${y.t} (${y.n} séries)</small></span><b style="color:${dp > 0 ? 'var(--ac2)' : dp < 0 ? '#fb7185' : 'var(--mu)'}">${dp > 0 ? '+' : ''}${dp} %</b></div>`; }).join('');
    const only = a.items.filter(i => !b.items.some(j => j.mv === i.mv)).map(i => mvName(i)), gone = b.items.filter(i => !a.items.some(j => j.mv === i.mv)).map(i => mvName(i));
    ex = (ex ? `<h3 class="sec">💪 Exercices en commun (meilleure série)</h3>${ex}` : '') + (only.length || gone.length ? `<p class="mu tiny" style="margin-top:8px">${only.length ? 'Nouveaux : ' + only.map(esc).join(', ') + '. ' : ''}${gone.length ? 'Absents cette fois : ' + gone.map(esc).join(', ') + '.' : ''}</p>` : '');
  }
  sheet(`<h2>⚖️ Comparaison</h2><p class="mu small">${sp.ic} ${esc(a.nom || sp.nom)} : la plus récente à gauche, ▲ = mieux.</p>
    <div class="card" style="padding:8px 10px;overflow-x:auto"><table class="cmp-t"><thead><tr><th></th><th>Récente</th><th>Avant</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    ${ex}<div id="cmpSplits"></div>
    <div class="grid2" style="margin-top:12px"><button class="btn ghost" onclick="cmpPick('${a.id}')">🔁 Autre séance</button><button class="btn ghost" onclick="openSession('${a.id}')">← Retour</button></div>`);
  if (a.trk && b.trk) cmpSplits(a, b);
}
// temps au km côte à côte quand les deux séances ont un tracé
async function cmpSplits(a, b) {
  const [P, Q] = await Promise.all([trkGet(a.id), trkGet(b.id)]); const el = $('#cmpSplits'); if (!el || !P || !Q || P.length < 2 || Q.length < 2) return;
  const A = trkStats(P).splits.filter(x => !x.part), B = trkStats(Q).splits.filter(x => !x.part), n = Math.min(A.length, B.length); if (!n) return;
  let ca = 0, cb = 0;
  el.innerHTML = `<h3 class="sec">⏱️ Kilomètre par kilomètre</h3><div class="card" style="padding:8px 10px"><table class="cmp-t"><thead><tr><th>km</th><th>Récente</th><th>Avant</th><th>Écart cumulé</th></tr></thead><tbody>${[...Array(n)].map((_, i) => {
    ca += A[i].sec; cb += B[i].sec; const d = Math.round(ca - cb);
    return `<tr><td class="mu">${i + 1}</td><td><b>${pace(A[i].sec / 60)}</b></td><td>${pace(B[i].sec / 60)}</td><td style="color:${d < 0 ? 'var(--ac2)' : d > 0 ? '#fb7185' : 'var(--mu)'}">${d < 0 ? '−' : d > 0 ? '+' : ''}${fmtClock(Math.abs(d))}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function recovSheet() { sheet(`<h2>🔋 Récupération par muscle</h2>${recovHtml()}<button class="btn pri w" style="margin-top:12px" onclick="dayPlanSheet()">⚡ Séance du jour adaptée</button>`); }
