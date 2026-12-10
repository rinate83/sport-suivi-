// =====================================================================
// Bogatyr v6.5 : création du profil à la première ouverture (identité, niveau, objectif, matériel, sports)
// + profil santé : antécédents (blessures, opérations) datés et conditions médicales.
// Chaque antécédent devient un niveau de protection par zone, recalculé selon le temps écoulé :
//  strict (exercices de la zone retirés) → prudence (pas d’impact, pas de charge maximale) → vigilance (échauffement ciblé).
// Le test de capacités, les programmes, la séance du jour, les alternatives et la bibliothèque en tiennent compte.
// =====================================================================
const H_TYPES = { operation: ['🔪', 'Opération'], ligament: ['🦵', 'Rupture de ligament'], entorse: ['🦶', 'Entorse'], fracture: ['🦴', 'Fracture'], tendinite: ['🔥', 'Tendinite'], luxation: ['💥', 'Luxation'],
  hernie: ['🧍', 'Hernie discale / sciatique'], lombalgie: ['🪑', 'Lombalgie (mal de dos)'], dechirure: ['⚡', 'Déchirure / claquage musculaire'], cesarienne: ['🤱', 'Césarienne'], arthrose: ['🦿', 'Arthrose'], autre: ['📝', 'Autre'] };
const H_STATUS = { reeduc: 'En rééducation / pas encore guéri', gene: 'Guéri mais encore gêné parfois', gueri: 'Guéri, plus aucune gêne' };
const H_CONDS = { cardiaque: ['❤️', 'Problème cardiaque'], hypertension: ['🩸', 'Hypertension'], asthme: ['🫁', 'Asthme'], diabete: ['🍬', 'Diabète'], enceinte: ['🤰', 'Enceinte'], osteoporose: ['🦴', 'Ostéoporose'], vertiges: ['💫', 'Vertiges / malaises'], surpoids: ['⚖️', 'Surpoids important (articulations à ménager)'] };
// exercices à risque quand une zone est « en prudence » (impact, charge maximale, amplitude extrême)
const PRUD_RE = { genou: /saut|jump|bond|pistol|box|burpee|sprint|skipping|plyo|fente sautée|cosaque|squat profond|chaise au mur unipodale|course|corde/, cheville: /saut|jump|bond|corde|skipping|sprint|box|burpee|course|pas chassés|plyo/,
  hanche: /saut|grand écart|cosaque|pigeon|kick|sprint|fente sautée/, dos: /soulevé de terre(?! roumain haltères)|good morning|swing|rowing barre|sit-up|crunch|relevés|torsion|rotation|russian|hyperextension|squat barre|jefferson|zercher|arraché|épaulé|jeté/,
  epaule: /développé militaire|derrière la nuque|push press|arraché|épaulé|jeté|dips|lestée|muscle-up|kipping|équilibre sur les mains|handstand|pompes en équilibre|pull-over|lancer|slam/, coude: /barre au front|dips|skull|extension triceps allongé|lestée|muscle-up/,
  poignet: /pompes sur les poings|planche commando|burpee|équilibre sur les mains|handstand|ours|mountain|arraché|épaulé|front squat|clean/, cou: /pont de lutte|nuque|shrug|tirage menton/, ventre: /crunch|sit-up|relevé|roue|v-up|jackknife|portefeuille|dragon|hollow|saut|jump|burpee|soulevé/ };
