// ===================== Santé, douleurs, blessures, rééducation =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

function rehProg(id, ic, nom, zone, sem, freq, desc, start, phases) {
  // phases : [nom, semaines, critère pour passer à la suivante, séances (fonction de la semaine dans la phase)]
  // v22.0 : chaque semaine répète ses séances jusqu’au nombre annoncé (`freq`) ; avant, une seule séance faite comptait pour la semaine entière
  const weeks = []; let w = 0;
  phases.forEach(([pn, n, crit, mk], pi) => { for (let k = 0; k < n; k++, w++) { const B = mk(k, n); weeks.push(Array.from({ length: Math.max(freq, B.length) }, (_, i) => { const s = B[i % B.length], r = Math.floor(i / B.length) + 1; return { ...JSON.parse(JSON.stringify(s)), nom: `Sem. ${w + 1} · ${pn} · ${s.nom}${r > 1 ? ` (${r})` : ''}`, key: `${w}-${i}`, week: w + 1, phase: pi }; })); } });
  return { id, ic, nom, obj: 'forme', niv: 1, sem, freq, mat: 'aucun', reh: zone, desc, start, phases: phases.map(([pn, n, crit]) => [pn, n, crit]), prog: REH_INFO.feux, weeks };
}
// ---------- interface : choix, accord, douleur ----------
function rehSheet() {
  const R = PROGRAMS.filter(p => p.reh);
  sheet(`<h2>🩹 Se reconstruire après une blessure</h2><p class="mu small" style="margin-top:-4px">${R.length} programmes de rééducation, par phases.</p><div class="tip" style="border-color:rgba(245,158,11,.5)">⚠️ Ces programmes accompagnent la rééducation, ils ne remplacent pas ton kinésithérapeute ni ton médecin. Montre-leur le programme : ils peuvent l’ajuster.</div>
    ${R.map(p => `<button class="li" onclick="closeSheet();openProg('${p.id}')"><span class="em" style="font-size:24px">${p.ic}</span><span class="t"><b>${esc(p.nom)}</b><small>${p.reh} · ${p.sem} semaines · ${p.phases.length} phases</small></span>${ic('right')}</button>`).join('')}
    <p class="mu tiny" style="margin-top:10px;line-height:1.5">${REH_INFO.feux}</p>`);
}
function rehProgHtml(p) {
  return `<div class="tip" style="border-color:rgba(245,158,11,.5)">🩺 <b>Quand commencer :</b> ${esc(p.start)}</div>
    <h3 class="sec">Les phases</h3>${p.phases.map(([n, w, c], i) => `<div class="kpi" style="margin-top:8px"><b>${i + 1}. ${esc(n)}</b> <span class="mu tiny">· ${w} semaine${w > 1 ? 's' : ''}</span><div class="mu small" style="margin-top:3px">✅ Pour passer à la suite : ${esc(c)}</div></div>`).join('')}
    <label class="row" style="gap:10px;margin-top:14px;font-weight:650"><input type="checkbox" id="rehOk" style="width:22px;height:22px;accent-color:var(--ac)" onchange="document.querySelectorAll('[data-reh-go]').forEach(b=>{b.disabled=!this.checked;b.setAttribute('aria-disabled',String(!this.checked))})"> J’ai l’accord de mon médecin ou de mon kiné pour ce programme</label>`;
}
function rehStart(id) { if (!$('#rehOk') || !$('#rehOk').checked) return toast('Coche d’abord l’accord de ton médecin ou kiné'); S.prog = { id, start: today(), done: [] }; save(); closeSheet(); go('home'); toast('🩹 Programme lancé. Vas-y doucement : la douleur guide la progression.', 4000); }
function painHtml() {
  if (!isRehSession()) return '';
  return `<div class="card" style="margin-top:10px"><b>🩹 Douleur pendant la séance</b><input type="range" min="0" max="10" value="2" id="fiPain" oninput="$('#fiPv').textContent=this.value;$('#fiPc').innerHTML=painTxt(+this.value)" style="width:100%;margin-top:8px"><div class="row" style="justify-content:space-between"><span class="mu tiny">0 aucune</span><b id="fiPv">2</b><span class="mu tiny">10 maximale</span></div><div id="fiPc" class="small" style="margin-top:4px">${painTxt(2)}</div></div>`;
}
function rehAfterSave(s) {
  if (s.pain == null) return; if (s.pain > 5) setTimeout(() => toast('🔴 Douleur élevée : glace 15 min, repos relatif, et reviens à la semaine précédente du programme. Parles-en à ton kiné si ça persiste.', 7000), 1500);
}
function rehBack() { if (!S.prog) return; const p = PROGRAMS.find(x => x.id === S.prog.id); if (!p) return; const all = progSessions(p), done = all.filter(x => S.prog.done.includes(x.key)), w = done.length ? done.at(-1).week : 1;
  S.prog.done = S.prog.done.filter(k => { const x = all.find(y => y.key === k); return x && x.week < w - 0; }); save(); render(); toast(`↩️ Retour au début de la semaine ${Math.max(1, w)}`); }
