// ===================== Onglet Profil, premier lancement, matériel =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// =====================================================================
// Bogatyr v5.3 : séance du jour, remplacement d’exercice, charge ajustée en direct, bilans, stagnations,
// raccourcis iPhone, pouls de la montre, photo du mois (face / profil, superposition), mode partenaire
// =====================================================================

// ---------- matériel disponible (profil) ----------
// sans haltère, kettlebell, barre ni salle : on n'affiche ni charge ni colonne kg pour les exercices au poids du corps
function noWeights() { const M = S.profile.mat || ['aucun']; return !M.some(k => ['halteres', 'kb', 'salle', 'barre'].includes(k)); }
// « Rien (maison) » est exclusif : le choisir décoche le reste, choisir un matériel le décoche
function obMat(b) { const on = !b.classList.contains('on'), k = b.dataset.m; b.classList.toggle('on', on); if (!on) return; b.parentElement.querySelectorAll('.chip[data-m]').forEach(c => { if (k === 'aucun' ? c !== b : c.dataset.m === 'aucun') c.classList.remove('on'); }); }
function matOk(m) {
  const M = S.profile.mat || ['aucun'], t = (m.mat || '').toLowerCase();
  if (M.includes('salle')) return true;
  if (/\bbanc\b/i.test(m.n || '')) return false; // « talons sur banc », « sur banc » : pas de banc à la maison
  // v20.0 : chaque alternative « A ou B » compte ; objets de la maison (bouteille, table, serviette, manche à balai, marche d’escalier) = sans matériel
  const HOUSE = /^(aucun|tapis|mur|chaise|sol|marche|escalier|poids léger|mains|bouteille|table|serviette|manche à balai|bâton|balle)/;
  const free = t.split(/\s+ou\s+|,\s*|\s*\/\s*/).some(x => HOUSE.test(x.trim()) && !/barre(?! fixe)|machine|poulie|rack|lesté|chargé/.test(x)) || (/chaise|facultatif/.test(t) && !/barre(?! fixe)|machine|poulie|rack/.test(t));
  if (free) return true;
  if (M.includes('halteres') && /haltère|bouteille/.test(t) && !/poulie|machine|barre \+|rack/.test(t)) return true;
  if (M.includes('kb') && /kettlebell/.test(t) && !/poulie|machine|barre \+|rack/.test(t)) return true;
  if (M.includes('barre') && /barre fixe|barres parallèles/.test(t)) return true;
  if (/élastique|mini-bande/.test(t) && (M.includes('halteres') || M.includes('kb') || M.includes('elastique')) && (!/barre fixe/.test(t) || M.includes('barre'))) return true;
  return false;
}
// niveau de protection d’une zone pour un antécédent : 3 = strict, 2 = prudence, 1 = vigilance, 0 = rien
function hLevel(h) {
  const m = monthsSince(h.date), op = h.type === 'operation' || h.type === 'ligament', big = op || h.type === 'fracture' || h.type === 'luxation' || h.type === 'hernie' || h.type === 'cesarienne';
  if (h.status === 'reeduc') return 3;
  const strictUntil = op ? 6 : big ? 3 : h.type === 'entorse' || h.type === 'dechirure' ? 1.5 : 1, prudUntil = op ? 12 : big ? 9 : 4, vigUntil = op || big ? 36 : 18;
  if (h.status === 'gene') return m < strictUntil ? 3 : 2;
  return m < strictUntil ? 3 : m < prudUntil ? 2 : m < vigUntil || h.type === 'arthrose' ? 1 : 0;
}
// v20.0 : reprise à la PREMIÈRE étape non validée (pas à la dernière vue)
function obFirstTodo() { const P = S.profile || {}, old = !Object.keys(S.obDone || {}).length && P.prenom && P.start && P.obj && +P.jours, D = old ? { 0: 1, 1: 1, 2: 1 } : S.obDone || {}; /* profil d’avant la v20 : ses réponses sont là, on ne les redemande pas */ const ok = [D[0] && P.prenom && (S.consent || {}).cgu, D[1] && P.start, D[2], D[3] && (S.health || {}).asked]; const k = ok.findIndex(x => !x); return k < 0 ? 4 : k; }
function onboardStart(edit) { if (edit === 'sante' && !(S.health || {}).done && !S.sessions.length && obFirstTodo() < 3) edit = undefined; /* profil commencé : on reprend à la première étape non faite, pas à la santé */ const back = !edit && (S.obStep > 0 || Object.keys(S.obDone || {}).length) && S.profile.prenom; OB = { step: edit === 'sante' ? 3 : back ? obFirstTodo() : 0, edit: !!edit, fresh: 1 }; if (back) setTimeout(() => toast('↩️ On reprend là où tu t’étais arrêté'), 400); S.health = S.health || { items: [], conds: {} }; onboardRender(); }
function obShell(title, body, foot) {
  const N = 5; let el = $('#onb'); if (!el) { el = document.createElement('div'); el.id = 'onb'; el.className = 'live'; document.body.appendChild(el); }
  el.innerHTML = `<div class="lh"><div style="flex:1"><div class="test-step">Création de ton profil · ${OB.step + 1}/${N}</div><b>${title}</b></div>${OB.edit || S.health.done ? `<button class="btn sm ghost" onclick="onboardClose()" aria-label="Fermer">${ic('x')}</button>` : ''}</div>
    <div class="pbar" style="margin:0 16px;height:5px"><i style="width:${(OB.step + 1) / N * 100}%"></i></div><div style="padding:16px 16px 120px">${body}</div>
    <div style="position:fixed;left:0;right:0;bottom:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--bg) 30%)"><div style="max-width:620px;margin:0 auto" class="grid2">${foot}</div></div>`;
}
function onboardClose() { const el = $('#onb'); if (el) el.remove(); OB = null; render(); }
function onboardRender() { if (OB && !OB.edit && OB.step > 0) { S.obStep = OB.step; save(); } obDraftIn(); const r = onboardRender0(); try { obHDRestore(); obDraftOut(); } catch (e) {} return r; }
// v22.4 : ce qui est tapé dans une étape est gardé tout de suite (appli fermée, page rechargée, retour en arrière) ; effacé quand l’étape est validée
function obDraftSave() {
  if (!OB || OB.edit || !$('#onb')) return; const v = {}; $$('#onb input[id],#onb select[id],#onb textarea[id]').forEach(e => { if (e.id !== 'oPriv' && e.type !== 'file') v[e.id] = e.value; });
  const chips = OB.step === 2 ? $$('#onb .chip.on').map(b => b.dataset.m ? 'm:' + b.dataset.m : b.dataset.sp ? 's:' + b.dataset.sp : '').filter(Boolean) : null;
  S.obDraft = { step: OB.step, v, ...(chips ? { chips } : {}), ...(OB.hd ? { hd: OB.hd } : {}) }; save();
}
function obDraftIn() { const d = S.obDraft; if (OB && !OB.edit && d && d.step === OB.step && d.hd && !OB.hd && OB.fresh) OB.hd = d.hd; if (OB) OB.fresh = 0; }
function obDraftOut() {
  const el = $('#onb'), d = S.obDraft; if (!el || !OB || OB.edit) return;
  if (!el.dataset.dr) { el.dataset.dr = 1; ['input', 'change', 'click'].forEach(k => el.addEventListener(k, () => setTimeout(obDraftSave, 0))); }
  if (!d || d.step !== OB.step) return;
  if (OB.step !== 3) Object.entries(d.v || {}).forEach(([id, x]) => { const e = document.getElementById(id); if (e && x !== '') { e.value = x; if (id === 'oA') { const a = ageFrom(x), s = $('#oA_a'); if (s && a != null) s.textContent = a + ' ans'; } } });
  if (d.chips) $$('#onb .chip[data-m],#onb .chip[data-sp]').forEach(b => b.classList.toggle('on', d.chips.includes(b.dataset.m ? 'm:' + b.dataset.m : 's:' + b.dataset.sp)));
} // v19.2 : étape retenue → reprise au bon endroit si l’appli est fermée
function onboardRender0() {
  const P = S.profile, H = S.health, st = OB.step, back = st ? `<button class="btn" onclick="obSave(1);OB.step--;onboardRender()">Retour</button>` : '<span></span>', next = l => `<button class="btn pri" onclick="if(obSave()!==false){OB.step++;onboardRender()}">${l || 'Continuer'}</button>`;
  if (st === 0) return obShell('Bienvenue sur Bogatyr 👋', `${OB.edit ? '' : installHintOnb()}<p class="mu">Quelques questions (2 minutes) pour un programme adapté à ton niveau, ton matériel et tes antécédents. Tout reste sur ton téléphone : rien n’est envoyé sans ton accord.</p>
    <div class="grid2"><label class="f">Prénom<input class="in" id="oP" value="${esc(P.prenom || '')}"></label>${birthInput('oA')}</div>
    <div class="grid3"><label class="f">Sexe<select class="in" id="oS"><option value="" ${!P.sexe ? 'selected' : ''} disabled>Choisir…</option><option value="h" ${P.sexe === 'h' ? 'selected' : ''}>Homme</option><option value="f" ${P.sexe === 'f' ? 'selected' : ''}>Femme</option><option value="n" ${P.sexe === 'n' ? 'selected' : ''}>Ne pas préciser</option></select></label><label class="f">Taille (cm)<input class="in" type="text" inputmode="numeric" id="oT" placeholder="ex. 175" value="${P.taille || ''}"></label><label class="f">Poids (kg)<input class="in" type="text" inputmode="decimal" id="oW" placeholder="ex. 72,5" value="${P.poids ? String(P.poids).replace('.', ',') : ''}"></label></div>${OB.edit && (S.consent || {}).cgu ? '' : privCheckHtml()}`, `${back}${next()}`);
  if (st === 1) return obShell('Ton point de départ', `<label class="f">Aujourd’hui, tu es…</label>${Object.entries(STARTS).map(([k, [e, l]]) => `<button class="li ${P.start === k ? 'sel' : ''}" onclick="S.profile.start='${k}';onboardRender()"><span class="em">${e}</span><span class="t"><b>${l}</b></span>${P.start === k ? ic('check') : ''}</button>`).join('')}
    <label class="f" style="margin-top:12px">Objectif principal<select class="in" id="oO">${P.obj ? '' : '<option value="" selected disabled>Choisir…</option>'}${Object.entries(OBJ).filter(([k]) => k !== 'sport').map(([k, v]) => `<option value="${k}" ${P.obj === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="f">Séances possibles par semaine<select class="in" id="oJ">${+P.jours ? '' : '<option value="" selected disabled>Choisir…</option>'}${[1, 2, 3, 4, 5, 6, 7].map(n => `<option ${+P.jours === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`, `${back}${next()}`);
  if (st === 2) return obShell('Matériel et sports', `<label class="f">Matériel disponible</label><div class="chips" style="flex-wrap:wrap">${[['aucun', 'Rien (maison)'], ['halteres', 'Haltères'], ['kb', 'Kettlebell'], ['barre', 'Barre de traction'], ['salle', 'Salle de sport'], ['piscine', 'Piscine'], ['velo', 'Vélo']].map(([k, v]) => `<button class="chip ${(P.mat || []).includes(k) ? 'on' : ''}" onclick="obMat(this)" data-m="${k}">${v}</button>`).join('')}</div>
    <label class="f" style="margin-top:12px">Sports que tu pratiques (préparation spécifique)</label>${sportChips(P.pratique || [], 'oSp')}<label class="f">Sport d’endurance principal (pour adapter le test cardio)<select class="in" id="oEn">${[['', 'Aucun en particulier'], ['course', '🏃 Course à pied'], ['velo', '🚴 Vélo'], ['natation', '🏊 Natation'], ['ergo', '🚣 Rameur / aviron'], ['tri', '🏊🚴🏃 Triathlon']].map(([k, l]) => `<option value="${k}" ${(P.endu || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`, `${back}${next()}`);
  if (st === 3) {
    const items = H.items || [];
    return obShell('Santé et antécédents 🩺', `<p class="mu small" style="line-height:1.5">Pour choisir des exercices sans danger pour toi. Indique blessures, opérations ou douleurs passées, <b>avec la date</b> : la protection diminue avec le temps et selon ton état.</p>
      <label class="f">Conditions médicales</label><div class="chips" style="flex-wrap:wrap">${Object.entries(H_CONDS).filter(([k]) => k !== 'enceinte' || P.sexe === 'f').map(([k, [e, l]]) => `<button class="chip ${(H.conds || {})[k] ? 'on' : ''}" onclick="S.health.conds=S.health.conds||{};S.health.conds['${k}']=!S.health.conds['${k}'];onboardRender()">${e} ${l}</button>`).join('')}</div>
      <h3 class="sec">Antécédents (blessures, opérations)</h3>${items.length ? items.map((h, i) => { const l = hLevel(h); return `<div class="li" style="cursor:default"><span class="em">${H_TYPES[h.type][0]}</span><span class="t"><b>${h.inj && INJ[h.inj] ? esc(INJ[h.inj].n) : H_TYPES[h.type][1] + ' · ' + H_ZONES()[h.zone]}${h.side ? ' ' + h.side : ''}</b><small>${h.date ? fmtDate(h.date + '-15', { month: 'long', year: 'numeric' }) : 'date inconnue'} · ${H_STATUS[h.status]} · ${['aucune adaptation', 'vigilance', 'prudence', 'zone protégée'][l]}</small></span><button class="btn sm ghost" onclick="S.health.items.splice(${i},1);onboardRender()">${ic('trash')}</button></div>`; }).join('') : '<div class="mu small">Aucun antécédent ajouté.</div>'}
      ${items.length ? '' : `<button class="btn w ${H.none ? 'pri' : ''}" style="margin-top:10px" onclick="S.health.none=!S.health.none;OB.hd=null;onboardRender()">${H.none ? '✅ ' : ''}Rien à signaler</button>`}
      <details class="card" style="margin-top:10px" ${OB.hd ? 'open' : ''}><summary><b>+ Ajouter un antécédent</b></summary>
        ${injSelect()}
        <div class="grid2" style="margin-top:8px"><label class="f">Zone<select class="in" id="hZ" onchange="obHD()"><option value="" selected disabled>Choisir…</option>${Object.entries(H_ZONES()).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label class="f">Type<select class="in" id="hT" onchange="obHD()"><option value="" selected disabled>Choisir…</option>${Object.entries(H_TYPES).map(([k, [e, l]]) => `<option value="${k}">${e} ${l}</option>`).join('')}</select></label></div>
        <div class="grid2"><label class="f">Quand (mois / année)<input class="in" type="month" id="hD" max="${today().slice(0, 7)}" onchange="obHD()" oninput="obHD()"></label><label class="f">Côté<select class="in" id="hS" onchange="obHD()"><option value="">—</option><option>gauche</option><option>droit</option><option>les deux</option></select></label></div>
        <label class="f">État aujourd’hui<select class="in" id="hE" onchange="obHD()"><option value="" selected disabled>Choisir…</option>${Object.entries(H_STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <button class="btn w" onclick="obAddH()">${ic('plus')}Ajouter cet antécédent</button>${OB.hd ? '<div class="mu tiny" style="margin-top:6px;color:#fbbf24">Formulaire rempli : il sera ajouté automatiquement si tu continues.</div>' : ''}</details>
      <p class="mu tiny" style="margin-top:10px">Ces informations restent sur ton téléphone (elles ne partent que chiffrées, si tu actives un jour la sauvegarde en ligne). Elles ne remplacent pas l’avis d’un médecin.</p>`, `${back}${next('Voir mon profil')}`);
  }
  // récapitulatif : ce que l’appli adapte
  const Z = healthZones(), C = H.conds || {}, prot = Object.entries(Z).filter(([, l]) => l), reh = (H.items || []).filter(h => hLevel(h) >= 2).map(rehFor).filter(Boolean), r0 = reh[0] && PROGRAMS.find(p => p.id === reh[0]);
  return obShell('Ton profil est prêt ✅', `<div class="card"><b>${esc(P.prenom || 'Toi')}</b>${obAge() ? ', ' + obAge() + ' ans' : ''}${STARTS[P.start] ? ' · ' + STARTS[P.start][1].toLowerCase() : ''}${OBJ[P.obj] ? ' · objectif ' + OBJ[P.obj].toLowerCase() : ''}${+P.jours ? ' · ' + P.jours + ' séance' + (P.jours > 1 ? 's' : '') + '/semaine' : ''}<div class="mu small" style="margin-top:4px">🏋️ Matériel : ${esc((P.mat || ['aucun']).map(m => ({ aucun: 'rien (maison)', halteres: 'haltères', kb: 'kettlebell', barre: 'barre de traction', salle: 'salle de sport', piscine: 'piscine', velo: 'vélo' })[m] || m).join(', '))} · 🩺 ${(H.items || []).length ? (H.items || []).length + ' antécédent' + ((H.items || []).length > 1 ? 's' : '') : H.none ? 'rien à signaler' : H.asked ? 'aucun antécédent indiqué' : '<b style="color:#fbbf24">santé pas encore renseignée</b>'}</div><button class="btn sm ghost" style="margin-top:6px" onclick="OB.step=1;onboardRender()">Corriger</button></div>
    <h3 class="sec">Ce que l’appli adapte pour toi</h3>
    ${prot.length ? prot.map(([z, l]) => `<div class="li" style="cursor:default"><span class="em">${['', '🟢', '🟠', '🔴'][l]}</span><span class="t"><b>${H_ZONES()[z]} : ${['', 'vigilance', 'prudence', 'zone protégée'][l]}</b><small>${['', 'Échauffement ciblé et attention aux sensations.', 'Pas d’impact (sauts, course), pas de charge maximale : variantes plus douces proposées automatiquement.', 'Les exercices qui la sollicitent sont retirés et remplacés. Le test évite cette zone.'][l]}</small></span></div>`).join('') : '<div class="mu small">Aucune zone à protéger : programmes complets.</div>'}
    ${prot.length ? `<label class="card row tgl" style="margin-top:10px"><span style="flex:1"><b>🔄 Je suis en reprise</b><br><span class="mu small">Course, sauts et Hyrox déconseillés, charge encadrée. Modifiable à tout moment dans Santé.</span></span><input type="checkbox" role="switch" aria-label="Mode reprise" ${repOn() ? 'checked' : ''} onchange="repSet(this.checked,1)"></label>` : ''}
    ${Object.keys(C).filter(k => C[k]).length ? `<div class="tip" style="margin-top:10px;border-color:rgba(244,63,94,.45)">🩺 ${Object.keys(C).filter(k => C[k]).map(k => H_CONDS[k][1]).join(', ')} : ${medHigh() ? 'demande l’accord de ton médecin avant les efforts intenses. Pendant le test et les séances, arrête-toi à un effort « dur mais confortable » (7/10), sans bloquer la respiration ; le test d’effort cardio maximal est évité.' : 'penses-y avant chaque séance (échauffement plus long, collation ou inhalateur à portée de main).'}</div>` : ''}
    ${r0 ? `<div class="card" style="margin-top:10px;border-color:rgba(56,189,248,.45)"><b>🩹 Conseillé d’abord : ${esc(r0.nom)}</b><div class="mu small">Pour reconstruire la zone avant un programme classique.</div><button class="btn w" style="margin-top:8px" onclick="obFinish();openProg('${r0.id}')">Voir ce programme</button></div>` : ''}
    <div class="grid2" style="margin-top:14px"><button class="btn pri" onclick="obFinish();startTest()">🧪 Faire le test adapté</button><button class="btn" onclick="obFinish();go('programmes')">📋 Programmes conseillés</button></div>`, `${back}<button class="btn" onclick="obFinish()">Terminer</button>`);
}
function obSave(isBack) {
  const P = S.profile, st = OB.step;
  if (st === 0) { if (!$('#oP').value.trim()) { toast('Indique ton prénom'); return false; } if (!birthRead('oA')) return false; if ((!OB.edit || !(S.consent || {}).cgu) && !privCheckOk()) return false;
    const T = bodyNum('taille', $('#oT').value), W = bodyNum('poids', $('#oW').value); if (T.err || W.err) { toast(T.err || W.err, 3500); return false; }
    const bad = bodyCheck(T.v, W.v); if (bad) { toast(bad, 4000); return false; }
    if (!$('#oS').value) { toast('Indique ton sexe, ou « Ne pas préciser »'); return false; }
    Object.assign(P, { prenom: $('#oP').value.trim().slice(0, 30), sexe: $('#oS').value, taille: T.v, poids: W.v }); }
  if (st === 1) { if (!P.start) { toast('Choisis ton point de départ'); return false; } if (!$('#oO').value) { toast('Choisis ton objectif'); return false; } if (!+$('#oJ').value) { toast('Indique combien de séances par semaine'); return false; } P.obj = $('#oO').value; P.jours = +$('#oJ').value; S.easy = P.start === 'debut' || P.start === 'peu'; }
  if (st === 3 && OB.hd) { if (!obAddH(true)) return false; }
  if (st === 3 && !isBack) S.health.asked = 1;
  if (!isBack) S.obDone = Object.assign(S.obDone || {}, { [st]: today() }); // v20.0 : étape validée et enregistrée (« Retour » ne valide rien)
  if (st === 2) { P.mat = $$('#onb .chip.on[data-m]').map(b => b.dataset.m); if (!P.mat.length) P.mat = ['aucun']; P.pratique = $$(`[id^="oSp_"] .chip.on`).map(b => b.dataset.sp); if ($('#oEn')) { P.endu = $('#oEn').value; enduAddSport(); } }
  if (S.obDraft && S.obDraft.step === st) delete S.obDraft;
  save();
}
function obAddH(auto) {
  if (!$('#hZ')) return true;
  if (!$('#hZ').value || !$('#hT').value || !$('#hE').value) { if (auto && !$('#hZ').value && !$('#hT').value) return true; toast('Choisis la zone, le type et l’état de l’antécédent'); return false; }
  const h = { id: uid(), zone: $('#hZ').value, type: $('#hT').value, date: $('#hD').value, side: $('#hS').value, status: $('#hE').value, ...($('#hI') && $('#hI').value ? { inj: $('#hI').value } : {}) };
  // sans date : l'antécédent est considéré comme ancien (indiqué sous le champ, sans fenêtre qui bloque)
  S.health.items = S.health.items || []; S.health.items.push(h); OB.hd = null; save(); haptic(10);
  if (auto) toast(`🩺 Antécédent ajouté : ${h.inj ? INJ[h.inj].n : H_TYPES[h.type][1] + ' · ' + H_ZONES()[h.zone]}`); else onboardRender(); return true;
}
function obAge() { const P = S.profile; return +P.age || (P.naissance ? Math.floor((Date.now() - Date.parse(P.naissance)) / 31557600000) : 0); }
function obFinish() { const first = !OB.edit; delete S.obStep; delete S.obDraft; if (!S.profile.since) S.profile.since = today(); S.health.done = today(); S.health.v = 1; save(); const el = $('#onb'); if (el) el.remove(); OB = null; mvZoneCacheReset(); render(); toast('✅ Profil enregistré : séances et test adaptés', 3000); if (first) setTimeout(installNudge, 1200); }
// ---------- découpage des sections du profil (réutilisées dans Progrès) ----------
// v25.3 : court = sans la grille des badges (la page Moi ne l’affiche pas, et c’est le calcul le plus long)
function profilSegs(court) { const parts = profilRaw(court).split(/<!--§(\w+)-->/), o = { head: parts[0] }; for (let i = 1; i < parts.length; i += 2) o[parts[i]] = parts[i + 1]; return o; }
function vProfil() {
  // v21.0 : « Moi » (par l’avatar en haut) : toutes les rubriques visibles, sans accordéon fermé ; la santé a son onglet
  const P = profilSegs(1), inst = STANDALONE() ? '<div class="card small">✅ Bogatyr est installée sur ton écran d’accueil.</div>' : `<button class="li" onclick="installApp()"><span class="em">📲</span><span class="t"><b>Installer l’appli</b><small>Plein écran, hors ligne, icône sur ton écran d’accueil${IOS ? ' (iPhone)' : ANDROID ? ' (Android)' : ''}</small></span>${ic('right')}</button>`;
  const row = (e, t, d, a) => `<button class="li" onclick="${a}"><span class="em">${e}</span><span class="t"><b>${t}</b><small>${d}</small></span>${ic('right')}</button>`;
  const SB = { profil: () => row('✏️', 'Modifier mon profil', 'Prénom, âge, objectif, séances par semaine', 'editProfile()') + matLine() + P.moi + P.entr + P.duo,
    con: () => P.connex + `<h3 class="sec">Installation</h3>` + inst + (ANDROID ? '' : row('📲', 'Raccourcis iPhone', 'Siri, écran d’accueil', 'shortcutsSheet()')),
    notif: () => P.rappels + '<div style="height:8px"></div>' + row('📌', 'Rappels de suivi', 'Pesée, mensurations, photo, tests : ceux qui s’affichent sur Aujourd’hui', 'remSheet()') + row('⚖️', 'Pesée du mois', S.mesOff ? 'Désactivée' : `Le ${mesDay()} de chaque mois`, 'mesSettings()') + pushSection(), reg: () => (P.theme || '') + P.motiv,
    seance: () => P.affich + sndSetting() + ffSetting() + perDaySetting() + `<div class="grid2" style="margin-top:8px"><button class="btn" onclick="offlineSheet()">📶 Photos hors ligne</button><button class="btn" onclick="shareAppNow()">📣 Partager Bogatyr</button></div>`,
    dat: () => P.data + syncSection() + P.datend, aide: () => row('🧭', 'Où trouver quoi ?', 'Le plan de l’appli, en un écran', 'whereSheet()') + row('🛡️', 'Cadre médical et légal', 'Garde-fou, conditions, confidentialité, mentions', 'legalSheet()') + row('🆕', 'Nouveautés', 'Version ' + APP_VERSION, 'changelogSheet()') + row('🐞', 'Signaler un problème', 'Sans compte, avec capture si tu veux', 'bugReport()') };
  const k0 = route.s === 'inst' ? 'con' : route.s, k = k0 && SB[k0] ? k0 : null, M = MOI_IDX.find(x => x[0] === k);
  $('#view').innerHTML = k ? subHead('profil', 'Moi', M[1] + ' ' + M[2]) + SB[k]()
    : P.head + coachDoors() + (isNewbie() ? firstStepsCard() : beginnerCard()) + staleCard() + MOI_IDX.map(([kk, e, t, d]) => subRow('profil', kk, e, t, d)).join('') + row('⭐', 'Premium', PAY_OPEN ? 'Le suivi avancé' : 'Gratuit pendant la bêta', 'premOffer()');
  loadThumbs(); foldScroll();
}
// ouvre un menu replié du profil et y descend (utilisé par la recherche)
function goFold(k) { if (k === 'sante') return go('sante', { s: 'ant' }); const M = { rap: 'notif', srv: 'dat', inst: 'con', entr: 'profil', moi: 'profil' }; OPEN[k] = true; go('profil', { s: M[k] || k }); }
function foldScroll() { if (!FOLDGO) return; const k = FOLDGO; FOLDGO = null; setTimeout(() => { const d = document.getElementById('m_' + k) || document.querySelector(`details[ontoggle*="'${k}'"]`); if (d) d.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); }
// =====================================================================
// Bogatyr v6.7 : âge suivi à partir de la date de naissance (recalculé tout seul, anniversaire)
// + rendez-vous mensuel « pesée & mensurations » toujours au même jour du mois (rappel calendrier possible)
// =====================================================================
function ageFrom(d, at) {
  if (!d) return null; const b = new Date(d + 'T12:00'), n = at ? new Date(at + 'T12:00') : new Date(); if (isNaN(b)) return null;
  let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a;
}
// met à jour l’âge du profil (utilisé par les barèmes, la FC max, les calories…) et fête l’anniversaire
function ageSync(boot) {
  const P = S.profile; if (!P.naissance) return; const a = ageFrom(P.naissance); if (a == null || a < 5 || a > 110) return;
  if (+P.age !== a) {
    const old = +P.age; P.age = a; S.ageLog = S.ageLog || []; S.ageLog.push({ date: today(), age: a }); save();
    if (boot && old && a === old + 1) setTimeout(() => toast(`🎂 Joyeux anniversaire${P.prenom ? ' ' + esc(P.prenom) : ''} ! ${a} ans : FC max, barèmes et calories sont mis à jour.`, 5000), 1500);
  }
}
function birthInput(id) {
  const P = S.profile, v = P.naissance || '';
  return `<label class="f">Date de naissance<input class="in" type="date" id="${id}" value="${v}" min="1920-01-01" max="${BIRTH_MAX()}" onchange="const a=ageFrom(this.value);const s=document.getElementById('${id}_a');if(s)s.textContent=a!=null?a+' ans':''"><small class="mu" id="${id}_a">${v ? ageFrom(v) + ' ans' : P.age ? 'actuellement ' + P.age + ' ans' : ''}</small></label>`;
}
// lit le champ ; renvoie false (et prévient) si invalide
function birthRead(id) {
  const v = ($('#' + id) || {}).value, a = ageFrom(v);
  if (!v || a == null || a < 10 || a > 100) { toast('Indique ta date de naissance'); return false; }
  S.profile.naissance = v; S.profile.age = a; return true;
}
// date du rendez-vous en cours (ce mois-ci si le jour est passé, sinon le mois précédent)
function mesSlot(ref) {
  const n = ref ? new Date(ref + 'T12:00') : new Date(), d = mesDay(); let y = n.getFullYear(), m = n.getMonth();
  if (n.getDate() < d) { m--; if (m < 0) { m = 11; y--; } }
  return ymd(new Date(y, m, d));
}
function mesNext() { const s = new Date(mesSlot() + 'T12:00'); s.setMonth(s.getMonth() + 1); return ymd(s); }
function mesDue() {
  if (S.mesOff) return false; const slot = mesSlot();
  if (S.mesSkip === slot) return false;
  return !(S.body || []).some(b => b.date >= slot && (b.poids || Object.keys(MES).some(k => k !== 'poids' && b[k] != null)));
}
// check-list du mois : tout ce qui rend le suivi complet, coché automatiquement dès que c’est fait
function mesChk() {
  const slot = mesSlot(), B = (S.body || []).filter(b => b.date >= slot), L = [];
  L.push({ k: 'poids', ic: '⚖️', n: 'Pesée', d: 'le matin, à jeun, après les toilettes', ok: B.some(b => b.poids), go: 'mesStart()' });
  L.push({ k: 'mes', ic: '📏', n: 'Mensurations', d: 'taille, hanches, poitrine, bras, cuisse', ok: B.some(b => Object.keys(MES).some(k => k !== 'poids' && k !== 'mg' && b[k] != null)), go: 'mesStart()' });
  L.push({ k: 'photo', ic: '📸', n: 'Photo du mois', d: 'face et profil, même lumière, même tenue', ok: B.some(b => b.photo), go: typeof photoMonthSheet === 'function' ? 'photoMonthSheet()' : 'mesStart()' });
  L.push({ k: 'fc', ic: '💓', n: 'Pouls au repos', d: 'au réveil, en position allongée, sur 1 minute', ok: (S.fcLog || []).some(x => x.date >= slot), go: 'fcRestSheet()' });
  const tDue = typeof retestDue === 'function' && S.tests.length && retestDue(), mDue = typeof tmodDueK === 'function' ? tmodDueK() : [];
  if (tDue || mDue.length) L.push({ k: 'test', ic: '🧪', n: tDue ? 'Refaire le test de capacités' : 'Refaire un test complémentaire', d: 'toutes les 6 à 8 semaines, pour mesurer tes progrès', ok: false, go: tDue ? 'startTest()' : 'tmodHub()' });
  return L.filter(x => !(S.mesChkOff || []).includes(x.k));
}
function mesCard() {
  if (S.mesOff) return ''; const slot = mesSlot(), L = mesChk(), done = L.filter(x => x.ok).length, late = Math.round((Date.now() - new Date(slot + 'T12:00')) / 864e5);
  if (S.mesSkip === slot || done === L.length || (!mesDue() && late > 7)) return '';
  const last = [...(S.body || [])].filter(b => b.poids).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const when = !mesDue() ? `Pesée faite ✅ Il reste ${L.length - done} point${L.length - done > 1 ? 's' : ''} pour un suivi complet.` : late <= 0 ? 'C’est aujourd’hui !' : late === 1 ? `⏰ En retard d’un jour (prévue hier, le ${fmtDate(slot, { day: 'numeric', month: 'long' })}) : fais-la demain matin à jeun.` : `⏰ En retard de ${late} jours (prévue le ${fmtDate(slot, { day: 'numeric', month: 'long' })}) : fais-la dès demain matin, à jeun. La suivante reste le ${fmtDate(mesNext(), { day: 'numeric', month: 'long' })}.`;
  return `<div class="card" style="border-color:${late > 0 && mesDue() ? 'rgba(251,191,36,.6)' : 'rgba(167,139,250,.55)'}"><div class="row" style="gap:12px"><span style="font-size:30px">🗓️</span><div style="flex:1"><b>Bilan du mois · ${done}/${L.length}</b><div class="mu small" style="line-height:1.45">${when}${last && mesDue() ? ` Dernière pesée : ${String(last.poids).replace('.', ',')} kg le ${fmtDate(last.date, { day: 'numeric', month: 'long' })}.` : ''}</div></div></div>
    <div class="pbar" style="margin:10px 0 6px;height:5px"><i style="width:${done / L.length * 100}%"></i></div>
    ${L.map(x => `<button class="li" style="margin:6px 0 0;${x.ok ? 'opacity:.6' : ''}" onclick="${x.ok ? '' : x.go}"><span class="em">${x.ok ? '✅' : x.ic}</span><span class="t"><b style="${x.ok ? 'text-decoration:line-through' : ''}">${x.n}</b><small>${x.d}</small></span>${x.ok ? '' : ic('right')}</button>`).join('')}
    <div class="row" style="justify-content:space-between;margin-top:10px"><button class="btn sm ghost" onclick="mesChkSettings()">Personnaliser</button><button class="btn sm ghost" onclick="pdfSheet()">📄 Bilan PDF</button><button class="btn sm ghost" onclick="S.mesSkip=mesSlot();save();render()">Pas ce mois-ci</button></div></div>`;
}
function mesChkSettings() {
  const all = [['mes', '📏 Mensurations'], ['photo', '📸 Photo du mois'], ['fc', '💓 Pouls au repos'], ['test', '🧪 Rappel des tests']], off = S.mesChkOff || [];
  sheet(`<h2>🗓️ Bilan du mois</h2><p class="mu small">La pesée est toujours proposée. Choisis le reste :</p>${all.map(([k, n]) => `<label class="row tgl"><span style="flex:1">${n}</span><input type="checkbox" data-ck="${k}" ${off.includes(k) ? '' : 'checked'}></label>`).join('')}
    <button class="btn" style="margin-top:10px;width:100%" onclick="mesSettings()">⚖️ Changer le jour du mois (${mesDay()})</button>
    <button class="btn pri w" style="margin-top:10px" onclick="S.mesChkOff=[...document.querySelectorAll('[data-ck]')].filter(c=>!c.checked).map(c=>c.dataset.ck);save();closeSheet();render()">Enregistrer</button>`);
}
// pouls au repos : bon indicateur de forme (il baisse quand on progresse, monte avec la fatigue ou un début de maladie)
function fcRestSheet() {
  const L = (S.fcLog || []).slice(-6);
  sheet(`<h2>💓 Pouls au repos</h2><p class="small" style="line-height:1.55">Au réveil, avant de te lever : reste en position allongée 1 min, puis compte tes battements pendant <b>60 secondes</b> (au poignet ou au cou), ou lis la valeur de ta montre.</p>
    <label class="f">Battements par minute<input class="in" id="fcR" type="number" inputmode="numeric" placeholder="62"></label>
    ${L.length ? `<div class="mu small" style="margin-top:6px">Précédents : ${L.map(x => `${x.v} (${fmtDate(x.date, { day: 'numeric', month: 'short' })})`).join(' · ')}</div>` : ''}
    <button class="btn pri w" style="margin-top:12px" onclick="fcRestSave()">${ic('check')}Enregistrer</button>`);
}
function fcRestSave() {
  const v = +$('#fcR').value; if (!v || v < 30 || v > 130) return toast('Indique un pouls entre 30 et 130');
  S.fcLog = S.fcLog || []; const prev = S.fcLog.at(-1); S.fcLog.push({ date: today(), v }); S.perf = S.perf || {}; S.perf.fcrep = v; save(); closeSheet(); render();
  toast(prev && v >= prev.v + 7 ? `💓 ${v} bpm : nettement plus haut que d’habitude. Fatigue, stress ou début de maladie ? Allège la séance du jour.` : `💓 ${v} bpm enregistré (sert aussi à tes zones cardio)`, 4500);
}
function mesStart() {
  bodyForm();
  setTimeout(() => { const s = $('#sheetBg') || document; const p = s.querySelector('p.mu.small'); if (!p) return;
    const keys = Object.keys(MES).filter(k => MES_HOW[k]);
    p.insertAdjacentHTML('afterend', `<details class="card" style="margin:8px 0"><summary><b>📏 Comment bien mesurer</b></summary><div class="small" style="margin-top:6px;line-height:1.5">Mètre ruban posé à plat, sans serrer, toujours du même côté. ${keys.map(k => `<div>• <b>${MES[k][0]}</b> : ${MES_HOW[k]}</div>`).join('')}</div></details>`); }, 60);
}
function mesSettings() {
  sheet(`<h2>⚖️ Pesée du mois</h2><p class="mu small">Un rendez-vous fixe, le même jour chaque mois, pour comparer ce qui est comparable (le poids varie de 1 à 2 kg d’un jour à l’autre).</p>
    <label class="f">Jour du mois<select class="in" id="mD">${[...Array(28)].map((_, i) => `<option ${mesDay() === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
    <label class="row tgl"><span style="flex:1">Me le proposer sur l’accueil</span><input type="checkbox" id="mOn" ${S.mesOff ? '' : 'checked'}></label>
    <div class="grid2" style="margin-top:12px"><button class="btn" onclick="S.mesDay=+$('#mD').value;S.mesOff=!$('#mOn').checked;save();mesIcs()">📅 Rappel calendrier</button><button class="btn pri" onclick="S.mesDay=+$('#mD').value;S.mesOff=!$('#mOn').checked;save();closeSheet();render();toast('Prochaine pesée : '+fmtDate(mesNext(),{day:'numeric',month:'long'}))">Enregistrer</button></div>
    <p class="mu tiny" style="margin-top:10px">Le rappel calendrier ajoute un événement chaque mois à 7 h 30 dans le calendrier de ton téléphone, avec une alerte.</p>`);
}
function mesIcs() {
  const d = new Date(mesNext() + 'T07:30'), f = x => `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bogatyr//FR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:apexfit-pesee-${uid()}@apexfit`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(d)}`, 'DURATION:PT15M',
    `RRULE:FREQ=MONTHLY;BYMONTHDAY=${mesDay()}`, 'SUMMARY:⚖️ Pesée et mensurations Bogatyr', `DESCRIPTION:À jeun, avant le petit-déjeuner. Ouvre Bogatyr : ${location.href.split(/[?#]/)[0]}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Pesée et mensurations du mois ⚖️', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })); a.download = 'bogatyr-pesee.ics'; document.body.appendChild(a); a.click(); a.remove();
  closeSheet(); render(); toast('📅 Ouvre le fichier pour ajouter le rappel mensuel', 4000);
}
function mesLine() { return `<div class="row small" style="gap:8px;margin:6px 0 10px;cursor:pointer" onclick="mesSettings()"><span>⚖️</span><span style="flex:1">Pesée et mensurations : le <b>${mesDay()}</b> de chaque mois${S.mesOff ? ' (rappel désactivé)' : (mesDue() ? (Date.now() - new Date(mesSlot() + 'T12:00') > 864e5 ? ` · <b style="color:#fbbf24">en retard</b> (prévue le ${fmtDate(mesSlot(), { day: 'numeric', month: 'long' })})` : ` · <b style="color:#a78bfa">à faire aujourd’hui</b>`) : ` · prochaine le ${fmtDate(mesNext(), { day: 'numeric', month: 'long' })}`)}</span><span class="mu">Régler ›</span></div>`; }
// évolution mois par mois (dernière mesure de chaque mois)
function mesMonthly() {
  const B = [...(S.body || [])].filter(b => b.poids).sort((a, b) => a.date.localeCompare(b.date)), M = {};
  B.forEach(b => M[b.date.slice(0, 7)] = b); const L = Object.values(M).slice(-6); if (L.length < 2) return '';
  return `<div class="card"><b>📅 Mois par mois</b>${L.map((b, i) => { const d = i ? b.poids - L[i - 1].poids : 0; return `<div class="row small" style="justify-content:space-between;padding:4px 0;border-top:${i ? '1px solid var(--line)' : '0'}"><span class="cap1">${fmtDate(b.date, { month: 'long', year: 'numeric' })}</span><b>${String(b.poids).replace('.', ',')} kg</b><span style="width:70px;text-align:right;color:${!i ? 'var(--mu)' : d > 0 ? '#f59e0b' : 'var(--acT2)'}">${i ? (d > 0 ? '+' : '') + fr(d, 1) : '—'}</span></div>`; }).join('')}</div>`;
}
function profSvg(ph, cur, opt = {}) {
  const T = ph.reduce((a, p) => a + (+p[1] || 0), 0); if (!T) return '';
  const W = 320, H = opt.h || 74, top = 4, bot = 14, hh = H - top - bot; let x = 0;
  const bars = ph.map(([t, d]) => { const w = d / T * W, h = (PROF_H[t] || .5) * hh, done = cur != null && x + w <= cur / T * W + .01;
    const r = `<rect x="${x.toFixed(1)}" y="${(top + hh - h).toFixed(1)}" width="${Math.max(.8, w - .7).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${PROF_C[t] || '#94a3b8'}" opacity="${done ? .4 : .95}"/>`; x += w; return r; }).join('');
  const mins = T / 60, step = [1, 2, 5, 10, 15, 20, 30, 60].find(s => mins / s <= 6) || 60;
  let ticks = ''; for (let m = step; m < mins; m += step) { const tx = m * 60 / T * W; ticks += `<line x1="${tx}" x2="${tx}" y1="${top}" y2="${top + hh}" stroke="currentColor" stroke-opacity=".12"/><text x="${tx}" y="${H - 2}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".55">${m}′</text>`; }
  const mk = cur != null ? `<line x1="${(cur / T * W).toFixed(1)}" x2="${(cur / T * W).toFixed(1)}" y1="0" y2="${top + hh + 2}" stroke="#fff" stroke-width="2"/><circle cx="${(cur / T * W).toFixed(1)}" cy="2" r="3" fill="#fff"/>` : '';
  const used = [...new Set(ph.map(p => p[0]))].filter(t => t !== 'gap'), L0 = { wu: 'Échauffement', w: 'Effort', r: 'Récup', cd: 'Retour au calme', x: 'Travail' };
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;overflow:visible;color:var(--tx)" role="img" aria-label="Déroulé de la séance">${ticks}${bars}${mk}<text x="${W}" y="${H - 2}" font-size="9" text-anchor="end" fill="currentColor" opacity=".7">${restTxt(Math.round(T))}</text></svg>`
    + (opt.legend === false ? '' : `<div class="row" style="gap:12px;flex-wrap:wrap;margin-top:4px">${used.map(t => `<span class="mu tiny"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${PROF_C[t]};margin-right:4px"></i>${L0[t] || t}</span>`).join('')}</div>`);
}
// ---------- Profil : infos à mettre à jour ----------
function staleCard() {
  const out = [], lastW = (S.body || []).filter(b => +b.poids).map(b => b.date).sort().at(-1);
  if (S.sessions.length >= 5 && (!lastW || daysSince(lastW) > 60) && !S.profile.poidsLock) out.push([`⚖️ Poids ${lastW ? 'pas mis à jour depuis ' + Math.round(daysSince(lastW) / 30) + ' mois' : 'jamais pesé dans l’appli'}`, 'Il sert aux calories et aux charges au poids du corps.', 'mesStart()']);
  const t = S.tests.at(-1); if (t && daysSince(t.date) > 56) out.push([`🧪 Dernier test il y a ${Math.round(daysSince(t.date) / 7)} semaines`, 'Il recale tes programmes sur ton niveau actuel.', 'startTest()']);
  const pr = S.profile; if (!(pr.mat || []).length) out.push(['🎒 Matériel non renseigné', 'Pour ne recevoir que des exercices faisables chez toi.', 'matSheet()']);
  if (!out.length) return '';
  return `<div class="card stale"><b>🔄 À mettre à jour</b>${out.map(([b, d, a]) => `<button class="li" style="margin-top:6px" onclick="${a}"><span class="t"><b>${b}</b><small>${d}</small></span>${ic('right')}</button>`).join('')}</div>`;
}
function matSheet() {
  const M = S.profile.mat || [];
  sheet(`<h2>🎒 Mon matériel</h2><p class="mu small">Les séances du jour, programmes, WOD et le créateur ne proposent que ce que tu peux faire.</p>
    <div class="chips" style="flex-wrap:wrap;margin-top:8px">${MAT_ALL.map(([k, l]) => `<button class="chip ${M.includes(k) ? 'on' : ''}" onclick="matTog('${k}')">${l}</button>`).join('')}</div>
    <button class="btn pri w" style="margin-top:14px" onclick="closeSheet();render()">${ic('check')}C’est bon</button>`);
}
function matTog(k) { const M = S.profile.mat = (S.profile.mat || []).slice(), i = M.indexOf(k); if (i >= 0) M.splice(i, 1); else M.push(k); if (!M.length) M.push('aucun'); save(); matSheet(); }
function bodyKg() { if (+S.profile.poids) return +S.profile.poids; const b = (S.body || []).filter(x => +x.poids).sort((a, c) => a.date.localeCompare(c.date)).at(-1); return b ? +b.poids : 0; }
// ===================== ZONES CARDIO =====================
function hrMax() {
  const saisie = +(S.perf || {}).fcmax || +S.profile.fcmax; if (saisie) return saisie; // une seule FC max saisie pour toute l'appli
  const seen = Math.max(0, ...S.sessions.filter(x => x.ext && x.ext.hrmax).map(x => x.ext.hrmax));
  return Math.max(seen, Math.round(208 - .7 * (+S.profile.age || 30)));
}
function zonesCard() {
  const m = hrMax(), d28 = (() => { const d = new Date(); d.setDate(d.getDate() - 28); return ymd(d); })();
  const L = S.sessions.filter(x => x.date > d28 && x.ext && x.ext.hr), cnt = HRZ.map(([, , a, b]) => L.filter(x => x.ext.hr / m >= a && x.ext.hr / m < b).reduce((s, x) => s + (+x.dur || 0), 0)), tot = cnt.reduce((a, b) => a + b, 0);
  return `<div class="card"><b>❤️ Zones cardio</b><div class="mu tiny" style="margin-top:2px">FC max ${+(S.perf || {}).fcmax || +S.profile.fcmax ? 'saisie' : 'estimée (208 − 0,7 × âge, ou la plus haute importée)'} : <b>${m}</b> bpm · <a style="color:var(--acT2)" onclick="const v=prompt('Ta FC max mesurée (bpm), vide pour l’estimation :',(S.perf&&S.perf.fcmax)||S.profile.fcmax||'');if(v!==null){S.perf=S.perf||{};S.perf.fcmax=+v||'';S.profile.fcmax=+v||'';save();openCoach()}">modifier</a></div>
    ${HRZ.map(([z, n, a, b, c], i) => `<div class="zrow"><i style="background:${c}"></i><b>${z}</b><span>${n}</span><em>${Math.round(m * a)}–${Math.round(m * b)}</em>${tot ? `<small>${Math.round(cnt[i] / tot * 100)} %</small>` : ''}</div>`).join('')}
    <p class="mu tiny" style="margin:8px 0 0">${tot ? 'Répartition de tes séances importées sur 28 jours, d’après la fréquence cardiaque moyenne.' : 'Importe des activités avec cardio (Garmin, Strava) pour voir ta répartition.'} Une formule d’âge peut se tromper de plusieurs battements : une FC max mesurée est plus fiable.</p></div>`;
}
// ===================== NUTRITION : REPÈRES SIMPLES =====================
function nutritionCard() {
  if (['enceinte', 'mineur'].includes(nutGuard())) return `<div class="card"><b>🍽️ Repères nutrition</b><p class="mu small" style="margin:6px 0 0;line-height:1.5">${NUT_STOP[nutGuard()]}</p><button class="btn w" style="margin-top:10px" onclick="nutritionSheet()">Voir les conseils généraux</button></div>`;
  const p = +S.profile.poids; if (!p) return `<div class="card"><b>🍽️ Repères nutrition</b><p class="mu small" style="margin:6px 0 0">Indique ton poids dans le profil pour obtenir tes repères en protéines.</p></div>`;
  return `<div class="card"><b>🍽️ Repères nutrition</b><div class="grid2" style="margin-top:10px"><div class="kpi"><div class="l">Protéines par jour</div><div class="v" style="font-size:20px">${Math.round(p * 1.4)}–${Math.round(p * 2)} g</div></div><div class="kpi"><div class="l">Par repas</div><div class="v" style="font-size:20px">${clamp(Math.round(p * .25), 20, 40)} g</div></div></div>
    <p class="mu small" style="margin:10px 0 0;line-height:1.5">Pour les sportifs, 1,4 à 2 g de protéines par kg et par jour, réparties toutes les 3 à 4 heures, suffisent à construire et garder du muscle. Privilégie des aliments variés ; bois régulièrement, davantage les jours d’entraînement et quand il fait chaud.</p>
    <p class="mu tiny" style="margin:6px 0 0">Source : position de l’International Society of Sports Nutrition (2017). En cas de maladie rénale, de grossesse ou de régime particulier, demande l’avis d’un professionnel.</p><button class="btn pri w" style="margin-top:10px" onclick="nutritionSheet()">🍽️ Mon plan complet (calories, macros, repas)</button></div>`;
}
// ===================== PROFIL & OBJECTIFS =====================
function goalProgress(g, off = 0) {
  const w = weekStats(off), L = w.L.filter(x => !x.pen && (g.sport === 'all' || x.sport === g.sport));
  const v = g.type === 'km' ? L.reduce((a, x) => a + distKm(x), 0) : g.type === 'minutes' ? L.reduce((a, x) => a + (+x.dur || 0), 0) : L.length;
  // v26.0 : objectif personnel ramené au rythme demandé pendant une reprise ou une douleur ; en pause si le sport est déconseillé
  const j = +S.profile.jours || 3, r = Math.min(1, weekGoal(off) / j), slow = r < 1 || (off === 0 && careSlow()), stop = off === 0 && careSlow() && g.sport !== 'all' && !!sportRisk(g.sport), tg = !slow ? g.target : g.type === 'km' || g.type === 'minutes' ? Math.max(1, Math.round(g.target * r)) : Math.min(g.target, weekGoal(off));
  return { v, tg, slow, stop, p: stop ? 0 : clamp(v / tg, 0, 1) };
}
function profilRaw(court) {
  const first = S.sessions.length ? monday(parseD(S.sessions.map(x => x.date).sort()[0])) : new Date(), P = S.profile, rate = (() => { let ok = 0, n = 0; for (let w = 1; w <= 8; w++) { if (weekStats(-w).a < first) break; S.goals.forEach(g => { n++; if (goalProgress(g, -w).p >= 1) ok++; }); } return n ? Math.round(ok / n * 100) + '<small>%</small>' : '—'; })();
  const missed = penMissed();
  let h = `${objSpot('gourde', 'os-t os-pf')}<h1 class="vt">Moi</h1><div class="card"><div class="row"><button class="pf-av" onclick="photoSheet()" aria-label="${P.photo ? 'Changer ma photo' : 'Ajouter ma photo'}">${avatarHtml(64)}<span class="pf-cam">${P.photo ? ic('edit') : '+'}</span></button><div style="flex:1"><b style="font-size:17px">${esc(P.prenom || 'Toi')}</b><div class="mu small">${P.age ? P.age + ' ans · ' : ''}${OBJ[P.obj]} · ${+P.jours || '?'} séances/sem.</div></div><button class="btn sm" onclick="editProfile()">${ic('edit')}</button></div>
    <div class="grid3" style="margin-top:12px"><div class="kpi"><div class="l">Séances</div><div class="v">${sessTot(S.sessions).n}</div></div><div class="kpi"><div class="l">Temps total</div><div class="v" style="font-size:19px">${hmin(sessTot(S.sessions).min) || '0 min'}</div></div><div class="kpi"><div class="l">Objectifs tenus</div><div class="v">${rate}</div></div></div>
    <p class="mu small" style="margin:10px 0 0" onclick="kcalInfo()">🔥 Dépense totale estimée : <b style="color:var(--tx)">${kcTxt(S.sessions.reduce((a, x) => a + kc(x), 0))}</b> · ce mois-ci ${kcTxt(S.sessions.filter(x => x.date.startsWith(today().slice(0, 7))).reduce((a, x) => a + kc(x), 0))} <span style="color:var(--acT2)">ⓘ</span></p></div>`;
  const prt = S.profile.pratique || [];
  h += '<!--§moi-->' + `<h3 class="sec">Mes sports pratiqués <a onclick="sportsPicker()">Modifier</a></h3><div class="card">${prt.length ? `<div class="chips" style="flex-wrap:wrap">${prt.map(k => `<button class="chip on" onclick="openSpec('${k}')">${SPEC[k].ic} ${SPEC[k].nom}</button>`).join('')}</div>` : '<p class="mu small" style="margin:0">Ajoute ton sport pour recevoir une préparation spécifique.</p>'}</div>
    <h3 class="sec">Ma semaine</h3><div class="card"><p class="mu small" style="margin-top:0">Indique tes jours indisponibles ou chargés : les séances sont réparties automatiquement.</p><div class="grid2"><button class="btn" onclick="openPlanner(0)">📅 Cette semaine</button><button class="btn" onclick="openPlanner(1)">📅 Semaine prochaine</button></div></div>`;
  h += '<!--§theme-->' + themeCard() + '<!--§motiv-->' + `<h3 class="sec">Motivation</h3><div class="card"><label class="row" style="gap:12px;cursor:pointer"><span class="em" style="font-size:26px">🛡️</span><span style="flex:1"><b>Bannières Bogatyr</b><span class="mu small" style="display:block">Proverbes, mots et légendes du jour ; écran « Au combat ! » au départ de séance, records et victoire</span></span><input type="checkbox" role="switch" ${S.manga === false ? '' : 'checked'} onchange="S.manga=this.checked;save();toast(this.checked?'💥 Bannières activées':'Bannières désactivées')"></label>
    <label class="row" style="gap:12px;cursor:pointer;margin-top:12px"><span class="em" style="font-size:26px">🖼️</span><span style="flex:1"><b>Grande affiche sur l’accueil</b><span class="mu small" style="display:block">Sinon, une fine bande avec le proverbe du jour (plus sobre)</span></span><input type="checkbox" role="switch" ${S.posterBig ? 'checked' : ''} onchange="S.posterBig=this.checked;save()"></label></div>`;
  h += '<!--§succes-->' + (court ? '' : badgesSectionV2()) + `<div class="grid2" style="margin-top:10px"><button class="btn" onclick="monthReport()">📸 Bilan du mois</button><button class="btn" onclick="shareApp()">📤 Partager l’appli</button></div>`;
  h += '<!--§entr-->' + `<h3 class="sec">Entraînement</h3><div class="grid3"><button class="btn" onclick="eventForm()">🎯 Objectif</button><button class="btn" onclick="painForm()">🩹 Douleurs</button><button class="btn" onclick="openCoach()">❤️ Zones</button></div>${eventCard()}${painNote()}` + nutritionCard();
  h += '<!--§affich-->' + `<h3 class="sec">Affichage & séance</h3><div class="card">${[['voice', '🔊 Annonces vocales pendant la séance (repos, départ)'], ['big', '🔠 Grand affichage en séance (mode salle)'], ['calm', '🌿 Réduire les animations'], ['imgOrig', '🖼️ Photos d’exercices en couleurs d’origine'], ['rirMode', '🎯 Noter l’effort en RIR / RPE (confirmés)']].map(([k, l]) => `<label class="row tgl"><span style="flex:1">${l}</span><input type="checkbox" ${S[k] ? 'checked' : ''} onchange="S.${k}=this.checked;save();render()"></label>`).join('')}
    <label class="row tgl"><span style="flex:1">🌱 Mode débutant <small class="mu">Démarrer, Outils et Suivi réduits à l’essentiel, « Pour toi » ouvert, « Trop dur ? » et lexique en séance</small></span><input type="checkbox" ${S.easy ? 'checked' : ''} onchange="easyTog(this.checked)"></label>
    <div class="row tgl" style="cursor:pointer" onclick="cycleSheet()"><span style="flex:1">🌸 Suivi du cycle menstruel (facultatif)</span><span class="mu small">${S.cycle ? 'activé ›' : 'désactivé ›'}</span></div>
    <label class="row tgl"><span style="flex:1">☀️ Écran toujours allumé pendant les séances et les tests</span><input type="checkbox" ${S.noAwake ? '' : 'checked'} onchange="S.noAwake=!this.checked;save();if(S.noAwake)awakeOff()"></label>
    <label class="row tgl"><span style="flex:1">☀️ Écran toujours allumé dès que l’appli est ouverte <small class="mu">(consomme un peu plus de batterie)</small></span><input type="checkbox" ${S.awakeAll ? 'checked' : ''} onchange="S.awakeAll=this.checked;save();S.awakeAll?awakeOn():awakeOff()"></label></div>`;
  if (typeof vaSettingsHtml === 'function') h += vaSettingsHtml();
  { const nI = S.sessions.filter(x => x.ext).length; h += '<!--§connex-->' + `<h3 class="sec">Connexions</h3>${stravaCard()}<div style="height:8px"></div>` + liRow('⌚', 'Garmin et import de fichiers', nI ? `${nI} activité${nI > 1 ? 's' : ''} importée${nI > 1 ? 's' : ''}` : 'Fichiers .fit, .gpx, .tcx ou archive complète', 'openConnect()'); }
  h += '<!--§sante-->' + healthSection() + (typeof jbSettingsRow === 'function' ? jbSettingsRow() : '') + '<!--§corps-->' + bodySection() + '<!--§duo-->' + partnersHtml() + '<!--§rappels-->' + remindSection();
  h += '<!--§goals-->' + `<h3 class="sec">Objectifs de la semaine <a onclick="goalForm()">+ Ajouter</a></h3>`;
  h += S.goals.map(g => { const r = goalProgress(g); return `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(g.titre)}</b><span><button class="btn sm ghost" onclick="goalForm('${g.id}')" aria-label="Modifier">✏️</button><button class="btn sm ghost" onclick="S.goals=S.goals.filter(x=>x.id!=='${g.id}');save();render()" aria-label="Supprimer">${ic('trash')}</button></span></div>
    <div class="pbar" style="margin:10px 0 6px"><i style="width:${r.p * 100}%"></i></div><div class="row" style="justify-content:space-between"><span class="mu small">${g.type === 'km' ? r.v.toFixed(1) : Math.round(r.v)} / ${r.tg} ${g.type === 'km' ? 'km' : g.type === 'minutes' ? 'min' : 'séances'}</span>${r.p >= 1 ? '<span class="pill ok">Réussi ✓</span>' : r.stop ? '<span class="pill">En pause pendant ta reprise</span>' : r.slow ? '<span class="pill">Rythme adapté, sans pénalité</span>' : `<span class="pill dan">Pénalité : ${esc(g.penalite || '—')}</span>`}</div></div>`; }).join('') || '<div class="card empty">Aucun objectif.</div>';
  h += penCard(missed);
  h += '<!--§tests-->' + `<h3 class="sec">Tests de capacités</h3><button class="btn w" style="margin-bottom:8px" onclick="knownStats()">✍️ Entrer mes chiffres connus (FTP, VMA, 1RM, chronos…)</button>${testEvo()}${tmodSection()}${retestDue() ? '<div class="tip" style="margin-bottom:8px">🧪 Ton dernier test date de plus de 6 semaines : refais-le pour mesurer tes progrès.</div>' : ''}${S.tests.length ? S.tests.map((t, i) => `<button class="li" onclick="showTest(${i})"><span class="em">🧪</span><span class="t"><b>${lvTxt(t) || 'Test'}${t.avg != null ? ' · ' + fr(+t.avg, 1) + '/5' : ''}</b><small>${fmtDate(t.date, { day: 'numeric', month: 'long', year: 'numeric' })}</small></span>${ic('right')}</button>`).reverse().join('') : ''}<button class="btn w" style="margin-top:8px" onclick="startTest()">${ic('test')}${S.tests.length ? 'Refaire le test (conseillé toutes les 6 semaines)' : 'Faire le test'}</button>`;
  h += '<!--§data-->' + `<button class="btn w" style="min-height:56px;flex-direction:column;gap:2px" onclick="exportData()"><b>💾 Tout sauvegarder (un seul fichier)</b><small style="font-weight:500;opacity:.85">Toutes les séances, programmes, tests, pesées, photos, tracés GPS, réglages · chiffrement par mot de passe possible</small></button><label class="btn w" style="cursor:pointer;margin:8px 0 14px">⬆️ Restaurer une sauvegarde<input type="file" accept=".json,application/json" hidden onchange="importData(this.files[0])"></label><button class="li" onclick="pdfSheet()"><span class="em">📄</span><span class="t"><b>Bilan mensuel en PDF</b><small>Un résumé lisible d’un mois (ce n’est pas une sauvegarde)</small></span>${ic('right')}</button><div class="card"><p class="mu small" style="margin-top:0">Tes données restent sur cet appareil (<a onclick="privacySheet()">en savoir plus</a>). Sauvegarde-les dans Fichiers, iCloud Drive ou par AirDrop (photos incluses). Dernière sauvegarde fichier : <b>${S.lastBackup ? fmtDate(S.lastBackup, { day: 'numeric', month: 'long' }) : 'jamais'}</b>.</p><div id="svSt" style="margin:-2px 0 10px"></div><div class="grid2" style="margin-bottom:8px"><button class="btn" onclick="qrSendSheet()">📤 Envoyer (QR)</button><button class="btn" onclick="qrRecvSheet()">📥 Recevoir (QR)</button></div>
    <button class="btn ghost w" style="margin-top:8px" onclick="privacySheet()">🔒 Confidentialité et accords</button></div><!--§datend--><button class="btn dan w" style="margin-top:16px" onclick="wipeAll()">🗑️ Supprimer toutes mes données (téléphone + serveur)</button>
    ${S.adminKey ? '<button class="btn w sm" style="margin-top:14px" onclick="statsAdmin()">📊 Tableau de bord (admin)</button>' : ''}<p class="mu tiny" style="text-align:center;margin:18px 0"><span onclick="window.ADM_T=(window.ADM_T||0)+1;if(ADM_T>=5){ADM_T=0;statsAdmin()}">Bogatyr v${APP_VERSION}</span> · données sur ton téléphone, rien n’est envoyé sans ton accord · <a onclick="privacySheet()">confidentialité</a> · <a href="mentions-legales.html" target="_blank" style="color:inherit">mentions légales</a><br>Photos d’exercices : free-exercise-db (domaine public) · Planche anatomique : react-body-highlighter (MIT, © GV79)</p>`;
  return h;
}
function editProfile() {
  const P = S.profile;
  sheet(`<h2>Mon profil</h2><div class="grid2"><label class="f">Prénom<input class="in" id="pP" value="${esc(P.prenom)}"></label>${birthInput('pA')}</div>
    <label class="f">Objectif<select class="in" id="pO">${Object.entries(OBJ).map(([k, v]) => `<option value="${k}" ${P.obj === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="f">Séances visées par semaine<input class="in" type="number" min="1" max="7" id="pJ" value="${P.jours}"></label>
    <label class="f">Temps par séance (échauffement compris)<select class="in" id="pMin"><option value="">Pas de préférence</option>${[30, 45, 60, 75, 90].map(n => `<option value="${n}" ${+P.min === n ? 'selected' : ''}>${n} min</option>`).join('')}</select></label>
    <button class="btn pri w" style="margin-top:14px" onclick="if(!birthRead('pA'))return;Object.assign(S.profile,{prenom:$('#pP').value.trim(),obj:$('#pO').value,jours:clamp(+$('#pJ').value||3,1,7),min:+$('#pMin').value||undefined});save();closeSheet();render()">Enregistrer</button>`);
}
function goalForm(id) {
  const g = id ? S.goals.find(x => x.id === id) : null, o = (v, cur, lab) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${lab}</option>`;
  sheet(`<h2>${g ? 'Modifier l’objectif' : 'Nouvel objectif hebdo'}</h2><label class="f">Type<select class="in" id="gT">${o('seances', g && g.type, 'Nombre de séances')}${o('km', g && g.type, 'Kilomètres')}${o('minutes', g && g.type, 'Minutes d’activité')}</select></label>
    <label class="f">Sport<select class="in" id="gS">${o('all', g ? g.sport : 'all', 'Tous les sports')}${Object.keys(SPORTS).map(k => o(k, g && g.sport, SPORTS[k].nom)).join('')}</select></label>
    <label class="f">Cible par semaine<input class="in" type="text" inputmode="decimal" id="gV" value="${g ? String(g.target).replace('.', ',') : 3}"></label>
    <label class="f">Pénalité si raté<input class="in" id="gP" maxlength="60" value="${g ? esc(g.penalite === '—' ? '' : g.penalite || '') : '1 séance bonus'}" placeholder="Ex. : 50 burpees"></label>${penChips(g ? g.penalite : '1 séance bonus')}
    <p class="mu tiny" style="margin:6px 2px 0">Écris la tienne si tu veux (« 30 tractions », « 10 min de corde »…) : l’appli la lance comme une séance quand c’est possible.</p>
    <button class="btn pri w" style="margin-top:14px" onclick="goalAdd(${g ? `'${g.id}'` : ''})">${g ? 'Enregistrer' : 'Ajouter'}</button>`);
}
function goalAdd(id) {
  const t = $('#gT').value, sp = $('#gS').value, v = +String($('#gV').value).replace(',', '.');
  if (!(v > 0) || v > (t === 'km' ? 2000 : t === 'minutes' ? 5000 : 21)) return toast(t === 'seances' ? 'Entre 1 et 21 séances par semaine' : 'Cible invalide');
  const o = { type: t, sport: sp, target: v, penalite: $('#gP').value.trim().slice(0, 60) || '—', titre: `${String(v).replace('.', ',')} ${t === 'km' ? 'km' : t === 'minutes' ? 'min' : v > 1 ? 'séances' : 'séance'}${sp === 'all' ? '' : ' de ' + SPORTS[sp].nom.toLowerCase()} par semaine` };
  const g = id && S.goals.find(x => x.id === id); if (g) Object.assign(g, o); else S.goals.push({ id: uid(), ...o }); save(); closeSheet(); render(); toast(g ? '✅ Objectif modifié' : '✅ Objectif ajouté');
}
function bodySection() {
  const B = [...S.body].sort((a, b) => a.date.localeCompare(b.date)), keys = Object.keys(MES).filter(k => B.some(b => b[k] != null && b[k] !== ''));
  if (!keys.includes(bodyM)) bodyM = keys[0] || 'poids';
  let h = `<h3 class="sec" id="corps">Corps & mensurations <a onclick="bodyForm()">+ Mesure</a></h3>` + mesLine();
  if (!B.length) return h + `<div class="card empty"><div class="e">⚖️</div>Note ton poids et tes mensurations (et des photos) pour suivre ta transformation.<br><button class="btn pri" style="margin-top:12px" onclick="bodyForm()">${ic('plus')}Première mesure</button></div>`;
  const first = B.find(b => b[bodyM] != null && b[bodyM] !== ''), last = [...B].reverse().find(b => b[bodyM] != null && b[bodyM] !== ''), d = last && first ? last[bodyM] - first[bodyM] : 0;
  const P = S.profile, imc = last && last.poids && P.taille ? last.poids / (P.taille / 100) ** 2 : 0;
  h += `<div class="card"><div class="chips" style="margin-bottom:10px">${keys.map(k => `<button class="chip ${k === bodyM ? 'on' : ''}" onclick="bodyM='${k}';render()">${MES[k][0]}</button>`).join('')}</div>
    <div class="grid3"><div class="kpi"><div class="l">Actuel</div><div class="v">${last ? String(last[bodyM]).replace('.', ',') : '—'}<small> ${MES[bodyM][1]}</small></div></div>
    <div class="kpi"><div class="l">Évolution</div><div class="v" style="color:${d <= 0 ? 'var(--acT2)' : '#fbbf24'}">${d > 0 ? '+' : ''}${fr(d, 1)}<small> ${MES[bodyM][1]}</small></div></div>
    <div class="kpi"><div class="l">${imc ? 'IMC' : 'Mesures'}</div><div class="v">${imc ? fr(imc, 1) : B.length}</div></div></div>
    <canvas class="ch" id="bodyChart" height="180" style="margin-top:10px"></canvas></div>`;
  const ph = B.filter(b => b.photo);
  h += `<div class="card"><div class="row" style="justify-content:space-between"><b>📸 Photos de progression</b><span class="row" style="gap:6px"><button class="btn sm" onclick="photoMonthSheet()">📸 Photo du mois</button>${ph.length >= 2 ? `<button class="btn sm" onclick="overlayForm('${(ph.at(-1).pose || 'face')}')">Avant / après</button>` : ''}</span></div>
    ${ph.length ? `<div class="thumbs">${ph.slice(-8).reverse().map(b => `<button class="th" onclick="viewPhoto('${b.id}')"><img data-ph="${b.photo}" alt=""><span>${fmtDate(b.date, { day: 'numeric', month: 'short' })}</span></button>`).join('')}</div>` : '<p class="mu small">Ajoute une photo à tes mesures (même pose, même lumière) pour comparer.</p>'}</div>`;
  h += [...B].reverse().slice(0, 6).map(b => `<div class="li" style="cursor:default"><span class="em">⚖️</span><span class="t"><b>${fmtDate(b.date, { day: 'numeric', month: 'long', year: 'numeric' })}</b><small>${Object.keys(MES).filter(k => b[k] != null && b[k] !== '').map(k => `${MES[k][0]} ${String(b[k]).replace('.', ',')} ${MES[k][1]}`).join(' · ')}${b.photo ? ' · 📸' : ''}</small></span><button class="btn sm ghost" onclick="ask('Supprimer cette mesure ?').then(o=>{if(o){delPhoto('${b.photo || ''}');S.body=S.body.filter(x=>x.id!=='${b.id}');save();render()}})">${ic('trash')}</button></div>`).join('');
  h += mesMonthly();
  return h;
}
function bodyForm() {
  const last = [...S.body].sort((a, b) => a.date.localeCompare(b.date)).at(-1) || {};
  sheet(`<h2>Nouvelle mesure</h2><p class="mu small">Mesure-toi le matin, à jeun, dans les mêmes conditions. Tout est facultatif sauf la date.</p>
    <label class="f">Date<input class="in" type="date" max="${today()}" id="bD" value="${today()}"></label>
    <div class="grid2">${Object.entries(MES).map(([k, [n, u]]) => `<label class="f">${n} (${u})<input class="in" type="number" step="0.1" inputmode="decimal" id="b_${k}" placeholder="${last[k] != null ? String(last[k]).replace('.', ',') : ''}"></label>`).join('')}</div>
    <label class="btn w" style="margin-top:14px;cursor:pointer">📸 Ajouter une photo<input type="file" accept="image/*" hidden onchange="pickPhoto(this.files[0])"></label><div id="bPh" class="mu small" style="text-align:center;margin-top:6px"></div>
    <button class="btn pri w" style="margin-top:12px" onclick="bodySave()">${ic('check')}Enregistrer</button>`);
}
async function pickPhoto(f) {
  if (!f) return; try {
    const url = URL.createObjectURL(f), img = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = url; });
    const k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    pendingPhoto = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); $('#bPh').innerHTML = `<img src="${URL.createObjectURL(pendingPhoto)}" style="max-height:140px;border-radius:12px;margin-top:6px">`;
  } catch (e) { toast('Photo illisible'); }
}
async function bodySave() {
  const b = { id: uid(), date: $('#bD').value || today() }; let any = false, err = '';
  if (b.date > today()) return toast('La date ne peut pas être dans le futur');
  Object.keys(MES).forEach(k => { const r = bodyNum(k, $('#b_' + k).value); if (r.err) err = err || r.err; else if (r.v !== '') { b[k] = r.v; any = true; } });
  if (err) return toast(err, 3500);
  if (b.poids && S.profile.taille) { const bad = bodyCheck(S.profile.taille, b.poids); if (bad) return toast(bad, 4000); }
  if (b.poids && !(await bodyJump(b.poids, b.date))) return;
  if (!any && !pendingPhoto) return toast('Indique au moins une mesure ou une photo');
  if (pendingPhoto) { b.photo = 'ph_' + b.id; await idbPut(b.photo, pendingPhoto); pendingPhoto = null; }
  if (b.poids && !(S.body || []).some(x => x.poids && x.date > b.date)) S.profile.poids = b.poids; // une pesée antidatée ne remplace pas le poids actuel
  S.body.push(b); save(); closeSheet(); lastKey = ''; render(); toast('Mesure enregistrée ✅'); haptic(15);
}
// photos : IndexedDB (trop lourdes pour le stockage simple)
function idb() { return new Promise((r, j) => { const q = indexedDB.open('apexfit', 1); q.onupgradeneeded = () => q.result.createObjectStore('ph'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); }); }
async function idbPut(k, v) { const d = await idb(); return new Promise((r, j) => { const t = d.transaction('ph', 'readwrite'); t.objectStore('ph').put(v, k); t.oncomplete = r; t.onerror = () => j(t.error); }); }
async function idbGet(k) { const d = await idb(); return new Promise(r => { const q = d.transaction('ph').objectStore('ph').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); }
function delPhoto(k) { if (!k) return; idb().then(d => d.transaction('ph', 'readwrite').objectStore('ph').delete(k)).catch(() => {}); }
async function photoURL(k) { if (urlCache[k]) return urlCache[k]; const b = await idbGet(k); return b ? (urlCache[k] = URL.createObjectURL(b)) : ''; }
async function viewPhoto(id) { const b = S.body.find(x => x.id === id); sheet(`<h2>${fmtDate(b.date, { day: 'numeric', month: 'long', year: 'numeric' })}</h2><img src="${await photoURL(b.photo)}" style="width:100%;border-radius:16px;margin-top:8px"><p class="mu small">${Object.keys(MES).filter(k => b[k] != null).map(k => `${MES[k][0]} ${String(b[k]).replace('.', ',')} ${MES[k][1]}`).join(' · ')}</p>`); }
async function compareForm(i0, i1) {
  const ph = [...S.body].filter(b => b.photo).sort((a, b) => a.date.localeCompare(b.date)); const A = ph[i0 ?? 0], B = ph[i1 ?? ph.length - 1];
  const opt = sel => ph.map((b, i) => `<option value="${i}" ${b === sel ? 'selected' : ''}>${fmtDate(b.date, { day: 'numeric', month: 'short', year: '2-digit' })}</option>`).join('');
  const dw = A.poids && B.poids ? B.poids - A.poids : null;
  sheet(`<h2>Avant / après</h2><div class="grid2"><select class="in" id="cA" onchange="compareForm(+this.value,+$('#cB').value)">${opt(A)}</select><select class="in" id="cB" onchange="compareForm(+$('#cA').value,+this.value)">${opt(B)}</select></div>
    <div class="cmp" id="cmp"><img src="${await photoURL(B.photo)}"><img id="cmpA" src="${await photoURL(A.photo)}" style="clip-path:inset(0 50% 0 0)"><div class="cmpBar" id="cmpBar"></div>
    <span class="cmpL">Avant</span><span class="cmpR">Après</span></div><input type="range" min="0" max="100" value="50" oninput="$('#cmpA').style.clipPath='inset(0 '+(100-this.value)+'% 0 0)';$('#cmpBar').style.left=this.value+'%'">
    ${dw != null ? `<p class="small" style="text-align:center">Poids : <b>${String(A.poids).replace('.', ',')} → ${String(B.poids).replace('.', ',')} kg</b> (${dw > 0 ? '+' : ''}${fr(dw, 1)} kg) en ${Math.round((parseD(B.date) - parseD(A.date)) / 864e5)} jours</p>` : ''}`);
}
function remindSection() {
  const R0 = S.remind;
  return `<h3 class="sec">Rappels de séance</h3><div class="card"><p class="mu small" style="margin-top:0">${R0 ? `Jours : <b style="color:var(--tx)">${R0.days.map(d => JOURS[d]).join(', ')}</b> à <b style="color:var(--tx)">${R0.time}</b>` : 'Choisis tes jours et ton heure d’entraînement : l’appli les ajoute à ton calendrier avec une alerte.'}</p>
    <button class="btn w ${R0 ? '' : 'pri'}" onclick="remindForm()">🔔 ${R0 ? 'Modifier les rappels' : 'Programmer mes rappels'}</button></div>`;
}
function remindForm() {
  const R0 = S.remind || { days: defaultDays(), time: '18:30', alert: 15 };
  sheet(`<h2>Rappels de séance</h2><p class="mu small">Les rappels sont ajoutés au <b>calendrier de ton téléphone</b> : tu reçois une alerte même appli fermée.</p>
    <label class="f">Jours d’entraînement</label><div class="chips" style="flex-wrap:wrap" id="rD">${JOURS.map((j, i) => `<button class="chip ${R0.days.includes(i) ? 'on' : ''}" data-d="${i}" onclick="this.classList.toggle('on')">${j}</button>`).join('')}</div>
    <div class="grid2"><label class="f">Heure<input class="in" type="time" id="rT" value="${R0.time}"></label><label class="f">Alerte<select class="in" id="rA">${[[0, 'À l’heure'], [15, '15 min avant'], [30, '30 min avant'], [60, '1 h avant']].map(([v, l]) => `<option value="${v}" ${R0.alert === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <button class="btn pri w" style="margin-top:14px" onclick="remindSave()">📅 Ajouter à mon calendrier</button>
    ${S.remind ? `<button class="btn dan w" style="margin-top:8px" onclick="S.remind=null;save();closeSheet();render();toast('Rappels désactivés dans l’appli (supprime aussi l’événement du calendrier)')">Désactiver les rappels</button>` : ''}
    <p class="mu tiny" style="margin-top:10px">Sur iPhone : touche le fichier téléchargé puis « Ajouter tout ». Pour changer d’horaire, supprime l’ancien événement « Bogatyr » de ton calendrier.</p>`);
}
function remindSave() {
  const days = $$('#rD .chip.on').map(b => +b.dataset.d).sort(); if (!days.length) return toast('Choisis au moins un jour');
  S.remind = { days, time: $('#rT').value || '18:30', alert: +$('#rA').value }; save();
  const [hh, mm] = S.remind.time.split(':').map(Number), d = new Date(); d.setHours(hh, mm, 0, 0);
  while (!days.includes((d.getDay() + 6) % 7) || d < new Date()) d.setDate(d.getDate() + 1);
  const f = x => `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`, now = new Date();
  const p = S.prog && PROGRAMS.find(x => x.id === S.prog.id);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bogatyr//FR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:apexfit-rappel-${uid()}@apexfit`, `DTSTAMP:${f(now)}`, `DTSTART:${f(d)}`, 'DURATION:PT1H',
    `RRULE:FREQ=WEEKLY;BYDAY=${days.map(i => ICSD[i]).join(',')}`, `SUMMARY:💪 Séance Bogatyr${p ? ' — ' + p.nom : ''}`, `DESCRIPTION:Ouvre Bogatyr pour démarrer ta séance : ${location.href.split('#')[0]}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:C’est l’heure de ta séance Bogatyr 💪', `TRIGGER:-PT${S.remind.alert}M`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'bogatyr-rappels.ics'; document.body.appendChild(a); a.click(); a.remove();
  closeSheet(); lastKey = ''; render(); toast('📅 Fichier calendrier créé : ouvre-le pour ajouter les rappels', 4500);
}

/* ---------- photo de profil : recadrée en carré 320 px, compressée en JPEG, gardée sur le téléphone (jamais envoyée au serveur des amis) ---------- */
function avatarHtml(px) {
  const ph = S.profile && S.profile.photo;
  return ph ? `<img class="av-img" src="${ph}" alt="Ma photo" width="${px}" height="${px}" style="width:${px}px;height:${px}px">` : `<span class="av-emo" style="width:${px}px;height:${px}px;font-size:${Math.round(px * .5)}px">👤</span>`;
}
function photoSheet() {
  const has = !!S.profile.photo;
  sheet(`<h2>📸 Ma photo</h2><p class="mu small" style="margin-top:-4px">Elle reste sur ce téléphone et dans tes sauvegardes chiffrées. Elle n’est jamais montrée à tes amis.</p>
    <div style="display:flex;justify-content:center;margin:14px 0">${avatarHtml(132)}</div>
    <input type="file" id="phIn" accept="image/*" hidden onchange="photoPick(this)">
    <button class="btn pri w" onclick="$('#phIn').click()">🖼️ ${has ? 'Choisir une autre photo' : 'Choisir une photo'}</button>
    ${has ? '<button class="btn w dan" style="margin-top:8px" onclick="photoDel()">Retirer ma photo</button>' : ''}`);
}
function photoPick(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  if (!/^image\//.test(f.type) && !/\.(jpe?g|png|heic|webp)$/i.test(f.name)) { toast('Ce fichier n’est pas une image'); return; }
  const url = URL.createObjectURL(f), im = new Image();
  im.onload = () => {
    try {
      const N = 320, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
      const side = Math.min(im.naturalWidth, im.naturalHeight), sx = (im.naturalWidth - side) / 2, sy = Math.max(0, (im.naturalHeight - side) * .35); // un peu plus haut que le centre : le visage
      x.drawImage(im, sx, sy, side, side, 0, 0, N, N);
      S.profile.photo = c.toDataURL('image/jpeg', .82); save(); haptic(12); toast('📸 Photo ajoutée'); closeSheet(); render();
    } catch (e) { toast('Impossible de lire cette photo'); }
    URL.revokeObjectURL(url);
  };
  im.onerror = () => { URL.revokeObjectURL(url); toast('Format de photo non pris en charge : essaie une capture d’écran ou un JPEG'); };
  im.src = url;
}
function photoDel() { delete S.profile.photo; save(); closeSheet(); render(); toast('Photo retirée'); }
// v17.4 : le niveau déclaré à l'inscription évolue — proposé (jamais imposé) quand l'historique montre une pratique régulière
const LVL_ORD = ['debut', 'peu', 'regulier', 'athlete'];
function lvlUpNext() {
  const cur = (S.profile || {}).start; if (!cur || cur === 'athlete') return null; if (S.lvlAsk && Date.now() - S.lvlAsk < 30 * 864e5) return null;
  const wk = n => { const W = Array(n).fill(0); (S.sessions || []).forEach(s => { const a = daysSince(s.date); if (a >= 0 && a < n * 7) W[Math.floor(a / 7)]++; }); return W; };
  const W8 = wk(8), W12 = wk(12), nxt = LVL_ORD[LVL_ORD.indexOf(cur) + 1];
  const ok = cur === 'debut' ? W8.filter(x => x >= 1).length >= 6 : cur === 'peu' ? W8.filter(x => x >= 2).length >= 6 : W12.filter(x => x >= 4).length >= 10;
  return ok ? { cur, nxt, txt: cur === 'regulier' ? '4 séances ou plus presque chaque semaine depuis 3 mois' : cur === 'peu' ? '2 séances ou plus presque chaque semaine depuis 2 mois' : 'au moins une séance presque chaque semaine depuis 2 mois' } : null;
}
function lvlUpCard() {
  const u = lvlUpNext(); if (!u) return '';
  return `<div class="card" style="border-color:var(--ac)"><b>📈 Tu as progressé</b><div class="small" style="margin-top:4px;line-height:1.5">${u.txt}. Passer au niveau « ${STARTS[u.nxt][1]} » ? Tes programmes et ton budget articulaire s’adapteront.</div>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="lvlUp('${u.nxt}')">Oui, je change</button><button class="btn ghost" onclick="S.lvlAsk=Date.now();save();render()">Plus tard</button></div></div>`;
}
function lvlUp(k) { const old = S.profile.start; S.profile.start = k; S.lvlAsk = Date.now(); S.pbLvlAsk = 0; (S.lvlLog = S.lvlLog || []).push({ t: Date.now(), de: old, a: k }); save(); render(); toast(`✓ Niveau : ${STARTS[k][1]}`); }

// v17.8 : ton programme personnalisé suit ton niveau (proposé, jamais imposé) — la répartition des séances reste la même
function pbLvlCard() {
  const A = S.pb && S.pb.A; if (!A || !A.lvl || typeof userLvl !== 'function') return ''; const ul = userLvl();
  if (ul <= A.lvl || (S.pbLvlAsk && Date.now() - S.pbLvlAsk < 21 * 864e5)) return '';
  return `<div class="card" style="border-color:var(--ac)"><b>🏗️ Ton programme peut suivre ton niveau</b><div class="small" style="margin-top:4px;line-height:1.5">Il a été créé au niveau ${NIV[A.lvl].toLowerCase()} ; tu es maintenant ${NIV[ul].toLowerCase()}. Mettre à jour : un peu plus de séries sur les mouvements de base et un volume par muscle adapté. Tes jours et tes séances restent les mêmes.</div>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="pbLvlUp()">Mettre à jour</button><button class="btn ghost" onclick="S.pbLvlAsk=Date.now();save();render()">Plus tard</button></div></div>`;
}
function pbLvlUp() {
  const A = S.pb.A, old = A.lvl, n = (A.days || []).length; if (A.split === 'auto' || !A.split) A.split = pbAuto(n, old); // on garde la même répartition (haut/bas, corps entier…)
  A.lvl = userLvl(); (S.lvlLog = S.lvlLog || []).push({ t: Date.now(), prog: 1, de: old, a: A.lvl }); S.pbLvlAsk = Date.now(); save(); render(); toast(`✓ Programme mis à jour : niveau ${NIV[A.lvl].toLowerCase()}`);
}