const MS = 30.44 * 864e5, monthsSince = ym => ym ? Math.max(0, (Date.now() - new Date(ym + '-15').getTime()) / MS) : 999;
// niveau de protection d’une zone pour un antécédent : 3 = strict, 2 = prudence, 1 = vigilance, 0 = rien
function hLevel(h) {
  const m = monthsSince(h.date), op = h.type === 'operation' || h.type === 'ligament', big = op || h.type === 'fracture' || h.type === 'luxation' || h.type === 'hernie' || h.type === 'cesarienne';
  if (h.status === 'reeduc') return 3;
  const strictUntil = op ? 6 : big ? 3 : h.type === 'entorse' || h.type === 'dechirure' ? 1.5 : 1, prudUntil = op ? 12 : big ? 9 : 4, vigUntil = op || big ? 36 : 18;
  if (h.status === 'gene') return m < strictUntil ? 3 : 2;
  return m < strictUntil ? 3 : m < prudUntil ? 2 : m < vigUntil || h.type === 'arthrose' ? 1 : 0;
}
const H_ZONES = () => Object.assign({}, ZONES, { ventre: 'Ventre / abdominaux' });
function healthZones() {
  const Z = {}; ((S.health || {}).items || []).forEach(h => { const l = hLevel(h); if (l > (Z[h.zone] || 0)) Z[h.zone] = l; });
  const C = (S.health || {}).conds || {}; if (C.enceinte) Z.ventre = Math.max(Z.ventre || 0, 3); if (C.surpoids) { Z.genou = Math.max(Z.genou || 0, 1); Z.cheville = Math.max(Z.cheville || 0, 1); }
  if (C.osteoporose) Z.dos = Math.max(Z.dos || 0, 2);
  return Z;
}
const strictZones = () => Object.entries(healthZones()).filter(([, l]) => l >= 3).map(([z]) => z);
const prudZones = () => Object.entries(healthZones()).filter(([, l]) => l === 2).map(([z]) => z);
const medHigh = () => { const C = (S.health || {}).conds || {}; return !!(C.cardiaque || C.hypertension || C.vertiges || C.enceinte); };
// un exercice est-il sûr ? renvoie la raison sinon
function mvRisk(mv) {
  const m = mvById(mv); if (!m) return null; const txt = (m.n + ' ' + m.mu + ' ' + (m.en || '')).toLowerCase(), zs = mvZones(mv);
  const st = strictZones().find(z => zs.includes(z) || (z === 'ventre' && PRUD_RE.ventre.test(txt))); if (st) return { lvl: 3, z: st, why: `${H_ZONES()[st]} à protéger (antécédent récent ou en rééducation)` };
  const pr = [...prudZones(), ...strictZones()].find(z => PRUD_RE[z] && PRUD_RE[z].test(txt)); if (pr) return { lvl: 2, z: pr, why: `déconseillé pour l’instant : ${H_ZONES()[pr].toLowerCase()} (impact ou charge élevée)` };
  const ir = typeof injRisk === 'function' && injRisk(txt); if (ir) return ir;
  if (medHigh() && /burpee|sprint|saut|jump|tabata|arraché|épaulé|soulevé de terre|squat barre/.test(txt)) return { lvl: 2, z: 'coeur', why: 'effort très intense : demandez l’avis de votre médecin' };
  return null;
}
// filtre des séances : retire les exercices à risque et les remplace par une alternative sûre de la même zone musculaire
let H_SKIP = false;
function healthFilter(s) {
  if (H_SKIP || !s || !S.health || !S.health.done) return s; if (!s.items) return injAdapt(s); const out = [];
  const seen = new Set(s.items.flatMap(it => [it.mv, (mvById(it.mv) || {}).n])); s.items = s.items.map(it => { const r = !(mvById(it.mv) || {}).reh && mvRisk(it.mv); if (!r) return it; const alt = safeAlt(it.mv); out.push(mvName(it) + (alt ? ' → ' + alt.n : ''));
    if (alt && (seen.has(alt.id) || seen.has(alt.n))) return null; if (alt) { seen.add(alt.id); seen.add(alt.n); } return alt ? { ...it, mv: alt.id, n: undefined } : null; }).filter(Boolean);
  if (out.length) s.healthSwap = out; if (!s.items.length) s.items = [T('worlds', 2, 45, 10), T('chatvache', 1, 60, 10)];
  return injAdapt(s);
}

