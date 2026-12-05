// ===================== v8.0 — Corrections de l’audit : santé partout, saisies fiables, sécurité =====================

// ---------- remplaçant sûr d’un exercice (santé + douleurs du jour) ----------
function safeAlt(mv, zs) {
  const src = mvById(mv) || {}, bad = m => !m || m.id === mv || m.reh || mvRisk(m.id) || (zs && zs.length && mvZones(m.id).some(z => zs.includes(z)));
  const A = (typeof altsFor === 'function' ? altsFor(mv, 60) : []).filter(x => !bad(x)); let c = A.find(x => (x.niv || 1) <= (src.niv || 1)) || A[0]; if (c) return c;
  const pk = src.pk || [];
  c = LIB.filter(m => m.s === src.s && !bad(m) && (m.pk || []).some(k => pk.includes(k))).sort((a, b) => (a.niv || 1) - (b.niv || 1))[0]; if (c) return c;
  return ['shadow', 'climber', 'gainage', 'pontfessier', 'pompe', 'chatvache'].map(mvById).find(m => !bad(m)) || null;
}
// ---------- un programme convient-il au profil santé ? ----------
const IMPACT_RE = /cour|trottin|footing|sprint|fractionn|saut|burpee|corde|jump|bond/i;
function progHealthWhy(p) {
  if (!S.health || !S.health.done || p.reh) return null;
  const Z = healthZones(), low = ['genou', 'cheville', 'hanche'].filter(z => (Z[z] || 0) >= 2), S0 = p.seances && p.seances.length ? p.seances : p.weeks ? p.weeks[0] || [] : [];
  const impact = S0.filter(s => ['course', 'hiit'].includes(s.sport) && !s.items && (!s.blocks || IMPACT_RE.test(JSON.stringify(s.blocks))) || (s.sport === 'course')).length;
  if (low.length && impact / Math.max(1, S0.length) >= .3) return `course et sauts déconseillés pour l’instant (${low.map(z => H_ZONES()[z].toLowerCase()).join(', ')})`;
  const items = S0.flatMap(s => s.items || []); if (items.length) { const lost = items.filter(it => mvRisk(it.mv) && !safeAlt(it.mv)).length; if (lost / items.length > .25) return 'trop d’exercices à retirer pour vous protéger'; }
  if (typeof medHigh === 'function' && medHigh() && p.niv >= 3) return 'programme très intense : demandez d’abord l’avis de votre médecin';
  return null;
}
const progHealthOk = p => !progHealthWhy(p);
// ---------- WOD du jour compatible avec le profil ----------
function wodOfDay() {
  const d = Math.floor(Date.now() / 864e5), L = WODS.filter(w => !wodRisk(w, 'deb') && !wodRisk(w, 'sc'));
  const pool = L.length ? L : WODS; return pool[d % pool.length];
}
// ---------- échauffement cardio adapté ----------
function warmCardioTxt() {
  const Z = S.health && S.health.done ? healthZones() : {}, low = ['genou', 'cheville', 'hanche'].some(z => (Z[z] || 0) >= 2);
  return low ? '1 min 30 de cardio léger sans sauter (marche rapide, vélo ou rameur)' : '1 min 30 de cardio léger (jumping jacks, corde, rameur)';
}

// ---------- Modifier une séance enregistrée ----------
let ED = null;
function editSession(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; ED = JSON.parse(JSON.stringify(s)); edRender();
}
const edNum = v => { const n = +String(v).trim().replace(',', '.'); return String(v).trim() === '' ? '' : isFinite(n) ? n : NaN; };
function edRender() {
  const s = ED, sp = SPORTS[s.sport] || SPORTS.autre, sc = $('#sheetBg .sheet') ? $('#sheetBg .sheet').scrollTop : 0;
  sheet(`<h2>✏️ Modifier la séance</h2>
    <div class="grid2"><label class="f">Date<input class="in" type="date" max="${today()}" value="${s.date}" onchange="ED.date=this.value"></label><label class="f">Sport<select class="in" onchange="ED.sport=this.value;edRender()">${Object.entries(SPORTS).map(([k, v]) => `<option value="${k}" ${k === s.sport ? 'selected' : ''}>${v.ic} ${v.nom}</option>`).join('')}</select></label></div>
    <label class="f">Nom<input class="in" value="${esc(s.nom || '')}" maxlength="80" onchange="ED.nom=this.value"></label>
    <div class="grid3"><label class="f">Durée (min)<input class="in" inputmode="numeric" value="${s.dur || ''}" onchange="ED.dur=edNum(this.value)"></label><label class="f">Effort /10<input class="in" inputmode="numeric" value="${s.rpe || ''}" onchange="ED.rpe=edNum(this.value)"></label>${sp.dist ? `<label class="f">Distance (${sp.dist})<input class="in" inputmode="decimal" value="${s.dist != null ? String(s.dist).replace('.', ',') : ''}" onchange="ED.dist=edNum(this.value)"></label>` : '<span></span>'}</div>
    ${sp.deniv ? `<label class="f">Dénivelé + (m)<input class="in" inputmode="numeric" value="${s.deniv || ''}" onchange="ED.deniv=edNum(this.value)"></label>` : ''}
    ${(s.items || []).map((it, i) => { const timed = it.sets.some(z => z.sec != null); return `<div class="card" style="padding:10px 12px;margin-top:10px"><div class="row" style="justify-content:space-between"><b>${esc(it.n || mvName(it))}</b><button class="btn sm ghost" onclick="ED.items.splice(${i},1);edRender()" aria-label="Retirer l’exercice">🗑</button></div>
      ${it.sets.map((z, j) => `<div class="row ed-set"><span class="mu small" style="width:22px">${j + 1}</span>${timed ? `<input class="in" inputmode="numeric" value="${z.sec ?? ''}" onchange="ED.items[${i}].sets[${j}].sec=edNum(this.value)" aria-label="Secondes"><span class="mu small">s</span>` : `<input class="in" inputmode="numeric" value="${z.reps ?? ''}" onchange="ED.items[${i}].sets[${j}].reps=edNum(this.value)" aria-label="Répétitions"><span class="mu small">rép.</span><input class="in" inputmode="decimal" value="${z.kg === '' || z.kg == null ? '' : String(z.kg).replace('.', ',')}" onchange="ED.items[${i}].sets[${j}].kg=edNum(this.value)" aria-label="Kilos"><span class="mu small">kg</span>`}<button class="btn sm ghost" onclick="ED.items[${i}].sets.splice(${j},1);edRender()" aria-label="Supprimer la série">✕</button></div>${edCardRow(it, i, j)}`).join('')}
      <button class="btn sm ghost" onclick="const L2=ED.items[${i}].sets,l=L2.at(-1)||{reps:10};L2.push({...l,done:true,pr:false});edRender()">＋ Série</button></div>`; }).join('')}
    <div class="row" style="gap:8px;margin-top:10px"><input class="in" id="edAdd" list="edMv" placeholder="Ajouter un exercice…" style="margin:0"><datalist id="edMv">${LIB.slice(0, 1200).map(m => `<option value="${esc(m.n)}">`).join('')}</datalist><button class="btn" onclick="edAddMv()">Ajouter</button></div>
    <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn sm ghost" onclick="edAddAbs()">＋ 🔥 Abdos en 8 min (niveau 1)</button>${(S.templates || []).filter(t => t.items && t.items.length).length ? `<select class="in" style="margin:0;flex:1;min-width:150px" onchange="edAddTpl(this.value);this.value=''"><option value="">＋ Ajouter une séance type…</option>${S.templates.filter(t => t.items && t.items.length).map(t => `<option value="${t.id}">${esc(t.nom)}</option>`).join('')}</select>` : ''}</div>
    ${edCardioHtml(s)}
    <label class="f">Notes<textarea class="in" rows="2" onchange="ED.notes=this.value">${esc(s.notes || '')}</textarea></label>
    <div class="grid2" style="margin-top:12px"><button class="btn" onclick="ED=null;closeSheet()">Annuler</button><button class="btn pri" onclick="edSave()">${ic('check')}Enregistrer</button></div>`);
  const sh = $('#sheetBg .sheet'); if (sh) sh.scrollTop = sc;
}
function edAddAbs() {
  ED.items = ED.items || []; if (ED.items.some(it => it.n === ABS8[0].n) && !confirm('Les abdos en 8 minutes sont déjà dans cette séance. Les ajouter encore ?')) return;
  ABS8.forEach(x => ED.items.push({ mv: x.mv, n: x.n, rest: x.rest || 0, sets: [{ reps: 30, done: true }] }));
  if (!ED.dur || ED.dur < 8) ED.dur = (+ED.dur || 0) + 8; toast('🔥 8 exercices ajoutés (30 reps) : ajustez si besoin'); edRender();
}
function edAddTpl(id) { const t = S.templates.find(x => x.id === id); if (!t) return; ED.items = ED.items || []; t.items.forEach(it => ED.items.push({ mv: it.mv, n: it.n, rest: it.rest || 90, sets: (it.sets || []).map(z => ({ reps: z.reps, kg: z.kg, sec: z.sec, done: true })) })); toast('Séance type ajoutée'); edRender(); }
function edCardRow(it, i, j) {
  const u = CARD_U[it.mv]; if (!u) return ''; const z = it.sets[j], f = (k, lab) => `<label class="f" style="margin:0;flex:1;font-size:11px">${lab}<input class="in" style="margin:2px 0 0;padding:6px 8px" inputmode="numeric" value="${z[k] ?? ''}" onchange="ED.items[${i}].sets[${j}].${k}=edNum(this.value)"></label>`;
  return `<div class="row" style="gap:6px;margin:0 0 6px 30px">${f('cnt', u.c)}${f('spm', u.r)}${u.m ? f('m', 'Mètres') : ''}</div>`;
}
function edCardioHtml(s) {
  const u = SPORT_CU[s.sport]; if (!u) return ''; const c = s.cardio || [];
  return `<div class="card" style="padding:10px 12px;margin-top:10px"><b>⏳ Rythme et ${esc(u.w)}</b>${c.map((x, q) => `<div class="row" style="gap:6px;margin-top:6px;align-items:flex-end">
    <label class="f" style="margin:0;flex:1;font-size:11px">Répét.<input class="in" style="margin:2px 0 0;padding:6px 8px" inputmode="numeric" value="${x.k ?? 1}" onchange="ED.cardio[${q}].k=edNum(this.value)"></label>
    <label class="f" style="margin:0;flex:1;font-size:11px">Durée (min)<input class="in" style="margin:2px 0 0;padding:6px 8px" inputmode="decimal" value="${x.w ? String(+(x.w / 60).toFixed(2)).replace('.', ',') : ''}" onchange="ED.cardio[${q}].w=Math.round(edNum(this.value)*60)||0"></label>
    <label class="f" style="margin:0;flex:1;font-size:11px">${esc(u.c)}<input class="in" style="margin:2px 0 0;padding:6px 8px" inputmode="numeric" value="${x.cnt ?? ''}" onchange="ED.cardio[${q}].cnt=edNum(this.value)"></label>
    <label class="f" style="margin:0;flex:1;font-size:11px">Rythme/min<input class="in" style="margin:2px 0 0;padding:6px 8px" inputmode="numeric" value="${x.spm ?? ''}" onchange="ED.cardio[${q}].spm=edNum(this.value)"></label>
    <button class="btn sm ghost" onclick="ED.cardio.splice(${q},1);edRender()">✕</button></div>`).join('')}
    <button class="btn sm ghost" style="margin-top:6px" onclick="ED.cardio=ED.cardio||[];ED.cardio.push({k:1,w:(+ED.dur||20)*60,r:0,spm:null,cnt:null});edRender()">＋ Ajouter rythme / ${esc(u.w)}</button></div>`;
}
function edAddMv() { const v = ($('#edAdd').value || '').trim(); if (!v) return; const m = LIB.find(x => x.n === v) || mvById(matchMv(v)); if (!m) return toast('Exercice introuvable'); ED.items = ED.items || []; ED.items.push({ mv: m.id, rest: 90, sets: [{ reps: 10, kg: '', done: true }] }); edRender(); }
function edSave() {
  const s = ED, bad = m => { toast(m); return false; };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date || '') || s.date > today()) return bad('Date invalide');
  if (s.dur !== '' && s.dur != null && !(s.dur >= 1 && s.dur <= 900)) return bad('Durée entre 1 et 900 min');
  if (s.rpe !== '' && s.rpe != null && !(s.rpe >= 1 && s.rpe <= 10)) return bad('Effort entre 1 et 10');
  if (s.dist !== '' && s.dist != null && !(s.dist >= 0 && s.dist <= (SPORTS[s.sport].dist === 'm' ? 100000 : 1000))) return bad('Distance invalide');
  for (const it of s.items || []) { const timed = it.sets.some(z => z.sec != null); for (const z of it.sets) {
    if (timed && z.sec !== '' && z.sec != null && !(z.sec >= 1 && z.sec <= 3600)) return bad('Durée de série entre 1 s et 1 h');
    if (!timed && !(z.reps === '' || z.reps == null || (z.reps >= 0 && z.reps <= 100))) return bad('Répétitions entre 0 et 100');
    if (z.kg !== '' && z.kg != null && !(z.kg >= 0 && z.kg <= 500)) return bad('Charge entre 0 et 500 kg');
    if (!timed && typeof z.reps === 'number') z.reps = Math.round(z.reps); z.done = true; z.pr = false;
  } }
  if (s.items) s.items = s.items.filter(it => it.sets.length);
  for (const it of s.items || []) for (const z of it.sets) ['cnt', 'spm', 'm'].forEach(k => { if (z[k] === '' || z[k] == null || !(z[k] >= 0 && z[k] <= 50000)) delete z[k]; else z[k] = Math.round(z[k]); });
  if (s.cardio) s.cardio = s.cardio.filter(x => x.w > 0).map(x => ({ ...x, k: Math.max(1, Math.round(+x.k || 1)), cnt: x.cnt >= 0 && x.cnt <= 50000 && x.cnt !== '' ? Math.round(x.cnt) : null, spm: x.spm > 0 && x.spm <= 250 ? Math.round(x.spm) : null }));
  s.nom = String(s.nom || '').slice(0, 80); s.edited = today();
  const i = S.sessions.findIndex(x => x.id === s.id); if (i < 0) return; S.sessions[i] = s; S.sessions.sort((a, b) => a.date.localeCompare(b.date)); ED = null; save();
  try { syncSoon(); closeSheet(); render(); toast('✅ Séance modifiée'); setTimeout(() => openSession(s.id), 250); } catch (e) {} return true;
}

