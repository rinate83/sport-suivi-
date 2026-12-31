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
  return `<div class="tip" style="border-color:rgba(245,158,11,.5)">🩺 <b>Quand commencer :</b> ${esc(p.start)}</div>${rehEarly(p.id) ? `<div class="tip" style="margin-top:8px;border-color:rgba(244,63,94,.55)">⚠️ <b>C’est peut-être trop tôt.</b> D’après la date que tu as notée : ${rehEarly(p.id)[0]} semaine${rehEarly(p.id)[0] > 1 ? 's' : ''}, contre ${rehEarly(p.id)[1]} en général. Ton chirurgien décide.</div>` : ''}
    <h3 class="sec">Les phases</h3>${p.phases.map(([n, w, c], i) => `<div class="kpi" style="margin-top:8px"><b>${i + 1}. ${esc(n)}</b> <span class="mu tiny">· ${w} semaine${w > 1 ? 's' : ''}</span><div class="mu small" style="margin-top:3px">✅ Pour passer à la suite : ${esc(c)}</div></div>`).join('')}
    ${rehFin(p)}
    <label class="row" style="gap:10px;margin-top:14px;font-weight:650"><input type="checkbox" id="rehOk" style="width:22px;height:22px;accent-color:var(--ac)" onchange="document.querySelectorAll('[data-reh-go]').forEach(b=>{b.disabled=!this.checked;b.setAttribute('aria-disabled',String(!this.checked))})"> J’ai l’accord de mon médecin ou de mon kiné pour ce programme</label>`;
}
async function rehStart(id) { if (!$('#rehOk') || !$('#rehOk').checked) return toast('Coche d’abord l’accord de ton médecin ou kiné'); const E = rehEarly(id); if (E && !(await ask(`Commencer maintenant ?\n\nD’après la date notée, ${E[0]} semaine${E[0] > 1 ? 's' : ''} seulement. Ce programme commence en général après ${E[1]} semaines. Continue uniquement si ton chirurgien ou ton kiné te l’a dit.`, { ok: 'On me l’a autorisé', no: 'Attendre' }))) return; progGo(id, { id }, { after: () => { go('home'); toast('🩹 Programme lancé. Vas-y doucement : la douleur guide la progression.', 4000); } }); }
function painHtml() {
  if (!isRehSession()) return '';
  return `<div class="card" style="margin-top:10px"><b>🩹 Douleur pendant la séance</b><input type="range" min="0" max="10" value="2" id="fiPain" oninput="$('#fiPv').textContent=this.value;$('#fiPc').innerHTML=painTxt(+this.value)" style="width:100%;margin-top:8px"><div class="row" style="justify-content:space-between"><span class="mu tiny">0 aucune</span><b id="fiPv">2</b><span class="mu tiny">10 maximale</span></div><div id="fiPc" class="small" style="margin-top:4px">${painTxt(2)}</div></div>`;
}
function rehAfterSave(s) {
  if (s.pain == null) return; if (s.pain > 5) setTimeout(() => toast('🔴 Douleur élevée : repos relatif (glace si ça te soulage), et reviens à la semaine précédente du programme. Parles-en à ton kiné si ça persiste.', 7000), 1500);
}
function rehBack() { if (!S.prog) return; const p = PROGRAMS.find(x => x.id === S.prog.id); if (!p) return; const all = progSessions(p), done = all.filter(x => S.prog.done.includes(x.key)), w = done.length ? done.at(-1).week : 1;
  S.prog.done = S.prog.done.filter(k => { const x = all.find(y => y.key === k); return x && x.week < w - 0; }); save(); render(); toast(`↩️ Retour au début de la semaine ${Math.max(1, w)}`); }
