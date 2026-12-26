// ===================== Équipes et groupes (v25.0) : règles par sport, calendrier envoyé par le coach, groupes, tableau =====================

// ---------- 1. règles par sport autour d’un match, d’un combat ou d’une course ----------
// Muscles à garder frais : ce ne sont pas les mêmes au foot, en escalade ou au tir. `k` vide = tout le corps.
const EV_LEG = ['quadris', 'fessiers', 'ischios', 'mollets', 'adducteurs', 'abducteurs'], EV_BACK = ['dorsaux', 'milieudos', 'lombaires'];
const EVG = {
  J: { k: EV_LEG, n: 'les jambes', j2: 'Haut du corps ou séance courte : pas de jambes lourdes ni de sauts.' },
  E: { k: [...EV_LEG, 'epaules'], n: 'les jambes et les épaules', j2: 'Dos, bras et gainage, ou séance courte : ni jambes lourdes, ni sauts, ni épaules fatiguées.' },
  H: { k: ['dorsaux', 'milieudos', 'biceps', 'triceps', 'avantbras', 'epaules', 'pecs'], n: 'les bras, le dos et les épaules', j2: 'Jambes, gainage ou mobilité : ménage tes doigts, tes bras et tes épaules.' },
  D: { k: ['lombaires', 'epaules', 'avantbras', 'trapezes'], n: 'le dos et les épaules', j2: 'Séance courte : ni dos ni épaules fatigués.' },
  R: { k: [...EV_LEG, ...EV_BACK], n: 'les jambes et le dos', j2: 'Séance courte : ni jambes ni dos lourds.' },
  T: { k: null, n: 'tout le corps', j2: 'Séance courte et technique : rien de lourd, garde ta fraîcheur.' },
};
// [muscles, jours allégés avant, jours de récupération après, options] : c = choc à la tête possible, a = dernière semaine allégée (épreuve datée), p = catégories de poids
// Foot et rugby : récupération plus longue que les autres sports collectifs (Doeven et al. 2018). Dernière semaine : moins de volume, même intensité (Bosquet et al. 2007).
const SPR = {
  foot: ['J', 2, 2, 'c'], rugby: ['J', 2, 2, 'c'], basket: ['J', 2, 1, ''], volley: ['E', 2, 1, ''], hand: ['E', 2, 1, 'c'],
  tennis: ['E', 2, 1, ''], padel: ['E', 2, 1, ''],
  boxe: ['T', 2, 2, 'cp'], muaythai: ['T', 2, 2, 'cp'], mma: ['T', 2, 2, 'cp'], judo: ['T', 2, 1, 'cp'], grappling: ['T', 2, 1, 'cp'], karate: ['T', 2, 1, 'cp'], escrime: ['J', 2, 1, ''],
  escalade: ['H', 2, 1, ''], calisthenie: ['H', 2, 1, ''], surf: ['H', 1, 1, ''], ski: ['J', 2, 1, 'c'], equitation: ['R', 1, 1, 'c'], golf: ['D', 1, 1, ''], tir: ['D', 1, 1, ''],
  trail: ['J', 2, 2, 'a'], triathlon: ['J', 2, 2, 'a'], aviron: ['R', 2, 1, 'a'], sprint: ['J', 2, 1, 'a'], danse: ['J', 2, 1, ''],
};
const evRule = k => { const r = SPR[k] || ['J', 2, 1, '']; return { g: EVG[r[0]], pre: r[1], post: r[2], choc: r[3].includes('c'), tap: r[3].includes('a'), kg: r[3].includes('p') }; };
const evFem = W => ['course', 'compétition'].includes(W[0]), evThe = W => (evFem(W) ? 'de la ' : 'du ') + W[0], evWk = sp => (sp ? evW(sp) : EVW.compet);
// zones sensibles d’un sport (les mêmes mots que l’alerte « déconseillé »)
const evZones = k => (SPEC[k] ? Object.keys(SPEC_Z).filter(z => SPEC_Z[z].test(SPEC[k].risques)) : []);
function evRuleLines(sp) {
  const R = evRule(sp), W = evWk(sp);
  return [...(R.tap ? [`<b>La dernière semaine</b> avant une ${W[0]} datée : une série de moins par exercice, avec les mêmes charges.`] : []), ...(R.pre >= 2 ? [`<b>2 jours avant</b> : ${R.g.n} en plus léger (−15 %, une série de moins).`] : []),
    '<b>La veille</b> : repos ou 20 minutes de mobilité.', `<b>Le jour ${evThe(W)}</b> : pas de séance.`, '<b>Le lendemain</b> : récupération.', ...(R.post >= 2 ? [`<b>2 jours après</b> : ${R.g.n} encore en plus léger.`] : [])];
}

