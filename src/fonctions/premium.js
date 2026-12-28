// ===================== v18.4 : fonctions premium (offertes pendant la bêta) =====================
// 1. programme qui se réécrit chaque semaine · 2. projections et stagnations · 3. objectifs datés et concours
// 4. saison sportive (matchs) · 5. retour de blessure par étapes (contrôle de passage + rapport PDF)
// Tout est calculé sur le téléphone.
// v20.1 : interrupteur unique de l’ouverture des paiements. À passer à true SEULEMENT quand Nat a validé statut, conditions de vente,
// remboursement et support : un test unitaire bloque la mise en ligne si un texte dit encore « non professionnel » ou « offert (bêta) ».
const PAY_OPEN = false;
const PREM_TAG = PAY_OPEN ? `<span class="prem" role="button" tabindex="0" onclick="event.stopPropagation();premOffer()" title="Voir l’offre Premium">⭐ Premium</span>` : ''; // discret pendant la bêta : aucune étiquette, tout est ouvert
function premOffer() {
  sheet(`<h2>⭐ Premium</h2><div class="card" style="border-color:rgba(245,196,81,.55);line-height:1.6"><b style="font-size:17px">Gratuit pendant la bêta, aucun paiement demandé</b>
    <p class="small" style="margin:8px 0 0">Toutes les fonctions sont ouvertes à tout le monde, sans compte.</p>
    <p class="small" style="margin:8px 0 0">🛡️ La sécurité restera toujours gratuite : douleurs, blessures, alertes, orientation vers un médecin ou un kiné, rééducation, export et suppression de tes données.</p></div>
    <button class="btn w" style="margin-top:12px" onclick="closeSheet()">Fermer</button>`);
}
const ymdAdd = (d, n) => ymd(new Date(Date.parse(d + 'T12:00:00') + n * 864e5));

// ---------- 1. PROGRAMME QUI SE RÉÉCRIT CHAQUE SEMAINE ----------
// bilan de la semaine de programme écoulée → réglage de la suivante : allégée, normale, + volume, ou reprise
function weekReview(P) {
  P = P || (typeof progPlan === 'function' ? progPlan() : null); if (!P) return null;
  const A = S.prog.adj; if (A && A.wk === P.wk) return A;
  if (P.wk === 0 && !S.sessions.some(s => s.prog === P.p.id)) return null;
  // séances du programme des 7 derniers jours (ou de la semaine de programme précédente)
  const prevKeys = P.all.filter(s => s.wk === P.wk - 1).map(s => s.key), L = S.sessions.filter(s => s.prog === P.p.id && daysSince(s.date) <= 9);
  if (!L.length && P.wk === 0) return null;
  const sets = L.flatMap(s => (s.items || []).flatMap(it => (it.sets || []).filter(z => z.w !== 'E').map(z => ({ z, t: +it.target || 0 }))));
  const fail = sets.length ? sets.filter(({ z, t }) => !z.done || (t && +z.reps && +z.reps < t - 1)).length / sets.length : 0;
  const rp = L.map(s => +s.rpe).filter(Boolean), rpe = rp.length ? rp.reduce((a, b) => a + b, 0) / rp.length : null;
  const R = Object.entries(S.ready || {}).filter(([d]) => daysSince(d) <= 7).map(([, r]) => READY_Q.reduce((a, [k]) => a + (r[k] || 3), 0) / READY_Q.length), rd = R.length ? R.reduce((a, b) => a + b, 0) / R.length : null;
  const hot = typeof jbOn === 'function' && jbOn() ? JB_Z.map(z => jbState(z)).filter(x => ['presque', 'depasse', 'douleur'].includes(x.k)) : [];
  const want = Math.min(prevKeys.length || P.perWk, careSlow() ? P.rate : 7), doneN = Math.min(want, S.sessions.filter(s => s.prog === P.p.id && daysSince(s.date) <= 8).length), comp = doneN / want; // séances vraiment faites (les séances « sautées » ne comptent pas)
  const lastDel = (S.prog.adjLog || []).filter(x => x.mode === 'allege').at(-1), wSince = lastDel ? P.wk - lastDel.wk : P.wk;
  const why = []; let mode = 'normal';
  if (rpe != null && rpe >= 8.7) why.push(`effort ressenti moyen ${fr(rpe, 1)}/10`);
  if (fail >= .25) why.push(`${Math.round(fail * 100)} % de séries ratées ou incomplètes`);
  if (hot.length >= 2) why.push(`${hot.length} articulations presque au budget`);
  if (rd != null && rd < 2.6) why.push('forme du jour basse toute la semaine');
  if (why.length >= 1 && (why.length >= 2 || fail >= .35 || (rpe || 0) >= 9.3)) mode = 'allege';
  else if (wSince >= 5 && (rpe || 0) >= 8) { mode = 'allege'; why.push(`${wSince} semaines sans semaine allégée`); }
  else if (P.wk > 0 && comp < .5) { mode = 'reprise'; why.push(`${doneN} séance${doneN > 1 ? 's' : ''} sur ${want} la semaine dernière`); }
  else if (!P.p.reh && comp >= 1 && fail < .08 && rpe != null && rpe <= 7.2 && !hot.length) { mode = 'pousse'; why.push(`tout réussi, effort ${fr(rpe, 1)}/10`); }
  else why.push(P.wk ? `${doneN}/${want} séances, rien d’inquiétant` : 'début du programme');
  const adj = { wk: P.wk, mode, why, d: today() };
  S.prog.adj = adj; S.prog.adjLog = (S.prog.adjLog || []).concat({ wk: P.wk, mode, d: today() }).slice(-30); save();
  return adj;
}
const WR_TXT = { allege: ['🔻', 'Semaine allégée', 'Une série de moins par exercice et −10 % de charge : la fatigue s’efface, la force remonte.'], normal: ['✅', 'Semaine normale', 'On continue la progression prévue.'],
  pousse: ['📈', 'Semaine renforcée', 'Une série de plus sur les 2 premiers exercices : tu encaisses bien, on monte le volume.'], reprise: ['🔁', 'Semaine de reprise', 'Charges −5 % pour reprendre le rythme sans te blesser. Les séances manquées ne sont pas à rattraper.'] };
