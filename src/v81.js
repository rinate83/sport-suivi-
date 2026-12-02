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
    ${(s.items || []).map((it, i) => { const timed = it.sets.some(z => z.sec != null); return `<div class="card" style="padding:10px 12px;margin-top:10px"><div class="row" style="justify-content:space-between"><b>${esc(mvName(it))}</b><button class="btn sm ghost" onclick="ED.items.splice(${i},1);edRender()" aria-label="Retirer l’exercice">🗑</button></div>
      ${it.sets.map((z, j) => `<div class="row ed-set"><span class="mu small" style="width:22px">${j + 1}</span>${timed ? `<input class="in" inputmode="numeric" value="${z.sec ?? ''}" onchange="ED.items[${i}].sets[${j}].sec=edNum(this.value)" aria-label="Secondes"><span class="mu small">s</span>` : `<input class="in" inputmode="numeric" value="${z.reps ?? ''}" onchange="ED.items[${i}].sets[${j}].reps=edNum(this.value)" aria-label="Répétitions"><span class="mu small">rép.</span><input class="in" inputmode="decimal" value="${z.kg === '' || z.kg == null ? '' : String(z.kg).replace('.', ',')}" onchange="ED.items[${i}].sets[${j}].kg=edNum(this.value)" aria-label="Kilos"><span class="mu small">kg</span>`}<button class="btn sm ghost" onclick="ED.items[${i}].sets.splice(${j},1);edRender()" aria-label="Supprimer la série">✕</button></div>`).join('')}
      <button class="btn sm ghost" onclick="const L2=ED.items[${i}].sets,l=L2.at(-1)||{reps:10};L2.push({...l,done:true,pr:false});edRender()">＋ Série</button></div>`; }).join('')}
    ${s.items || ['force', 'libre'].includes(sp.kind) ? `<div class="row" style="gap:8px;margin-top:10px"><input class="in" id="edAdd" list="edMv" placeholder="Ajouter un exercice…" style="margin:0"><datalist id="edMv">${LIB.slice(0, 1200).map(m => `<option value="${esc(m.n)}">`).join('')}</datalist><button class="btn" onclick="edAddMv()">Ajouter</button></div>` : ''}
    <label class="f">Notes<textarea class="in" rows="2" onchange="ED.notes=this.value">${esc(s.notes || '')}</textarea></label>
    <div class="grid2" style="margin-top:12px"><button class="btn" onclick="ED=null;closeSheet()">Annuler</button><button class="btn pri" onclick="edSave()">${ic('check')}Enregistrer</button></div>`);
  const sh = $('#sheetBg .sheet'); if (sh) sh.scrollTop = sc;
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
    return ['volume', 'intensité', 'pic'][ph];
  });
  // PPL : double progression, +1 série sur le premier exercice en semaines 2-3 et 6-7, décharge en 4 et 8
  cycleBuild(P('ppl6'), (w, s) => {
    if (w % 4 === 3) { s.items.forEach(deload); return 'décharge'; }
    if (w % 4 >= 1) s.items[0].sets += 1; return '';
  });
}
cyclesInstall();