// ---------- Vrais cycles semaine par semaine (5/3/1, powerbuilding, PPL) ----------
// Chaque semaine a ses propres % et volumes ; les clés `semaine-séance` restent celles d’avant (progression conservée).
function cycleBuild(p, wk) {
  if (!p || p.weeks || !p.seances) return;
  p.weeks = Array.from({ length: p.sem }, (_, w) => p.seances.map((s0, i) => {
    const s = JSON.parse(JSON.stringify(s0)), lab = wk(w, s); return { ...s, nom: `Sem. ${w + 1} · ${s0.nom}${lab ? ' · ' + lab : ''}`, key: `${w}-${i}`, week: w + 1 };
  }));
}
const deload = it => { it.sets = Math.max(2, Math.ceil(it.sets / 2)); if (it.rm) it.rm = +(it.rm * .8).toFixed(3); delete it.amrap; if (it.rir != null) it.rir = Math.max(it.rir, 3); };
function cyclesInstall() {
  const P = id => PROGRAMS.find(p => p.id === id);
  // 5/3/1 : vague de 4 semaines (5s, 3s, 5/3/1, décharge) ; max d’entraînement +2,5 % par cycle
  cycleBuild(P('p531'), (w, s) => {
    const ph = w % 4, cyc = Math.floor(w / 4), up = 1 + .025 * cyc, main = s.items[0], bbb = s.items[1];
    if (ph === 3) { main.sets = 3; main.reps = 5; main.rm = +(.54 * up).toFixed(3); delete main.amrap; bbb.sets = 3; bbb.reps = 5; bbb.rm = .4; s.items.slice(2).forEach(deload); return 'décharge'; }
    main.reps = [5, 3, 3][ph]; main.rm = +([.765, .81, .855][ph] * up).toFixed(3); main.amrap = 1; bbb.rm = +(.45 * up).toFixed(3);
    return ['3 × 5+', '3 × 3+', '5/3/1+'][ph];
  });
  // Powerbuilding : lourd ondulé 3 semaines puis décharge ; le lourd monte de 2,5 % par bloc
  cycleBuild(P('powerb'), (w, s) => {
    const ph = w % 4, blk = Math.floor(w / 4), up = 1 + .025 * blk;
    if (ph === 3) { s.items.forEach(deload); return 'décharge'; }
    s.items.forEach(it => { if (it.rm) { it.rm = +(it.rm * [.96, 1, 1.03][ph] * up).toFixed(3); it.reps = Math.max(2, it.reps + [1, 0, -1][ph]); } });
    return ['accumulation', 'intensification', 'pic'][ph];
  });
  // PPL : double progression, +1 série sur le premier exercice en semaines 2-3 et 6-7, décharge en 4 et 8
  cycleBuild(P('ppl6'), (w, s) => {
    if (w % 4 === 3) { s.items.forEach(deload); return 'décharge'; }
    if (w % 4 >= 1) s.items[0].sets += 1; return '';
  });
}
cyclesInstall();