// appliqué au lancement d'une séance du programme (après les charges proposées)
function applyWeekAdj(items) {
  if (S.prog && S.prog.wkStd) return; // v21.5 : semaine standard choisie → rien n’est réécrit
  const A = S.prog && S.prog.adj, P = A && typeof progPlan === 'function' ? progPlan() : null; if (!A || !P || A.wk !== P.wk || A.mode === 'normal') return;
  const work = (items || []).filter(it => it.sets && it.sets.length && !(typeof isWarm === 'function' && isWarm(it)));
  work.forEach((it, i) => {
    const W = it.sets.filter(z => z.w !== 'E');
    if (A.mode === 'allege') { W.forEach(z => { if (+z.kg) z.kg = roundStep(it.mv, +z.kg * .9); }); if (W.length > 2) it.sets.splice(it.sets.lastIndexOf(W.at(-1)), 1); }
    if (A.mode === 'reprise') W.forEach(z => { if (+z.kg) z.kg = roundStep(it.mv, +z.kg * .95); });
    if (A.mode === 'pousse' && i < 2 && W.length) it.sets.push({ ...W.at(-1), done: false });
    it.sug = { ...(it.sug || {}), why: `${WR_TXT[A.mode][0]} ${WR_TXT[A.mode][1]} : ${A.why.join(', ')}` };
  });
}
// en retard de plus d'une semaine sur le calendrier : proposer de passer à la semaine en cours plutôt que de tout rattraper
function progBehind(P) { if (!P || !S.prog.start || P.p.reh || duoOn() || careSlow()) return 0; /* rééducation : on ne saute jamais de semaine ; v26.0 : les jours de reprise ou de douleur ne sont pas du retard */ const exp = Math.floor((daysSince(S.prog.start) - careDaysSince(S.prog.start)) / 7); return Math.max(0, Math.min(exp, P.nWk - 1) - P.wk); }
async function progSkipTo() {
  const P = progPlan(); if (!P) return; const tgt = Math.min(P.nWk - 1, P.wk + progBehind(P)), skip = P.all.filter(s => s.wk < tgt && !S.prog.done.includes(s.key));
  if (!(await ask(`Passer directement à la semaine ${tgt + 1} ?\n\n${skip.length} séance${skip.length > 1 ? 's' : ''} non faite${skip.length > 1 ? 's' : ''} seront marquées « sautées » (pas de rattrapage).`, { ok: 'Passer' }))) return;
  S.prog.done.push(...skip.map(s => s.key)); S.prog.skip = (S.prog.skip || []).concat(skip.map(s => s.key)); S.prog.adj = null; save(); render(); toast('⏭️ Programme recalé sur la semaine en cours');
}
function weekAdjBehind(b) { return `<div class="pp-next" style="margin-top:8px"><div class="small">⏳ <b>${b} semaine${b > 1 ? 's' : ''} de retard</b> sur le calendrier</div><div class="mu tiny" style="margin-top:3px">Tu peux continuer dans l’ordre, ou passer à la semaine en cours sans rattraper.</div><button class="btn sm" style="margin-top:6px" onclick="progSkipTo()">Passer à la semaine en cours</button></div>`; }
// v21.5 : au choix, réécriture automatique (premium) ou semaine standard (le programme tel qu’écrit)
function wkModeSet(std) { S.prog.wkStd = std ? 1 : 0; save(); render(); toast(std ? '📋 Semaines standard : le programme tel qu’il est écrit' : '⭐ Réécriture automatique activée'); }
function wkModeHtml() { if (S.prog.id === CPID) return ''; const std = !!S.prog.wkStd; return `<div class="seg" role="group" aria-label="Mode des semaines" style="margin-top:8px"><button class="${std ? '' : 'on'}" aria-pressed="${!std}" onclick="wkModeSet(0)">⭐ Réécriture auto</button><button class="${std ? 'on' : ''}" aria-pressed="${std}" onclick="wkModeSet(1)">📋 Semaine standard</button></div><div class="mu tiny" style="margin:4px 2px 0">${std ? 'Les séances restent celles du programme, sans ajustement.' : 'Automatique, rien à cocher : chaque semaine s’ajuste à tes séances de la semaine d’avant (séries ratées, effort, forme).'}</div>`; }
function weekAdjHtml(P) {
  if (S.prog && S.prog.wkStd) { const b0 = progBehind(P); return wkModeHtml() + (b0 ? weekAdjBehind(b0) : ''); }
  const A = weekReview(P), b = progBehind(P);
  const T = A && A.mode !== 'normal' ? WR_TXT[A.mode] : null;
  return wkModeHtml() + `${T ? `<div class="pp-next" style="margin-top:8px;background:rgba(245,196,81,.07);border-color:rgba(245,196,81,.3)"><div class="small">${T[0]} <b>Semaine ${P.wk + 1} réécrite : ${T[1].toLowerCase()}</b> ${PREM_TAG}</div><div class="mu tiny" style="margin-top:3px">Pourquoi : ${esc(A.why.join(', '))}. ${T[2]}</div>${A.mode !== 'normal' ? `<a class="tiny" onclick="S.prog.adj={...S.prog.adj,mode:'normal',why:['remis à normal par toi']};save();render()">Garder la semaine prévue</a>` : ''}</div>` : ''}
    ${b ? weekAdjBehind(b) : ''}`;
}