// ---------- test de capacités adapté ----------
function testSkip(t) {
  if (!S.health || !S.health.done) return null; const Z = healthZones(), C = S.health.conds || {}, st = z => (Z[z] || 0) >= 3, pr = z => (Z[z] || 0) >= 2;
  const r = { pompes: st('epaule') || st('coude') || st('poignet') ? 'épaule, coude ou poignet à protéger' : null, squats: st('genou') || st('hanche') || st('cheville') ? 'genou, hanche ou cheville à protéger' : null,
    gainage: st('dos') || st('epaule') || st('ventre') ? 'dos, épaule ou ventre à protéger' : null, tractions: pr('epaule') || pr('coude') ? 'épaule ou coude à ménager' : null, souplesse: st('dos') ? 'dos à protéger' : null,
    cardio: C.cardiaque || C.vertiges ? 'test d’effort maximal déconseillé sans avis médical' : st('genou') || st('cheville') || st('hanche') ? 'course et flexions répétées déconseillées pour l’instant (le test Ruffier impose 30 flexions)' : null }[t.id];
  return r;
}
function testNote(t) {
  if (!S.health || !S.health.done) return ''; const Z = healthZones(), pr = z => (Z[z] || 0) >= 2, C = S.health.conds || {};
  const n = { pompes: pr('epaule') || pr('poignet') || pr('coude') ? 'Faites-les sur les genoux ou mains sur un banc, et arrêtez à la première gêne.' : '', squats: pr('genou') || pr('hanche') || pr('cheville') ? 'Descendez seulement jusqu’à une chaise (assis-debout), sans sauter, et arrêtez à la moindre douleur.' : '',
    gainage: pr('dos') || pr('ventre') ? 'Version genoux au sol, bassin neutre, arrêt dès que le dos tire.' : '', cardio: C.hypertension || C.asthme || C.diabete || pr('genou') || pr('cheville') ? `Préférez le test Ruffier (sans course, flexions seulement jusqu’à mi-hauteur si le genou est sensible)${C.asthme ? ', inhalateur à portée de main' : ''}${C.diabete ? ', collation disponible' : ''}.` : '' }[t.id];
  return n ? `<div class="tip" style="border-color:rgba(56,189,248,.5);margin-bottom:10px">🩺 Adapté à votre profil : ${n}</div>` : '';
}

// ---------- programme de rééducation conseillé selon l’antécédent ----------
function rehFor(h) {
  const z = h.zone, t = h.type; if (h.inj && INJ[h.inj] && INJ[h.inj].reh !== undefined) return INJ[h.inj].reh;
  return z === 'genou' ? (t === 'operation' || t === 'ligament' ? 'reh_lca' : 'reh_genou') : z === 'cheville' ? (t === 'fracture' ? 'reh_fracjambe' : t === 'tendinite' ? 'reh_achille' : 'reh_cheville') : z === 'epaule' ? 'reh_epaule'
    : z === 'dos' ? 'reh_dos' : z === 'ventre' && t === 'cesarienne' ? 'reh_cesar' : z === 'coude' ? 'reh_coude' : z === 'poignet' ? 'reh_poignet' : z === 'hanche' ? 'reh_genou' : null;
}