// ---------- 2. le calendrier : le sien (S.season) et celui du coach (S.myCoach.sea) se complètent, sans jamais s’écraser ----------
const evDow = d => (parseD(d).getDay() + 6) % 7;
function seaList() {
  const s = S.season, M = S.myCoach, L = []; if (s && s.phase && s.phase !== 'off') L.push({ sp: s.sport, phase: s.phase, wd: s.wd || [], D: s.dates || [], skip: s.skip || [] });
  if (M && M.seaOn && M.sea) M.sea.L.forEach(x => L.push({ sp: x.sp, phase: x.phase, wd: x.wd, D: x.dates.map(z => z.d), skip: x.skip, no: M.seaAbs || [], co: x }));
  return L.filter(x => x.wd.length || x.D.length);
}
function evAt(d, L) { return (L || seaList()).find(x => x.phase !== 'treve' && !(x.no && x.no.includes(d)) && (x.D.includes(d) || (x.wd.includes(evDow(d)) && !x.skip.includes(d)))) || null; }
// où tombe ce jour par rapport au match le plus proche : match, veille, lendemain, j2 (dans 2 jours), p2 (il y a 2 jours), sem (dernière semaine avant une épreuve datée)
function evCtx(d) {
  d = d || today(); const L = seaList(); if (!L.length) return null; const at = n => evAt(ymdAdd(d, n), L), G = (k, e) => ({ k, e }); let e;
  if ((e = at(0))) return G('match', e); if ((e = at(1))) return G('veille', e); if ((e = at(-1))) return G('lendemain', e);
  if ((e = at(2)) && evRule(e.sp).pre >= 2) return G('j2', e); if ((e = at(-2)) && evRule(e.sp).post >= 2) return G('p2', e);
  for (let n = 2; n <= 7; n++) if ((e = at(n)) && evRule(e.sp).tap && e.D.includes(ymdAdd(d, n))) return G('sem', e);
  return null;
}
// jour où l’appli ne place pas de séance (sauf rééducation)
const evBusy = d => ['match', 'veille', 'lendemain'].includes(matchCtx(d));
const evWe = e => (e && e.co && !e.sp ? EVW.compet : evW((e && e.sp) || undefined));
function evTxt(d) {
  const c = evCtx(d); if (!c) return null; const W = evWe(c.e), R = evRule(c.e.sp);
  return { match: [W[3], 'Jour de ' + W[0], `Pas de séance : échauffement complet avant ${evFem(W) ? 'la' : 'le'} ${W[0]}.`], veille: ['🔋', 'Veille de ' + W[0], 'Repos ou 20 min de mobilité et d’activation légère, rien de lourd.'],
    lendemain: ['🧘', 'Lendemain de ' + W[0], `Récupération : marche, vélo léger, mobilité.${R.choc ? ' Choc à la tête hier ? Pas de sport avant un avis médical.' : ''}`], j2: ['📅', W[2] + ' dans 2 jours', R.g.j2],
    p2: ['📅', `${W[2]} il y a 2 jours`, `Récupération en cours : ${R.g.n} en plus léger.`], sem: ['🏁', W[2] + ' cette semaine', 'Une série de moins par exercice, mêmes charges, pour garder de la fraîcheur le jour J.'] }[c.k];
}
// muscles à laisser tranquilles aujourd’hui (séance du jour générée par l’appli)
function evSpare(pk) { const c = evCtx(); if (!c || !['j2', 'p2', 'lendemain'].includes(c.k)) return false; const k = evRule(c.e.sp).g.k; return !!k && k.includes(pk); }
// prochains rendez-vous d’un calendrier { phase, wd, skip, dates:[{d,x}] }
function evNext(x, n = 5, no = []) {
  const R = []; if (!x || x.phase === 'treve') return R;
  for (let i = 0, d = today(); i < 366 && R.length < n; i++, d = ymdAdd(d, 1)) { const z = (x.dates || []).find(y => y.d === d); if (z || ((x.wd || []).includes(evDow(d)) && !(x.skip || []).includes(d))) R.push({ d, x: (z && z.x) || '', dt: !!z, off: no.includes(d) }); } return R;
}
const evIn = d => { const n = -daysSince(d); return n <= 0 ? 'aujourd’hui' : n === 1 ? 'demain' : `dans ${n} jours`; }, evDay = d => fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' }), evDayS = d => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' });
// calendrier reçu d’un autre téléphone, ou relu du stockage : tout est vérifié
const evYmd = v => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') && !isNaN(Date.parse(v)) ? v : '');
function seaClean(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.L)) return null; const T = (x, n) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n);
  return { t: +o.t || 0, L: o.L.slice(0, 6).filter(x => x && typeof x === 'object').map(x => ({ n: T(x.n, 30), sp: Object.prototype.hasOwnProperty.call(SPEC, x.sp) ? x.sp : '', phase: ['pre', 'saison', 'treve'].includes(x.phase) ? x.phase : 'saison',
    wd: [...new Set((Array.isArray(x.wd) ? x.wd : []).map(Number).filter(n => Number.isInteger(n) && n >= 0 && n < 7))].sort(), skip: (Array.isArray(x.skip) ? x.skip : []).map(evYmd).filter(Boolean).slice(0, 60),
    dates: (Array.isArray(x.dates) ? x.dates : []).map(z => ({ d: evYmd((z || {}).d), x: T((z || {}).x, 40) })).filter(z => z.d).sort((a, b) => (a.d < b.d ? -1 : 1)).slice(0, 80) })) };
}