// ---------- 2. PROJECTIONS ET STAGNATIONS ----------
// meilleure force estimée (1RM) par séance, sur 12 semaines, puis tendance linéaire
function projOf(mv) {
  const slow = mvSlow(mv), pts = []; S.sessions.filter(s => daysSince(s.date) <= 84).forEach(s => (s.items || []).forEach(it => { if (it.mv !== mv) return; const v = Math.max(0, ...tpKeep(it, slow).filter(z => z.done && z.w !== 'E' && +z.kg && +z.reps).map(z => e1rm(+z.kg, +z.reps))); if (v) pts.push([-daysSince(s.date), v]); }));
  if (pts.length < 4 || pts.at(-1)[0] - pts[0][0] < 14) return null; pts.sort((a, b) => a[0] - b[0]);
  const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n, sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0), slope = sxx ? pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / sxx : 0;
  const lx = pts.at(-1)[0], now = my + slope * (lx - mx), tdy = my - slope * mx, best = Math.max(...pts.map(p => p[1])), G0 = kgGoal(mv), G = G0 && { kg: +G0.target, date: G0.date }, goal = G && G.kg > Math.max(best, tdy) ? +G.kg : Math.ceil((Math.max(best, tdy) + .5) / 5) * 5, wk = slope * 7;
  const days = slope > .01 ? Math.max(1, Math.ceil((goal - tdy) / slope)) : null, st = typeof stagnation === 'function' ? stagnation(mv) : null;
  return { mv, n, best: Math.round(best * 10) / 10, now: Math.round(now * 10) / 10, wk: Math.round(wk * 10) / 10, goal, gDate: G && G.date, days: days != null && days >= 0 && days < 730 ? days : null, up: typeof stuckOf === 'function' && !!stuckOf(mv), stuck: !!st || (wk <= .1 && !(typeof stuckOf === 'function' && stuckOf(mv))), pts };
}
function projList() { const seen = new Set(), L = []; S.sessions.filter(s => daysSince(s.date) <= 84).forEach(s => (s.items || []).forEach(it => { if (seen.has(it.mv)) return; seen.add(it.mv); const p = projOf(it.mv); if (p) L.push(p); })); return L.sort((a, b) => b.n - a.n).slice(0, 6); }
function projLine(p) {
  const nm = esc(mvName({ mv: p.mv })), when = p.days != null ? fmtDate(ymdAdd(today(), p.days), { day: 'numeric', month: 'long' }) : null, late = p.gDate && when && ymdAdd(today(), p.days) > p.gDate;
  return `<div class="row" style="margin:8px 0;gap:8px;cursor:pointer" onclick="${p.stuck ? `stagnationSheet('${p.mv}')` : `projGoal('${p.mv}')`}"><div style="flex:1;min-width:0"><b class="small">${nm}</b><div class="mu tiny">${p.stuck ? `📉 bloqué · 1RM estimé ${fr(p.best, 1)} kg · touche pour 3 solutions` : p.up && p.wk <= .1 ? `🚀 tout réussi à la même charge : augmente-la, la projection suivra` : `${p.wk > 0 ? '+' : ''}${fr(p.wk, 1)} kg/sem · ${p.goal} kg ${when ? `vers le ${when}` : ''}${late ? ' ⚠️ après ta date' : p.gDate ? ' ✓ dans les temps' : ''}`}</div></div><b class="small hc" style="--hc:${p.stuck ? '#f59e0b' : '#22c55e'}">${p.stuck ? '⏳' : '↗'}</b></div>`;
}
function projCard(mini) {
  const L = projList(); if (!L.length) return mini ? '<div class="mu small" style="padding:16px 4px;text-align:center">Il faut 4 séances sur 2 semaines avec charge pour un exercice : tes projections apparaîtront ici 📈</div>' : '';
  const h = L.map(projLine).join('') + '<div class="mu tiny" style="margin-top:4px">Projection selon ta tendance des 12 dernières semaines (1RM estimé). Touche un exercice pour fixer un objectif.</div>';
  return mini ? h : `<h3 class="sec">📈 Projections ${PREM_TAG}</h3><div class="card">${h}</div>`;
}
// objectif de charge : on réutilise « Mes objectifs » (S.objectifs) pour ne pas avoir deux systèmes
const kgGoal = mv => (S.objectifs || []).filter(g => g.mv === mv && g.kind === 'kg').at(-1);
function projGoal(mv) {
  const g = kgGoal(mv); if (g) return goalOpen(g.id); goalNew();
  setTimeout(() => { const p = projOf(mv); if ($('#gM')) { $('#gM').value = mv; $('#gK').value = 'kg'; if (p) $('#gT').value = p.goal; } }, 30);
}
// solutions en un clic pour un exercice bloqué
function stagFix(mv, k) {
  if (k === 'reps') { const last = S.sessions.slice().reverse().flatMap(s => s.items || []).find(it => it.mv === mv), r = last ? Math.max(...(last.sets || []).map(z => +z.reps || 0)) : 8; S.repShift = S.repShift || {}; S.repShift[mv] = { r: r >= 8 ? 5 : 10, until: ymdAdd(today(), 21) }; save(); closeSheet(); toast(`🔄 ${r >= 8 ? 'Séries de 5 plus lourdes' : 'Séries de 10 plus légères'} pendant 3 semaines sur cet exercice`, 4000); }
  if (k === 'alt') { const A = altsFor(mv, 1)[0]; if (!A) return toast('Pas de variante avec ton matériel'); if (S.prog) { const m = S.swaps = S.swaps || {}; (m[S.prog.id] = m[S.prog.id] || {})[mv] = A.id; } S.altUntil = S.altUntil || {}; S.altUntil[mv] = { id: A.id, until: ymdAdd(today(), 28) }; save(); closeSheet(); toast(`⇄ ${A.n} remplace cet exercice pendant 4 semaines${S.prog ? ' dans ton programme' : ''}`, 4000); }
}
// changement de répétitions demandé : appliqué aux séances lancées
function applyRepShift(items) {
  const R = S.repShift || {}; (items || []).forEach(it => { const x = R[it.mv]; if (!x || x.until < today() || it.co) return; const e = planSlow(it) ? bestE1m(it) || estE1(it.mv).e1 : estE1(it.mv).e1;
    it.target = x.r; it.sets.filter(z => z.w !== 'E').forEach(z => { z.reps = x.r; if (e) z.kg = kgFor(it.mv, e, x.r, 2); }); it.sug = { ...(it.sug || {}), why: `🔄 Nouveau stimulus : séries de ${x.r} jusqu’au ${fmtDate(x.until, { day: 'numeric', month: 'short' })}` }; });
  // fin de la variante temporaire : on remet l'exercice d'origine dans le programme
  Object.entries(S.altUntil || {}).forEach(([mv, x]) => { if (x.until < today()) { if (S.prog && S.swaps && S.swaps[S.prog.id] && S.swaps[S.prog.id][mv] === x.id) delete S.swaps[S.prog.id][mv]; delete S.altUntil[mv]; } });
}

