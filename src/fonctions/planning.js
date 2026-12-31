// ===================== Planning de la semaine, objectif daté, phases =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

function phase() {
  const e = S.event; if (!e || !e.date) return null;
  const d = Math.round((parseD(e.date) - parseD(today())) / 864e5); // jours calendaires (changement d'heure)
  if (d < -7) return null; if (d < 0) return { k: 'recup', d };
  const w = Math.ceil((d + 1) / 7);
  const k = w <= 1 ? 'affutage' : w <= 4 ? 'intensif' : w % 4 === 0 ? 'allegee' : w <= 12 ? 'construction' : 'fondation';
  return { k, d, w };
}
function applyPhase(s) {
  const p = phase(); if (!p || !s.items || typeof s.phase === 'number') return s; // rééducation : ses propres phases, pas celles d'une compétition
  s.phase = p.k;
  s.items.forEach(it => {
    if (typeof it.sets !== 'number') return;
    if (p.k === 'affutage') it.sets = Math.max(1, Math.round(it.sets * .6));
    else if (p.k === 'allegee' || p.k === 'recup') it.sets = Math.max(1, it.sets - 1);
    else if (p.k === 'intensif' && it.reps && it.reps > 5) { it.reps = Math.max(3, it.reps - 2); it.rest = (it.rest || 60) + 30; }
  });
  return s;
}
function eventForm() {
  if (typeof objForm === 'function') return objForm();
  const e = S.event || {};
  sheet(`<h2>🎯 Objectif compétition</h2><p class="mu small">Match, course, combat, passage de grade… Les séances s’organisent en phases jusqu’au jour J : fondation, construction, intensification, puis affûtage.</p>
    <label class="f">Nom de l’objectif</label><input class="in" id="evN" value="${esc(e.nom || '')}" placeholder="Ex. 10 km de Lyon, tournoi de judo">
    <label class="f">Date</label><input class="in" type="date" id="evD" value="${e.date || ''}" min="${today()}">
    <button class="btn pri w" style="margin-top:14px" onclick="if(!$('#evD').value)return toast('Choisis une date');S.event={nom:$('#evN').value.trim()||'Mon objectif',date:$('#evD').value};save();closeSheet();render();toast('🎯 Objectif enregistré')">Enregistrer</button>
    ${S.event ? `<button class="btn ghost w" style="margin-top:8px" onclick="S.event=null;save();closeSheet();render()">Supprimer l’objectif</button>` : ''}`);
}
function eventCard() {
  if (S.event && S.event.type && S.event.type !== 'compet' && typeof objCard === 'function') return objCard();
  const p = phase(); if (!p) return '';
  const [e, n, t] = PH[p.k];
  return `<div class="card evcard" onclick="eventForm()"><div class="row"><div class="em" style="font-size:26px">${e}</div><div style="flex:1;min-width:0"><b>${esc(S.event.nom)} · ${p.d > 0 ? 'J-' + p.d : p.d === 0 ? 'aujourd’hui !' : 'terminé'}</b><div class="mu small">Phase : ${n}. ${t}</div></div></div></div>`;
}
// jours prévus par le programme suivi (selon la fréquence, à partir d'aujourd'hui)
// ===================== v26.0 : UNE SEULE VÉRITÉ POUR LE RYTHME =====================
// Séances demandées par semaine. Accueil, calendrier, objectif du mois, retard, Planifier, bilans et programme lisent tous wantPerWeek() / weekGoal() / goalOn().
// Mode reprise : 2 par semaine. Douleur du jour (4/10 et plus) : 3 au maximum. Rééducation : le rythme du programme de soin. Coach : ses jours, avec un jour de repos entre deux.
const REP_RATE = 2, PAIN_RATE = 3;
const careCap = () => repOn() ? REP_RATE : painZs(4).length ? PAIN_RATE : 7, careSlow = () => careCap() < 7;
const spaced = D => { let n = 0, last = -9; D.slice().sort((a, b) => a - b).forEach(d => { if (d - last >= 2 && !(n && d === 6 && D.includes(0))) { n++; last = d; } }); return Math.max(1, n); };
function wantPerWeek() {
  if (duoOn()) return Math.min(7, duoX().reduce((a, x) => a + (x.n || 0), 0)); const p = S.prog && PROGRAMS.find(x => x.id === S.prog.id);
  if (!p) return Math.min(+S.profile.jours || 3, careCap()); if (p.reh || !careSlow()) return p.freq; return p.days ? Math.min(p.freq, spaced(p.days)) : Math.min(p.freq, careCap());
}
// historique du rythme demandé : [[jour, objectif]] (0 = rythme habituel), pour que les semaines passées en reprise gardent leur objectif
function careLog() {
  const g = careSlow() ? wantPerWeek() : 0, A = S.goalLog, l = A && A.at(-1); if (!l) { if (g) S.goalLog = [[repOn() && S.reprise.since || today(), g]]; return; }
  if (l[1] === g) return; if (l[0] === today()) A.pop(); if ((A.at(-1) || [0, 0])[1] !== g) A.push([today(), g]); if (A.length > 80) A.splice(0, A.length - 80); if (!A.length) delete S.goalLog;
}
// objectif par semaine valable ce jour-là
function goalOn(d) { const j = +S.profile.jours || 3; if (d >= today()) return careSlow() ? wantPerWeek() : j; const l = (S.goalLog || []).filter(x => x[0] <= d).at(-1); return l && l[1] ? l[1] : j; }
// objectif d’une semaine : le rythme le plus doux demandé pendant cette semaine
function weekGoal(off = 0) { const D = weekDates(off).filter(d => d <= today()); return Math.max(1, off === 0 && careSlow() ? wantPerWeek() : Math.min(...(D.length ? D : [today()]).map(goalOn))); }
const goalOfWeek = d => weekGoal(Math.round((monday(parseD(d)) - monday(new Date())) / 6048e5));
// jours où le rythme était ralenti : ils ne comptent pas comme du retard sur un programme
function careDaysSince(d0) { let n = 0; for (let d = d0, k = 0; d < today() && k < 400; d = ymdAdd(d, 1), k++) { const l = (S.goalLog || []).filter(x => x[0] <= d).at(-1); if (l && l[1]) n++; } return n; }
// jours habituels, réduits au nombre demandé en gardant le plus d’écart possible
function careDays(D) {
  const n = wantPerWeek(), p = S.prog && PROGRAMS.find(x => x.id === S.prog.id); if (!careSlow() || (p && p.reh) || D.length <= n) return D; let best = null;
  for (let m = 1; m < 128; m++) { const L = [0, 1, 2, 3, 4, 5, 6].filter(i => m >> i & 1); if (L.length !== n || !L.every(x => D.includes(x))) continue; const g = Math.min(7, ...L.map((x, i) => (L[(i + 1) % n] - x + 7) % 7 || 7)); if (!best || g > best.g) best = { g, L }; } return best ? best.L : D.slice(0, n);
}
const careRateTxt = () => { const n = wantPerWeek(); return `${n} séance${n > 1 ? 's' : ''} par semaine ${repOn() ? 'pendant ta reprise' : 'tant que tu as mal'}`; };
function defaultDays() { const f = wantPerWeek(); return { 1: [2], 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] }[f] || [0, 2, 4]; }
// jours fériés (France) : pas de séance planifiée d'office ces jours-là (Noël, Jour de l'an…) — on peut toujours s'entraîner
function easterOf(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); }
function isHoliday(d) { const md = d.slice(5); if (['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'].includes(md)) return true; const y = +d.slice(0, 4), e = easterOf(y), add = n => { const x = new Date(e); x.setDate(x.getDate() + n); return ymd(x); }; return [add(1), add(39), add(50)].includes(d); }
function weekDates(off) { const a = monday(new Date()); a.setDate(a.getDate() + 7 * off); return [...Array(7)].map((_, i) => { const d = new Date(a); d.setDate(d.getDate() + i); return ymd(d); }); }
// v22.5 : UNE règle d’écart pour tous les plannings (semaine, mois, programme) : pas de séance la veille ni le lendemain d’une autre, y compris du dimanche au lundi
const careNear = (d, L) => L.some(c => Math.abs(parseD(d) - parseD(c)) < 1.5 * 864e5);
// ---------- programme à jours fixes (v25.1) : le coach a choisi les jours, chaque séance reste sur le sien ----------
// Une séance manquée peut se faire le lendemain si ce jour est libre ; ensuite on passe à la suivante, rien ne s’accumule. Rien le jour d’un match.
const dayProg = () => { const p = S.prog && PROGRAMS.find(x => x.id === S.prog.id); return p && p.days ? p : null; };
const dayAll = p => progSessions(p).map((s, i) => ({ ...s, key: s.key || String(i) }));
function dayWeek(all) { const sk = S.prog.skip || []; return Math.max(1, ...all.filter(s => S.prog.done.includes(s.key) && !sk.includes(s.key)).map(s => s.week || 1)); }
function dayClose(all) { const w = dayWeek(all), old = all.filter(s => s.week < w && !S.prog.done.includes(s.key)).map(s => s.key); if (old.length) { S.prog.done.push(...old); S.prog.skip = (S.prog.skip || []).concat(old); } }
function daySched(p, all, n) {
  const t = today(), y = ymdAdd(t, -1), H = S.sessions.filter(s => s.prog === p.id).map(s => s.date), wait = S.prog.start > t && !H.length ? S.prog.start : '', used = new Set(S.prog.done), R = [], care = careGap(), D = care ? S.sessions.filter(countable).map(s => s.date) : []; let last = dayWeek(all), d = wait || t;
  const ok = x => !isMatch(x) && S.avail[x] !== 'off' && !(care && careNear(x, D.concat(R.map(r => r.d)))), take = (x, w, late) => { const s = all.find(q => q.day === w && q.week >= last && !used.has(q.key)); if (s) { used.add(s.key); last = s.week; R.push({ d: x, s, late }); } };
  if (!wait && H.includes(t)) d = ymdAdd(t, 1); else if (!wait && S.prog.start <= y && !H.includes(y) && !p.days.includes(evDow(t)) && p.days.includes(evDow(y)) && ok(t)) { take(t, evDow(y), 1); d = ymdAdd(t, 1); }
  for (let k = 0; k < 400 && R.length < n && used.size < all.length; k++, d = ymdAdd(d, 1)) if (p.days.includes(evDow(d)) && ok(d)) take(d, evDow(d), 0); return R;
}
function weekPlan(off = 0) {
  const duo = duoOn() && duoWeek(off); if (duo) return duo;
  const days = weekDates(off), t = today(), hasSess = d => S.sessions.some(x => x.date === d && countable(x));
  const done = off === 0 ? S.sessions.filter(x => days.includes(x.date) && countable(x)).length : 0, want = Math.max(0, wantPerWeek() - done);
  const dp = dayProg(); if (dp) { const items = daySched(dp, dayAll(dp), 14).filter(x => days.includes(x.d)).map(x => { const ex = S.avail[x.d] === 'court', s = JSON.parse(JSON.stringify(x.s)); return { date: x.d, s: ex ? express(s) : s, express: ex }; }); return { days, items, want: items.length, missing: 0, done, care: false, sea: false }; }
  const from = S.prog && S.prog.start > t && !(S.prog.done || []).length ? S.prog.start : t; /* début différé (choisi par le coach) */
  const cand = days.filter(d => d >= from && S.avail[d] !== 'off' && !hasSess(d) && (!isHoliday(d) || S.avail[d] === 'court')), P = pref(), chosen = [], before = off > 0 ? weekPlan(off - 1).items.map(i => i.date) : [], care = careGap() && !(S.prog && /^reh_/.test(S.prog.id));
  // v22.2 : douleur ou reprise → jamais deux jours de suite proposés d’office
  const reh = !!(S.prog && /^reh_/.test(S.prog.id)), near = d => (!reh && evBusy(d)) || care && careNear(d, chosen.concat(before, S.sessions.filter(countable).map(x => x.date)));
  cand.filter(d => P.includes((parseD(d).getDay() + 6) % 7)).forEach(d => { if (chosen.length < want && !near(d)) chosen.push(d); });
  while (chosen.length < want) { // compléter en espaçant au maximum les séances
    const rest = cand.filter(d => !chosen.includes(d) && !near(d)); if (!rest.length) break;
    const gap = d => Math.min(9, ...chosen.concat(days.filter(hasSess)).map(c => Math.abs(parseD(d) - parseD(c)) / 864e5));
    chosen.push(rest.sort((x, y) => gap(y) - gap(x) || (S.avail[x] === 'court') - (S.avail[y] === 'court'))[0]);
  }
  chosen.sort();
  // séances du programme dans l'ordre (la semaine suivante reprend après celles de cette semaine)
  let queue = [];
  if (S.prog) { progFix(); const p = PROGRAMS.find(x => x.id === S.prog.id); if (p) queue = progSessions(p).filter(x => !S.prog.done.includes(x.key)); }
  const skip = off === 1 ? weekPlan(0).items.length : 0;
  const items = chosen.map((d, i) => { const base = queue[skip + i]; let s = base ? personalize(JSON.parse(JSON.stringify(base))) : null; const ex = S.avail[d] === 'court'; if (s && ex) s = express(s); return { date: d, s, express: ex }; });
  return { days, items, want, missing: Math.max(0, want - chosen.length), done, care, sea: !reh && days.some(evBusy) };
}
function plannedMap() {
  const m = new Map(); [0, 1].forEach(o => weekPlan(o).items.forEach(it => m.set(it.date, it))); const reh = !!(S.prog && /^reh_/.test(S.prog.id)), care = careGap() && !reh;
  if (S.prog || (S.remind && S.remind.days.length)) for (let w = 2; w < 6; w++) weekDates(w).forEach((d, i, W) => { if (!(care && W.filter(x => m.has(x)).length >= wantPerWeek()) && pref().includes((parseD(d).getDay() + 6) % 7) && S.avail[d] !== 'off' && !isHoliday(d) && (reh || !(dayProg() ? isMatch(d) : evBusy(d))) && !(care && careNear(d, [...m.keys()]))) m.set(d, { date: d }); });
  return m;
}
function plannedDays() { return new Set(plannedMap().keys()); }
// version courte d'une séance : 4 exercices et 20 min au maximum (soins compris), une série de moins, cardio raccourci
function express(s) {
  const x = JSON.parse(JSON.stringify(s)); x.express = true; x.nom = x.nom + ' · express';
  if (x.items) { const so = x.items.filter(it => it.soin); x.items = x.items.filter(it => it.soin || x.items.filter(y => !y.soin).indexOf(it) < 4).map(it => typeof it.sets === 'number' && !(it.ed && it.ed.n) ? { ...it, sets: Math.max(2, it.sets - 1) } : it); if (x.items.length > so.length) fitDur(x, 20, { prog: 1, nofill: 1 }); }
  if (x.blocks) x.blocks = x.blocks.map(b => /corps/i.test(b.t) ? { ...b, d: b.d + ' — version courte : environ la moitié' } : b);
  return x;
}
// écart d’un jour entre deux séances : douleur du jour (4/10 et plus) ou mode reprise
function careGap() { return repOn() || painZs(4).length > 0; }
function setAvail(d, v) { if (v === 'ok') delete S.avail[d]; else S.avail[d] = v; save(); }
function openPlanner(off) {
  if (off != null) planOff = off; const P = weekPlan(planOff), ws = P.days[0], t = today();
  const lab = d => parseD(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' });
  const plan = new Map(P.items.map(i => [i.date, i]));
  let h = `<h2>📅 Planifier ${planOff ? 'la semaine prochaine' : 'cette semaine'}</h2><p class="mu small">Indique les jours où tu as quelque chose de prévu : ${careSlow() ? `<b>${careRateTxt()}</b>, avec un jour de repos entre deux` : `tes ${P.want + P.done} séances sont réparties sur les autres jours`}, en version express les jours chargés.</p>
    <div class="seg"><button class="${planOff === 0 ? 'on' : ''}" onclick="openPlanner(0)">Cette semaine</button><button class="${planOff === 1 ? 'on' : ''}" onclick="openPlanner(1)">Semaine prochaine</button></div>`;
  if (P.care) h += careTip('Un jour de repos est gardé entre deux séances. Si tu en ajoutes une la veille ou le lendemain d’une autre, garde-la très légère.');
  const gone = P.days.filter(d => d < t && !S.sessions.some(x => x.date === d)).length; if (gone) h += `<p class="mu tiny" style="margin:4px 2px 8px">${gone} jour${gone > 1 ? 's' : ''} déjà passé${gone > 1 ? 's' : ''}, masqué${gone > 1 ? 's' : ''}.</p>`;
  h += P.days.filter(d => d >= t || S.sessions.some(x => x.date === d)).map(d => { const past = d < t, v = S.avail[d] || 'ok', it = plan.get(d), did = S.sessions.filter(x => x.date === d);
    return `<div class="dayrow ${past ? 'past' : ''} ${v}"><div class="dl"><b class="cap1">${lab(d)}</b><small>${did.length ? '✓ ' + did.map(x => esc(x.nom || SPORTS[x.sport].nom)).join(', ') : it ? `${it.express ? '⏱️ ' : '💪 '}${it.s ? esc(it.s.nom) : 'Séance prévue'}${(it.more || []).map(x => ' + ' + esc(x.s.nom)).join('')}` : past ? '' : v === 'off' ? 'Pas d’entraînement' : 'Repos'}</small></div>
      ${past ? '' : `<div class="avb">${Object.entries(AV).map(([k, [e, l]]) => `<button class="${v === k ? 'on ' + k : ''}" title="${l}" onclick="setAvail('${d}','${k}');openPlanner()">${e}</button>`).join('')}</div>`}</div>`; }).join('');
  const nIt = P.items.reduce((n, i) => n + 1 + (i.more || []).length, 0);
  if (P.missing && P.care) h += `<div class="tip">🔄 ${nIt ? `Encore ${nIt} séance${nIt > 1 ? 's' : ''} possible${nIt > 1 ? 's' : ''} d’ici dimanche` : 'Plus de séance d’ici dimanche'}, avec un jour de repos entre deux. Rien à rattraper${S.prog ? ' : le programme continue la semaine prochaine, sans rien sauter' : ''}.</div>`;
  else if (P.missing && P.sea) h += `<div class="tip">📅 ${nIt} séance${nIt > 1 ? 's' : ''} au lieu de ${P.want} : rien n’est placé la veille, le jour ni le lendemain de ta compétition.${S.prog ? ' Le programme continue la semaine prochaine, sans rien sauter.' : ''}</div>`;
  else if (P.missing) h += `<div class="tip" style="border-color:rgba(245,158,11,.4);background:rgba(245,158,11,.08);color:#fde68a">⚠️ ${P.missing} séance${P.missing > 1 ? 's' : ''} ne rentre${P.missing > 1 ? 'nt' : ''} pas cette semaine : ${S.prog ? 'le programme reprendra là où tu en es, sans rien sauter.' : 'pas de souci, garde le rythme la semaine suivante.'} Astuce : marque un jour chargé « ⏱️ Peu de temps » plutôt que « ❌ » pour faire une séance express.</div>`;
  else h += `<div class="tip">✅ Semaine prête : ${nIt} séance${nIt > 1 ? 's' : ''} prévue${nIt > 1 ? 's' : ''}${P.items.some(i => i.express) ? ', dont des versions express les jours chargés' : ''}.</div>`;
  h += `<p class="mu tiny" style="margin-top:10px">✅ disponible · ⏱️ peu de temps (séance express) · ❌ indisponible</p>
    <button class="btn pri w" style="margin-top:8px" onclick="S.weekOk['${ws}']=1;save();closeSheet();render();toast('Semaine planifiée 📅')">Valider ma semaine</button>`;
  const sh = $('#sheetBg .sheet'); if (sh) { sh.innerHTML = '<div class="grab"></div>' + h; } else sheet(h);
}
function openDay(k) {
  const L = S.sessions.filter(s => s.date === k);
  const v = S.avail[k] || 'ok', pl = plannedMap().get(k);
  sheet(`<h2 class="cap1">${fmtDate(k)}</h2><p class="mu small">${L.length ? L.length + ' séance(s)' : pl ? (pl.express ? '⏱️ Séance express prévue' : '💪 Séance prévue') + (pl.s ? ' : ' + esc(pl.s.nom) + (pl.more || []).map(x => ' + ' + esc(x.s.nom)).join('') : '') : 'Aucune séance ce jour-là.'}</p>${L.map(sessRow).join('')}
    ${k >= today() ? `<label class="f">Ce jour-là, je suis…</label><div class="seg" style="margin-top:6px">${Object.entries(AV).map(([x, [e, l]]) => `<button class="${v === x ? 'on' : ''}" onclick="setAvail('${k}','${x}');openDay('${k}');render()">${e} ${l}</button>`).join('')}</div>` : ''}
    <button class="btn pri w" style="margin-top:14px" onclick="closeSheet();logForm(null,'${k}')">${ic('plus')}Ajouter une séance ce jour</button>`);
}