// ---------- 3. côté joueur : le calendrier du coach se propose une fois, puis suit tout seul ----------
const seaNew = () => { const m = CMSG, M = S.myCoach; return m && M && m.sea && (!M.sea || m.sea.t > M.sea.t) ? m.sea : null; }, seaOnly = m => !!(m && m.sea && !m.pid && !m.note);
const seaAsk = () => { const M = S.myCoach, x = seaNew(); return x && x.L.length && !M.seaOn && !M.seaNo ? x : null; };
function seaSync() {
  const M = S.myCoach, m = CMSG; if (!M || !m || !m.sea) return; const x = seaNew(), done = s => { if (seaOnly(m) && ['', 'recu', undefined].includes(M.st[m._t])) { M.st[m._t] = s; M.ackErr = 1; } };
  if (M.seaOn && x) { const had = M.sea && M.sea.L.length; M.sea = x; done('applique'); toast(x.L.length ? `📅 Calendrier ${had ? 'mis à jour' : 'reçu'} de ${M.n}` : `📅 ${M.n} a retiré son calendrier`, 4000); }
  else if (M.seaOn) done('applique'); else if (M.seaNo) done('refuse'); else if (x && !x.L.length) { M.sea = x; done('lu'); }
}
async function seaYes() { const M = S.myCoach, m = CMSG; if (!M || !m || !m.sea) return; M.seaOn = 1; delete M.seaNo; M.sea = m.sea; save(); coachBadge(); render(); toast('📅 Calendrier suivi : tes séances s’organisent autour', 3500); if (seaOnly(m)) await coachAck('applique'); }
async function seaNon() { const M = S.myCoach, m = CMSG; M.seaNo = 1; save(); coachBadge(); render(); toast('D’accord. Tu pourras le suivre plus tard dans Moi › Mon coach.', 3500); if (seaOnly(m)) await coachAck('refuse'); }
async function seaStop() { if (!(await ask('Ne plus suivre le calendrier de ton coach ?\n\nTes séances ne s’organisent plus autour de ses dates. Ton propre calendrier ne change pas.', { ok: 'Ne plus suivre' }))) return; const M = S.myCoach; delete M.seaOn; delete M.sea; delete M.seaAbs; M.seaNo = 1; save(); render(); }
function seaAbs(d, here) { const M = S.myCoach; M.seaAbs = (M.seaAbs || []).filter(x => x !== d && x >= today()); if (!here) M.seaAbs.push(d); save(); render(); toast(here ? '✅ Présence notée' : 'Absence notée : ton coach la verra', 3000); }
const seaName = x => `${x.n ? esc(x.n) : 'Calendrier'}${SPEC[x.sp] ? `<span class="mu"> · ${esc(SPEC[x.sp].nom)}</span>` : ''}`;
function coachSeaCard() {
  const x = seaAsk(), M = S.myCoach; if (!x) return '';
  return `<div class="card coach-in" style="border-color:rgba(129,140,248,.7);margin-bottom:13px"><b>📅 ${esc(M.n)} t’envoie un calendrier</b>${x.L.map(y => { const E = evNext(y, 3), W = evWk(y.sp); return `<div class="small" style="margin-top:8px"><b>${seaName(y)}</b>${E.map(e => `<div>${evDayS(e.d)}${e.x ? ` <span class="mu">· ${esc(e.x)}</span>` : ''}</div>`).join('') || `<div class="mu">${y.phase === 'treve' ? 'Trêve en ce moment' : `Aucun${evFem(W) ? 'e' : ''} ${W[0]} à venir`}</div>`}</div>`; }).join('')}
    <p class="mu small" style="line-height:1.5;margin:8px 0 0">Si tu le suis, tes séances s’organisent autour : veille légère, récupération le lendemain. Les changements arrivent ensuite tout seuls.</p>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="seaYes()">Suivre</button><button class="btn ghost" onclick="seaNon()">Non merci</button></div></div>`;
}
// dans Moi › Mon coach
function seaSection() {
  const M = S.myCoach; if (!M) return ''; if (!M.seaOn) return CMSG && CMSG.sea && CMSG.sea.L.length && M.seaNo ? `<h3 class="sec">Calendrier</h3><button class="li" onclick="seaYes()"><span class="em">📅</span><span class="t"><b>Suivre le calendrier de ${esc(M.n)}</b><small>Tes séances s’organisent autour de ses dates</small></span>${ic('right')}</button>` : '';
  const L = (M.sea || { L: [] }).L; return `<h3 class="sec">Calendrier</h3>${L.map(y => { const E = evNext(y, 4, M.seaAbs || []); return `<div class="card"><b>${seaName(y)}</b>${E.map(e => `<label class="row tgl"><span style="flex:1" class="small">${evDayS(e.d)}${e.x ? ` · ${esc(e.x)}` : ''}<br><span class="mu tiny">${e.off ? 'absence signalée à ton coach' : evIn(e.d)}</span></span><span class="mu tiny">${e.off ? 'Absence' : 'Présence'}</span><input type="checkbox" aria-label="Présence le ${evDay(e.d)}" ${e.off ? '' : 'checked'} onchange="seaAbs('${e.d}',this.checked)"></label>`).join('') || `<div class="mu small" style="margin-top:6px">${y.phase === 'treve' ? 'Trêve : programme normal.' : 'Aucune date à venir.'}</div>`}</div>`; }).join('') || '<div class="card mu small">Ton coach n’a pas de calendrier en ce moment.</div>'}
    <div class="mu tiny" style="margin:8px 4px;line-height:1.5">Décoche une date où tu ne viendras pas : ton coach le voit, et tes séances ne sont plus allégées pour ce jour. <button class="lnk" onclick="seaStop()">Ne plus suivre</button></div>`;
}