function rehCard() {
  if (!S.prog || !/^reh_/.test(S.prog.id)) return ''; const p = PROGRAMS.find(x => x.id === S.prog.id); if (!p) return '';
  const L0 = S.sessions.filter(s => s.prog === p.id && s.pain != null).slice(-6), last = L0.at(-1), nx = nextProgSession(), ph = nx && nx.s.phase != null ? p.phases[nx.s.phase] : null;
  return `<div class="card" style="border-color:rgba(56,189,248,.45)"><div class="row" style="justify-content:space-between"><b>${p.ic} ${esc(p.nom)}</b><span class="mu tiny">${nx ? `sem. ${nx.s.week}/${p.sem}` : 'terminé ✅'}</span></div>
    ${ph ? `<div class="mu small" style="margin-top:4px">Phase : <b>${esc(ph[0])}</b> · objectif : ${esc(ph[2])}</div>` : ''}
    ${L0.length ? `<div class="painline">${L0.map(s => `<span class="pd ${s.pain <= 2 ? 'g' : s.pain <= 5 ? 'o' : 'r'}" title="${fmtDate(s.date, { day: 'numeric', month: 'short' })}">${s.pain}</span>`).join('')}<span class="mu tiny">douleur des dernières séances</span></div>` : ''}
    ${last && last.pain > 5 ? `<div class="tip" style="margin-top:8px">🔴 Dernière séance douloureuse (${last.pain}/10). <a onclick="rehBack()">Refaire la semaine</a></div>` : ''}${typeof rehGateHtml === 'function' ? rehGateHtml() : ''}</div>`;
}
function healthZones() {
  const Z = {}; ((S.health || {}).items || []).forEach(h => { const l = hLevel(h); if (l > (Z[h.zone] || 0)) Z[h.zone] = l; });
  const C = (S.health || {}).conds || {}; if (C.enceinte) Z.ventre = Math.max(Z.ventre || 0, 3); if (C.surpoids) { Z.genou = Math.max(Z.genou || 0, 1); Z.cheville = Math.max(Z.cheville || 0, 1); }
  if (C.osteoporose) Z.dos = Math.max(Z.dos || 0, 2);
  return Z;
}
// un exercice est-il sûr ? renvoie la raison sinon
function mvRisk(mv) {
  const m = mvById(mv); if (!m) return null; const txt = (m.n + ' ' + m.mu + ' ' + (m.en || '')).toLowerCase(), zs = mvZones(mv);
  const st = strictZones().find(z => zs.includes(z) || (z === 'ventre' && PRUD_RE.ventre.test(txt))); if (st) return { lvl: 3, z: st, why: `${H_ZONES()[st]} à protéger (antécédent récent ou en rééducation)` };
  const pr = [...prudZones(), ...strictZones()].find(z => PRUD_RE[z] && PRUD_RE[z].test(txt)); if (pr) return { lvl: 2, z: pr, why: `déconseillé pour l’instant : ${H_ZONES()[pr].toLowerCase()} (impact ou charge élevée)` };
  const ir = typeof injRisk === 'function' && injRisk(txt); if (ir) return ir;
  if (medHigh() && /burpee|sprint|saut|jump|tabata|arraché|épaulé|soulevé de terre|squat barre/.test(txt)) return { lvl: 2, z: 'coeur', why: 'effort très intense : demande l’avis de ton médecin' };
  return null;
}
function healthFilter(s) {
  if (H_SKIP || !s || !S.health || !S.health.done) return s; if (!s.items) return injAdapt(s); const out = [];
  const seen = new Set(s.items.flatMap(it => [it.mv, (mvById(it.mv) || {}).n])); s.items = s.items.map(it => { const r = !(mvById(it.mv) || {}).reh && !it.soin && mvRisk(it.mv); if (!r) return it; const alt = safeAlt(it.mv, null, 1); out.push(mvName(it) + (alt ? ' → ' + alt.n : ''));
    if (alt && (seen.has(alt.id) || seen.has(alt.n))) return null; if (alt) { seen.add(alt.id); seen.add(alt.n); } return alt ? { ...it, mv: alt.id, n: undefined } : null; }).filter(Boolean);
  if (out.length) s.healthSwap = out; if (!s.items.length) s.items = [T('worlds', 2, 45, 10), T('chatvache', 1, 60, 10)];
  return injAdapt(s);
}
// ---------- programme de rééducation conseillé selon l’antécédent ----------
function rehFor(h) {
  const z = h.zone, t = h.type; if (h.inj && INJ[h.inj] && INJ[h.inj].reh !== undefined) return INJ[h.inj].reh;
  return z === 'genou' ? (t === 'operation' || t === 'ligament' ? 'reh_lca' : 'reh_genou') : z === 'jambe' ? (t === 'tendinite' ? 'reh_achille' : t === 'fracture' ? 'reh_fracjambe' : 'reh_tibia') : z === 'cheville' ? (t === 'fracture' ? 'reh_fracjambe' : t === 'tendinite' ? 'reh_achille' : t === 'surmenage' ? 'reh_tibia' : 'reh_cheville') : z === 'epaule' ? 'reh_epaule'
    : z === 'dos' ? 'reh_dos' : z === 'ventre' && t === 'cesarienne' ? 'reh_cesar' : z === 'coude' ? 'reh_coude' : z === 'poignet' ? 'reh_poignet' : z === 'hanche' ? 'reh_genou' : null;
}
// v20.1 : blessure déclarée → la rééducation correspondante passe AVANT les programmes généraux, raison en une phrase
function injRecs() {
  if (!S.health || !S.health.done) return []; const out = [], seen = new Set();
  (S.health.items || []).filter(h => hLevel(h) >= 2).forEach(h => { const id = rehFor(h), p = id && PROGRAMS.find(x => x.id === id); if (!p || seen.has(id)) return; seen.add(id);
    const nm = h.inj && INJ[h.inj] ? INJ[h.inj].n : `${H_TYPES[h.type][1]} (${(H_ZONES()[h.zone] || h.zone).toLowerCase()})`; out.push({ p, why: `Pour ton antécédent « ${nm} » : à faire avant les programmes généraux, avec l’accord de ton kiné.` }); });
  return out;
}
function obHD() { if (!$('#hZ')) return; OB.hd = { z: $('#hZ').value, t: $('#hT').value, d: $('#hD').value, s: $('#hS').value, e: $('#hE').value, i: ($('#hI') || {}).value || '' }; }
function obHDRestore() { const d = OB && OB.hd; if (!d || !$('#hZ')) return; $('#hZ').value = d.z; $('#hT').value = d.t; $('#hD').value = d.d; $('#hS').value = d.s; $('#hE').value = d.e; if ($('#hI')) $('#hI').value = d.i || ''; }
// ---------- résumé santé (profil) ----------
function healthSection() {
  const H = S.health || {}, Z = healthZones(), prot = Object.entries(Z).filter(([, l]) => l);
  return `<h3 class="sec">🩺 Santé et antécédents <a onclick="onboardStart('sante')">Modifier</a></h3><div class="card">${H.done ? `${(H.items || []).length ? (H.items || []).map(h => `<div class="small" style="padding:3px 0">${H_TYPES[h.type][0]} ${h.inj && INJ[h.inj] ? esc(INJ[h.inj].n) : H_TYPES[h.type][1] + ' · ' + H_ZONES()[h.zone]}${h.side ? ' ' + h.side : ''} · ${h.date ? fmtDate(h.date + '-15', { month: 'short', year: 'numeric' }) : '?'} — <b>${['aucune adaptation', 'vigilance', 'prudence', 'zone protégée'][hLevel(h)]}</b></div>`).join('') : '<div class="mu small">Aucun antécédent déclaré.</div>'}
    ${injActive().map(injCard).join('')}
    ${prot.length ? `<div class="mu tiny" style="margin-top:6px">Les niveaux baissent tout seuls avec le temps : pense à mettre à jour l’état (« guéri ») quand c’est le cas.</div>` : ''}` : `<div class="mu small">Profil santé non rempli : les exercices ne sont pas encore filtrés selon tes antécédents.</div><button class="btn pri w" style="margin-top:8px" onclick="onboardStart('sante')">Remplir mon profil santé</button>`}</div>`;
}
function healthHomeCard() {
  if (S.health && S.health.done) return '';
  return `<div class="card row" style="gap:12px;border-color:rgba(56,189,248,.5);cursor:pointer" onclick="onboardStart(${S.sessions.length ? "'sante'" : ''})"><span style="font-size:28px">🩺</span><div style="flex:1"><b>${S.sessions.length ? 'Complète ton profil santé' : 'Crée ton profil'}</b><div class="mu small">Antécédents, blessures, opérations : pour des exercices adaptés à tes antécédents.</div></div>${ic('right')}</div>`;
}
function healthRehCard() {
  if (!S.health || !S.health.done) return ''; const ids = [...new Set((S.health.items || []).filter(h => hLevel(h) >= 2).map(rehFor).filter(Boolean))];
  return ids.map(id => { const p = PROGRAMS.find(x => x.id === id); return p ? `<button class="li" style="border-color:rgba(56,189,248,.5)" onclick="openProg('${id}')"><span class="em" style="font-size:26px">${p.ic}</span><span class="t"><b>Conseillé pour ton antécédent : ${esc(p.nom)}</b><small>${p.sem} semaines · avec l’accord de ton kiné</small></span>${ic('right')}</button>` : ''; }).join('');
}
// exercice déconseillé par une blessure précise (en prudence ou strict)
function injRisk(txt) { const x = injActive().find(x => x.l >= 2 && x.i.av.test(txt)); return x ? { lvl: 2, z: x.i.z, why: `déconseillé (${x.i.n.toLowerCase()})` } : null; }
// course : remplacée par un cardio sans impact quand la blessure l’exige
function injNoRun() { const x = injActive().find(x => x.i.run && x.l >= 2); return x ? { sp: x.i.run, n: x.i.n } : null; }
function injAdapt(s) {
  if (!s || !S.health || !S.health.done) return s; const A = injActive(); if (!A.length) return s;
  const notes = s.healthSwap || [];
  // cardio à impact → vélo ou natation, même durée, même intensité
  const nr = injNoRun();
  if (nr && ['course', 'marche'].includes(s.sport) && (s.sport === 'course' || nr.sp === 'natation')) {
    const to = SPORTS[nr.sp] ? nr.sp : 'velo'; notes.push(`${SPORTS[s.sport].nom} → ${SPORTS[to].nom.toLowerCase()} (même durée, même intensité) : ${nr.n.toLowerCase()}`);
    s = { ...s, sport: to, nom: `${s.nom} · ${SPORTS[to].ic} ${SPORTS[to].nom.toLowerCase()} à la place`, blocks: (s.blocks || []).map(b => ({ ...b, d: String(b.d || '').replace(/course|courir|footing|foulée/gi, to === 'natation' ? 'nage' : 'pédalage').replace(/pédalage lente/g, 'pédalage tranquille').replace(/marche rapide/g, to === 'natation' ? 'nage facile' : 'pédalage facile').replace(/(\d+ min) de marche/g, `$1 ${to === 'natation' ? 'de nage très facile' : 'de pédalage très facile'}`) })) };
  }
  // soins : 1 à 2 exercices de rééducation légers après l’échauffement des séances de renforcement
  if (Array.isArray(s.items) && s.items.length && (s.gen || !s.items.some(it => Array.isArray(it.sets))) && !s.items.some(it => it.soin) && ['muscu', 'hiit', 'mobilite'].includes(s.sport || 'muscu')) {
    const have = new Set(s.items.map(it => it.mv)), add = [];
    // v19.1 : dose de soin selon la blessure. Tendon : isométrie 4 × 45 s (calme la douleur, Rio 2015) et charge lente 3 × 15 en 3 s / 3 s (Kongsgaard 2009) — un tendon guérit en travaillant, pas immobilisé
    A.sort((a, b) => b.l - a.l).forEach(x => x.i.pre.forEach(mv0 => { const mv = matSwap(mv0), td = x.i.t === 'tendinite'; if (add.length < 2 && mv && !have.has(mv) && !add.some(a => a.mv === mv)) add.push({ ...soinItem(mv, td, x.i.n), ...(OPT_NOTE[mv] ? { matNote: OPT_NOTE[mv] } : {}) }); }));
    if (add.length) { let at = 0; while (at < s.items.length && isWarm(s.items[at])) at++; s.items = [...s.items.slice(0, at), ...add.map(a => soinFit(s, a)), ...s.items.slice(at)]; notes.push(`🩹 Soins ajoutés : ${add.map(a => mvName(a)).join(', ')}`); }
  }
  if (notes.length) s.healthSwap = notes;
  return s;
}
// v20.0 : FILTRE MATÉRIEL COMMUN (séance, soins, rééducation, échauffement) — jamais un exercice impossible sans son alternative au même endroit
const MAT_ALT = { molletisoL: 'molletiso', squatesp: 'chaise', ponthold: 'pont', isomtp: 'pont', ankleband: 'heelwalk', copenhague: 'gainlat', isorotext: 'isoepaule', rotext: 'isoepaule', rotint: 'isoepaule', facepull: 'superman', ytw: 'superman', bandpa: 'superman', tke: 'quadset', monster: 'clam', stepup: 'stepdown', goblet: 'xbodyweightsquat', sdtrh: 'xbuttliftbridge', rowh: 'superman', pallof: 'deadbug', elev: 'isoepaule' };
const OPT_NOTE = { clam: 'Mini-bande facultative : sans, fais-le à vide, lentement.', isowrist: 'Sans haltère : une bouteille d’eau pleine (1 L ≈ 1 kg).', wristecc: 'Sans haltère : une bouteille d’eau pleine (1 L ≈ 1 kg).', poignet: 'Sans haltère : une bouteille d’eau pleine.', marteau: 'Sans haltères : deux bouteilles d’eau pleines.', grip: 'Sans balle : une chaussette roulée en boule.', extdoigts: 'Sans élastique : un élastique de bureau, ou ouvre grand la main contre ta résistance.' };
// exercice faisable tel quel ? sinon son alternative sans matériel (ou null)
function matSwap(mv) { const m = mvById(mv); if (!m || matOk(m) || OPT_NOTE[mv]) return mv; const a = MAT_ALT[mv] && mvById(MAT_ALT[mv]); return a && matOk(a) ? a.id : null; }
function matPass(s, keep) {
  if (!s || !Array.isArray(s.items)) return s; const notes = [];
  s.items = s.items.map(it => { const m = mvById(it.mv); if (!m || matOk(m)) return it;
    if (OPT_NOTE[it.mv]) return { ...it, matNote: OPT_NOTE[it.mv] };
    const a = matSwap(it.mv); if (a && a !== it.mv && !it.soin && !keep && mvRisk(a)) { notes.push(`${m.n} retiré (matériel)`); return null; }
    if (a && a !== it.mv) { notes.push(`${m.n} → ${mvById(a).n} (sans matériel)`); return { ...it, mv: a, n: undefined, matNote: `Sans matériel, à la place de « ${m.n} » (${m.mat.toLowerCase()}).` }; }
    if (keep) return { ...it, matNote: `Matériel optionnel (${m.mat.toLowerCase()}) : sans, saute cet exercice.` }; return it;
  }).filter(Boolean);
  if (notes.length) s.healthSwap = [...(s.healthSwap || []), ...notes];
  return s;
}
// séance construite série par série (séance du jour générée) : le soin prend le même format
function soinFit(s, it) { if (!(s.items || []).some(x => Array.isArray(x.sets)) || Array.isArray(it.sets)) return it; return { ...it, sets: Array.from({ length: it.sets }, () => it.sec ? { sec: it.sec } : { reps: it.reps, kg: '' }) }; }
function soinItem(mv, tendon, why) {
  if (mv === 'alphabet') return { ...I(mv, 2, 1, 30), soin: why }; // une fois l’alphabet = une série
  const m = mvById(mv) || {}, iso = m.t || /isométri|tenue|chaise|espagnol/i.test(m.n || '');
  return iso ? { ...T(mv, tendon ? 4 : 3, tendon ? 45 : 30, 60), soin: why } : { ...I(mv, 3, tendon ? 15 : 12, 60), ...(tendon ? { tempo: '3-0-3-0' } : {}), soin: why };
}
// exercice de soin : jamais retiré par les filtres de douleur (c’est lui qui soigne la zone)
let SOIN_SET = null;
function isSoin(it) { if (!SOIN_SET) SOIN_SET = new Set([...INJ_RAW.flatMap(r => r[5]), ...Object.values(typeof TISO === 'object' ? TISO : {}), 'isorotext', 'rotext', 'rotint', 'isoepaule', 'isowrist', 'wristecc']); const m = mvById(it.mv); return !!(it.soin || (m && m.reh) || SOIN_SET.has(it.mv)); }
// l’exercice sollicite-t-il une zone douloureuse ? (nom et muscles + articulations du budget articulaire)
const LOW_Z = ['genou', 'cheville', 'jambe', 'hanche'];
// v20.0 : la course est-elle déconseillée aujourd’hui ? (jambe protégée en rééducation, blessure « pas de course », douleur ≥ 4/10 aux jambes) → raison en clair, sinon ''
function runBlock() {
  const Z = S.health && S.health.done ? healthZones() : {}, P = S.pain || {}, strict = ['genou', 'cheville', 'jambe', 'hanche'].filter(z => (Z[z] || 0) >= 3), pain = ['genou', 'cheville', 'jambe'].filter(z => P[z] && P[z].lvl >= 4);
  const nr = typeof injNoRun === 'function' ? injNoRun() : null;
  if (pain.length) return `douleur du jour : ${pain.map(z => zNom(z).toLowerCase()).join(', ')}`;
  if (nr) return `${nr.n || 'blessure en cours'} : pas de course pour l’instant`;
  if (strict.length) return `${strict.map(z => zNom(z).toLowerCase()).join(', ')} en rééducation`;
  return '';
}
// zones des jambes à ménager : antécédent en prudence/protégé ou douleur du jour ≥ 4/10
function lowerRisk() { const Z = S.health && S.health.done ? healthZones() : {}, P = S.pain || {}; return LOW_Z.filter(z => (Z[z] || 0) >= 2 || (P[z] && P[z].lvl >= 4)); }
function zoneHit(mv, zs) { if (mvZones(mv).some(z => zs.includes(z))) return true; if (zs.some(z => LOW_Z.includes(z))) { const m = mvById(mv); if (m && IMPACT_RE.test(m.n)) return true; } // sauts et course : jamais avec une jambe douloureuse
 const f = typeof jbFiche === 'function' ? jbFiche(mv) : null; return !!(f && zs.some(z => (f.z[z] || 0) >= 2)); } // ≥ 2 : la zone travaille vraiment (pas juste stabilisatrice)