// ---------- 3. OBJECTIFS DATÉS ET CONCOURS ----------
// épreuves officielles (arrêtés) ; les barèmes changent selon le concours, l'âge et le sexe : la cible est saisie par toi
const CONC = {
  spp: { n: 'Sapeur-pompier professionnel (caporal)', ep: [['nat', '🏊', 'Natation 50 m nage libre', 's', 'low'], ['ppa', '🧗', 'Parcours professionnel adapté', 's', 'low'], ['luc', '🏃', 'Luc Léger (palier)', 'palier', 'high']] },
  gpx: { n: 'Gardien de la paix', ep: [['phm', '🧗', 'Parcours d’habileté motrice', 's', 'low'], ['luc', '🏃', 'Luc Léger (palier)', 'palier', 'high']] },
  perso: { n: 'Autre concours ou test physique', ep: [] }
};
const EP_FOCUS = { luc: 'fractionné court type navette (30 s / 30 s) et footing', nat: 'crawl technique et 4 × 50 m', ppa: 'circuits gainage, port de charge et agilité', phm: 'agilité, appuis et circuits chronométrés', pompes: 'pompes en séries fractionnées', tractions: 'tractions et tirage', gainage: 'gainage frontal et latéral', course: 'sorties longues et allure spécifique', force: 'séries lourdes sur l’exercice visé' };
function objForm(type) {
  const e = S.event || {}; type = type || e.type || 'compet';
  const T = [['compet', '🏆 Compétition'], ['concours', '🎖️ Concours'], ['course', '🏃 Course'], ['record', '🏋️ Record']];
  let extra = '';
  if (type === 'concours') { const c = e.conc || 'spp'; extra = `<label class="f">Concours</label><select class="in" id="evC" onchange="S.__evc=this.value;objForm('concours')">${Object.entries(CONC).map(([k, v]) => `<option value="${k}" ${(S.__evc || c) === k ? 'selected' : ''}>${v.n}</option>`).join('')}</select>
    ${(CONC[S.__evc || c] || CONC.spp).ep.map(([k, ic0, n, u]) => `<label class="f">${ic0} ${n} : cible (${u === 's' ? 'secondes' : u})<input class="in" inputmode="decimal" data-ep="${k}" value="${((e.ep || []).find(x => x.k === k) || {}).target || ''}" placeholder="selon le barème de ton concours"></label>`).join('')}
    <p class="mu tiny">Les barèmes dépendent du concours, de l’âge et du sexe : reporte la note visée depuis l’avis officiel de ta session.</p>`; }
  if (type === 'course') extra = `<label class="f">Distance (km)<input class="in" id="evKm" inputmode="decimal" value="${e.km || ''}" placeholder="10, 21,1, 42,2…"></label><label class="f">Temps visé (h:mm:ss)<input class="in" id="evT" value="${e.time || ''}" placeholder="0:50:00"></label>`;
  if (type === 'record') { const mvs = [...new Set(S.sessions.flatMap(s => (s.items || []).filter(it => (it.sets || []).some(z => +z.kg)).map(it => it.mv)))].slice(0, 30);
    extra = `<label class="f">Exercice</label><select class="in" id="evMv">${mvs.map(mv => `<option value="${mv}" ${e.mv === mv ? 'selected' : ''}>${esc(mvName({ mv }))}</option>`).join('') || '<option value="">Fais d’abord quelques séances avec charge</option>'}</select><label class="f">Charge visée (1RM, kg)<input class="in" id="evKg" inputmode="decimal" value="${e.kg || ''}"></label>`; }
  sheet(`<h2>🎯 Objectif daté ${PREM_TAG}</h2><p class="mu small">L’appli construit le plan à rebours jusqu’au jour J : phases, tests blancs, et l’écart qu’il reste.</p>
    <div class="chips" style="flex-wrap:wrap">${T.map(([k, l]) => `<button class="chip ${type === k ? 'on' : ''}" onclick="objForm('${k}')">${l}</button>`).join('')}</div>
    <label class="f">Nom<input class="in" id="evN" value="${esc(e.nom || '')}" placeholder="${{ compet: 'Tournoi de judo', concours: 'Concours SPP 2027', course: 'Semi-marathon de Lyon', record: '100 kg au squat' }[type]}"></label>
    <label class="f">Date<input class="in" type="date" id="evD" value="${e.date || ''}" min="${today()}"></label>${extra}
    <button class="btn pri w" style="margin-top:14px" onclick="objSave('${type}')">Enregistrer</button>
    ${S.event ? `<button class="btn ghost w" style="margin-top:8px" onclick="S.event=null;save();closeSheet();render()">Supprimer l’objectif</button>` : ''}`);
}
function objSave(type) {
  const d = $('#evD').value; if (!d) return toast('Choisis une date');
  const e = { nom: $('#evN').value.trim() || 'Mon objectif', date: d, type, tests: (S.event && S.event.type === type ? S.event.tests : null) || [], since: (S.event && S.event.since) || today() };
  if (type === 'concours') { const c = $('#evC').value; e.conc = c; e.ep = CONC[c].ep.map(([k, ic0, n, u, b]) => ({ k, ic: ic0, n, u, b, target: +String((document.querySelector(`[data-ep="${k}"]`) || {}).value || '').replace(',', '.') || null })); }
  if (type === 'course') { e.km = +String($('#evKm').value).replace(',', '.') || null; e.time = $('#evT').value.trim(); }
  if (type === 'record') { e.mv = $('#evMv').value; e.kg = +String($('#evKg').value).replace(',', '.') || null; if (e.mv && e.kg) { S.objectifs = (S.objectifs || []).filter(g => !(g.mv === e.mv && g.kind === 'kg')); S.objectifs.push({ id: uid(), mv: e.mv, kind: 'kg', target: e.kg, date: d, created: today() }); } }
  delete S.__evc; S.event = e; save(); closeSheet(); render(); toast('🎯 Objectif enregistré : plan à rebours prêt');
}
// tests blancs : toutes les 3 semaines en remontant depuis J-7
function objTests(e) { const L = []; for (let k = 7; k <= 84; k += 21) { const d = ymdAdd(e.date, -k); if (d >= (e.since || today()) || L.length < 1) L.push(d); } return L.sort(); }
const hms = t => { const p = String(t || '').split(':').map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : +t || 0; };
function objGap(e) {
  if (e.type === 'concours') return (e.ep || []).map(x => { const L = (e.tests || []).filter(t => t.r[x.k] != null), last = L.at(-1); const v = last ? last.r[x.k] : null, ok = v != null && x.target ? (x.b === 'low' ? v <= x.target : v >= x.target) : null;
    return { ...x, v, ok, prog: L.length > 1 ? L.at(-1).r[x.k] - L[0].r[x.k] : null }; });
  if (e.type === 'record' && e.mv) { const p = projOf(e.mv), now = p ? p.now : estE1(e.mv).e1; return [{ k: 'rec', ic: '🏋️', n: mvName({ mv: e.mv }), u: 'kg', b: 'high', target: e.kg, v: now ? Math.round(now * 10) / 10 : null, ok: now && e.kg ? now >= e.kg : null }]; }
  if (e.type === 'course' && e.km) { const L = S.sessions.filter(s => ['course'].includes(s.sport) && distKm(s) >= e.km * .45 && s.dur && daysSince(s.date) <= 60), b = L.map(s => (+s.dur * 60) * Math.pow(e.km / distKm(s), 1.06)).sort((a, b) => a - b)[0];
    return [{ k: 'crs', ic: '🏃', n: `${fr(e.km, 1)} km`, u: 'temps', b: 'low', target: hms(e.time) || null, v: b ? Math.round(b) : null, ok: b && hms(e.time) ? b <= hms(e.time) : null, est: true }]; }
  return [];
}
const fmtEp = (x, v) => v == null ? '—' : x.u === 's' ? fr(v, 1) + ' s' : x.u === 'temps' ? [Math.floor(v / 3600), String(Math.floor(v % 3600 / 60)).padStart(2, '0'), String(Math.round(v % 60)).padStart(2, '0')].join(':') : x.u === 'kg' ? fr(v, 1) + ' kg' : fr(v, 1) + (x.u === 'palier' ? '' : ' ' + x.u);
function objFocus(e, G) {
  const ph = phase(); const weak = G.filter(x => x.ok === false || x.v == null)[0];
  const f = weak ? EP_FOCUS[weak.k] || EP_FOCUS[e.type === 'course' ? 'course' : 'force'] : e.type === 'course' ? EP_FOCUS.course : EP_FOCUS.force;
  return ph && ph.k === 'affutage' ? 'Affûtage : volume réduit de 40 %, garde un peu d’intensité, dors beaucoup. Pas de nouveauté.' : ph && ph.k === 'recup' ? 'Récupération : marche, mobilité, rien d’intense.' : `Priorité de la semaine : ${weak ? `<b>${esc(weak.n)}</b> → ` : ''}${f}.`;
}
function objCard() {
  const e = S.event, ph = phase(); if (!e || !ph) return ''; if (!e.type || e.type === 'compet') return typeof eventCard === 'function' ? eventCard() : '';
  const G = objGap(e), TB = objTests(e), nextT = TB.find(d => d >= today() && !(e.tests || []).some(t => Math.abs(ppDays(t.date, d)) <= 10)), [pe, pn] = PH[ph.k];
  return `<div class="card" style="border-color:rgba(245,196,81,.45)"><div class="row" style="justify-content:space-between;gap:8px"><b>🎯 ${esc(e.nom)}</b><span class="small"><b>${ph.d > 0 ? 'J-' + ph.d : ph.d === 0 ? 'Jour J !' : 'terminé'}</b></span></div>
    <div class="mu tiny" style="margin-top:2px">${pe} Phase : ${pn}${nextT ? ` · prochain test blanc ${ppJour(nextT, today())}` : ''} ${PREM_TAG}</div>
    ${G.length ? `<div style="margin-top:8px">${G.map(x => `<div class="row small" style="justify-content:space-between;margin:5px 0;gap:6px"><span style="flex:1">${x.ic} ${esc(x.n)}</span><span class="mu tiny">${fmtEp(x, x.v)}${x.est ? ' (estimé)' : ''} / ${fmtEp(x, x.target)}</span><b>${x.ok == null ? '·' : x.ok ? '✅' : '⏳'}</b></div>`).join('')}</div>` : ''}
    <div class="tip" style="margin-top:8px">${objFocus(e, G)}</div>
    <div class="grid2" style="margin-top:10px">${e.type === 'concours' ? `<button class="btn sm" onclick="objTestForm()">📝 Test blanc</button>` : `<button class="btn sm" onclick="${e.type === 'record' ? `projGoal('${e.mv}')` : 'go(\'sports\')'}">📈 Suivi</button>`}<button class="btn sm ghost" onclick="objForm()">Modifier</button></div></div>`;
}
function objTestForm() {
  const e = S.event; sheet(`<h2>📝 Test blanc</h2><p class="mu small">Dans les conditions du concours si possible (échauffement, une seule tentative par épreuve, 1 h entre deux épreuves).</p>
    ${e.ep.map(x => `<label class="f">${x.ic} ${esc(x.n)} (${x.u === 's' ? 'secondes' : x.u})<input class="in" inputmode="decimal" data-tb="${x.k}" placeholder="${x.target ? 'cible : ' + x.target : ''}"></label>`).join('')}
    <button class="btn pri w" style="margin-top:12px" onclick="objTestSave()">Enregistrer</button>`);
}
function objTestSave() { const r = {}; $$('[data-tb]').forEach(i => { const v = +String(i.value).replace(',', '.'); if (i.value !== '' && !isNaN(v)) r[i.dataset.tb] = v; }); if (!Object.keys(r).length) return toast('Saisis au moins une épreuve'); S.event.tests = (S.event.tests || []).concat({ date: today(), r }); save(); closeSheet(); render(); toast('📝 Test blanc enregistré'); }