// ---------- 4. côté coach : les groupes (gardés sur son téléphone) ----------
let GED = null, CED = null;
const cGrps = () => (S.coach && S.coach.grp) || [], cGrp = id => cGrps().find(g => g.id === id), cGM = g => (CLIST || []).filter(c => g.m.includes(c.id)), nMb = n => `${n} membre${n > 1 ? 's' : ''}`;
const cGIc = g => (SPEC[g.sp] ? SPEC[g.sp].ic : '👥'), cNmId = id => cName(CDATA[id]);
const SP_CAT = [['collectif', 'Sports collectifs'], ['raquette', 'Raquette'], ['combat', 'Combat'], ['endurance', 'Endurance'], ['nature', 'Nature'], ['precision', 'Précision'], ['art', 'Force, vitesse, danse']];
function cGrpForm(id) { const g = id && cGrp(id); GED = g ? { id, n: g.n, sp: g.sp, m: g.m.slice() } : { id: '', n: '', sp: (cGrps().at(-1) || {}).sp || '', m: [] }; cGrpDraw(); }
function cGrpDraw() {
  const E = GED, L = (CLIST || []).slice().sort((a, b) => cNmId(a.id).localeCompare(cNmId(b.id))), el = $('.sheet'), top = $('#cgN') && el ? el.scrollTop : 0;
  sheet(`<h2>${E.id ? 'Modifier le groupe' : 'Nouveau groupe'}</h2><label class="f">Nom<input class="in" id="cgN" maxlength="30" value="${esc(E.n)}" placeholder="ex. Seniors, Gardiens, Retour de blessure"></label>
    <label class="f">Sport<select class="in" id="cgS" onchange="GED.n=$('#cgN').value;GED.sp=this.value;cGrpDraw()"><option value="">Plusieurs sports, ou aucun en particulier</option>${SP_CAT.map(([c, l]) => `<optgroup label="${l}">${Object.keys(SPEC).filter(k => SPEC[k].cat === c).map(k => `<option value="${k}" ${E.sp === k ? 'selected' : ''}>${esc(SPEC[k].nom)}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <div class="mu tiny" style="line-height:1.5">${E.sp ? `Règles ${esc(SPEC[E.sp].nom)} : ${evRule(E.sp).g.n} à garder frais avant ${evFem(evW(E.sp)) ? 'une' : 'un'} ${evW(E.sp)[0]}, zones sensibles suivies : ${esc(SPEC[E.sp].risques.toLowerCase())}.` : 'Le sport règle ce que l’appli allège avant et après une compétition, et les zones à surveiller.'}</div>
    <h3 class="sec">Membres <span class="mu tiny" id="cgC">${E.m.length}</span></h3>${L.length ? `<div class="card">${L.map(c => `<label class="row tgl"><span style="flex:1" class="small">${esc(cNmId(c.id))}</span><input type="checkbox" ${E.m.includes(c.id) ? 'checked' : ''} onchange="cGrpM('${c.id}',this.checked)"></label>`).join('')}</div>` : '<div class="card mu small">Aucun client pour l’instant : crée le groupe, puis ajoute-les quand ils t’ont rejoint.</div>'}
    <div class="mu tiny" style="margin:8px 4px;line-height:1.5">Un client peut être dans plusieurs groupes. Il ne voit jamais les autres membres ; il voit le nom du groupe si tu lui envoies un calendrier.</div>
    <div id="cgErr"></div><button class="btn pri w" onclick="cGrpSave()">${E.id ? 'Enregistrer' : 'Créer le groupe'}</button>${E.id ? `<button class="btn dan w" style="margin-top:21px" onclick="cGrpDel('${E.id}')">Supprimer le groupe</button>` : ''}`);
  if (top && $('.sheet')) $('.sheet').scrollTop = top;
}
function cGrpM(id, on) { GED.m = GED.m.filter(x => x !== id); if (on) GED.m.push(id); const e = $('#cgC'); if (e) e.textContent = GED.m.length; }
function cGrpSave() {
  const E = GED, n = $('#cgN').value.trim().slice(0, 30); if (n.length < 2) return cFail('cgErr', 'Donne un nom au groupe (2 lettres au moins).');
  if (cGrps().some(g => g.id !== E.id && g.n.toLowerCase() === n.toLowerCase())) return cFail('cgErr', 'Tu as déjà un groupe avec ce nom.'); if (!E.id && cGrps().length >= 30) return cFail('cgErr', '30 groupes au plus.');
  let g = E.id && cGrp(E.id); if (!g) { g = { id: 'g' + rid(8) }; S.coach.grp = cGrps().concat(g); } Object.assign(g, { n, sp: E.sp, m: E.m }); GED = null; save(); closeSheet();
  const P = cSeaTodo(); if (route.v === 'coach' && route.s === 'g') render(); else go('coach', { s: 'g', g: g.id }); toast(P.length ? '✅ Groupe enregistré. Le calendrier est à envoyer.' : '✅ Groupe enregistré', 3000);
}
async function cGrpDel(id) {
  const g = cGrp(id); if (!(await ask(`Supprimer le groupe « ${g.n} » ?\n\nTes clients restent dans « Mes clients », avec leurs programmes.${g.cal ? ' Le calendrier du groupe leur est retiré.' : ''}`, { ok: 'Supprimer', danger: true }))) return;
  S.coach.grp = cGrps().filter(x => x.id !== id); save(); closeSheet(); go('coach'); const P = cSeaTodo(); if (P.length) cSeaSend(P);
}
function cGrpForget(id) { cGrps().forEach(g => { g.m = g.m.filter(x => x !== id); }); ['seaT', 'abs'].forEach(k => { if (S.coach[k]) delete S.coach[k][id]; }); }

// ---------- 5. le calendrier du groupe : saisi une fois, joint à chaque envoi ----------
// Un seul envoi existe par client : le calendrier voyage donc avec tous les envois (message, programme, bilan). Rien ne se perd si l’envoi est remplacé avant d’être lu.
const seaFrom = (L, d) => JSON.stringify(L.map(x => ({ ...x, skip: x.skip.filter(z => z >= d), dates: x.dates.filter(z => z.d >= d) })));
function seaFor(id) {
  const old = ymdAdd(today(), -3), L = seaClean({ L: cGrps().filter(g => g.cal && g.m.includes(id)).map(g => ({ n: g.n, sp: g.sp, ...g.cal, dates: (g.cal.dates || []).filter(z => z.d >= old), skip: (g.cal.skip || []).filter(z => z >= old) })) }).L, P = ((S.coach || {}).seaT || {})[id];
  if (!L.length && !P) return null; return { t: P && seaFrom(P.L, today()) === seaFrom(L, today()) ? P.t : Math.max(Date.now(), P ? P.t + 1 : 0), L };
}
function seaMark(id, sea) { S.coach.seaT = S.coach.seaT || {}; S.coach.seaT[id] = { ...sea, at: Date.now() }; }
// clients qui n’ont pas encore la dernière version (groupe modifié, nouveau membre, envoi retiré)
function cSeaTodo(ids) {
  return (CLIST || []).filter(c => !ids || ids.includes(c.id)).filter(c => { const x = seaFor(c.id), P = (S.coach.seaT || {})[c.id]; if (!x) return false; if (!P || P.t !== x.t) return !!(P || x.L.length); return !c.mt && x.L.length > 0 && Date.now() - (P.at || 0) > 12e4; }).map(c => c.id);
}
function cCalForm(gid) { const g = cGrp(gid); CED = { g: gid, ...JSON.parse(JSON.stringify(g.cal || { phase: 'saison', wd: [], skip: [], dates: [] })) }; CED.dates = CED.dates.filter(z => z.d >= today()); cCalDraw(); }
function cCalDraw() {
  const E = CED, g = cGrp(E.g), W = evWk(g.sp), E8 = evNext(E, 8), el = $('.sheet'), top = $('#ccD') && el ? el.scrollTop : 0, J = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'], n = cGM(g).length;
  sheet(`<h2>Calendrier · ${esc(g.n)}</h2><p class="mu small" style="line-height:1.5">Tu le saisis une fois. Chaque membre le reçoit, et ses séances s’organisent autour.</p>
    <label class="f">Période</label><div class="chips" style="flex-wrap:wrap">${[['pre', 'Préparation'], ['saison', 'En saison'], ['treve', 'Trêve']].map(([k, l]) => `<button class="chip ${E.phase === k ? 'on' : ''}" aria-pressed="${E.phase === k}" onclick="CED.phase='${k}';cCalDraw()">${l}</button>`).join('')}</div>${E.phase === 'treve' ? '<div class="mu tiny" style="margin-top:6px">Trêve : les dates sont gardées, mais ne comptent pas.</div>' : ''}
    <label class="f">Jour de ${W[0]} habituel</label><div class="chips" style="flex-wrap:wrap">${J.map((l, i) => `<button class="chip ${E.wd.includes(i) ? 'on' : ''}" aria-pressed="${E.wd.includes(i)}" onclick="cCalWd(${i})">${l}</button>`).join('')}</div>
    <label class="f">Ajouter ${evFem(W) ? 'une' : 'un'} ${W[0]}</label><div class="grid2" style="gap:8px"><input class="in" type="date" id="ccD" min="${today()}" aria-label="Date"><input class="in" id="ccX" maxlength="40" placeholder="Adversaire, lieu" aria-label="Adversaire ou lieu, facultatif"></div><button class="btn w" style="margin-top:8px" onclick="cCalAdd()">Ajouter cette date</button>
    <h3 class="sec">À venir</h3>${E8.length ? `<div class="card">${E8.map(e => `<div class="row gev"><span style="flex:1" class="small"><b>${evDayS(e.d)}</b>${e.x ? ` · ${esc(e.x)}` : ''}<br><span class="mu tiny">${evIn(e.d)}${e.dt ? '' : ', jour habituel'}</span></span><button class="btn sm ghost" aria-label="Retirer le ${evDay(e.d)}" onclick="cCalDel('${e.d}')">Retirer</button></div>`).join('')}</div>` : `<div class="mu small">${E.phase === 'treve' ? 'Rien pendant la trêve.' : 'Aucune date : choisis un jour habituel ou ajoute une date.'}</div>`}
    <details class="fin-more" style="margin-top:12px"><summary>Ce que l’appli fait autour ${evFem(W) ? 'd’une' : 'd’un'} ${W[0]}</summary>${cRuleHtml(g.sp)}</details>
    <div id="ccErr"></div><button class="btn pri w" style="margin-top:14px" id="ccGo" onclick="cCalSave(this)">${n ? `Enregistrer et envoyer à ${n > 1 ? 'tous (' + n + ')' : esc(cNmId(cGM(g)[0].id))}` : 'Enregistrer'}</button>${g.cal ? `<button class="btn dan w" style="margin-top:21px" onclick="cCalSave(this,1)">Retirer ce calendrier</button>` : ''}`);
  if (top && $('.sheet')) $('.sheet').scrollTop = top;
}
function cCalWd(i) { const E = CED; E.wd = E.wd.includes(i) ? E.wd.filter(x => x !== i) : [...E.wd, i].sort(); E.skip = E.skip.filter(d => E.wd.includes(evDow(d))); cCalDraw(); }
function cCalAdd() { const d = evYmd($('#ccD').value), x = $('#ccX').value.trim().slice(0, 40); if (!d || d < today()) return cFail('ccErr', 'Choisis une date à venir.'); if (CED.dates.length >= 80) return cFail('ccErr', '80 dates au plus.'); CED.dates = CED.dates.filter(z => z.d !== d).concat({ d, x }).sort((a, b) => (a.d < b.d ? -1 : 1)); CED.skip = CED.skip.filter(z => z !== d); cCalDraw(); }
function cCalDel(d) { const E = CED; E.dates = E.dates.filter(z => z.d !== d); if (E.wd.includes(evDow(d))) E.skip = [...new Set([...E.skip, d])].sort(); cCalDraw(); }
async function cCalSave(b, del) {
  const E = CED, g = cGrp(E.g); if (!del && !E.wd.length && !E.dates.length) return cFail('ccErr', 'Choisis un jour habituel ou ajoute une date.');
  if (del && !(await ask('Retirer ce calendrier ?\n\nLes séances de tes clients ne s’organisent plus autour de ces dates.', { ok: 'Retirer', danger: true }))) return;
  if (del) delete g.cal; else g.cal = { phase: E.phase, wd: E.wd, skip: E.skip, dates: E.dates }; save(); const P = cSeaTodo(); if (P.length) { b.disabled = true; await cSeaSend(P, b); } else toast('✅ Calendrier enregistré');
  CED = null; closeSheet(); render();
}
// envoi du calendrier seul : ce que le client n’a pas encore lu ou appliqué reste joint
async function cSeaSend(ids, b) {
  let ok = 0, err = ''; const S0 = b && b.textContent; if (b) b.disabled = true;
  for (const w of ids) {
    if (b) b.textContent = `Envoi ${ok + 1} sur ${ids.length}…`;
    try { const cur = await cCur(w), st = (cur && cur._st) || '', live = cur && cur.pid && !['applique', 'refuse'].includes(st), note = cur && cur.note && (live || !['lu', 'applique', 'refuse', 'plus_tard'].includes(st));
      await cDep(w, { v: 2, edit: 0, pid: null, diff: null, start: today(), note: '', from: S.coach.space.n, ...(live ? { pid: cur.pid, start: cur.start, diff: cur.diff, ...(cur.plan ? { plan: cur.plan } : {}) } : {}), ...(note ? { note: cur.note, ...(cur.bil ? { bil: 1 } : {}) } : {}) }); ok++; }
    catch (e) { err = cErr(e); }
  }
  save(); if (b) { b.disabled = false; b.textContent = S0; } if (err) cWarn(`Calendrier envoyé à ${ok} sur ${ids.length} : ${err}`, () => cSeaSend(cSeaTodo())); else toast(`✅ Calendrier envoyé à ${ok} client${ok > 1 ? 's' : ''}`, 3500); if (route.v === 'coach' && !$('#sheetBg')) render(); return !err;
}
function cSeaTip(ids) { const P = cSeaTodo(ids); return P.length ? `<div class="tip" style="margin-top:12px;line-height:1.5"><b>Calendrier à envoyer</b><br>${P.length > 3 ? `${P.length} clients n’ont` : `${P.map(i => esc(cNmId(i))).join(', ')} ${P.length > 1 ? 'n’ont' : 'n’a'}`} pas encore la dernière version.<button class="btn sm pri w" style="margin-top:8px" onclick="cSeaSend(${esc(JSON.stringify(P))},this)">Envoyer</button></div>` : ''; }

// ---------- 6. le tableau : une ligne par personne, avant l’entraînement ----------
// Charge = minutes × effort ressenti. Comparée à son habitude (les 4 semaines d’avant, sur les semaines réellement couvertes), à partir de 2 semaines de recul.
function cLoad(d) {
  if (!d || !Array.isArray(d.sessions)) return null; const L = d.sessions.map(s => ({ n: daysSince(s.d), dur: s.dur || 0, l: (s.dur || 0) * (s.rpe || 6), rpe: s.rpe })).filter(s => s.n >= 0), A = L.filter(s => s.n < 7), B = L.filter(s => s.n >= 7 && s.n < 35), span = Math.min(28, Math.max(0, ...L.map(s => s.n)) - 6);
  const v = Math.round(A.reduce((a, s) => a + s.l, 0)), h = span >= 14 && B.length ? Math.round(B.reduce((a, s) => a + s.l, 0) / (span / 7)) : null; return { n: A.length, min: Math.round(A.reduce((a, s) => a + s.dur, 0)), v, h, p: h ? Math.round((v / h - 1) * 100) : null, no: A.filter(s => !s.rpe).length };
}
const cAbsOf = (id, d) => ((S.coach.abs || {})[id] === today() ? 'noté par toi' : d && d.cal && (d.cal.abs || []).includes(today()) ? 'signalé par le membre' : '');
// Disponible = rien de signalé. Ce n’est pas un avis médical, et l’écran le dit.
function cAvail(c, d, g) {
  const K = (k, o, t, col, why) => ({ k, o, t, c: col, why: why.filter(Boolean) }), ab = cAbsOf(c.id, d), P = ((d && d.pain) || []).filter(p => p.lvl > 0).sort((a, b) => b.lvl - a.lvl), Z = evZones(g.sp).map(z => ZONES[z]);
  const pt = P.map(p => `${p.z} ${p.lvl}/10${p.lvl < CPAIN && Z.includes(p.z) && SPEC[g.sp] ? ', zone sensible dans ce sport' : ''}`).join(' · '), ds = cLastDays(d);
  if (ab) return K('abs', 2, 'Absence', '#94a3b8', [ab, pt]); if (!d) return K('ask', 1, 'À demander', '#94a3b8', [cState(c, d).t]);
  if (P.some(p => p.lvl >= CPAIN)) return K('ada', 0, 'À adapter', '#fb7185', [pt, P[0].lvl >= 7 ? 'douleur forte : avis médical avant de jouer' : '']);
  if (d.prog && /^reh_/.test(d.prog.id || '')) return K('ada', 0, 'À adapter', '#fb7185', ['rééducation en cours', pt]);
  if (!('pain' in d)) return K('ask', 1, 'À demander', '#f59e0b', ['douleurs non partagées']); if (d.sessions && (ds == null ? !cFresh(d) : ds > CDROP)) return K('ask', 1, 'À demander', '#f59e0b', [ds == null ? 'aucune séance partagée' : `sans nouvelles depuis ${ds} jours`, pt]);
  return K('ok', 3, 'Disponible', '#4ade80', [pt]);
}
const cLoadTxt = l => (!l ? 'Séances non partagées' : !l.n ? 'Aucune séance notée en 7 jours' : `${l.n} séance${l.n > 1 ? 's' : ''}${l.min ? ` · ${hmin(l.min)} · charge ${nFr(l.v)}` : ''}${l.p != null && l.min ? ` <span${l.p > 30 ? ' class="hc" style="--hc:#f59e0b"' : ''}>(${l.p > 0 ? '+' : l.p < 0 ? '−' : ''}${Math.abs(l.p)} %)</span>` : ''}`);
function cGrpRow(c, d, g, nx) {
  const s = cAvail(c, d, g), w = nx && d && d.cal && (d.cal.abs || []).includes(nx.d) && nx.d !== today() ? `Absence prévue ${evDayS(nx.d)}` : '';
  return `<button class="li ccl gr-${s.k}" onclick="${d ? `coachClient('${c.id}')` : `coachClientWait('${c.id}')`}"><span class="t"><span class="ccl-h"><b>${esc(d ? cName(d) : 'Client')}</b><span class="hc ccl-s" style="--hc:${s.c}">${s.t}</span></span>${s.why.length ? `<small>${esc(s.why.join(' · ').replace(/^./, x => x.toUpperCase()))}</small>` : ''}${w ? `<small class="hc" style="--hc:#f59e0b">${w}</small>` : ''}${d ? `<small class="mu">${cLoadTxt(cLoad(d))}</small>` : ''}</span>${ic('right')}</button>`;
}
const cGrpSum = (g, R) => { const n = k => R.filter(x => x.k === k).length, a = n('ada'), q = n('ask'), b = n('abs'), o = n('ok'); return [o ? `<b>${o}</b> disponible${o > 1 ? 's' : ''}` : '', a ? `<b class="hc" style="--hc:#fb7185">${a}</b> à adapter` : '', q ? `<b class="hc" style="--hc:#f59e0b">${q}</b> à demander` : '', b ? `<b>${b}</b> absence${b > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · '); };
function cGrpLi(g) {
  const L = cGM(g), R = L.map(c => cAvail(c, CDATA[c.id], g)), nx = evNext(g.cal, 1)[0], W = evWk(g.sp);
  return `<button class="li ccl" onclick="go('coach',{s:'g',g:'${g.id}'})"><span class="em">${cGIc(g)}</span><span class="t"><b>${esc(g.n)}</b><small>${L.length ? cGrpSum(g, R) : 'Aucun membre pour l’instant'}</small>${nx ? `<small class="mu">${W[2]} ${evIn(nx.d)}${nx.x ? ` · ${esc(nx.x)}` : ''}</small>` : ''}</span>${ic('right')}</button>`;
}
function cGrpsHtml() { const G = cGrps(); return `<h3 class="sec">Mes groupes</h3>${G.map(cGrpLi).join('') || '<div class="mu small" style="margin:0 4px 8px;line-height:1.5">Une équipe, un créneau, des blessés : envoie la même chose à tous, et vois d’un coup d’œil qui est disponible.</div>'}<button class="btn w" onclick="cGrpForm()">${ic('plus')}Créer un groupe</button>`; }
// règles et contraintes du sport, en clair
function cRuleHtml(sp) {
  const R = evRule(sp), s = SPEC[sp]; return `<div class="small" style="line-height:1.6">${evRuleLines(sp).map(x => `<div class="cst"><span aria-hidden="true">•</span><span>${x}</span></div>`).join('')}</div>${s ? `<div class="small" style="line-height:1.6;margin-top:6px"><b>Zones sensibles</b> : ${esc(s.risques)}.<br><b>À développer</b> : ${esc(Array.isArray(s.qual) ? s.qual.join(', ') : s.qual)}.</div>` : ''}
    ${R.choc ? '<div class="small" style="line-height:1.6;margin-top:6px"><b>Choc à la tête</b> : on arrête tout de suite, et pas de reprise sans avis médical, même si ça va mieux.</div>' : ''}${R.kg ? '<div class="small" style="line-height:1.6;margin-top:6px"><b>Catégories de poids</b> : pas de perte rapide avant la pesée. Bogatyr ne propose rien pour ça, et jamais chez un mineur.</div>' : ''}
    <div class="mu tiny" style="margin-top:6px;line-height:1.5">Les séances que tu écris toi-même ne sont jamais allégées pour une compétition : c’est toi qui décides.</div>`;
}
function vGrp(C, g) {
  const L = cGM(g), nx = evNext(g.cal, 1)[0], W = evWk(g.sp), R = L.map(c => ({ c, d: CDATA[c.id] })).map(x => ({ ...x, s: cAvail(x.c, x.d, g) })).sort((a, b) => a.s.o - b.s.o || cName(a.d).localeCompare(cName(b.d))), sp = SPEC[g.sp], fo = L.filter(c => { const d = CDATA[c.id]; return d && d.cal && d.cal.t; }).length;
  let h = subHead('coach', 'Mes clients', esc(g.n)) + `<div class="csum">${sp ? `${sp.ic} ${esc(sp.nom)}` : 'Groupe'} · ${nMb(L.length)}</div>`; if (!CLIST) setTimeout(coachLoad, 0);
  h += `<div class="cc2 cg2"><div><div class="card gcal"><div class="row" style="gap:10px"><span style="flex:1;min-width:0">${nx ? `<small class="mu">Prochain${evFem(W) ? 'e' : ''} ${W[0]}</small><b>${evDay(nx.d).replace(/^./, x => x.toUpperCase())}</b><small>${evIn(nx.d)}${nx.x ? ` · ${esc(nx.x)}` : ''}</small>` : `<b>${g.cal ? (g.cal.phase === 'treve' ? 'Trêve' : 'Aucune date à venir') : 'Pas de calendrier'}</b><small class="mu">${g.cal ? 'Les séances suivent leur cours normal.' : `Entre tes ${W[1]} une fois : tout le groupe les reçoit.`}</small>`}</span><button class="btn sm" onclick="cCalForm('${g.id}')">${g.cal ? 'Modifier' : 'Créer'}</button></div>${g.cal && L.length ? `<div class="mu tiny" style="margin-top:8px">Suivi par ${fo} sur ${L.length}</div>` : ''}</div>`;
  h += cSeaTip(); if (CLERR) h += `<div class="card row" role="alert" style="gap:8px;margin-top:12px;border-color:rgba(244,63,94,.5)"><span class="small" style="flex:1">⚠️ Pas à jour : ${esc(CLERR)}</span><button class="btn sm" onclick="coachLoad()">Réessayer</button></div>`;
  const rule = `<details class="fin-more" style="margin-top:8px"><summary>Règles ${sp ? esc(sp.nom) : 'autour d’une compétition'}</summary>${cRuleHtml(g.sp)}</details>`;
  h += L.length ? `<button class="btn pri w" style="margin-top:12px" onclick="cwOpen('g:${g.id}')">Composer un programme</button><div class="grid2" style="margin-top:8px"><button class="btn" onclick="cAbsForm('${g.id}')">Absences du jour</button><button class="btn" onclick="cGrpForm('${g.id}')">Modifier le groupe</button></div>${rule}</div><div>
    <h3 class="sec">Avant l’entraînement</h3><div class="csum">${cGrpSum(g, R.map(x => x.s))}</div>${R.map(x => cGrpRow(x.c, x.d, g, nx)).join('')}
    <details class="fin-more" style="margin-top:8px"><summary>Comment lire ce tableau</summary><div class="small" style="line-height:1.6"><b>Disponible</b> : aucune douleur d’au moins ${CPAIN}/10 signalée. Ce n’est pas un avis médical : demande toujours avant de commencer.<br><b>À adapter</b> : douleur d’au moins ${CPAIN}/10, ou rééducation en cours.<br><b>À demander</b> : douleurs non partagées, ou plus de ${CDROP} jours sans séance notée.<br><b>Charge</b> : minutes × effort ressenti, sur 7 jours. Le pourcentage compare à son habitude ; au-dessus de +30 %, il passe en orange. Seules les séances notées dans Bogatyr comptent (pas celles venues de Strava). Sans effort noté, on compte 6/10.</div></details>`
    : `<div class="card small" style="margin-top:12px">Aucun membre pour l’instant.<div class="grid2" style="margin-top:8px"><button class="btn sm pri" onclick="cGrpForm('${g.id}')">Ajouter des membres</button><button class="btn sm" onclick="coachInvite()">Inviter</button></div></div>`;
  h += `${L.length ? '' : rule}</div></div><div class="mu tiny" style="text-align:center;margin:16px 0 8px">${CLT && !CLERR ? `À jour à ${new Date(CLT).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · ` : ''}<button class="lnk" onclick="coachLoad()">Actualiser</button></div>`;
  $('#view').innerHTML = h;
}
function cAbsForm(gid) { const g = cGrp(gid); sheet(`<h2>Absences du jour</h2><p class="mu small" style="line-height:1.5">Coche les absents. C’est gardé sur ton téléphone et effacé demain.</p><div class="card">${cGM(g).map(c => `<label class="row tgl"><span style="flex:1" class="small">${esc(cNmId(c.id))}</span><input type="checkbox" ${(S.coach.abs || {})[c.id] === today() ? 'checked' : ''} onchange="cAbsSet('${c.id}',this.checked)"></label>`).join('')}</div><button class="btn pri w" style="margin-top:12px" onclick="closeSheet();render()">Terminé</button>`); }
function cAbsSet(id, on) { const A = S.coach.abs = Object.fromEntries(Object.entries(S.coach.abs || {}).filter(x => x[1] === today())); if (on) A[id] = today(); else delete A[id]; save(); }

// ---------- 7. envoi à un groupe : qui sera adapté, et pourquoi ----------
const cTargets = () => (CSF.g ? CSF.to : [CSF.id, ...CSF.to]);
function cHits(pl) {
  const T = cTargets(); if (T.length === 1) return cPainHit(CDATA[T[0]], pl) + cMatHit(CDATA[T[0]], pl); const A = T.filter(i => cPainHit(CDATA[i], pl)), B = T.filter(i => cMatHit(CDATA[i], pl)), N = L => L.slice(0, 6).map(i => esc(cNmId(i))).join(', ') + (L.length > 6 ? ` et ${L.length - 6} autres` : '');
  return (A.length ? `<div class="tip" style="border-color:rgba(244,63,94,.55)">🤕 Des exercices touchent une zone douloureuse chez <b>${N(A)}</b> : l’appli les remplace ou les retire chez ${A.length > 1 ? 'ces personnes' : 'cette personne'} seulement.</div>` : '') + (B.length ? `<div class="tip" style="border-color:rgba(245,158,11,.55)">🧰 Il manque du matériel à <b>${N(B)}</b> : une version sans matériel est proposée quand elle existe.</div>` : '');
}
function cGrpTo(g) {
  const L = cGM(g); return `<details class="fin-more" ${OPEN.cto ? 'open' : ''} ontoggle="OPEN.cto=this.open"><summary>👥 <span id="csN">${CSF.to.length} sur ${nMb(L.length)}</span> · retirer quelqu’un</summary>${L.map(c => { const s = cAvail(c, CDATA[c.id], g); return `<label class="row tgl"><span style="flex:1" class="small">${esc(cNmId(c.id))}${s.k === 'ok' ? '' : `<br><span class="tiny hc" style="--hc:${s.c}">${s.t}</span>`}</span><input type="checkbox" ${CSF.to.includes(c.id) ? 'checked' : ''} onchange="cTo('${c.id}',this.checked)"></label>`; }).join('')}</details>`;
}
const cSpBtn = g => { const p = g && PROGRAMS.find(x => x.id === 'sp_' + g.sp); return p && CPK.sel !== p.id ? `<button class="li" style="margin-bottom:8px" onclick="cPick('${p.id}');cForm()"><span class="em">${p.ic}</span><span class="t"><b>${esc(p.nom)}</b><small>Faite pour ce sport · ${p.sem} semaines, ${p.freq} séances par semaine</small></span>${ic('right')}</button>` : ''; };