// soins doux par zone (douleur du jour sans blessure déclarée)
const ZSOIN = { jambe: ['molletiso', 'heelwalk', 'ankleband'], epaule: ['isorotext', 'isoepaule'], coude: ['isowrist', 'wristecc'], poignet: ['isowrist', 'poignetmob'], genou: ['squatesp', 'ponthold'], cheville: ['molletiso', 'alphabet'], hanche: ['ponthold', 'clam'], dos: ['birddog', 'curlup'], cou: ['cou'], ventre: ['transverse'] };
// v19.3 : GARDE-FOU UNIQUE — toute séance proposée par l’appli (programme, séance du jour, séance prête, express, mobilité…) passe ici avant de démarrer.
// Séance construite par l’utilisateur (modèle, « refaire ») : rien n’est changé en douce, mais les exercices déconseillés sont signalés.
function guardSession(s, opt = {}) {
  if (!s || opt.tplMode || (opt.src && opt.src.type === 'tpl')) return s;
  s = JSON.parse(JSON.stringify(s));
  if (!s.gen && s.items && s.items.some(it => Array.isArray(it.sets))) { const zs = activePain(), w = s.items.filter(it => !isSoin(it) && (mvRisk(it.mv) || (zs.length && zoneHit(it.mv, zs)))).map(it => mvName(it)); if (w.length) s.healthWarn = w; return s; }
  const reh = !!(opt.src && opt.src.type === 'prog' && S.prog && /^reh_/.test(S.prog.id));
  H_SKIP = reh; try { s = healthFilter(filterPain(s)); } finally { H_SKIP = false; }
  if (reh) return matPass(s, true);
  s = levelGuard(matPass(s));
  // course ou marche rapide avec une jambe douloureuse aujourd’hui → vélo, même durée et même intensité
  const P = S.pain || {}, pz = ['genou', 'cheville', 'jambe'].filter(z => P[z] && P[z].lvl >= 4);
  if (pz.length && s.sport === 'course') { s = { ...s, sport: 'velo', nom: `${s.nom} · 🚴 vélo à la place`, blocks: (s.blocks || []).map(b => ({ ...b, d: String(b.d || '').replace(/course|courir|footing|foulée/gi, 'pédalage').replace(/(\d+ min) de marche/g, '$1 de pédalage très facile') })) }; s.healthSwap = [...(s.healthSwap || []), `Course → vélo : douleur ${pz.map(z => zNom(z).toLowerCase()).join(', ')}`]; }
  return s;
}
// fiche « ce que l’appli adapte » pour une blessure
function injCard(x) {
  const i = x.i, p = i.reh && PROGRAMS.find(q => q.id === i.reh);
  return `<div class="card" style="margin-top:8px;border-color:rgba(56,189,248,.45)"><b>🩹 ${esc(i.n)}</b><div class="mu tiny">${['', 'vigilance', 'prudence', 'zone protégée'][x.l]} · ${H_STATUS[x.h.status] || ''}</div>
    <div class="small" style="margin-top:6px;line-height:1.5">💡 ${esc(i.tip)}${i.run && x.l >= 2 ? `<br>🔁 Course remplacée par ${i.run === 'natation' ? 'la natation' : 'le vélo'} dans tes programmes.` : ''}${i.pre.length ? `<br>➕ Soins ajoutés à tes séances : ${i.pre.filter(mvById).map(mv => esc(mvName({ mv }))).join(', ')}.` : ''}</div>
    ${p ? `<button class="btn sm w" style="margin-top:8px" onclick="openProg('${p.id}')">${p.ic} Programme conseillé : ${esc(p.nom)}</button>` : ''}</div>`;
}
// sélecteur de blessure précise (formulaire santé)
function injSelect() {
  const Z = H_ZONES(), byZ = {}; INJ_RAW.forEach(r => (byZ[r[2]] = byZ[r[2]] || []).push(r));
  return `<label class="f">Blessure ou problème précis (facultatif)<select class="in" id="hI" onchange="injPick(this.value)"><option value="">— Je ne sais pas / autre —</option>${Object.entries(byZ).map(([z, L]) => `<optgroup label="${esc(Z[z] || z)}">${L.map(r => `<option value="${r[0]}">${esc(r[1])}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
}
function injPick(id) { const i = INJ[id]; if (i) { if ($('#hZ')) $('#hZ').value = i.z; if ($('#hT')) $('#hT').value = i.t; } obHD(); if (OB && OB.hd) OB.hd.i = id; }
function filterPain(s) {
  // rééducation (H_SKIP) : le programme EST le soin → seule une douleur du jour ≥ 7/10 retire des exercices
  const zs = H_SKIP ? Object.entries(S.pain || {}).filter(([, p]) => p.lvl >= 7).map(([z]) => z) : activePain(); if (!zs.length || !s.items) return s;
  const out = [], keep = [];
  s.items.forEach(it => { if (isSoin(it) || !zoneHit(it.mv, zs)) return keep.push(it); const a = safeAlt(it.mv, zs, 1); out.push(mvName(it) + (a ? ' → ' + a.n : ' (retiré)')); if (a && !keep.some(k => k.mv === a.id)) keep.push({ ...it, mv: a.id, n: undefined }); });
  // v19.1 : douleur du jour 4 à 6/10 → on garde la zone en mouvement avec des soins doux (≤ 3/10 pendant) ; 7/10 et plus → rien d’ajouté, avis médical
  const P = S.pain || {}, add = [];
  if (Array.isArray(s.items) && (s.gen || !s.items.some(it => Array.isArray(it.sets)))) zs.filter(z => P[z] && P[z].lvl >= 4 && P[z].lvl <= 6).forEach(z => (ZSOIN[z] || []).forEach(mv0 => { const mv = matSwap(mv0); if (add.length < 2 && mv && !keep.some(k => k.mv === mv) && !add.some(a => a.mv === mv)) add.push(soinItem(mv, true, 'douleur ' + (ZONES[z] || z).toLowerCase())); }));
  if (out.length || add.length) { let at = 0; while (at < keep.length && isWarm(keep[at])) at++; keep.splice(at, 0, ...add.map(a => soinFit(s, a))); s.items = keep.length ? keep : [T('worlds', 2, 45, 10), T('chatvache', 1, 60, 10)]; s.painRemoved = out.concat(add.length ? ['🩹 Soins doux ajoutés : ' + add.map(a => mvName(a)).join(', ')] : []); s.painZones = zs; }
  return s;
}
// v19.3 : douleur signalée PENDANT la séance → ce qui reste à faire s’adapte immédiatement
// 4-6/10 : exercices qui chargent la zone remplacés (ou arrêtés), séries déjà faites gardées, soins doux ajoutés ; ≥ 7/10 : on propose d’arrêter
function livePainAdapt() {
  const zs = activePain(), P = S.pain || {}; if (!L || !L.items) { if (zs.length) toast('🩹 Noté : les prochaines séances seront adaptées.', 4000); return; }
  if (!zs.length) { renderLive(); return toast(Object.values(S.pain || {}).some(p => p.lvl > 0) ? '✅ Douleur légère (moins de 4/10) : la séance reste la même. Si elle monte, signale-la.' : '✅ Aucune douleur signalée', 4500); }
  const max = Math.max(0, ...zs.map(z => (P[z] || {}).lvl || 0)), ch = [];
  L.items = L.items.flatMap(it => {
    if (isSoin(it) || !zoneHit(it.mv, zs)) return [it];
    const done = it.sets.filter(z => z.done), left = it.sets.filter(z => !z.done); if (!left.length) return [it];
    const a = max <= 6 ? safeAlt(it.mv, zs, 1) : null;
    if (a) { ch.push(`${mvName(it)} → ${a.n}`); return [...(done.length ? [{ ...it, sets: done }] : []), { ...it, mv: a.id, n: undefined, sug: null, sets: left.map(z => ({ ...z, kg: '', done: false })) }]; }
    ch.push(`${mvName(it)} arrêté`); return done.length ? [{ ...it, sets: done }] : [];
  });
  if (max <= 6) { const add = []; zs.filter(z => P[z] && P[z].lvl >= 4).forEach(z => (ZSOIN[z] || []).forEach(mv0 => { const mv = matSwap(mv0); if (add.length < 2 && mv && !L.items.some(k => k.mv === mv) && !add.some(a => a.mv === mv)) add.push(soinItem(mv, true, 'douleur ' + (ZONES[z] || z).toLowerCase())); }));
    if (add.length) { L.items.push(...liveItems({ items: add }, {})); ch.push('soins doux ajoutés à la fin : ' + add.map(a => mvName(a)).join(', ')); } }
  renderLive();
  if (max >= 7) return ask('Douleur forte (' + max + '/10)\n\nArrête la séance ici : ce que tu as fait est enregistré. Glace, repos relatif, et si ça dure ou gonfle, consulte.', { ok: 'Terminer ici', no: 'Continuer sans la zone', danger: false }).then(o => { if (o) finishLive(); else toast(ch.length ? '🛡️ ' + ch.slice(0, 3).join(' · ') : '🛡️ Évite tout ce qui réveille la douleur', 5000); });
  toast(ch.length ? '🛡️ Séance adaptée : ' + ch.slice(0, 3).join(' · ') : '🛡️ Rien à changer dans ce qui reste. Arrête un exercice si la douleur dépasse 3/10.', 6000);
}
function painForm() {
  const P = S.pain || {};
  sheet(`<h2>🩹 Douleurs</h2><p class="mu small">Indique une gêne de 0 (rien) à 10. À partir de 4/10, les exercices qui chargent la zone sont remplacés, et des soins doux sont ajoutés : un tendon ou une articulation guérit en bougeant, avec une douleur ≤ 3/10 pendant l’exercice. À 7/10 et plus, rien n’est ajouté : repos relatif et avis médical.</p>
    ${Object.entries(ZONES).map(([z, n]) => `<div class="painrow"><span>${n}</span><input type="range" min="0" max="10" value="${P[z] ? P[z].lvl : 0}" data-z="${z}" aria-label="Douleur ${esc((ZONES[z] || z).toLowerCase())}, de 0 à 10" oninput="this.nextElementSibling.textContent=this.value"><b>${P[z] ? P[z].lvl : 0}</b></div>`).join('')}
    <button class="btn pri w" style="margin-top:14px" onclick="savePain()">Enregistrer</button>
    <p class="mu tiny" style="margin-top:10px">Ceci n’est pas un diagnostic. Douleur forte (7/10 ou plus), qui dure plus d’une semaine, gonflement, fourmillements ou douleur la nuit : consulte un médecin ou un kinésithérapeute.</p>`);
}
// nom d’une zone, y compris le ventre (grossesse, césarienne), qui n’est pas dans la liste des douleurs
function zNom(z) { return ZONES[z] || { ventre: 'Ventre' }[z] || String(z || ''); }
function painNote() {
  const z = activePain(); if (!z.length) return ''; const ill = z.filter(k => ((S.pain || {})[k] || {}).lvl >= 4), care = z.filter(k => !ill.includes(k)), nm = L => L.map(k => zNom(k).toLowerCase()).join(', ');
  const old = Object.entries(S.pain || {}).some(([, p]) => p.lvl >= 7 || daysSince(p.since) > 7);
  return `<div class="tip" style="margin-top:10px;border-color:rgba(244,63,94,.4);background:rgba(244,63,94,.08);color:#fecdd3" onclick="painForm()">🩹 ${[ill.length ? 'Douleur : ' + nm(ill) : '', care.length ? 'À ménager : ' + nm(care) : ''].filter(Boolean).join(' · ')}. Exercices concernés adaptés.${old ? ' <b>Consulte si ça persiste.</b>' : ''}</div>`;
}