// ---------- assistant de création du profil (première ouverture) ----------
let OB = null;
function onboardStart(edit) { OB = { step: edit === 'sante' ? 3 : 0, edit: !!edit }; S.health = S.health || { items: [], conds: {} }; onboardRender(); }
function obShell(title, body, foot) {
  const N = 5; let el = $('#onb'); if (!el) { el = document.createElement('div'); el.id = 'onb'; el.className = 'live'; document.body.appendChild(el); }
  el.innerHTML = `<div class="lh"><div style="flex:1"><div class="test-step">Création de votre profil · ${OB.step + 1}/${N}</div><b>${title}</b></div>${OB.edit || S.health.done ? `<button class="btn sm ghost" onclick="onboardClose()">${ic('x')}</button>` : ''}</div>
    <div class="pbar" style="margin:0 16px;height:5px"><i style="width:${(OB.step + 1) / N * 100}%"></i></div><div style="padding:16px 16px 120px">${body}</div>
    <div style="position:fixed;left:0;right:0;bottom:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--bg) 30%)"><div style="max-width:620px;margin:0 auto" class="grid2">${foot}</div></div>`;
}
function onboardClose() { const el = $('#onb'); if (el) el.remove(); OB = null; render(); }
function onboardRender() { const r = onboardRender0(); try { obHDRestore(); } catch (e) {} return r; }
function onboardRender0() {
  const P = S.profile, H = S.health, st = OB.step, back = st ? `<button class="btn" onclick="obSave();OB.step--;onboardRender()">Retour</button>` : '<span></span>', next = l => `<button class="btn pri" onclick="if(obSave()!==false){OB.step++;onboardRender()}">${l || 'Continuer'}</button>`;
  if (st === 0) return obShell('Bienvenue sur Bogatyr 👋', `${OB.edit ? '' : installHintOnb()}<p class="mu">Quelques questions (2 minutes) pour un programme vraiment adapté à vous, sans risque de blessure. Tout reste sur votre téléphone : rien n’est envoyé sans votre accord.</p>
    <div class="grid2"><label class="f">Prénom<input class="in" id="oP" value="${esc(P.prenom || '')}"></label>${birthInput('oA')}</div>
    <div class="grid3"><label class="f">Sexe<select class="in" id="oS"><option value="h" ${P.sexe === 'h' ? 'selected' : ''}>Homme</option><option value="f" ${P.sexe === 'f' ? 'selected' : ''}>Femme</option></select></label><label class="f">Taille (cm)<input class="in" type="text" inputmode="numeric" id="oT" placeholder="ex. 175" value="${P.taille || ''}"></label><label class="f">Poids (kg)<input class="in" type="text" inputmode="decimal" id="oW" placeholder="ex. 72,5" value="${P.poids ? String(P.poids).replace('.', ',') : ''}"></label></div>${OB.edit ? '' : privCheckHtml()}`, `${back}${next()}`);
  if (st === 1) return obShell('Votre point de départ', `<label class="f">Aujourd’hui, vous êtes…</label>${Object.entries(STARTS).map(([k, [e, l]]) => `<button class="li ${P.start === k ? 'sel' : ''}" onclick="S.profile.start='${k}';onboardRender()"><span class="em">${e}</span><span class="t"><b>${l}</b></span>${P.start === k ? ic('check') : ''}</button>`).join('')}
    <label class="f" style="margin-top:12px">Objectif principal<select class="in" id="oO">${Object.entries(OBJ).filter(([k]) => k !== 'sport').map(([k, v]) => `<option value="${k}" ${P.obj === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="f">Séances possibles par semaine<select class="in" id="oJ">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option ${+P.jours === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`, `${back}${next()}`);
  if (st === 2) return obShell('Matériel et sports', `<label class="f">Matériel disponible</label><div class="chips" style="flex-wrap:wrap">${[['aucun', 'Rien (maison)'], ['halteres', 'Haltères'], ['kb', 'Kettlebell'], ['barre', 'Barre de traction'], ['salle', 'Salle de sport'], ['piscine', 'Piscine'], ['velo', 'Vélo']].map(([k, v]) => `<button class="chip ${(P.mat || []).includes(k) ? 'on' : ''}" onclick="this.classList.toggle('on')" data-m="${k}">${v}</button>`).join('')}</div>
    <label class="f" style="margin-top:12px">Sports que vous pratiquez (préparation spécifique)</label>${sportChips(P.pratique || [], 'oSp')}<label class="f">Sport d’endurance principal (pour adapter le test cardio)<select class="in" id="oEn">${[['', 'Aucun en particulier'], ['course', '🏃 Course à pied'], ['velo', '🚴 Vélo'], ['natation', '🏊 Natation'], ['ergo', '🚣 Rameur / aviron'], ['tri', '🏊🚴🏃 Triathlon']].map(([k, l]) => `<option value="${k}" ${(P.endu || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`, `${back}${next()}`);
  if (st === 3) {
    const items = H.items || [];
    return obShell('Santé et antécédents 🩺', `<p class="mu small" style="line-height:1.5">Pour choisir des exercices sans danger pour vous. Indiquez blessures, opérations ou douleurs passées, <b>avec la date</b> : la protection diminue avec le temps et selon votre état.</p>
      <label class="f">Conditions médicales</label><div class="chips" style="flex-wrap:wrap">${Object.entries(H_CONDS).filter(([k]) => k !== 'enceinte' || P.sexe === 'f').map(([k, [e, l]]) => `<button class="chip ${(H.conds || {})[k] ? 'on' : ''}" onclick="S.health.conds=S.health.conds||{};S.health.conds['${k}']=!S.health.conds['${k}'];onboardRender()">${e} ${l}</button>`).join('')}</div>
      <h3 class="sec">Antécédents (blessures, opérations)</h3>${items.length ? items.map((h, i) => { const l = hLevel(h); return `<div class="li" style="cursor:default"><span class="em">${H_TYPES[h.type][0]}</span><span class="t"><b>${h.inj && INJ[h.inj] ? esc(INJ[h.inj].n) : H_TYPES[h.type][1] + ' · ' + H_ZONES()[h.zone]}${h.side ? ' ' + h.side : ''}</b><small>${h.date ? fmtDate(h.date + '-15', { month: 'long', year: 'numeric' }) : 'date inconnue'} · ${H_STATUS[h.status]} · ${['aucune adaptation', 'vigilance', 'prudence', 'zone protégée'][l]}</small></span><button class="btn sm ghost" onclick="S.health.items.splice(${i},1);onboardRender()">${ic('trash')}</button></div>`; }).join('') : '<div class="mu small">Aucun antécédent ajouté.</div>'}
      <details class="card" style="margin-top:10px" ${items.length && !OB.hd ? '' : 'open'}><summary><b>+ Ajouter un antécédent</b></summary>
        ${injSelect()}
        <div class="grid2" style="margin-top:8px"><label class="f">Zone<select class="in" id="hZ" onchange="obHD()">${Object.entries(H_ZONES()).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label class="f">Type<select class="in" id="hT" onchange="obHD()">${Object.entries(H_TYPES).map(([k, [e, l]]) => `<option value="${k}">${e} ${l}</option>`).join('')}</select></label></div>
        <div class="grid2"><label class="f">Quand (mois / année)<input class="in" type="month" id="hD" max="${today().slice(0, 7)}" onchange="obHD()" oninput="obHD()"></label><label class="f">Côté<select class="in" id="hS" onchange="obHD()"><option value="">—</option><option>gauche</option><option>droit</option><option>les deux</option></select></label></div>
        <label class="f">État aujourd’hui<select class="in" id="hE" onchange="obHD()">${Object.entries(H_STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <button class="btn w" onclick="obAddH()">${ic('plus')}Ajouter cet antécédent</button>${OB.hd ? '<div class="mu tiny" style="margin-top:6px;color:#fbbf24">Formulaire rempli : il sera ajouté automatiquement si vous continuez.</div>' : ''}</details>
      <p class="mu tiny" style="margin-top:10px">Ces informations restent sur votre téléphone (elles ne partent que chiffrées, si vous activez un jour la sauvegarde en ligne). Elles ne remplacent pas l’avis d’un médecin.</p>`, `${back}${next('Voir mon profil')}`);
  }
  // récapitulatif : ce que l’appli adapte
  const Z = healthZones(), C = H.conds || {}, prot = Object.entries(Z).filter(([, l]) => l), reh = (H.items || []).filter(h => hLevel(h) >= 2).map(rehFor).filter(Boolean), r0 = reh[0] && PROGRAMS.find(p => p.id === reh[0]);
  return obShell('Votre profil est prêt ✅', `<div class="card"><b>${esc(P.prenom || 'Vous')}</b>, ${P.age || '?'} ans · ${STARTS[P.start] ? STARTS[P.start][1].toLowerCase() : ''} · objectif ${OBJ[P.obj].toLowerCase()} · ${P.jours} séances/semaine</div>
    <h3 class="sec">Ce que l’appli adapte pour vous</h3>
    ${prot.length ? prot.map(([z, l]) => `<div class="li" style="cursor:default"><span class="em">${['', '🟢', '🟠', '🔴'][l]}</span><span class="t"><b>${H_ZONES()[z]} : ${['', 'vigilance', 'prudence', 'zone protégée'][l]}</b><small>${['', 'Échauffement ciblé et attention aux sensations.', 'Pas d’impact (sauts, course), pas de charge maximale : variantes plus douces proposées automatiquement.', 'Les exercices qui la sollicitent sont retirés et remplacés. Le test évite cette zone.'][l]}</small></span></div>`).join('') : '<div class="mu small">Aucune zone à protéger : programmes complets.</div>'}
    ${Object.keys(C).filter(k => C[k]).length ? `<div class="tip" style="margin-top:10px;border-color:rgba(244,63,94,.45)">🩺 ${Object.keys(C).filter(k => C[k]).map(k => H_CONDS[k][1]).join(', ')} : ${medHigh() ? 'demandez l’accord de votre médecin avant les efforts intenses. Pendant le test et les séances, arrêtez-vous à un effort « dur mais confortable » (7/10), sans bloquer la respiration ; le test d’effort cardio maximal est évité.' : 'pensez-y avant chaque séance (échauffement plus long, collation ou inhalateur à portée de main).'}</div>` : ''}
    ${r0 ? `<div class="card" style="margin-top:10px;border-color:rgba(56,189,248,.45)"><b>🩹 Conseillé d’abord : ${esc(r0.nom)}</b><div class="mu small">Pour reconstruire la zone avant un programme classique.</div><button class="btn w" style="margin-top:8px" onclick="obFinish();openProg('${r0.id}')">Voir ce programme</button></div>` : ''}
    <div class="grid2" style="margin-top:14px"><button class="btn pri" onclick="obFinish();startTest()">🧪 Faire le test adapté</button><button class="btn" onclick="obFinish();go('programmes')">📋 Programmes conseillés</button></div>`, `${back}<button class="btn" onclick="obFinish()">Terminer</button>`);
}
function obSave() {
  const P = S.profile, st = OB.step;
  if (st === 0) { if (!$('#oP').value.trim()) { toast('Indiquez votre prénom'); return false; } if (!birthRead('oA')) return false; if (!OB.edit && !privCheckOk()) return false;
    const T = bodyNum('taille', $('#oT').value), W = bodyNum('poids', $('#oW').value); if (T.err || W.err) { toast(T.err || W.err, 3500); return false; }
    const bad = bodyCheck(T.v, W.v); if (bad) { toast(bad, 4000); return false; }
    Object.assign(P, { prenom: $('#oP').value.trim().slice(0, 30), sexe: $('#oS').value, taille: T.v, poids: W.v }); }
  if (st === 1) { if (!P.start) { toast('Choisissez votre point de départ'); return false; } P.obj = $('#oO').value; P.jours = +$('#oJ').value; S.easy = P.start === 'debut' || P.start === 'peu'; }
  if (st === 3 && OB.hd) { if (!obAddH(true)) return false; }
  if (st === 2) { P.mat = $$('#onb .chip.on[data-m]').map(b => b.dataset.m); if (!P.mat.length) P.mat = ['aucun']; P.pratique = $$(`[id^="oSp_"] .chip.on`).map(b => b.dataset.sp); if ($('#oEn')) { P.endu = $('#oEn').value; enduAddSport(); } }
  save();
}
function obHD() { if (!$('#hZ')) return; OB.hd = { z: $('#hZ').value, t: $('#hT').value, d: $('#hD').value, s: $('#hS').value, e: $('#hE').value, i: ($('#hI') || {}).value || '' }; }
function obHDRestore() { const d = OB && OB.hd; if (!d || !$('#hZ')) return; $('#hZ').value = d.z; $('#hT').value = d.t; $('#hD').value = d.d; $('#hS').value = d.s; $('#hE').value = d.e; if ($('#hI')) $('#hI').value = d.i || ''; }
function obAddH(auto) {
  if (!$('#hZ')) return true; const h = { id: uid(), zone: $('#hZ').value, type: $('#hT').value, date: $('#hD').value, side: $('#hS').value, status: $('#hE').value, ...($('#hI') && $('#hI').value ? { inj: $('#hI').value } : {}) };
  if (!h.date && !confirm('Sans date, l’appli considère l’antécédent comme ancien. Continuer ?')) return false;
  S.health.items = S.health.items || []; S.health.items.push(h); OB.hd = null; save(); haptic(10);
  if (auto) toast(`🩺 Antécédent ajouté : ${h.inj ? INJ[h.inj].n : H_TYPES[h.type][1] + ' · ' + H_ZONES()[h.zone]}`); else onboardRender(); return true;
}
function obFinish() { const first = !OB.edit; S.health.done = today(); S.health.v = 1; save(); const el = $('#onb'); if (el) el.remove(); OB = null; mvZoneCacheReset(); render(); toast('✅ Profil enregistré : séances et test adaptés', 3000); if (first) setTimeout(installNudge, 1200); }
function mvZoneCacheReset() { for (const k in mvZoneCache) delete mvZoneCache[k]; }
// ---------- résumé santé (profil) ----------
function healthSection() {
  const H = S.health || {}, Z = healthZones(), prot = Object.entries(Z).filter(([, l]) => l);
  return `<h3 class="sec">🩺 Santé et antécédents <a onclick="onboardStart('sante')">Modifier</a></h3><div class="card">${H.done ? `${(H.items || []).length ? (H.items || []).map(h => `<div class="small" style="padding:3px 0">${H_TYPES[h.type][0]} ${h.inj && INJ[h.inj] ? esc(INJ[h.inj].n) : H_TYPES[h.type][1] + ' · ' + H_ZONES()[h.zone]}${h.side ? ' ' + h.side : ''} · ${h.date ? fmtDate(h.date + '-15', { month: 'short', year: 'numeric' }) : '?'} — <b>${['aucune adaptation', 'vigilance', 'prudence', 'zone protégée'][hLevel(h)]}</b></div>`).join('') : '<div class="mu small">Aucun antécédent déclaré.</div>'}
    ${injActive().map(injCard).join('')}
    ${prot.length ? `<div class="mu tiny" style="margin-top:6px">Les niveaux baissent tout seuls avec le temps : pensez à mettre à jour l’état (« guéri ») quand c’est le cas.</div>` : ''}` : `<div class="mu small">Profil santé non rempli : les exercices ne sont pas encore filtrés selon vos antécédents.</div><button class="btn pri w" style="margin-top:8px" onclick="onboardStart('sante')">Remplir mon profil santé</button>`}</div>`;
}
function healthHomeCard() {
  if (S.health && S.health.done) return '';
  return `<div class="card row" style="gap:12px;border-color:rgba(56,189,248,.5);cursor:pointer" onclick="onboardStart(${S.sessions.length ? "'sante'" : ''})"><span style="font-size:28px">🩺</span><div style="flex:1"><b>${S.sessions.length ? 'Complétez votre profil santé' : 'Créez votre profil'}</b><div class="mu small">Antécédents, blessures, opérations : pour des exercices adaptés et sans risque.</div></div>${ic('right')}</div>`;
}
function healthRehCard() {
  if (!S.health || !S.health.done) return ''; const ids = [...new Set((S.health.items || []).filter(h => hLevel(h) >= 2).map(rehFor).filter(Boolean))];
  return ids.map(id => { const p = PROGRAMS.find(x => x.id === id); return p ? `<button class="li" style="border-color:rgba(56,189,248,.5)" onclick="openProg('${id}')"><span class="em" style="font-size:26px">${p.ic}</span><span class="t"><b>Conseillé pour votre antécédent : ${esc(p.nom)}</b><small>${p.sem} semaines · avec l’accord de votre kiné</small></span>${ic('right')}</button>` : ''; }).join('');
}
// cardio guidé : prévenir si les genoux / chevilles sont à ménager
function guideRisk(g) { if (!S.health || !S.health.done) return ''; const pz = [...prudZones(), ...strictZones()].filter(z => ['genou', 'cheville', 'hanche'].includes(z)); return (g.sp === 'course' || g.sp === 'hiit') && pz.length ? `${pz.map(z => ZONES[z]).join(', ')} à ménager : préférez le vélo ou le rameur, sans sauts.` : medHigh() ? 'Effort intense : uniquement avec l’accord de votre médecin.' : ''; }
// échauffement du test sans impact ni flexion profonde si une zone est à protéger
function testWarm(L) {
  if (!S.health || !S.health.done) return L; const Z = healthZones(), low = ['genou', 'cheville', 'hanche'].some(z => (Z[z] || 0) >= 2), up = ['epaule', 'coude', 'poignet'].some(z => (Z[z] || 0) >= 2);
  return L.map(([n, d]) => low && /^Montées de genoux$/i.test(n) ? ['Balancés de jambes en se tenant au mur', d] : low && /trottin/i.test(n) ? ['Marche sur place active', d] : low && /jumping/i.test(n) ? ['Montées de genoux douces sans sauter (ou vélo)', d] : low && /squat|fente/i.test(n) ? ['Ponts fessiers + mobilité de cheville assise', d] : up && /pompes/i.test(n) ? ['Cercles de bras et poignets, sans appui', d] : [n, d]);
}
if (typeof MutationObserver !== 'undefined') new MutationObserver(() => { document.body.style.overflow = document.getElementById('onb') ? 'hidden' : ''; }).observe(document.body, { childList: true });