// ---------- 4. SAISON SPORTIVE ----------
// jours de match (réguliers ou datés) : la préparation physique s'organise autour
// (v25.0 : les règles par sport, et le calendrier envoyé par un coach, sont dans equipes.js : seaList, evAt, evCtx, evRule)
function seasonOn() { return seaList().length > 0; }
function isMatch(d) { return !!evAt(d); }
function matchCtx(d) { const c = evCtx(d); return c ? c.k : null; }
// v22.4 : le bon mot selon le sport (match, course, combat, compétition)
const EVW = { match: ['match', 'matchs', 'Match', '⚽', 'coupe, tournoi…'], course: ['course', 'courses', 'Course', '🏁', 'trail, triathlon, 10 km…'], combat: ['combat', 'combats', 'Combat', '🥊', 'gala, tournoi…'], compet: ['compétition', 'compétitions', 'Compétition', '🏆', 'concours, tournoi…'] };
function evW(k) { const s = k || (S.season || {}).sport, c = (SPEC[s] || {}).cat; return EVW[!SPEC[s] ? 'match' : ['trail', 'sprint'].includes(s) || c === 'endurance' ? 'course' : c === 'combat' ? 'combat' : ['collectif', 'raquette'].includes(c) ? 'match' : 'compet']; }
// textes du jour : MC_TXT.match, .veille, .lendemain, .j2, .p2, .sem (selon le sport du rendez-vous le plus proche)
const MC_TXT = Object.defineProperties({}, Object.fromEntries(['match', 'veille', 'lendemain', 'j2', 'p2', 'sem'].map(k => [k, { get: () => evTxt() || ['📅', '', ''] }])));
function seasonSheet() {
  const s = S.season || { phase: 'saison', wd: [], dates: [] }, J = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  S.__se = S.__se || JSON.parse(JSON.stringify(s)); const x = S.__se, W = evW(x.sport);
  sheet(`<h2>📅 Ma saison sportive ${PREM_TAG}</h2><p class="mu small">Indique tes ${W[1]} : la séance du jour, le planning du programme et les rappels s’organisent autour.</p>${(S.myCoach || {}).seaOn && (S.myCoach.sea || { L: [] }).L.length ? `<div class="tip" style="margin-bottom:8px">📅 Ton coach t’envoie déjà un calendrier : inutile de recopier ses dates ici. <button class="lnk" onclick="delete S.__se;closeSheet();go('moncoach')">Voir</button></div>` : ''}<details class="fin-more"><summary>Ce que l’appli fait pour ce sport</summary><div class="small" style="line-height:1.6">${evRuleLines(SPEC[x.sport] ? x.sport : '').map(l => `<div>• ${l}</div>`).join('')}</div></details>
    <label class="f">Sport</label><select class="in" aria-label="Sport" onchange="S.__se.sport=this.value;seasonSheet()">${[...new Set([...(S.profile.pratique || []), ...(x.sport ? [x.sport] : []), ...Object.keys(SPEC)])].map(k => SPEC[k] ? `<option value="${k}" ${x.sport === k ? 'selected' : ''}>${SPEC[k].ic} ${esc(SPEC[k].nom)}</option>` : '').join('')}</select>
    <label class="f">Période</label><div class="chips" style="flex-wrap:wrap">${[['pre', 'Présaison'], ['saison', 'En saison'], ['treve', 'Trêve'], ['off', 'Désactivé']].map(([k, l]) => `<button class="chip ${x.phase === k ? 'on' : ''}" onclick="S.__se.phase='${k}';seasonSheet()">${l}</button>`).join('')}</div>
    <label class="f">Jour de ${W[0]} habituel</label><div class="chips" style="flex-wrap:wrap">${J.map((l, i) => `<button class="chip ${(x.wd || []).includes(i) ? 'on' : ''}" onclick="S.__se.wd=(S.__se.wd||[]).includes(${i})?S.__se.wd.filter(v=>v!==${i}):[...(S.__se.wd||[]),${i}];seasonSheet()">${l}</button>`).join('')}</div>
    <label class="f">${W[2]}s à une date précise (${W[4]})</label><div class="row" style="gap:8px"><input class="in" type="date" id="seD" aria-label="Date à ajouter" min="${today()}" style="flex:1"><button class="btn sm" onclick="const v=$('#seD').value;if(v){S.__se.dates=[...new Set([...(S.__se.dates||[]),v])].sort();seasonSheet()}">Ajouter</button></div>
    ${(x.dates || []).filter(d => d >= today()).map(d => `<span class="pill" style="margin:6px 4px 0 0;display:inline-block">${fmtDate(d, { day: 'numeric', month: 'short' })} <a onclick="S.__se.dates=S.__se.dates.filter(v=>v!=='${d}');seasonSheet()">✕</a></span>`).join('')}
    ${x.phase === 'pre' ? `<div class="tip" style="margin-top:10px">Présaison : on construit (volume et force), les ${W[1]} de préparation sont ${['course', 'compétition'].includes(W[0]) ? 'gérées' : 'gérés'} pareil.</div>` : x.phase === 'treve' ? `<div class="tip" style="margin-top:10px">Trêve : programme normal, tes ${W[1]} ne comptent pas.</div>` : ''}
    <button class="btn pri w" style="margin-top:14px" onclick="S.season=S.__se;delete S.__se;save();closeSheet();render();toast('📅 Saison enregistrée')">Enregistrer</button>`);
}
function seasonLine() { const c = evCtx(), T = evTxt(); if (!c) return ''; return `<div class="today-al" style="background:rgba(56,189,248,.1);border-color:rgba(56,189,248,.35)" onclick="${c.e.co ? "go('moncoach')" : 'seasonSheet()'}">${T[0]} <b>${T[1]}</b> : ${T[2]}</div>`; }
// autour d’un match : les muscles qui servent dans ce sport sont allégés (−15 %, une série de moins). Dernière semaine avant une épreuve datée : une série de moins partout, mêmes charges.
// Une séance écrite par le coach n’est pas touchée : c’est lui qui a prévu le match.
function applySeason(items) {
  const c = evCtx(); if (!c || !items || c.k === 'lendemain') return; const R = evRule(c.e.sp), T = evTxt(), soft = c.k === 'sem', ph = soft && typeof phase === 'function' && phase(); if (ph && ph.k === 'affutage') return;
  items.forEach(it => { const m = mvById(it.mv); if (!m || it.co || it.cp || it.soin || !Array.isArray(it.sets) || (!soft && R.g.k && !(m.pk || []).some(k => R.g.k.includes(k)))) return;
    const W = it.sets.filter(z => z.w !== 'E'); if (W.length > 2) it.sets.splice(it.sets.lastIndexOf(W.at(-1)), 1); else if (soft) return; if (!soft) W.forEach(z => { if (+z.kg) z.kg = roundStep(it.mv, +z.kg * .85); });
    it.sug = { ...(it.sug || {}), why: `${T[0]} ${T[1]} : ${soft ? 'une série de moins, même charge' : 'allégé (−15 %, une série de moins)'}` }; });
}

