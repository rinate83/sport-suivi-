// ===================== v22.2 : UN SEUL CERVEAU BLESSURE =====================
// careZones() = douleur du jour + antécédents + mode reprise. TOUS les écrans lisent ces fonctions (séance du jour, séance libre, WOD, sports, tests, récupération, planning, GPS, soins).
// Niveaux par zone : 3 = protégée (exercices de la zone remplacés), 2 = à ménager (ni choc ni charge maximale), 1 = vigilance.
// Toujours gratuit. Douleur ou antécédent : confirmation explicite. Mode reprise : bloqué, avec l’explication et un bouton pour arrêter le mode. Jamais de blocage définitif.
const LOWB = ['hanche', 'genou', 'jambe', 'cheville'];
const painLvl = z => +(((S.pain || {})[z] || {}).lvl) || 0;
const painZs = (min = 4) => Object.keys(S.pain || {}).filter(z => painLvl(z) >= min).sort((a, b) => painLvl(b) - painLvl(a));
const repOn = () => !!(S.reprise && S.reprise.on);
// zones de la reprise : choisies, sinon celles déjà déclarées (douleur, antécédents)
function repDefault() { return [...new Set([...painZs(1), ...Object.entries(healthZones()).filter(([z, l]) => l >= 1 && ZONES[z]).sort((a, b) => b[1] - a[1]).map(([z]) => z)])]; }
function repZones() { return repOn() ? ((S.reprise.z || []).length ? S.reprise.z : repDefault()) : []; }
function careZones() {
  const Z = { ...healthZones() }; [S.prog, S.prog2 && S.prog2.G].forEach(G => { if (duoOn() && G && pgIsReh(G.id)) { const z = REH_Z[(PROGRAMS.find(p => p.id === G.id) || {}).reh]; if (z) Z[z] = Math.max(Z[z] || 0, 2); } }); /* v25.6 : la zone en rééducation est protégée dans l’autre programme */ repZones().forEach(z => { Z[z] = Math.max(Z[z] || 0, 2); }); painZs(4).forEach(z => { Z[z] = 3; }); return Z;
}
const careList = (min = 2) => Object.entries(careZones()).filter(([, l]) => l >= min).sort((a, b) => painLvl(b[0]) - painLvl(a[0]) || b[1] - a[1]).map(([z]) => z);
const careLow = () => careList(2).filter(z => LOWB.includes(z));
const careOn = () => repOn() || careList(2).length > 0;
// la raison, en clair : « cheville douloureuse (5/10), tibia en antécédent, mode reprise »
function careWhy(only) {
  const L = careList(2).filter(z => !only || only.includes(z)), n = z => zNom(z).toLowerCase().replace('achille', 'Achille'), pain = L.filter(z => painLvl(z) >= 4), H = healthZones(), ant = L.filter(z => !pain.includes(z) && (H[z] || 0) >= 2), out = [];
  if (pain.length) out.push(`douleur du jour\u00a0: ${pain.map(z => `${n(z)} ${painLvl(z)}/10`).join(', ')}`);
  if (ant.length) out.push(`antécédent\u00a0: ${ant.map(n).join(', ')}`);
  if (repOn()) out.push('mode reprise activé'); return out.join(' · ');
}
// chocs (course, sauts, Hyrox) : la raison de les éviter, ou ''
function impactWhy() { return careLow().length || repOn() ? careWhy(repOn() ? null : LOWB) : ''; }
// ---------- risque par sport ----------
const SP_CARE = { course: LOWB, hiit: LOWB, collectif: [...LOWB, 'cou'], combat: [...LOWB, 'epaule', 'poignet', 'cou'], raquette: [...LOWB, 'epaule', 'coude', 'poignet'], ski: ['genou', 'jambe', 'cheville', 'hanche', 'cou'], escalade: ['epaule', 'coude', 'poignet', 'cheville'], natation: ['epaule'], ergo: ['dos', 'coude'] };
const SP_SHOCK = ['course', 'hiit', 'collectif', 'combat', 'raquette'];
function sportRisk(k) {
  if (k === 'course') { const r = runBlock(); if (r) return r[0].toLowerCase() + r.slice(1); }
  const z = careList(2).filter(x => (SP_CARE[k] || []).includes(x)); if (z.length) return careWhy(z);
  return repOn() && SP_SHOCK.includes(k) ? careWhy() : '';
}
const SPEC_Z = { genou: /genou/i, cheville: /cheville/i, jambe: /tibia|mollet|achille/i, hanche: /hanche|adducteur/i, dos: /lombaire|dos/i, epaule: /épaule/i, coude: /coude/i, poignet: /poignet|mains/i, cou: /\bcou\b/i };
const SPEC_CALM = ['tir', 'golf', 'escalade', 'equitation', 'aviron', 'surf', 'calisthenie'];
function specRisk(k) {
  const s = SPEC[k]; if (!s) return ''; const L = careList(2), z = L.filter(x => SPEC_Z[x] && SPEC_Z[x].test(s.risques)); if (!SPEC_CALM.includes(k)) L.filter(x => LOWB.includes(x) || (x === 'cou' && injActive().some(a => a.i.id === 'commotion' && a.l >= 2))).forEach(x => z.includes(x) || z.push(x));
  return z.length ? careWhy(z) : repOn() && !SPEC_CALM.includes(k) ? careWhy() : '';
}
// ---------- messages ----------
function careTip(txt, act = '') { const w = careWhy(); return careOn() ? `<div class="tip care-tip" role="note" style="margin:0 0 12px;border-color:rgba(251,191,36,.6);background:rgba(251,191,36,.08);color:var(--tx)">🩹 <b>${esc(w[0].toUpperCase() + w.slice(1))}</b><br>${txt}${act}</div>` : ''; }
const carePlanBtn = () => { const p = repPlans()[0]; return p ? `<button class="btn sm w" style="margin-top:8px" onclick="closeSheet();openProg('${p.id}')">${p.ic} Plan de reprise : ${esc(p.nom)}</button>` : ''; };
// alt (v26.0) : ce que l’appli propose à la place, écrit dans la question elle-même
async function careAsk(quoi, why, no = 'Choisir autre chose', alt = '') {
  const plus = alt ? `\n\nÀ la place : ${alt}` : '';
  // v22.5 : pendant la reprise c’est un vrai blocage ; il faut d’abord arrêter le mode reprise (un appui), puis, si une douleur ou un antécédent reste, confirmer
  if (repOn()) {
    if (!(await ask(`Bloqué pendant ta reprise : ${quoi[0].toLowerCase() + quoi.slice(1)}\n\n${why[0].toUpperCase() + why.slice(1)}. Les chocs et la charge peuvent aggraver la blessure. Pour le faire quand même, il faut arrêter le mode reprise. Demande l’avis de ton kiné en cas de doute.${plus}`, { ok: 'Arrêter le mode reprise', no, danger: true }))) return false;
    repSet(0); if (!careOn()) return true; why = careWhy() || why;
  }
  return ask(`Déconseillé pour l’instant : ${quoi[0].toLowerCase() + quoi.slice(1)}\n\n${why[0].toUpperCase() + why.slice(1)}. Les chocs et la charge peuvent aggraver la blessure. Tu restes libre : demande l’avis de ton kiné en cas de doute.${plus}`, { ok: 'Continuer quand même', no, danger: true });
}
// v22.5 : la même réponse pour chaque porte d’entrée (Noter, GPS, Outils, Démarrer, Programmes) : '' = rien à signaler, sinon la raison
const DOOR = { gps: ['course'], iv: ['course'], tri: ['course'], wod: ['hiit'], runplan: ['course'] };
function doorRisk(k) { return (DOOR[k] || [k]).map(sportRisk).find(Boolean) || ''; }
const DOOR_BAD = ' ⚠️';
// une seule question pour choisir une activité GPS déconseillée (sortie ou fractionné) : posée au moment du choix, gardée tant que l’écran est ouvert
async function gpsAsk(k, iv) { const r = sportRisk(k); if (!r || GPS_OK === k) return true; const o = await careAsk(GSP[k].n + (iv ? ' en fractionné' : ''), r, 'Choisir un autre sport', iv ? 'le même travail à vélo, sans choc.' : 'marche ou vélo, sans choc.'); if (o) GPS_OK = k; return o; }
// sport proposé d’office : le premier de la liste qui n’est pas déconseillé
const safeSport = L => L.find(k => SPORTS[k] && !sportRisk(k)) || ['velo', 'natation', 'mobilite', 'muscu'].find(k => !sportRisk(k)) || L[0];
// ---------- soins : une seule liste pour tous les écrans ----------
// douleur 4 à 6/10 d’abord (soins doux de la zone), sinon les soins de l’antécédent ; 7/10 et plus : rien sur cette jambe ou ce bras, avis médical
function careSoins() {
  const out = [], hard = painZs(7), near = z => ['jambe', 'cheville'].includes(z) ? ['jambe', 'cheville'] : [z], no = z => hard.some(h => near(h).includes(z));
  const add = (mv0, td, why) => { const mv = matSwap(mv0); if (out.length < 2 && mv && mvById(mv) && !out.some(a => a.mv === mv)) out.push({ ...soinItem(mv, td, why), ...(OPT_NOTE[mv] ? { matNote: OPT_NOTE[mv] } : {}) }); };
  painZs(4).filter(z => !no(z)).forEach(z => (ZSOIN[z] || []).forEach(mv => add(mv, true, 'douleur ' + zNom(z).toLowerCase())));
  if (S.health && S.health.done) injActive().sort((a, b) => b.l - a.l).filter(x => !no(x.i.z) && injWeeks(x.h) >= injWait(x.h)[1]).forEach(x => x.i.pre.forEach(mv => add(mv, x.i.t === 'tendinite', x.i.n)));
  return out;
}
function soinAdd(s) {
  if (!s || !Array.isArray(s.items) || !s.items.length || s.items.some(it => it.soin) || !['muscu', 'hiit', 'mobilite'].includes(s.sport || 'muscu') || !(s.gen || !s.items.some(it => Array.isArray(it.sets)))) return s;
  const have = new Set(s.items.map(it => it.mv)), add = careSoins().filter(a => !have.has(a.mv)); if (!add.length) return s;
  let at = 0; while (at < s.items.length && isWarm(s.items[at])) at++; s.items = [...s.items.slice(0, at), ...add.map(a => soinFit(s, a)), ...s.items.slice(at)]; return soinTrim(s, sessMin(s));
}
// texte tiré de la séance elle-même : ce qui est annoncé est toujours dans la liste
function soinTxt(s) { const A = ((s && s.items) || []).filter(it => it.soin); return A.length ? `🩹 Soin${A.length > 1 ? 's' : ''} ajouté${A.length > 1 ? 's' : ''} : ${A.map(a => mvName(a)).join(', ')} (${[...new Set(A.map(a => String(a.soin).toLowerCase()))].join(', ')})` : ''; }
// isométrie de prévention ajoutée d’office aux programmes : retirée si elle ne concerne pas la zone blessée (pas de rotation d’épaule pour une cheville)
const PREV_Z = { squatesp: ['genou'], molletisoL: ['jambe', 'cheville'], ponthold: ['hanche'], isowrist: ['coude', 'poignet'], isorotext: ['epaule'], copenhague: ['hanche'], isomtp: ['dos'] };
// exercices de soin (rotation d’épaule isométrique…) : jamais tirés au sort comme exercice de musculation
const isRehab = id => id in PREV_Z || ['rotext', 'rotint', 'isoepaule', 'wristecc'].includes(id);
function prevDrop(s) { if (!s || !Array.isArray(s.items) || !careOn()) return s; const L = careList(2); s.items = s.items.filter(it => !(it.prev && !(PREV_Z[it.prev] || []).some(z => L.includes(z)))); return s; }
// ---------- mode reprise ----------
function repPlans() {
  const ids = [], add = id => { if (id && !ids.includes(id)) ids.push(id); }, Z = repOn() ? repZones() : [];
  ((S.health || {}).items || []).filter(h => hLevel(h) >= 1).sort((a, b) => hLevel(b) - hLevel(a)).forEach(h => add(rehFor(h)));
  [...painZs(4), ...Z].forEach(z => { if (!((S.health || {}).items || []).some(h => h.zone === z && hLevel(h) >= 1)) add(rehFor({ zone: z })); });
  return ids.map(id => PROGRAMS.find(p => p.id === id)).filter(Boolean);
}
function repSet(on, quiet) {
  S.reprise = on ? { on: 1, since: today(), z: (S.reprise || {}).z || [] } : { ...(S.reprise || {}), on: 0 }; save(); haptic(10); render();
  if (!quiet) toast(on ? '🔄 Mode reprise activé : course, sauts et Hyrox bloqués partout' : 'Mode reprise désactivé', 3500);
}
function repZone(z) { const L = new Set(repZones()); L.has(z) ? L.delete(z) : L.add(z); S.reprise.z = [...L]; save(); haptic(8); render(); }
function repCard() {
  const on = repOn(), Z = repZones(), P = repPlans();
  return `<div class="card rep-card" style="border-color:${on ? 'rgba(var(--acR),.6)' : 'var(--line2)'}"><label class="row tgl" style="margin:0"><span style="flex:1"><b class="ic-b">${ic('loop')} Je suis en reprise</b><br><span class="mu small">${on ? `Activé depuis le ${fmtDate(S.reprise.since, { day: 'numeric', month: 'long' })}. Tu peux l’arrêter à tout moment.` : 'Après une blessure ou une longue douleur : l’appli évite les chocs et encadre la charge.'}</span></span><input type="checkbox" role="switch" aria-label="Mode reprise" ${on ? 'checked' : ''} onchange="repSet(this.checked)"></label>
    ${on ? `<div class="small" style="margin-top:10px;line-height:1.55">🚫 <b>Course, sauts et Hyrox</b> : bloqués, avec une alternative sans choc. Arrête ce mode pour les débloquer.<br>⚖️ <b>Charge</b> : 3 séries au maximum, pas d’augmentation sur la zone.<br>📅 <b>Rythme</b> : un jour de repos entre deux séances.</div>
    <div class="mu small" style="margin-top:10px">Zone${Z.length > 1 ? 's' : ''} en reprise</div><div class="chips" style="flex-wrap:wrap;margin-top:6px">${Object.entries(ZONES).map(([z, n]) => `<button class="chip ${Z.includes(z) ? 'on' : ''}" aria-pressed="${Z.includes(z)}" onclick="repZone('${z}')">${n}</button>`).join('')}</div>` : ''}
    ${P.length ? `<div class="mu small" style="margin:10px 0 0">Plan${P.length > 1 ? 's' : ''} de reprise pour ${P.length > 1 ? 'tes zones' : 'ta zone'}, avec l’accord de ton kiné</div>${P.map(p => `<button class="li" style="margin-top:6px" onclick="openProg('${p.id}')"><span class="em">${p.ic}</span><span class="t"><b>${esc(p.nom)}</b><small>${p.sem} semaines · ${p.phases ? p.phases.length + ' phases' : ''}</small></span>${ic('right')}</button>`).join('')}` : on ? '<div class="mu small" style="margin-top:10px">Pas de plan de reprise pour cette zone : demande à ton kiné.</div>' : ''}</div>`;
}
// proposé après une déclaration de douleur ou de blessure
function repOffer() {
  if (repOn() || !careOn()) return; const w = careWhy();
  sheet(`<h2>🩹 Séances adaptées</h2><p class="small" style="line-height:1.55">${esc(w[0].toUpperCase() + w.slice(1))}. Les exercices qui chargent la zone sont remplacés.</p>${painZs(7).length ? '<div class="tip" style="border-color:rgba(244,63,94,.55)">⚠️ Douleur forte : repos relatif et avis médical avant de reprendre.</div>' : ''}
    <div class="card"><b>🔄 Tu reviens de blessure ?</b><div class="mu small" style="margin:4px 0 10px;line-height:1.5">Le mode reprise bloque aussi course, sauts et Hyrox partout, encadre la charge et garde un jour de repos entre deux séances. Tu l’arrêtes quand tu veux dans Santé.</div>
    <button class="btn pri w" onclick="repSet(1);closeSheet();go('sante')">Activer le mode reprise</button><button class="btn ghost w" style="margin-top:8px" onclick="closeSheet()">Pas maintenant</button></div>${carePlanBtn()}`);
}
// reprise : 3 séries au maximum (soins et rééducation non concernés)
function repCap(s) { if (!repOn() || !s || !Array.isArray(s.items)) return s; let n = 0; s.items = s.items.map(it => { if (it.soin || isWarm(it) || nS(it) <= 3) return it; n++; return { ...it, sets: Array.isArray(it.sets) ? it.sets.slice(0, 3) : 3 }; }); if (n) s.healthSwap = [...(s.healthSwap || []), 'reprise : 3 séries au maximum']; return s; }
// reprise : la charge proposée ne dépasse pas la dernière séance sur la zone concernée
function repKg(items) {
  const Z = repZones(); if (!Z.length) return items;
  items.forEach(it => { if (it.soin || !it.sug || !it.sug.up || !(mvZones(it.mv).some(z => Z.includes(z)))) return; const l = lastPerf(it.mv), kg = l ? Math.max(0, ...l.sets.map(z => +z.kg || 0)) : 0, r = l ? Math.max(0, ...l.sets.map(z => +z.reps || 0)) : 0;
    it.sets.forEach(z => { if (kg && +z.kg > kg) z.kg = kg; if (r && z.reps && !kg && +z.reps > r) z.reps = r; }); it.sug = { ...it.sug, up: 0, kg: kg || it.sug.kg, why: '🔄 Reprise : même charge que la dernière fois, pas d’augmentation sur cette zone.' }; });
  return items;
}
// séance libre : les soins sont les mêmes que dans la séance du jour ; ajoutés en renforcement, annoncés en cardio
function libreSoins(k) { const A = careSoins(); return A.length ? `<div class="mu small" style="margin:8px 2px 0;line-height:1.5">🩹 ${SPORTS[k].kind === 'cardio' ? 'Soins conseillés avant de partir' : `Soin${A.length > 1 ? 's' : ''} ajouté${A.length > 1 ? 's' : ''} au début`} : <b>${A.map(a => `${esc(mvName(a))} ${esc(itPlan(a))}`).join(', ')}</b> (${esc([...new Set(A.map(a => String(a.soin).toLowerCase()))].join(', '))}).</div>` : ''; }
// séance libre : prévenir avant, proposer sans choc, laisser libre
async function libreGo(k, nom) {
  const sp = SPORTS[k], car = sp.kind === 'cardio', r = sportRisk(k); nom = nom || sp.nom;
  if (r && !(await careAsk(nom, r))) return startPicker();
  closeSheet(); const so = careSoins().map(a => mvName(a)); if (so.length) setTimeout(() => toast(`🩹 ${car ? 'Avant de partir' : 'Soins ajoutés'} : ${so.join(', ')}`, 4500), 1600);
  startLive({ sport: k, nom, items: car ? null : careSoins().map(a => soinFit({ items: [{ sets: [] }] }, a)), blocks: car ? [] : null }, { ...(r ? { guarded: 1 } : {}), skipPrep: true });
}