function rehCard() {
  if (!S.prog || !/^reh_/.test(S.prog.id)) return ''; const p = PROGRAMS.find(x => x.id === S.prog.id); if (!p) return '';
  const L0 = S.sessions.filter(s => s.prog === p.id && s.pain != null).slice(-6), last = L0.at(-1), nx = nextProgSession(), ph = nx && nx.s.phase != null ? p.phases[nx.s.phase] : null;
  return `<div class="card" style="border-color:rgba(56,189,248,.45)"><div class="row" style="justify-content:space-between"><b>${p.ic} ${esc(p.nom)}</b><span class="mu tiny">${nx ? `sem. ${nx.s.week}/${p.sem}` : 'terminé ✅'}</span></div>
    ${ph ? `<div class="mu small" style="margin-top:4px">Phase : <b>${esc(ph[0])}</b> · objectif : ${esc(ph[2])}</div>` : ''}
    ${L0.length ? `<div class="painline">${L0.map(s => `<span class="pd ${s.pain <= 2 ? 'g' : s.pain <= 5 ? 'o' : 'r'}" title="${fmtDate(s.date, { day: 'numeric', month: 'short' })}">${s.pain}</span>`).join('')}<span class="mu tiny">douleur des dernières séances</span></div>` : ''}
    ${last && last.pain > 5 ? `<div class="tip" style="margin-top:8px">🔴 Dernière séance douloureuse (${last.pain}/10). <a onclick="rehBack()">Refaire la semaine</a></div>` : ''}${nx ? '' : rehFin(p)}${typeof rehGateHtml === 'function' ? rehGateHtml() : ''}</div>`;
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
  const st = strictZones().find(z => zs.includes(z) || (z === 'ventre' && PRUD_RE.ventre.test(txt))); if (st) return { lvl: 3, z: st, src: painLvl(st) >= 4 ? 'douleur' : '', why: painLvl(st) >= 4 ? `${H_ZONES()[st]} : douleur du jour ${painLvl(st)}/10` : `${H_ZONES()[st]} à protéger (antécédent récent ou en rééducation)` };
  const pr = [...prudZones(), ...strictZones()].find(z => PRUD_RE[z] && PRUD_RE[z].test(txt)); if (pr) return { lvl: 2, z: pr, why: `déconseillé pour l’instant : ${H_ZONES()[pr].toLowerCase()} (impact ou charge élevée)` };
  const ir = typeof injRisk === 'function' && injRisk(txt); if (ir) return ir;
  if (repOn() && IMPACT_RE.test(m.n)) return { lvl: 2, z: repZones()[0] || 'jambe', why: 'chocs déconseillés pendant ta reprise' };
  if (medHigh() && /burpee|sprint|saut|jump|tabata|arraché|épaulé|soulevé de terre|squat barre/.test(txt)) return { lvl: 2, z: 'coeur', why: 'effort très intense : demande l’avis de ton médecin' };
  return null;
}
function healthFilter(s) {
  if (H_SKIP || !s || ((!S.health || !S.health.done) && !careOn())) return s; if (!s.items) return injAdapt(s); if (!s.items.length) return s; const out = [];
  const seen = new Set(s.items.flatMap(it => [it.mv, (mvById(it.mv) || {}).n])); s.items = s.items.map(it => { const r = !(mvById(it.mv) || {}).reh && !it.soin && mvRisk(it.mv); if (!r || (r.src === 'douleur' && isSoin(it))) return it; const alt = safeAlt(it.mv, null, 1); out.push(mvName(it) + (alt ? ' → ' + alt.n : ''));
    if (alt && (seen.has(alt.id) || seen.has(alt.n))) return null; if (alt) { seen.add(alt.id); seen.add(alt.n); } return alt ? { ...it, mv: alt.id, n: undefined } : null; }).filter(Boolean);
  if (out.length) s.healthSwap = out; if (!s.items.length) s.items = [T('worlds', 2, 45, 10), T('chatvache', 1, 60, 10)];
  return injAdapt(s);
}
// ---------- programme de rééducation conseillé selon l’antécédent ----------
function rehFor(h) {
  const z = h.zone, t = h.type, i = injOf(h); if (i && i.reh !== undefined) return i.reh;
  // opération du genou ou de la hanche sans précision : ligament, ménisque et prothèse n’ont rien à voir, on demande plutôt que de deviner (rehAsk)
  if (t === 'operation' && (z === 'genou' || z === 'hanche')) return null;
  return z === 'genou' ? (t === 'ligament' ? 'reh_lca' : 'reh_genou') : z === 'jambe' ? (['fracture', 'operation'].includes(t) ? 'reh_fracjambe' : 'reh_tibia') : z === 'cheville' ? (['fracture', 'operation'].includes(t) ? 'reh_fracjambe' : 'reh_cheville') : z === 'epaule' ? (t === 'operation' ? 'reh_coiffe' : 'reh_epaule')
    : z === 'dos' ? 'reh_dos' : z === 'ventre' && t === 'cesarienne' ? 'reh_cesar' : z === 'coude' ? 'reh_coude' : z === 'poignet' ? 'reh_poignet' : z === 'hanche' ? 'reh_hanche' : null;
}
const rehAsk = h => h.type === 'operation' && ['genou', 'hanche'].includes(h.zone) && !h.inj && hLevel(h) >= 1;
// programme lancé trop tôt après l’opération, la rupture ou la fracture déclarée : [semaines écoulées, délai habituel] ou null
function rehEarly(id) { const h = ((S.health || {}).items || []).find(x => rehFor(x) === id && injWeeks(x) < injWait(x)[0]); return h ? [Math.round(injWeeks(h)), injWait(h)[0]] : null; }
const rehFin = p => { const D = REH_DOC[p.id]; return D ? `<div class="tip" style="margin-top:10px">🏁 <b>Avant de reprendre ton sport :</b> ${esc(D.fin)}</div>${D.src.length ? `<p class="mu tiny" style="margin-top:8px">Sources : ${D.src.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">${esc(n)}</a>`).join(', ')}</p>` : ''}` : ''; };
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
    ${(H.items || []).some(rehAsk) ? '<div class="tip" style="margin-top:8px">🩺 Précise ton opération (ligament, ménisque, prothèse) avec « Modifier » : le programme de rééducation n’est pas le même.</div>' : ''}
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
// consignes de course réécrites pour le vélo ou la natation : plus de « en trottinant », de lignes droites ni de GPS de course
function sansCourse(d) { return String(d || '').replace(/en trottinant/gi, 'très tranquillement').replace(/lignes droites de \d+ m en accélérant|lignes droites de \d+ m/gi, 'accélérations de 20 s').replace(/ Utilise « Fractionné GPS guidé »[^.]*\.?/g, '').replace(/,? terrain vallonné si possible/gi, '').replace(/ à ton allure 10 km/gi, ' à un effort soutenu'); }
function injAdapt(s) {
  if (!s) return s; if (!S.health || !S.health.done || !injActive().length) return soinAdd(s);
  const notes = s.healthSwap || [];
  // cardio à impact → vélo ou natation, même durée, même intensité
  const nr = injNoRun();
  if (nr && ['course', 'marche'].includes(s.sport) && (s.sport === 'course' || nr.sp === 'natation')) {
    const to = SPORTS[nr.sp] ? nr.sp : 'velo'; notes.push(`${SPORTS[s.sport].nom} → ${SPORTS[to].nom.toLowerCase()} (même durée, même intensité) : ${nr.n.toLowerCase()}`);
    s = { ...s, sport: to, nom: `${s.nom} · ${SPORTS[to].ic} ${SPORTS[to].nom.toLowerCase()} à la place`, blocks: (s.blocks || []).map(b => ({ ...b, d: sansCourse(b.d).replace(/course|courir|footing|foulée/gi, to === 'natation' ? 'nage' : 'pédalage').replace(/pédalage lente/g, 'pédalage tranquille').replace(/marche rapide/g, to === 'natation' ? 'nage facile' : 'pédalage facile').replace(/(\d+ min) de marche/g, `$1 ${to === 'natation' ? 'de nage très facile' : 'de pédalage très facile'}`) })) };
  }
  if (notes.length) s.healthSwap = notes;
  return soinAdd(s); // v22.2 : soins communs à tous les écrans (blessure.js)
}
// v20.0 : FILTRE MATÉRIEL COMMUN (séance, soins, rééducation, échauffement) — jamais un exercice impossible sans son alternative au même endroit
const MAT_ALT = { molletisoL: 'molletiso', squatesp: 'chaise', ponthold: 'pont', isomtp: 'pont', ankleband: 'heelwalk', copenhague: 'gainlat', adductel: 'serrage', hipthrust1: 'glutepont1', isorotext: 'isoepaule', rotext: 'isoepaule', rotint: 'isoepaule', facepull: 'superman', ytw: 'superman', bandpa: 'superman', tke: 'quadset', monster: 'clam', stepup: 'stepdown', goblet: 'xbodyweightsquat', sdtrh: 'xbuttliftbridge', rowh: 'superman', pallof: 'deadbug', elev: 'isoepaule' };
const OPT_NOTE = { glisse: 'Chaussettes sur parquet ou carrelage : ça marche aussi bien qu’une serviette.', serrage: 'Sans ballon : un coussin ferme ou une serviette roulée.', mollettalon: 'Sans marche : fais-le au sol, serviette roulée sous les orteils.', clam: 'Mini-bande facultative : sans, fais-le à vide, lentement.', isowrist: 'Sans haltère : une bouteille d’eau pleine (1 L ≈ 1 kg).', wristecc: 'Sans haltère : une bouteille d’eau pleine (1 L ≈ 1 kg).', poignet: 'Sans haltère : une bouteille d’eau pleine.', marteau: 'Sans haltères : deux bouteilles d’eau pleines.', grip: 'Sans balle : une chaussette roulée en boule.', extdoigts: 'Sans élastique : un élastique de bureau, ou ouvre grand la main contre ta résistance.' };
// exercice faisable tel quel ? sinon son alternative sans matériel (ou null)
function matSwap(mv) { const m = mvById(mv); if (!m || matOk(m) || OPT_NOTE[mv]) return mv; const a = MAT_ALT[mv] && mvById(MAT_ALT[mv]); return a && matOk(a) ? a.id : null; }
function matPass(s, keep) {
  if (!s || !Array.isArray(s.items)) return s; const notes = [];
  s.items = s.items.map(it => { const m = mvById(it.mv); if (!m || matOk(m) || (it.ed && it.mv !== it.ed.f)) return it;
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
  if (mv === 'alphabet') return { ...I(mv, 2, 1, 15), soin: why }; // une fois l’alphabet = une série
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
  const Z = careZones(), pain = ['genou', 'cheville', 'jambe', 'hanche'].filter(z => painLvl(z) >= 4), nr = typeof injNoRun === 'function' ? injNoRun() : null, strict = LOWB.filter(z => (Z[z] || 0) >= 3 && !pain.includes(z));
  if (pain.length) return `douleur du jour : ${pain.map(z => `${zNom(z).toLowerCase()} ${painLvl(z)}/10`).join(', ')}`;
  if (nr) return `${nr.n || 'blessure en cours'} : pas de course pour l’instant`;
  if (strict.length) return `${strict.map(z => zNom(z).toLowerCase()).join(', ')} en rééducation`;
  if (repOn()) return 'mode reprise activé : pas de course pour l’instant';
  return '';
}
// zones des jambes à ménager : douleur du jour, antécédent en prudence ou protégé, reprise
function lowerRisk() { return careLow(); }
function zoneHit(mv, zs) { if (mvZones(mv).some(z => zs.includes(z))) return true; if (zs.some(z => LOW_Z.includes(z))) { const m = mvById(mv); if (m && IMPACT_RE.test(m.n)) return true; } // sauts et course : jamais avec une jambe douloureuse
 const f = typeof jbFiche === 'function' ? jbFiche(mv) : null; return !!(f && zs.some(z => (f.z[z] || 0) >= 2)); } // ≥ 2 : la zone travaille vraiment (pas juste stabilisatrice)
// soins doux par zone (douleur du jour sans blessure déclarée)
const ZSOIN = { jambe: ['molletiso', 'heelwalk', 'ankleband'], epaule: ['isorotext', 'isoepaule'], coude: ['isowrist', 'wristecc'], poignet: ['isowrist', 'poignetmob'], genou: ['squatesp', 'ponthold'], cheville: ['molletiso', 'alphabet'], hanche: ['ponthold', 'clam'], dos: ['birddog', 'curlup'], cou: ['cou'], ventre: ['transverse'] };
// v19.3 : GARDE-FOU UNIQUE — toute séance proposée par l’appli (programme, séance du jour, séance prête, express, mobilité…) passe ici avant de démarrer.
// Séance construite par l’utilisateur (modèle, « refaire ») : rien n’est changé en douce, mais les exercices déconseillés sont signalés.
// v26.0 : jamais deux fois le même exercice dans une séance, sauf si c’est voulu et écrit (it.again : 5/3/1, test de pompes, séance du coach).
// Un doublon naît d’un remplacement (genou, matériel, niveau) : le second devient un autre exercice des mêmes muscles ; à défaut il est retiré et le premier gagne une série.
function dupAlt(mv, s) {
  const m = mvById(mv) || {}, zs = activePain(), pk = m.pk || [], have = new Set(s.items.map(it => it.mv)), lv = Math.max(1, userLvl());
  const ok = x => x && x.id !== mv && !have.has(x.id) && !x.reh && !isRehab(x.id) && x.s !== 'mobilite' && x.cat === (m.cat || 'force') && matOk(x) && !mvRisk(x.id) && !(zs.length && zoneHit(x.id, zs)) && (x.niv || 1) <= lv;
  const L = ESSENTIELS.concat(LIB.filter(x => !x.ext).map(x => x.id)).map(mvById).filter(ok); return L.find(x => (x.pk || [])[0] === pk[0]) || L.find(x => (x.pk || []).some(k => pk.includes(k))) || null;
}
function noDup(s) {
  if (!s || !Array.isArray(s.items) || s.coach) return s; const seen = new Set(), out = [], notes = [];
  s.items.forEach(it => {
    if (!seen.has(it.mv) || it.again) { seen.add(it.mv); out.push(it); return; }
    const first = out.find(x => x.mv === it.mv), a = dupAlt(it.mv, { items: s.items.concat(out) }), n = mvName(it);
    if (a) { const t = !!a.t, q = { ...it, mv: a.id, n: undefined }; delete q.tempo; delete q.matNote; delete q.rm; if (t !== !!setsOf(it)[0]?.sec) { if (Array.isArray(q.sets)) q.sets = q.sets.map(() => t ? { sec: 30 } : { reps: 10, kg: '' }); else if (t) { q.sec = 30; delete q.reps; } else { q.reps = 10; delete q.sec; } } seen.add(a.id); out.push(q); notes.push(`${n} déjà dans la séance → ${a.n}`); return; }
    if (nS(first) < 4 && !first.pyrReps) setAdd(first, 1); // rien d’équivalent : une série de plus au premier passage
  });
  s.items = out; if (notes.length) s.healthSwap = [...(s.healthSwap || []), ...notes]; return s;
}
function guardSession(s, opt = {}) {
  if (!s || opt.tplMode || (opt.src && opt.src.type === 'tpl') || (s.items && !s.items.length)) return s;
  s = JSON.parse(JSON.stringify(s));
  if (!s.gen && s.items && s.items.some(it => Array.isArray(it.sets))) { const zs = activePain(), w = s.items.filter(it => !isSoin(it) && (mvRisk(it.mv) || (zs.length && zoneHit(it.mv, zs)))).map(it => mvName(it)); if (w.length) s.healthWarn = w; return s; }
  const reh = !!(opt.src && opt.src.type === 'prog' && S.prog && /^reh_/.test(S.prog.id));
  H_SKIP = reh; if (!reh) s = prevDrop(s); try { s = healthFilter(filterPain(s)); } finally { H_SKIP = false; }
  if (reh) return matPass(s, true);
  const h0 = JSON.parse(JSON.stringify(s)); s = repCap(noDup(s.coach ? matPass(s, true) : levelGuard(matPass(s))));
  if (Array.isArray(s.items) && !s.items.length) s = repCap(matPass(h0, true)); // v26.0 : jamais une séance vide : sans le matériel, les exercices restent, marqués « matériel optionnel » // v24.0 : séance écrite par ton coach, il connaît ton niveau
  // course ou marche rapide avec une jambe douloureuse aujourd’hui → vélo, même durée et même intensité
  const rb = s.sport === 'course' ? runBlock() : '';
  if (rb) { s = { ...s, sport: 'velo', nom: `${s.nom} · 🚴 vélo à la place`, blocks: (s.blocks || []).map(b => ({ ...b, d: sansCourse(b.d).replace(/course|courir|footing|foulée/gi, 'pédalage').replace(/(\d+ min) de marche/g, '$1 de pédalage très facile') })) }; s.healthSwap = [...(s.healthSwap || []), `Course → vélo : ${rb}`]; }
  // circuit décrit en texte (HIIT, Hyrox) : impossible à filtrer exercice par exercice, on prévient avant de lancer
  else if (!s.items && s.sport === 'hiit' && impactWhy() && IMPACT_RE.test(JSON.stringify(s.blocks || ''))) s.careWarn = impactWhy();
  if (s.tgt) { fitDur(s, s.tgt, { prog: 1 }); const cp = s.items.filter(it => it.comp).map(it => mvName(it)); if (cp.length) s.healthSwap = [...(s.healthSwap || []), `complété pour tenir ${s.tgt} min : ${cp.join(', ')}`]; } // « Express 20 min » : 20 min réelles, soins compris
  if (s.healthSwap) s.healthSwap = [...new Set(s.healthSwap)];
  return s;
}
// fiche « ce que l’appli adapte » pour une blessure
function injCard(x) {
  const i = x.i, p = i.reh && PROGRAMS.find(q => q.id === i.reh);
  return `<div class="card" style="margin-top:8px;border-color:rgba(56,189,248,.45)"><b>🩹 ${esc(i.n)}</b><div class="mu tiny">${['', 'vigilance', 'prudence', 'zone protégée'][x.l]} · ${H_STATUS[x.h.status] || ''}</div>
    <div class="small" style="margin-top:6px;line-height:1.5">💡 ${esc(i.tip)}${i.run && x.l >= 2 ? `<br>🔁 Course remplacée par ${i.run === 'natation' ? 'la natation' : 'le vélo'} dans tes programmes.` : ''}${i.pre.length && injWeeks(x.h) < injWait(x.h)[1] ? `<br>⏳ Aucun soin ajouté pour l’instant : trop tôt, c’est ton kiné qui guide.` : i.pre.length ? `<br>➕ Soins ajoutés à tes séances : ${i.pre.filter(mvById).map(mv => esc(mvName({ mv }))).join(', ')}.` : ''}</div>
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
  const zs = H_SKIP ? painZs(7) : activePain(); if (!zs.length || !s.items || !s.items.length) return s;
  const out = [], keep = [];
  s.items.forEach(it => { if (isSoin(it) || !zoneHit(it.mv, zs)) return keep.push(it); const a = safeAlt(it.mv, zs, 1); out.push(mvName(it) + (a ? ' → ' + a.n : ' (retiré)')); if (a && !keep.some(k => k.mv === a.id)) keep.push({ ...it, mv: a.id, n: undefined }); });
  // les soins doux (4 à 6/10) viennent de la liste commune : voir careSoins()
  if (out.length) { s.items = keep.length ? keep : [T('worlds', 2, 45, 10), T('chatvache', 1, 60, 10)]; s.painRemoved = out; s.painZones = zs; }
  return H_SKIP ? s : soinAdd(s);
}
// v19.3 : douleur signalée PENDANT la séance → ce qui reste à faire s’adapte immédiatement
// 4-6/10 : exercices qui chargent la zone remplacés (ou arrêtés), séries déjà faites gardées, soins doux ajoutés ; ≥ 7/10 : on propose d’arrêter
// le calcul seul (v30.0) : lu par l’enregistrement ET par l’aperçu en direct du formulaire de douleur
function livePainCalc(items) {
  const zs = activePain(), P = S.pain || {}, max = Math.max(0, ...zs.map(z => (P[z] || {}).lvl || 0)), ch = []; if (!zs.length) return { items, ch, max };
  items = items.flatMap(it => {
    if (isSoin(it) || !zoneHit(it.mv, zs)) return [it];
    const done = it.sets.filter(z => z.done), left = it.sets.filter(z => !z.done); if (!left.length) return [it];
    const a = max <= 6 ? safeAlt(it.mv, zs, 1) : null;
    if (a) { ch.push(`${mvName(it)} → ${a.n}`); return [...(done.length ? [{ ...it, sets: done }] : []), { ...it, mv: a.id, n: undefined, sug: null, sets: left.map(z => ({ ...z, kg: '', done: false })) }]; }
    ch.push(`${mvName(it)} arrêté`); return done.length ? [{ ...it, sets: done }] : [];
  });
  if (max <= 6) { const add = items.some(k => k.soin) ? [] : careSoins().filter(a => !items.some(k => k.mv === a.mv));
    if (add.length) { items.push(...liveItems({ items: add }, {})); ch.push('soins doux ajoutés à la fin : ' + add.map(a => mvName(a)).join(', ')); } }
  return { items, ch, max };
}
function livePainAdapt() {
  const zs = activePain(), P = S.pain || {}; if (!L || !L.items) { if (zs.length) toast('🩹 Noté : les prochaines séances seront adaptées.', 4000); return; }
  if (!zs.length) { renderLive(); return toast(Object.values(S.pain || {}).some(p => p.lvl > 0) ? '✅ Douleur légère (moins de 4/10) : la séance reste la même. Si elle monte, signale-la.' : '✅ Aucune douleur signalée', 4500); }
  const { items, ch, max } = livePainCalc(L.items); L.items = items;
  renderLive();
  if (max >= 7) return ask('Douleur forte (' + max + '/10)\n\nArrête la séance ici : ce que tu as fait est enregistré. Glace, repos relatif, et si ça dure ou gonfle, consulte.', { ok: 'Terminer ici', no: 'Continuer sans la zone', danger: false }).then(o => { if (o) finishLive(); else toast(ch.length ? '🛡️ ' + ch.slice(0, 3).join(' · ') : '🛡️ Évite tout ce qui réveille la douleur', 5000); });
  toast(ch.length ? '🛡️ Séance adaptée : ' + ch.slice(0, 3).join(' · ') : '🛡️ Rien à changer dans ce qui reste. Arrête un exercice si la douleur dépasse 3/10.', 6000);
}
function painForm() {
  const P = S.pain || {}; PN.k.clear();
  sheet(`<h2>🩹 Douleurs</h2><p class="mu small">Indique une gêne de 0 (rien) à 10. À partir de 4/10, les exercices qui chargent la zone sont remplacés, et des soins doux sont ajoutés : un tendon ou une articulation guérit en bougeant, avec une douleur ≤ 3/10 pendant l’exercice. À 7/10 et plus, rien n’est ajouté : repos relatif et avis médical.</p>
    ${Object.entries(ZONES).map(([z, n]) => `<div class="painrow"><span>${n}</span><input type="range" min="0" max="10" value="${P[z] ? P[z].lvl : 0}" data-z="${z}" aria-label="Douleur ${esc((ZONES[z] || z).toLowerCase())}, de 0 à 10" oninput="this.nextElementSibling.textContent=this.value;painLive()"><b>${P[z] ? P[z].lvl : 0}</b></div>`).join('')}
    <p class="mu tiny" style="margin-top:10px">Ceci n’est pas un diagnostic. Douleur forte (7/10 ou plus), qui dure plus d’une semaine, gonflement, fourmillements ou douleur la nuit : consulte un médecin ou un kinésithérapeute.</p>
    <div class="pn-dock"><div id="pnRec" class="pn" aria-live="polite"><div class="pn-h"><b class="pn-s"></b><span class="pn-c"><span class="pn-c1"></span><span class="pn-c2"></span></span></div><div class="pn-n"></div><div class="pn-r"></div><div class="pn-w"></div></div>
    <button class="btn pri w" onclick="savePain()">Enregistrer</button></div>`); painLive();
}
// nom d’une zone, y compris le ventre (grossesse, césarienne), qui n’est pas dans la liste des douleurs
function zNom(z) { return ZONES[z] || { ventre: 'Ventre' }[z] || String(z || ''); }
function painNote() {
  const z = [...new Set([...activePain(), ...repZones()])]; if (!z.length) return ''; const ill = z.filter(k => ((S.pain || {})[k] || {}).lvl >= 4), care = z.filter(k => !ill.includes(k)), nm = L => L.map(k => zNom(k).toLowerCase()).join(', ');
  const old = Object.entries(S.pain || {}).some(([, p]) => p.lvl >= 7 || daysSince(p.since) > 7);
  return `<div class="tip" style="margin-top:10px;border-color:rgba(244,63,94,.4);background:rgba(244,63,94,.08);color:#fecdd3" onclick="painForm()">🩹 ${[ill.length ? 'Douleur : ' + nm(ill).replace('achille', 'Achille') : '', care.length ? 'À ménager : ' + nm(care).replace('achille', 'Achille') : ''].filter(Boolean).join(' · ')}. Exercices concernés adaptés.${repOn() ? ' 🔄 Mode reprise activé.' : ''}${old ? ' <b>Consulte si ça persiste.</b>' : ''}</div>`;
}