// ---------- Pénalités : choisir, faire, valider ----------
const PEN = [
  { t: '1 séance bonus', ic: '➕' },
  { t: '50 burpees', ic: '🔥', items: [['burpee', 5, 10]] },
  { t: '100 pompes', ic: '💪', items: [['pompe', 10, 10]] },
  { t: '5 min de gainage', ic: '🧱', items: [['gainage', 5, 0, 60]] },
  { t: '100 squats sautés', ic: '🦘', items: [['squatjump', 5, 20]] },
  { t: '3 km de course', ic: '🏃', run: 3 }
];
const penKey = g => g.id + '|' + ymd(weekStats(-1).a);
function penDone(g) { return !!(S.penDone || {})[penKey(g)]; }
function penMark(gid) { const g = S.goals.find(x => x.id === gid); if (!g) return; S.penDone = S.penDone || {}; S.penDone[penKey(g)] = today(); Object.keys(S.penDone).forEach(k => { if (k.split('|')[1] < ymd(weekStats(-8).a)) delete S.penDone[k]; }); }
// une séance faite « pour la pénalité » ne compte pas dans l’objectif de la semaine en cours
var PEN_GO = null, PEN_GO_T = 0;
function penTag(s) { if (PEN_GO && PEN_GO_T && Date.now() - PEN_GO_T > 6 * 3600e3) PEN_GO = null; /* valable 6 h */ if (!PEN_GO || !s || s.pen) return; s.pen = PEN_GO; penMark(PEN_GO); PEN_GO = null; setTimeout(() => toast('✅ Pénalité faite, bravo !'), 900); }
function penItems(g) {
  const p = PEN.find(x => x.t.toLowerCase() === String(g.penalite || '').trim().toLowerCase());
  if (p && p.items) return p.items.filter(([id]) => mvById(id)).map(([mv, sets, reps, sec]) => ({ mv, rest: 60, sets: Array.from({ length: sets }, () => sec ? { sec } : { reps, kg: '' }) }));
  if (p) return null;
  try { const s = parseLog(g.penalite || ''); if (s && s.items && s.items.length) return s.items.map(it => ({ ...it, rest: 60, sets: it.sets.map(z => z.sec ? { sec: z.sec } : { reps: z.reps, kg: z.kg || '' }) })); } catch (e) {}
  return null;
}
function penSheet(gid) {
  const g = S.goals.find(x => x.id === gid); if (!g) return; const items = penItems(g), p = PEN.find(x => x.t.toLowerCase() === String(g.penalite || '').toLowerCase());
  sheet(`<h2>💪 Ma pénalité</h2><p class="small">Objectif manqué la semaine dernière : <b>${esc(g.titre)}</b><br>Pénalité : <b style="color:#fda4af">${esc(g.penalite || '—')}</b></p>
    <p class="mu small">Elle ne compte pas dans l’objectif de cette semaine : c’est en plus.</p>
    ${items ? `<button class="btn pri w" onclick="penLive('${g.id}')">▶️ Lancer la pénalité</button>`
      : p && p.run ? `<button class="btn pri w" onclick="PEN_GO='${g.id}';PEN_GO_T=Date.now();closeSheet();try{gpsStart('course')}catch(e){logForm('course')}">▶️ Lancer la course (GPS)</button><button class="btn w" style="margin-top:8px" onclick="PEN_GO='${g.id}';PEN_GO_T=Date.now();closeSheet();logForm('course')">✍️ Je l’ai faite, je la note</button>`
      : `<button class="btn pri w" onclick="PEN_GO='${g.id}';PEN_GO_T=Date.now();closeSheet();plusMenu()">▶️ Faire ma séance bonus</button><p class="mu tiny" style="margin:6px 2px 0">La prochaine séance que vous lancez ou enregistrez comptera comme pénalité.</p>`}
    <button class="btn w" style="margin-top:8px" onclick="penMark('${g.id}');save();closeSheet();render();toast('✅ Pénalité validée')">✓ Déjà faite autrement</button>
    <button class="btn ghost w" style="margin-top:6px" onclick="PEN_GO=null;closeSheet()">Plus tard</button>`);
}
function penLive(gid) { const g = S.goals.find(x => x.id === gid); if (!g) return; PEN_GO = gid; PEN_GO_T = Date.now(); closeSheet(); startLive({ sport: 'muscu', nom: 'Pénalité : ' + String(g.penalite).slice(0, 60), items: penItems(g) }); }
function penMissed() { const a = weekStats(-1).a; return S.sessions.some(x => parseD(x.date) < a) ? S.goals.filter(g => goalProgress(g, -1).p < 1) : []; }
function penCard(missed) {
  if (!missed.length) return '';
  return `<div class="card" style="border-color:rgba(244,63,94,.4)"><b>⚠️ Semaine dernière : objectif manqué</b>${missed.map(g => `<div class="row" style="justify-content:space-between;gap:8px;margin-top:8px"><span class="small" style="flex:1">${esc(g.titre)} → <b style="color:#fda4af">${esc(g.penalite || '—')}</b></span>${penDone(g) ? '<span class="pill ok">✅ Faite</span>' : `<button class="btn sm pri" onclick="penSheet('${g.id}')">💪 Faire ma pénalité</button>`}</div>`).join('')}</div>`;
}
function penChips(cur) { return `<div class="chips" style="margin-top:6px">${PEN.map(p => `<button type="button" class="chip ${cur === p.t ? 'on' : ''}" onclick="$('#gP').value='${p.t}';[...this.parentNode.children].forEach(c=>c.classList.remove('on'));this.classList.add('on')">${p.ic} ${p.t}</button>`).join('')}</div>`; }


// ---------- Logo Bogatyr (logotype vectoriel : le casque remplace le O) ----------
const WORDMARK = `<svg class="wm" viewBox="-2 0 526 106" role="img" aria-label="Bogatyr"><path d="M6.0 34.0H46.0Q55.800000000000004 34.0 60.400000000000006 38.45Q65.0 42.9 65.0 52.0Q65.0 58.0 62.400000000000006 61.75Q59.800000000000004 65.5 56.0 67.0Q64.10000000000001 69.19999999999999 67.0 77.8Q68.0 80.9 68.0 85.0Q68.0 94.8 63.400000000000006 99.4Q58.800000000000004 104.0 49.0 104.0H6.0ZM50.0 82.0Q50.0 76.0 44.0 76.0H24.0V90.0H44.0Q50.0 90.0 50.0 84.0ZM47.0 54.0Q47.0 48.0 41.0 48.0H24.0V62.0H41.0Q47.0 62.0 47.0 56.0Z" style="fill:var(--tx)"></path><g transform="translate(78.50 34.00) scale(70.000 70.000)">
<path d="M0.5 -0.30 L0.565 0.03 L0.435 0.03 Z" style="fill:var(--ac)"></path><circle cx="0.5" cy="-0.32" r="0.05" style="fill:var(--ac)"></circle>
<path d="M0.07 0.5 C0.07 0.2 0.28 0.05 0.5 0.01 C0.72 0.05 0.93 0.2 0.93 0.5 Z" style="fill:var(--ac)"></path>
<path d="M0.5 0.06 L0.5 0.47" stroke="#070b14" stroke-width="0.03"></path>
<rect x="0" y="0.47" width="1" height="0.13" rx="0.03" style="fill:var(--ac)"></rect>
<path d="M0.04 0.63 L0.96 0.63 L0.96 0.86 Q0.5 1.1 0.04 0.86 Z" style="fill:var(--ac)"></path>
<path d="M0.11 0.69 Q0.27 0.64 0.43 0.72 L0.43 0.8 Q0.27 0.75 0.11 0.81 Z M0.89 0.69 Q0.73 0.64 0.57 0.72 L0.57 0.8 Q0.73 0.75 0.89 0.81 Z" fill="#070b14"></path>
<path d="M0.465 0.63 L0.465 0.99 M0.535 0.63 L0.535 0.99" stroke="#070b14" stroke-width="0.022"></path></g><path d="M222.0 102.5Q198.6 105.0 179.0 105.0Q169.2 105.0 164.6 100.4Q160.0 95.8 160.0 86.0V54.0Q160.0 43.5 164.75 38.75Q169.5 34.0 180.0 34.0H216.0V48.0H184.0Q178.0 48.0 178.0 54.0V86.0Q178.0 88.3 179.35 89.65Q180.7 91.0 183.0 91.0Q194.5 91.0 204.0 90.5V76.0H191.0V64.0H222.0ZM250.5 104.0H231.0L257.5 34.0H277.5L304.0 104.0H284.5L280.0 91.5H255.0ZM259.5 78.5H275.5L267.5 55.0ZM349.0 104.0H331.0V48.0H310.0V34.0H370.0V48.0H349.0ZM375.0 34.0H394.0L410.5 68.0L427.0 34.0H446.0L419.5 85.5V104.0H401.5V85.5ZM456.0 34.0H498.0Q508.5 34.0 513.25 38.75Q518.0 43.5 518.0 54.0V63.0Q518.0 71.3 515.25 75.9Q512.5 80.5 506.5 82.0L519.0 104.0H499.5L488.0 83.0H474.0V104.0H456.0ZM500.0 54.0Q500.0 48.0 494.0 48.0H474.0V69.0H494.0Q500.0 69.0 500.0 63.0Z" style="fill:var(--tx)"></path></svg>`;

// ---------- iOS 26 : la barre du bas « remonte » au milieu de l’écran en défilant ----------
// Bug connu de WebKit (iOS 26) : après le clavier ou quand la barre de Safari se replie, les éléments
// « position: fixed; bottom » sont placés par rapport à un mauvais repère. On recale la barre sur la
// zone réellement visible (visualViewport) et on la cache pendant que le clavier est ouvert.
function navFix() {
  const v = window.visualViewport, n = document.getElementById('nav'); if (!v || !n) return;
  const kb = window.innerHeight - v.height > 150;
  n.classList.toggle('kb', kb);
  const d = kb ? 0 : Math.round(v.offsetTop + v.height - window.innerHeight);
  n.style.transform = d ? `translateY(${d}px)` : '';
}
if (typeof window !== 'undefined' && window.visualViewport) {
  let raf = 0; const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(navFix); };
  visualViewport.addEventListener('resize', go); visualViewport.addEventListener('scroll', go); window.addEventListener('scroll', go, { passive: true });
  document.addEventListener('focusout', () => setTimeout(() => { window.scrollTo(window.scrollX, window.scrollY); navFix(); }, 250));
  window.addEventListener('orientationchange', () => setTimeout(navFix, 400));
}

