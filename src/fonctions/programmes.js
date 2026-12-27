// ===================== Programmes (prêts, créateur, plans vélo/tri, tempo) =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// 1 appui = vérifier la mise à jour ; 6 appuis rapides = tableau de bord (clé admin demandée une seule fois, puis retenue sur ce téléphone)
var UPD_T = { n: 0, t: 0 };
function updTap() {
  const now = Date.now(); if (now - UPD_T.t > 2500) UPD_T.n = 0; UPD_T.t = now; UPD_T.n++;
  if (UPD_T.n === 1) checkUpdate(1); else if (UPD_T.n >= 6) { UPD_T.n = 0; closeSheet(); statsAdmin(); }
}
// v19.2 : nombres annoncés = nombres réels (programmes généraux, préparations par sport, rééducation)
// v20.1 : UNE seule source pour tous les chiffres affichés (présentation, accueil, S’entraîner, catalogue, bibliothèque, WOD).
// « programmes » = exactement ceux rangés dans les familles du catalogue (la somme des familles = le total affiché).
function progFamRows() { const seen = new Set(), rows = PFAM.map(([k, t, ids]) => { const L = ids.map(id => PROGRAMS.find(p => p.id === id)).filter(p => p && !seen.has(p.id)); L.forEach(p => seen.add(p.id)); return [k, t, L]; });
  const rest = PROGRAMS.filter(p => !seen.has(p.id) && !p.reh && !p.spec && !p.coach && (p.seances || p.weeks)); if (rest.length) rows.push(['autres', '📦 Autres', rest]); return rows.filter(r => r[2].length); }