// ---------- 5. RETOUR DE BLESSURE PAR ÉTAPES ----------
function rehPhaseInfo() {
  if (!S.prog || !/^reh_/.test(S.prog.id)) return null; const p = PROGRAMS.find(x => x.id === S.prog.id), nx = nextProgSession(); if (!p || !nx) return null; const raw = progSessions(p).find(s => s.key === nx.s.key); if (!raw || typeof raw.phase !== 'number') return null; nx.s.phase = raw.phase;
  const done = progSessions(p).filter(s => S.prog.done.includes(s.key)), lastPh = done.length ? Math.max(...done.map(s => s.phase || 0)) : 0;
  const gates = S.prog.gates || [], passed = gates.some(g => g.ph === nx.s.phase && g.ok);
  const wk0 = p.phases.slice(0, nx.s.phase).reduce((a, x) => a + x[1], 0); return { p, nx, last: nx.s.phase === p.phases.length - 1, op: !!(REH_DOC[p.id] || {}).op, early: daysSince(S.prog.start) < (wk0 - 1) * 7 ? wk0 : 0, ph: nx.s.phase, from: lastPh, need: nx.s.phase > lastPh && nx.s.phase > 0 && !passed, crit: p.phases[nx.s.phase - 1] ? p.phases[nx.s.phase - 1][2] : '' };
}
function rehGateSheet() {
  const I = rehPhaseInfo(); if (!I) return; const pain = S.sessions.filter(s => s.prog === I.p.id && s.pain != null).slice(-3).map(s => s.pain);
  sheet(`<h2>🚦 Contrôle de passage</h2><p class="mu small">Avant la phase <b>${esc(I.p.phases[I.ph][0])}</b>, on vérifie que ton corps est prêt. Réponds honnêtement : passer trop tôt est la première cause de rechute.</p>
    <div class="card small"><b>Critère du programme :</b> ${esc(I.crit)}</div>
    <label class="f">Douleur au repos, ce matin (0 à 10)<input class="in" id="rgR" type="number" min="0" max="10" inputmode="numeric" value="0"></label>
    <div class="mu tiny">Douleur pendant tes 3 dernières séances : ${pain.length ? pain.join(' · ') : 'non notée'}</div>
    <label class="row tgl" style="margin-top:10px"><span style="flex:1">${I.last ? 'Amplitude complète, comme du côté sain' : 'Amplitude qui progresse, sans gonflement'}</span><input type="checkbox" id="rgA"></label>
    <label class="row tgl"><span style="flex:1">Je remplis le critère du programme ci-dessus</span><input type="checkbox" id="rgC"></label>
    ${I.last ? '<label class="row tgl"><span style="flex:1">Je me sens en confiance, sans crainte de me blesser</span><input type="checkbox" id="rgP"></label>' : ''}
    <label class="f">Force : test du côté blessé / côté sain (facultatif)</label><div class="row" style="gap:8px"><input class="in" id="rgF1" inputmode="decimal" placeholder="blessé (reps ou s)"><input class="in" id="rgF2" inputmode="decimal" placeholder="sain"></div>
    <div class="mu tiny">Ex. nombre de répétitions sur une jambe, ou secondes de gainage d’un côté. Repère : au moins 80 % du côté sain.</div>
    <label class="row tgl" style="margin-top:10px"><span style="flex:1">Mon kiné ou médecin est d’accord${I.last && I.op ? ' (obligatoire après une opération, une rupture ou une fracture)' : ''}</span><input type="checkbox" id="rgK"></label>
    <button class="btn pri w" style="margin-top:12px" onclick="rehGateSave()">Vérifier</button>`);
}
function rehGateSave() {
  const I = rehPhaseInfo(); if (!I) return; const rest = +$('#rgR').value || 0, pain = S.sessions.filter(s => s.prog === I.p.id && s.pain != null).slice(-3).map(s => +s.pain), f1 = +String($('#rgF1').value).replace(',', '.'), f2 = +String($('#rgF2').value).replace(',', '.'), ratio = f1 && f2 ? f1 / f2 : null;
  const fails = []; if (rest > 2) fails.push(`douleur au repos ${rest}/10 (max 2)`); if (pain.some(p => p > 3)) fails.push('douleur > 3 pendant une séance récente'); if (!$('#rgA').checked) fails.push(I.last ? 'amplitude pas encore complète' : 'amplitude bloquée ou gonflement'); if (I.last && $('#rgP') && !$('#rgP').checked) fails.push('confiance pas encore revenue'); if (I.last && I.op && !$('#rgK').checked) fails.push('accord du kiné ou du médecin nécessaire'); if (I.early) fails.push(`trop tôt : ${I.early} semaines prévues avant cette phase, le temps de cicatrisation compte aussi`); if (!$('#rgC').checked) fails.push('critère du programme pas encore rempli'); if (ratio != null && ratio < .8) fails.push(`force à ${Math.round(ratio * 100)} % du côté sain (80 % visés)`);
  const ok = !fails.length; S.prog.gates = (S.prog.gates || []).concat({ ph: I.ph, d: today(), ok, rest, pain, ratio: ratio && Math.round(ratio * 100), kine: $('#rgK').checked, fails }); save();
  if (ok) { closeSheet(); render(); toast(`🟢 Feu vert : phase « ${I.p.phases[I.ph][0]} » débloquée${$('#rgK').checked ? '' : '. Pense à prévenir ton kiné.'}`, 5000); }
  else sheet(`<h2>🟠 Pas encore</h2><p class="small">On reste dans la phase actuelle une semaine de plus :</p><ul class="small">${fails.map(f => `<li>${esc(f)}</li>`).join('')}</ul><p class="mu small">C’est normal et ça évite la rechute. Refais le contrôle dans quelques jours.</p><button class="btn pri w" onclick="closeSheet();rehBack()">Refaire une semaine de la phase actuelle</button><button class="btn ghost w" style="margin-top:8px" onclick="closeSheet()">Fermer</button>`);
}
// rapport imprimable (PDF) à montrer au kiné ou au médecin
function rehReport() {
  if (!S.prog || !/^reh_/.test(S.prog.id)) return toast('Aucun programme de rééducation en cours'); const p = PROGRAMS.find(x => x.id === S.prog.id), L = S.sessions.filter(s => s.prog === p.id).sort((a, b) => a.date < b.date ? -1 : 1), nx = nextProgSession();
  const html = `<h1>${esc(p.nom)}</h1><p>Rapport Bogatyr du ${fmtDate(today(), { day: 'numeric', month: 'long', year: 'numeric' })}${S.profile.prenom ? ' · ' + esc(S.profile.prenom) : ''} · début le ${fmtDate(S.prog.start, { day: 'numeric', month: 'long' })}</p>
    <p><b>Avancement :</b> ${L.length} séance(s) · ${nx ? `phase en cours : ${esc(p.phases[nx.s.phase || 0][0])} (semaine ${nx.s.week}/${p.sem})` : 'programme terminé'}</p>
    <h2>Contrôles de passage</h2>${(S.prog.gates || []).length ? `<table><tr><th>Date</th><th>Vers la phase</th><th>Douleur repos</th><th>Force (% sain)</th><th>Résultat</th></tr>${S.prog.gates.map(g => `<tr><td>${fmtDate(g.d, { day: 'numeric', month: 'short' })}</td><td>${esc(p.phases[g.ph] ? p.phases[g.ph][0] : '')}</td><td>${g.rest}/10</td><td>${g.ratio ? g.ratio + ' %' : '—'}</td><td>${g.ok ? 'Validé' : 'Non : ' + esc(g.fails.join(', '))}</td></tr>`).join('')}</table>` : '<p>Aucun pour l’instant.</p>'}
    <h2>Séances</h2><table><tr><th>Date</th><th>Séance</th><th>Durée</th><th>Douleur</th></tr>${L.map(s => `<tr><td>${fmtDate(s.date, { day: 'numeric', month: 'short' })}</td><td>${esc(s.nom || '')}</td><td>${s.dur ? hmin(s.dur) : '—'}</td><td>${s.pain != null ? s.pain + '/10' : '—'}</td></tr>`).join('')}</table>
    <p class="note">Document indicatif généré par l’utilisateur. Il ne remplace pas l’avis d’un professionnel de santé.</p>`;
  let el = document.getElementById('printArea'); if (!el) { el = document.createElement('div'); el.id = 'printArea'; document.body.appendChild(el); }
  el.innerHTML = html; document.body.classList.add('printing'); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); }, 100);
}
function rehGateHtml() { const I = rehPhaseInfo(); if (!I) return ''; return `${I.need ? `<div class="tip" style="margin-top:8px;border-color:rgba(245,158,11,.5)">🚦 <b>Contrôle de passage</b> avant la phase « ${esc(I.p.phases[I.ph][0])} ». <a onclick="rehGateSheet()">Faire le contrôle</a></div>` : ''}<button class="btn ghost sm w" style="margin-top:8px" onclick="rehReport()">🖨️ Rapport pour le kiné (PDF)</button>`; }