// ---------- Bannières Bogatyr (remplacent le manga) : proverbes, mots, légendes ----------
const BOG_PROV = [
  ['Qui va doucement va loin.', 'Régularité avant intensité.'],
  ['Patience et travail viennent à bout de tout.', 'Une séance de plus, c’est une marche de plus.'],
  ['Les yeux ont peur, les mains font.', 'Commence la première série, le reste suit.'],
  ['Mesure sept fois, coupe une fois.', 'La technique d’abord, la charge ensuite.'],
  ['Le matin est plus sage que le soir.', 'Dors bien : c’est là que tu progresses.'],
  ['Sans effort, pas de poisson hors de l’étang.', 'Rien ne vient sans travail.']
];
const BOG_MOTS = [
  ['FORCE', 'Aujourd’hui, pousse un peu plus loin.'], ['VOLONTÉ', 'Ton corps suit ta tête.'], ['PATIENCE', 'Les vrais progrès prennent des mois.'],
  ['COURAGE', 'La série difficile est celle qui compte.'], ['CONSTANCE', 'Mieux vaut 3 séances par semaine qu’une seule énorme.'], ['ENDURANCE', 'Tiens le rythme jusqu’au bout.'], ['DISCIPLINE', 'Pas besoin d’envie, juste de commencer.']
];
const BOG_LEG = [
  ['ILYA MOUROMETS', 'Il est resté assis 33 ans, puis il s’est levé.', 'Il n’est jamais trop tard pour reprendre. Même après une blessure.'],
  ['DOBRYNIA', 'Il a vaincu le dragon à trois têtes.', 'Une tête à la fois : une série après l’autre.'],
  ['ALIOCHA POPOVITCH', 'Le plus jeune des trois héros gagnait par la ruse.', 'La bonne technique bat la force brute.'],
  ['SVIATOGOR', 'Si fort que la terre peinait à le porter.', 'La force sans contrôle ne mène nulle part.'],
  ['MIKOULA LE LABOUREUR', 'Sa besace était trop lourde pour tous les héros.', 'La vraie force se construit au quotidien.']
];
const BG = { k: '#0a0f1a', c: '#eef2f9', r: '#16a34a', g: '#4ade80' }; /* vert Bogatyr : fond nuit, blanc, vert */
function bogHelm(x, y, s, c) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" fill-rule="evenodd"><path d="M0.5 -0.30 L0.565 0.03 L0.435 0.03 Z"/><circle cx="0.5" cy="-0.32" r="0.05"/><path d="M0.07 0.5 C0.07 0.2 0.28 0.05 0.5 0.01 C0.72 0.05 0.93 0.2 0.93 0.5 Z M0.485 0.06 L0.515 0.06 L0.515 0.47 L0.485 0.47 Z"/><rect x="0" y="0.47" width="1" height="0.13" rx="0.03"/><path d="M0.04 0.63 L0.96 0.63 L0.96 0.86 Q0.5 1.1 0.04 0.86 Z M0.11 0.69 Q0.27 0.64 0.43 0.72 L0.43 0.8 Q0.27 0.75 0.11 0.81 Z M0.89 0.69 Q0.73 0.64 0.57 0.72 L0.57 0.8 Q0.73 0.75 0.89 0.81 Z M0.454 0.63 L0.476 0.63 L0.476 0.99 L0.454 0.99 Z M0.524 0.63 L0.546 0.63 L0.546 0.99 L0.524 0.99 Z"/></g>`;
}
function bogWrap(t, n) { const L = []; let cur = ''; String(t).split(' ').forEach(w => { if ((cur + ' ' + w).trim().length > n && cur) { L.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) L.push(cur); return L; }
const RUSSO = `font-family="'Russo One',Impact,sans-serif"`, INTER = `font-family="Inter,-apple-system,sans-serif"`;
function bogBox(svg, opt) {
  return `<div class="bog ${opt.cls || ''}" ${opt.click ? `onclick="${opt.click}" role="button" aria-label="Bannière suivante"` : ''}><svg viewBox="0 0 680 300" role="img" aria-label="${esc(opt.aria || 'Bannière Bogatyr')}">${svg}</svg>${opt.click ? `<button class="mg-x" aria-label="Masquer les bannières" onclick="event.stopPropagation();mgHide()">✕</button>` : ''}</div>`;
}
function bogA(p, opt = {}) { // proverbe, affiche constructiviste
  const L = bogWrap(p[0].toUpperCase(), 17).slice(0, 3), big = L.length < 3, lh = big ? 36 : 32, y0 = big ? 98 : 82, E = bogWrap(p[1], 36).slice(0, 2), ey = y0 + (L.length - 1) * lh + (big ? 32 : 26);
  return bogBox(`<rect width="680" height="300" fill="${BG.c}"/><path d="M0 262 L680 146 L680 214 L0 330 Z" fill="${BG.r}"/><circle cx="586" cy="118" r="80" fill="${BG.k}"/>${bogHelm(538, 96, 96, BG.c)}<rect x="36" y="34" width="8" height="${big ? 74 : 98}" fill="${BG.k}"/>
    <text x="56" y="52" ${RUSSO} font-size="15" letter-spacing="3" fill="${BG.k}">${esc(opt.tag || 'PROVERBE RUSSE')}</text>
    ${L.map((l, i) => `<text x="56" y="${y0 + i * lh}" ${RUSSO} font-size="${big ? 31 : 28}" fill="${BG.k}">${esc(l)}</text>`).join('')}
    ${E.map((l, i) => `<text x="56" y="${ey + i * 22}" ${INTER} font-size="17" font-weight="700" fill="${BG.k}">${esc(l)}</text>`).join('')}`, { ...opt, aria: p[0] });
}
function bogB(m, opt = {}) { // mot géant
  const fs = Math.min(116, Math.round(420 / (m[0].length * .74)));
  return bogBox(`<rect width="680" height="300" fill="${BG.k}"/><path d="M560 0 L680 0 L680 300 L450 300 Z" fill="${BG.r}"/><path d="M450 300 L560 0 L580 0 L470 300 Z" fill="${BG.c}"/>
    <text x="34" y="${110 + fs * .42}" ${RUSSO} font-size="${fs}" fill="${BG.c}">${esc(m[0])}</text>
    <text x="38" y="208" ${RUSSO} font-size="16" letter-spacing="4" fill="${BG.g}">${esc(opt.tag || 'LE MOT DU JOUR')}</text>
    ${bogWrap(m[1], 34).slice(0, 2).map((l, i) => `<text x="38" y="${246 + i * 28}" ${INTER} font-size="21" font-weight="800" fill="${BG.c}">${esc(l)}</text>`).join('')}
    ${bogHelm(520, 96, 110, BG.k)}`, { ...opt, aria: m[0] + ' · ' + m[1] });
}
function bogC(g, opt = {}) { // légende des bogatyrs
  const t = bogWrap(g[1], 30).slice(0, 2), m = bogWrap(g[2], 44).slice(0, 2);
  return bogBox(`<rect width="680" height="300" fill="#0b1220"/><rect x="14" y="14" width="652" height="272" fill="none" stroke="${BG.g}" stroke-width="2"/>${Array.from({ length: 23 }, (_, i) => `<path d="M${20 + i * 28} 268 l12 -12 l12 12 l-12 12 Z" fill="${BG.r}"/>`).join('')}${bogHelm(40, 82, 120, BG.g)}
    <text x="190" y="62" ${RUSSO} font-size="15" letter-spacing="4" fill="${BG.g}">${esc(g[0])}</text>
    ${t.map((l, i) => `<text x="190" y="${102 + i * 32}" ${INTER} font-size="25" font-weight="800" fill="${BG.c}">${esc(l)}</text>`).join('')}
    ${m.map((l, i) => `<text x="190" y="${110 + t.length * 32 + 8 + i * 25}" ${INTER} font-size="17" fill="#a7b4c8">${esc(l)}</text>`).join('')}
    <text x="190" y="238" ${RUSSO} font-size="12" letter-spacing="4" fill="${BG.g}">${esc(opt.tag || 'LÉGENDE DU JOUR')}</text>`, { ...opt, aria: g[0] + ' · ' + g[1] });
}
// une bannière par jour, qui tourne entre les 3 styles ; un toucher passe à la suivante
const BOG_ALL = [...BOG_PROV.map(p => o => bogA(p, o)), ...BOG_MOTS.map(m => o => bogB(m, o)), ...BOG_LEG.map(g => o => bogC(g, o))];
const BOG_ORDER = (() => { const a = [], n = Math.max(BOG_PROV.length, BOG_MOTS.length, BOG_LEG.length); for (let i = 0; i < n; i++) { if (BOG_PROV[i]) a.push(i); if (BOG_MOTS[i]) a.push(BOG_PROV.length + i); if (BOG_LEG[i]) a.push(BOG_PROV.length + BOG_MOTS.length + i); } return a; })();
function bogOfDay(k, opt) { const i = BOG_ORDER[((k % BOG_ORDER.length) + BOG_ORDER.length) % BOG_ORDER.length]; return BOG_ALL[i](opt); }
// écran plein de lancement / record : rayons rouges, casque, « AU COMBAT ! »
function bogSplash(title, sub, ms = 1400) {
  if (S.manga === false || S.calm) return;
  const rays = Array.from({ length: 20 }, (_, i) => { const a = i * 18 * Math.PI / 180, b = (i * 18 + 7) * Math.PI / 180; return `<path d="M195 420 L${(195 + 900 * Math.cos(a)).toFixed(0)} ${(420 + 900 * Math.sin(a)).toFixed(0)} L${(195 + 900 * Math.cos(b)).toFixed(0)} ${(420 + 900 * Math.sin(b)).toFixed(0)} Z" fill="#1fb457"/>`; }).join('');
  const d = document.createElement('div'); d.className = 'bog-splash';
  d.innerHTML = `<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect x="-400" y="-400" width="1200" height="1700" fill="${BG.r}"/>${rays}<path d="M-400 785 L800 350 L800 440 L-400 875 Z" fill="${BG.k}"/><circle cx="195" cy="318" r="142" fill="${BG.k}"/>${bogHelm(105, 250, 180, BG.r)}
    <text x="195" y="606" text-anchor="middle" ${RUSSO} font-size="${title.length > 12 ? 34 : 44}" fill="${BG.c}">${esc(title)}</text>
    ${bogWrap(sub || '', 28).slice(0, 2).map((l, i) => `<text x="195" y="${740 + i * 30}" text-anchor="middle" ${INTER} font-size="22" font-weight="800" fill="${BG.c}">${esc(l)}</text>`).join('')}</svg>`;
  document.body.appendChild(d); try { haptic([20, 30, 40]); } catch (e) {}
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 350); }, ms);
}