function catCount() { const R = progFamRows(); return { prog: R.reduce((a, r) => a + r[2].length, 0), fam: R.length, sp: Object.keys(SPEC).length, reh: PROGRAMS.filter(p => p.reh).length, ex: LIB.filter(m => !m.own).length, wod: WODS.length }; }
function progCount() { const c = catCount(); return { gen: c.prog, sp: c.sp, reh: c.reh }; }
const nFr = n => Number(n).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0'); // espace insécable large : l’espace fine disparaît sur certains téléphones (« 1058 »)
function versionFooter() { return `<div class="vfoot"><button class="btn sm" id="updBtn" onclick="updTap()">🔄 Vérifier la mise à jour</button><p onclick="changelogSheet()">Bogatyr v${APP_VERSION} · mise à jour du ${fmtDate(APP_DATE, { day: 'numeric', month: 'long', year: 'numeric' })} · nouveautés ›</p></div>`; }
// mise à jour sans geste de rechargement (appli installée sur l’écran d’accueil)
async function checkUpdate(manual) {
  if (!manual && (L || TS)) return; // pas d’interruption pendant une séance ou un test
  const b = $('#updBtn'); if (manual && b) b.textContent = '⏳ Vérification…'; // bouton laissé actif : les 6 appuis rapides doivent tous compter
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) reg.update().catch(() => {});
    const { v } = await (await fetch('version.json', { cache: 'no-store' })).json();
    if (v && v !== APP_VERSION) {
      sheet(`<h2>🆕 Nouvelle version ${v} disponible</h2><p class="mu small">Tu as la ${APP_VERSION}. Tes données restent sur le téléphone : la mise à jour ne change que l’appli.</p><button class="btn pri w" onclick="applyUpdate()">⬇️ Installer maintenant</button>`);
    } else if (manual) toast(navigator.onLine === false ? '📶 Pas de connexion : réessaie avec Internet' : `✅ Tu as la dernière version (${APP_VERSION})`);
  } catch (e) { if (manual) toast('📶 Impossible de vérifier : pas de connexion ?'); }
  if (manual && b) b.textContent = '🔄 Vérifier la mise à jour';
}
async function applyUpdate() {
  try { flushAll(); } catch (e) {}
  toast('⬇️ Installation…');
  // v25.3 : attendre que la nouvelle version soit entièrement sur le téléphone (20 s au plus), puis l’ouvrir ; cartes hors ligne, voix et photos sont gardées
  try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) { await reg.update(); const w = reg.installing || reg.waiting; if (w) await new Promise(r => { const f = () => /^(activated|redundant)$/.test(w.state) && r(); w.addEventListener('statechange', f); f(); setTimeout(r, 20000); }); } } catch (e) {}
  setTimeout(() => location.replace(location.pathname + '?maj=' + Date.now()), 300);
}
// v20.2 : nouveautés lisibles — version installée en tête, points séparés, anciennes versions repliées
function clPoints(t) { const P = String(t).split(/\s*;\s+|\.\s+(?=[A-ZÀ-ÖÉÈ«0-9])/).map(x => x.replace(/\.$/, '').trim()).filter(Boolean); return P.length > 1 ? `<ul class="cl-ul">${P.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="small" style="margin:4px 0 0;line-height:1.5">${esc(t)}</p>`; }
function changelogSheet() {
  // v22.4 : ta version et ce qu’elle change ; les précédentes repliées, dix à la fois, sans compteur
  const [v, d, t] = CHANGELOG[0], old = CHANGELOG.slice(1);
  sheet(`<h2>🆕 Nouveautés</h2><div class="card cl-v" style="border-color:rgba(var(--acR),.45)"><b>Tu as la version ${esc(v)}</b><div class="mu tiny">du ${esc(d)}</div>${clPoints(t)}</div>
    <details class="fold" id="clOld"><summary><span style="flex:1"><b>Versions précédentes</b><small class="mu">Touche pour déplier</small></span>${ic('right')}</summary><div class="fold-b"><div id="clL">${clOld(old, 0)}</div></div></details>`);
}
function clOld(L, k) { return L.slice(k, k + 10).map(([v, d, t]) => `<details class="cl-o"><summary><b>Version ${esc(v)}</b> <span class="mu tiny">${esc(d)}</span></summary>${clPoints(t)}</details>`).join('') + (L.length > k + 10 ? `<button class="btn ghost w sm" style="margin-top:8px" onclick="const p=this.parentNode;this.remove();p.insertAdjacentHTML('beforeend',clOld(CHANGELOG.slice(1),${k + 10}))">Voir plus ancien</button>` : ''); }
function multiLine(c, series, opt = {}) {
  if (!c) return; const W = c.width = c.clientWidth * 2, H = c.height = opt.h || 440, x = c.getContext('2d'), P = 70; x.clearRect(0, 0, W, H);
  const all = series.flatMap(s => s.pts); if (!all.length) { x.fillStyle = '#64708a'; x.font = '26px system-ui'; x.textAlign = 'center'; x.fillText('Pas encore assez de données', W / 2, H / 2); return; }
  const t0 = Math.min(...all.map(p => p[0])), t1 = Math.max(...all.map(p => p[0])), lo0 = Math.min(...all.map(p => p[1])), hi0 = Math.max(...all.map(p => p[1])), pad = (hi0 - lo0) * .12 || 2, lo = Math.max(0, lo0 - pad), hi = hi0 + pad;
  const X = t => P + (t1 === t0 ? (W - P - 20) / 2 : (t - t0) / (t1 - t0) * (W - P - 30)), Y = v => H - 46 - (v - lo) / (hi - lo) * (H - 80);
  x.strokeStyle = 'rgba(255,255,255,.07)'; x.fillStyle = '#64708a'; x.font = '20px system-ui'; x.textAlign = 'right';
  for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; x.beginPath(); x.moveTo(P, Y(v)); x.lineTo(W - 10, Y(v)); x.stroke(); x.fillText(v >= 100 ? Math.round(v) : (Math.round(v * 10) / 10).toString().replace('.', ','), P - 8, Y(v) + 7); }
  x.textAlign = 'center'; for (let k = 0; k <= 4; k++) { const t = t0 + (t1 - t0) * k / 4; x.fillText(opt.tlab ? opt.tlab(t) : new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), X(t), H - 12); }
  series.forEach((s, i) => { const col = s.col || PAL[i % PAL.length], pts = [...s.pts].sort((a, b) => a[0] - b[0]); if (!pts.length) return;
    if (s.dash) x.setLineDash([12, 10]); x.beginPath(); pts.forEach((p, k) => k ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))); x.strokeStyle = col; x.lineWidth = s.w || 5; x.lineJoin = 'round'; x.stroke(); x.setLineDash([]);
    if (!s.nodots) pts.forEach(p => { x.beginPath(); x.arc(X(p[0]), Y(p[1]), 6, 0, 7); x.fillStyle = col; x.fill(); }); });
}
function liftSeries(mv, mode) {
  const slow = mvSlow(mv), out = []; S.sessions.forEach(s => (s.items || []).forEach(it => { if (it.mv !== mv) return; const d = tpKeep(it, slow).filter(z => z.done && +z.kg && +z.reps && z.w !== 'E'); if (!d.length) return;
    const v = mode === 'rm' ? Math.max(...d.map(z => e1rm(+z.kg, +z.reps))) : mode === 'vol' ? d.reduce((a, z) => a + z.kg * z.reps, 0) : Math.max(...d.map(z => +z.kg)); out.push([parseD(s.date).getTime(), Math.round(v * 10) / 10]); }));
  return out.sort((a, b) => a[0] - b[0]);
}
function liftedMvs() { const c = {}; S.sessions.forEach(s => (s.items || []).forEach(it => { if (it.sets.some(z => z.done && +z.kg)) c[it.mv] = (c[it.mv] || 0) + 1; })); return Object.entries(c).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
function chTog(m) { const i = CH.sel.indexOf(m); if (i >= 0) CH.sel.splice(i, 1); else { if (CH.sel.length >= 5) CH.sel.shift(); CH.sel.push(m); } render(); }
// ---------- records par exercice et pourcentages ----------
function recordsHtml(mv) {
  const mix = mvMixed(mv), slow = mvModeOf(mv), T = `🏆 Records${mix ? (slow ? ' en tempo' : ' sans tempo') : ''}`, sets = S.sessions.flatMap(s => (s.items || []).filter(it => it.mv === mv).flatMap(it => it.sets.filter(z => tpW(z) && (!mix || setSlow(it, z) === slow)).map(z => ({ ...z, date: s.date }))));
  if (!sets.length) return ''; const kg = sets.filter(z => +z.kg && +z.reps);
  if (!kg.length) { const r = Math.max(0, ...sets.map(z => +z.reps || 0)), sc = Math.max(0, ...sets.map(z => +z.sec || 0)); return `<div id="mvRec"><h3 class="sec">${T}</h3><div class="card"><div class="grid2"><div class="kpi"><div class="l">Max répétitions</div><div class="v">${r || '—'}</div></div><div class="kpi"><div class="l">Max durée</div><div class="v">${sc ? sc + ' s' : '—'}</div></div></div></div></div>`; }
  const best = n => { const c = kg.filter(z => +z.reps >= n).sort((a, b) => b.kg - a.kg)[0]; return c ? `${String(c.kg).replace('.', ',')} kg` : '—'; }, rm = Math.max(...kg.map(z => e1rm(+z.kg, +z.reps)));
  window.__rm = rm;
  return `<div id="mvRec"><h3 class="sec">${T}</h3><div class="card"><div class="grid3">${[1, 3, 5, 8, 10, 12].map(n => `<div class="kpi"><div class="l">${n} rép.</div><div class="v" style="font-size:17px">${best(n)}</div></div>`).join('')}</div>
    <div class="mu small" style="margin-top:8px">1RM estimé : <b style="color:var(--tx)">${Math.round(rm)} kg</b></div>
    <div class="chips" style="margin-top:8px;flex-wrap:wrap">${[50, 60, 70, 75, 80, 85, 90, 95].map(p => `<button class="chip" onclick="toast('${p} % = ${String(Math.round(rm * p / 100 / 2.5) * 2.5).replace('.', ',')} kg (≈ ${Math.max(1, Math.round((100 / p - 1) * 30))} répétitions max)')">${p} %</button>`).join('')}</div>
    <p class="mu tiny" style="margin:6px 0 0">Touche un pourcentage pour la charge correspondante (arrondie à 2,5 kg).</p></div></div>`;
}
function slot(k, used) { const c = (SLOTS[k] || []).map(mvById).filter(m => m && matOk(m) && !used.includes(m.id)); return c[0] ? c[0].id : null; }
function buildCustomProg() {
  const P = S.profile, t = S.tests.at(-1), lvl = userLvl(), days = clamp(+P.jours || 3, 1, 7), O = RX_OBJ[P.obj] || RX_OBJ.forme;
  const sem = lvl === 1 ? 8 : lvl === 2 ? 10 : 12;
  const splits = days <= 3 ? [['Corps entier A', ['squat', 'push', 'row', 'ham', 'core']], ['Corps entier B', ['hinge', 'pushv', 'pull', 'legs2', 'core']], ['Corps entier C', ['legs2', 'push', 'pull', 'shoulder', 'arms']]].slice(0, days)
    : days === 4 ? [['Haut du corps A', ['push', 'row', 'pushv', 'arms', 'tri']], ['Bas du corps A', ['squat', 'ham', 'legs2', 'calf', 'core']], ['Haut du corps B', ['pull', 'push', 'shoulder', 'tri', 'arms']], ['Bas du corps B', ['hinge', 'legs2', 'squat', 'calf', 'core']]]
    : days === 5 ? [['Pousser (pecs, épaules, triceps)', ['push', 'pushv', 'tri', 'shoulder']], ['Tirer (dos, biceps)', ['pull', 'row', 'arms', 'shoulder']], ['Jambes', ['squat', 'ham', 'legs2', 'calf']], ['Haut du corps', ['push', 'pull', 'pushv', 'core']], ['Bas du corps', ['hinge', 'legs2', 'squat', 'core']]]
    : [['Pousser A', ['push', 'pushv', 'tri', 'shoulder']], ['Tirer A', ['pull', 'row', 'arms', 'shoulder']], ['Jambes A', ['squat', 'ham', 'legs2', 'calf']], ['Pousser B', ['pushv', 'push', 'tri', 'core']], ['Tirer B', ['row', 'pull', 'arms', 'shoulder']], ['Jambes B', ['hinge', 'legs2', 'squat', 'core']]].concat(days === 7 ? [['Récup active · mobilité', 'MOB']] : []); /* 6-7 j : PPL × 2 (+ 1 récup active) */
  // phases : volume → décharge → force → décharge… (bloc de 4 semaines)
  const phase = w => (w + 1) % 4 === 0 ? 'D' : Math.floor(w / 4) % 2 === 0 ? 'V' : 'F';
  const weeks = Array.from({ length: sem }, (_, w) => splits.map(([nom, slots], i) => {
    if (slots === 'MOB') return { nom: `Sem. ${w + 1} · ${nom}`, sport: 'mobilite', items: [['chatvache', 60], ['chien', 45], ['fentebasse', 45], ['pigeon', 60], ['enfant', 60]].filter(([id]) => mvById(id)).map(([mv, sec]) => ({ mv, sets: 2, sec, rest: 10 })), key: `${w}-${i}`, week: w + 1, ph: 'R' };
    const ph = phase(w), used = [], items = slots.map(k => { const id = slot(k, used); if (!id) return null; used.push(id); const m = mvById(id), poly = isPoly(m), timed = m.t || /gainage|deadbug|gainlat/.test(id);
      if (timed) return { mv: id, sets: ph === 'D' ? 2 : 3, sec: 30 + Math.min(30, w * 3), rest: 30 };
      const base = poly ? O.r[0] : O.r[1], reps = ph === 'V' ? base + 2 : ph === 'F' ? Math.max(3, base - 2) : base, sets = ph === 'D' ? 2 : (lvl >= 4 ? 5 : lvl >= 2 ? 4 : 3);
      return { mv: id, sets, reps, rest: ph === 'F' && poly ? Math.max(O.rest, 150) : poly ? O.rest : Math.max(45, Math.round(O.rest * .6 / 15) * 15) }; }).filter(Boolean);
    return { nom: `Sem. ${w + 1} · ${nom} · ${ph === 'D' ? 'allégée' : ph === 'F' ? 'force' : 'volume'}`, sport: 'muscu', items, key: `${w}-${i}`, week: w + 1, ph };
  }));
  return { id: 'custom', nom: 'Mon programme sur mesure', obj: P.obj, niv: lvl, sem, freq: days, mat: 'perso', ic: '🧬',
    desc: `${sem} semaines, ${days} séances par semaine, construit pour toi : objectif ${O.n}, niveau ${NIV[lvl].toLowerCase()}, avec ton matériel. Alterne des blocs volume (plus de répétitions) et force (plus lourd), avec une semaine allégée toutes les 4 semaines.`,
    prog: 'Les charges montent automatiquement quand tu réussis toutes les séries ; le programme se recalcule si tu changes d’objectif, de jours ou de matériel.', weeks };
}
function customProgInstall() { const i = PROGRAMS.findIndex(p => p.id === 'custom'); const p = buildCustomProg(); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.unshift(p); return p; }
function customProgSheet() {
  const p = customProgInstall(), W = p.weeks;
  sheet(`<div style="font-size:40px">🧬</div><h2>Programme sur mesure</h2><p class="small">${esc(p.desc)}</p>
    <div class="phases">${W.map((w, i) => `<span class="ph ${w[0].ph}" title="Semaine ${i + 1}">${i + 1}</span>`).join('')}</div><div class="legend" style="justify-content:flex-start"><span><i style="background:#818cf8"></i>Volume</span><span><i style="background:#f59e0b"></i>Force</span><span><i style="background:#64748b"></i>Allégée</span></div>
    <h3 class="sec">Semaine 1</h3>${W[0].map(s => `<div class="kpi" style="margin-top:8px"><b>${esc(s.nom.replace(/^Sem\. 1 · /, ''))}</b><div class="mu small" style="margin-top:4px">${s.items.map(it => `${esc(mvName(it))} ${esc(itPlan(it))}`).join(' · ')}</div></div>`).join('')}
    <p class="mu tiny" style="margin-top:8px">Basé sur : ${S.tests.length ? 'ton dernier test' : 'niveau débutant (fais le test pour l’ajuster)'}, objectif « ${OBJ[S.profile.obj]} », ${p.freq} jours/semaine, matériel du profil.</p>
    <button class="btn pri w" style="margin-top:12px" onclick="progGo('custom',{id:'custom'},{set:()=>{S.customProg=1},after:()=>{go('home');toast('🧬 Programme sur mesure lancé !')}})">${ic('play')}Lancer ce programme</button>`);
}
// ---------- 2. objectifs datés avec prévision ----------
function goalVal(g) { const pts = g.kind === 'kg' ? liftSeries(g.mv, 'rm') : S.sessions.flatMap(s => (s.items || []).filter(it => it.mv === g.mv).map(it => [parseD(s.date).getTime(), Math.max(0, ...it.sets.filter(z => z.done).map(z => g.kind === 'sec' ? +z.sec || 0 : +z.reps || 0))])).filter(p => p[1] > 0).sort((a, b) => a[0] - b[0]); return pts; }
function goalForecast(g) {
  const pts = goalVal(g), cur = pts.length ? Math.max(...pts.slice(-3).map(p => p[1])) : 0, dl = parseD(g.date).getTime();
  if (cur >= g.target) return { cur, done: true, pts };
  const rec = pts.filter(p => p[0] >= Date.now() - 70 * 864e5); let slope = 0;
  if (rec.length >= 3) { const n = rec.length, mx = rec.reduce((a, p) => a + p[0], 0) / n, my = rec.reduce((a, p) => a + p[1], 0) / n; const num = rec.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0), den = rec.reduce((a, p) => a + (p[0] - mx) ** 2, 0); slope = den ? num / den : 0; }
  const eta = slope > 0 ? Date.now() + (g.target - cur) / slope : null, need = (g.target - cur) / Math.max(1, (dl - Date.now()) / (7 * 864e5));
  return { cur, pts, slope, eta, need, ok: eta && eta <= dl, late: eta && eta > dl };
}
function goalsCard() {
  const G = S.objectifs || []; if (!G.length) return `<div class="card row" style="cursor:pointer;gap:10px" onclick="goalNew()"><span style="font-size:24px">🎯</span><div style="flex:1"><b>Fixe-toi un objectif daté</b><div class="mu small">Ex. 15 tractions le 1er mars : l’appli estime la date où tu devrais y arriver.</div></div>${ic('right')}</div>`;
  return `<h3 class="sec">🎯 Mes objectifs <a onclick="goalNew()">+ Objectif</a></h3>${G.map(g => { const F = goalForecast(g), u = GK[g.kind][1], pc = clamp(Math.round(F.cur / g.target * 100), 0, 100);
    const st = F.done ? '✅ Atteint !' : F.ok ? `🟢 En avance : prévu le ${fmtDate(ymd(new Date(F.eta)), { day: 'numeric', month: 'short' })}` : F.late ? `🟠 En retard : prévu le ${fmtDate(ymd(new Date(F.eta)), { day: 'numeric', month: 'short', year: 'numeric' })}` : F.pts.length < 3 ? '⏳ Prévision après 3 séances' : '🔴 Pas de progrès récent : il faut changer quelque chose';
    return `<div class="card" style="cursor:pointer" onclick="goalOpen('${g.id}')"><div class="row" style="justify-content:space-between"><b>${esc(mvName({ mv: g.mv }))} : ${String(g.target).replace('.', ',')} ${u}</b><span class="mu tiny">avant le ${fmtDate(g.date, { day: 'numeric', month: 'short' })}</span></div>
      <div class="pbar" style="margin:8px 0 4px"><i style="width:${pc}%"></i></div><div class="mu small">${String(Math.round(F.cur * 10) / 10).replace('.', ',')} / ${String(g.target).replace('.', ',')} ${u} · ${st}</div></div>`; }).join('')}`;
}
function goalNew() {
  const M = [...new Set([...liftedMvs(), ...recentMv(), 'tractions', 'pompe', 'dc', 'squat', 'sdt', 'gainage'])].filter(mvById);
  const d = new Date(); d.setDate(d.getDate() + 84);
  sheet(`<h2>🎯 Nouvel objectif</h2><label class="f">Exercice<select class="in" id="gM">${M.map(m => `<option value="${m}">${esc(mvName({ mv: m }))}</option>`).join('')}</select></label>
    <label class="f">Mesure<select class="in" id="gK"><option value="reps">Répétitions en une série</option><option value="kg">Charge (1RM estimé, kg)</option><option value="sec">Durée (secondes)</option></select></label>
    <div class="grid2"><label class="f">Cible<input class="in" type="number" inputmode="decimal" id="gT" placeholder="15"></label><label class="f">Date limite<input class="in" type="date" id="gD" value="${ymd(d)}"></label></div>
    <button class="btn pri w" style="margin-top:10px" onclick="goalSave()">${ic('check')}Enregistrer</button>`);
}
function goalSave() { const t = +String($('#gT').value).replace(',', '.'); if (!t) return toast('Indique une cible'); S.objectifs = S.objectifs || []; S.objectifs.push({ id: uid(), mv: $('#gM').value, kind: $('#gK').value, target: t, date: $('#gD').value || today(), created: today() }); save(); closeSheet(); render(); toast('🎯 Objectif enregistré'); }
function goalOpen(id) {
  const g = (S.objectifs || []).find(x => x.id === id); if (!g) return; const F = goalForecast(g), u = GK[g.kind][1];
  sheet(`<h2>🎯 ${esc(mvName({ mv: g.mv }))} : ${String(g.target).replace('.', ',')} ${u}</h2><p class="mu small">Avant le ${fmtDate(g.date, { day: 'numeric', month: 'long', year: 'numeric' })} · actuel ${String(Math.round(F.cur * 10) / 10).replace('.', ',')} ${u}</p>
    <div class="card"><canvas class="ch" id="goalChart" height="380"></canvas>${legend([{ n: 'Tes séances' }, { n: 'Tendance', col: '#22c55e' }, { n: 'Cible', col: '#f59e0b' }])}</div>
    <div class="tip">${F.done ? '✅ Objectif atteint, bravo ! Fixes-en un nouveau.' : F.slope > 0 ? `Au rythme actuel (+${String(Math.round(F.slope * 7 * 864e5 * 10) / 10).replace('.', ',')} ${u} par semaine), objectif atteint vers le <b>${fmtDate(ymd(new Date(F.eta)), { day: 'numeric', month: 'long', year: 'numeric' })}</b>. ${F.ok ? 'Tu es en avance 💪' : `Pour tenir la date, il faudrait +${String(Math.round(F.need * 10) / 10).replace('.', ',')} ${u} par semaine : ajoute une séance ciblée ou vois les solutions de stagnation.`}` : 'Pas encore assez de séances récentes ou pas de progrès : fais l’exercice au moins 3 fois et suis les conseils de progression.'}</div>
    <button class="btn ghost w" style="margin-top:8px" onclick="S.objectifs=S.objectifs.filter(x=>x.id!=='${g.id}');save();closeSheet();render()">${ic('trash')}Supprimer l’objectif</button>`);
  setTimeout(() => { const dl = parseD(g.date).getTime(), last = F.pts.at(-1), ser = [{ n: 'Séances', pts: F.pts }, { n: 'Cible', pts: [[F.pts.length ? F.pts[0][0] : Date.now(), g.target], [dl, g.target]], col: '#f59e0b', dash: 1, nodots: 1, w: 3 }];
    if (F.slope > 0 && last) ser.push({ n: 'Tendance', pts: [[last[0], F.cur], [Math.min(F.eta, dl + 60 * 864e5), F.cur + F.slope * (Math.min(F.eta, dl + 60 * 864e5) - last[0])]], col: '#22c55e', dash: 1, nodots: 1, w: 3 });
    multiLine($('#goalChart'), ser, { h: 380 }); }, 60);
}
function sessZones() { const z = {}; (L && L.items || []).forEach(it => { const m = mvById(it.mv); if (m) (m.pk || []).forEach(k => z[k] = (z[k] || 0) + 1); }); return Object.keys(z).sort((a, b) => z[b] - z[a]); }
function coolHtml(items) {
  const z = {}; (items || []).forEach(it => { const m = mvById(it.mv); if (m && it.sets.some(s => s.done)) (m.pk || []).forEach(k => z[k] = 1); }); const Z = Object.keys(z).filter(k => COOL[k]).slice(0, 5); if (!Z.length) return '';
  return `<details class="card" style="margin-top:10px"><summary><b>🧊 Retour au calme · 4 min</b> <span class="mu tiny">pour les muscles travaillés</span></summary><ol class="how" style="margin:8px 0 0">${Z.map(k => `<li>${COOL[k]}</li>`).join('')}<li>Respire lentement 1 minute, en position allongée.</li></ol></details>`;
}
// ---------- 4. alerte de surcharge ----------
function zonesBetween(a, b) { const Z = {}; Object.keys(ZN).forEach(k => Z[k] = 0); S.sessions.filter(s => s.date >= a && s.date < b).forEach(s => (s.items || []).forEach(it => { const m = mvById(it.mv); if (!m) return; const n = it.sets.filter(z => z.done && z.w !== 'E').length; (m.pk || []).forEach(k => Z[k] += n); (m.sk || []).forEach(k => Z[k] += n / 2); })); return Z; }
function overload() {
  const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return ymd(x); }, now = zonesBetween(d(6), d(-1)), first = S.sessions.reduce((a, x) => x.date < a ? x.date : a, d(-1));
  // v18.3 : moyenne sur les seules semaines couvertes par l'historique (une semaine « vide » avant ton inscription faisait croire à une surcharge)
  const prev = [[d(13), d(6)], [d(20), d(13)], [d(27), d(20)]].filter(([a]) => a >= first).map(([a, b]) => zonesBetween(a, b)); if (!prev.length) return [];
  return Object.keys(ZN).map(k => { const avg = prev.reduce((a, z) => a + z[k], 0) / prev.length; return [k, now[k], avg]; }).filter(([, v, a]) => a >= 3 && v >= 8 && v > a * 1.3).map(([k, v, a]) => ({ k, v: Math.round(v), a: Math.round(a), pc: Math.round((v / a - 1) * 100) }));
}
function overloadCard() {
  const O = overload(); if (!O.length) return '';
  return `<div class="card" style="border-color:rgba(244,63,94,.5)"><b>⚠️ Attention à la surcharge</b><div class="mu small" style="margin-top:4px;line-height:1.5">${O.map(o => `<b>${ZN[o.k]}</b> : ${o.v} séries cette semaine contre ${o.a} en moyenne (+${o.pc} %)`).join('<br>')}<br>Augmenter de plus de 30 % d’un coup expose aux tendinites et aux douleurs. Garde ce volume ou allège la prochaine séance pour ce muscle.</div></div>`;
}
// ---------- 5. sommeil ----------
function sleepToday() { return (S.sleep || {})[today()] || null; }
function sleepSet(h) { S.sleep = S.sleep || {}; S.sleep[today()] = h; save(); readinessSheet(); render(); }
function sleepScore(h) { return h >= 8 ? 100 : h >= 7 ? 85 : h >= 6 ? 65 : h >= 5 ? 40 : 20; }
function sleepRow() { const h = sleepToday(); return `<label class="f" style="margin-top:10px">😴 Heures de sommeil cette nuit</label><div class="chips" style="flex-wrap:wrap">${[4, 5, 6, 6.5, 7, 7.5, 8, 9].map(v => `<button class="chip ${h === v ? 'on' : ''}" onclick="sleepSet(${v})">${String(v).replace('.', ',')} h</button>`).join('')}</div>`; }
// ---------- 7. vidéos de technique ----------
function vidPick(mv) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*'; i.setAttribute('capture', 'environment'); i.onchange = () => vidSave(mv, i.files[0]); i.click(); }
async function vidSave(mv, f) {
  if (!f) return; if (f.size > 150e6) return toast('Vidéo trop lourde (plus de 150 Mo) : filme seulement la série');
  const v = { id: uid(), mv, date: today(), key: 'vid_' + uid(), mb: Math.round(f.size / 1e5) / 10 };
  try { await idbPut(v.key, f); } catch (e) { return toast('Mémoire insuffisante pour enregistrer la vidéo'); }
  S.videos = S.videos || []; S.videos.push(v); const mine = S.videos.filter(x => x.mv === mv); if (mine.length > 8) { const old = mine[0]; delPhoto(old.key); S.videos = S.videos.filter(x => x !== old); }
  save(); toast(`🎥 Vidéo enregistrée (${String(v.mb).replace('.', ',')} Mo) : retrouve-la dans la fiche de l’exercice`); if (L) renderLive();
}
function videosHtml(mv) {
  const V = (S.videos || []).filter(x => x.mv === mv); return `<h3 class="sec">🎥 Mes vidéos <a onclick="vidPick('${mv}')">+ Filmer</a></h3>${V.length ? `${V.slice().reverse().map(v => `<button class="li" onclick="vidPlay('${v.id}')"><span class="em">🎬</span><span class="t"><b>${fmtDate(v.date, { day: 'numeric', month: 'long', year: 'numeric' })}</b><small>${String(v.mb).replace('.', ',')} Mo</small></span>${ic('play')}</button>`).join('')}${V.length >= 2 ? `<button class="btn sm w" onclick="vidCompare('${mv}')">↔️ Comparer la première et la dernière</button>` : ''}` : '<p class="mu small">Filme une série (téléphone posé de côté) pour vérifier ta technique et la comparer dans le temps. Les vidéos restent sur le téléphone (non incluses dans le fichier de sauvegarde).</p>'}`;
}
async function vidUrl(v) { const b = await idbGet(v.key); return b ? URL.createObjectURL(b) : ''; }
async function vidPlay(id) { const v = S.videos.find(x => x.id === id); if (v && v.va && typeof vaReplay === 'function') return vaReplay(id); const u = await vidUrl(v); sheet(`<h2>🎬 ${esc(mvName({ mv: v.mv }))}</h2><p class="mu small">${fmtDate(v.date, { day: 'numeric', month: 'long', year: 'numeric' })}</p>${u ? `<video src="${u}" controls playsinline style="width:100%;border-radius:14px;background:#000"></video>` : '<div class="empty">Vidéo introuvable</div>'}<div class="grid2" style="margin-top:10px"><button class="btn" onclick="const e=document.querySelector('.sheet video');if(e)e.playbackRate=e.playbackRate===1?.5:1">🐢 Ralenti ×0,5</button><button class="btn dan" onclick="ask('Supprimer cette vidéo ?').then(o=>{if(o){delPhoto('${v.key}');S.videos=S.videos.filter(x=>x.id!=='${v.id}');save();closeSheet()}})">${ic('trash')}Supprimer</button></div>`); }
async function vidCompare(mv) {
  const V = (S.videos || []).filter(x => x.mv === mv), a = V[0], b = V.at(-1), ua = await vidUrl(a), ub = await vidUrl(b);
  sheet(`<h2>↔️ Avant / maintenant</h2><div class="grid2"><div><div class="mu tiny">${fmtDate(a.date, { day: 'numeric', month: 'short', year: '2-digit' })}</div><video id="vA" src="${ua}" playsinline muted style="width:100%;border-radius:12px;background:#000"></video></div><div><div class="mu tiny">${fmtDate(b.date, { day: 'numeric', month: 'short', year: '2-digit' })}</div><video id="vB" src="${ub}" playsinline muted style="width:100%;border-radius:12px;background:#000"></video></div></div>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="['vA','vB'].forEach(i=>{const e=$('#'+i);e.currentTime=0;e.play()})">${ic('play')}Lire ensemble</button><button class="btn" onclick="['vA','vB'].forEach(i=>{const e=$('#'+i);e.playbackRate=e.playbackRate===1?.5:1})">🐢 Ralenti</button></div>`);
}
async function packAll() { const txt = JSON.stringify({ ...S, syncCode: undefined, pushId: undefined, pushOn: 0, videos: [], _qr: 1 }); const cs = new Blob([txt]).stream().pipeThrough(new CompressionStream('deflate-raw')); const b = new Uint8Array(await new Response(cs).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }
async function unpackAll(b64) { const b = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const ds = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return JSON.parse(await new Response(ds).text()); }
async function qrSendSheet() {
  try { await loadVendor('vendor/qrgen.min.js'); } catch (e) { return toast('Module QR indisponible hors ligne : ouvre l’appli une fois avec Internet'); }
  const data = await packAll(), size = 900, id = Math.random().toString(36).slice(2, 6), parts = [];
  for (let i = 0; i < data.length; i += size) parts.push(data.slice(i, i + size)); const n = parts.length;
  QX = { parts: parts.map((p, i) => `AFX|${id}|${i}|${n}|${p}`), k: 0 };
  sheet(`<h2>📤 Envoyer vers un autre téléphone</h2><p class="mu small" style="line-height:1.5">Sur le nouveau téléphone : Bogatyr › Moi › Données › « Recevoir ». Vise cet écran : les ${n} codes défilent en boucle, le transfert se termine tout seul. Photos et vidéos non incluses (utilise la sauvegarde fichier pour elles).</p>
    <div id="qrBox" style="background:#fff;border-radius:16px;padding:14px;margin:10px auto;max-width:320px"></div><div class="mu small" style="text-align:center" id="qrN"></div>`);
  clearInterval(QX.iv); const draw = () => { const b = $('#qrBox'); if (!b) return clearInterval(QX.iv); const q = qrcode(0, 'L'); q.addData(QX.parts[QX.k]); q.make(); b.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); $('#qrN').textContent = `Code ${QX.k + 1} / ${n}`; QX.k = (QX.k + 1) % n; };
  draw(); QX.iv = setInterval(draw, 450);
}
async function qrRecvSheet() {
  try { await loadVendor('vendor/jsqr.min.js'); } catch (e) { return toast('Module de lecture indisponible hors ligne : ouvre l’appli une fois avec Internet'); }
  sheet(`<h2>📥 Recevoir depuis un autre téléphone</h2><p class="mu small">Sur l’ancien téléphone : Moi › Données › « Envoyer ». Vise ses codes avec la caméra.</p><video id="qrV" playsinline muted style="width:100%;border-radius:14px;background:#000"></video><div class="pbar" style="margin-top:10px"><i id="qrP" style="width:0%"></i></div><div class="mu small" style="text-align:center;margin-top:6px" id="qrT">Ouverture de la caméra…</div>`);
  let st; try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch (e) { return $('#qrT').textContent = 'Caméra refusée : autorise-la dans Réglages › Safari › Caméra.'; }
  const v = $('#qrV'); v.srcObject = st; await v.play(); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), got = {}; let n = 0, id = null;
  const stop = () => st.getTracks().forEach(t => t.stop());
  const loop = async () => {
    if (!$('#qrV')) return stop(); if (v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; x.drawImage(v, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), r = jsQR(d.data, c.width, c.height, { inversionAttempts: 'dontInvert' });
      if (r && /^AFX\|/.test(r.data)) { const [, i0, k, tot, p] = r.data.split('|'); if (!id) id = i0; if (i0 === id && !got[k]) { got[k] = p; n = +tot; haptic(8); } const have = Object.keys(got).length; $('#qrP').style.width = Math.round(have / n * 100) + '%'; $('#qrT').textContent = `${have} / ${n} codes reçus`;
        if (have === n) { stop(); try { const o = await unpackAll(Array.from({ length: n }, (_, i) => got[i]).join('')); if (!o || o.v !== 3) throw 0; const cur = svCount(S);
          if (cur && !await ask(`Remplacer les données de ce téléphone (${S.sessions.length} séances) par celles reçues (${o.sessions.length} séances) ?`)) return closeSheet();
          await svPut('avant-transfert', JSON.stringify(S)); delete o._qr; S = migrate(Object.assign(blank(), o)); progReinstall(); saveNow(); closeSheet(); render(); confetti(100); toast(`✅ ${o.sessions.length} séances transférées`); } catch (e) { $('#qrT').textContent = 'Transfert illisible : recommence.'; } return; } } }
    requestAnimationFrame(loop);
  }; loop();
}
// ---------- 10. lien avec Mon Garde-Manger ----------
function bikePerfHtml() {
  const p = perf(), w = bodyKg(), wkg = p.ftp && w ? p.ftp / w : 0, cat = wkg ? WKG.filter(x => wkg >= x[0]).at(-1)[1] : '', al = rampAlert('velo');
  let h = `${al ? `<div class="card" style="border-color:rgba(244,63,94,.5)">${al}</div>` : ''}<div class="card"><b>🚴 Mon profil de cycliste</b><div class="grid3" style="margin-top:8px">${inpP('ftp', 'FTP (watts)', p.ftp, '220')}${inpP('fcmax', 'FC max', S.perf && S.perf.fcmax, 220 - (+S.profile.age || 30))}${inpP('fcrep', 'FC repos', p.fcrep, '55')}</div>
    ${wkg ? `<div class="kpi" style="margin-top:8px;text-align:center"><div class="l">Rapport poids / puissance</div><div class="v">${fr(wkg, 2)} <small>W/kg</small></div><div class="mu small">${cat}</div></div>` : ''}
    <p class="mu tiny" style="margin:6px 0 0;line-height:1.5">FTP = puissance tenue environ 1 h. Pas de capteur de puissance ? Utilise les zones de pouls ci-dessous, ou fais le test FTP sur home-trainer.</p>
    <button class="btn w" style="margin-top:8px" onclick="ftpTest()">⏱️ Test FTP guidé (20 min)</button></div>`;
  h += `<h3 class="sec">Tes zones</h3><div class="card"><table class="ztab"><tr><th>Zone</th><th>Puissance</th><th>Pouls</th></tr>${PZ.map(([n, a, b], i) => { const fc = x => p.fcrep ? Math.round(p.fcrep + x * (p.fcmax - p.fcrep)) : Math.round(x * p.fcmax), F = [[.5, .6], [.6, .75], [.75, .84], [.83, .88], [.85, .92], [.92, 1], [1, 1], [1, 1]][i];
    return `<tr><td><i class="zd z${Math.min(5, i + 1)}"></i>${n}</td><td>${p.ftp ? `${Math.round(p.ftp * a)}–${b > 2 ? 'max' : Math.round(p.ftp * b)} W` : `${Math.round(a * 100)}–${b > 2 ? '' : Math.round(b * 100)} % FTP`}</td><td>${i >= 6 ? '—' : fc(F[0]) + '–' + fc(F[1])}</td></tr>`; }).join('')}</table></div>`;
  const W = weeklyKm('velo');
  h += `<h3 class="sec">Heures de vélo par semaine</h3><div class="card"><canvas class="ch" id="bikeKm" height="300"></canvas><div class="mu tiny">${String(Math.round(W.slice(-4).reduce((a, x) => a + x[1], 0) / 4)).replace('.', ',')} km/semaine en moyenne sur 4 semaines</div></div>`;
  h += `<h3 class="sec">Plan d’entraînement sur mesure</h3>${S.bikePlan ? `<div class="card"><b>📅 Plan ${esc(BIKE_GOAL[S.bikePlan.goal][0])}</b><div class="mu small">${S.bikePlan.weeks} semaines · ${S.bikePlan.days} sorties/semaine</div><div class="grid2" style="margin-top:8px"><button class="btn" onclick="openProg('bikeplan')">Voir le plan</button><button class="btn" onclick="bikePlanForm()">Modifier</button></div></div>` : `<button class="btn pri w" onclick="bikePlanForm()">📅 Créer mon plan vélo</button>`}`;
  return bikeTop() + h + bikeExtra();
}
function harderOf(mv) { for (const L0 of LADDERS) { const i = L0.indexOf(mv); if (i >= 0 && i < L0.length - 1) return L0[i + 1]; } return null; }
function applyDiff(s, d) {
  if (!d || !s) return s; const f = { '-2': .7, '-1': .85, '1': 1.15, '2': 1.2 }[d];
  if (s.items) s.items = s.items.map(it0 => {
    let it = { ...it0 }; const mv2 = d <= -2 ? easierOf(it.mv) : d >= 2 ? harderOf(it.mv) : null; if (mv2 && mvById(mv2)) it.mv = mv2;
    if (typeof it.sets === 'number') { if (d <= -2) it.sets = Math.max(1, it.sets - 1); if (d >= 2 || (d === 1 && it.sets < 3)) it.sets = Math.min(6, it.sets + 1); }
    if (it.reps && !it.pyrReps && !it.test) it.reps = Math.max(1, Math.round(it.reps * f));
    if (it.sec) it.sec = Math.max(10, Math.round(it.sec * f / 5) * 5);
    if (it.pyrReps) it.pyrReps = it.pyrReps.map(r => Math.max(1, Math.round(r * f)));
    if (it.rest != null) it.rest = clamp(it.rest + (d < 0 ? (d === -2 ? 30 : 15) : -15), 15, 300);
    return it;
  });
  if (s.blocks) s.blocks = s.blocks.map((b, i) => i === 0 ? { ...b, d: b.d + (d < 0 ? ` — ${DIFF[d][1].toLowerCase()} : fais environ ${Math.round(f * 100)} % (durée ou répétitions), plus lentement.` : ` — ${DIFF[d][1].toLowerCase()} : ajoute environ ${Math.round((f - 1) * 100)} % (une répétition ou quelques minutes), allure inchangée.`) } : b);
  s.diff = d; return s;
}
function diffSheet() {
  if (!S.prog) return toast('Lance d’abord un programme'); const p = PROGRAMS.find(x => x.id === S.prog.id); if (!p) return; const d = diffOf(p.id), c = coachDiff(p.id);
  sheet(`<h2>🎚️ Difficulté du programme</h2><p class="mu small">${p.ic} ${esc(p.nom)}</p>
    <div class="diffrow">${[-2, -1, 0, 1, 2].map(k => `<button class="${k === d ? 'on' : ''} ${c.dir && k === d + c.dir ? 'sug' : ''}" onclick="diffSet('${p.id}',${k})"><span>${DIFF[k][0]}</span><small>${DIFF[k][1]}</small></button>`).join('')}</div>
    <div class="mu small" style="margin:6px 2px 12px">${DIFF[d][2]}.</div>
    <div class="card"><div class="small" style="line-height:1.5">${coachLine(p.id)}</div>${c.why.length ? `<ul class="mu small" style="margin:6px 0 0;padding-left:18px;line-height:1.5">${c.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
    ${c.dir ? `<button class="btn pri w" style="margin-top:10px" onclick="diffSet('${p.id}',${d + c.dir})">${c.dir > 0 ? '⬆️ Monter' : '⬇️ Baisser'} d’un cran</button>` : ''}</div>
    <h3 class="sec">Repères</h3><div class="mu small" style="line-height:1.6">• Bon niveau : tu finis toutes les séries avec 1 à 3 répétitions « en réserve », ressenti 6 à 8 sur 10.<br>• Trop facile : tout est réussi, ressenti ≤ 5, envie d’en faire plus → monte.<br>• Trop dur : séries ratées, ressenti 9-10, courbatures fortes plus de 3 jours ou douleur → baisse.${p.reh ? '<br>• Rééducation : la douleur décide. Au-dessus de 5/10, on baisse toujours.' : ''}</div>
    ${aiOn() ? `<button class="btn w" style="margin-top:12px" onclick="diffAI('${p.id}')">🤖 Demander l’avis détaillé de l’IA</button><div id="diffAI"></div>` : ''}`);
}
function diffSet(pid, k) { S.diff = S.diff || {}; S.diff[pid] = clamp(k, -2, 2); save(); closeSheet(); render(); toast(`🎚️ Difficulté : ${DIFF[S.diff[pid]][0]} ${DIFF[S.diff[pid]][1]} (appliquée dès la prochaine séance)`, 3500); }
async function diffAI(pid) {
  const out = $('#diffAI'), p = PROGRAMS.find(x => x.id === pid), c = coachDiff(pid); if (!out) return; out.innerHTML = '<div class="aiload"><i></i><i></i><i></i> L’IA analyse…</div>';
  try { const txt = await aiCall(AI_SYS, `Données (JSON) :\n${aiContext()}\n\nProgramme suivi : ${p.nom} (niveau ${NIV[p.niv]}${p.reh ? ', rééducation ' + p.reh : ''}), réglage de difficulté actuel : ${DIFF[diffOf(pid)][1]}. Analyse du coach intégré : ${c.why.join(' ')}\n\nDemande : ce programme est-il adapté à mon niveau (trop facile, trop dur, bien) ? Dis s’il faut monter, garder ou baisser la difficulté, pourquoi, et donne 3 conseils concrets pour les prochaines séances.`);
    out.innerHTML = `<div class="aibox" style="margin-top:10px">${mdLite(txt)}</div>`; } catch (e) { out.innerHTML = `<div class="tip">⚠️ ${esc(e.message)}</div>`; }
}
function diffChip() { if (!S.prog) return ''; const p = PROGRAMS.find(x => x.id === S.prog.id); if (!p || p.coach) return ''; const d = diffOf(p.id), c = coachDiff(p.id); return `<button class="chipb ${c.dir ? 'warn' : ''}" onclick="diffSheet()">🎚️ ${DIFF[d][1]}${c.dir ? (c.dir > 0 ? ' · ⬆️' : ' · ⬇️') : ''}</button>`; }
function diffAfterSave(s) {
  if (!s.prog || s.prog === CPID) return; const c = coachDiff(s.prog); if (!c.dir || S.diffNote === s.prog + c.dir + c.n) return; S.diffNote = s.prog + c.dir + c.n; save();
  setTimeout(() => toast(c.dir > 0 ? '🤖 Coach : ce programme a l’air trop facile pour toi. Touche « 🎚️ » sur l’accueil pour monter d’un cran.' : '🤖 Coach : ce programme semble trop dur en ce moment. Touche « 🎚️ » sur l’accueil pour l’alléger.', 6000), 2200);
}
function progFamilies() {
  const rows = progFamRows();
  const bad = L => careOn() ? L.filter(p => progHealthWhy(p)).length : 0;
  return rows.map(([k, t, L]) => fold('pf_' + k, t + (bad(L) ? DOOR_BAD : ''), `${bad(L) ? `${bad(L) === L.length ? 'Déconseillé' : bad(L) + ' sur ' + L.length + ' déconseillé' + (bad(L) > 1 ? 's' : '')} pour l’instant · ` : ''}${L.length} programme${L.length > 1 ? 's' : ''} · ${[...new Set(L.map(p => NIV[p.niv]))].join(', ')}`, L.map(p => progRow(p)).join(''))).join('')
    + `<button class="li" style="border-color:rgba(56,189,248,.45);margin-top:8px" onclick="rehSheet()"><span class="em" style="font-size:24px">🩹</span><span class="t"><b>Rééducation : se reconstruire</b><small>Après blessure ou opération, avec l’accord de ton kiné</small></span>${ic('right')}</button>`;
}
// ---------- % du 1RM et RIR / RPE ----------
function bestE1(mv, slow) {
  const lim = Date.now() - 150 * 864e5; let b = 0;
  (S.sessions || []).forEach(s => { if (parseD(s.date).getTime() < lim) return; (s.items || []).forEach(it => { if (it.mv !== mv) return; it.sets.forEach(z => { if (z.done && z.w !== 'E' && +z.kg && +z.reps && +z.reps <= 12 && (slow == null || setSlow(it, z) === slow)) b = Math.max(b, e1rm(+z.kg, +z.reps)); }); }); });
  if (slow) return b;
  return Math.max(b, typeof tmodE1 === 'function' ? tmodE1(mv) : 0);
}
// 1RM utile pour cet exercice : celui du mode du jour, sinon celui sans tempo corrigé
function bestE1m(it) { if (!planSlow(it)) return bestE1(it.mv); return bestE1(it.mv, true) || bestE1(it.mv) * tpFac(it.tempo); }
function rirPill(it) {
  return (it.rir != null ? `<span class="pill" title="Répétitions en réserve">🎯 ${rirTxt(it.rir)} : garde ${it.rir} rép. en réserve</span>` : '') +
    (it.amrap ? '<span class="pill warn">🔥 Dernière série : maximum de répétitions propres</span>' : '');
}
// notation de l’effort en RIR (option « confirmés ») → même logique d’ajustement que Facile / Juste / À fond
function rirRow(i, j) {
  const it = L.items[i], tg = it.rir != null ? it.rir : 2;
  return `<div class="feel"><span class="mu tiny">Rép. en réserve ?</span>${[0, 1, 2, 3, 4].map(r => `<button onclick="rirSet(${i},${j},${r})" ${r === tg ? 'style="border-color:#818cf8"' : ''}>${r === 4 ? '4+' : r}</button>`).join('')}</div>`;
}
function rirSet(i, j, r) {
  const it = L.items[i], z = it.sets[j], tg = it.rir != null ? it.rir : 2, d = r - tg; z.rir = r;
  feelSet(i, j, d >= 2 ? 'f' : (d <= -2 || (r === 0 && tg >= 1)) ? 'd' : 'j');
}
function hmin2(s) { return s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ' ' + (s % 60) + ' s' : ''}` : s + ' s'; }
function ergoRecords(L) {
  const R = [];
  ERGO_M.forEach(mc => {
    const X = L.filter(s => ergoMach(s) === mc && +s.dist >= 250 && ergoSec(s)); if (!X.length) return;
    [500, 1000, 2000, 5000, 6000, 10000].forEach(d => { const Y = X.filter(s => s.dist >= d && s.dist <= d * 1.03); if (!Y.length) return; const b = Y.reduce((a, s) => ergoSec(s) / s.dist < ergoSec(a) / a.dist ? s : a);
      R.push([`${mc} ${d >= 1000 ? d / 1000 + ' km' : d + ' m'}`, `${fmtClock(Math.round(ergoSec(b) / b.dist * d))} <small class="mu">(${p500(ergoSec(b), b.dist)})</small>`, b.date]); });
    const b = X.filter(s => s.dist >= 1000).reduce((a, s) => !a || ergoSec(s) / s.dist < ergoSec(a) / a.dist ? s : a, null);
    if (b) R.push([`${mc} — meilleure allure (≥ 1 km)`, p500(ergoSec(b), b.dist), b.date]);
  });
  return R;
}
/* haut de la page vélo : créer / lancer ses séances */
function bikeTop() {
  const T = (S.templates || []).filter(t => t.bike);
  return `<div class="card"><b>🛠️ Mes séances vélo</b><p class="mu small" style="margin:4px 0 10px">Crée une séance en 10 secondes : un modèle, ou écris « 3x12min 95% r4min ». Puis lance-la en mode guidé ou exporte-la vers Zwift.</p>
    <button class="btn pri w" onclick="bkBuilder()">＋ Créer une séance vélo</button>
    ${T.map(t => { const st = bkStats(t.bike); return `<div class="bk-tpl"><div class="bk-tpl-h" onclick="bkBuilder('${t.id}')"><b>${esc(t.nom)}</b><small>${hmin(Math.round(st.sec / 60))} · TSS ${st.tss} · IF ${String(st.IF).replace('.', ',')}</small></div>${bkSvg(t.bike, null, 34)}<div class="row" style="gap:6px;margin-top:6px"><button class="btn sm pri" onclick="bkGo(S.templates.find(x=>x.id==='${t.id}'))">▶️ Lancer</button><button class="btn sm" onclick="bkBuilder('${t.id}')">✏️ Modifier</button><button class="btn sm ghost" onclick="bkZwo({nom:S.templates.find(x=>x.id==='${t.id}').nom,steps:S.templates.find(x=>x.id==='${t.id}').bike})">⬇️ Zwift</button></div></div>`; }).join('')}</div>`;
}
function bikePlanInstall() { if (!S.bikePlan) return; const i = PROGRAMS.findIndex(p => p.id === 'bikeplan'), p = buildBikePlan(S.bikePlan); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }
function bikePlanForm(goal) {
  const c = { goal: goal || 'ftp', weeks: 8, days: 4, lvl: bikeLvl(), ...(goal ? {} : S.bikePlan || {}) }, w = bodyKg(), f = ftpW();
  sheet(`<h2>📅 Mon plan vélo</h2><p class="mu small">8 objectifs × 4 niveaux. Chaque séance est structurée en watts, guidée et exportable vers Zwift.</p>
    <label class="f">Objectif<select class="in" id="bpG" onchange="bpSci()">${Object.entries(BIKE_GOAL).map(([k, [n]]) => `<option value="${k}" ${c.goal === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><div id="bpSci" class="tip" style="margin-top:6px"></div>
    <label class="f">Niveau<select class="in" id="bpL">${[1, 2, 3, 4].map(n => `<option value="${n}" ${+c.lvl === n ? 'selected' : ''}>${PLV[n]} · ${BL[n].h[0]}-${BL[n].h[1]} h/semaine</option>`).join('')}</select></label>
    <p class="mu tiny" style="margin:2px 0 8px">${f && w ? `Ta FTP : ${f} W soit ${fr(f / w, 2)} W/kg → niveau conseillé : <b>${PLV[bikeLvl()]}</b>.` : 'Renseigne ta FTP (profil cycliste) pour un niveau conseillé et des watts exacts.'} Élite : volume 12-18 h, séances plus longues et plus dures, une séance « Défi » par cycle.</p>
    <div class="grid2"><label class="f">Semaines<select class="in" id="bpW">${[6, 8, 10, 12, 16, 20].map(n => `<option ${+c.weeks === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Séances par semaine<select class="in" id="bpD">${[3, 4, 5, 6, 7].map(n => `<option ${+c.days === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <div id="bpPv"></div><button class="btn pri w" onclick="bikePlanSave()">${ic('check')}Construire mon plan</button>`);
  bpSci();
}
function bikePlanSave() { if (duoOn() && S.prog2.G.id === 'bikeplan') pgSwap(); if (S.prog && S.prog.id === 'bikeplan') progPark(); S.bikePlan = { goal: $('#bpG').value, weeks: +$('#bpW').value, days: +$('#bpD').value, lvl: +$('#bpL').value }; bikePlanInstall(); save(); closeSheet(); openProg('bikeplan'); }
/* niveau par discipline d’après les temps, puis niveau global et point faible */
function triLevels(t) {
  const L = {}, w = bodyKg();
  if (t.s400) { const css = t.s400 / 4 + 2; L.swim = css <= 85 ? 4 : css <= 100 ? 3 : css <= 120 ? 2 : 1; }
  const r10 = t.r10 || (t.r5 ? t.r5 * 2.085 : 0); if (r10) L.run = r10 <= 2160 ? 4 : r10 <= 2580 ? 3 : r10 <= 3120 ? 2 : 1;
  if ((t.ftp || ftpW()) && w) { const x = (t.ftp || ftpW()) / w; L.bike = x >= 4 ? 4 : x >= 3.2 ? 3 : x >= 2.5 ? 2 : 1; } else if (t.v40) L.bike = t.v40 >= 38 ? 4 : t.v40 >= 34 ? 3 : t.v40 >= 30 ? 2 : 1;
  const v = Object.values(L), lvl = v.length ? clamp(Math.round(v.reduce((a, b) => a + b, 0) / v.length), 1, 4) : 2;
  const lim = v.length >= 2 ? Object.entries(L).sort((a, b) => a[1] - b[1] || (a[0] === 'swim' ? -1 : 1))[0][0] : null;
  return { L, lvl, lim, r10 };
}
function triPlanInstall() { if (!S.triPlan) return; const i = PROGRAMS.findIndex(p => p.id === 'triplan'), p = buildTriPlan(S.triPlan); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }
function triPlanForm(dist) {
  const c = { dist: dist || 'M', weeks: TRI[dist || 'M'][4], sess: 7, ...(S.triPlan && (!dist || S.triPlan.dist === dist) ? S.triPlan : {}) }, f = ftpW(), tx = s => s ? tPace(s) : '';
  sheet(`<h2>🏊🚴🏃 Préparer un triathlon</h2>${doorRisk('tri') ? careTip('La partie course est déconseillée pour l’instant. Natation et vélo restent possibles ; tu peux préparer le plan et le lancer plus tard.', carePlanBtn()) : ''}<p class="mu small">Indique tes temps récents : le plan calcule ton niveau, tes allures (natation, vélo, course), repère ton point faible et construit une vraie progression de charge semaine après semaine.</p>
    <label class="f">Distance</label><div class="seg" id="tpD">${Object.entries(TRI).map(([k, v]) => `<button class="${c.dist === k ? 'on' : ''}" onclick="document.querySelectorAll('#tpD button').forEach(b=>b.classList.remove('on'));this.classList.add('on');window.__td='${k}';$('#tpW').value=${v[4]};tpPv()">${v[0].split(' (')[0]}</button>`).join('')}</div>
    <div class="grid2"><label class="f">400 m nage libre<input class="in" id="tpS" placeholder="7:20" value="${tx(c.s400)}" oninput="tpPv()"></label><label class="f">10 km course<input class="in" id="tpR" placeholder="45:00" value="${tx(c.r10)}" oninput="tpPv()"></label>
    <label class="f">FTP vélo (W)<input class="in" id="tpF" inputmode="numeric" placeholder="ou laisse vide" value="${c.ftp || f || ''}" oninput="tpPv()"></label><label class="f">ou vitesse sur 40 km (km/h)<input class="in" id="tpV" inputmode="decimal" placeholder="32" value="${c.v40 || ''}" oninput="tpPv()"></label>
    <label class="f">Semaines de préparation<input class="in" id="tpW" inputmode="numeric" value="${c.weeks}" oninput="tpPv()"></label><label class="f">Séances par semaine<select class="in" id="tpN" onchange="tpPv()">${[4, 5, 6, 7, 8, 9, 10, 12].map(n => `<option ${+c.sess === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <label class="f">Niveau<select class="in" id="tpL" onchange="tpPv()"><option value="0">Automatique (d’après mes temps)</option>${[1, 2, 3, 4].map(n => `<option value="${n}" ${+c.lvl === n ? 'selected' : ''}>${PLV[n]}</option>`).join('')}</select></label>
    <div id="tpPv"></div><button class="btn pri w" style="margin-top:10px" onclick="triPlanSave()">${ic('check')}Construire ma préparation</button>`);
  window.__td = c.dist; tpPv();
}
function triPlanSave() { if (duoOn() && S.prog2.G.id === 'triplan') pgSwap(); if (S.prog && S.prog.id === 'triplan') progPark(); S.triPlan = tpCfg(); if (S.triPlan.ftp && !ftpW()) { S.perf = S.perf || {}; S.perf.ftp = S.triPlan.ftp; } triPlanInstall(); save(); closeSheet(); openProg('triplan'); }
/* catalogue : les 8 programmes vélo (niveau intermédiaire par défaut, adaptables) */
function bikeCatalog() {
  Object.keys(TRI).forEach(d => { const p = buildTriPlan({ id: 'tri_' + d, dist: d, lvl: 2, sess: d === 'IM' || d === 'H' ? 8 : 7 }), i = PROGRAMS.findIndex(x => x.id === p.id); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }); Object.keys(BIKE_GOAL).forEach(g => { const p = buildBikePlan({ id: 'v_' + g, goal: g, lvl: g === 'block' ? 3 : 2, weeks: 8, days: 4 }), i = PROGRAMS.findIndex(x => x.id === p.id); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }); }
/* temps sous tension d’une série : répétitions × durée du tempo, ou durée tenue pour l’isométrie */
function setTUT(it, z) { if (+z.sec) return +z.sec; if (z.tp === 0) return 0; const c = tempoCycle(it.tempo); return c && +z.reps ? Math.round(+z.reps * c) : 0; }
function sessTUT(s) { return (s.items || []).reduce((a, it) => a + (it.sets || []).filter(z => z.done).reduce((b, z) => b + (z.tut || setTUT(it, z)), 0), 0); }
function isoItem(z, pr, deb) { const sec = Math.round(lerp(30, 45, pr) / 5) * 5, mv = TISO[z]; return { mv, sets: Math.round(lerp(deb ? 3 : 4, 5, pr)), sec: mv === 'isomtp' ? 5 : mv === 'copenhague' || mv === 'isorotext' || mv === 'ponthold' ? Math.min(sec, 30) : sec, rest: mv === 'isomtp' ? 120 : 90, iso: 1, note: 'Isométrie lourde : effort fort (7-8/10), douleur ≤ 3/10' }; }
function tendonize() {
  for (const p of PROGRAMS) {
    if (p._tendon || p.spec || p.debut || /^(reh_|v_|tri_|bikeplan|triplan|tendons|sp_)/.test(p.id)) continue; // v19.2 : pas d’isométrie lourde dans les programmes « premiers pas »
    const sp = p.id.startsWith('sp_') ? p.id.slice(3) : null; if (!sp && !STRENGTH_P.includes(p.id)) continue;
    const zones = sp ? SPORT_TENDONS[sp] || ['genou', 'achille'] : ['genou', 'achille', 'epaule'], deb = (p.niv || 1) <= 1;
    const weeks = p.weeks || (p.seances ? [p.seances] : []), N = weeks.length;
    weeks.forEach((wk, k) => {
      const pr = N > 1 ? k / (N - 1) : .4; let lowDone = false, upDone = false, spDone = 0;
      wk.forEach(s => {
        if (!s.items || s.sport === 'mobilite') return;
        s.items.forEach(it => { if (!it.tempo && !it.sec && !it.test && !it.pyrReps && TEMPO_MV.has(it.mv)) it.tempo = phaseTempo(pr, !!it.pct || (it.reps && it.reps <= 5)); });
        const mvs = s.items.map(it => it.mv).join(' '), low = LOWER.test(mvs), up = s.items.some(it => UPPER.test(it.mv));
        let add = [];
        if (sp) { if (spDone < 2) { add = zones.slice(spDone ? 1 : 0, spDone ? 3 : 2).map(z => isoItem(z, pr, deb)); spDone++; } }
        else { if (low && !lowDone) { add = ['genou', 'achille'].map(z => isoItem(z, pr, deb)); lowDone = true; } else if (up && !upDone) { add = [isoItem('epaule', pr, deb)]; upDone = true; } }
        add = add.filter(a => a.mv && !s.items.some(it => it.mv === a.mv)).map(a => ({ ...a, prev: a.mv })); if (!add.length) return;
        let at = 0; while (at < s.items.length && isWarm(s.items[at])) at++;
        s.items.splice(at, 0, ...add);
      });
    });
    p._tendon = 1;
    if (p.prog && !/isométrie lourde/.test(p.prog)) p.prog += ' Tendons : isométrie lourde en début de séance et tempo contrôlé (descente lente, pauses) qui évolue vers une montée explosive.';
  }
}
/* ---------- programme « Tendons solides » ---------- */
function buildTendons() {
  const H = (mv, sets, reps, tempo, rest = 120) => ({ mv, sets, reps, rest, tempo }), weeks = [];
  for (let k = 0; k < 12; k++) {
    const ph = k < 4 ? 0 : k < 8 ? 1 : 2, de = k === 3 || k === 7, pr = k / 11, isoS = de ? 3 : ph === 2 ? 3 : Math.round(lerp(4, 5, pr * 2)), isoT = ph === 0 ? Math.round(lerp(30, 45, k / 3) / 5) * 5 : 45;
    const reps = ph === 0 ? 15 : ph === 1 ? Math.round(lerp(12, 8, (k - 4) / 3)) : 6, hs = de ? 2 : ph === 0 ? 3 : 4, T3 = ph === 2 ? '3-0-X-0' : '3-0-3-0';
    const iso = (mv, s = isoS, t = isoT, r = 90) => ({ mv, sets: s, sec: t, rest: r, iso: 1 }), lab = ['isométrie et charge lente', 'charge lente lourde', 'ressort et vitesse'][ph] + (de ? ' (allégée)' : '');
    const plyo = ph === 2 ? [{ mv: 'pogo', sets: de ? 2 : 4, reps: 20, rest: 60 }, { mv: 'squatjump', sets: 3, reps: 6, rest: 90, tempo: '2-0-X-0' }] : [];
    weeks.push([
      { nom: `Sem. ${k + 1} · Genoux et chevilles · ${lab}`, sport: 'muscu', key: `${k}-0`, week: k + 1, ph: de ? 'D' : 'V', items: [T('jj', 1, 60, 30), iso('squatesp'), iso('molletisoL'), H('presse', hs, reps, T3), H('mollets', hs, reps, T3, 90), ...plyo] },
      { nom: `Sem. ${k + 1} · Coudes et épaules · ${lab}`, sport: 'muscu', key: `${k}-1`, week: k + 1, ph: de ? 'D' : 'V', items: [T('jj', 1, 60, 30), iso('isowrist'), iso('isorotext', isoS, Math.min(isoT, 30), 45), H('pompe', hs, Math.min(reps, 12), ph === 2 ? '2-0-X-0' : '3-1-1-0', 90), H('rowh', hs, reps, T3, 90), { mv: 'wristecc', sets: 3, reps: 15, rest: 60, tempo: '4-0-1-0' }] },
      { nom: `Sem. ${k + 1} · Hanches et ischios · ${lab}`, sport: 'muscu', key: `${k}-2`, week: k + 1, ph: de ? 'D' : 'V', items: [T('jj', 1, 60, 30), iso('ponthold', isoS, Math.min(isoT, 30), 60), iso('copenhague', isoS - 1, Math.min(isoT, 30), 60), H('sdtr', hs, reps, T3), H('bulgareh', hs - 1, Math.min(reps, 10), T3, 90), ...(ph >= 1 ? [{ mv: 'nordic', sets: 3, reps: ph === 1 ? 4 : 6, rest: 120, tempo: '5-0-X-0' }] : [])] }]);
  }
  return { id: 'tendons', nom: 'Tendons solides (prévention)', obj: 'force', niv: 2, sem: 12, freq: 3, mat: 'salle', ic: '🦴',
    desc: 'Rendre les tendons plus solides et plus « ressorts » : rotulien, Achille, coude, épaule, ischios et adducteurs. 3 séances de 30 à 40 min par semaine, en complément de ton sport. Pour une douleur déjà présente, vois d’abord un professionnel de santé et les programmes de rééducation.',
    prog: 'Semaines 1-4 : isométrie lourde (30 → 45 s) et charge lente (3 s / 3 s, 15 répétitions). Semaines 5-8 : charge lente plus lourde (12 → 8 répétitions). Semaines 9-12 : on garde la force et on ajoute la pliométrie (pogo, sauts) pour un tendon « ressort ». Semaines 4 et 8 allégées. Effort fort, mais douleur ≤ 3/10 pendant et le lendemain.',
    sci: 'Bohm, Mersmann & Arampatzis 2015 (méta-analyse : la charge élevée est la clé, sur plus de 12 semaines) ; Rio et al. 2015 (isométrie et douleur du tendon rotulien) ; Kongsgaard et al. 2009 (charge lente lourde 3 s / 3 s) ; Lazarczuk et al. 2022 (les protocoles à forte déformation du tendon donnent la plus grande raideur)',
    curve: weeks.map((w, k) => ({ h: +(w.reduce((a, s) => a + 35, 0) / 60).toFixed(1) * (k === 3 || k === 7 ? .7 : 1), ph: k === 3 || k === 7 ? 'D' : k < 4 ? 'base' : k < 8 ? 'dev' : 'spe' })), cfg: { kind: 'info' }, weeks };
}
function tendonsInstall() { const p = buildTendons(), i = PROGRAMS.findIndex(x => x.id === 'tendons'); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }
function tutBox(s) {
  const t = sessTUT(s); if (t < 20) return '';
  const iso = (s.items || []).filter(it => it.iso || (it.sets || []).some(z => +z.sec)).reduce((a, it) => a + it.sets.filter(z => z.done).reduce((b, z) => b + (+z.sec || 0), 0), 0);
  return `<p class="mu small" style="margin-top:8px">⏱️ Temps sous tension : <b>${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')}</b>${iso ? ` (dont ${Math.floor(iso / 60) ? Math.floor(iso / 60) + ' min ' : ''}${iso % 60} s d’isométrie)` : ''}</p>`;
}
/* préparations par sport (séances générées selon le niveau) : 2 blocs d’isométrie pour les tendons à risque du sport + tempo */
function tendonSpec(list, k, L) {
  const zones = SPORT_TENDONS[k] || ['genou', 'achille'], pr = [0, .2, .5, .8][L] != null ? [0, .2, .5, .8][L] : .4; let n = 0;
  list.forEach(s => {
    if (!s || !s.items || s.sport === 'mobilite') return;
    s.items.forEach(it => { if (!it.tempo && !it.sec && !it.test && TEMPO_MV.has(it.mv)) it.tempo = phaseTempo(pr, it.reps && it.reps <= 5); });
    if (n >= 2 || !s.items.some(it => it.reps)) return;
    const add = zones.slice(n ? 1 : 0, n ? 3 : 2).map(z => isoItem(z, pr, L <= 1)).filter(a => a.mv && !s.items.some(it => it.mv === a.mv)).map(a => ({ ...a, prev: a.mv })); if (!add.length) return;
    let at = 0; while (at < s.items.length && isWarm(s.items[at])) at++; s.items.splice(at, 0, ...add); n++;
  });
  return list;
}
// ---------- choix d’un exercice pour un emplacement ----------
function pbPick(slotK, A, used, alt) {
  const avoid = new Set([...(A.avoid || []), ...(A.inj || []).flatMap(z => (PB_INJ[z] || [0, []])[1])]);
  const ok = id => { const m = mvById(id); return m && matOk(m) && !avoid.has(id) && !used.has(id) && !(S.health && S.health.done && mvRisk(id)); };
  const list = (PB_SLOTS[slotK] || []).filter(ok);
  // exercice favori : s’il fait partie de l’emplacement, ou s’il travaille le même muscle principal de la même façon
  const ref = mvById((PB_SLOTS[slotK] || [])[0]) || {};
  const fav = (A.fav || []).find(id => ok(id) && (list.includes(id) || ((mvById(id).pk || [])[0] === (ref.pk || [])[0] && isPoly(mvById(id)) === isPoly(ref))));
  if (fav) return fav;
  return list[alt && list.length > 1 ? 1 : 0] || null;
}
function slotTime(it) { const set = (it.sec || (it.reps || 10) * 3.2) + (it.rest || 0); return it.sets * set / 60; }
function pbTemplates(A) {
  const n = A.days.length, split = A.split === 'auto' || !A.split ? pbAuto(n, A.lvl) : A.split, keys = PB_SPLIT[split][1](n);
  const seen = {}, prio = A.prio || [], prioSlots = new Set(prio.flatMap(p => (PB_PRIO[p] || [0, []])[1]));
  const budget = Math.max(20, (+A.min || 60) - 8), short = (+A.min || 60) <= 45, REST = short ? { M: 150, S: 90, A: 45, C: 30 } : PB_REST;
  const capOf = it => it.role === 'A' || it.role === 'C' ? 4 : 5;
  const T = keys.map(k => {
    const [nom, slots] = PB_TPL[k], alt = !!seen[k]; seen[k] = 1; const used = new Set(), items = [];
    slots.forEach(([sk, role]) => { const mv = pbPick(sk, A, used, alt && role !== 'M'); if (!mv) return; used.add(mv);
      const m = mvById(mv), timed = !!m.t || /gainage|deadbug|gainlat|pallof/.test(mv);
      const sets = role === 'M' ? (A.lvl >= 3 ? 4 : 3) : role === 'C' ? 3 : (A.lvl <= 1 ? 2 : 3);
      items.push({ slot: sk, role, mv, sets, ...(timed ? { sec: 40 } : { reps: role === 'M' ? 6 : role === 'S' ? 10 : 12 }), rest: timed ? REST.C : REST[role] }); });
    let t = 0; const keep = [];
    for (const it of items) { const d = slotTime(it) + 1; if (keep.length >= 3 && t + d > budget) continue; keep.push(it); t += d; }
    const region = /^low|^legs/.test(k) ? 'L' : /^fb/.test(k) ? 'F' : 'U';
    return { k, nom, region, items: keep, t };
  });
  const week = () => volWeek(T.map(t => ({ items: t.items })));
  const room = (t, d) => t.t + d <= budget;
  // +1 série sur un exercice qui touche le muscle, sinon un exercice en plus dans une séance compatible
  const boost = (g, slotsForG, allowAdd) => {
    for (const t of T) for (const it of t.items) { if (!hitsG(it.mv, g) || it.sets >= capOf(it)) continue; const d = slotTime({ ...it, sets: 1 }); if (!room(t, d)) continue; it.sets++; t.t += d; return true; }
    if (!allowAdd) return false;
    for (const sk of slotsForG) {
      const reg = PB_UP.has(sk) ? 'U' : PB_LOW.has(sk) ? 'L' : '*';
      for (const t of T) { if (reg !== '*' && t.region !== 'F' && t.region !== reg) continue; if (split === 'bro' && allowAdd !== 'any' && !(allowAdd || []).includes(t.k)) continue;
        if (t.items.some(x => x.slot === sk) || t.items.length >= 9) continue; const mv = pbPick(sk, A, new Set(t.items.map(x => x.mv)), false); if (!mv) continue;
        const it = { slot: sk, role: 'A', mv, sets: 3, reps: 12, rest: REST.A }, d = slotTime(it) + 1; if (!room(t, d)) continue; t.items.push(it); t.t += d; return true; }
    }
    return false;
  };
  // 2) minimum utile pour les grands groupes (et un peu de bras / mollets si le temps le permet)
  const fill = { Dos: ['row2', 'pull2'], Pectoraux: ['push2', 'fly'], Épaules: ['shoulder', 'rear'], Quadriceps: ['legs2', 'squat2'], 'Ischios / fessiers': ['ham', 'glute'], Biceps: ['biceps'], Triceps: ['tri'], Mollets: ['calf'] };
  // si les séances sont pleines : on prend une série à un muscle déjà bien servi pour la donner au muscle en manque
  const steal = g => { const v = week();
    for (const t of T) { const tgt = t.items.find(x => hitsG(x.mv, g) && x.sets < capOf(x)); if (!tgt) continue;
      const it = [...t.items].reverse().find(x => x !== tgt && (x.role === 'A' || x.role === 'S') && x.sets > 2 && !hitsG(x.mv, g) && VOLG.every(([h]) => !hitsG(x.mv, h) || v[h] - 1 >= volLim(A.lvl, h)[0] + 1));
      if (!it) continue; it.sets--; t.t -= slotTime({ ...it, sets: 1 }); const d = slotTime({ ...tgt, sets: 1 }); if (t.t + d <= budget) { tgt.sets++; t.t += d; return true; } it.sets++; t.t += slotTime({ ...it, sets: 1 }); }
    return false; };
  // 1) minimum utile pour chaque groupe, 2) priorités jusqu’au haut de la fourchette conseillée
  VOLG.forEach(([g]) => { if (!fill[g]) return; const [lo] = volLim(A.lvl, g); for (let k = 0; k < 12 && week()[g] < lo; k++) if (!boost(g, fill[g], split === 'bro' ? 'any' : true) && !steal(g)) break; });
  prio.forEach(p => { const g = PB_PG[p], [, hi] = volLim(A.lvl, g); for (let k = 0; k < 12 && week()[g] < hi * 0.9; k++) if (!boost(g, (PB_PRIO[p] || [0, []])[1], split === 'bro' ? (PB_FOCUS[p] || 'any') : true) && !steal(g)) break; });
  // 3) temps restant : +1 série sur les exercices secondaires, sans dépasser la fourchette des muscles touchés
  T.forEach(t => t.items.forEach(it => { if (it.role !== 'S' || it.sets >= 5) return; const v = week(), over = VOLG.some(([g]) => hitsG(it.mv, g) && v[g] >= volLim(A.lvl, g)[1]); const d = slotTime({ ...it, sets: 1 }); if (!over && room(t, d)) { it.sets++; t.t += d; } }));
  return pbOrder(T.map(t => ({ k: t.k, nom: t.nom, lower: t.region === 'L' || t.items.some(it => it.role === 'M' && /squat|hinge/.test(it.slot)), items: t.items })), A);
}
// ---------- placement dans la semaine : jambes lourdes loin de l’autre sport et pas deux jours de suite ----------
function pbOrder(T, A) {
  const days = A.days.slice().sort((a, b) => a - b), sp = new Set((A.sport && A.sport.days) || []);
  const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
  const cand = T.length <= 6 ? perms(T.map((_, i) => i)) : [T.map((_, i) => i)];
  let best = null;
  cand.forEach(pm => { let pen = 0; pm.forEach((ti, j) => { const t = T[ti], d = days[j], next = (d + 1) % 7, prevT = j ? T[pm[j - 1]] : null;
      if (t.lower && (sp.has(d) || sp.has(next))) pen += 3;
      if (prevT && days[j - 1] === d - 1 && prevT.lower && t.lower) pen += 2;
      if (prevT && prevT.k.replace(/[AB]$/, '') === t.k.replace(/[AB]$/, '') && days[j - 1] === d - 1) pen += 1; });
    pen += pm.reduce((a, ti, j) => a + (ti !== j ? 0.01 : 0), 0); // à égalité : l’ordre logique
    if (!best || pen < best.pen) best = { pen, pm }; });
  return best.pm.map((ti, j) => ({ ...T[ti], day: days[j] }));
}
// ---------- périodisation ----------
function pbPhase(A, w) {
  const W = +A.weeks || 12;
  if (W >= 8 && w === W - 1) return 'T';                   // dernière semaine : test des nouveaux maxis
  if (w % 4 === 3) return 'D';                             // semaine allégée toutes les 4 semaines
  if (A.style === 'lin') return 'L';
  if (A.style === 'pct') return ['P5', 'P3', 'P1'][w % 4];
  const blocks = W <= 8 ? ['V', 'F'] : ['V', 'F', 'I']; return blocks[Math.min(blocks.length - 1, Math.floor(w / 4) % blocks.length)];
}
function pbItem(it, ph, wb, A) {
  const o = { mv: it.mv, sets: it.sets, rest: it.rest }; if (it.sec) { o.sec = it.sec + (ph === 'D' ? 0 : Math.min(20, wb * 5)); o.sets = ph === 'D' ? 2 : it.sets; o.rest = 40; return o; }
  const obj = A.obj, R = { V: { M: 8, S: 10, A: 12 }, F: { M: 5, S: 6, A: 10 }, I: { M: 3, S: 5, A: 8 }, L: { M: 5, S: 8, A: 12 }, D: { M: 5, S: 8, A: 12 }, T: { M: 2, S: 8, A: 12 } }[ph.startsWith('P') ? 'V' : ph];
  let reps = R[it.role] || R.A; if (obj === 'muscle' && it.role === 'M' && ph !== 'T') reps += 2; if ((obj === 'seche' || obj === 'forme') && it.role !== 'M') reps += 2;
  o.reps = reps;
  if (it.role === 'M') {
    if (ph.startsWith('P')) { o.reps = { P5: 5, P3: 3, P1: 1 }[ph]; o.sets = 3; o.rm = { P5: .75, P3: .8, P1: .85 }[ph]; o.rx = '🎯 Dernière série : le maximum de répétitions propres'; o.rest = 180; }
    else if (ph === 'T') { o.sets = 1; o.reps = 2; o.rm = .93; o.rx = '🏁 Test : 1 à 2 répétitions lourdes, bien contrôlées. Ton nouveau 1RM est calculé.'; o.rest = 240; }
    else if (ph === 'D') { o.sets = 2; o.rir = 4; }
    else if (ph !== 'L') { o.rir = Math.max(1, 3 - wb); o.rest = ph === 'V' ? 150 : 180; }
  } else if (ph === 'D' || ph === 'T') o.sets = Math.max(2, Math.round(it.sets * .6));
  return o;
}
function pbWeeks(A, T) {
  const W = +A.weeks || 12;
  return Array.from({ length: W }, (_, w) => { const ph = pbPhase(A, w), wb = w % 4;
    return T.map((t, i) => ({ nom: `Sem. ${w + 1} · ${PB_DAYS[t.day]} · ${t.nom}${ph === 'D' ? ' · allégée' : ph === 'T' ? ' · test' : ''}`, sport: 'muscu', key: `pb${w}-${i}`, week: w + 1, ph, items: t.items.map(it => pbItem(it, ph, wb, A)) })); });
}
function pbBuild(A) { const T = pbTemplates(A); return { A: JSON.parse(JSON.stringify(A)), T }; }
function pbProg(P) {
  const A = P.A, n = A.days.length, split = A.split === 'auto' || !A.split ? pbAuto(n, A.lvl) : A.split;
  return { id: 'pb', nom: A.nom || `Mon programme · ${PB_SPLIT[split][0]} ${n} j`, obj: A.obj === 'seche' ? 'poids' : A.obj === 'mixte' ? 'force' : A.obj, niv: Math.min(4, A.lvl), sem: +A.weeks || 12, freq: n, mat: 'perso', ic: '🛠️',
    desc: `${+A.weeks || 12} semaines · ${n} séances (${A.days.map(d => PB_DAYS[d]).join(', ')}) · ${A.min} min · ${PB_SPLIT[split][0].toLowerCase()}. Créé à partir de tes réponses.`,
    prog: 'Charges calculées sur tes maxis puis ajustées à chaque séance ; semaine allégée toutes les 4 semaines' + ((+A.weeks || 12) >= 8 ? ' ; test de tes nouveaux maxis la dernière semaine.' : '.'), weeks: pbWeeks(A, P.T) };
}
function pbInstall() { if (!S.pb || !S.pb.T) return; const p = pbProg(S.pb), i = PROGRAMS.findIndex(x => x.id === 'pb'); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.unshift(p); }
// ---------- volume hebdomadaire par muscle ----------
function volWeek(sessions) {
  const v = {}; VOLG.forEach(g => v[g[0]] = 0);
  sessions.forEach(s => (s.items || []).forEach(it => { const m = mvById(it.mv); if (!m || it.sec) return; const n = +it.sets || 0;
    VOLG.forEach(([g, ks]) => { if ((m.pk || []).some(k => ks.includes(k))) v[g] += n; else if ((m.sk || []).some(k => ks.includes(k))) v[g] += n / 2; }); }));
  Object.keys(v).forEach(k => v[k] = Math.round(v[k] * 2) / 2); return v;
}
function volHtml(sessions, lvl) {
  const v = volWeek(sessions);
  return `<div class="card" style="margin-top:10px"><b>📊 Séries par muscle et par semaine</b><div class="mu tiny" style="margin:2px 0 6px">Repère des études pour ton niveau (bande verte). Muscle principal = 1 série, secondaire = ½.</div>
    ${VOLG.map(([g, , big]) => { const [lo, hi] = volRange(lvl, big), x = v[g], mx = Math.max(hi * 1.25, x), c = x < lo ? '#f59e0b' : x > hi * 1.15 ? '#ef4444' : '#22c55e';
      return `<div class="row" style="gap:8px;margin:5px 0;align-items:center"><span style="width:118px;font-size:13px">${g}</span><div style="flex:1;position:relative;height:10px;border-radius:5px;background:rgba(127,127,127,.15)">
        <i style="position:absolute;left:${lo / mx * 100}%;width:${(hi - lo) / mx * 100}%;top:0;bottom:0;background:rgba(34,197,94,.18);border-radius:5px"></i><i style="position:absolute;left:0;width:${Math.min(100, x / mx * 100)}%;top:2px;height:6px;border-radius:3px;background:${c}"></i></div>
        <b style="width:34px;text-align:right;font-size:13px;color:${c}">${String(x).replace('.', ',')}</b></div>`; }).join('')}</div>`;
}
function pbOpen() {
  const P = S.profile, t = S.tests.at(-1), kn = ['squat', 'dc', 'sdt', 'dm'].reduce((o, mv) => { const b = bestE1(mv); if (b) o[mv] = Math.round(b); return o; }, {});
  PBQ = (S.pb && S.pb.A) ? JSON.parse(JSON.stringify(S.pb.A)) : { obj: ['muscle', 'force'].includes(P.obj) ? P.obj : P.obj === 'poids' ? 'seche' : 'muscle', lvl: userLvl(), rm: kn,
    days: [0, 1, 3, 4].slice(0, clamp(+P.jours || 4, 2, 6)).concat([2, 5].slice(0, Math.max(0, (+P.jours || 4) - 4))), sportk: '', min: +P.min || 60, split: 'auto', prio: [], fav: [], avoid: [], sport: { k: '', days: [] }, weeks: 12, style: 'wave', mat: (P.mat || ['aucun']).slice(), inj: Object.entries(healthZones()).filter(([z, l]) => l >= 2 && PB_INJ[z]).map(([z]) => z) };
  PBQ.sportk = (PBQ.sport && PBQ.sport.k) || ''; PB_I = 0; pbDraw();
}
function pbSet(k, v) { PBQ[k] = v; pbDraw(); }
function pbToggle(k, v, max) { const a = PBQ[k] = PBQ[k] || []; const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else { if (max && a.length >= max) a.shift(); a.push(v); } pbDraw(); }
function pbBack() { if (PB_I > 0) { PB_I--; pbDraw(); } else closeSheet(); }
function pbNext() {
  const k = PB_STEPS[PB_I];
  if (k === 'lvl') { for (const mv of ['squat', 'dc', 'sdt', 'dm']) { const e = $('#pbrm_' + mv); if (!e) continue; const v = +String(e.value).replace(',', '.'); if (e.value && !(v >= 10 && v <= 500)) return toast('Valeur improbable pour ' + mvName({ mv })); if (v) PBQ.rm[mv] = v; else delete PBQ.rm[mv]; } }
  if (k === 'days' && (PBQ.days.length < 2 || PBQ.days.length > 6)) return toast('Choisis entre 2 et 6 jours');
  if (k === 'ex') PBQ.nom = ($('#pbNom') || {}).value || PBQ.nom;
  if (PB_I < PB_STEPS.length - 1) { PB_I++; return pbDraw(); }
  pbCreate();
}
function pbChips(k, opts, multi, max) {
  return `<div class="chips" style="flex-wrap:wrap;gap:8px;margin-top:8px">${opts.map(([v, l, sub]) => { const on = multi ? (PBQ[k] || []).includes(v) : PBQ[k] === v;
    return `<button class="chip ${on ? 'on' : ''}" style="padding:10px 14px;text-align:left" onclick="${multi ? `pbToggle('${k}','${v}',${max || 0})` : `pbSet('${k}',${typeof v === 'number' ? v : `'${v}'`})`}">${l}${sub ? `<small style="display:block;opacity:.7;font-weight:400">${sub}</small>` : ''}</button>`; }).join('')}</div>`;
}
function pbExList(k) { return `<div class="chips" style="flex-wrap:wrap;gap:6px;margin-top:6px">${(PBQ[k] || []).map(id => `<button class="chip on" onclick="pbToggle('${k}','${id}')">${esc(mvName({ mv: id }))} ✕</button>`).join('') || '<span class="mu tiny">Aucun</span>'}</div>`; }
function pbAddEx(k, el) { const v = String(el.value || '').trim().toLowerCase(); const m = LIB.find(x => x.n.toLowerCase() === v) || LIB.find(x => x.n.toLowerCase().startsWith(v)); el.value = ''; if (!m) return toast('Exercice introuvable'); if (!(PBQ[k] || []).includes(m.id)) pbToggle(k, m.id); }
function pbDraw() {
  const k = PB_STEPS[PB_I], n = PB_STEPS.length, A = PBQ, autoS = pbAuto(A.days.length, A.lvl);
  const H = (t, s) => `<h2 style="margin:6px 0 2px">${t}</h2>${s ? `<p class="mu small" style="margin:0">${s}</p>` : ''}`;
  let b = '';
  if (k === 'obj') b = H('Quel est ton objectif principal ?') + pbChips('obj', [['muscle', '💪 Prise de muscle', 'Volume, 6 à 12 répétitions'], ['force', '🏋️ Force', 'Charges lourdes, 3 à 6 répétitions'], ['mixte', '⚡ Muscle + force', 'Les deux, en alternant les blocs'], ['seche', '🔥 Sèche / définition', 'Garder le muscle, plus de répétitions'], ['forme', '🙂 Remise en forme', 'Tout le corps, sans excès']])
    + `<label class="f" style="margin-top:14px">Matériel</label>` + `<div class="chips" style="flex-wrap:wrap;gap:8px">${[['salle', '🏢 Salle complète'], ['halteres', '🏋️ Haltères'], ['kb', '🛎️ Kettlebell'], ['barre', '🪜 Barre de traction'], ['aucun', '🏠 Rien (poids du corps)']].map(([v, l]) => `<button class="chip ${A.mat.includes(v) ? 'on' : ''}" onclick="pbToggle('mat','${v}')">${l}</button>`).join('')}</div>`;
  else if (k === 'lvl') b = H('Ton niveau', 'Années d’entraînement régulier en musculation.') + pbChips('lvl', [[1, fem('Débutant'), 'moins d’1 an'], [2, 'Intermédiaire', '1 à 3 ans'], [3, 'Confirmé', '3 à 5 ans'], [4, 'Avancé', 'plus de 5 ans']])
    + `<label class="f" style="margin-top:14px">Tes maxis connus (1 répétition, kg) — facultatif</label><p class="mu tiny" style="margin:0 0 6px">Sert à calculer tes charges dès la 1re séance. Laisse vide si tu ne sais pas : l’appli les déduira de tes séances.</p>
      <div class="grid2">${['squat', 'dc', 'sdt', 'dm'].map(mv => `<label class="f" style="margin:0">${esc(mvName({ mv }))}<input class="in" id="pbrm_${mv}" inputmode="decimal" value="${A.rm[mv] || ''}" placeholder="kg"></label>`).join('')}</div>`;
  else if (k === 'days') b = H('Quels jours peux-tu t’entraîner ?', `${A.days.length} jour${A.days.length > 1 ? 's' : ''} choisi${A.days.length > 1 ? 's' : ''} (2 à 6).`) + `<div class="row" style="gap:6px;margin-top:10px">${PB_DAYS.map((d, i) => `<button class="chip ${A.days.includes(i) ? 'on' : ''}" style="flex:1;padding:12px 0" onclick="pbToggle('days',${i})">${d}</button>`).join('')}</div>`;
  else if (k === 'min') b = H('Combien de temps par séance ?', 'Échauffement compris. Le programme remplit la séance en fonction.') + pbChips('min', [[30, '30 min'], [45, '45 min'], [60, '1 h'], [75, '1 h 15'], [90, '1 h 30']]);
  else if (k === 'split') b = H('Comment organiser tes séances ?', `Pour ${A.days.length} jours et ton niveau, on conseille : <b>${PB_SPLIT[autoS][0].toLowerCase()}</b>.`) + pbChips('split', [['auto', '✨ Choisis pour moi', PB_SPLIT[autoS][0]], ['fb', 'Corps entier', 'Tout le corps à chaque séance'], ['ul', 'Haut / bas du corps', 'Alterne haut et jambes'], ['ppl', 'Pousser / tirer / jambes', 'Idéal à partir de 5 jours'], ['bro', 'Un muscle par séance', 'Pecs, dos, jambes, épaules, bras']]);
  else if (k === 'prio') b = H('Des muscles à prioriser ?', 'Jusqu’à 2 : plus de séries et un exercice en plus si le temps le permet.') + pbChips('prio', Object.entries(PB_PRIO).map(([v, [l]]) => [v, l]), true, 2);
  else if (k === 'ex') b = H('Tes exercices', 'Ceux que tu veux garder seront placés en priorité ; ceux à éviter ne seront jamais proposés.')
    + `<label class="f" style="margin-top:10px">⭐ À garder</label><input class="in" list="pbMv" placeholder="Rechercher un exercice…" onchange="pbAddEx('fav',this)">${pbExList('fav')}
      <label class="f" style="margin-top:12px">🚫 À éviter (douleur, machine absente…)</label><input class="in" list="pbMv" placeholder="Rechercher un exercice…" onchange="pbAddEx('avoid',this)">${pbExList('avoid')}
      <datalist id="pbMv">${LIB.filter(m => m.cat === 'force' && !m.dup).slice(0, 900).map(m => `<option value="${esc(m.n)}">`).join('')}</datalist>
      <label class="f" style="margin-top:12px">Nom du programme (facultatif)</label><input class="in" id="pbNom" value="${esc(A.nom || '')}" placeholder="Mon programme">`;
  else if (k === 'inj') b = H('Une gêne ou une blessure ?', 'Les exercices à risque pour la zone sont remplacés.') + pbChips('inj', Object.entries(PB_INJ).map(([v, [l]]) => [v, l]), true);
  else if (k === 'sport') b = H('Un autre sport à côté ?', 'Les séances de jambes lourdes seront placées loin de ces jours.') + pbChips('sportk', [['', 'Non'], ['course', '🏃 Course'], ['velo', '🚴 Vélo'], ['natation', '🏊 Natation'], ['collectif', '⚽ Sport collectif'], ['combat', '🥊 Sport de combat'], ['autre', 'Autre']].map(x => x), false).replace(/pbSet\('sportk',/g, "pbSport(")
    + (A.sport.k ? `<label class="f" style="margin-top:12px">Quels jours ?</label><div class="row" style="gap:6px">${PB_DAYS.map((d, i) => `<button class="chip ${A.sport.days.includes(i) ? 'on' : ''}" style="flex:1;padding:12px 0" onclick="pbSportDay(${i})">${d}</button>`).join('')}</div>` : '');
  else if (k === 'len') b = H('Durée et façon de progresser') + pbChips('weeks', [[4, '4 sem.'], [6, '6 sem.'], [8, '8 sem.'], [12, '12 sem.'], [16, '16 sem.']])
    + `<label class="f" style="margin-top:14px">Progression</label>` + pbChips('style', [['wave', '🌊 Par blocs (conseillé)', 'Volume → force → intensification, semaine allégée toutes les 4 sem.'], ['lin', '📈 Linéaire', 'Mêmes répétitions, la charge monte à chaque réussite'], ['pct', '🎯 5/3/1 (en % du max)', 'Pour les mouvements principaux']]);
  sheet(`<div class="wiz-p" style="display:flex;gap:4px;margin-bottom:6px">${PB_STEPS.map((_, i) => `<i style="flex:1;height:5px;border-radius:3px;background:${i < PB_I ? '#22c55e' : i === PB_I ? 'var(--ac)' : 'rgba(127,127,127,.25)'}"></i>`).join('')}</div>
    <div class="mu tiny">🛠️ Créer mon programme · question ${PB_I + 1}/${n}</div>${b}
    <div class="grid2" style="margin-top:16px;grid-template-columns:1fr 1.5fr"><button class="btn" onclick="pbBack()">${PB_I ? '← Précédent' : 'Annuler'}</button><button class="btn pri" onclick="pbNext()">${PB_I === n - 1 ? '✨ Créer mon programme' : 'Suivant →'}</button></div>`);
}
function pbSport(v) { PBQ.sport = { k: v, days: v ? PBQ.sport.days : [] }; PBQ.sportk = v; pbDraw(); }
function pbSportDay(i) { const a = PBQ.sport.days, j = a.indexOf(i); if (j >= 0) a.splice(j, 1); else a.push(i); pbDraw(); }
// ---------- création, aperçu modifiable, lancement ----------
function pbCreate() {
  const A = PBQ; S.profile.mat = A.mat.length ? A.mat.slice() : ['aucun']; S.profile.min = A.min;
  // maxis connus : enregistrés comme un test (servent au calcul des charges partout dans l’appli)
  const res = {}, bw = bodyKg() || +S.profile.poids || 0;
  Object.entries(A.rm || {}).forEach(([mv, kg]) => { if (kg && Math.abs(bestE1(mv) - kg) > 1) res[mv] = { kg, reps: 1, e1: kg, s: strScore(mv, kg, bw) }; });
  if (Object.keys(res).length) { S.tmods = S.tmods || []; S.tmods.push({ id: uid(), date: today(), src: 'saisie', k: 'force', eq: 'salle', bw, res, sc: Math.round(Object.values(res).reduce((a, x) => a + x.s, 0) / Object.keys(res).length) }); }
  PB_DRAFT = pbBuild(A); PB_WK = 0; save(); pbPreview();
}
function pbPreview() {
  const P = PB_DRAFT, prog = pbProg(P), W = prog.weeks, wk = W[PB_WK] || W[0], A = P.A;
  const dur = s => realDur(s.items, s);
  sheet(`<h2 style="margin:4px 0">🛠️ ${esc(prog.nom)}</h2><p class="mu small" style="margin:0 0 8px">${esc(prog.desc)}</p>
    <div class="phases">${W.map((w, i) => `<span class="ph" style="background:${PB_PH[w[0].ph][1]};${i === PB_WK ? 'outline:2px solid var(--tx);' : ''}cursor:pointer" onclick="PB_WK=${i};pbPreview()" title="Semaine ${i + 1}">${i + 1}</span>`).join('')}</div>
    <div class="legend" style="justify-content:flex-start;flex-wrap:wrap">${[...new Set(W.map(w => w[0].ph))].map(p => `<span><i style="background:${PB_PH[p][1]}"></i>${PB_PH[p][0]}</span>`).join('')}</div>
    <div class="row" style="justify-content:space-between;margin:10px 0 4px"><button class="btn sm ghost" ${PB_WK ? '' : 'disabled'} onclick="PB_WK--;pbPreview()">‹</button><b>Semaine ${PB_WK + 1} · ${PB_PH[wk[0].ph][0]}</b><button class="btn sm ghost" ${PB_WK < W.length - 1 ? '' : 'disabled'} onclick="PB_WK++;pbPreview()">›</button></div>
    ${wk.map((s, ti) => `<div class="kpi" style="margin-top:8px;text-align:left"><div class="row" style="justify-content:space-between"><b>${esc(s.nom.replace(/^Sem\. \d+ · /, ''))}</b><span class="pill">≈ ${dur(s)} min</span></div>
      ${s.items.map((it, j) => `<div class="row" style="gap:6px;margin-top:6px;align-items:center"><span style="flex:1;font-size:13.5px">${esc(mvName(it))} <span class="mu">${esc(itPlan(it))}${it.rm ? ` · ${Math.round(it.rm * 100)} %` : ''}</span></span>
        <button class="btn sm ghost" onclick="pbSwapSheet(${ti},${j})" aria-label="Remplacer">⇄</button><button class="btn sm ghost" onclick="pbRemove(${ti},${j})" aria-label="Retirer">✕</button></div>`).join('')}
      <button class="btn sm ghost w" style="margin-top:6px" onclick="pbAddSheet(${ti})">＋ Ajouter un exercice</button></div>`).join('')}
    ${volHtml(wk, A.lvl)}${(() => { const v = volWeek(wk), low = VOLG.filter(([g, , big]) => big && v[g] < volLim(A.lvl, g)[0]).map(x => x[0]), mx = Math.max(...wk.map(dur));
      return wk[0].ph === 'D' || wk[0].ph === 'T' ? '' : low.length ? `<div class="tip" style="margin-top:8px">⏱️ Avec ${A.min} min et ${A.days.length} jours, ${low.join(', ').toLowerCase()} ${low.length > 1 ? 'sont' : 'est'} sous le repère conseillé. Ajouter 15 min ou un jour permettrait de les compléter.</div>`
        : mx < A.min - 15 ? `<div class="tip" style="margin-top:8px">✅ Le volume conseillé est atteint en ≈ ${mx} min : inutile d’en faire plus, la récupération compte aussi.</div>` : ''; })()}
    <p class="mu tiny" style="margin-top:8px">Les changements (⇄ ✕ ＋) s’appliquent à toutes les semaines. Les séances par semaine et les charges se recalculent automatiquement.</p>
    <div class="grid2" style="margin-top:10px;grid-template-columns:1fr 1.5fr"><button class="btn" onclick="PB_I=${PB_STEPS.length - 1};pbDraw()">← Réponses</button><button class="btn pri" onclick="pbLaunch()">${ic('play')}Lancer ce programme</button></div>`);
}
function pbSwapSheet(ti, j) {
  const t = PB_DRAFT.T[ti], it = t.items[j], used = new Set(t.items.map(x => x.mv)), m0 = mvById(it.mv) || {};
  const alts = [...new Set([...(PB_SLOTS[it.slot] || []), ...LIB.filter(m => m.cat === 'force' && !m.dup && (m.pk || [])[0] === (m0.pk || [])[0]).map(m => m.id)])].filter(id => id !== it.mv && !used.has(id)).map(mvById).filter(m => m && matOk(m)).slice(0, 14);
  sheet(`<h2>⇄ Remplacer ${esc(mvName(it))}</h2><p class="mu small">Même muscle, avec ton matériel. Le changement vaut pour toutes les semaines.</p>
    ${alts.map(m => `<button class="li" onclick="pbSwap(${ti},${j},'${m.id}')">${mvImg(m.id, 'thumb')}<span class="t"><b>${esc(m.n)}</b><small>${esc(m.mat || '')}</small></span></button>`).join('')}
    <button class="btn ghost w" style="margin-top:8px" onclick="pbPreview()">Annuler</button>`);
}
function pbSwap(ti, j, id) { PB_DRAFT.T[ti].items[j].mv = id; pbPreview(); }
function pbRemove(ti, j) { const t = PB_DRAFT.T[ti]; if (t.items.length <= 2) return toast('Garde au moins 2 exercices'); t.items.splice(j, 1); pbPreview(); }
function pbAddSheet(ti) {
  sheet(`<h2>＋ Ajouter un exercice</h2><input class="in" id="pbAddIn" list="pbMv2" placeholder="Rechercher un exercice…"><datalist id="pbMv2">${LIB.filter(m => m.cat === 'force' && !m.dup && matOk(m)).slice(0, 900).map(m => `<option value="${esc(m.n)}">`).join('')}</datalist>
    <div class="grid2" style="margin-top:12px"><button class="btn" onclick="pbPreview()">Annuler</button><button class="btn pri" onclick="pbAdd(${ti})">Ajouter</button></div>`);
}
function pbAdd(ti) {
  const v = String($('#pbAddIn').value || '').trim().toLowerCase(), m = LIB.find(x => x.n.toLowerCase() === v) || LIB.find(x => x.n.toLowerCase().startsWith(v)); if (!m) return toast('Exercice introuvable');
  const poly = isPoly(m), timed = !!m.t; PB_DRAFT.T[ti].items.push({ slot: 'x', role: poly ? 'S' : 'A', mv: m.id, sets: 3, ...(timed ? { sec: 40 } : { reps: poly ? 8 : 12 }), rest: timed ? 40 : poly ? 120 : 75 }); pbPreview();
}
function pbLaunch() {
  const d = PB_DRAFT; progGo('pb', { id: 'pb' }, { def: d, nom: d.A.nom || 'Mon programme', set: () => { S.pb = d; S.profile.jours = d.A.days.length; S.remind = { time: '18:30', alert: 0, ...(S.remind || {}), days: d.A.days.slice() }; }, after: pbLaunched });
}
function pbLaunched() {
  go('home'); confetti(80);
  const nx = nextProgSession(); sheet(`<h2>🛠️ Programme prêt !</h2><p class="mu small">Première séance : <b>${esc(nx ? nx.s.nom : '')}</b>${nx ? ` · ${durLab(nx.s, { src: { type: 'prog' } })}` : ''}. Elle t’attend aussi sur l’accueil.</p><button class="btn pri w" style="min-height:54px;font-size:17px;margin-top:10px" onclick="closeSheet();startProgSession()">${ic('play')}Démarrer la séance maintenant</button><button class="btn ghost w" style="margin-top:8px" onclick="closeSheet()">Plus tard</button>`);
}
// ---------- programmes existants : remplacements permanents, temps par séance et volume selon le niveau ----------
function progAdapt(s, p) {
  if (!s || !s.items || !p) return s;
  const sw = (S.swaps || {})[p.id]; if (sw) s.items = s.items.map(it => sw[it.mv] && mvById(sw[it.mv]) ? { ...it, mv: sw[it.mv], n: undefined } : it);
  if (p.id === 'pb' || p.reh || p.coach || s.sport !== 'muscu' || !Array.isArray(s.items) || s.items.some(it => Array.isArray(it.sets))) return s;
  const lvl = (S.pb && S.pb.A && S.pb.A.lvl) || userLvl(), target = +S.profile.min || 0, its = s.items, notes = [];
  const poly = it => { const m = mvById(it.mv); return m && isPoly(m); };
  // confirmé / avancé : une série de plus sur les mouvements de base (sans dépasser 5)
  if (lvl >= 3) its.forEach(it => { if (typeof it.sets === 'number' && !it.sec && poly(it) && it.sets < 5) { it.sets++; notes.push('+1 série (niveau)'); } });
  if (target) {
    let d = realDur(its, s);
    // trop long : on enlève des séries d’isolation, puis les derniers exercices d’isolation
    for (let g = 0; d > target + 5 && g < 30; g++) { const a = [...its].reverse().find(it => typeof it.sets === 'number' && it.sets > 2 && !poly(it)) || [...its].reverse().find(it => typeof it.sets === 'number' && it.sets > 2);
      if (a) a.sets--; else if (its.length > 3) its.splice(its.findLastIndex(it => !poly(it)) >= 0 ? its.findLastIndex(it => !poly(it)) : its.length - 1, 1); else break; d = realDur(its, s); }
    // trop court : +1 série sur les exercices de base puis les autres (jusqu’à 5 / 4)
    for (let g = 0; d < target - 10 && g < 30; g++) { const a = its.find(it => typeof it.sets === 'number' && !it.sec && it.sets < (poly(it) ? 5 : 4) && (poly(it) || its.every(x => !poly(x) || x.sets >= 5))); if (!a) break; a.sets++; d = realDur(its, s); }
    s.fit = `⏱️ Ajustée à tes ${target} min : ≈ ${realDur(its, s)} min`;
  }
  return s;
}
// v19.2 : garde-fous niveau et matériel, appliqués à chaque séance de programme
// - exercice sans le matériel nécessaire → variante faisable (ex. mollet lesté → mollet isométrique au poids du corps), sinon retiré
// - débutant : isométrie « lourde » ramenée à modérée (3 × 30 s max, effort 5-6/10), burpees et sauts remplacés par une version simple
// remplacements fixes et sensés (une isométrie reste une isométrie, un saut devient un mouvement sans impact)
const LG_ALT = { molletisoL: 'molletiso', squatesp: 'chaise', isomtp: 'ponthold', isowrist: 'tenue', isorotext: 'isoepaule' };
const LG_BEG = { burpee: ['squatchaise', 'mc', 'jj', 'shadow', 'fentes', 'pont', 'superman'], squatjump: ['squatchaise', 'chaise'], commando: ['gainage', 'mc'], pogo: ['mollets', 'jj'],
  // v20.0 : versions régressées par défaut pour débuter (plan de correction, point 1)
  pompe: ['pompegenoux', 'xinclinepushup', 'pompemur'], pikepush: ['xinclinepushup', 'pompegenoux', 'pompemur'], pompediam: ['pompegenoux', 'pompemur'], xpushupsclosetricepspos: ['pompegenoux', 'pompemur'], xdeclinepushup: ['xinclinepushup', 'pompegenoux'], xpushupswithfeetelevate: ['xinclinepushup', 'pompegenoux'],
  pompe1demi: ['pompegenoux'], pompeiso: ['pompegenoux'], xclockpushup: ['pompegenoux'], xsinglearmpushup: ['pompegenoux'], pompearch: ['pompegenoux'], xbodyup: ['gainage'],
  bulgare: ['squatchaise', 'xbodyweightsquat'], fenteesc: ['squatchaise', 'fentes'], pistol: ['squatchaise', 'xbodyweightsquat'], dips: ['dipschaise'], tractions: ['tracassist'], hspu: ['xinclinepushup'], atr: ['gainage'], xhandstandpushups: ['xinclinepushup'] };
// débutant : jamais un exercice de niveau 2-3 sans version simplifiée ; gainage et tenues limités à 30 s
function begRegress(it, m, used, notes) {
  const L = LG_BEG[it.mv] || ((m.niv || 1) >= 2 ? altsFor(it.mv, 40).filter(x => (x.niv || 1) <= 1).map(x => x.id) : []);
  const zs = activePain(), C = L.map(mvById).filter(x => x && matOk(x) && !mvRisk(x.id) && !(zs.length && zoneHit(x.id, zs))), a = C.find(x => !used.has(x.id)) || C[0]; if (!a) return it; // v22.2 : jamais une version simplifiée qui charge la zone blessée
  used.add(a.id); notes.push(fem(`${m.n} → ${a.n} (version débutant)`)); return { ...it, mv: a.id, n: undefined };
}
function levelGuard(s) {
  if (!s || !Array.isArray(s.items) || (!s.gen && s.items.some(it => Array.isArray(it.sets)))) return s;
  const lvl = userLvl(), notes = [], used = new Set(s.items.map(it => it.mv));
  const pick = (it, m, why, f) => { const a = altsFor(it.mv, 60).find(x => x && !used.has(x.id) && matOk(x) && x.s === m.s && !mvRisk(x.id) && (!f || f(x))); if (a) { used.add(a.id); notes.push(`${m.n} → ${a.n} (${why})`); } return a; };
  s.items = s.items.map(it => {
    let m = mvById(it.mv); if (!m) return it;
    if (!matOk(m)) { const fx = LG_ALT[it.mv] && mvById(LG_ALT[it.mv]), a = fx && matOk(fx) && !used.has(fx.id) ? fx : it.sec ? null : pick(it, m, 'matériel'); if (!a) { notes.push(`${m.n} retiré (matériel)`); return null; } if (a === fx) { used.add(a.id); notes.push(`${m.n} → ${a.n} (matériel)`); } it = { ...it, mv: a.id, n: undefined }; m = a; }
    if (lvl <= 1 && it.iso && !Array.isArray(it.sets)) { it = { ...it, sets: Math.min(+it.sets || 3, 3), sec: Math.min(+it.sec || 30, 30), iso: 0, note: 'Isométrie modérée (tu débutes) : effort 5-6/10, aucune douleur' }; }
    if (lvl <= 1 && (LG_BEG[it.mv] || (m.niv || 1) >= 2)) { it = begRegress(it, m, used, notes); m = mvById(it.mv) || m; }
    if (lvl <= 1 && it.sec > 30 && /gainage|planche|chaise au mur|tenue/i.test(m.n || '')) it = Array.isArray(it.sets) ? { ...it, sets: it.sets.map(z => z.sec > 30 ? { ...z, sec: 30 } : z) } : { ...it, sec: 30 };
    if (lvl <= 1 && Array.isArray(it.sets)) it = { ...it, sets: it.sets.map(z => z.sec > 30 && /gainage|planche|chaise au mur|tenue/i.test(m.n || '') ? { ...z, sec: 30 } : z) };
    return it;
  }).filter(Boolean);
  if (notes.length) s.healthSwap = [...(s.healthSwap || []), ...notes];
  return s;
}
// carte « planifie ta semaine » : le week-end pour la semaine suivante, le lundi pour la semaine en cours
function planPrompt() {
  const d = new Date().getDay(), off = d === 6 || d === 0 ? 1 : d === 1 ? 0 : null; if (off == null) return '';
  const ws = weekDates(off)[0]; if (S.weekOk[ws]) return '';
  return `<div class="card plancard"><div class="row"><div class="em" style="font-size:28px">📅</div><div style="flex:1"><b>Planifie ${off ? 'la semaine prochaine' : 'ta semaine'}</b><div class="mu small">Des choses de prévu ? Indique tes indisponibilités, l’entraînement s’adapte.</div></div></div>
    <div class="grid2" style="margin-top:12px"><button class="btn pri" onclick="openPlanner(${off})">Planifier</button><button class="btn ghost" onclick="S.weekOk['${ws}']=1;save();render()">Semaine normale</button></div></div>`;
}
function nextProgSession() {
  if (!S.prog) return null; progFix(); const p = PROGRAMS.find(x => x.id === S.prog.id); if (!p) return null;
  const all = progSessions(p).map((s, i) => ({ ...s, key: s.key || String(i) })); if (p.days) dayClose(all); const s = p.days ? (daySched(p, all, 1)[0] || {}).s : all.find(x => !S.prog.done.includes(x.key));
  H_SKIP = !!p.reh; const ps = !s ? null : p.coach ? JSON.parse(JSON.stringify(s)) : applyDiff(personalize(JSON.parse(JSON.stringify(s))), diffOf(p.id)); H_SKIP = false; // rééducation : exercices choisis pour la zone, validés par le kiné
  return s ? { p, s: guardSession(p.reh ? ps : p.coach ? progAdapt(ps, p) : levelGuard(progAdapt(healthFilter(ps), p)), { src: { type: 'prog' } }), /* v22.2 : l’aperçu, l’accueil et le lancement montrent exactement la même séance */ done: S.prog.done.length, total: all.length } : null;
}

// ===================== v18.1 : où j'en suis dans mon programme, et quand faire la prochaine séance =====================
const JRS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const PP_PAT = { 1: [2], 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
const PP_HAUT = ['pecs', 'dorsaux', 'milieudos', 'trapezes', 'epaules', 'biceps', 'triceps', 'avantbras'], PP_BAS = ['quadris', 'fessiers', 'ischios', 'mollets', 'adducteurs', 'abducteurs'];
// groupes musculaires principaux d'une séance (haut, bas, ou les deux) : sert à dire si on peut enchaîner
function ppGroups(s) {
  if (!s || !s.items) return [s && s.sport || 'autre']; const G = new Set();
  s.items.forEach(it => { const m = mvById(it.mv); if (!m || m.cat !== 'force' || (typeof isWarm === 'function' && isWarm(it))) return; const k = (m.pk || [])[0]; if (PP_HAUT.includes(k)) G.add('haut'); else if (PP_BAS.includes(k)) G.add('bas'); });
  return G.size ? [...G] : ['corps'];
}
const ppWk = (s, perWk) => { const m = /^(\d+)-/.exec(s.key || ''); return m ? +m[1] : s.week ? s.week - 1 : Math.floor((+s.key || 0) / perWk); };
const ppDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), ppAdd = (d, n) => ymd(new Date(Date.parse(d + 'T12:00:00') + n * 864e5));
const ppJour = (d, t) => d === t ? 'aujourd’hui' : d === ppAdd(t, 1) ? 'demain' : d === ppAdd(t, 2) ? 'après-demain' : JRS[(new Date(d + 'T12:00:00').getDay() + 6) % 7] + ' ' + new Date(d + 'T12:00:00').getDate();
function progPlan(nx) {
  nx = nx || nextProgSession(); if (!nx || !S.prog) return null;
  const p = nx.p, t = today(), rate = duoOn() ? Math.max(1, duoNof()) : Math.max(1, Math.round(wantPerWeek())), /* rate = séances par semaine demandées en ce moment ; perWk = découpage du programme */ all0 = progSessions(p).map((s, i) => ({ ...s, key: s.key || String(i) })), perWk = Math.max(1, Math.round(p.freq || 3)), all = all0.map(s => ({ ...s, wk: ppWk(s, perWk) }));
  const nWk = Math.max(p.sem || 1, ...all.map(s => s.wk + 1)), wk = all.find(s => s.key === nx.s.key).wk, inWk = all.filter(s => s.wk === wk), doneWk = inWk.filter(s => S.prog.done.includes(s.key)).length;
  const hist = S.sessions.filter(s => s.prog === p.id).sort((a, b) => a.date < b.date ? -1 : 1), last = hist.at(-1), lastS = last && all.find(x => x.nom === last.nom);
  const G = ppGroups(nx.s), LG = last ? (last.items ? ppGroups(last) : lastS ? ppGroups(lastS) : ['corps']) : [], same = G.some(g => LG.includes(g)) || G.includes('corps') || LG.includes('corps');
  // écart conseillé : 48 h pour les mêmes muscles, enchaînement possible si muscles différents ; et pas plus de `perWk` séances sur 7 jours
  // séances courtes ou douces prévues 4 fois ou plus par semaine (rééducation, mobilité, express) : un jour suffit
  const soft = perWk >= 4 && !!(p.reh || (p.seances && p.seances.length < perWk)), wait = !last && S.prog.start > t ? S.prog.start : '';
  let gap = !last ? 0 : same && !soft ? 2 : 1; if (perWk <= 2 || rate <= 2 || (careGap() && !p.reh)) gap = Math.max(gap, 2);
  let next = last ? ppAdd(last.date, gap) : wait || t; const wk7 = hist.filter(s => ppDays(s.date, t) < 7); if (wk7.length >= (careSlow() ? rate : perWk)) { const n7 = ppAdd(wk7[0].date, 7); if (n7 > next) next = n7; }
  if (perWk < 5) { for (let k = 0; k < 3; k++) { if (hist.some(s => s.date === ppAdd(next, -1)) && hist.some(s => s.date === ppAdd(next, -2))) next = ppAdd(next, 1); else break; } }
  if (next < t) next = t; const R = S.remind || {}, pat = p.days ? p.days : R.days && R.days.length ? careDays(R.days.slice().sort()) : PP_PAT[Math.min(7, careSlow() ? rate : perWk)] || PP_PAT[3];
  if (careGap() && !p.reh && !wait) { const all1 = S.sessions.filter(countable).map(s => s.date); for (let k = 0; k < 14 && (careNear(next, all1) && !all1.includes(next) || S.avail[next] === 'off'); k++) next = ppAdd(next, 1); }
  const doneToday = hist.some(s => s.date === t), late = last && !p.days ? ppDays(last.date, t) - gap : 0;
  // saison : pas de séance du programme le jour du match, la veille ni le lendemain
  const X = p.days && daySched(p, all, 1)[0]; if (X) next = X.d; else if (!p.reh) for (let k = 0; k < 10 && evBusy(next); k++) next = ppAdd(next, 1);
  const DU = !p.days && !wait ? duoNext() : ''; if (DU) next = DU; /* v25.6 : à deux programmes, un seul calcul de semaine décide */
  const st = doneToday ? 'fait' : next > t ? 'repos' : late >= 4 && !DU ? 'retard' : 'go';
  const why = wait ? `Ton programme commence le ${fmtDate(wait, { weekday: 'long', day: 'numeric', month: 'long' })}. Tu peux aussi commencer plus tôt.` : X ? (X.late ? 'Ton coach l’avait prévue hier : tu peux la faire aujourd’hui.' : `Ton coach a placé cette séance le ${JRS[X.s.day]}.`) : DU ? `Jour choisi en tenant compte de « ${esc(S.prog2.nom)} », que tu suis en même temps.` : !last ? 'Première séance du programme : lance-la quand tu veux.' : careGap() && !p.reh ? `${repOn() ? 'Mode reprise' : 'Douleur signalée'} : un jour de repos entre deux séances, le temps que la zone récupère.` : soft ? 'Séances courtes ou douces : un jour d’écart suffit, sans dépasser 2 jours d’affilée.' : same ? `Ta dernière séance (${esc(last.nom.replace(/^Sem\. \d+ · /, ''))}) a travaillé les mêmes muscles : laisse-leur 48 h.` : `Ta dernière séance (${esc(last.nom.replace(/^Sem\. \d+ · /, ''))}) a travaillé d’autres muscles : tu peux enchaîner dès le lendemain.`;
  const mct = p.reh ? null : matchCtx(t); return { p, all, perWk, rate: careSlow() ? rate : perWk, nWk, wk, inWk, doneWk, last, next, wait, soft, st, why: ['match', 'veille', 'lendemain'].includes(mct) && st === 'repos' ? MC_TXT[mct][0] + ' ' + MC_TXT[mct][1] + ' : ' + MC_TXT[mct][2] : why, same, pat, late, G };
}
const PP_ST = { go: ['🟢', 'C’est le bon jour'], repos: ['🛌', 'Repos conseillé aujourd’hui'], fait: ['✅', 'Séance du programme faite aujourd’hui'], retard: ['🔁', 'On reprend où tu en étais'] };
function progPlanLine(P) {
  if (!P) return ''; const t = today(), nm = esc(nextProgSession().s.nom.replace(/^Sem\. \d+ · /, ''));
  if (P.wait) return `🗓️ Début le <b>${ppJour(P.wait, t)}</b> : « ${nm} »`;
  if (P.st === 'go') return `${PP_ST.go[0]} <b>${PP_ST.go[1]}</b> pour « ${nm} »`;
  if (P.st === 'retard') return `${PP_ST.retard[0]} <b>Pas besoin de rattraper</b> : fais « ${nm} » aujourd’hui et continue normalement`;
  return `${PP_ST[P.st][0]} <b>${PP_ST[P.st][1]}</b> · prochaine « ${nm} » ${ppJour(P.next, t)}`;
}
// que faire un jour de repos (ou après la séance du programme)
function ppRestTip(P) {
  const bas = P.G.includes('bas'); return P.st === 'fait' ? 'Si tu veux bouger encore : marche, mobilité ou étirements doux. Évite une 2e séance lourde.'
    : `Tu peux faire du cardio léger (marche, vélo tranquille 20–40 min), de la mobilité ou du gainage.${bas ? ' Évite course intense et sauts : les jambes travaillent à la prochaine séance.' : ''}`;
}
function progCard(nx) {
  const P = progPlan(nx); if (!P) return ''; const p = P.p, t = today();
  const short = s => { const b = s.nom.replace(/^Sem\. \d+ · /, '').split(/ [·(]/)[0]; return b.length <= 12 ? b : b.split(' ').slice(0, 2).join(' ').slice(0, 12); }, names = P.inWk.map(short);
  const dots = P.inWk.map((s, i) => { const d = S.prog.done.includes(s.key), cur = s.key === nx.s.key, nb = names.filter(x => x === names[i]).length > 1 ? ' ' + (names.slice(0, i + 1).filter(x => x === names[i]).length) : ''; return `<span class="pp-dot ${d ? 'ok' : cur ? 'cur' : ''}" title="${esc(s.nom)}">${d ? '✓ ' : ''}${esc(names[i] + nb)}</span>`; }).join('');
  const N22 = S.prog.note22, n22 = N22 ? `<div class="tip" style="margin-bottom:10px;border-color:rgba(245,158,11,.55)">🩹 <b>Rythme corrigé.</b> Ce programme avançait trop vite : une séance comptait pour une semaine entière. D’après tes séances faites, tu es en semaine ${N22.now} (et non ${N22.was}). En cas de doute, demande à ton kiné.<div style="margin-top:6px"><button class="btn sm" onclick="delete S.prog.note22;save();render()">J’ai compris</button></div></div>` : '';
  return `<h3 class="sec">En cours</h3>${n22}<div class="card"><div class="row"><div class="em" style="font-size:28px">${p.ic}</div><div style="flex:1"><b>${esc(p.nom)}</b><div class="mu small">Semaine ${P.wk + 1} sur ${P.nWk} · ${careSlow() && !P.p.reh ? careRateTxt() : `${duoNof() || P.perWk} séances par semaine`}</div></div></div>
    <div class="pbar" style="margin:12px 0 6px"><i style="width:${Math.round(nx.done / nx.total * 100)}%"></i></div><div class="mu tiny">${nx.done}/${nx.total} séances au total · cette semaine ${careSlow() ? `${weekStats().n}/${weekGoal()}` : `${P.doneWk}/${P.inWk.length || P.perWk}`}</div>
    <div class="pp-dots">${dots}</div>
    <div class="pp-next"><div class="small">${progPlanLine(P)}</div><div class="mu tiny" style="margin-top:4px">${P.why}</div>${P.st === 'repos' || P.st === 'fait' ? `<div class="mu tiny" style="margin-top:4px">💡 ${ppRestTip(P)}</div>` : ''}</div>${typeof weekAdjHtml === 'function' ? weekAdjHtml(P) : ''}
    <div class="grid2 pp-go" style="margin-top:12px"><button class="btn ${P.st === 'repos' || P.st === 'fait' ? '' : 'pri'}" onclick="startProgSession()">${ic('play')}${P.st === 'repos' || P.st === 'fait' ? 'Faire quand même' : 'Démarrer'}</button><button class="btn" onclick="progPlanSheet()">📅 Mon planning</button></div>
    <div style="text-align:center;margin-top:12px"><a class="mu tiny" onclick="progStop()">Arrêter ce programme</a></div></div>`;
}
// jours conseillés pour les séances restantes de la semaine (+ début de la suivante), en respectant les règles du programme
function ppSchedule(P) {
  if (P.p.days) return daySched(P.p, P.all, Math.max(2, P.perWk)).map(x => [x.d, x.s]);
  if (duoOn()) return duoItems().filter(i => i.u === S.prog.u).map(i => [i.date, i.s]);
  const rest = P.inWk.filter(s => !S.prog.done.includes(s.key)), sched = []; let d = P.next, prevG = P.last ? (P.last.items ? ppGroups(P.last) : ['corps']) : [];
  const H = S.sessions.filter(s => s.prog === P.p.id).map(s => s.date);
  rest.concat(P.all.filter(s => s.wk === P.wk + 1)).slice(0, Math.max(rest.length, 2)).forEach((s, i) => {
    if (i) { const g = ppGroups(s), sm = g.some(x => prevG.includes(x)) || g.includes('corps'); d = ppAdd(d, (sm && !P.soft) || P.rate <= 2 || (careGap() && !P.p.reh) ? 2 : 1);
      // pas plus de `perWk` séances sur 7 jours, et pas plus de 2 jours d'affilée (sauf 5 séances ou plus par semaine)
      for (let k = 0; k < 14; k++) { if (!P.p.reh && evBusy(d)) { d = ppAdd(d, 1); continue; } if (S.avail[d] === 'off' || (careGap() && !P.p.reh && careNear(d, H))) { d = ppAdd(d, 1); continue; } const in7 = H.filter(x => ppDays(x, d) < 7 && ppDays(x, d) > 0).length, run = H.includes(ppAdd(d, -1)) && H.includes(ppAdd(d, -2)); if (in7 < P.rate && (P.perWk >= 5 || !run)) break; d = ppAdd(d, 1); } }
    sched.push([d, s]); H.push(d); prevG = ppGroups(s);
  });
  return sched;
}
function progPlanSheet() {
  const nx = nextProgSession(), P = progPlan(nx); if (!P) return; const t = today();
  // semaine en cours : jours conseillés pour les séances restantes, en respectant le rythme (pas deux fois les mêmes muscles d'affilée)
  const sched = ppSchedule(P);
  const wkList = Array.from({ length: P.nWk }, (_, w) => { const L = P.all.filter(s => s.wk === w), n = L.filter(s => S.prog.done.includes(s.key)).length;
    return `<details class="card" ${w === P.wk ? 'open' : ''} style="padding:10px 12px"><summary class="row" style="justify-content:space-between"><b>Semaine ${w + 1}</b><span class="mu small">${n === L.length ? '✅ ' : ''}${n}/${L.length}</span></summary>${L.map(s => `<div class="row small" style="margin:6px 0;gap:8px"><span>${S.prog.done.includes(s.key) ? '✅' : s.key === nx.s.key ? '▶️' : '⚪'}</span><span style="flex:1${s.key === nx.s.key ? ';font-weight:700' : ''}">${esc(s.nom.replace(/^Sem\. \d+ · /, ''))}</span><span class="mu tiny">${ppGroups(s).map(g => ({ haut: 'haut', bas: 'bas', corps: 'complet' }[g] || g)).join(' + ')}</span></div>`).join('')}</details>`; }).join('');
  sheet(`<h2>📅 ${esc(P.p.nom)}</h2><p class="mu small">Semaine ${P.wk + 1} sur ${P.nWk} · ${careSlow() && !P.p.reh ? careRateTxt() : `${duoNof() || P.perWk} séances par semaine`} · ${nx.done}/${nx.total} faites</p>
    <div class="card" style="border-color:rgba(34,197,94,.45)"><div class="small">${progPlanLine(P)}</div><div class="mu tiny" style="margin-top:4px">${P.why}</div></div>
    <h3 class="sec">Prochaines séances conseillées</h3><div class="card">${sched.map(([d, s]) => `<div class="row" style="margin:6px 0;gap:10px"><b style="min-width:92px;text-transform:capitalize">${ppJour(d, t)}</b><span class="small" style="flex:1">${esc(s.nom.replace(/^Sem\. \d+ · /, ''))}</span></div>`).join('')}
      <div class="mu tiny" style="margin-top:6px">Les jours entre deux : repos, cardio léger ou mobilité. Si tu rates un jour, pas de rattrapage : tu décales simplement.</div></div>
    <h3 class="sec">Les règles du programme</h3><div class="card small" style="line-height:1.55">
      ${duoOn() ? `• <b>${duoNof()} séance${duoNof() > 1 ? 's' : ''} par semaine</b>, à côté de « ${esc(S.prog2.nom)} ».<br>` : `• <b>${P.rate} séances par semaine</b>${careSlow() && P.rate < P.perWk ? ` ${repOn() ? 'pendant ta reprise' : 'tant que tu as mal'} (${P.perWk} ensuite)` : ''}, idéalement ${P.pat.map(i => JRS[i]).join(', ')}.<br>`}
      ${careGap() && !P.p.reh ? '• <b>Un jour de repos</b> entre deux séances, quels que soient les muscles.' : '• <b>Muscles différents</b> (ex. haut puis bas) : tu peux enchaîner deux jours de suite.'}<br>
      ${P.soft ? '• <b>Séances courtes ou douces</b> : un jour d’écart suffit.' : '• <b>Mêmes muscles</b> : au moins 48 h entre les deux (un jour de repos).'}<br>
      • <b>Pas plus de ${duoNof() || P.rate} séances sur 7 jours</b> : si tu es en avance, l’appli te propose du repos.<br>
      • <b>Jour de repos</b> : marche, vélo tranquille, mobilité, gainage. Pas de séance lourde en plus.</div>
    <h3 class="sec">Tout le programme</h3>${wkList}`);
}
function startProgSession(ex) { if (typeof rehPhaseInfo === 'function' && (rehPhaseInfo() || {}).need) return rehGateSheet(); const nx = nextProgSession(); if (nx) startLive(ex ? express(nx.s) : nx.s, { src: { type: 'prog', key: nx.s.key } }); }
function progRaw() {
  const t = S.tests.at(-1), rec = recommend();
  let h = `<!--§custom--><button class="li" style="${S.prog ? '' : 'border-color:rgba(34,197,94,.6);background:linear-gradient(135deg,rgba(34,197,94,.12),rgba(129,140,248,.1))'}" onclick="pbOpen()"><span class="em" style="font-size:26px">🛠️</span><span class="t"><b>Créer mon programme</b><small>10 questions : objectif, maxis, jours, temps, priorités, exercices, gênes, autre sport</small></span>${ic('right')}</button>`
    + (S.pb && S.pb.T ? `<button class="li" onclick="PB_DRAFT=JSON.parse(JSON.stringify(S.pb));PB_WK=0;pbPreview()"><span class="em">📝</span><span class="t"><b>Modifier mon programme créé</b><small>Exercices, séries, puis relancer</small></span>${ic('right')}</button>` : '')
    + `<button class="li" onclick="customProgSheet()"><span class="em">🧬</span><span class="t"><b>Programme automatique rapide</b><small>Sans questions, à partir du profil</small></span>${ic('right')}</button>`;
  h += '<!--§test-->' + (t ? `<div class="card"><div class="row"><div class="em" style="font-size:28px">🧪</div><div style="flex:1"><b>Ton niveau : ${lvTxt(t)}</b><div class="mu small">Test du ${fmtDate(t.date, { day: 'numeric', month: 'long' })} · objectif ${OBJ[S.profile.obj].toLowerCase()}</div></div><button class="btn sm" onclick="showTest(${S.tests.length - 1})">Détail</button></div>
      <div class="grid2" style="margin-top:12px"><button class="btn" onclick="startTest()">${ic('test')}Refaire le test</button><button class="btn" onclick="tmodHub()">🔬 Tests complémentaires</button></div></div>`
    : `<div class="card" style="border-color:rgba(245,158,11,.45)"><b>🧪 Avant de choisir : teste tes capacités</b><p class="mu small">Une séance structurée (échauffement + 5 tests) pour connaître ton niveau et adapter les séries, durées et allures du programme.</p><button class="btn pri w" onclick="startTest()">${ic('test')}Faire le test</button></div>`);
  const nx = nextProgSession(); h += '<!--§encours-->';
  if (S.prog && !PROGRAMS.find(x => x.id === S.prog.id)) progReinstall(); if (S.prog && !PROGRAMS.find(x => x.id === S.prog.id)) { S.prog = null; save(); }
  if (S.prog) { const p = PROGRAMS.find(x => x.id === S.prog.id); h += nx ? progCard(nx) : `<h3 class="sec">En cours</h3><div class="card"><div class="row"><div class="em" style="font-size:28px">${p.ic}</div><div style="flex:1"><b>${esc(p.nom)}</b><div class="mu small">Terminé 🏆 Refais le test pour mesurer tes progrès.</div></div></div><button class="btn dan w" style="margin-top:12px" onclick="S.prog=null;save();render()">Fermer ce programme</button></div>`; }
  h += duoCard() + progPaused();
  const pr = S.profile.pratique || [];
  h += '<!--§sports-->' + `<h3 class="sec">Préparation pour tes sports <span class="mu tiny">(${catCount().sp} au choix)</span> <a onclick="sportsPicker()">${pr.length ? 'Modifier' : '+ Ajouter'}</a></h3>`;
  h += pr.length ? pr.map(k => `<button class="li" onclick="openSpec('${k}')"><span class="em" style="font-size:24px">${SPEC[k].ic}</span><span class="t"><b>Préparation ${esc(SPEC[k].nom)}</b><small>Niveau ${LV[specLevel(k)]} · ${esc(SPEC[k].qual)}</small></span>${ic('right')}</button>`).join('')
    : `<div class="card"><div class="row"><div class="em" style="font-size:26px">🏅</div><div style="flex:1"><b>Tu pratiques un sport ?</b><div class="mu small">Football, tennis, escalade, ski, tir… Reçois une préparation physique et des exercices de prévention spécifiques.</div></div></div><button class="btn w" style="margin-top:10px" onclick="sportsPicker()">Choisir mes sports</button></div>`;
  h += '<!--§rec-->'; { const IR = injRecs().slice(0, 2), R3 = IR.map(x => x.p).concat(rec.filter(p => !IR.some(x => x.p.id === p.id))).slice(0, S.easy ? 3 : 6); // v20.1 : rééducation d’abord si blessure
    if (R3.length) h += `<h3 class="sec">Recommandés pour toi</h3>${R3.map((p, i) => IR[i] ? `<button class="li" style="border-color:rgba(56,189,248,.55)" onclick="openProg('${p.id}')"><span class="em" style="font-size:24px">${p.ic}</span><span class="t"><b>⭐ ${esc(p.nom)}</b><small>🩹 ${esc(IR[i].why)}</small></span>${ic('right')}</button>` : progRow(p, true)).join('')}`; }
  h += '<!--§tous-->' + `<h3 class="sec">Tous les programmes</h3><div class="chips" style="margin-bottom:10px">${[['tous', 'Tous'], ['pdc', '🏠 Sans matériel'], ['kb', '🛎️ Kettlebell'], ...Object.entries(OBJ)].map(([k, v]) => `<button class="chip ${progF === k ? 'on' : ''}" onclick="progF='${k}';render()">${v}</button>`).join('')}</div>`;
  h += `<button class="li" style="border-color:rgba(56,189,248,.45)" onclick="rehSheet()"><span class="em" style="font-size:26px">🩹</span><span class="t"><b>Rééducation : se reconstruire</b><small>${catCount().reh} programmes : ligament croisé, genou, cheville, Achille, épaule, dos, césarienne, coude, fractures</small></span>${ic('right')}</button>`;
  h += PROGRAMS.filter(p => !p.reh && !p.coach).filter(p => (progF === 'tous' && !p.spec) || (progF === 'pdc' && p.mat === 'aucun' && !p.bar && !p.spec && !p.gen && (p.seances || p.weeks.flat()).some(x => x.items)) || (progF === 'kb' && p.mat === 'kb') || p.obj === progF).map(p => progRow(p)).join('');
  return h;
}
function progRow(p, star) { const no = careOn() && progHealthWhy(p); return `<button class="li" onclick="openProg('${p.id}')"><span class="em" style="font-size:24px">${p.ic}</span><span class="t"><b>${star ? '⭐ ' : ''}${esc(p.nom)}${no ? ' ⚠️' : ''}</b><small>${no ? 'Déconseillé pour l’instant · ' : ''}${NIV[p.niv]} · ${p.sem} sem. · ${p.freq}×/sem · ${OBJ[p.obj]}</small></span>${ic('right')}</button>`; }
// v20.0 : dans la fiche d’un programme, un exercice impossible avec ton matériel affiche son alternative sans matériel
function progItemName(it) { const m = mvById(it.mv); if (!m || matOk(m)) return mvName(it); const a = typeof matSwap === 'function' ? matSwap(it.mv) : null; if (a && a !== it.mv) return `${mvById(a).n} (au lieu de ${m.n})`; return `${m.n} (matériel optionnel : ${m.mat.toLowerCase()})`; }
// v26.0 : programmes proposés à la place d’un programme déconseillé (marche, vélo), et ce que devient la course si on le suit quand même
const progSes = p => JSON.stringify(p.seances && p.seances.length ? p.seances : (p.weeks || []).flat());
function progSubs(p) {
  const ok = q => q && q.id !== p.id && !progHealthWhy(q), run = /"sport":"(course|hiit)"/.test(progSes(p));
  return [...new Set((run && impactWhy() ? ['remise', 'veloP'] : []).map(id => PROGRAMS.find(q => q.id === id)).concat(recommend()))].filter(ok).slice(0, 2);
}
const progRuns = p => /"sport":"course"/.test(progSes(p)) && !!runBlock();
const progAltTxt = p => { const L = progSubs(p).map(q => `« ${q.nom} »`).join(' ou '); return (L ? L + '.' : 'marche, vélo ou natation, sans choc.') + (progRuns(p) ? ' Si tu continues, chaque séance de course passe en vélo, même durée, tant que ta zone est à ménager.' : ''); };
function progNoHtml(p) {
  const w = progHealthWhy(p); if (!w) return '';
  return `<div class="tip prog-no" style="border-color:rgba(244,63,94,.55)">🛡️ <b>Déconseillé pour toi en ce moment</b> : ${esc(w)}.${progRuns(p) ? '<br>Si tu le suis quand même, chaque séance de course passe en vélo, même durée.' : ''}</div><div class="mu small" style="margin:8px 2px 0">À la place</div>${progSubs(p).map(q => progRow(q)).join('')}`;
}
function openProg(id) {
  const p = PROGRAMS.find(x => x.id === id); if (!p) return toast('Programme introuvable');
  const S0 = (p.weeks ? p.weeks[0] : p.seances).map(s => { const q = JSON.parse(JSON.stringify(s)); if (p.reh) { H_SKIP = true; try { return personalize(q); } finally { H_SKIP = false; } } return guardSession(p.coach ? q : personalize(q)); });
  sheet(`<div style="font-size:40px">${p.ic}</div><h2 class="fav-h">${esc(p.nom)}${favBtn('prog', p.id)}</h2><div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0"><span class="pill">${NIV[p.niv]}</span><span class="pill">${p.sem} semaines</span><span class="pill">${p.freq} séances / sem.</span><span class="pill">${{ aucun: 'Sans matériel', salle: 'Salle', piscine: 'Piscine', velo: 'Vélo', kb: 'Kettlebell', barre: 'Barre de traction' }[p.bar ? 'barre' : p.mat] || 'Matériel'}</span></div>
    ${progNoHtml(p)}
    <p>${esc(p.desc)}</p><div class="tip">📈 Progression : ${esc(p.prog)}</div>${typeof planCfgHtml === 'function' ? planCfgHtml(p) : ''}
    ${S.tests.length ? '<p class="mu small" style="margin-top:10px">✅ Séries, durées et allures adaptées à ton test.</p>' : ''}
    <h3 class="sec">${p.weeks ? 'Semaine 1' : 'Les séances'}</h3>${S0.map(s => `<div class="kpi" style="margin-top:8px"><div class="row" style="justify-content:space-between;gap:8px"><b>${SPORTS[s.sport].ic} ${esc(s.nom)}</b>${s.items && s.items.length ? `<span class="pill" style="white-space:nowrap">${durLab(s, { src: { type: 'prog' } })}</span>` : ''}</div><div class="mu small" style="margin-top:4px">${s.items ? s.items.map(it => `${esc(progItemName(it))} ${esc(itPlan(it))}`).join(' · ') : s.blocks.map(b => `<b>${esc(b.t)}</b> : ${esc(b.d)}`).join('<br>')}</div>${!p.reh && soinTxt(s) ? `<div class="mu tiny" style="color:#38bdf8;margin-top:4px">${esc(soinTxt(s))}</div>` : ''}</div>`).join('')}
    ${p.reh ? rehProgHtml(p) + `<button class="btn pri w" style="margin-top:14px" onclick="rehStart('${p.id}')" data-reh-go disabled aria-disabled="true" title="Coche d’abord l’accord médical">🩹 Commencer la rééducation</button>` : `<button class="btn ${progHealthWhy(p) ? '' : 'pri '}w" style="margin-top:14px" onclick="progFollow('${p.id}')">${S.prog && S.prog.id === p.id ? 'Recommencer ce programme' : progHealthWhy(p) ? 'Suivre malgré l’alerte…' : 'Suivre ce programme'}</button>`}`);
}
async function progFollow(id) {
  const p = PROGRAMS.find(x => x.id === id), why = p && !p.reh ? progHealthWhy(p) : ''; if (!p || (why && !(await careAsk(p.nom, why, 'Choisir autre chose', progAltTxt(p))))) return;
  progGo(p.id, { id: p.id }, { set: () => { S.profile.jours = Math.max(S.profile.jours, p.freq); }, after: () => { go('home'); toast('Programme lancé : bonne séance ! 💪'); } });
}
// ---- sports pratiqués : choix groupé par catégorie
function sportChips(sel, id) {
  return Object.entries(SPCAT).map(([c, lab]) => `<div class="mu tiny" style="margin:12px 0 6px;font-weight:800;letter-spacing:.04em">${lab}</div><div class="chips" style="flex-wrap:wrap" id="${id}_${c}">${Object.entries(SPEC).filter(([, s]) => s.cat === c).map(([k, s]) => `<button class="chip ${sel.includes(k) ? 'on' : ''}" data-sp="${k}" onclick="this.classList.toggle('on')">${s.ic} ${s.nom}</button>`).join('')}</div>`).join('');
}
function sportsPicker() {
  const pr = S.profile.pratique || [];
  sheet(`<h2>Mes sports pratiqués</h2><p class="mu small">${catCount().sp} sports au choix, en club ou en loisir. Pour chaque sport : une préparation physique en 3 niveaux, ajustée à ton test, les risques de blessure et des exercices de prévention.</p>
    ${sportChips(pr, 'spP')}
    <button class="btn pri w" style="margin-top:16px" onclick="S.profile.pratique=pickedSports('spP');save();closeSheet();render()">Enregistrer</button>`);
}
function specSession(k, i, L) {
  const s = SPEC[k].seances[i], adj = [];
  const items = s.slots.map(sl => { const l = qLvl(sl.q, L); const it = JSON.parse(JSON.stringify(sl.v[l - 1])); if (l !== L) { it.adj = l > L ? 'up' : 'down'; adj.push({ q: sl.q, l, mv: it.mv }); } return it; });
  const wq = weakKey(k);
  if (wq) { const it = JSON.parse(JSON.stringify(QFIX[wq].v[Math.min(L, 2) - 1])); if (!items.some(x => x.mv === it.mv)) { it.fix = wq; items.push(it); } }
  return { nom: `${s.nom} · ${LV[L]}`, sport: s.sport, items, lvl: L, adj, fix: wq };
}
function specSeances(k) { const L = specLevel(k); return tendonSpec(SPEC[k].seances.map((_, i) => specSession(k, i, L)), k, L); }
function setSpecLvl(k, l) { S.specLvl = S.specLvl || {}; if (l === recLevel()) delete S.specLvl[k]; else S.specLvl[k] = l; save(); haptic(8); openSpec(k, true); }
// v26.0 : une préparation déconseillée se confirme comme un programme
async function specFollow(k) {
  const id = 'sp_' + k, p = PROGRAMS.find(x => x.id === id), why = specRisk(k) || (p && progHealthWhy(p)) || '';
  if (why && !(await careAsk('Préparation ' + SPEC[k].nom, why, 'Choisir autre chose', (p ? progAltTxt(p) : 'marche, vélo ou natation.') + ' Dans cette préparation, les sauts et les exercices à risque sont remplacés.'))) return;
  progGo(id, { id }, { after: () => { go('home'); toast(`Préparation ${SPEC[k].nom} lancée 💪`); } });
}
function openSpec(k, re) {
  const s = SPEC[k], L = specLevel(k), rec = recLevel(), t = S.tests.at(-1), wq = weakKey(k);
  const S0 = specSeances(k).map(x => guardSession(personalize(x)));
  READY = S0.map(x => ({ s: x }));
  const sc = q => t && (t.scores || {})[q] != null ? ` (${(t.scores || {})[q]}/5)` : '';
  let h = `<div class="row" style="gap:12px"><div style="font-size:40px">${s.ic}</div><div style="flex:1"><h2 style="margin:0">Préparation ${esc(s.nom)}</h2><div class="mu small">${esc(SPCAT[s.cat])}</div></div></div>
    ${specRisk(k) ? `<div style="margin-top:12px">${careTip(`Ce sport sollicite ta zone. Sauts, course et exercices à risque sont remplacés dans les séances ci-dessous ; la pratique elle-même (entraînements, ${evW(k)[1]}) est déconseillée pour l’instant.`, carePlanBtn())}</div>` : ''}
    <button class="btn w" style="margin-top:12px" onclick="closeSheet();S.__se=null;S.season=S.season||{sport:'${k}',phase:'saison',wd:[],dates:[]};seasonSheet()">📅 Mes ${evW(k)[1]} et ma saison${typeof seasonOn === 'function' && seasonOn() ? ' ✓' : ''}</button>
    <label class="f" style="margin-top:14px">Niveau de la préparation</label>
    <div class="seg lv3">${[1, 2, 3].map(l => `<button class="${L === l ? 'on' : ''}" onclick="setSpecLvl('${k}',${l})">${LV[l]}${l === rec && t ? '<i>conseillé</i>' : ''}</button>`).join('')}</div>
    <div class="tip" style="margin-top:10px">${t ? `🧪 D’après ton test (${esc(lvTxt(t))}), le niveau conseillé est <b>${LV[rec]}</b>. Chaque exercice est ensuite ajusté selon la qualité qu’il travaille : ${s.key.map(q => esc(QUAL[q]) + sc(q)).join(', ')}.` : '🧪 Fais le test de capacités pour obtenir un niveau conseillé et des exercices ajustés à tes points forts et faibles. <a onclick="closeSheet();startTest()" style="color:var(--acT2);font-weight:700">Faire le test</a>'}</div>
    ${wq ? `<div class="tip" style="margin-top:8px;border-color:rgba(245,158,11,.4);background:rgba(245,158,11,.08);color:#fde68a">🎯 Point faible détecté : <b>${esc(QUAL[wq])}</b>${sc(wq)}. Un exercice ciblé est ajouté à chaque séance.</div>` : ''}
    <div class="grid2" style="margin-top:12px"><div class="kpi"><div class="l">Qualités clés</div><div class="small" style="margin-top:4px">${esc(s.qual)}</div></div>
    <div class="kpi" style="border-color:rgba(244,63,94,.35)"><div class="l" style="color:#fda4af">Zones à protéger</div><div class="small" style="margin-top:4px">${esc(s.risques)}</div></div></div>
    <h3 class="sec">Séances · ${LV[L]}</h3>${S0.map((x, i) => `<div class="kpi" style="margin-top:8px"><div class="row" style="justify-content:space-between"><b>${SPORTS[x.sport].ic} ${esc(x.nom)}</b><span class="row" style="gap:6px"><button class="btn sm" onclick="shareSession(READY[${i}].s)" aria-label="Partager">🔗</button><button class="btn sm pri" aria-label="Démarrer ${esc(x.nom)}" onclick="closeSheet();startReady(${i})">${ic('play')}</button></span></div>
      <div class="spl">${x.items.map(it => `<div class="spi" onclick="openMv('${it.mv}',1)">${mvImg(it.mv, 'thumb')}<span><b>${esc(mvName(it))}</b><small>${typeof it.sets === 'number' ? it.sets + ' × ' + (it.sec ? secTxt(it.sec) : it.reps) + (repHint(it.mv) ? ' ' + repHint(it.mv) : '') : ''}${it.rest ? ' · repos ' + it.rest + ' s' : ''}</small></span>${it.fix ? '<em class="b fix">point faible</em>' : it.adj === 'up' ? '<em class="b up">▲ plus dur</em>' : it.adj === 'down' ? '<em class="b down">▼ plus facile</em>' : ''}</div>`).join('')}</div></div>`).join('')}
    ${S.prog && S.prog.id === 'sp_' + k ? `<div class="tip" style="margin-top:14px">✅ Préparation suivie : ${S.prog.done.length} séance(s) faite(s). Le niveau choisi s’applique aux prochaines séances.</div>` : `<button class="btn pri w" style="margin-top:14px" onclick="specFollow('${k}')">Suivre la préparation (6 semaines, 2×/sem.)</button>`}
    <h3 class="sec">Conseils</h3><ul class="small" style="padding-left:18px;line-height:1.5">${s.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    ${s.src && s.src.length ? `<p class="mu tiny" style="margin-top:12px">Sources : ${s.src.map(([a, u]) => `<a href="${u}" target="_blank" rel="noopener" style="color:var(--acT2)">${esc(a)}</a>`).join(' · ')}</p>` : ''}
    <p class="mu tiny">En cas de douleur ou de blessure, demande l’avis d’un kiné ou d’un médecin. Les exercices avancés (pont de lutte, équilibre sur les mains…) se pratiquent idéalement avec un encadrement.</p>`;
  const sh = re && $('#sheetBg .sheet'); if (sh) { const st = sh.scrollTop; sh.innerHTML = '<div class="grab"></div>' + h; sh.scrollTop = st; } else sheet(h);
}
// adapte une séance aux résultats du test (répétitions, durées, allures)
function personalize(s) {
  const t = S.tests.at(-1); if (!t) return healthFilter(filterPain(applyPhase(objAdjust(s)))); const R = t.res;
  if (s.items) s.items.forEach(it => {
    if (it.mv === 'pompe' && R.pompes) it.reps = clamp(Math.round(R.pompes * .6), 3, 40);
    if (it.mv === 'tractions' && R.tractions != null) it.reps = R.tractions >= 2 ? clamp(Math.round(R.tractions * .6), 1, 15) : 3;
    if (it.mv === 'gainage' && R.gainage && it.sec) it.sec = clamp(Math.round(R.gainage * .5 / 5) * 5, 15, 120);
    if (it.mv === 'gainlat' && R.gainage && it.sec) it.sec = clamp(Math.round(R.gainage * .35 / 5) * 5, 15, 60);
    if (it.mv === 'goblet' && R.squats && !S.profile.mat.some(m => m === 'halteres' || m === 'salle')) it.reps = clamp(Math.round(R.squats * .4), 8, 30);
  });
  const vma = t.info && t.info.vma;
  if (s.blocks && vma && s.sport === 'course') s.blocks = s.blocks.map(b => ({ ...b, d: b.d + (/endurance|footing|course lente|continue/i.test(b.d) ? ` (≈ ${pace(60 / (vma * .7))}/km)` : /VMA|30\/30/i.test(b.d) ? ` (≈ ${pace(60 / vma)}/km)` : /seuil|allure 10 km/i.test(b.d) ? ` (≈ ${pace(60 / (vma * .87))}/km)` : '') }));
  return healthFilter(filterPain(applyPhase(objAdjust(s))));
}