// ---------- Couleur de l’appli (thèmes prédéfinis, Profil › Réglages) ----------
const THEMES = {
  vert:   { nom: 'Vert', ac: '#22c55e', ac2: '#4ade80', ac3: '#86efac', g2: '#14b8a6', on: '#04220f', bg: '#16a34a' },
  rouge:  { nom: 'Rouge', ac: '#dc3b32', ac2: '#f26b61', ac3: '#fca5a0', g2: '#b3201f', on: '#ffffff', bg: '#b3201f' },
  bleu:   { nom: 'Bleu', ac: '#3b82f6', ac2: '#60a5fa', ac3: '#93c5fd', g2: '#06b6d4', on: '#ffffff', bg: '#2563eb' },
  violet: { nom: 'Violet', ac: '#8b5cf6', ac2: '#a78bfa', ac3: '#c4b5fd', g2: '#d946ef', on: '#ffffff', bg: '#7c3aed' },
  orange: { nom: 'Orange', ac: '#f97316', ac2: '#fb923c', ac3: '#fdba74', g2: '#f59e0b', on: '#1f0d02', bg: '#ea580c' },
  or:     { nom: 'Or', ac: '#d4a64a', ac2: '#e6c27a', ac3: '#f1dcaa', g2: '#b7862f', on: '#1c1406', bg: '#b7862f' },
  rose:   { nom: 'Rose', ac: '#ec4899', ac2: '#f472b6', ac3: '#f9a8d4', g2: '#a855f7', on: '#ffffff', bg: '#db2777' },
  cyan:   { nom: 'Turquoise', ac: '#14b8a6', ac2: '#2dd4bf', ac3: '#99f6e4', g2: '#0ea5e9', on: '#022622', bg: '#0d9488' }
};
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
function themeApply(k) {
  const t = THEMES[k] || THEMES.vert, r = document.documentElement && document.documentElement.style;
  BG.r = t.bg; BG.g = t.ac2; /* bannières et écran « Au combat ! » suivent la couleur */ if (!r || !r.setProperty) return;
  [['--ac', t.ac], ['--ac2', t.ac2], ['--ac3', t.ac3], ['--onac', t.on], ['--acR', rgbOf(t.ac)], ['--ac2R', rgbOf(t.ac2)], ['--grad', `linear-gradient(135deg,${t.ac},${t.g2})`]].forEach(([n, v]) => r.setProperty(n, v));
}
function themeSet(k) { S.theme = k; save(); themeApply(k); haptic(10); render(); toast('🎨 Couleur : ' + THEMES[k].nom); }
function themeCard() {
  const cur = S.theme || 'vert';
  return `<div class="card"><b>🎨 Couleur de l’appli</b><span class="mu small" style="display:block;margin:2px 0 10px">Boutons, logo, graphiques et bannières</span><div class="theme-grid">${Object.entries(THEMES).map(([k, t]) => `<button class="theme-sw ${k === cur ? 'on' : ''}" onclick="themeSet('${k}')" aria-label="Couleur ${t.nom}" aria-pressed="${k === cur}"><i style="background:linear-gradient(135deg,${t.ac},${t.g2})"></i><span>${t.nom}</span></button>`).join('')}</div>
    <div class="seg" style="margin-top:12px"><button class="${S.light ? '' : 'on'}" onclick="lightSet(false)">🌙 Sombre</button><button class="${S.light ? 'on' : ''}" onclick="lightSet(true)">☀️ Clair (soleil)</button></div></div>`;
}

// petit casque (en-tête, accueil) qui suit la couleur choisie
function helmIcon(sz) { return `<svg class="helm-ic" width="${sz}" height="${sz}" viewBox="0 0 400 400" aria-hidden="true" style="color:var(--ac)"><rect width="400" height="400" rx="88" fill="#070b14"/>${bogHelm(92, 124, 216, 'currentColor')}</svg>`; }

// ---------- Rappel de sauvegarde mensuel (les données ne vivent que sur le téléphone) ----------
function backupDue() {
  const L = S.sessions || []; if (L.length < 5) return false;
  if (S.bkSnooze && S.bkSnooze > today()) return false;
  const last = S.lastBackup || L.map(s => s.date).sort()[0]; return (Date.now() - parseD(last)) / 864e5 >= 30;
}
function backupCard() {
  if (!backupDue()) return '';
  const d = S.lastBackup ? `Dernière sauvegarde : ${fmtDate(S.lastBackup, { day: 'numeric', month: 'long' })}.` : 'Aucune sauvegarde pour l’instant.';
  return `<div class="card bk-card"><div class="row" style="gap:12px;align-items:flex-start"><span style="font-size:26px">💾</span><div style="flex:1"><b>Sauvegarde ton historique</b><div class="mu small" style="margin-top:2px">${d} Tes ${S.sessions.length} séances ne sont que sur ce téléphone : garde une copie dans Fichiers ou iCloud.</div></div></div>
    <div class="grid2" style="margin-top:12px"><button class="btn pri" onclick="exportData()">💾 Sauvegarder</button><button class="btn ghost" onclick="S.bkSnooze=ymd(new Date(Date.now()+7*864e5));save();render()">Plus tard</button></div></div>`;
}

// ---------- Mode clair (soleil, extérieur) ----------
function lightApply() { try { document.body.classList.toggle('light', !!S.light); const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', S.light ? '#f4f6fa' : '#070b14'); } catch (e) {} }
function lightSet(v) { S.light = !!v; save(); lightApply(); render(); toast(v ? '☀️ Mode clair' : '🌙 Mode sombre'); }

// ---------- Effort de fin de séance : 10 boutons au lieu du curseur ----------
function rpeBtns(id, v = 7) {
  return `<div class="rpe-row" role="group" aria-label="Effort de 1 à 10">${Array.from({ length: 10 }, (_, i) => `<button type="button" class="rpe-b ${i + 1 === v ? 'on' : ''}" onclick="const r=$('#${id}');r.value=${i + 1};r.dispatchEvent(new Event('input'));[...this.parentNode.children].forEach(b=>b.classList.remove('on'));this.classList.add('on')">${i + 1}</button>`).join('')}</div><div class="row mu tiny" style="justify-content:space-between;margin-top:4px"><span>très facile</span><span>maximum</span></div>`;
}

// ---------- Récap de la semaine à partager (image) ----------
async function weekRecapImage(off = 0) {
  const w = weekStats(off), L = w.L || [], a = w.a, b = new Date(a); b.setDate(b.getDate() + 6);
  const t = THEMES[S.theme] || THEMES.vert, W_ = 1080, H_ = 1350, c = document.createElement('canvas'); c.width = W_; c.height = H_; const g = c.getContext('2d');
  try { await document.fonts.load("40px 'Russo One'"); } catch (e) {}
  const F = (sz, wt = 800) => `${wt} ${sz}px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif`, RU = sz => `${sz}px 'Russo One', -apple-system, sans-serif`;
  const bg = g.createLinearGradient(0, 0, W_, H_); bg.addColorStop(0, '#0b1424'); bg.addColorStop(1, '#05070d'); g.fillStyle = bg; g.fillRect(0, 0, W_, H_);
  g.fillStyle = t.ac; g.globalAlpha = .12; g.beginPath(); g.moveTo(0, 980); g.lineTo(W_, 760); g.lineTo(W_, 900); g.lineTo(0, 1120); g.fill(); g.globalAlpha = 1;
  g.font = RU(34); g.fillStyle = '#eef2f9'; g.fillText('BOGA', 70, 110); g.fillStyle = t.ac; g.fillText('TYR', 70 + g.measureText('BOGA').width, 110);
  g.textAlign = 'right'; g.fillStyle = '#94a3b8'; g.font = F(30, 600); g.fillText(`${fmtDate(ymd(a), { day: 'numeric', month: 'short' })} → ${fmtDate(ymd(b), { day: 'numeric', month: 'short' })}`, W_ - 70, 110); g.textAlign = 'left';
  g.fillStyle = '#fff'; g.font = RU(96); g.fillText('MA SEMAINE', 70, 250); if (S.profile.prenom) { g.fillStyle = '#94a3b8'; g.font = F(34, 600); g.fillText(S.profile.prenom, 74, 305); }
  // 7 jours
  const days = 'LMMJVSD', bw = (W_ - 140 - 6 * 18) / 7;
  for (let i = 0; i < 7; i++) { const d = new Date(a); d.setDate(d.getDate() + i); const n = L.filter(s => s.date === ymd(d)), m = n.reduce((x, s) => x + (+s.dur || 0), 0), hh = Math.max(14, Math.min(220, m * 2.2)), x = 70 + i * (bw + 18);
    g.fillStyle = n.length ? t.ac : 'rgba(255,255,255,.08)'; rr(g, x, 600 - hh, bw, hh, Math.min(18, hh / 2)); g.fill(); g.fillStyle = '#94a3b8'; g.font = F(28, 700); g.textAlign = 'center'; g.fillText(days[i], x + bw / 2, 645); g.textAlign = 'left'; }
  // chiffres
  const vol = L.reduce((x, s) => x + (s.items ? volKg(s) : 0), 0), pr = L.reduce((x, s) => x + (s.items || []).reduce((y, it) => y + (Array.isArray(it.sets) ? it.sets.filter(z => z.pr).length : 0), 0), 0);
  const st = [[String(w.n), w.n > 1 ? 'séances' : 'séance'], [hmin(w.min) || '0 min', 'd’entraînement']];
  if (w.km) st.push([w.km.toFixed(1).replace('.', ',') + ' km', 'parcourus']); if (vol) st.push([vol >= 1000 ? (vol / 1000).toFixed(1).replace('.', ',') + ' t' : Math.round(vol) + ' kg', 'soulevés']); if (pr) st.push([String(pr), pr > 1 ? 'records' : 'record']);
  const S4 = st.slice(0, 4), cw = (W_ - 120) / S4.length;
  S4.forEach(([v, l], i) => { const x = 60 + i * cw + cw / 2; g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = RU(S4.length > 3 ? 64 : 76); g.fillText(v, x, 800); g.fillStyle = '#94a3b8'; g.font = F(28, 600); g.fillText(l.toUpperCase(), x, 850); }); g.textAlign = 'left';
  const sk = streak(); if (sk > 1) { g.fillStyle = t.ac2; g.font = F(40, 800); g.textAlign = 'center'; g.fillText(`🔥 ${sk} jours d’affilée`, W_ / 2, 980); g.textAlign = 'left'; }
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(60, 1130, W_ - 120, 2);
  g.fillStyle = '#e5e7eb'; g.font = F(34, 800); g.fillText('Bogatyr', 70, 1205); g.fillStyle = '#94a3b8'; g.font = F(28, 600); g.fillText('Le coach qui s’adapte à ton corps', 70, 1250);
  const blob = await new Promise(res => c.toBlob(res, 'image/png')), file = new File([blob], `bogatyr-semaine-${ymd(a)}.png`, { type: 'image/png' });
  sendShare({ file, text: `Ma semaine sur Bogatyr : ${w.n} séance${w.n > 1 ? 's' : ''}, ${hmin(w.min)}` });
}

// ---------- Badges des héros (bogatyrs) ----------
function heroGap() { const D = [...new Set(S.sessions.map(s => s.date))].sort(); for (let i = 1; i < D.length; i++) if ((parseD(D[i]) - parseD(D[i - 1])) / 864e5 >= 30) return 1; return 0; }
function heroPrWeek() { const m = {}; S.sessions.forEach(s => (s.items || []).forEach(it => (Array.isArray(it.sets) ? it.sets : []).forEach(z => { if (z.pr) { const k = ymd(monday(parseD(s.date))); m[k] = (m[k] || 0) + 1; } }))); return Math.max(0, ...Object.values(m)); }
function heroWeeks2() { let best = 0, cur = 0; for (let k = 52; k >= 0; k--) { if (weekStats(-k).n >= 2) { cur++; best = Math.max(best, cur); } else cur = 0; } return best; }
const HERO_IDS = ['h_ilya', 'h_dobr', 'h_alio', 'h_svia', 'h_miko'];
BADGE_CAT.heros = '🛡️ Bogatyrs';
BADGES2.push(
  ['h_ilya', '🛡️', 'Ilya Mouromets', 'Reprendre après 30 jours de pause', () => [heroGap(), 1], 'heros'],
  ['h_dobr', '🐉', 'Dobrynia', '3 records battus la même semaine', () => [heroPrWeek(), 3], 'heros'],
  ['h_alio', '🎯', 'Aliocha Popovitch', 'Pratiquer 5 sports différents', () => [new Set(S.sessions.map(x => x.sport)).size, 5], 'heros'],
  ['h_svia', '⛰️', 'Sviatogor', '250 tonnes soulevées au total', () => [Math.floor(tonnage() / 1000), 250], 'heros'],
  ['h_miko', '🌾', 'Mikoula le laboureur', '12 semaines d’affilée à 2 séances ou plus', () => [heroWeeks2(), 12], 'heros'],
  ['h_bog', '👑', 'Vrai bogatyr', 'Débloquer les 5 héros', () => [HERO_IDS.filter(id => (S.badges || []).includes(id)).length, 5], 'heros']
);

// ---------- Contrôle des données du corps (valeurs impossibles refusées) ----------
const BODY_LIM = { taille: [100, 230, 'cm', 'La taille'], poids: [25, 300, 'kg', 'Le poids'], taille_t: [40, 200, 'cm', 'Le tour de taille'], hanches: [50, 200, 'cm', 'Le tour de hanches'], poitrine: [50, 200, 'cm', 'Le tour de poitrine'], bras: [15, 70, 'cm', 'Le tour de bras'], cuisse: [25, 110, 'cm', 'Le tour de cuisse'], mg: [3, 60, '%', 'La masse grasse'] };
function bodyNum(k, raw) { // → { v } ou { err }
  const s = String(raw == null ? '' : raw).trim().replace(',', '.'); if (s === '') return { v: '' };
  const v = +s, L = BODY_LIM[k]; if (!isFinite(v)) return { err: `${L ? L[3] : 'Valeur'} n’est pas un nombre` };
  if (L && (v < L[0] || v > L[1])) return { err: `${L[3]} doit être entre ${L[0]} et ${L[1]} ${L[2]}` };
  return { v: Math.round(v * 10) / 10 };
}
function bodyCheck(taille, poids) { // cohérence taille / poids (IMC entre 12 et 70)
  if (!taille || !poids) return ''; const imc = poids / Math.pow(taille / 100, 2);
  return imc < 12 || imc > 70 ? `Taille ${taille} cm et poids ${poids} kg ne vont pas ensemble : vérifiez les deux valeurs.` : '';
}
function bodyJump(poids, date) { // variation énorme par rapport à la dernière pesée → confirmation
  const prev = (S.body || []).filter(b => b.poids && b.date <= (date || today())).sort((a, b) => a.date.localeCompare(b.date)).at(-1); if (!prev || !poids) return true;
  const days = Math.max(1, (parseD(date || today()) - parseD(prev.date)) / 864e5), d = Math.abs(poids - prev.poids) / prev.poids;
  return d < .08 + days * .004 || confirm(`${poids} kg alors que vous pesiez ${frDec(prev.poids)} kg le ${fmtDate(prev.date, { day: 'numeric', month: 'long' })}. C’est bien ça ?`);
}

// ---------- Installer l’appli sur l’écran d’accueil, au bon moment ----------
function installNeeded() { try { return !STANDALONE() && /^https?:$/.test(location.protocol); } catch (e) { return false; } }
// iPhone : l’appli installée a sa propre mémoire (séparée de Safari) → on propose d’installer AVANT de remplir le profil
function installHintOnb() {
  if (!IOS || !installNeeded() || S.instSkip) return '';
  return `<div class="card inst-hint"><div class="row" style="gap:12px;align-items:flex-start"><span style="font-size:26px">📲</span><div style="flex:1"><b>Installe d’abord Bogatyr sur ton écran d’accueil</b>
    <div class="small" style="margin-top:4px">Sur iPhone, l’appli installée garde ses propres données : installe-la maintenant, puis remplis ton profil dans l’icône.</div>
    <ol class="how small" style="margin:8px 0 0"><li>Bouton Partager ⬆️ de Safari</li><li>« Sur l’écran d’accueil » › Ajouter</li><li>Ouvre Bogatyr depuis la nouvelle icône</li></ol></div></div>
    <button class="btn sm ghost w" style="margin-top:8px" onclick="S.instSkip=1;save();onboardRender()">Continuer dans Safari</button></div>`;
}
// Android / ordinateur : la mémoire est partagée → on propose juste après le profil
function installNudge() {
  if (!installNeeded() || S.instAsked) return; S.instAsked = today(); save();
  sheet(`<h2>📲 Mets Bogatyr sur ton écran d’accueil</h2><p class="small">Ton profil est prêt. Installée, l’appli s’ouvre en plein écran, marche hors connexion et protège mieux tes données.</p>
    ${IOS ? `<ol class="how"><li>Touche le bouton Partager ⬆️ de Safari.</li><li>Choisis « Sur l’écran d’accueil » puis « Ajouter ».</li></ol><p class="mu small">⚠️ Sur iPhone, l’icône repart avec une mémoire vide : refais le profil dedans (2 min), ou fais d’abord « Tout sauvegarder » puis « Restaurer » dans l’icône.</p>`
      : INSTALL_EVT ? `<button class="btn pri w" onclick="closeSheet();installApp()">📲 Installer maintenant</button>` : `<ol class="how"><li>Menu ⋮ du navigateur.</li><li>« Installer l’application » ou « Ajouter à l’écran d’accueil ».</li></ol>`}
    <button class="btn ghost w" style="margin-top:8px" onclick="closeSheet()">Plus tard</button>`);
}

/* ===================== SAUVEGARDE FICHIER CHIFFRÉE (mot de passe) =====================
   AES-256-GCM, clé tirée du mot de passe (PBKDF2-SHA256, 310 000 tours, sel aléatoire). Le fichier peut aller dans iCloud Drive / Google Drive : illisible sans le mot de passe. */
const b64e = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function bkKey(pw, salt, it) {
  const enc = new TextEncoder(), base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function bkSeal(obj, pw) { const salt = crypto.getRandomValues(new Uint8Array(16)), it = 310000; return { _enc: 'bogatyr-1', app: 'Bogatyr', it, s: b64e(salt), d: b64e(await seal(obj, await bkKey(pw, salt, it))) }; }
async function bkOpen(f, pw) { return unseal(b64d(f.d), await bkKey(pw, b64d(f.s), +f.it || 310000)); }
function bkChoose() {
  sheet(`<h2>💾 Tout sauvegarder</h2><p class="mu small">Un seul fichier avec tout : séances, programmes, tests, pesées, photos, tracés GPS, réglages.</p>
    <label class="f">Mot de passe (facultatif, conseillé)<input class="in" id="bkP" type="password" autocomplete="new-password" placeholder="8 caractères minimum"></label>
    <label class="f">Confirmer le mot de passe<input class="in" id="bkP2" type="password" autocomplete="new-password"></label>
    <p class="mu tiny" style="margin:0 0 10px">🔐 Avec un mot de passe, le fichier est <b>chiffré</b> : vous pouvez le ranger dans iCloud Drive, Google Drive ou l’envoyer par mail, il reste illisible sans lui. ⚠️ Mot de passe perdu = sauvegarde perdue : personne ne peut le retrouver.</p>
    <div class="grid2"><button class="btn pri" onclick="bkupGo(true)">🔐 Chiffrer et sauvegarder</button><button class="btn" onclick="bkupGo(false)">Sans mot de passe</button></div>`);
}
function bkupGo(enc) {
  const p = ($('#bkP') || {}).value || '', p2 = ($('#bkP2') || {}).value || '';
  if (enc) { if (p.length < 8) return toast('Mot de passe : 8 caractères minimum'); if (p !== p2) return toast('Les deux mots de passe ne correspondent pas'); }
  closeSheet(); toast(enc ? '🔐 Chiffrement en cours…' : '💾 Préparation…'); exportGo(enc ? p : null).catch(e => toast('⚠️ ' + e.message, 5000));
}
function bkAskPw(f) {
  window.__bkF = f;
  sheet(`<h2>🔐 Sauvegarde chiffrée</h2><p class="mu small">Ce fichier est protégé. Entrez le mot de passe choisi lors de la sauvegarde.</p>
    <label class="f">Mot de passe<input class="in" id="bkI" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')bkDec()"></label>
    <button class="btn pri w" onclick="bkDec()">Déchiffrer et restaurer</button>`);
}
async function bkDec() {
  const pw = ($('#bkI') || {}).value || '', f = window.__bkF; if (!f || !pw) return;
  let d; try { d = await bkOpen(f, pw); } catch (e) { return toast('Mot de passe incorrect'); }
  window.__bkF = null; closeSheet(); importObj(d);
}

/* ===================== MES EXERCICES (créés par l’utilisateur, gardés dans S.myExo) ===================== */
const MYG = [['Pectoraux', 'pecs'], ['Dos', 'dorsaux'], ['Épaules', 'epaules'], ['Biceps', 'biceps'], ['Triceps', 'triceps'], ['Avant-bras', 'avantbras'], ['Cuisses (quadriceps)', 'quadris'], ['Ischios', 'ischios'], ['Fessiers', 'fessiers'],
  ['Adducteurs', 'adducteurs'], ['Mollets', 'mollets'], ['Abdos / gainage', 'abdos'], ['Lombaires', 'lombaires'], ['Trapèzes', 'trapezes'], ['Corps entier', ''], ['Cardio', ''], ['Étirement / mobilité', '']];
const MYMAT = ['Aucun', 'Haltères', 'Barre', 'Poulie', 'Machine', 'Kettlebell', 'Élastique', 'Smith machine', 'Barre fixe', 'Autre'];
function myExoSync() {
  for (let i = LIB.length - 1; i >= 0; i--) if (LIB[i].own) LIB.splice(i, 1);
  (S.myExo || []).forEach(x => { const z = (MYG.find(g => g[0] === x.g) || [])[1], cat = x.g === 'Cardio' ? 'cardio' : /^Étirement/.test(x.g) ? 'etir' : 'force';
    LIB.push({ s: cat === 'etir' ? 'mobilite' : 'muscu', id: x.id, n: x.n, en: '', g: x.g, mat: x.mat || 'Aucun', niv: 1, mu: x.g + (x.g2 ? ', ' + x.g2 : ''), how: (x.notes || '').split('\n').map(t => t.trim()).filter(Boolean), err: [], tip: '', dose: '',
      pk: z ? [z] : [], sk: (MYG.find(g => g[0] === x.g2) || [])[1] ? [(MYG.find(g => g[0] === x.g2) || [])[1]] : [], cat, t: x.timed ? (cat === 'cardio' ? 600 : 30) : 0, own: 1 }); });
  try { mvZoneCacheReset(); } catch (e) {}
}
function myExoForm(id, name, pick) {
  const x = (S.myExo || []).find(e => e.id === id) || { n: (name || '').trim().replace(/^./, c => c.toUpperCase()), g: 'Pectoraux', g2: '', mat: 'Haltères', timed: 0, notes: '' };
  const opt = (L, v) => L.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('');
  sheet(`<h2>${id ? '✏️ Modifier mon exercice' : '✍️ Créer mon exercice'}</h2><p class="mu small">Il rejoint la bibliothèque : vous le retrouverez en recherche, dans vos séances types et vos statistiques.</p>
    <label class="f">Nom<input class="in" id="meN" maxlength="60" value="${esc(x.n)}" placeholder="ex. Pull-over à la poulie prise corde"></label>
    <div class="grid2"><label class="f">Muscle principal<select class="in" id="meG">${opt(MYG.map(g => g[0]), x.g)}</select></label><label class="f">Muscle secondaire<select class="in" id="meG2"><option value="">—</option>${opt(MYG.map(g => g[0]), x.g2)}</select></label></div>
    <div class="grid2"><label class="f">Matériel<select class="in" id="meM">${opt(MYMAT, x.mat)}</select></label><label class="f">Se mesure en<select class="in" id="meT"><option value="0" ${x.timed ? '' : 'selected'}>Répétitions</option><option value="1" ${x.timed ? 'selected' : ''}>Durée (secondes)</option></select></label></div>
    <label class="f">Comment le faire (facultatif, une étape par ligne)<textarea class="in" id="meH" rows="3" placeholder="Position de départ…&#10;Mouvement…">${esc(x.notes || '')}</textarea></label>
    <p class="mu tiny" style="margin:0 0 10px">Matériel « Aucun » = au poids du corps (bouton « ＋ Lest » disponible pendant la séance).</p>
    <button class="btn pri w" onclick="myExoSave('${id || ''}', ${pick ? 1 : 0})">${id ? 'Enregistrer' : pick && L ? 'Créer et ajouter à la séance' : 'Créer l’exercice'}</button>`);
}
function myExoSave(id, pick) {
  const n = (($('#meN') || {}).value || '').trim().slice(0, 60); if (n.length < 2) return toast('Donnez un nom à l’exercice');
  if (!id && LIB.some(m => norm(m.n) === norm(n))) return toast('Cet exercice existe déjà dans la bibliothèque : cherchez « ' + n + ' »', 4000);
  S.myExo = S.myExo || []; const g = $('#meG').value, g2 = $('#meG2').value, o = { n, g, g2: g2 !== g ? g2 : '', mat: $('#meM').value, timed: +$('#meT').value, notes: ($('#meH').value || '').slice(0, 600) };
  let x = S.myExo.find(e => e.id === id); if (x) Object.assign(x, o); else { x = { id: 'u_' + uid(), ...o }; S.myExo.push(x); }
  myExoSync(); save(); closeSheet();
  /* le nom affiché dans les séances passées suit la modification */
  if (id) S.sessions.forEach(s => (s.items || []).forEach(it => { if (it.mv === id) it.n = n; }));
  if (pick && L && !id) { L.items.push(newItem(x.id)); renderLive(); toast('✅ ' + n + ' créé et ajouté'); }
  else { toast(id ? '✏️ Exercice modifié' : '✍️ Exercice créé : retrouvez-le dans la bibliothèque'); if (typeof libRefresh === 'function') try { libRefresh(); } catch (e) {} if (route.v === 'lib') render(); }
}
function myExoDel(id) {
  const x = (S.myExo || []).find(e => e.id === id); if (!x) return;
  const used = S.sessions.filter(s => (s.items || []).some(it => it.mv === id)).length;
  if (!confirm(`Supprimer « ${x.n} » de vos exercices ?${used ? `\nIl reste visible dans vos ${used} séance${used > 1 ? 's' : ''} passée${used > 1 ? 's' : ''}.` : ''}`)) return;
  S.sessions.forEach(s => (s.items || []).forEach(it => { if (it.mv === id && !it.n) it.n = x.n; }));
  S.myExo = S.myExo.filter(e => e.id !== id); myExoSync(); save(); closeSheet(); render(); toast('Exercice supprimé');
}
function myExoList() {
  const A = S.myExo || []; if (!A.length) return '';
  return `<h3 class="sec">✍️ Mes exercices (${A.length})</h3>${A.map(x => libRow(mvById(x.id))).join('')}`;
}

Object.entries({ squatesp: 'squatchaise', molletisoL: 'mollets', isomtp: 'sdt', ponthold: 'pont', isowrist: 'poignetpro', isorotext: 'rotext', pogo: 'corde' }).forEach(([id, src]) => { if (IMG[src] && !IMG[id]) IMG[id] = [IMG[src][0], IMG[src][1], IMG[src][2] || '', src]; });
/* images : on réutilise la photo de l’exercice le plus proche (même mouvement, même plan) */
Object.entries({"pullopoulie":"pulldownbt","pullopouliebanc":"pullover","marteaupoulie1":"marteaucorde","curlpoulie1":"curlpoulie","curlbayes":"curlpoulie","tricroise":"triceps","kickpoulie":"kickbackh","devpoulie1":"xcablechestpress","visavis":"ecarte","pendlay":"rowb","sealrow":"rowTcouche","rowappui":"rowTcouche","krocrow":"rowh","meadows":"xbentoveronearmlongbarr","tirage1genou":"tirage1bras","tracmachine":"tracassist","dipsmachine2":"dipsmachine","yraise":"xdumbbelllyingrearlater","luraise":"elev","zpress":"dm","vikingpress":"landmine","elevpouliedos":"elevpoulie","oiseaupoulie1":"oiseaupoulie","beltsquat":"machinesquat","presse1":"presse","hipthrustm":"hipthrust","hipthrust1":"glutepont1","abdpoulie":"xcablehipadduction","revnordic":"nordic","bulgareh":"bulgare","hyperext":"xweightedballhyperexten","valise":"farmer","rotlandmine":"woodchop"}).forEach(([id, src]) => { if (IMG[src] && !IMG[id]) IMG[id] = [IMG[src][0], IMG[src][1], IMG[src][2] || '', src]; });

/* ===================== COACH IA : bilans automatiques, progression des charges, test de clé ===================== */
/* historique des 3 dernières performances par exercice, pour proposer des charges réalistes */
function aiPerfHist(ids) {
  const out = {}, ss = [...S.sessions].sort((a, b) => b.date.localeCompare(a.date));
  for (const id of [...new Set(ids)].slice(0, 12)) { const h = [];
    for (const s of ss) { const it = (s.items || []).find(i => i.mv === id && (i.sets || []).some(z => z.done)); if (!it) continue;
      h.push({ date: s.date, series: it.sets.filter(z => z.done).map(z => (z.sec ? z.sec + 's' : z.reps) + (+z.kg ? '×' + z.kg + 'kg' : '')).join(', '), effort: s.rpe || undefined }); if (h.length >= 3) break; }
    out[id] = h; }
  return out;
}
/* charge proposée par l’IA bornée : jamais plus de +10 % sur le meilleur récent, arrondie à 0,5 kg */
function aiKg(id, kg) {
  if (!(kg > 0)) return 0; const lp = lastPerf(id), best = lp ? Math.max(0, ...lp.sets.map(z => +z.kg || 0)) : 0;
  const cap = best ? best * 1.1 : Math.max(20, (+S.profile.poids || 70) * 1.2);
  return Math.round(Math.min(kg, cap, 300) * 2) / 2;
}
async function aiTest() {
  const c = { prov: $('#aiProv').value, key: $('#aiKey').value.trim(), base: ($('#aiBase') || {}).value || '', model: ($('#aiModel') || {}).value || '' };
  if (!c.key) return toast('Collez d’abord une clé');
  try { localStorage.setItem(AIK, JSON.stringify(c)); } catch (e) {}
  toast('🔌 Test en cours…');
  try { const t = await aiCall('Réponds uniquement par le mot OK.', 'Test de connexion'); toast(`✅ Clé valide · modèle ${AI_USED}${/ok/i.test(t) ? '' : ' (réponse inattendue)'}`, 4000); }
  catch (e) { toast('❌ ' + (/key|API_KEY|401|403/i.test(e.message) ? 'Clé refusée : vérifiez-la ou recréez-en une' : /quota|429|exhausted/i.test(e.message) ? 'Clé valide mais limite gratuite atteinte pour aujourd’hui' : e.message), 5000); }
}
const aiAutoOn = () => aiOn() && S.aiAuto !== false && navigator.onLine !== false;
/* bilan de 2-3 lignes juste après une séance, comparé à la précédente du même type */
function aiDebriefSoon(s) { if (!aiAutoOn() || !s || s.date !== today() || s.ai) return; setTimeout(() => aiDebrief(s.id).catch(() => {}), 1500); }
async function aiDebrief(id, force) {
  const s = S.sessions.find(x => x.id === id); if (!s || (s.ai && !force)) return;
  const prev = [...S.sessions].filter(x => x.id !== id && x.sport === s.sport && x.date <= s.date && (!s.nom || x.nom === s.nom || !x.nom)).sort((a, b) => b.date.localeCompare(a.date))[0];
  const d = x => x && { date: x.date, nom: x.nom, min: x.dur, effort: x.rpe, km: distKm(x) ? +distKm(x).toFixed(2) : undefined, exos: (x.items || []).map(it => `${it.n || mvName(it)}: ${it.sets.filter(z => z.done).map(z => (z.sec ? z.sec + 's' : z.reps) + (+z.kg ? '×' + z.kg + 'kg' : '')).join(', ')}`).slice(0, 10), note: x.note || undefined };
  const txt = await aiCall(AI_SYS, `Contexte (JSON) :\n${aiContext()}\n\nSéance qui vient d’être faite : ${JSON.stringify(d(s))}\nSéance précédente comparable : ${JSON.stringify(d(prev) || null)}\n\nFais un bilan très court (3 lignes maximum, sans titre) : 1 point fort concret, 1 point à surveiller, et quoi faire la prochaine fois (charges ou répétitions précises si c’est de la musculation).`);
  const x = S.sessions.find(y => y.id === id); if (!x) return;
  x.ai = txt.trim().slice(0, 700); save();
  toast('🤖 Le bilan du coach est prêt : ouvrez la séance', 3500);
  if ($('#aiDeb_' + id)) $('#aiDeb_' + id).outerHTML = aiSessBox(x);
}
function aiSessBox(s) {
  if (s.ai) return `<div class="aibox" id="aiDeb_${s.id}" style="margin-top:10px"><div class="mu tiny" style="margin-bottom:4px">🤖 Le mot du coach</div>${mdLite(s.ai)}</div>`;
  if (!aiOn() || !s.sport) return '';
  return `<div id="aiDeb_${s.id}" style="margin-top:10px"><button class="btn sm" onclick="this.disabled=true;this.textContent='🤖 Analyse…';aiDebrief('${s.id}',1).catch(e=>{toast('⚠️ '+e.message,4000);this.disabled=false;this.textContent='🤖 Bilan du coach'})">🤖 Bilan du coach</button></div>`;
}
/* récap de la semaine : le dimanche à partir de 18 h (ou en début de semaine suivante), une fois par semaine */
let AI_WK_BUSY = false;
function aiWeekKey() { const n = new Date(), m = monday(n); if (n.getDay() === 0 && n.getHours() >= 18) return ymd(m); if (n.getDay() >= 1 && n.getDay() <= 2) { m.setDate(m.getDate() - 7); return ymd(m); } return null; }
function aiWeekCheck() {
  const k = aiWeekKey(); if (!k || AI_WK_BUSY || !aiAutoOn() || (S.aiWeek && S.aiWeek.k === k)) return;
  const e = new Date(k + 'T12:00:00'); e.setDate(e.getDate() + 6); const ke = ymd(e), W = S.sessions.filter(x => x.date >= k && x.date <= ke);
  if (!W.length) return; AI_WK_BUSY = true;
  aiCall(AI_SYS, `Données (JSON) :\n${aiContext()}\n\nFais le récap de ma semaine du ${k} au ${ke} (${W.length} séance${W.length > 1 ? 's' : ''}) en 5 lignes maximum : bilan chiffré (séances, temps, records éventuels), 1 point fort, 1 point à améliorer, et l’objectif concret pour la semaine qui vient. Ton motivant, sans titre.`)
    .then(t => { S.aiWeek = { k, t: t.trim().slice(0, 1200), d: today() }; save(); if (route.v === 'home') render(); }).catch(() => {}).finally(() => { AI_WK_BUSY = false; });
}
function aiWeekCard() {
  try { aiWeekCheck(); } catch (e) {}
  const w = S.aiWeek; if (!w || w.hide || (Date.now() - new Date(w.d + 'T12:00:00')) / 864e5 > 4) return '';
  return `<div class="card aibox" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px"><b>🤖 Récap de la semaine</b><button class="btn sm ghost" onclick="S.aiWeek.hide=1;save();render()" aria-label="Masquer">✕</button></div>${mdLite(w.t)}<button class="btn sm" style="margin-top:8px" onclick="openCoach()">💬 En parler au coach</button></div>`;
}

/* ===================== ACCUEIL : séances faites aujourd’hui, avec leurs chiffres (touchez pour le détail) ===================== */
function todayDone(list) {
  const nb = n => Math.round(n).toLocaleString('fr-FR');
  const rows = list.map(x => { const sp = SPORTS[x.sport] || SPORTS.autre || { ic: '🏅', nom: 'Séance' }, km = distKm(x), ser = (x.items || []).reduce((a, it) => a + (it.sets || []).filter(z => z.done).length, 0), v = x.items ? volKg(x) : 0, k = kc(x);
    const st = [x.dur ? '⏱ ' + hmin(x.dur) : '', v ? '🏋️ ' + nb(v) + ' kg' : '', ser ? ser + ' série' + (ser > 1 ? 's' : '') : '', km ? '📍 ' + frDec(+km.toFixed(2)) + ' km' : '', k ? '🔥 ' + nb(k) + ' kcal' : '', x.rpe ? 'effort ' + x.rpe + '/10' : ''].filter(Boolean);
    return `<button class="td-row" onclick="openSession('${x.id}')"><span class="td-ic" style="--c:${sp.c || 'var(--ac)'}">${sp.ic}</span><span class="td-t"><b>${esc(x.nom || sp.nom)}</b><small>${st.map(t => '<span style="white-space:nowrap">' + t + '</span>').join(' · ') || 'Voir le détail'}</small></span><span class="td-go">›</span></button>`; }).join('');
  return `<div class="td-list">${rows}</div>${streak() > 1 ? `<div class="mu small" style="margin-top:6px;font-weight:600">🔥 ${streak()} jours d’affilée</div>` : ''}`;
}
