// Tests des calculs d'Bogatyr (sans navigateur) : node tests/unit.mjs
import fs from 'fs'; import { createHash } from 'crypto'; import assert from 'assert/strict';
const store = {};
const el = () => ({ innerHTML: '', style: {}, classList: { toggle() {}, add() {}, remove() {} }, appendChild() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
globalThis.window = globalThis; globalThis.__TEST__ = true;
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
globalThis.document = { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], createElement: el, body: el(), documentElement: el() };
globalThis.matchMedia = () => ({ matches: false }); globalThis.addEventListener = () => {}; globalThis.innerWidth = 390; globalThis.innerHeight = 844;
const ORD = fs.readFileSync(new URL('../src/ORDRE.txt', import.meta.url), 'utf8').split('\n').map(x => x.trim()).filter(x => x && !x.startsWith('#') && !x.startsWith('['));
const src = ORD.map(f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')).join('\n');
(0, eval)(src.replace(/^(const|let) /gm, 'var ') + '\nglobalThis.__ctx = { get S() { return S; }, set S(v) { S = v; } };');
let ok = 0; const t = (name, f) => Promise.resolve().then(f).then(() => { ok++; console.log('✓', name); }).catch(e => { console.error('✗', name, '\n ', e.message); process.exitCode = 1; });
const S = () => __ctx.S;

await t('données : toutes les séances de sport utilisent des exercices existants', () => {
  const ids = new Set(LIB.map(m => m.id));
  for (const [k, s] of Object.entries(SPEC)) s.seances.forEach(se => se.slots.forEach(sl => sl.v.forEach(it => assert.ok(ids.has(it.mv), k + ':' + it.mv))));
  PROGRAMS.filter(p => !p.spec).forEach(p => (p.weeks ? p.weeks.flat() : p.seances).forEach(s => (s.items || []).forEach(it => assert.ok(ids.has(it.mv), p.id + ':' + it.mv))));
});
await t('données : chaque exercice a une image (sauf 3 sans photo dans la base libre)', () => { LIB.filter(m => !m.ext && !m.reh).forEach(m => assert.ok(IMG[m.id], 'image ' + m.id)); assert.ok(LIB.filter(m => m.ext && !IMG[m.id]).length <= 3); });
await t('bibliothèque v5 : ~1000 exercices, ids uniques, tous rangés dans un dossier', () => {
  assert.ok(LIB.length >= 990, LIB.length); assert.equal(new Set(LIB.map(m => m.id)).size, LIB.length);
  const T = libTree(), all = new Set(); LX.eq = 'all'; LX.niv = 0; LX.sec = false; T.kids.forEach(n => nodeItems(n, LIB).forEach(m => all.add(m.id)));
  assert.equal(all.size, LIB.length, 'exercices hors dossier : ' + JSON.stringify(LIB.filter(m => !all.has(m.id)).map(m => [m.id, m.n, m.cat, m.pk])));
  const pecs = nodeItems({ f: m => m.pk.includes('pecs') }, LIB); assert.ok(pecs.length > 50 && pecs.some(m => m.id === 'dc'));
  LX.eq = 'aucun'; assert.ok(libBase().every(m => /^aucun|tapis|sol\b/i.test(m.mat))); LX.eq = 'all';
});
await t('niveaux : 3 niveaux par séance de sport', () => { for (const k of Object.keys(SPEC)) for (let l = 1; l <= 3; l++) assert.ok(specSession(k, 0, l).items.length >= 4); });
await t('niveaux : un point faible au test rend l’exercice plus facile', () => {
  S().tests = [{ date: today(), scores: { force_haut: 5, force_bas: 3, gainage: 1, souplesse: 3, cardio: 3 }, level: 2, levelTxt: 'Intermédiaire', res: {} }];
  assert.equal(qLvl('gainage', 2), 1); assert.equal(qLvl('force_haut', 2), 3); assert.equal(qLvl('force_haut', 1), 2);
  assert.ok(specSession('boxe', 0, 2).items.some(i => i.fix === 'gainage'));
  S().tests = [];
});
await t('périodisation : affûtage la dernière semaine, -40 % de séries', () => {
  const d = new Date(); d.setDate(d.getDate() + 5); S().event = { nom: 'Course', date: ymd(d) };
  assert.equal(phase().k, 'affutage'); const s = applyPhase({ items: [{ mv: 'squat', sets: 5, reps: 5 }] }); assert.equal(s.items[0].sets, 3);
  d.setDate(d.getDate() + 14); S().event.date = ymd(d); assert.equal(phase().k, 'intensif');
  S().event = null; assert.equal(phase(), null);
});
await t('douleurs : genou à 5/10 remplace squat et fentes par un exercice sûr, garde les pompes', () => {
  S().pain = { genou: { lvl: 5, since: today() } };
  const s = filterPain({ items: [{ mv: 'squat' }, { mv: 'fentes' }, { mv: 'pompe' }] });
  const ids = s.items.map(i => i.mv); assert.ok(ids.includes('pompe') && !ids.includes('squat') && !ids.includes('fentes') && s.items.filter(i => !i.soin).every(i => !mvZones(i.mv).includes('genou')), ids.join()); assert.equal(s.painRemoved.filter(x => !x.startsWith('🩹')).length, 2); // v20.0 : les soins doux pour le genou sont en plus
  S().pain = { genou: { lvl: 2, since: today() } }; assert.equal(filterPain({ items: [{ mv: 'squat' }] }).items.length, 1); S().pain = {};
});
await t('import FIT : séance de course lue correctement', () => {
  const FE = 631065600, ts = Math.floor(Date.UTC(2026, 10, 10, 7, 30) / 1000) - FE, b = [];
  const u8 = (...v) => v.forEach(x => b.push(x & 255)), u16 = v => u8(v, v >> 8), u32 = v => u8(v, v >> 8, v >> 16, v >> 24);
  u8(0x41, 0, 0); u16(18); u8(8); [[253, 4], [2, 4], [5, 1], [7, 4], [8, 4], [9, 4], [16, 1], [22, 2]].forEach(([n, s]) => u8(n, s, s === 4 ? 0x86 : s === 2 ? 0x84 : 2));
  u8(1); u32(ts + 2700); u32(ts); u8(1); u32(2700000); u32(2700000); u32(820000); u8(152); u16(85);
  const head = [12, 0x10, 0x34, 0x08, b.length & 255, (b.length >> 8) & 255, 0, 0, 46, 70, 73, 84];
  const a = parseFIT(new Uint8Array([...head, ...b, 0, 0]))[0];
  assert.equal(Math.round(a.sec), 2700); assert.equal(a.m, 8200); assert.equal(a.hr, 152); assert.equal(a.asc, 85);
  const s = toSession(a, 'garmin'); assert.equal(s.sport, 'course'); assert.equal(s.dist, 8.2); assert.equal(s.dur, 45);
});
await t('saisie rapide : « squat 4 séries de 8 à 80 kg, pompes 3 x 15 »', () => {
  const s = parseLog('squat 4 séries de 8 à 80 kg, pompes 3 x 15, gainage 3 fois 45 secondes');
  assert.equal(s.items[0].mv, 'squat'); assert.equal(s.items[0].sets.length, 4); assert.equal(s.items[0].sets[0].kg, 80);
  assert.equal(s.items[1].mv, 'pompe'); assert.equal(s.items[1].sets[0].reps, 15); assert.equal(s.items[2].sets[0].sec, 45);
  const c = parseLog('course 8 km en 45 minutes'); assert.equal(c.sport, 'course'); assert.equal(c.dist, 8); assert.equal(c.dur, 45);
});
await t('partage : une séance survit au lien compressé', async () => {
  const o = { nom: 'Haut du corps', sport: 'muscu', items: normItems([{ mv: 'pompe', sets: 3, reps: 12, rest: 60 }]) };
  const back = await unpack(await pack(o)); assert.deepEqual(back, JSON.parse(JSON.stringify(o)));
});
await t('charge : effort × durée sur 7 jours', () => {
  S().sessions = [{ id: 'a', date: today(), sport: 'course', dur: 40, rpe: 5 }]; assert.equal(loadStats().acute, 200); S().sessions = [];
});
await t('calories : MET × kg × h (Compendium 2024) et montre prioritaire', () => {
  S().profile.poids = 70; S().profile.age = 30;
  const run = kcalOf({ sport: 'course', dur: 60, dist: 10, rpe: 6 }); // 10 km/h ≈ 6,2 mph -> MET ≈ 9,7
  assert.ok(run.k > 640 && run.k < 700, 'course ' + run.k);
  assert.equal(kcalOf({ sport: 'mobilite', dur: 60, rpe: 3 }).k, Math.round(2.3 * 70));
  assert.equal(kcalOf({ sport: 'course', dur: 30, rpe: 6, ext: { kcal: 412 } }).k, 412);
  S().profile.age = 65; assert.ok(kcalOf({ sport: 'mobilite', dur: 60, rpe: 3 }).k < 161); S().profile.age = 30;
  S().profile.poids = ''; assert.equal(kcalOf({ sport: 'hiit', dur: 30, rpe: 9 }).est, true);
});
await t('poids du corps : 3 séries au plafond -> variante plus dure proposée', () => {
  S().sessions = [{ id: 'a', date: today(), sport: 'muscu', rpe: 7, items: [{ mv: 'pompe', target: 15, sets: [15, 16, 15].map(r => ({ reps: r, done: true })) }] }];
  const sg = suggest('pompe', 15, false); assert.equal(sg.next, 'pompe1demi');
  S().sessions[0].items[0].sets[2].reps = 12; assert.equal(suggest('pompe', 15, false).next, undefined);
  S().sessions = [];
  ['pdc1', 'pdc2', 'pdc3', 'pdcx'].forEach(id => assert.ok(PROGRAMS.find(p => p.id === id && p.mat === 'aucun')));
  LADDERS.flat().forEach(id => assert.ok(mvById(id), id));
});

await t('objectifs : pyramides et exercices adaptés au maximum', () => {
  S().tests = [{ date: '2026-01-01', res: { pompes: 20, tractions: 1 } }]; S().sessions = [];
  const pp = PROGRAMS.find(p => p.id === 'objpompes'), s1 = objAdjust(JSON.parse(JSON.stringify(pp.weeks[0][0])));
  const py = s1.items.find(i => i.pyrReps); assert.deepEqual(py.pyrReps, [5, 8, 11, 14, 11, 8, 5]);
  const s2 = objAdjust(JSON.parse(JSON.stringify(pp.weeks[0][1]))).items.map(i => i.mv);
  assert.ok(s2.includes('pompediam') && !s2.includes('pompeleste') && !s2.includes('pompeneg'), s2.join());
  const tp = PROGRAMS.find(p => p.id === 'objtractions'), t1 = objAdjust(JSON.parse(JSON.stringify(tp.weeks[0][0]))).items.map(i => i.mv);
  assert.ok(t1.includes('traciso') && t1.includes('negtraction') && !t1.includes('tractions'), t1.join());
  ['objpompes', 'objtractions', 'objcourse'].forEach(id => PROGRAMS.find(p => p.id === id).weeks.flat().forEach(se => (se.items || []).forEach(it => assert.ok(mvById(it.mv), id + ' ' + it.mv))));
  S().tests = [];
});
await t('statistiques de séance : volume, repos réels, muscles, records', () => {
  const t0 = 1.7e12, mk = (kg, reps, k) => ({ kg, reps, done: true, t: t0 + k * 120000 });
  S().sessions = [{ id: 'old', date: '2026-01-01', ts: 1, sport: 'muscu', rpe: 7, dur: 40, items: [{ mv: 'dc', rest: 90, sets: [mk(60, 8, 0), mk(60, 8, 1)] }] }];
  const s = { id: 'new', date: '2026-01-08', ts: 2, sport: 'muscu', rpe: 8, dur: 30, items: [{ mv: 'dc', rest: 90, target: 8, sets: [{ kg: 40, reps: 10, done: true, t: t0 - 120000, w: 'E' }, mk(65, 8, 0), mk(65, 8, 1), mk(65, 7, 2)] }] };
  const st = sessStats(s);
  assert.equal(st.sets, 3); assert.equal(st.vol, 65 * 23); assert.ok(st.prs.length >= 1, 'record attendu');
  assert.ok(st.restRatio > .8 && st.restRatio < 1.3, 'repos ' + st.restRatio); assert.ok(st.musc.Pectoraux === 3);
  assert.ok(st.score > 0 && st.score <= 100 && st.tips.length); S().sessions = [];
});

await t('supersets : enchaînement sans repos puis repos après le dernier exercice', () => {
  globalThis.L = { items: [{ mv: 'dc', rest: 90, ss: true, sets: [{ reps: 8 }, { reps: 8 }] }, { mv: 'rowh', rest: 60, sets: [{ reps: 8 }, { reps: 8 }] }, { mv: 'squat', rest: 120, sets: [{ reps: 5 }] }] };
  assert.deepEqual(grpOf(0), [0, 1]); assert.equal(ssTag(0), 'A1'); assert.equal(ssTag(1), 'A2'); assert.equal(ssTag(2), '');
  assert.deepEqual(nextSet(0, 0), [1, 0]); L.items[0].sets[0].done = L.items[1].sets[0].done = true;
  assert.deepEqual(nextSet(1, 0), [0, 1]); L.items[0].sets[1].done = L.items[1].sets[1].done = true; assert.deepEqual(nextSet(1, 1), [2, 0]);
  globalThis.L = null;
});
await t('disques : 100 kg sur barre de 20 = 25 + 15 par côté ; charge impossible signalée', () => {
  assert.deepEqual(platesFor(100, 20, PLATES).out, [25, 15]); assert.equal(platesFor(101, 20, PLATES).rest, 1); assert.deepEqual(platesFor(62.5, 20, PLATES).out, [20, 1.25]);
});
await t('nutrition : Mifflin-St Jeor, déficit en perte de poids, protéines 2 g/kg', () => {
  Object.assign(S().profile, { age: 30, sexe: 'h', poids: 80, taille: 180, obj: 'poids', jours: 3 }); const N = nutPlan();
  assert.equal(N.bmr, 1780); assert.ok(N.kcal < N.tdee); assert.equal(N.prot, 160); assert.ok(Math.abs(N.prot * 4 + N.fat * 9 + N.carb * 4 - N.kcal) < 10);
  S().profile.obj = 'muscle'; assert.ok(nutPlan().kcal > nutPlan().tdee);
});
await t('forme du jour et carte des muscles', () => {
  const r = readiness(); assert.ok(r.score >= 0 && r.score <= 100);
  S().sessions.push({ id: 'zz', date: today(), sport: 'muscu', items: [{ mv: 'dc', sets: [{ reps: 8, kg: 60, done: true }, { reps: 8, kg: 60, done: true }, { reps: 8, kg: 60, done: true, w: 'E' }] }] });
  const Z = weekZones(); assert.equal(Z.pecs, 2); assert.ok(Z.triceps >= 1); S().sessions = S().sessions.filter(x => x.id !== 'zz');
});
await t('défis : le classement voyage dans le lien compressé', async () => {
  const o = { i: 'abc123', n: 'Max de pompes', k: 'reps', m: 'pompe', a: today(), f: today(), b: 'Léa', s: { 'Léa': { v: 32, d: today() }, 'Tom': { v: 40, d: today() } } };
  const back = await unpack(await pack(o)); assert.deepEqual(back, o);
  assert.deepEqual(defiRank({ kind: 'reps', scores: o.s }).map(x => x[0]), ['Tom', 'Léa']); assert.deepEqual(defiRank({ kind: 'chrono', scores: o.s }).map(x => x[0]), ['Léa', 'Tom']);
});
await t('v5.1 : Ruffier pris à la montre ou P1 trop bas = score limité ; Confirmé exigeant', () => {
  Object.assign(S().profile, { age: 30, sexe: 'h' });
  const fit = scoreTest({ ruffier: [60, 110, 70] }); assert.equal(fit.scores.cardio, 4, 'Ruffier 4 = très bon, Dickson 6 = moyen'); assert.equal(scoreTest({ ruffier: [48, 80, 50] }).scores.cardio, 5);
  assert.equal(scoreTest({ ruffier: [48, 80, 50], montre: true }).scores.cardio, 4);
  const bad = scoreTest({ ruffier: [70, 85, 72], montre: true }); assert.equal(bad.scores.cardio, 3); assert.ok(bad.warn.length);
  const r = scoreTest({ pompes: 40, squats: 40, gainage: 60, souplesse: 2, ruffier: [60, 100, 62] }); assert.equal(r.level, 2, 'un point moyen empêche « Confirmé »');
});
await t('v5.1 : prescription selon objectif, test et historique', () => {
  Object.assign(S().profile, { obj: 'force', poids: 80, sexe: 'h' }); S().tests.push({ date: today(), level: 2, res: { pompes: 30, gainage: 80 } });
  const a = prescribe('squat'); assert.ok(a.reps <= 6 && a.rest >= 150 && a.kg > 40 && a.kg < 120, JSON.stringify(a));
  const c = prescribe('curl'); assert.ok(c.rest < a.rest && c.reps > a.reps);
  S().profile.obj = 'poids'; const p = prescribe('pompe'); assert.equal(p.reps, 18); assert.ok(p.rest <= 60);
  const g = prescribe('gainage'); assert.ok(g.sec >= 30 && g.sec <= 60, JSON.stringify(g)); S().tests.pop();
});
await t('v5.1 : recherche tolérante (« dev couché », « bench », mots dans le désordre)', () => {
  assert.equal(libSearch('dev couché', LIB)[0].id, 'dc'); assert.ok(libSearch('bench', LIB).some(m => m.id === 'dc')); assert.ok(libSearch('haltères développé incliné', LIB).some(m => m.id === 'dih'));
});
await t('v5.3 : séance du jour selon temps, matériel et muscles en retard', () => {
  Object.assign(S().profile, { obj: 'muscle', mat: ['aucun'], age: 30, sexe: 'h', poids: 80 }); const sv = S().prog; S().prog = null; const sv2 = S().ready; S().ready = {};
  const a = dayPlan(20), b = dayPlan(60); assert.ok(Math.abs(a.min - 20) <= 2 && Math.abs(b.min - 60) <= 2, 'v22.2 : durée tenue ' + a.min + ' / ' + b.min); assert.ok(b.s.items.filter(it => !it.soin).length >= 6);
  assert.ok(b.s.items.every(it => matOk(mvById(it.mv))), 'matériel'); assert.ok(!b.s.items.some(it => it.mv === 'dc'), 'pas de barre sans matériel');
  S().profile.mat = ['salle']; assert.ok(dayPlan(60).s.items.some(it => /Barre|Machine|Poulie/i.test(mvById(it.mv).mat))); S().prog = sv; S().ready = sv2;
});
await t('v5.3 : alternatives (mêmes muscles, matériel), stagnation, calories au pouls', () => {
  S().profile.mat = ['aucun']; const A = altsFor('dc'); assert.equal(A.length, 3); assert.ok(A.every(m => m.pk.includes('pecs') && matOk(m)), A.map(m => m.n).join());
  const sv = S().sessions; S().sessions = ['2026-10-01', '2026-10-05', '2026-10-09', '2026-10-13', '2026-10-17'].map((d, k) => ({ id: 'q' + k, date: d, sport: 'muscu', items: [{ mv: 'squat', sets: [{ reps: 5, kg: k < 2 ? 100 + k * 5 : 100, done: true }] }] }));
  assert.ok(stagnation('squat')); S().sessions[4].items[0].sets[0].kg = 115; assert.equal(stagnation('squat'), null); S().sessions = sv;
  Object.assign(S().profile, { sexe: 'h', age: 30, poids: 80 }); const k = hrKcal(130, 60); assert.ok(k > 450 && k < 750, k);
});
await t('v5.3 : bilan de la semaine', () => { const B = bilan('semaine'); assert.ok(B.tip.length > 10 && B.days === 7); });
await t('v5.6 : programme sur mesure (phases, matériel), objectifs datés, surcharge, records', () => {
  Object.assign(S().profile, { obj: 'force', jours: 4, mat: ['aucun'] }); const p = buildCustomProg();
  assert.equal(p.weeks.length, 8); assert.equal(p.weeks[0].length, 4); assert.equal(p.weeks[3][0].ph, 'D'); assert.ok(p.weeks.flat().every(s => s.items.every(it => matOk(mvById(it.mv)))));
  assert.ok(p.weeks[4][0].items.find(it => it.reps).reps < p.weeks[0][0].items.find(it => it.reps).reps, 'bloc force = moins de répétitions');
  const sv = S().sessions; const d = k => { const x = new Date(); x.setDate(x.getDate() - k); return ymd(x); };
  S().sessions = [70, 56, 42, 28, 14].map((k, i) => ({ id: 'g' + i, date: d(k), sport: 'muscu', items: [{ mv: 'tractions', sets: [{ reps: 5 + i, done: true }] }] }));
  const F = goalForecast({ mv: 'tractions', kind: 'reps', target: 15, date: d(-200) }); assert.ok(F.slope > 0 && F.eta && F.ok, JSON.stringify(F));
  S().sessions = [27, 20, 13].map((k, i) => ({ id: 'o' + i, date: d(k), sport: 'muscu', items: [{ mv: 'dc', sets: Array(4).fill(0).map(() => ({ reps: 8, kg: 60, done: true })) }] })).concat([{ id: 'o9', date: d(1), sport: 'muscu', items: [{ mv: 'dc', sets: Array(10).fill(0).map(() => ({ reps: 8, kg: 60, done: true })) }] }]);
  assert.ok(overload().some(o => o.k === 'pecs')); assert.ok(recordsHtml('dc').includes('1RM estimé')); S().sessions = sv;
});
await t('v5.7 : course (zones, prédictions, plan), vélo (plan en watts), niveau Élite', () => {
  S().perf = { vma: 16 }; const R = racePred(16); assert.ok(R[1][2] > 2400 && R[1][2] < 2900, 'un 10 km entre 40 et 48 min à 16 km/h');
  S().runPlan = { dist: 42.2, weeks: 16, days: 5, goal: '3:30:00' }; const p = buildRunPlan(S().runPlan);
  assert.equal(p.weeks.length, 16); assert.ok(p.weeks.at(-1).some(s => /Marathon/.test(s.nom))); assert.ok(p.weeks[12].some(s => /4:5\d\/km/.test(s.blocks[0].d)), 'allure marathon 3h30 ≈ 4:58/km'); assert.ok(/ 8 × 400/.test(p.weeks[5].find(s => /VMA/.test(s.nom)).blocks[0].d) || / [89]|1[0-2] × 400/.test(p.weeks[5].find(s => /VMA/.test(s.nom)).blocks[0].d));
  S().perf.ftp = 300; S().profile.poids = 70; const b = buildBikePlan({ goal: 'ftp', weeks: 8, days: 4 }); assert.ok(/27\d W/.test(b.weeks[0][0].blocks[0].d), 'sweet spot ≈ 270 W'); assert.equal(b.niv, 4, '4,3 W/kg = élite');
  Object.assign(S().profile, { sexe: 'h', age: 25 }); const r = scoreTest({ pompes: 70, squats: 75, gainage: 260, tractions: 25, souplesse: 4, cooper: 3400 }); assert.equal(r.level, 4); assert.equal(r.levelTxt, 'Élite');
  S().runPlan = null; S().perf = {};
});
await t('v5.8 : 70 succès sans erreur, rangs, débutant, programmes féminins, cycle', () => {
  addBadges(); assert.ok(BADGES.length >= 70, BADGES.length); BADGES.forEach(b => { const [c, t] = b[4](); assert.ok(Number.isFinite(c) && t > 0, b[0]); assert.ok(BADGE_OF[b[0]], 'famille ' + b[0]); });
  assert.equal(RANKS.length, 10); assert.equal(rankOf(0).r.n, 'Recrue'); assert.equal(rankOf(1300).r.n, 'Combattant'); assert.equal(rankOf(99999).r.n, 'Légende');
  for (let i = 0; i < 9; i++) for (let g = 0; g < 4; g++) { const x = gradeXp(i, g), R = rankOf(x); assert.deepEqual([R.i, R.g], [i, g], `grade ${i}.${g}`); if (x) assert.notEqual(rankOf(x - 1).n, R.n); assert.equal(rankOf(x + R.left).n, R.nn); assert.ok(fs.existsSync(rankImg(i, g))); }
  assert.equal(rankOf(99999).g, 0); assert.ok(fs.existsSync(rankImg(9, 0)));
  assert.equal(easierOf('pompe'), 'demipompe'); ['premiers', 'courir30', 'feminin', 'postpartum'].forEach(id => { const p = PROGRAMS.find(x => x.id === id); assert.ok(p && p.weeks.length === p.sem, id); });
  assert.ok(!PROGRAMS.find(x => x.id === 'postpartum').weeks.flat().some(s => (s.items || []).some(it => /crunch|saut|jump|burpee/i.test(it.mv))), 'pas de crunch ni de saut après bébé');
  const d = new Date(); d.setDate(d.getDate() - 2); S().cycle = { start: ymd(d), len: 28 }; assert.equal(cyclePhase().n, 'Règles'); delete S().cycle;
  S().easy = true; Object.assign(S().profile, { obj: 'muscle' }); const sv = S().sessions; S().sessions = []; assert.ok(prescribe('squatchaise').sets <= 2 && prescribe('squatchaise').rest >= 75); S().sessions = sv; S().easy = false;
});
await t('v5.9 + v31.0 : 20 programmes de rééducation, phases et accord du kiné', () => {
  const R = PROGRAMS.filter(p => p.reh); assert.equal(R.length, 20);
  R.forEach(p => { assert.equal(p.weeks.length, p.sem, p.id); assert.ok(p.phases.every(ph => ph[2].length > 10)); p.weeks.flat().forEach(s => (s.items || []).forEach(it => assert.ok(mvById(it.mv), p.id + ' : ' + it.mv))); });
  assert.ok(!recommend().some(x => x.p && x.p.reh), 'jamais proposé sans le demander');
  const c = R.find(p => p.id === 'reh_cesar'); assert.ok(!c.weeks.slice(0, 8).flat().some(s => (s.items || []).some(it => /crunch|jump|saut|burpee/.test(it.mv))));
  assert.ok(painTxt(1).startsWith('🟢') && painTxt(4).startsWith('🟠') && painTxt(8).startsWith('🔴'));
});
await t('v6.0 : audit des programmes (durée, niveau des exercices) et réglage de difficulté', () => {
  customProgInstall();
  PROGRAMS.filter(p => !p.spec).forEach(p => { const all = (p.weeks ? p.weeks.flat() : p.seances).filter(x => x.items);
    all.forEach(x => { assert.ok(estDur(x.items) <= (p.niv === 1 ? 60 : 75), `${p.id} trop long : ${estDur(x.items)} min`);
      if (!/^obj/.test(p.id)) x.items.forEach(it => { const m = mvById(it.mv); assert.ok((m.niv || 1) <= p.niv + 1, `${p.id} : ${it.mv} niveau ${m.niv} trop dur`); }); }); });
  const base = { items: [{ mv: 'pompe', sets: 3, reps: 10, rest: 60 }, { mv: 'gainage', sets: 3, sec: 40, rest: 30 }] };
  const e = applyDiff(JSON.parse(JSON.stringify(base)), -2), h = applyDiff(JSON.parse(JSON.stringify(base)), 2);
  assert.equal(e.items[0].mv, 'demipompe'); assert.equal(e.items[0].sets, 2); assert.equal(e.items[0].reps, 7); assert.equal(e.items[0].rest, 90);
  assert.equal(h.items[0].mv, 'pompe1demi'); assert.equal(h.items[0].sets, 4); assert.equal(h.items[0].reps, 12); assert.equal(h.items[1].mv, 'hollow');
  const sv = S().sessions, d = k => { const x = new Date(); x.setDate(x.getDate() - k); return ymd(x); };
  S().sessions = [5, 3, 1].map((k, i) => ({ id: 'c' + i, date: d(k), prog: 'premiers', rpe: 4, items: [{ mv: 'pompe', sets: [{ reps: 10, done: true, feel: 'f' }, { reps: 10, done: true, feel: 'f' }] }] }));
  assert.equal(coachDiff('premiers').dir, 1, 'trop facile → monter');
  S().sessions.forEach(x => { x.rpe = 10; x.items[0].sets[1].done = false; x.items[0].sets[0].feel = 'd'; }); assert.equal(coachDiff('premiers').dir, -1, 'trop dur → baisser'); S().sessions = sv;
});
await t('v6.5 : profil santé — niveaux selon la date et séances sans exercice à risque', () => {
  const ym = k => { const x = new Date(); x.setMonth(x.getMonth() - k); return x.toISOString().slice(0, 7); };
  assert.equal(hLevel({ type: 'ligament', date: ym(2), status: 'gueri' }), 3); assert.equal(hLevel({ type: 'ligament', date: ym(9), status: 'gueri' }), 2);
  assert.equal(hLevel({ type: 'ligament', date: ym(24), status: 'gueri' }), 1); assert.equal(hLevel({ type: 'entorse', date: ym(60), status: 'gueri' }), 0);
  assert.equal(hLevel({ type: 'entorse', date: ym(60), status: 'reeduc' }), 3); assert.equal(hLevel({ type: 'tendinite', date: ym(60), status: 'gene' }), 2);
  const sv = S().health; S().health = { done: '2026-01-01', items: [{ zone: 'genou', type: 'operation', date: ym(2), status: 'reeduc' }, { zone: 'epaule', type: 'tendinite', date: ym(6), status: 'gene' }], conds: { cardiaque: true } };
  mvZoneCacheReset(); assert.deepEqual(strictZones(), ['genou']); assert.ok(testSkip(TESTS.find(x => x.id === 'squats'))); assert.ok(testSkip(TESTS.find(x => x.id === 'cardio')));
  PROGRAMS.filter(p => !p.reh).forEach(p => (p.weeks ? p.weeks.flat() : p.seances).filter(x => x.items).forEach(x => { const r = personalize(JSON.parse(JSON.stringify(x)));
    r.items.forEach(it => { assert.ok(!mvRisk(it.mv), `${p.id} : ${it.mv} reste à risque (${(mvRisk(it.mv) || {}).why})`); }); }));
  S().health = sv; mvZoneCacheReset();
});
await t('v6.6 : chaque programme classique est rangé dans une famille', () => {
  const ids = new Set(PFAM.flatMap(f => f[2])); const lost = PROGRAMS.filter(p => !p.reh && !p.spec && !ids.has(p.id) && (p.seances || p.weeks) && !/^(custom|run|bike)/.test(p.id)).map(p => p.id);
  assert.deepEqual(lost, []); assert.equal(firstSteps().length, 5);
});
await t('v6.7 : âge depuis la date de naissance et rendez-vous mensuel de pesée', () => {
  assert.equal(ageFrom('1990-06-15', '2026-06-14'), 35); assert.equal(ageFrom('1990-06-15', '2026-06-15'), 36);
  const P = S().profile, sv = [P.naissance, P.age, S().mesDay, S().body]; P.naissance = '1990-01-01'; ageSync(); assert.equal(P.age, ageFrom('1990-01-01'));
  S().mesDay = 10; assert.equal(mesSlot('2026-03-09'), '2026-02-10'); assert.equal(mesSlot('2026-03-10'), '2026-03-10'); assert.equal(mesSlot('2026-01-05'), '2025-12-10');
  S().body = [{ id: 'x', date: mesSlot(), poids: 70 }]; assert.equal(mesDue(), false); S().body = [{ id: 'x', date: '2000-01-01', poids: 70 }]; assert.equal(mesDue(), true);
  [P.naissance, P.age, S().mesDay, S().body] = sv;
});
await t('v6.8 : sauvegarde chiffrée (aller-retour, mauvais code refusé)', async () => {
  const c = newCode(); assert.match(c, /^([A-Z2-9]{5}-){3}[A-Z2-9]{5}$/);
  const a = await syncKeys(c), b = await syncKeys(c.toLowerCase().replace(/-/g, ' ')); assert.equal(a.sid, b.sid); assert.match(a.sid, /^[a-f0-9]{40}$/);
  const o = { v: 3, sessions: [{ id: 'x', nom: 'Séance été' }] }, box = await seal(o, a.key); assert.deepEqual(await unseal(box, b.key), o);
  const bad = await syncKeys(newCode()); await assert.rejects(() => unseal(box, bad.key));
  assert.ok(!new TextDecoder().decode(box).includes('Séance'), 'données lisibles en clair');
});
await t('v7.0 : chiffrement coach et classement fondé sur la régularité', async () => {
  const k = 'ABCDEFGHJKLMNPQRSTUV', key = await coachKey(k), box = await seal({ name: 'Léa', sessions: [{ d: '2026-11-20' }] }, key);
  assert.equal((await unseal(box, await coachKey(k))).name, 'Léa'); assert.ok(!new TextDecoder().decode(box).includes('Léa'));
  assert.equal(normCoach('abcd2345 abcdefghjklmnpqrstuv'), 'ABCD2345-ABCDEFGHJKLMNPQRSTUV'); assert.ok(CODE_RE.test(normCoach('abcd2345abcdefghjklmnpqrstuv')));
  const h = boardHtml([{ p: 'Excès', s: 12, m: 900, xp: 1, rk: 0 }, { p: 'Régulier', s: 6, m: 360, xp: 2, rk: 0 }, { p: 'Petit', s: 2, m: 60, xp: 3, rk: 0 }], 'week');
  assert.ok(h.indexOf('Régulier') < h.indexOf('Petit') && h.indexOf('Excès') < h.indexOf('Petit'), 'ordre');
  assert.match(isoWeek(new Date(2026, 10, 28)), /^2026-W48$/);
});
await t('v7.1 : tracé GPS (distance, temps au km, dénivelé), WOD et Strava', () => {
  // ligne droite vers le nord : ~3,3 km en 18 min, montée régulière de 60 m
  const P = []; for (let i = 0; i <= 330; i++) P.push([45 + i * 10 / 111195, 5, 200 + i * 60 / 330, i * 3.3]);
  const st = trkStats(P); assert.ok(Math.abs(st.dist - 3300) < 15, 'distance ' + st.dist); assert.equal(st.splits.filter(x => !x.part).length, 3);
  assert.ok(Math.abs(st.splits[0].sec - 330) < 5, 'km 1 en ~5:30'); assert.ok(st.dplus >= 50 && st.dplus <= 62, 'D+ ' + st.dplus);
  assert.ok(trkSimplify(P, 100).length <= 100);
  const ids = new Set(WODS.map(w => w.id)); assert.equal(ids.size, WODS.length); assert.ok(WODS.length >= 40);
  WODS.forEach(w => { assert.ok(w.rx.length && w.sc.length && w.deb.length && w.bench.length === 3, w.id); assert.ok(WOD_TYPE[w.type] && WOD_CAT[w.cat], w.id); if (w.type === 'amrap' || w.type === 'emom') assert.ok(w.dur > 0, w.id); });
  const sv = S().health; S().health = { done: '2026-01-01', items: [{ zone: 'genou', type: 'entorse', date: '2020-01', status: 'gene' }], conds: {} };
  assert.ok(wodRisk(WODS.find(w => w.id === 'fran'), 'rx'), 'Fran signalé pour un genou à ménager'); assert.equal(wodRisk(WODS.find(w => w.id === 'grace'), 'rx'), null); S().health = sv;
  assert.equal(STRAVA_TYPE('TrailRun'), 'course'); assert.equal(STRAVA_TYPE('VirtualRide'), 'velo'); assert.equal(STRAVA_TYPE('WeightTraining'), 'muscu'); ['Tennis', 'AlpineSki', 'RockClimbing', 'Yoga', 'Hike', 'Swim', 'Kitesurf'].forEach(t => assert.ok(SPORTS[STRAVA_TYPE(t)], t));
});
await t('v7.3 : sports ajoutés, programmes confirmés, % du 1RM, fractionné GPS', () => {
  assert.equal(STRAVA_TYPE('Tennis'), 'raquette'); assert.equal(STRAVA_TYPE('AlpineSki'), 'ski'); assert.equal(STRAVA_TYPE('RockClimbing'), 'escalade'); assert.equal(STRAVA_TYPE('Soccer'), 'collectif'); assert.equal(STRAVA_TYPE('Run'), 'course'); assert.equal(STRAVA_TYPE('Skateboard'), 'autre');
  ['combat', 'collectif', 'raquette', 'escalade', 'ski'].forEach(k => assert.ok(SPORTS[k] && SPORTS[k].sub.length, k));
  const adv = PROGRAMS.filter(p => p.niv === 3); assert.ok(adv.length >= 8, 'confirmés ' + adv.length);
  ['p531', 'ppl6', 'powerb', 'calav', 'hyrox', 'runav'].forEach(id => { const p = PROGRAMS.find(x => x.id === id); assert.ok(p && p.seances.length === p.freq, id); p.seances.forEach(s => (s.items || []).forEach(it => assert.ok(mvById(it.mv), id + ' ' + it.mv))); });
  const sv = S().sessions; S().sessions = [{ id: 'x', date: today(), sport: 'muscu', items: [{ mv: 'squat', sets: [{ reps: 5, kg: 100, done: true }] }] }];
  const it = [{ mv: 'squat', rm: .8, sets: [{ reps: 5, kg: '' }, { reps: 5, kg: '' }] }]; rmApply(it); assert.equal(it[0].sets[0].kg, 92.5, '80 % de 116,7 kg'); S().sessions = sv;
  assert.equal(ivParse('4:05', 'course'), 245); assert.equal(ivParse('30', 'velo'), 120); assert.equal(ivParse('', 'course'), 0);
  const b = ivBuild('r400', 240); assert.equal(b.ph.filter(p => p.k === 'on').length, 10); assert.equal(b.ph.filter(p => p.k === 'off').length, 9); assert.equal(b.ph[0].k, 'wu'); assert.equal(b.ph.at(-1).k, 'cd');
  assert.deepEqual(ivBuild('pyr', 0).ph.filter(p => p.k === 'on').map(p => p.m), [200, 400, 600, 800, 600, 400, 200]);
  assert.equal(ivPaceTxt(240, 'course'), '4:00/km'); assert.equal(ivPaceTxt(120, 'velo'), '30,0 km/h');
});
await t('v7.4 : rameur et SkiErg (programmes, records /500 m, WOD)', () => {
  assert.equal(STRAVA_TYPE('Rowing'), 'ergo'); assert.equal(STRAVA_TYPE('VirtualRow'), 'ergo'); assert.ok(mvById('skierg'));
  ['rame1', 'rame2', 'rame3', 'ski1', 'ski2', 'ski3'].forEach(id => { const p = PROGRAMS.find(x => x.id === id); assert.ok(p && p.seances.length === p.freq, id); });
  const R = ergoRecords([{ sport: 'ergo', nom: 'Rameur', dist: 2000, sec: 450, date: '2026-11-01' }, { sport: 'ergo', nom: 'Test SkiErg', dist: 1000, sec: 240, date: '2026-11-02' }, { sport: 'ergo', nom: 'Rameur 1/1 (guidé)', dist: 2010, sec: 480, date: '2026-11-03' }]);
  const r2 = R.find(r => r[0] === 'Rameur 2 km'); assert.ok(r2 && r2[1].startsWith('7:30') && r2[1].includes('1:53 /500 m'), JSON.stringify(R));
  assert.ok(R.some(r => r[0] === 'SkiErg 1 km' && r[1].startsWith('4:00')));
  ['row2k', 'ski1k', 'rowburp', 'skiwb', 'ergoduo'].forEach(id => assert.ok(WODS.find(w => w.id === id), id));
});
await t('v7.5 : tests complémentaires, profil par qualité, bilan du mois en retard', () => {
  const st = S(), sv = { tm: st.tmods, tests: st.tests, body: st.body, P: { ...st.profile }, md: st.mesDay, ss: st.sessions };
  st.profile.sexe = 'h'; st.profile.age = 30; st.profile.poids = 80; st.sessions = [];
  assert.equal(strScore('squat', 140, 80), 5); assert.equal(strScore('squat', 90, 80), 3); assert.equal(strScore('dc', 40, 80), 2);
  st.tmods = [{ id: 'f1', date: today(), k: 'force', bw: 80, res: { squat: { kg: 110, reps: 5, e1: 128.3, s: 4 } }, sc: 4 }, { id: 'c1', date: today(), k: 'cardio', t: 'vma6', res: { v: 1500, vma: 15 }, sc: 4 }];
  assert.equal(tmodE1('squat'), 128.3); assert.equal(bestE1('squat'), 128.3);
  const it = [{ mv: 'squat', rir: 2, target: 6, sets: [{ reps: 6, kg: '' }] }]; rmApply(it); assert.equal(it[0].sets[0].kg, 102.5, 'RIR 2 sur 6 rép.');
  st.tests = [{ date: '2026-01-01', scores: { force_haut: 2, force_bas: 2, cardio: 2, souplesse: 3, gainage: 3 }, level: 1 }];
  const Q = qualProfile(); assert.equal(Q.force.s, 4); assert.equal(Q.cardio.s, 4); assert.equal(Q.mobilite.s, 3);
  assert.equal(progQLvl({ obj: 'force' }, 1), 3); assert.equal(progQLvl({ obj: 'forme' }, 1), 1);
  assert.equal(CARDIO_T.row2k.hi, 0); assert.equal(bandLo(450, [570, 510, 465, 425]), 4);
  // bilan du mois : rendez-vous passé non fait → « en retard »
  const d = new Date(); d.setDate(d.getDate() - 2); st.mesDay = Math.min(28, d.getDate()); st.body = []; st.mesSkip = null; st.mesOff = false;
  if (d.getDate() <= 28) { const h = mesCard(); assert.ok(/En retard de 2 jours/.test(h), h.slice(0, 300)); assert.ok(/0\/\d/.test(h)); }
  st.body = [{ date: today(), poids: 80 }]; assert.ok(mesChk().find(x => x.k === 'poids').ok);
  Object.assign(st, { tmods: sv.tm, tests: sv.tests, body: sv.body, profile: sv.P, mesDay: sv.md, sessions: sv.ss });
});
await t('v7.6 : relief, altitude précise, vitesse, indicateurs personnalisés', () => {
  const [x, y] = demXY(45.1885, 5.7245); assert.equal(Math.floor(x), 4226); assert.equal(Math.floor(y), 2940);
  const a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = (i % 256); assert.ok(Math.abs(demSample(a, .5, .5) - 127.5) < 1);
  assert.deepEqual(gmList('velo').slice(0, 2), ['dist', 'spd']); assert.ok(gmList('course').includes('spd') && gmList('course').includes('pace'));
  S().gpsMet = { course: ['dist', 'alt', 'zzz'] }; assert.deepEqual(gmList('course'), ['dist', 'alt']); delete S().gpsMet;
  const g = globalThis.G; globalThis.__ctx && 0;
});
await t('v7.7 : parcours, fantôme, annonces, hors ligne, défi du mois, PDF', () => {
  const P = [[45, 5, 0, 0], [45.009, 5, 0, 300], [45.018, 5, 0, 600]], R = rtMake('Test', P, 'course', { P, who: 'moi' });
  assert.ok(Math.abs(R.tot - 2001) < 10, 'longueur ' + R.tot); const pr = rtProj(R, [45.0045, 5.0002], 0, 3); assert.equal(pr.i, 0); assert.ok(pr.d > 14 && pr.d < 17, 'écart ' + pr.d);
  assert.ok(Math.abs(ghAt(R.gh, 't', 150) - 500) < 5); assert.ok(Math.abs(ghAt(R.gh, 'd', 1500) - 450) < 5); assert.equal(gapTxt(-25), '▲ 0:25'); assert.equal(gapTxt(12), '▼ 0:12');
  const txt = vocText({ it: ['dist', 'time', 'split', 'pace', 'ghost'] }, { m: 1000 }, { mark: 3000, dist: 3000, t: 960, segT: 312, segD: 1000, gap: -14, who: 'votre record' });
  assert.equal(txt, 'Kilomètre 3. Temps 16 minutes. Dernier kilomètre en 5 minutes 12. Allure moyenne 5 minutes 20 au kilomètre. 14 secondes d’avance sur votre record.');
  assert.equal(defiCur('2026-12')[0], 'md'); assert.equal(defiCur('2027-01')[0], 'mm'); assert.equal(defiCur('2027-02')[0], 'ms');
  const sv = S().sessions; S().sessions = [{ id: 'a', date: '2026-12-02', sport: 'course', dur: 50, dist: 10, deniv: 120 }, { id: 'b', date: '2026-12-02', sport: 'muscu', dur: 300 }, { id: 'c', date: '2026-12-05', sport: 'natation', dur: 40, dist: 1500 }, { id: 'd', date: '2026-12-06', sport: 'course', dur: 30, dist: 5, ext: { src: 'strava' } }];
  assert.deepEqual(monthStats('2026-12'), { mo: '2026-12', ms: 3, mm: 270, mk: 12, md: 120, mj: 2 }); S().sessions = sv;
  assert.ok(offTiles([5, 45, 5.01, 45.01], 14, 14, ['{z}/{x}/{y}']).length <= 4); assert.ok(offTiles(bbAround(45, 5, 10), 0, 14, ['{z}/{x}/{y}']).length < 600);
  assert.deepEqual([...fontStacks([['Noto Sans Regular'], ['step', ['zoom'], ['literal', ['Noto Sans Bold']], 10, ['literal', ['Noto Sans Italic']]]])], ['Noto Sans Regular', 'Noto Sans Bold', 'Noto Sans Italic']);
  assert.equal(pdfTxt('Allure – moyenne’s 🏃 œuf…'), "Allure - moyenne's  oeuf...");
});
await t('v7.8 : GPS haute précision (Kalman + lissage, saut écarté, Douglas-Peucker)', () => {
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, gs = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const K = kfNew(45, 5, 0, 1.2), tr = [], raw = [], fl = []; let x = 0, y = 0, h = 0;
  for (let i = 0; i < 400; i++) { if (i % 120 > 100) h += 4.3; x += 3.3 * Math.sin(h * Math.PI / 180); y += 3.3 * Math.cos(h * Math.PI / 180); tr.push([45 + y / K.ky, 5 + x / K.kx]);
    const jump = i === 200 ? 80 : 0, la = 45 + (y + gs() * 8 + jump) / K.ky, lo = 5 + (x + gs() * 8) / K.kx; raw.push([la, lo]);
    const f = kfStep(K, la, lo, 9, i * 1000, 3.3 + gs() * .2, h + gs() * 4); if (i === 200) assert.equal(f, null, 'saut de 80 m écarté'); if (f) { fl.push([i, f.lat, f.lon]); K.hist[f.h].idx = i; } }
  const err = A => A.reduce((a, [i, la, lo]) => a + hav2([la, lo], tr[i]), 0) / A.length;
  const eRaw = err(raw.map((p, i) => [i, ...p])), eK = err(fl), sm = kfSmooth(K), eS = err(K.hist.map((hh, j) => [hh.idx, ...sm[j]]).filter(a => a[0] >= 0));
  assert.ok(eK < eRaw * .7 && eS < eK, `erreurs brut ${eRaw.toFixed(1)} / Kalman ${eK.toFixed(1)} / lissé ${eS.toFixed(1)}`);
  const line = Array.from({ length: 200 }, (_, i) => [45 + i * 1e-5, 5, 0, i]); assert.equal(trkDP(line, 1).length, 2, 'ligne droite → 2 points');
  const turn = line.concat(Array.from({ length: 100 }, (_, i) => [45 + 199e-5, 5 + (i + 1) * 1e-5, 0, 200 + i])); assert.equal(trkDP(turn, 1).length, 3, 'le virage est gardé');
});
await t('v7.9 : recherche, haltères, deuxième séance du jour', () => {
  const f = q => (searchHits(q) || []).map(r => r.n);
  assert.ok(f('pesee').includes('Pesée et mensurations')); assert.ok(f('PDF').includes('Bilan PDF')); assert.ok(f('strava').includes('Strava')); assert.ok(f('murph').includes('Murph'));
  assert.ok(f('squat').some(n => /squat/i.test(n))); assert.equal(searchHits(''), null); assert.equal(f('zzzz').length, 0);
  assert.ok(FEAT.every(x => /^[a-zA-Z]+\(|^go\(/.test(x[3])), 'actions valides');
  FEAT.forEach(x => { const fn = x[3].match(/^(\w+)\(/)[1]; assert.equal(typeof globalThis[fn] === 'function' || eval('typeof ' + fn) === 'function', true, fn); });
  assert.equal(kgLab(mvById('dch')), 'Kg / haltère 🧮'); assert.equal(kgLab(mvById('squat')), 'Kg 🧮'); assert.ok(/haltère/.test(kgLab(mvById('curl'))));
  const st = S(), pd = st.profile.perDay; st.profile.perDay = 2;
  const legs = [{ sport: 'muscu', dur: 60, rpe: 7, items: [{ mv: 'squat' }] }], nx = { s: { nom: 'Jambes B', items: [{ mv: 'bulgare' }, { mv: 'presse' }] } };
  assert.ok(/Évite de les retravailler/.test(secondSession(legs, nx)) && !/Jambes B/.test(secondSession(legs, nx)), 'même muscles → pas proposé');
  assert.ok(/différents/.test(secondSession(legs, { s: { nom: 'Haut', items: [{ mv: 'dc' }, { mv: 'tractions' }] } })));
  assert.ok(/chargée/.test(secondSession([{ sport: 'course', dur: 90, rpe: 8 }], null)));
  assert.ok(/récupération/.test(secondSession([legs[0], legs[0]], nx))); st.profile.perDay = pd;
});
await t('v7.9.1 : dictée naturelle (nombres en lettres, sans virgules, chiffres avant l’exercice)', () => {
  const r = t => { const s = parseLog(t); return s && (s.sport + ' ' + s.dur + (s.dist ? ' ' + s.dist : '') + ' | ' + (s.items || []).map(it => it.mv + ' ' + it.sets.length + 'x' + (it.sets[0].sec ? it.sets[0].sec + 's' : it.sets[0].reps) + (it.sets[0].kg ? '@' + it.sets[0].kg : '')).join(', ')); };
  assert.equal(r('Squat quatre séries de huit à 80 kg pompes trois séries de 15 gainage trois fois 45 secondes'), 'muscu 30 | squat 4x8@80, pompe 3x15, gainage 3x45s');
  assert.equal(r("J'ai fait trois séries de dix squats avec 60 kilos puis quatre séries de huit tractions"), 'muscu 21 | squat 3x10@60, tractions 4x8');
  assert.equal(r("J'ai couru huit kilomètres en quarante-cinq minutes"), 'course 45 8 | ');
  assert.equal(r('vélo une heure et demie 35 km'), 'velo 90 35 | ');
  assert.equal(r('trois séries de douze répétitions à quatre-vingts kilos de développé couché'), 'muscu 10 | dc 3x12@80');
  assert.equal(r('50 pompes et 30 tractions'), 'muscu 10 | pompe 1x50, tractions 1x30');
  assert.equal(r('gainage 3 fois 1 minute 30'), 'muscu 10 | gainage 3x90s');
  assert.equal(r('rameur 2000 mètres en 8 minutes'), 'ergo 8 2000 | ');
  assert.equal(r('Séance de 50 minutes : squat 5 séries de 5 à 100 kg et fentes 3 séries de 10'), 'muscu 50 | squat 5x5@100, fentes 3x10');
  assert.equal(frNum('soixante-dix quatre-vingt-dix vingt et un cent quarante'), '70 90 21 140');
});
await t('audit lot 1 : sécurité des identifiants, séries absurdes, santé partout', () => {
  const o = migrate(Object.assign(blank(), { v: 3, sessions: [{ id: "a');alert(1)//", date: '2026-12-01', sport: 'muscu', items: [{ mv: "x');window.P=1;//", sets: [{ reps: -5, kg: 9999, done: true, pr: true }] }] }] }));
  assert.ok(!/['"<>`]/.test(o.sessions[0].id + o.sessions[0].items[0].mv), 'identifiants nettoyés');
  const z = o.sessions[0].items[0].sets[0]; assert.equal(z.kg, ''); assert.equal(z.reps, 5); assert.equal(z.pr, false);
  const st = S(), hv = st.health; st.health = { done: '2026-11-01', items: [{ id: 'h', zone: 'genou', type: 'ligament', date: ymd(new Date(Date.now() - 100 * 864e5)).slice(0, 7), status: 'gene' }], conds: {} };
  assert.ok(progHealthWhy(PROGRAMS.find(p => p.id === '5k')), 'course déconseillée genou protégé'); assert.ok(!recommend().some(p => (p.p || p).id === '5k'));
  assert.ok(!wodRisk(wodOfDay(), 'deb')); assert.ok(/sans sauter/.test(warmCardioTxt()));
  const a = safeAlt('burpee'); assert.ok(a && !mvRisk(a.id), 'remplaçant sûr ' + (a && a.id));
  st.health = hv;
});
await t('audit lot 2 : modifier une séance, D+ unique, Élite cohérent', () => {
  const st = S(), sv = st.sessions; st.sessions = [{ id: 'e1', date: '2026-11-20', sport: 'muscu', nom: 'Test', dur: 40, items: [{ mv: 'squat', sets: [{ reps: 8, kg: 80, done: true }] }] }];
  ED = JSON.parse(JSON.stringify(st.sessions[0])); ED.items[0].sets[0].kg = 600; assert.equal(edSave(), false, 'charge absurde refusée');
  ED.items[0].sets[0].kg = 82.5; ED.dur = 45; ED.date = '2026-11-21'; edSave(); assert.equal(st.sessions[0].items[0].sets[0].kg, 82.5); assert.equal(st.sessions[0].dur, 45); assert.equal(st.sessions[0].date, '2026-11-21');
  ED = JSON.parse(JSON.stringify(st.sessions[0])); ED.date = '2999-01-01'; assert.equal(edSave(), false, 'date future refusée'); ED = null; st.sessions = sv;
  const P = []; for (let i = 0; i <= 300; i++) P.push([45 + i * 0.00009, 6, 100 + (i < 150 ? i * 0.2 : 30 - (i - 150) * 0.2), i * 6]);
  const r = trkStats(P), sum = r.splits.reduce((a, x) => a + (x.dz || 0), 0); assert.ok(Math.abs(sum - r.dplus) <= 1, 'somme des D+ par km = D+ total ' + sum + '/' + r.dplus); assert.ok(r.dminus > 0);
  assert.equal(frDec(82.5), '82,5');
});
await t('audit lot 3 : vrais cycles 5/3/1, dictée (listes, bench, sports libres, mixte)', () => {
  const p = PROGRAMS.find(x => x.id === 'p531'), W = p.weeks; assert.equal(W.length, 12);
  assert.deepEqual(W.slice(0, 4).map(w => w[0].items.find(x => !x.iso).reps), [5, 3, 3, 5]); assert.ok(W[3][0].items.find(x => !x.iso).rm < W[2][0].items.find(x => !x.iso).rm, 'décharge plus légère');
  assert.ok(W[4][0].items.find(x => !x.iso).rm > W[0][0].items.find(x => !x.iso).rm, 'cycle 2 plus lourd'); assert.equal(W[5][1].key, '5-1');
  assert.ok(PROGRAMS.find(x => x.id === 'ppl6').weeks[3][0].items.find(x => !x.iso).sets < PROGRAMS.find(x => x.id === 'ppl6').weeks[1][0].items.find(x => !x.iso).sets);
  const reps = t => parseLog(t).items[0].sets.map(z => z.reps).join('/');
  assert.equal(reps('squat 10, 8, 8, 6 à 80 kg'), '10/8/8/6'); assert.equal(reps('tractions 5 reps, 5 reps, 4 reps'), '5/5/4'); assert.equal(reps('squat 3x10 à 60 kg'), '10/10/10');
  assert.equal(parseLog('bench 3 séries de 8 à 70 kg').items[0].mv, 'dc');
  assert.equal(parseLog('yoga 45 minutes').sport, 'mobilite'); assert.equal(parseLog('tennis une heure').dur, 60); assert.equal(parseLog('foot 90 minutes').sport, 'collectif');
  const m = parseLog('footing 5 km en 30 minutes puis pompes 3 séries de 20'); assert.equal(m.sport, 'muscu'); assert.equal(m.also.sport, 'course'); assert.equal(m.also.dist, 5);
});
await t('pénalités et 7 séances par semaine', () => {
  const st = S(), sv = [st.sessions, st.goals, st.profile.jours];
  const lw = ymd(weekStats(-1).a); st.goals = [{ id: 'g1', type: 'seances', sport: 'all', target: 3, titre: '3 séances par semaine', penalite: '50 burpees' }];
  st.sessions = [{ id: 'a', date: lw, sport: 'muscu', dur: 30 }];
  assert.ok(/Faire ma pénalité/.test(penCard(st.goals)));
  const it = penItems(st.goals[0]); assert.equal(it[0].mv, 'burpee'); assert.equal(it[0].sets.length, 5);
  assert.equal(penItems({ penalite: '30 tractions' })[0].mv, 'tractions'); assert.equal(penItems({ penalite: '1 séance bonus' }), null);
  PEN_GO = 'g1'; PEN_GO_T = Date.now(); const s = { id: 'p', date: today(), sport: 'hiit', dur: 10 }; penTag(s); assert.equal(s.pen, 'g1'); assert.ok(penDone(st.goals[0]));
  st.sessions.push(s); assert.equal(goalProgress(st.goals[0]).v, 0, 'la pénalité ne compte pas');
  assert.ok(/Faite/.test(penCard(st.goals)));
  st.profile.jours = 7; const c = buildCustomProg(); assert.equal(c.freq, 7); assert.equal(c.weeks[0].length, 7); assert.equal(c.weeks[0][6].sport, 'mobilite');
  st.profile.jours = 6; assert.equal(buildCustomProg().weeks[0].length, 6); st.profile.jours = 1; assert.equal(buildCustomProg().weeks[0].length, 1);
  [st.sessions, st.goals, st.profile.jours] = sv;
});
await t('bannières Bogatyr (proverbes, mots, légendes)', () => {
  const seen = new Set(); for (let k = 0; k < BOG_ORDER.length; k++) { const h = bogOfDay(k, {}); assert.ok(/^<div class="bog/.test(h) && /<svg/.test(h)); seen.add(h); }
  assert.equal(seen.size, BOG_PROV.length + BOG_MOTS.length + BOG_LEG.length, 'chaque bannière apparaît une fois par cycle');
  assert.ok(/VICTOIRE/.test(bogB(['VICTOIRE', 'Bravo'], {})));
});
await t('couleurs de l’appli (thèmes)', () => {
  assert.ok(Object.keys(THEMES).length >= 6); Object.values(THEMES).forEach(t => assert.match(t.ac, /^#[0-9a-f]{6}$/));
  assert.equal(rgbOf('#22c55e'), '34,197,94'); themeApply('bleu'); assert.equal(BG.r, THEMES.bleu.bg); themeApply('vert');
  S().look = 'sombre'; assert.ok(/Turquoise/.test(themeCard())); S().look = 'verre'; assert.ok(/Effet de flou/.test(themeCard())); delete S().look;
});
await t('rappel de sauvegarde, effort en boutons, badges des héros', () => {
  const st = S(), sv = [st.sessions, st.lastBackup, st.bkSnooze];
  st.sessions = Array.from({ length: 6 }, (_, i) => ({ id: 'b' + i, date: '2026-01-0' + (i + 1), sport: 'muscu', dur: 30 })); delete st.lastBackup; delete st.bkSnooze;
  assert.equal(backupDue(), true); st.lastBackup = today(); assert.equal(backupDue(), false);
  assert.equal((rpeBtns('fiR', 7).match(/rpe-b/g) || []).length, 10);
  st.sessions = [{ id: 'x1', date: '2026-01-01', sport: 'muscu', dur: 30 }, { id: 'x2', date: '2026-03-01', sport: 'muscu', dur: 30 }]; assert.equal(heroGap(), 1);
  assert.ok(BADGES2.some(b => b[0] === 'h_bog') && BADGE_CAT.heros);
  [st.sessions, st.lastBackup, st.bkSnooze] = sv;
});
await t('données du corps : valeurs impossibles refusées', () => {
  assert.ok(bodyNum('poids', '900').err); assert.ok(bodyNum('poids', '12').err); assert.equal(bodyNum('poids', '72,5').v, 72.5);
  assert.ok(bodyNum('taille', '20').err); assert.equal(bodyNum('taille', '').v, ''); assert.ok(bodyNum('mg', '95').err); assert.ok(bodyNum('bras', 'abc').err);
  assert.ok(bodyCheck(180, 300)); assert.equal(bodyCheck(178, 75), '');
});
await t('calories : une séance de muscu notée vite n’est plus sous-estimée (temps réel des séries + repos)', () => {
  const pp = S().profile.poids; S().profile.poids = 80;
  const sets = n => Array.from({ length: n }, () => ({ reps: 10, kg: 60, done: true }));
  const s = { sport: 'muscu', dur: 9, rpe: 7, items: [{ mv: 'squat', rest: 120, sets: sets(4) }, { mv: 'dc', rest: 120, sets: sets(4) }, { mv: 'rowb', rest: 90, sets: sets(4) }, { mv: 'curl', rest: 60, sets: sets(3) }] };
  assert.ok(workMin(s) >= 30, 'travail ' + workMin(s)); const k = kcalOf(s).k; assert.ok(k >= 150 && k <= 400, 'kcal ' + k);
  assert.equal(kcalOf({ ...s, dur: 75 }).k, Math.round(5 * 80 * 75 / 60)); /* chrono plus long : on garde le chrono */
  S().profile.poids = pp;
});
await t('repos : identique ou différent série par série', () => {
  const it = { rest: 90, sets: [{ reps: 5 }, { reps: 5 }] }; assert.equal(setRest(it, 0), 90);
  it.rv = 1; it.sets[0].r = 180; it.sets[1].r = 60; assert.equal(setRest(it, 0), 180); assert.equal(setRest(it, 1), 60);
  const T = toTemplate({ sport: 'muscu', items: [{ mv: 'squat', ...it }] }, 'Jambes lourdes'); assert.equal(T.nom, 'Jambes lourdes'); assert.equal(T.items[0].rv, 1); assert.equal(T.items[0].sets[0].r, 180);
  assert.equal(Math.round(itemsSec([{ rv: 1, sets: [{ reps: 10, r: 120 }, { reps: 10, r: 60 }] }])), 64 + 120 + 10); /* pas de repos après la toute dernière série */
});
await t('noms de séances : clairs et sans doublon dans chaque programme', () => {
  for (const p of PROGRAMS) { const ss = p.weeks ? p.weeks.flat() : p.seances; const wk = p.weeks ? p.weeks[0] : p.seances;
    ss.forEach(s => assert.ok(s.nom && !/^Séance [AB]$|séance \d|lourd · volume/.test(s.nom), p.id + ' : ' + s.nom));
    if (!['courir30', '5k'].includes(p.id) && !p.spec) assert.equal(new Set(wk.map(s => s.nom)).size, wk.length, p.id + ' doublon ' + wk.map(s => s.nom)); }
  assert.equal(autoNom([{ n: 'Pompes' }, { n: 'Squat' }, { n: 'Dips' }]), 'Pompes · Squat + 1');
});
await t('sauvegarde fichier chiffrée : aller-retour, mauvais mot de passe refusé, tracés allégés', async () => {
  const o = { v: 3, sessions: [{ id: 'a', nom: 'Test' }], _idb: { trk_a: [[48.8566123, 2.3522219, 35.27, 12.3]] } };
  const f = await bkSeal(o, 'motdepasse1'); assert.equal(f._enc, 'bogatyr-1'); assert.ok(!JSON.stringify(f).includes('Test'));
  assert.deepEqual(await bkOpen(f, 'motdepasse1'), o);
  await assert.rejects(() => bkOpen(f, 'mauvais-mdp'));
  assert.deepEqual(trkSlim([[48.8566123, 2.3522219, 35.27, 12.34]]), [[48.85661, 2.35222, 35.3, 12.3]]);
});
await t('bibliothèque : nouveaux exercices trouvés par la recherche (tirets, anglais, pluriels)', () => {
  const f = q => libSearch(q, LIB).slice(0, 5).map(m => m.id);
  assert.ok(f('pull over poulie').includes('pullopoulie')); assert.ok(f('pull-over à la poulie').includes('pullopoulie')); assert.ok(f('pullover cable').includes('pullopoulie'));
  assert.ok(f('curl marteau un bras poulie').includes('marteaupoulie1')); assert.ok(f('hammer curl cable').includes('marteaupoulie1'));
  assert.ok(f('pendlay').includes('pendlay')); assert.ok(f('curls marteaux').length);
  ['pullopoulie', 'marteaupoulie1', 'zpress', 'valise'].forEach(id => assert.ok(IMG[id] && mvById(id).pk.length, id));
});
await t('mes exercices : création, recherche, séance, modification, suppression', () => {
  S().myExo = [{ id: 'u_test', n: 'Tirage poulie corde genou au sol', g: 'Dos', g2: 'Biceps', mat: 'Poulie', timed: 0, notes: 'À genoux\nTirez' }]; myExoSync();
  const m = mvById('u_test'); assert.ok(m && m.own && m.pk[0] === 'dorsaux' && m.sk[0] === 'biceps' && m.how.length === 2);
  assert.ok(libSearch('genou au sol', LIB).some(x => x.id === 'u_test'));
  const it = newItem0('u_test'); assert.ok(it.sets.length && it.sets[0].reps && it.sets[0].sec == null);
  S().myExo.push({ id: 'u_gain', n: 'Planche sur ballon', g: 'Abdos / gainage', mat: 'Aucun', timed: 1 }); myExoSync(); assert.ok(newItem0('u_gain').sets[0].sec > 0);
  const n0 = LIB.length; myExoSync(); assert.equal(LIB.length, n0, 'pas de doublon');
  S().myExo = []; myExoSync(); assert.ok(!mvById('u_test'));
});
await t('coach IA : charges bornées, historique par exercice, semaine du récap', () => {
  const ss = S().sessions.slice(); S().sessions.push({ id: 'aih', date: today(), sport: 'muscu', items: [{ mv: 'dc', sets: [{ reps: 8, kg: 60, done: true }, { reps: 8, kg: 60, done: true }] }] });
  assert.equal(aiKg('dc', 999), 66); assert.equal(aiKg('dc', 62.3), 62.5); assert.equal(aiKg('dc', 0), 0);
  const h = aiPerfHist(['dc', 'dc']); assert.equal(Object.keys(h).length, 1); assert.equal(h.dc[0].series, '8×60kg, 8×60kg');
  assert.ok(aiWeekKey() === null || /^\d{4}-\d{2}-\d{2}$/.test(aiWeekKey()));
  S().sessions.length = 0; ss.forEach(x => S().sessions.push(x));
});
await t('vélo : écrire une séance, l’aller-retour texte, TSS, export Zwift', () => {
  S().perf = { ...(S().perf || {}), ftp: 250 };
  let B = bkParse('15min ech, 3x12min 95% r4min, 10min calme');
  assert.equal(B.length, 3); assert.equal(B[0].k, 'wu'); assert.deepEqual([B[1].n, B[1].on.s, B[1].on.p, B[1].off.s, B[1].off.p], [3, 720, 95, 240, 50]); assert.equal(B[2].k, 'cd');
  assert.deepEqual(bkParse(bkText(B)), B);
  B = bkParse("5x4' 300w r3' 125w, 1h30 z2 cad 90, 10min 50-80%, 8x15s 170% cad 110 r4min45 50%, 4'30 seuil");
  assert.equal(B[0].on.p, 120); assert.equal(B[0].off.p, 50); assert.equal(B[1].s, 5400); assert.equal(B[1].p, 68); assert.equal(B[1].c, 90); assert.deepEqual([B[2].p, B[2].p2], [50, 80]);
  assert.equal(B[3].off.s, 285); assert.equal(B[3].on.c, 110); assert.equal(B[4].s, 270); assert.equal(B[4].p, 100);
  assert.equal(bkStats(bkParse('60min 100%')).tss, 100); assert.equal(bkStats(bkParse('60min 100%')).np, 250);
  BK_PRESETS.forEach(([n, tx]) => { const st = bkStats(bkParse(tx)); assert.ok(st.sec > 600 && st.tss > 0, n); });
  const x = zwoXml('Test <1>', bkParse('10min 50-75% ech, 3x5min 105% cad 95 r2min 50%, 5min 65-45% calme'));
  assert.ok(x.includes('<Warmup Duration="600" PowerLow="0.50" PowerHigh="0.75"/>') && x.includes('IntervalsT Repeat="3" OnDuration="300" OffDuration="120" OnPower="1.05" OffPower="0.50" Cadence="95"') && x.includes('<Cooldown') && x.includes('Test &lt;1&gt;'));
});
await t('vélo : puissance d’un fichier (moy., NP, records), TSS et forme / fatigue', () => {
  const pts = []; for (let i = 0; i < 3600; i++) pts.push([i, i < 1200 ? 300 : 150]);
  const P = pwStats(pts); assert.equal(P.avg, 200); assert.equal(P.best[1200], 300); assert.equal(P.best[5], 300); assert.ok(P.np > 200 && P.np < 300, 'np ' + P.np);
  const s = pwApply({ id: 'v1', sport: 'velo', dur: 60, ext: { src: 'garmin' } }, { pws: pts, cads: [90, 92, 0] }); assert.equal(s.pw.avg, 200); assert.equal(s.pw.cad, 91);
  assert.equal(tssOf({ sport: 'velo', dur: 60, pw: { avg: 250, np: 250, ftp: 250 } }).tss, 100);
  assert.ok(tssOf({ sport: 'course', dur: 60, rpe: 9 }).est);
  const ss = S().sessions.slice(); S().sessions.length = 0;
  for (let d = 60; d >= 0; d--) { const x = new Date(); x.setDate(x.getDate() - d); S().sessions.push({ id: 'p' + d, date: ymd(x), sport: 'velo', dur: 60, pw: { avg: 200, np: 200, ftp: 250 } }); }
  const M = pmc(30); assert.equal(M.length, 30); assert.ok(M.at(-1).ctl > 40 && M.at(-1).atl > M.at(-1).ctl - 5); assert.ok(pwCurve()[3600]);
  S().sessions.length = 0; ss.forEach(x => S().sessions.push(x));
});
await t('programmes vélo : 8 objectifs × 4 niveaux, séances guidées, cycles 3+1, affûtage, défis élite', () => {
  S().perf = { ...(S().perf || {}), ftp: 280 };
  for (const g of Object.keys(BIKE_GOAL)) for (const l of [1, 2, 3, 4]) for (const days of [3, 5, 7]) {
    const p = buildBikePlan({ goal: g, lvl: l, weeks: 12, days });
    assert.equal(p.weeks.length, 12); assert.equal(p.curve.length, 12);
    p.weeks.forEach((w, k) => { assert.equal(new Set(w.map(x => x.nom)).size, w.length, `${g}/${l}/${days} sem ${k + 1} doublon`); w.forEach(x => assert.ok(x.items || (x.bike && bkStats(x.bike).sec >= 1800), `${g}/${l} ${x.nom}`)); });
    const h = p.curve.map(c => c.h); if (BK_EVENT.includes(g)) assert.ok(h.at(-1) < Math.max(...h) * .7, g + ' affûtage');
    if (l === 4 && days >= 4 && g !== 'block') assert.ok(p.weeks.flat().some(x => /Défi/.test(x.nom)), g + ' défi');
  }
  assert.ok(/VO2max/.test(buildBikePlan({ goal: 'block', lvl: 2, weeks: 8, days: 4 }).desc));
  assert.ok(buildBikePlan({ goal: 'block', lvl: 4, weeks: 8, days: 6 }).weeks[1].filter(x => /Bloc choc/.test(x.nom)).length === 5);
  const p1 = buildBikePlan({ goal: 'ftp', lvl: 1, weeks: 8, days: 4 }), p4 = buildBikePlan({ goal: 'ftp', lvl: 4, weeks: 8, days: 4 });
  assert.ok(Math.max(...p4.curve.map(c => c.h)) > Math.max(...p1.curve.map(c => c.h)) * 2, 'élite bien plus chargé');
});
await t('triathlon : niveau d’après les temps, point faible, allures, progression puis affûtage et jour de course', () => {
  S().perf = { ...(S().perf || {}), ftp: 0 }; S().profile.poids = 75; S().body = [];
  const v = triLevels({ s400: triSec('9:00'), r10: triSec('38:00'), ftp: 300 }); assert.equal(v.L.swim, 1); assert.equal(v.L.run, 3); assert.equal(v.L.bike, 4); assert.equal(v.lim, 'swim');
  assert.equal(triSec('1:02:30'), 3750); assert.equal(triSec('45:00'), 2700);
  for (const d of Object.keys(TRI)) for (const sess of [4, 7, 10]) {
    const p = buildTriPlan({ dist: d, s400: triSec('7:30'), r10: triSec('47:00'), ftp: 230, weeks: TRI[d][4], sess });
    const h = p.curve.map(c => c.h), pk = h.indexOf(Math.max(...h));
    assert.ok(pk > h.length / 2, d + ' pic de charge en 2e moitié'); assert.ok(h.at(-1) < Math.max(...h) * .5, d + ' semaine de course légère');
    assert.ok(p.weeks.at(-1).some(x => /Jour de course/.test(x.nom))); p.weeks.forEach(w => assert.equal(new Set(w.map(x => x.nom)).size, w.length));
    if (sess >= 7 && d !== 'S') assert.ok(p.weeks.flat().some(x => /Enchaînement/.test(x.nom)), d + ' enchaînements');
    assert.ok(/W \(IF/.test(p.race) && /\/km/.test(p.race));
  }
  const im = buildTriPlan({ dist: 'IM', r10: triSec('40:00'), weeks: 20, sess: 9 }); assert.ok(/course vers 4:4\d|course vers 4:5\d/.test(im.race), im.race);
});
await t('test initial : cardio adapté au sport pratiqué et noté avec les mêmes repères', () => {
  const P = S().profile, keep = { pratique: P.pratique, sports: P.sports, sexe: P.sexe, age: P.age, start: P.start }, kt = S().tests; S().tests = []; P.start = 'regulier';
  P.pratique = []; P.sports = ['velo']; assert.equal(testCardioFor(), 'ftp20'); P.sports = ['natation']; assert.equal(testCardioFor(), 'nage400');
  P.sports = []; P.pratique = ['aviron']; assert.equal(testCardioFor(), 'row2k'); P.pratique = []; P.sports = ['velo', 'course']; assert.equal(testCardioFor(), 'cooper'); P.sports = []; assert.equal(testCardioFor(), 'marche', 'v36.5 : sans sport d’endurance, pas de test à fond');
  P.sports = ['course']; P.start = 'debut'; assert.equal(testCardioFor(), 'marche', 'débutant : jamais un test à fond'); P.start = 'regulier'; P.sports = [];
  P.endu = 'velo'; assert.equal(testCardioFor(), 'ftp20'); P.endu = 'natation'; assert.equal(testCardioFor(), 'nage400'); P.endu = 'tri'; enduAddSport(); assert.ok(['natation', 'velo', 'course'].every(k => P.sports.includes(k))); delete P.endu;
  P.sexe = 'h'; P.age = 30; P.poids = 70; S().body = [];
  let sc = {}, i = testSportScore({ t: 'ftp20', v: 300 }, sc, 'h'); assert.equal(i.ftp, 285); assert.equal(sc.cardio, 5); assert.equal(S().perf.ftp, 285);
  sc = {}; testSportScore({ t: 'nage400', v: 540 }, sc, 'h'); assert.equal(sc.cardio, 3);
  sc = {}; testSportScore({ t: 'row2k', v: 500 }, sc, 'h'); assert.equal(sc.cardio, 3);
  Object.assign(P, keep); S().tests = kt;
});
await t('chiffres connus : saisie directe → zones, résultats de test, 1RM et niveau', () => {
  const keep = { tests: S().tests.slice(), tmods: (S().tmods || []).slice(), perf: { ...(S().perf || {}) } };
  S().profile.sexe = 'h'; S().profile.age = 30; S().profile.poids = 75; S().body = [];
  const vals = { fcmax: '188', fcrep: '48', vo2: '', vma: '', rt: '38:30', rd: '10', ftp: '300', n400: '6:40', r2k: '', squat: '140', dc: '100', sdt: '', dm: '', trac: '15', pomp: '50' };
  const $0 = globalThis.$, r0 = globalThis.render, c0 = globalThis.closeSheet; globalThis.render = () => {}; globalThis.closeSheet = () => {};
  globalThis.$ = sel => { const k = String(sel).replace('#kn_', ''); return String(sel).startsWith('#kn_') ? (k in vals ? { value: vals[k], closest: () => ({ firstChild: { textContent: k } }) } : null) : $0(sel); };
  try { knownSave(); } finally { globalThis.$ = $0; globalThis.render = r0; globalThis.closeSheet = c0; }
  assert.equal(S().perf.ftp, 300); assert.equal(S().perf.fcmax, 188); assert.ok(S().perf.vma > 17 && S().perf.vma < 18.5, 'vma ' + S().perf.vma);
  const tm = S().tmods.filter(m => m.src === 'saisie'); assert.ok(tm.some(m => m.t === 'ftp20') && tm.some(m => m.t === 'nage400') && tm.some(m => m.k === 'force' && m.res.squat.e1 === 140));
  const T = S().tests.at(-1); assert.equal(T.src, 'saisie'); assert.ok(T.scores.cardio >= 4 && T.scores.force_bas >= 4 && T.level >= 2, JSON.stringify(T.scores));
  S().tests = keep.tests; S().tmods = keep.tmods; S().perf = keep.perf;
});
await t('RGPD : information à l’accueil, retrait d’un accord = arrêt + effacement serveur', async () => {
  const keep = { consent: S().consent, onb: S().onb, strava: S().strava, social: S().social }; S().onb = true;
  S().consent = {}; assert.ok(privCard().includes('Confidentialité')); privAccept(); assert.equal(privCard(), ''); assert.equal(S().consent.cgu, PRIV_V);
  const calls = [], a0 = globalThis.api; globalThis.api = async (path, body, m) => { calls.push([path, m || 'POST']); return { ok: true }; };
  S().strava = { k: 'x'.repeat(30), on: 1 }; S().consent.strava = '2026-12-01'; S().social = { uid: 'u1', key: 'k'.repeat(30) };
  try { await privRevokeRaw('strava'); await privRevokeRaw('social'); } finally { globalThis.api = a0; }
  assert.ok(calls.some(c => c[0] === '/strava/off') && calls.some(c => c[0] === '/me' && c[1] === 'DELETE'), JSON.stringify(calls));
  assert.ok(!S().strava && !S().social && !S().consent.strava);
  Object.assign(S(), keep);
});
await t('WOD : règles pour chaque format, EMOM pré-rempli d’après les minutes validées', () => {
  ['time', 'amrap', 'emom', 'tabata', 'max'].forEach(k => assert.ok(WOD_RULES[k] && WOD_RULES[k][1].length >= 3, k)); assert.ok(WOD_RULES.ladder);
  const w = WODS.find(x => x.type === 'emom' && !x.ladder && x.dur === 20);
  let h = wodEmomRes(w, { sec: 1200, okM: { 1: 1, 2: 0, 3: 1 }, done: true }); assert.ok(h.includes('value="19"'), 'une minute ratée');
  h = wodEmomRes(w, { sec: 1200, okM: {}, done: true }); assert.ok(h.includes('value="20"') && h.includes('Toutes réussies'), 'rien touché et fini = tout réussi');
  h = wodEmomRes(w, { sec: 600, okM: {} }); assert.ok(h.includes('value="10"'), 'arrêt à 10 min');
  const L = WODS.find(x => x.ladder); assert.ok(wodEmomRes(L, { sec: 430, okM: {}, fail: 8 }).includes('value="7"'));
});
await t('tendons : tempo chiffré, temps sous tension, isométrie dans les programmes de force et de sport, programme dédié', () => {
  assert.equal(tempoCode('lent'), '3-0-1-0'); assert.equal(tempoCode('3-1-1-0'), '3-1-1-0'); assert.equal(tempoCode('abc'), ''); assert.equal(tempoCycle('2-0-X-0'), 2.6);
  assert.equal(setTUT({ tempo: '3-1-1-0' }, { reps: 10 }), 50); assert.equal(setTUT({}, { sec: 45 }), 45);
  assert.equal(sessTUT({ items: [{ tempo: '3-0-3-0', sets: [{ reps: 8, done: true }, { reps: 8, done: false }] }, { iso: 1, sets: [{ sec: 45, done: true }] }] }), 93);
  for (const id of ['force', 'fb', 'ppl6', 'p531', 'powerb']) { const p = PROGRAMS.find(x => x.id === id), all = (p.weeks ? p.weeks.flat() : p.seances).flatMap(s => s.items || []);
    assert.ok(all.some(it => it.iso && it.sec >= 30), id + ' isométrie'); assert.ok(all.some(it => it.tempo), id + ' tempo'); }
  const T = PROGRAMS.find(x => x.id === 'tendons'); assert.equal(T.weeks.length, 12); T.weeks.forEach(w => assert.equal(new Set(w.map(s => s.nom)).size, 3));
  assert.ok(T.weeks[9].flat().some(s => s.items.some(it => it.mv === 'pogo')), 'pliométrie en fin de programme');
  ['squatesp', 'molletisoL', 'isomtp', 'ponthold', 'isowrist', 'isorotext', 'pogo'].forEach(id => assert.ok(mvById(id) && IMG[id], id));
  const sp = tendonSpec([{ items: [{ mv: 'jj', sec: 45, rest: 30 }, { mv: 'squat', sets: 3, reps: 8 }] }, { items: [{ mv: 'pompe', sets: 3, reps: 10 }] }], 'tennis', 2);
  assert.equal(sp[0].items[1].mv, 'isowrist'); assert.ok(sp[0].items.find(x => x.mv === 'squat').tempo); assert.ok(sp[1].items.some(x => x.iso));
});
await t('v10.1 : coups et cadence sur machines, minuteur inversé, abdos 8 min guidés', () => {
  assert.ok(CARD_U.rameur && CARD_U.skierg && CARD_U.corde && SPORT_CU.velo && SPORT_CU.course && SPORT_CU.natation);
  const z = { sec: 120, spm: 25 }; cardAfter({ mv: 'rameur' }, z); assert.equal(z.cnt, 50);
  assert.equal(ABS8.length, 8); ABS8.forEach(x => assert.ok(mvById(x.mv) && x.how && x.cad > 0, x.n));
  const ph = abs8Plan(1), tot = ph.reduce((a, p) => a + p[1], 0); assert.ok(tot >= 450 && tot <= 540, 'environ 8 min : ' + tot);
  assert.equal(ph.filter(p => p[0] === 'r').length, 3);
  assert.ok(FEAT.some(x => x[3] === 'abdosSheet()'));
});
await t('progression des charges : règles verrouillées (pas réels, double progression, phases, reprise, retour, échecs)', () => {
  const sv = S().sessions, D = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
  const mk = (mv, kg, reps, days, tgt, n = 3, rpe = 7) => ({ id: 'p' + mv + days + kg, date: D(days), ts: Date.now() - days * 864e5, sport: 'muscu', rpe, items: [{ mv, target: tgt, sets: [...Array(n)].map(() => ({ kg, reps, done: true })) }] });
  const sg = (list, mv, tg) => { S().sessions = list; return suggest(mv, tg, false); };
  // pas de charge réalistes
  assert.equal(loadStep('elev', 8), 1); assert.equal(loadStep('curlincl', 12), 2); assert.equal(loadStep('dc', 60), 2.5); assert.equal(loadStep('squat', 100), 5); assert.equal(loadStep('legcurl', 35), 2.5);
  assert.equal(roundStep('curlincl', 14.5), 14); assert.equal(roundStep('dc', 61), 60); assert.equal(roundStep('elev', 7.6), 8);
  // gros mouvement, séries courtes : +kg direct
  let r = sg([mk('squat', 100, 5, 3, 5)], 'squat', 5); assert.equal(r.kg, 105); r = sg([mk('dc', 80, 5, 3, 5)], 'dc', 5); assert.equal(r.kg, 82.5);
  // petits exercices : d’abord les répétitions, puis la charge (jamais +31 %)
  r = sg([mk('elev', 8, 12, 3, 12)], 'elev', 12); assert.equal(r.kg, 8); assert.equal(r.reps, 13);
  r = sg([mk('elev', 8, 16, 3, 12)], 'elev', 12); assert.equal(r.kg, 9); assert.equal(r.reps, 12);
  r = sg([mk('curlincl', 14, 13, 3, 10)], 'curlincl', 10); assert.equal(r.kg, 16); assert.equal(r.reps, 10);
  // nouvelle phase (12 → 6 répétitions) : charge recalculée sur le 1RM estimé
  r = sg([mk('dc', 60, 12, 3, 12)], 'dc', 6); assert.ok(r.kg >= 65 && r.kg <= 72.5, String(r.kg)); assert.equal(r.reps, 6);
  // échec : même charge ; 2 échecs : −10 % arrondi ; ce n’est pas pris pour un changement de phase
  r = sg([mk('dc', 60, 5, 3, 8)], 'dc', 8); assert.equal(r.kg, 60); assert.ok(!r.up);
  r = sg([mk('dc', 60, 5, 3, 8), mk('dc', 60, 6, 6, 8)], 'dc', 8); assert.equal(r.kg, 55); assert.ok(r.down);
  // retour vers le niveau d’avant après une baisse : plus vite que +2,5
  r = sg([mk('dc', 52.5, 8, 3, 8), mk('dc', 60, 8, 30, 8)], 'dc', 8); assert.ok(r.kg > 52.5 && r.kg <= 60); assert.ok(/niveau d’avant/.test(r.why));
  // reprise après une pause (v36.5, d’après les études) : −5 % (3 sem.), −10 % (4 sem.), −15 % (6 sem.), −25 % (3 mois), −30 % (6 mois), aussi sans charge
  assert.equal(sg([mk('squat', 100, 5, 25, 5)], 'squat', 5).kg, 95); assert.equal(sg([mk('squat', 100, 5, 35, 5)], 'squat', 5).kg, 90); assert.equal(sg([mk('squat', 100, 5, 50, 5)], 'squat', 5).kg, 85); assert.equal(sg([mk('squat', 100, 5, 200, 5)], 'squat', 5).kg, 70); assert.equal(sg([mk('squat', 100, 5, 100, 5)], 'squat', 5).kg, 75);
  S().sessions = [{ id: 'bw', date: D(50), sport: 'muscu', rpe: 7, items: [{ mv: 'pompe', target: 20, sets: [20, 20, 20].map(x => ({ reps: x, done: true })) }] }]; assert.equal(suggest('pompe', 20, false).reps, 17);
  // séance « à fond » (RPE 10) : pas de hausse
  r = sg([mk('dc', 60, 8, 3, 8, 3, 10)], 'dc', 8); assert.equal(r.kg, 60);
  // même charge 3 semaines en réussissant tout : rappel d’augmenter, et pas de « stagnation » (ce n’est pas un plateau)
  S().sessions = [mk('dc', 60, 8, 2, 8), mk('dc', 60, 8, 9, 8), mk('dc', 60, 8, 16, 8), mk('dc', 60, 8, 23, 8), mk('dc', 57.5, 8, 30, 8)];
  assert.ok(stuckOf('dc')); assert.equal(stagnation('dc'), null); assert.ok(/augmenter/.test(stuckCard()));
  S().sessions[0].items[0].sets[2].reps = 6; assert.equal(stuckOf('dc'), null);
  // mes progrès : 1RM estimé comparable, avec et sans charge
  S().sessions = [mk('dc', 60, 8, 20, 8), mk('dc', 65, 8, 2, 8), { id: 'q1', date: D(20), sport: 'muscu', items: [{ mv: 'pompe', sets: [{ reps: 10, done: true }] }] }, { id: 'q2', date: D(1), sport: 'muscu', items: [{ mv: 'pompe', sets: [{ reps: 14, done: true }] }] }];
  const P = progList(28); assert.equal(P.find(x => x.mv === 'dc').pc, 8); assert.equal(P.find(x => x.mv === 'pompe').pc, 40); assert.ok(/Progresse/.test(progHtml()));
  S().sessions = sv;
});
await t('créateur de programme : questions → programme équilibré, placé, adapté au temps, aux gênes et aux maxis', () => {
  const st = S(), sv = JSON.stringify({ mat: st.profile.mat, min: st.profile.min, tmods: st.tmods, sessions: st.sessions, prog: st.prog, swaps: st.swaps, tests: st.tests });
  st.profile.mat = ['salle']; st.sessions = [];
  const A = { obj: 'mixte', lvl: 3, rm: {}, days: [0, 1, 3, 4], min: 75, split: 'ul', prio: ['dos'], fav: [], avoid: ['presse'], inj: ['genou'], sport: { k: 'course', days: [5] }, weeks: 12, style: 'wave', mat: ['salle'] };
  const P = pbBuild(A), p = pbProg(P), W = p.weeks;
  assert.equal(W.length, 12); assert.equal(W[3][0].ph, 'D'); assert.equal(W[7][0].ph, 'D'); assert.equal(W[11][0].ph, 'T'); assert.equal(W[0][0].ph, 'V'); assert.equal(W[4][0].ph, 'F'); assert.equal(W[8][0].ph, 'I');
  const keys = W.flat().map(s => s.key); assert.equal(new Set(keys).size, keys.length);
  W[0].forEach(s => { assert.ok(realDur(s.items) <= 80, s.nom + ' ' + realDur(s.items)); assert.ok(s.items.length >= 4); });
  const all = W.flat().flatMap(s => s.items.map(i => i.mv)); PB_INJ.genou[1].forEach(id => assert.ok(!all.includes(id), 'genou : ' + id)); assert.ok(!all.includes('presse'));
  // pas de jambes lourdes la veille ou le jour de la course (samedi) : vendredi = haut du corps
  const fri = P.T.find(t => t.day === 4); assert.ok(fri && !fri.lower, 'vendredi : ' + (fri && fri.nom));
  // volume : priorité dos servie, grands groupes au moins au minimum utile
  const v = volWeek(W[0]); assert.ok(v.Dos >= 16, 'dos ' + v.Dos); ['Pectoraux', 'Quadriceps', 'Épaules'].forEach(g => assert.ok(v[g] >= 10, g + ' ' + v[g]));
  // semaine allégée : moins de séries ; test : 1 série lourde sur les mouvements principaux
  const sets = w => W[w].flat().reduce((a, s) => a + s.items.reduce((b, i) => b + i.sets, 0), 0); assert.ok(sets(3) < sets(0) * .75);
  assert.ok(W[11].some(s => s.items.some(i => i.rm >= .9 && i.sets === 1)));
  // 45 min : séances courtes ; débutant : corps entier
  const P45 = pbProg(pbBuild({ ...A, min: 45 })); P45.weeks[0].forEach(s => assert.ok(realDur(s.items) <= 50, 'court ' + realDur(s.items)));
  const Pb = pbBuild({ ...A, lvl: 1, days: [0, 2, 4], min: 50, split: 'auto', prio: [], inj: [], avoid: [], sport: { k: '', days: [] } }); assert.ok(Pb.T.every(t => /Corps entier/.test(t.nom)));
  // exercice favori placé, style 5/3/1
  const Pf = pbBuild({ ...A, fav: ['dch'], inj: [], avoid: [] }); assert.ok(Pf.T.some(t => t.items.some(i => i.mv === 'dch')));
  const P5 = pbProg(pbBuild({ ...A, style: 'pct', weeks: 8 })); assert.deepEqual(P5.weeks.slice(0, 3).map(w => w[0].items[0].reps), [5, 3, 1]);
  // maxis connus : charge de la 1re séance calculée (RIR)
  st.tmods = [{ id: 'x', date: today(), k: 'force', res: { squat: { kg: 140, reps: 1, e1: 140 } } }];
  const it = { mv: 'squat', rir: 3, target: 8, sets: [1, 2, 3].map(() => ({ reps: 8 })) }; rmApply([it]); assert.equal(it.sets[0].kg, 102.5);
  // programmes existants : temps par séance, niveau, remplacements permanents
  const prog = { id: 'fb' }, mk = () => ({ sport: 'muscu', items: [{ mv: 'squat', sets: 3, reps: 8, rest: 150 }, { mv: 'dc', sets: 3, reps: 8, rest: 150 }, { mv: 'rowb', sets: 3, reps: 10, rest: 120 }, { mv: 'elev', sets: 4, reps: 12, rest: 75 }, { mv: 'curl', sets: 4, reps: 12, rest: 75 }, { mv: 'triceps', sets: 4, reps: 12, rest: 75 }] });
  st.tests = [{ level: 2 }]; st.profile.min = 45; let s1 = progAdapt(mk(), prog); assert.ok(realDur(s1.items) <= 50, 'raccourcie ' + realDur(s1.items)); assert.ok(s1.items.some(i => i.mv === 'squat'));
  st.profile.min = 90; s1 = progAdapt(mk(), prog); assert.ok(realDur(s1.items) >= 68, 'allongée ' + realDur(s1.items));
  st.profile.min = undefined; st.tests = [{ level: 3 }]; s1 = progAdapt(mk(), prog); assert.equal(s1.items[0].sets, 4); assert.equal(s1.items[3].sets, 4);
  st.swaps = { fb: { dc: 'dch' } }; s1 = progAdapt(mk(), prog); assert.equal(s1.items[1].mv, 'dch');
  assert.ok(realDur(mk().items) > estDur(mk().items));
  const o = JSON.parse(sv); Object.assign(st.profile, { mat: o.mat, min: o.min }); st.tmods = o.tmods; st.sessions = o.sessions; st.prog = o.prog; st.swaps = o.swaps; st.tests = o.tests;
});
await t('durées, courbes de séance et tempo visuel', () => {
  assert.equal(dpParse('25'), 1500); assert.equal(dpParse('12:30'), 750); assert.equal(dpParse('90s'), 90); assert.equal(dpParse('1h15'), 4500); assert.equal(dpParse('abc'), null);
  assert.deepEqual(ctPh({ k: 3, w: 5, r: 1 }), [['w', 300], ['r', 60], ['w', 300], ['r', 60], ['w', 300]]);
  const sv = profSvg([['wu', 300], ['w', 60], ['r', 60], ['cd', 120]], 200); assert.ok(sv.includes('<svg') && sv.includes('Échauffement') && sv.includes('<circle'));
  const cb = chartBox({ sport: 'muscu', items: [{ mv: 'dc', sets: [{ kg: 60, reps: 10, done: true }, { kg: 70, reps: 8, done: true }] }] }); assert.ok(/Courbes/.test(cb) && /Charge de chaque série/.test(cb));
  assert.ok(/Rythme/.test(chartBox({ sport: 'ergo', cardio: [{ k: 1, w: 300, r: 0, spm: 24 }, { k: 1, w: 300, r: 0, spm: 27 }] })));
  assert.equal(chartBox({ sport: 'course', dur: 30 }), '');
});
await t('installation au premier lancement : proposée sur téléphone avant le profil', () => {
  assert.equal(typeof installGate, 'function'); assert.equal(typeof needInstall(), 'boolean');
  const st = S(), was = st.installAsked; st.installAsked = 1; assert.equal(needInstall(), false); st.installAsked = was;
});
await t('rameur : cadence d’effort et de récup distinctes, rappel avant de commencer, courbes de l’accueil', () => {
  assert.equal(typeof briefSheet, 'function'); assert.equal(typeof ctRun, 'function');
  const g = GUIDES.find(x => x.id === 'rame'); assert.ok(g.cad && g.cad[0] > g.cad[1], 'cadence récup < effort');
  const sv = lineSvg([60, 90, 120, 80], ['a', '', 'b', 'c']); assert.ok(sv.includes('<path') && sv.includes('moyenne'));
  assert.ok(sparkSvg([1, 2, 3], true).includes('polyline')); assert.equal(sparkSvg([1], true), '');
});
await t('blessures précises : exercices retirés, course remplacée, soins ajoutés, rééducation conseillée', () => {
  const st = S(), sv = JSON.stringify(st.health || null), ym = today().slice(0, 7);
  st.health = { done: today(), conds: {}, items: [{ id: 'a', zone: 'cheville', type: 'tendinite', inj: 'achille', date: ym, status: 'gene' }] };
  assert.equal(Object.keys(INJ).length >= 45, true); INJ_RAW.forEach(r => { assert.ok(ZONES[r[2]] || r[2] === 'ventre', r[0]); assert.ok(H_TYPES[r[3]], r[0]); r[5].forEach(mv => assert.ok(mvById(mv), r[0] + ' soin ' + mv)); if (r[7]) assert.ok(PROGRAMS.find(p => p.id === r[7]), r[0] + ' reh'); });
  const jump = LIB.find(m => /box jump|saut sur box/i.test(m.n)); assert.ok(mvRisk(jump.id), 'saut déconseillé');
  const s1 = healthFilter({ sport: 'muscu', items: [T('worlds', 1, 60, 20), I('squat', 3, 8), I(jump.id, 3, 5)] });
  assert.ok(!s1.items.some(it => it.mv === jump.id)); assert.ok(s1.items.some(it => it.soin && /Achille/.test(it.soin))); assert.equal(s1.items[0].mv, 'worlds'); assert.equal(s1.items[1].soin ? 1 : 0, 1);
  const s2 = healthFilter({ sport: 'course', nom: 'Footing', blocks: [{ t: 'Corps', d: '40 min de course facile' }] }); assert.equal(s2.sport, 'velo'); assert.ok(/pédalage/.test(s2.blocks[0].d)); assert.ok(s2.healthSwap.length);
  assert.equal(rehFor(st.health.items[0]), 'reh_achille');
  // guéri depuis longtemps : plus aucune adaptation
  st.health.items[0] = { ...st.health.items[0], status: 'gueri', date: '2019-01' }; assert.equal(mvRisk(jump.id), null);
  // épaule : développé militaire évité par le créateur de programme
  st.health.items = [{ id: 'b', zone: 'epaule', type: 'tendinite', inj: 'coiffe', date: ym, status: 'reeduc' }];
  const P = pbBuild({ obj: 'muscle', lvl: 3, rm: {}, days: [0, 2, 4], min: 60, split: 'fb', prio: [], fav: [], avoid: [], inj: [], sport: { k: '', days: [] }, weeks: 8, style: 'wave', mat: ['salle'] });
  assert.ok(!P.T.some(t => t.items.some(i => i.mv === 'dm')), 'pas de développé militaire');
  st.health = JSON.parse(sv);
});
await t('profil : pas de plantage avec une blessure récente sans douleur saisie', () => {
  const st = S(), sv = [st.health, st.pain]; st.health = { done: today(), conds: {}, items: [{ id: 'z', zone: 'genou', type: 'operation', date: today().slice(0, 7), status: 'reeduc' }] }; delete st.pain;
  assert.ok(typeof painNote() === 'string'); st.health = sv[0]; st.pain = sv[1];
});
t('v11.7 : bibliothèque sans doublon visible, images et muscles complétés', () => {
  const vis = LIB.filter(m => !m.dup), names = vis.map(m => m.n.toLowerCase());
  assert.equal(names.length, new Set(names).size);
  ['quadset', 'pendule', 'wristecc', 'curlup'].forEach(id => assert.ok(IMG[id], id));
  ['hangclean', 'medslam', 'rameur'].forEach(id => assert.ok((mvById(id).pk || []).length, id));
  assert.ok(mvById('climber'), 'variante toujours utilisable');
});
await t('v11.8 : kettlebell seule et Hero WODs', () => {
  const st = S(), sv = st.profile.mat; st.profile.mat = ['kb'];
  assert.ok(matOk(mvById('swing')) && matOk(mvById('goblet')) && !matOk(mvById('dch')) && !matOk(mvById('tracassist')));
  const A = { obj: 'muscle', lvl: 2, rm: {}, days: [0, 2, 4], min: 45, split: 'auto', prio: [], fav: [], avoid: [], inj: [], sport: { k: '', days: [] }, weeks: 8, style: 'wave', mat: ['kb'] };
  pbProg(pbBuild(A)).weeks.flat().forEach(s => s.items.forEach(it => { const m = mvById(it.mv); assert.ok(!m || m.cat === 'cardio' || matOk(m), it.mv); }));
  ['kb1', 'kb2', 'kb3'].forEach(id => { const p = PROGRAMS.find(x => x.id === id); assert.ok(p); p.seances.forEach(s => s.items.forEach(it => { assert.ok(mvById(it.mv), it.mv); assert.ok(matOk(mvById(it.mv)), id + ':' + it.mv); })); });
  st.profile.mat = sv;
  const H = WODS.filter(w => w.cat === 'hero'); assert.ok(H.length >= 50); assert.equal(new Set(WODS.map(w => w.id)).size, WODS.length);
  WODS.forEach(w => { assert.ok(w.rx.length && w.sc.length && w.deb.length && WOD_TYPE[w.type] && w.niv >= 1 && w.niv <= 4, w.id); w.mat.forEach(m => assert.ok(WMAT[m], w.id + ':' + m)); });
});
await t('v11.12 : « Proposer autre chose » change vraiment la séance du jour', () => {
  const st = S(), sv = st.prog; delete st.prog; DAY.alt = 0; const a = dayPlan(40).s.items.map(i => i.mv).join(); DAY.alt = 1; const b = dayPlan(40).s.items.map(i => i.mv).join(); DAY.alt = 0;
  assert.notEqual(a, b); dayPlan(40).s.items.filter(i => !i.cool).forEach(i => assert.equal(mvById(i.mv).cat, 'force')); if (sv) st.prog = sv;
});
await t('v12.0 : récupération par muscle, comparateur', () => {
  const st = S(), sv = st.sessions; const now = Date.now(), d = new Date(now - 3 * 36e5);
  st.sessions = [{ id: 'r1', date: ymd(d), start: now - 3 * 36e5, sport: 'muscu', rpe: 8, dur: 60, items: [{ mv: 'squat', sets: [1, 2, 3, 4, 5].map(() => ({ kg: 100, reps: 5, done: 1 })) }, { mv: 'dc', sets: [{ kg: 60, reps: 8, done: 1 }] }] }];
  const R = muscleRecov(now); assert.ok(R.quadris < 50, 'quadris fatigués ' + R.quadris); assert.ok(R.biceps >= 95); assert.ok(R.pecs > R.quadris);
  assert.ok(muscleRecov(now + 4 * 864e5).quadris >= 95, 'récupéré 4 jours après');
  st.sessions.push({ id: 'r0', date: ymd(new Date(now - 8 * 864e5)), sport: 'muscu', items: [{ mv: 'squat', sets: [{ kg: 90, reps: 5, done: 1 }] }] }, { id: 'c1', date: ymd(d), sport: 'course', dur: 50, dist: 10 });
  assert.equal(cmpCands(st.sessions[0])[0].id, 'r0'); const b = cmpBest(st.sessions[0], 'squat'); assert.equal(b.t, '100 kg × 5'); assert.equal(b.n, 5);
  assert.ok(muscleRecov(now).mollets < 95, 'la course fatigue les mollets');
  st.sessions = sv;
});
await t('v12.2 : recherche d’exercices en anglais', () => {
  const B = LIB.filter(m => !m.dup), first = q => (libSearch(q, B)[0] || {}).id;
  assert.equal(first('push up'), 'pompe'); assert.equal(first('bench press'), 'dc'); assert.equal(first('glute bridge'), 'pont'); assert.equal(first('knee push-up'), 'pompegenoux');
  assert.ok(['tractions', 'tract'].includes(first('pull up')) || /^Tractions/.test(mvById(first('pull up')).n)); assert.ok(/fermier/i.test(mvById(first('farmer walk')).n)); assert.ok(/Pompes/.test(mvById(first('pompes')).n));
});
await t('v12.2 : favoris, saisie express, 3 questions, refaire, matériel', () => {
  const st = S(), sv = { s: st.sessions, f: st.favs, m: st.profile.mat };
  st.sessions = [{ id: 'a1', date: today(), sport: 'muscu', nom: 'Haut', items: [{ mv: 'dc', sets: [{ kg: 60, reps: 8, done: 1 }, { kg: 60, reps: 8, w: 'E', done: 1 }] }] }]; st.favs = [];
  favToggle('wod', 'murph'); favToggle('sess', 'a1'); assert.ok(favIs('wod', 'murph') && favIs('sess', 'a1')); assert.ok(favHtml().includes('Murph')); favToggle('wod', 'murph'); assert.ok(!favIs('wod', 'murph'));
  assert.ok(redoLine().includes("redoSess('a1')"));
  st.profile.mat = ['aucun']; QS.min = 20; QS.mat = 'kb'; QS.obj = 'renfo'; qsPlan(); assert.ok(QS_S && QS_S.items.length); assert.deepEqual(st.profile.mat, ['aucun'], 'matériel restauré');
  QS.obj = 'cardio'; QS.mat = 'aucun'; assert.ok(qsPlan().includes('wodSheet')); QS.obj = 'mobi'; qsPlan(); assert.ok(QS_S && QS_S.items.length);
  st.profile.mat = ['aucun', 'kb']; assert.ok(matOk(mvById('swing')));
  assert.ok(typeof monthLine() === 'string' && typeof staleCard() === 'string');
  st.sessions = sv.s; st.favs = sv.f; st.profile.mat = sv.m;
});
await t('ménage : calculs mémorisés mis à jour après un enregistrement, format fr, recherche', () => {
  const st = S(), sv = st.sessions; st.sessions = [];
  const a = weekStats().n; st.sessions.push({ id: 'mm1', date: today(), sport: 'course', dur: 30, dist: 5 }); save(); assert.equal(weekStats().n, a + 1);
  st.sessions[0].dur = 40; save(); assert.equal(weekStats().min, 40, 'recalculé après save()');
  assert.equal(fr(8, 1), '8,0'); assert.equal(fr(2.345, 2), '2,35'); assert.equal(norm('Élévation'), 'elevation');
  st.sessions = sv; save();
});
await t('types de série : échauffement hors volume, dégressive ½ série sans fausser la progression, échec plus chargé', () => {
  const x = { date: today(), dur: 60, rpe: 8, sport: 'muscu', items: [{ mv: 'dc', sets: [{ reps: 8, kg: 40, w: 'E', done: 1 }, { reps: 5, kg: 80, done: 1 }, { reps: 5, kg: 80, done: 1, w: 'F' }, { reps: 8, kg: 60, done: 1, w: 'D' }] }] };
  assert.equal(volKg(x), 5 * 80 * 2 + 8 * 60, 'échauffement hors volume');
  assert.equal(workSets(x.items[0].sets).length, 2, 'ni échauffement ni dégressive pour décider de la charge');
  assert.equal(x.items[0].sets.reduce((a, z) => a + setCount(z), 0), 2.5);
  assert.ok(sLoad(x) > 60 * 8, 'échec + dégressive : charge de travail plus élevée');
  assert.ok(setFatigue({ done: 1, w: 'F' }) > setFatigue({ done: 1 }) && setFatigue({ done: 1, w: 'E' }) === 0);
  assert.ok(success({ s: { rpe: 8 }, it: { target: 5, sets: x.items[0].sets } }), 'la dégressive à 8 reps plus légère ne fait pas échouer la séance');
});
await t('budget articulaire : fiches, charge, fenêtre glissante, états, correction, version qui décharge', () => {
  const st = S(), sv = { s: st.sessions, jb: st.jb, pain: st.pain, h: st.health, pr: { ...st.profile } }; st.sessions = []; st.jb = undefined; st.pain = {}; st.health = { done: true, items: [], conds: {} }; st.profile.start = 'regulier'; st.profile.jours = 3; st.profile.age = 35; save();
  assert.equal(jbFiche('goblet').src, 'fiche'); assert.equal(jbFiche('goblet').z.genou, 3);
  assert.equal(jbFiche('zzz_inconnu'), null, 'exercice inconnu : pas de charge inventée');
  const etir = LIB.find(m => m.cat === 'etir'); assert.equal(jbFiche(etir.id).src, 'mobilite');
  const s1 = { id: 'jb1', date: today(), ts: Date.now() - 3.5 * 864e5, sport: 'muscu', items: [{ mv: 'goblet', sets: Array.from({ length: 4 }, () => ({ reps: 10, done: true })) }, { mv: 'zzz_inconnu', sets: [{ reps: 10, done: true }] }] };
  const L1 = jbSessLoad(s1); assert.equal(L1.tot.genou, 18, 'goblet 4 × 10 : genoux +18'); assert.deepEqual(L1.non, ['zzz_inconnu'].map(x => mvName({ mv: x })), 'non estimé listé, rien consommé');
  st.sessions.push(s1); save(); assert.equal(jbUsed('genou'), 9, 'à mi-semaine, la moitié est rechargée');
  st.sessions.push({ id: 'jb0', date: today(), ts: Date.now() - 8 * 864e5, sport: 'muscu', items: s1.items }); save(); assert.equal(jbUsed('genou'), 9, 'au-delà de 7 jours : plus rien');
  const B0 = jbBudget('genou'); assert.equal(B0, 115, 'régulier : 115'); assert.equal(jbState('genou', B0 * .85 - 9).k, 'presque'); assert.equal(jbState('genou', B0).k, 'depasse'); assert.equal(jbState('genou').k, 'dispo'); assert.equal(jbState('genou', B0 * .6 - 8).k, 'repartir');
  st.profile.start = 'athlete'; save(); const BA = jbBudget('genou'); st.profile.start = 'debut'; save(); const BD = jbBudget('genou'); assert.ok(BA > B0 && B0 > BD, `profil : athlète ${BA} > régulier ${B0} > débutant ${BD}`);
  st.profile.start = 'regulier'; st.profile.age = 68; save(); assert.ok(jbBudget('genou') < B0, 'âge : récupération plus lente'); st.profile.age = 35; save();
  const hab = []; for (let w = 1; w <= 4; w++) hab.push({ id: 'h' + w, date: today(), ts: Date.now() - (w * 7 + 2) * 864e5, sport: 'muscu', items: [{ mv: 'goblet', sets: Array.from({ length: 30 }, () => ({ reps: 15, done: true })) }] });
  st.sessions.push(...hab); save(); assert.ok(jbBudget('genou') > B0, 'habitude de grosses charges : budget plus haut'); st.sessions = st.sessions.filter(x => !x.id.startsWith('h')); save();
  st.pain = { genou: { lvl: 2, since: today() } }; assert.equal(jbState('genou').k, 'douleur'); st.pain = {};
  st.health.conds = { surpoids: true }; assert.ok(jbBudget('genou') < B0, 'zone sensible : budget réduit'); st.health.conds = {};
  st.jb = { corr: { jb1: { genou: .7 } } }; save(); assert.equal(jbSessLoad(s1).tot.genou, Math.round(18 * .7), 'correction prise en compte tout de suite');
  st.jb = {}; save();
  st.profile.poids = 80; const lourd = jbItemLoad({ mv: 'goblet', sets: Array.from({ length: 5 }, () => ({ reps: 5, kg: 80, done: true })) }).zones.genou, leger = jbItemLoad({ mv: 'goblet', sets: Array.from({ length: 3 }, () => ({ reps: 20, done: true })) }).zones.genou;
  assert.ok(lourd > leger, `charge lourde (${lourd}) > beaucoup de répétitions légères (${leger})`);
  const cs = ['c1', 'c2', 'c3'].map((id, k) => ({ id, date: today(), ts: Date.now() - (k + 1) * 864e5, sport: 'muscu', items: s1.items })); st.sessions.push(...cs); st.jb = { corr: { c1: { genou: .7 }, c2: { genou: .7 } } }; save();
  assert.ok(jbSessLoad(cs[2]).tot.genou < 18, 'deux corrections « Moins » : la zone est recalibrée pour les autres séances'); assert.equal(jbCalib('genou').n, 2);
  st.jb = {}; save(); const Bp = jbBudget('genou'); cs.forEach(x => x.pain = 6); save(); assert.ok(jbBudget('genou') < Bp, 'séances douloureuses : budget baissé'); assert.ok(jbPainAdj('genou').f >= .8);
  st.sessions = st.sessions.filter(x => !/^c\d/.test(x.id)); save();
  const run = { id: 'r1', date: today(), ts: Date.now(), sport: 'course', dur: 40, rpe: 5 }; const LR = jbSessLoad(run); assert.ok(LR.tot.genou > 0 && LR.det[0].est, 'course : estimation marquée comme telle');
  const plan = { items: [{ mv: 'goblet', sets: 4, reps: 10 }, { mv: 'pompe', sets: 3, reps: 10 }] }, U = jbUnload(plan, 'genou');
  assert.ok(U.ch.length >= 1 && (jbSessLoad({ ...U.s, id: 'u' }, true).tot.genou || 0) < 18, 'version qui décharge les genoux');
  assert.ok(typeof jbPrepHtml(plan) === 'string' && typeof jbHomeCard(plan) === 'string' && typeof jbProgressCard() === 'string');
  const C = jbCoverage(); assert.equal(C.fiche + C.auto + C.mobilite + C.non, C.total);
  st.sessions = sv.s; st.jb = sv.jb; st.pain = sv.pain; st.health = sv.h; Object.assign(st.profile, sv.pr); save();
});
await t('cohérence v17.4 : tempo gardé, sports collectifs comptés, niveau qui évolue', () => {
  const st = S(), sv = { s: st.sessions, start: st.profile.start, la: st.lvlAsk };
  const tp = toTemplate({ sport: 'muscu', items: [{ mv: 'goblet', tempo: '3-1-1-0', rir: 2, sets: [{ reps: 10, done: true }] }] }, 'T'); assert.equal(tp.items[0].tempo, '3-1-1-0', 'séance type : tempo gardé'); assert.equal(tp.items[0].rir, 2);
  const f = jbSessLoad({ id: 'f1', date: today(), sport: 'foot', dur: 90, rpe: 7 }); assert.ok(f.tot.genou > 20 && f.tot.cheville > 20, 'un match de foot charge genoux et chevilles');
  assert.ok(!jbSessLoad({ id: 'f2', date: today(), sport: 'tir', dur: 60 }).tot.genou, 'tir sportif : pas de charge articulaire');
  st.lvlAsk = 0; st.profile.start = 'peu'; st.sessions = []; for (let w = 0; w < 8; w++) for (let k = 0; k < 2; k++) { const d = new Date(Date.now() - (w * 7 + k * 2) * 864e5); st.sessions.push({ id: 'l' + w + k, date: d.toISOString().slice(0, 10), sport: 'course', dur: 30 }); } save();
  const u = lvlUpNext(); assert.ok(u && u.nxt === 'regulier', 'niveau proposé après 2 mois réguliers'); assert.ok(lvlUpCard().includes('lvlUp'));
  st.lvlAsk = Date.now(); assert.equal(lvlUpNext(), null, 'pas de rappel avant 30 jours après « plus tard »');
  st.sessions = sv.s; st.profile.start = sv.start; st.lvlAsk = sv.la; save();
  assert.ok(typeof chargeCard() === 'string');
});
await t('toile test → niveau → 1RM → charges → progression', () => {
  const st = S(), sv = { s: st.sessions, t: st.tests, p: { ...st.profile }, ll: st.lvlLog };
  st.sessions = []; st.lvlLog = []; Object.assign(st.profile, { poids: 80, taille: 185, age: 30, sexe: 'h', obj: 'muscle', mat: ['salle'], start: 'regulier' }); st.tests = [{ date: today(), res: { pompes: 25 }, level: 3 }]; save();
  assert.equal(userLvl(), 3, 'test récent : son niveau compte'); st.tests = [{ date: '2025-01-01', res: {}, level: 3 }]; assert.equal(userLvl(), 2, 'test trop ancien : niveau déclaré');
  st.tests = [{ date: today(), res: {}, level: 2 }]; save();
  assert.equal(e1rm(100, 1), 100); assert.equal(Math.round(e1rm(40, 30)), Math.round(e1rm(40, 12)), '1RM plafonné à 12 répétitions');
  const E = estE1('squat'); assert.equal(E.src, 'estim'); assert.equal(Math.round(E.e1), 100, '80 kg × 1,25 (intermédiaire), poids ordinaire pour 1,85 m et 30 ans : rien à corriger');
  const it = { mv: 'squat', target: 8, sets: [{ reps: 8, kg: '' }, { reps: 8, kg: '' }] }; applySuggestions([it]); assert.equal(it.sets[0].kg, 75, '1re séance de programme : 100 / (1 + (8 + 2) / 30) = 75 kg'); assert.ok(it.sug.first);
  st.sessions.push({ id: 'h1', date: today(), sport: 'muscu', items: [{ mv: 'squat', target: 8, sets: [1, 2, 3].map(() => ({ reps: 8, kg: 75, done: true })) }] }); save();
  assert.equal(Math.round(estE1('squat').e1), 95, 'ensuite le 1RM vient de l’historique'); const nx = suggest('squat', 8); assert.ok(nx.up, 'séance réussie : on progresse');
  st.sessions = sv.s; st.tests = sv.t; Object.assign(st.profile, sv.p); st.lvlLog = sv.ll; save();
});
await t('progression selon le ressenti, programme qui suit le niveau', () => {
  const st = S(), sv = { s: st.sessions, pb: st.pb, t: st.tests, ll: st.lvlLog, p: { ...st.profile } };
  const mk = feel => ({ id: 'f' + feel, date: today(), sport: 'muscu', items: [{ mv: 'squat', target: 5, sets: [1, 2, 3].map(() => ({ reps: 5, kg: 100, done: true, feel })) }] });
  st.sessions = [mk('m')]; save(); const n0 = suggest('squat', 5); st.sessions = [mk('f')]; save(); const nf = suggest('squat', 5); st.sessions = [mk('d')]; save(); const nd = suggest('squat', 5);
  assert.ok(nf.kg > n0.kg, `noté facile : progression plus rapide (${nf.kg} > ${n0.kg})`); assert.ok(nf.kg <= 110, 'jamais plus de +10 %'); assert.equal(nd.kg, 100, 'noté dur : on consolide');
  st.tests = [{ date: today(), res: {}, level: 3 }]; st.lvlLog = []; st.pb = { A: { lvl: 2, days: [1, 3, 5, 6], split: 'auto' } }; st.pbLvlAsk = 0; save();
  assert.ok(pbLvlCard().includes('pbLvlUp')); const r0 = globalThis.render; globalThis.render = () => {}; try { pbLvlUp(); } finally { globalThis.render = r0; } assert.equal(st.pb.A.lvl, 3); assert.equal(st.pb.A.split, 'ul', 'la répartition reste celle d’origine'); assert.equal(pbLvlCard(), '');
  st.sessions = sv.s; st.pb = sv.pb; st.tests = sv.t; st.lvlLog = sv.ll; Object.assign(st.profile, sv.p); save();
});
await t('v17.9 séance du jour adaptative, bilan hebdo, rappels intelligents', () => {
  const st = S(), sv = { s: st.sessions, pain: st.pain, jb: st.jb, prog: st.prog, sr: st.smartRem, t: st.tests };
  st.prog = null; st.pain = { genou: { lvl: 3, d: today() } }; st.jb = {}; save();
  const D = dayPlan(30); assert.ok(D.why.some(w => /Genoux/.test(w)), 'explique pourquoi'); assert.ok(D.s.items.length >= 3);
  D.s.items.forEach(it => assert.ok(((jbFiche(it.mv) || { z: {} }).z.genou || 0) < 2, `${it.mv} ne charge pas les genoux`));
  const D15 = dayPlan(15); assert.ok(Math.abs(D15.min - 15) <= 2, 'version 15 min courte ' + D15.min);
  st.pain = {}; save(); assert.equal(dayHot().length, 0);
  const B = bilan('semaine'); assert.equal(typeof weekAdvice(B), 'string'); assert.equal(typeof bilanExtras(B), 'string');
  st.pain = { genou: { lvl: 2, d: today() } }; save(); assert.ok(/genoux/.test(weekAdvice(B)), 'le conseil parle de la douleur');
  st.sessions = [{ id: 'old', date: ymd(new Date(Date.now() - 4 * 864e5)), sport: 'muscu', items: [] }]; st.tests = [{ date: ymd(new Date(Date.now() - 100 * 864e5)), level: 2 }]; st.smartRem = {}; save();
  const P = pushPlan(); assert.equal(P.ls, st.sessions[0].date); assert.equal(P.td, ymd(new Date(Date.parse(st.tests[0].date) + 90 * 864e5))); assert.ok(P.wb && P.ni);
  assert.ok(!JSON.stringify(P).includes('muscu'), 'aucun contenu de séance envoyé'); assert.ok(idleCard().includes('4 jours'));
  st.smartRem = { ni: false, td: false, wb: false }; save(); const P2 = pushPlan(); assert.ok(!P2.ls && !P2.td && !P2.wb && !P2.ni); assert.equal(idleCard(), '');
  st.sessions = sv.s; st.pain = sv.pain; st.jb = sv.jb; st.prog = sv.prog; st.smartRem = sv.sr; st.tests = sv.t; save();
});
await t('v18 défis : score calculé depuis les séances, Strava exclu, plafond par jour', () => {
  const st = S(), sv = st.sessions, d = today();
  st.sessions = [{ id: 'a', date: d, sport: 'muscu', items: [{ mv: 'pompe', sets: [{ reps: 20, done: true }, { reps: 20, done: true }, { reps: 15, done: false }] }, { mv: 'pompediam', sets: [{ reps: 10, done: true }] }, { mv: 'pompeiso', sets: [{ sec: 30, done: true }] }, { mv: 'gainage', sets: [{ sec: 60, done: true }, { sec: 45, done: true }] }, { mv: 'tracscap', sets: [{ reps: 10, done: true }] }, { mv: 'tractions', sets: [{ reps: 8, done: true }] }] },
    { id: 'b', date: d, sport: 'muscu', ext: { src: 'strava' }, items: [{ mv: 'pompe', sets: [{ reps: 100, done: true }] }] },
    { id: 'c', date: d, sport: 'muscu', items: [{ mv: 'pompe', sets: Array.from({ length: 30 }, () => ({ reps: 30, done: true })) }] }];
  assert.equal(chDays('tractions', d, d)[d], 8, 'tractions scapulaires non comptées'); assert.equal(chDays('gainage', d, d)[d], 105); assert.equal(chDays('jours', d, d)[d], 1);
  assert.equal(chDays('pompes', d, d)[d], 500, 'plafond 500 par jour, Strava exclu');
  st.sessions = st.sessions.slice(0, 1); assert.equal(chDays('pompes', d, d)[d], 50, 'séries non validées et tenues isométriques exclues');
  assert.ok(chFmt('gainage', 105).includes('min'));
  st.sessions = sv;
});
await t('v18.3 charge d’entraînement : pas de rouge à tort, ratio juste', () => {
  const st = S(), sv = { s: st.sessions, pain: st.pain }; st.pain = {};
  const mk = (ago, dur = 60, rpe = 7) => ({ id: 'L' + ago + '-' + dur, date: ymd(new Date(Date.now() - ago * 864e5)), ts: Date.now() - ago * 864e5, sport: 'muscu', dur, rpe, items: [{ mv: 'squat', sets: [1, 2, 3, 4].map(() => ({ reps: 8, kg: 60, done: true })) }, { mv: 'dvcouche', sets: [1, 2, 3, 4].map(() => ({ reps: 8, kg: 50, done: true })) }] });
  const reg = days => { const L = []; for (let d = 0; d < days; d += 7) [1, 3, 5].forEach(o => { if (d + o < days) L.push(mk(d + o)); }); return L; };
  // 1. nouvel inscrit (10 jours) : pas de verdict, pas de surcharge
  st.sessions = reg(10); save(); let L = loadStats(); assert.equal(L.hist, false); assert.equal(chargeData().lvl, 0, chargeData().why.join(' | ')); assert.deepEqual(overload(), []);
  // 2. 25 jours réguliers : ratio proche de 1 (avant : 1,15 et plus)
  st.sessions = reg(25); save(); L = loadStats(); assert.ok(L.hist && L.ratio > .85 && L.ratio < 1.15, 'ratio ' + L.ratio); assert.deepEqual(overload(), []); assert.equal(chargeData().lvl, 0, chargeData().why.join(' | '));
  // 3. 6 semaines régulières : équilibré partout
  st.sessions = reg(42); save(); L = loadStats(); assert.ok(L.ratio > .85 && L.ratio < 1.15, 'ratio ' + L.ratio); assert.equal(chargeData().lvl, 0, chargeData().why.join(' | '));
  // 4. vraie hausse : deux fois plus cette semaine → signalée
  st.sessions = reg(42).concat([0, 2, 4].map(d => mk(d, 90, 8))); save(); L = loadStats(); assert.ok(L.ratio > 1.5, 'ratio ' + L.ratio); assert.ok(chargeData().lvl >= 1);
  // 5. séance datée dans le futur : ignorée
  st.sessions = reg(42).concat([mk(-2, 300, 10)]); save(); assert.ok(loadStats().ratio < 1.15);
  st.sessions = sv.s; st.pain = sv.pain; save();
});
await t('v18.4 premium : semaine réécrite, projections, objectifs, saison, contrôle de passage', () => {
  const st = S(), sv = JSON.parse(JSON.stringify({ s: st.sessions, prog: st.prog, ready: st.ready, pain: st.pain, ev: st.event, se: st.season, obj: st.objectifs })); st.pain = {}; st.ready = {};
  const d = n => ymd(new Date(Date.now() - n * 864e5)), p = PROGRAMS.find(x => x.id === 'hb'), all = progSessions(p).map((s, i) => ({ ...s, key: s.key || String(i) }));
  const mkS = (ago, k, rpe, ok = true) => ({ id: 'P' + ago + k, date: d(ago), ts: Date.now() - ago * 864e5, sport: 'muscu', nom: all[k].nom, prog: 'hb', dur: 60, rpe, items: [{ mv: 'squat', target: 8, sets: [1, 2, 3, 4].map(() => ({ reps: ok ? 8 : 5, kg: 80, done: ok })) }] });
  // semaine 1 faite entièrement, effort très élevé et séries ratées → semaine 2 allégée
  st.prog = { id: 'hb', start: d(8), done: all.slice(0, 4).map(x => x.key) }; st.sessions = [0, 1, 2, 3].map((k, i) => mkS(7 - i * 2, k, 9.5, i < 2)); save();
  let A = weekReview(); assert.equal(A.mode, 'allege', JSON.stringify(A)); assert.ok(A.why.length);
  const items = [{ mv: 'squat', sets: [1, 2, 3].map(() => ({ reps: 8, kg: 100 })) }]; applyWeekAdj(items); assert.equal(items[0].sets.length, 2); assert.equal(items[0].sets[0].kg, roundStep('squat', 90));
  // tout réussi, effort 6 → renforcée
  st.prog = { id: 'hb', start: d(8), done: all.slice(0, 4).map(x => x.key) }; st.sessions = [0, 1, 2, 3].map((k, i) => mkS(7 - i * 2, k, 6)); save(); assert.equal(weekReview().mode, 'pousse');
  // une seule séance sur 4 → reprise
  st.prog = { id: 'hb', start: d(8), done: all.slice(0, 4).map(x => x.key) }; st.sessions = [mkS(6, 0, 7)]; save(); assert.equal(weekReview().mode, 'reprise');
  // retard sur le calendrier
  st.prog = { id: 'hb', start: d(22), done: [all[0].key] }; st.sessions = [mkS(21, 0, 7)]; save(); assert.ok(progBehind(progPlan()) >= 2);
  // projections : progression régulière → date ; stagnation → bloqué
  st.prog = null; st.objectifs = []; st.sessions = [0, 1, 2, 3, 4, 5].map(i => ({ id: 'R' + i, date: d(42 - i * 7), sport: 'muscu', items: [{ mv: 'squat', sets: [{ reps: 5, kg: 80 + i * 2.5, done: true }] }] })); save();
  let pr = projOf('squat'); assert.ok(pr && pr.wk > 2 && pr.wk < 3.5 && pr.days > 0 && !pr.stuck, JSON.stringify(pr));
  st.sessions = [0, 1, 2, 3, 4, 5].map(i => ({ id: 'F' + i, date: d(42 - i * 7), sport: 'muscu', items: [{ mv: 'squat', sets: [{ reps: 5, kg: 90, done: true }] }] })); save(); pr = projOf('squat'); assert.ok(!pr.stuck && pr.up, 'tout réussi à la même charge = il faut augmenter, pas un plateau');
  st.sessions = [0, 1, 2, 3, 4, 5].map(i => ({ id: 'G' + i, date: d(42 - i * 7), sport: 'muscu', items: [{ mv: 'squat', sets: [{ reps: i % 2 ? 4 : 5, kg: i % 2 ? 92.5 : 90, done: true }] }] })); save(); assert.ok(projOf('squat').stuck, 'vrai plateau');
  // objectif concours : écart par épreuve (plus bas = mieux pour le temps, plus haut = mieux pour le palier)
  st.event = { nom: 'SPP', date: ymd(new Date(Date.now() + 60 * 864e5)), type: 'concours', since: today(), ep: CONC.spp.ep.map(([k, ic0, n, u, b]) => ({ k, ic: ic0, n, u, b, target: { nat: 50, ppa: 90, luc: 9 }[k] })), tests: [{ date: today(), r: { nat: 48, ppa: 95, luc: 9.5 } }] }; save();
  const G = objGap(st.event); assert.deepEqual(G.map(x => x.ok), [true, false, true]); assert.ok(objTests(st.event).length >= 2); assert.ok(objCard().includes('Parcours'));
  // saison : match le samedi → la séance du programme n'est jamais proposée la veille, le jour ni le lendemain
  const wdT = (new Date().getDay() + 6) % 7; st.season = { phase: 'saison', wd: [(wdT + 1) % 7], dates: [] }; st.prog = { id: 'hb', start: d(1), done: [] }; st.sessions = []; save();
  assert.equal(matchCtx(), 'veille'); const P2 = progPlan(); assert.ok(!['match', 'veille', 'lendemain'].includes(matchCtx(P2.next)), P2.next); assert.equal(P2.st, 'repos');
  const it2 = [{ mv: 'squat', sets: [1, 2, 3].map(() => ({ reps: 5, kg: 100 })) }]; applySeason(it2); assert.equal(it2[0].sets.length, 2);
  { const DP = dayPlan(30); assert.ok(DP.s.sport !== 'muscu' || DP.why.some(w => /Veille/.test(w)), 'dayPlan ' + JSON.stringify(DP.why)); }
  st.season = null; save();
  // rééducation : contrôle de passage exigé au changement de phase
  const rp = PROGRAMS.find(x => /^reh_/.test(x.id)), ra = progSessions(rp), ph1 = ra.findIndex(s => (s.phase || 0) === 1);
  st.prog = { id: rp.id, start: d(30), done: ra.slice(0, ph1).map(s => s.key) }; save(); assert.equal(rehPhaseInfo().need, true, 'reh ' + JSON.stringify({ ...rehPhaseInfo(), p: 0, nx: 0 }));
  st.prog.gates = [{ ph: 1, ok: true }]; save(); assert.equal(rehPhaseInfo().need, false);
  Object.assign(st, { sessions: sv.s, prog: sv.prog, ready: sv.ready, pain: sv.pain, event: sv.ev, season: sv.se, objectifs: sv.obj }); save();
});
await t('v18.6 audit : records stables, test vide, FC max unique, programme restauré', () => {
  const st = S(), sv = { s: st.sessions, perf: st.perf, prog: st.prog }, d = n => ymd(new Date(Date.now() - n * 864e5));
  st.sessions = [80, 85, 90].map((kg, i) => ({ id: 'A' + i, date: d(60 - i * 20), ts: Date.now() - (60 - i * 20) * 864e5, sport: 'muscu', items: [{ mv: 'squat', sets: [{ reps: 5, kg, done: true }] }] })); save();
  assert.ok(sessStats(st.sessions[1]).prs.length > 0, 'le record du 85 kg reste un record même après le 90 kg');
  assert.ok(testResultHTML({ scores: {} }).includes('Aucun test'));
  st.perf = { fcmax: 195 }; save(); assert.equal(hrMax(), 195); assert.equal(perf().fcmax, 195);
  st.prog = { id: 'id-inexistant', start: today(), done: [] }; save(); assert.doesNotThrow(() => progRaw()); assert.equal(S().prog, null);
  st.sessions = sv.s; st.perf = sv.perf; st.prog = sv.prog; save();
});
await t('v18.9 statistiques anonymes : rien de personnel, Strava exclu, identifiant mensuel', () => {
  const st = S(), sv = { s: st.sessions, c: st.consent, ids: st.statsIds };
  st.sessions = [{ id: 'a', date: today(), sport: 'muscu', nom: 'Séance secrète', notes: 'mal au dos', dur: 50, rpe: 7, items: [{ mv: 'squat', target: 8, sets: [{ reps: 8, kg: 80, done: true, feel: 'j' }, { reps: 5, kg: 80, done: true }] }] },
    { id: 'b', date: today(), sport: 'course', dur: 40, ext: { src: 'strava' }, dist: 8 }]; save();
  const R = statsReport(), J = JSON.stringify(R);
  assert.equal(R.n, 1, 'Strava exclu'); assert.equal(R.failPct, 50); assert.equal(R.feel.j, 1);
  for (const x of ['secrète', 'mal au dos', today(), '80']) assert.ok(!J.includes(x), 'ne contient pas ' + x);
  const a = statsId(); assert.ok(/^[a-f0-9]{16}$/.test(a.id)); assert.equal(statsId().id, a.id, 'même id dans le mois');
  assert.equal(statsOn(), !!(st.consent || {}).stats);
  st.sessions = sv.s; st.consent = sv.c; st.statsIds = sv.ids; save();
});
await t('v31.0 blessures : chaque blessure a la bonne rééducation, aucun exercice déconseillé, délais et contrôle de passage', () => {
  const s0 = JSON.parse(JSON.stringify(S())), mo = n => { const d = new Date(); d.setMonth(d.getMonth() - n, 1); return ymd(d).slice(0, 7); }, set = (inj, m, status = 'gene') => { const i = INJ[inj]; S().health = { done: true, conds: {}, items: [{ zone: i.z, type: i.t, inj, status, date: mo(m) }] }; return S().health.items[0]; };
  const nom = mv => { const m = mvById(mv) || {}; return `${m.n || ''} ${m.mu || ''} ${m.en || ''}`.toLowerCase(); };
  try {
    Object.assign(S(), { sessions: [], tests: [], pain: {}, prog: null, prog2: null, reprise: null }); S().profile.mat = ['salle']; S().profile.poids = 80;
    // 1. la bonne rééducation
    Object.entries({ lca: 'reh_lca', menisque_suture: 'reh_menisque', prothese_genou: 'reh_protgenou', prothese_hanche: 'reh_prothanche', rupture_achille: 'reh_rupture', achille: 'reh_achille', fasciite: 'reh_talon', ischio: 'reh_ischio', pubalgie: 'reh_adducteurs', fessier: 'reh_hanche', rupture_coiffe: 'reh_coiffe', coiffe: 'reh_epaule' }).forEach(([i, p]) => assert.equal(rehFor(set(i, 3)), p, i));
    assert.equal(rehFor({ zone: 'genou', type: 'operation' }), null, 'opération du genou sans précision : on demande'); assert.ok(rehAsk({ zone: 'genou', type: 'operation', status: 'reeduc', date: mo(2) })); assert.equal(rehFor({ zone: 'jambe', type: 'operation' }), 'reh_fracjambe'); assert.equal(rehFor({ zone: 'jambe', type: 'dechirure' }), 'reh_achille');
    // 2. tous les programmes ordinaires, pour chaque blessure : rien de déconseillé, pas de course si elle est interdite
    const P = PROGRAMS.filter(p => !p.reh && p.id !== 'coachp'); let n = 0;
    Object.keys(INJ).forEach((id, k) => { set(id, 1, 'reeduc'); P.filter((_, j) => j % 3 === k % 3).forEach(p => (p.seances && p.seances.length ? p.seances : (p.weeks || [])[0] || []).forEach(s => { const g = guardSession(s, { src: { type: 'prog' } }); n++; (g.items || []).forEach(it => assert.ok(it.soin || !INJ[id].av.test(nom(it.mv)), `${id} : ${it.mv}`)); assert.ok(!(INJ[id].run && g.sport === 'course'), id + ' course'); })); }); assert.ok(n > 3000);
    // 3. opérations : ni saut, ni course, ni flexion profonde dans la rééducation
    ['reh_rupture', 'reh_menisque', 'reh_protgenou', 'reh_prothanche', 'reh_coiffe'].forEach(id => PROGRAMS.find(p => p.id === id).weeks.flat().forEach(s => { assert.notEqual(s.sport, 'course'); (s.items || []).forEach(it => assert.ok(!/saut|jump|skipping|pistol|bulgare|cosaque|à genoux/.test(nom(it.mv)), id + ' ' + it.mv)); }));
    assert.ok(!PROGRAMS.find(p => p.id === 'reh_rupture').weeks.flat().some(s => (s.items || []).some(it => /étirement/i.test((mvById(it.mv) || {}).n))), 'pas d’étirement du mollet');
    // 4. délais : rien d’ajouté trop tôt, alerte au lancement, protection durable d’une prothèse
    set('rupture_achille', 1, 'reeduc'); assert.equal(careSoins().length, 0); assert.ok(rehEarly('reh_rupture')); set('rupture_achille', 5, 'reeduc'); assert.ok(careSoins().length && !rehEarly('reh_rupture'));
    assert.equal(hLevel(set('prothese_genou', 40, 'gueri')), 2); assert.ok(runBlock()); assert.equal(hLevel(set('lca', 40, 'gueri')), 0);
    set('commotion', 0, 'gene'); assert.ok(sportRisk('collectif') && sportRisk('combat') && sportRisk('ski'));
    // 5. contrôle de passage : temps minimal, dernière phase et accord du kiné
    const p = PROGRAMS.find(x => x.id === 'reh_lca'), all = progSessions(p), i2 = all.findIndex(s => s.phase === 2); set('lca', 5, 'reeduc');
    S().prog = { id: 'reh_lca', start: today(), done: all.slice(0, i2).map(s => s.key), v22: 1 }; let I = rehPhaseInfo(); assert.ok(I.last && I.op && I.early === 7, JSON.stringify([I.last, I.op, I.early])); S().prog.start = ymdAdd(today(), -50); assert.equal(rehPhaseInfo().early, 0);
    PROGRAMS.filter(x => x.reh).forEach(x => { if (!['reh_cesar', 'reh_coude', 'reh_poignet'].includes(x.id)) assert.ok(REH_DOC[x.id], x.id); assert.ok(REH_Z[x.reh], x.reh); });
  } finally { __ctx.S = s0; }
});
await t('v19.1 blessures : la rééducation n’est jamais vidée, la douleur garde la zone en mouvement, tendons dosés', () => {
  const s0 = JSON.parse(JSON.stringify(S())), mo = n => { const d = new Date(); d.setMonth(d.getMonth() - n); return ymd(d).slice(0, 7); };
  try {
    Object.assign(S(), { sessions: [], tests: [], pain: {} }); S().profile.mat = ['salle']; S().profile.poids = 80;
    // 1. tendinite d'Achille en rééducation : le mollet isométrique du programme reste (pas remplacé par des mountain climbers)
    S().health = { done: true, conds: {}, items: [{ zone: 'cheville', type: 'tendinite', inj: 'achille', status: 'reeduc', date: mo(1) }] }; S().prog = { id: 'reh_achille', start: today(), done: [] };
    let nx = nextProgSession(); assert.ok(nx.s.items.some(it => it.mv === 'molletiso'), JSON.stringify(nx.s.items.map(i => i.mv))); assert.ok(!nx.s.items.some(it => it.mv === 'climber'));
    // 2. tendinite d'épaule sans blessure précise : soins ajoutés quand même, pas de développé au-dessus de la tête
    S().health = { done: true, conds: {}, items: [{ zone: 'epaule', type: 'tendinite', status: 'gene', date: mo(2) }] }; S().prog = { id: 'hb', start: today(), done: [] };
    nx = nextProgSession(); assert.ok(nx.s.items.some(it => it.soin), 'soins'); assert.ok(!nx.s.items.some(it => /militaire|épaules|piquée/i.test(mvName(it))), JSON.stringify(nx.s.items.map(mvName)));
    // 3. tennis elbow : soins dosés comme un tendon (4 × 45 s isométrique, 3 × 15 lent) et pas de tractions pronation
    S().health = { done: true, conds: {}, items: [{ zone: 'coude', type: 'tendinite', inj: 'epicondylite', status: 'gene', date: mo(2) }] };
    nx = nextProgSession(); const so = nx.s.items.filter(it => it.soin); assert.ok(so.some(it => it.sec === 45 && it.sets === 4) && so.some(it => it.reps === 15 && it.tempo === '3-0-3-0'), JSON.stringify(so));
    assert.ok(!nx.s.items.some(it => it.mv === 'tractions'), 'tractions pronation retirées');
    // 4. douleur du jour 5/10 au coude : remplacements de même nature (jamais de la natation) + soins doux ; 8/10 : aucun soin ajouté
    S().health = { done: true, conds: {}, items: [] }; S().pain = { coude: { lvl: 5, since: today() } };
    nx = nextProgSession(); assert.ok(nx.s.items.every(it => (mvById(it.mv) || {}).s === 'muscu' || it.soin), JSON.stringify(nx.s.items.map(mvName))); assert.ok(nx.s.items.some(it => it.soin));
    S().pain = { coude: { lvl: 8, since: today() } }; nx = nextProgSession(); assert.ok(!nx.s.items.some(it => it.soin && /douleur/.test(it.soin)));
  } finally { __ctx.S = s0; }
});
await t('v19.2 audit : débutante sans matériel, durées et effort réels, nombres honnêtes', () => {
  const s0 = JSON.parse(JSON.stringify(S()));
  try {
    Object.assign(S(), { sessions: [], tests: [], pain: {} }); Object.assign(S().profile, { sexe: 'f', mat: ['aucun'], start: 'debut', obj: 'forme', poids: 60 }); S().health = { done: true, items: [], conds: {} };
    // aucun exercice sans le matériel, pas d'isométrie lourde, pas de burpees pour une débutante
    for (const id of ['maison', 'perte', 'remise', 'premiers']) { S().prog = { id, start: today(), done: [] }; const nx = nextProgSession();
      nx.s.items.forEach(it => { const m = mvById(it.mv); assert.ok(matOk(m), id + ' matériel : ' + m.n); assert.ok(!it.iso, id + ' iso lourde'); assert.ok(it.mv !== 'burpee' && it.mv !== 'molletisoL', id + ' : ' + m.n); }); }
    // « Reprise après bébé » pas recommandée juste parce qu'on est une femme
    assert.ok(!recommend().some(x => (x.p || x).id === 'postpartum'));
    // WOD du jour à la difficulté 1 pour une débutante
    assert.equal(wodOfDay().niv || 1, 1);
    // durée d'un WOD chronométré : le temps réel, jamais la durée prévue
    const w = WODS.find(x => x.dur >= 10); assert.equal(wodDur(w, { lv: 'deb' }, 8), 0.1, 'v20.0 : durée exacte, 8 s ≈ 0,1 min');
    // nombre de programmes annoncé = nombre réel
    const c = progCount(); assert.ok(c.gen > 10 && c.sp > 10 && c.reh === 20); assert.ok(c.gen + c.sp < PROGRAMS.filter(p => !p.reh).length + 1);
    // un circuit HIIT de 3 tours n'est pas un échauffement
    assert.ok(!isWarm({ mv: 'burpee', sets: 3, sec: 30, rest: 30 })); assert.ok(isWarm({ mv: 'jj', sets: 1, sec: 60, rest: 30 }));
  } finally { __ctx.S = s0; }
});
await t('v19.3 blessures partout : périostite + Achille + douleur 5/10 → séance du jour, programme, WOD, course, échauffement, séance en cours', () => {
  const s0 = JSON.parse(JSON.stringify(S())), mo = n => { const d = new Date(); d.setMonth(d.getMonth() - n); return ymd(d).slice(0, 7); }, L0 = typeof L !== 'undefined' ? L : null;
  const IMP = /saut|jump|burpee|corde|sprint|skipping|pogo|course|footing|bond/i;
  try {
    Object.assign(S(), { sessions: [], tests: [], templates: [] }); Object.assign(S().profile, { sexe: 'f', mat: ['aucun'], start: 'debut', poids: 60 });
    S().health = { done: today(), asked: 1, conds: {}, items: [{ zone: 'jambe', type: 'surmenage', inj: 'periostite', status: 'reeduc', date: mo(1) }, { zone: 'cheville', type: 'tendinite', inj: 'achille', status: 'gene', date: mo(6) }] };
    S().pain = { cheville: { lvl: 5, since: today() } };
    // programme conseillé : le bon programme périostite
    assert.equal(rehFor(S().health.items[0]), 'reh_tibia'); assert.ok(PROGRAMS.find(p => p.id === 'reh_tibia').weeks.length === 8);
    // séance du jour générée : aucun saut ni course, rien qui demande du matériel, soins présents
    S().prog = null; DAY.alt = 0; const D = dayPlan(30); assert.ok(D.s.items.every(it => !IMP.test(mvName(it)) && matOk(mvById(it.mv))), JSON.stringify(D.s.items.map(mvName))); assert.ok(D.s.items.some(it => it.soin), 'soins dans la séance du jour');
    // séance de programme classique : idem, après le garde-fou unique
    S().prog = { id: 'perte', start: today(), done: [] }; let g = guardSession(nextProgSession().s, { src: { type: 'prog' } });
    assert.ok(g.items.every(it => !IMP.test(mvName(it)) && it.mv !== 'jj' && matOk(mvById(it.mv))), JSON.stringify(g.items.map(mvName)));
    // séance de course → vélo
    g = guardSession({ sport: 'course', nom: 'Footing', items: null, blocks: [{ t: 'Corps', d: '30 min de course lente' }] }, {}); assert.equal(g.sport, 'velo');
    // WOD du jour : jamais un WOD à impact ; échauffement sans sauts
    assert.ok(!wodRisk(wodOfDay(), 'deb')); assert.ok(/sans sauter/.test(warmCardioTxt()));
    // séance type de l'utilisateur : rien de changé en douce, mais signalée
    g = guardSession({ sport: 'hiit', nom: 'Ma séance', items: [{ mv: 'burpee', sets: [{ sec: 30 }] }, { mv: 'pompe', sets: [{ reps: 10 }] }] }, {}); assert.equal(g.items[0].mv, 'burpee'); assert.ok(g.healthWarn && g.healthWarn.length);
    // rééducation : le programme n'est jamais vidé par la douleur 5/10
    S().prog = { id: 'reh_tibia', start: today(), done: [] }; H_SKIP = true; g = guardSession(nextProgSession().s, { src: { type: 'prog' } }); H_SKIP = false; assert.ok(g.items.some(it => it.mv === 'molletiso'));
    // douleur signalée PENDANT la séance : ce qui reste s'adapte, ce qui est fait est gardé
    S().pain = {}; S().prog = null; __ctx.S = S(); globalThis.renderLive = () => {}; globalThis.toast = () => {};
    L = { sport: 'muscu', nom: 'Test', start: Date.now() - 600000, items: [{ mv: 'squatjump', rest: 60, sets: [{ sec: 30, done: true }, { sec: 30, done: false }] }, { mv: 'pompe', rest: 60, sets: [{ reps: 10, done: false }] }] };
    S().pain = { cheville: { lvl: 5, since: today() } }; livePainAdapt();
    assert.ok(L.items.some(it => it.mv === 'squatjump' && it.sets.length === 1 && it.sets[0].done), 'série faite gardée');
    assert.ok(!L.items.some(it => it.mv === 'squatjump' && it.sets.some(z => !z.done)), 'plus de sauts à faire'); assert.ok(L.items.some(it => it.mv === 'pompe')); assert.ok(L.items.some(it => it.soin));
    // pause : le chrono s'arrête, la durée exclut la pause
    L.pause = 0; const t0 = liveMs(); livePause(); const p0 = liveMs(); assert.ok(L.pause && Math.abs(p0 - t0) < 50); L.pause -= 60000; L.start -= 60000; livePause(); assert.ok(Math.abs(liveMs() - p0) < 200, 'la minute de pause ne compte pas');
    // libellés au féminin
    assert.equal(NIV[1], 'Débutante'); assert.equal(WLV.deb, 'Débutante'); S().profile.sexe = 'h'; assert.equal(NIV[1], 'Débutant');
  } finally { L = L0; __ctx.S = s0; }
});
await t('v19.7 détente : 7 séances guidées, durées, textes répartis sur toute la durée, rien dans la charge', () => {
  assert.equal(ZEN.length, 7); ZEN.forEach(z => { assert.ok(z.dur.length >= 3, z.id); assert.ok(z.pat || ZEN_TXT[z.g], z.id); });
  const sc = ZEN.find(z => z.id === 'scan'), P = zenPlan(sc, 600); assert.equal(P[0][0], 0); assert.ok(P.at(-1)[0] > 480 && P.at(-1)[0] < 600, 'dernière consigne vers la fin');
  assert.ok(P.every((x, i) => !i || x[0] > P[i - 1][0]));
  const s0 = JSON.parse(JSON.stringify(S())); try { S().zen = [{ date: today(), id: 'coherence', min: 5 }]; assert.equal(zenWeek(), 5); assert.ok(!S().sessions.some(s => s.id === 'zen')); } finally { __ctx.S = s0; }
});
await t('v19.9 rappels de suivi : pesée hebdo, photo, retest 6 semaines, sauvegarde, plus tard et masquer', () => {
  const s0 = JSON.parse(JSON.stringify(S())), d = n => ymd(new Date(Date.now() - n * 864e5));
  try {
    Object.assign(S(), { sessions: Array.from({ length: 8 }, (_, i) => ({ id: 's' + i, date: d(i * 3 + 1), sport: 'muscu', dur: 50, items: [] })), tests: [{ date: d(50), ...scoreTest({ pompes: 20, squats: 30, gainage: 60, tractions: 3, course: 0 }) }], body: [{ date: d(9), poids: 80 }, { date: d(40), photo: 1 }], lastBackup: d(30), remOff: [], remSnooze: {} });
    const k = () => remItems().map(x => x.k); assert.ok(['poids', 'photo', 'test', 'save'].every(x => k().includes(x)), JSON.stringify(k()));
    S().body.push({ date: today(), poids: 79.5 }); assert.ok(!k().includes('poids'), 'pesée faite');
    S().remSnooze = { photo: ymd(new Date(Date.now() + 3 * 864e5)) }; assert.ok(!k().includes('photo'), 'plus tard'); S().remOff = ['save']; assert.ok(!k().includes('save'), 'masqué');
    S().tests = [{ date: d(10), ...scoreTest({ pompes: 20, squats: 30, gainage: 60, tractions: 3, course: 0 }) }]; assert.ok(!k().includes('test'), 'retest pas encore dû');
  } finally { __ctx.S = s0; }
});
await t('v20.0 vague 1 : débutant 20 min sûr, matériel, durées honnêtes, course en rééducation, échauffement, reprise du profil, stats sans santé', () => {
  const s0 = JSON.parse(JSON.stringify(S())), mv = id => LIB.find(m => m.id === id) || {};
  try {
    // 1. débutant : 20 min par défaut, rien au-dessus du niveau 1, ni fentes bulgares ni pompes piquées
    Object.assign(S(), { tests: [], pain: {}, health: { done: true, asked: 1, items: [], conds: [] }, prog: null, sessions: [] }); Object.assign(S().profile, { start: 'debut', mat: ['aucun'], obj: 'forme', min: 45 }); DAY.set = 0; DAY.alt = 0;
    assert.equal(dayMinDefault(), 20);
    for (let a = 0; a < 3; a++) { DAY.alt = a; const o = dayPlan(20), its = (o.s.items || []).filter(it => !it.soin && !isWarm(it));
      assert.ok(Math.abs(o.min - 20) <= 2, 'séance de 20 min tenue : ' + o.min);
      its.forEach(it => { assert.ok((mv(it.mv).niv || 1) <= 1, 'niveau 1 seulement : ' + it.mv); assert.ok(!/bulgare|pikepush/.test(it.mv), it.mv); assert.ok(matOk(mv(it.mv)) || it.matNote, 'matériel : ' + it.mv); }); }
    DAY.alt = 0;
    // 2. matériel : rééducation tibia sans élastique → alternative ou « matériel optionnel », jamais d’exercice impossible sans note
    S().prog = { id: 'reh_tibia', start: today(), done: [] }; H_SKIP = true; const g = guardSession(nextProgSession().s, { src: { type: 'prog' } }); H_SKIP = false;
    g.items.forEach(it => assert.ok(matOk(mv(it.mv)) || it.matNote, 'reh_tibia : ' + it.mv)); assert.ok(!g.items.some(it => it.mv === 'ankleband'));
    S().prog = null;
    // 3. durées : secondes sous 2 min, séance éclair hors compteurs
    assert.equal(hmin(16 / 60), '16 s'); assert.equal(hmin(65 / 60), '1 min 05 s'); assert.equal(exactDur(16), 0.3);
    const flash = miniTag({ sport: 'muscu', dur: exactDur(16), secR: 16, items: [{ mv: 'pompe', sets: [{ reps: 10, done: false }] }] }); assert.ok(flash.mini && !countable(flash));
    assert.ok(!countable(miniTag({ sport: 'muscu', dur: 1, secR: 60, items: [{ mv: 'pompe', sets: [{ reps: 10, done: true }] }] })), 'v22.2 : moins de 2 min ne compte jamais, comme affiché'); assert.ok(countable(miniTag({ sport: 'muscu', dur: 0, items: [{ mv: 'pompe', sets: [{ reps: 10, done: true }] }] })), 'durée inconnue mais travail fait : comptée');
    // 5. jambe en rééducation : pas de course par défaut, test sans impact, échauffement sans fentes ni pointes
    S().pain = { jambe: { lvl: 5, since: today() } }; assert.ok(runBlock()); assert.ok(testCardioFor() === 'marche' && /marche rapide/.test(testSkip(TESTS.find(t => t.cardio))), 'jambe à 5/10 : épreuve à passer');
    ['quadris', 'mollets'].forEach(k => assert.ok(!/fente|pointe/i.test(warmTxt(k)), warmTxt(k)));
    S().pain = {}; assert.ok(!runBlock());
    // 6. reprise du profil à la première étape non validée, consentement daté
    S().obDone = { 0: today(), 2: today() }; S().consent = { cgu: PRIV_V, cguAt: today() }; S().profile.prenom = 'Nat'; S().profile.start = 'debut'; assert.equal(obFirstTodo(), 1, 'étape 1 jamais validée');
    S().obDone = { 0: today(), 1: today(), 2: today(), 3: today() }; S().health.asked = 1; assert.equal(obFirstTodo(), 4); S().consent = {}; assert.equal(obFirstTodo(), 0, 'sans accord : on revient à l’étape 0');
    // stats anonymes : aucune donnée de santé
    S().pain = { genou: { lvl: 6, since: today() } }; S().prog = { id: 'reh_tibia', start: today(), done: [] }; const R = statsReport();
    assert.ok(!('painN' in R) && !('jb' in R)); assert.equal(R.prog, null); assert.ok(!/genou|reh_|douleur/.test(JSON.stringify(R)));
  } finally { __ctx.S = s0; DAY.alt = 0; }
});
await t('v20.1 vague 2 : chiffres réconciliés, accords, recos blessure, offre, textes légaux, simulation', () => {
  const s0 = JSON.parse(JSON.stringify(S()));
  try {
    // 7. une seule source : somme des familles = total ; WOD par catégorie = total ; pas de chiffre figé
    const C = catCount(), R = progFamRows(); assert.equal(R.reduce((a, r) => a + r[2].length, 0), C.prog); assert.equal(progCount().gen, C.prog);
    assert.equal(Object.keys(WOD_CAT).reduce((a, k) => a + WODS.filter(w => w.cat === k).length, 0), WODS.length, 'chaque WOD dans une catégorie');
    assert.equal(C.sp, PROGRAMS.filter(p => p.spec).length); assert.equal(C.ex, LIB.filter(m => !m.own).length);
    // 8. versions et langage
    CHANGELOG.forEach(c => assert.match(c[0], /^\d+\.\d+(\.\d+)?$/, 'version réelle : ' + c[0])); assert.equal(CHANGELOG[0][0], APP_VERSION);
    assert.equal(secTxt(1200), '20 min'); assert.equal(secTxt(45), '45 s'); assert.equal(secTxt(90), '1 min 30 s'); assert.equal(secTxt(3900), '1 h 05');
    S().profile.sexe = 'f'; assert.equal(fem('Débutant, Intermédiaire, Confirmé, Avancé.'), 'Débutante, Intermédiaire, Confirmée, Avancée.');
    S().profile.sexe = 'h'; assert.equal(lvTxt({ level: 1, levelTxt: 'Débutante' }), 'Débutant', 'libellé du test selon le profil actuel');
    // 9. blessure déclarée : la rééducation passe en premier
    S().health = { done: true, asked: 1, items: [{ id: 'h', zone: 'jambe', type: 'tendinite', date: today(), status: 'reeduc' }], conds: [] };
    const IR = injRecs(); assert.ok(IR.length && /^reh_/.test(IR[0].p.id), JSON.stringify(IR.map(x => x.p.id))); assert.ok(/avant les programmes généraux/.test(IR[0].why));
    // 10–11. offre honnête, sécurité gratuite, paiements fermés tant que les textes ne sont pas prêts
    assert.ok(typeof PREM_PRIX === 'undefined', 'aucun prix dans l’appli');
    assert.equal(repSide('fentes'), 'jambe'); assert.equal(repSide('bulgare'), 'jambe'); assert.equal(repSide('gainlat'), 'côté'); assert.equal(repSide('pompe'), null);
    assert.ok(/par jambe/.test(itPlan({ mv: 'fentes', sets: [{ reps: 10 }, { reps: 10 }] })));
    const LG = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    LEGAL_DOCS.forEach(([f, , v]) => assert.ok(LG(f).includes('Version ' + v), f + ' affiche sa version ' + v));
    if (PAY_OPEN) { assert.ok(fs.existsSync(new URL('../cgv.html', import.meta.url)), 'conditions de vente publiées'); ['mentions-legales.html', 'confidentialite.html', 'cgu.html'].forEach(f => assert.ok(!/non professionnel|projet personnel/i.test(LG(f)), f)); assert.ok(!/offert \(bêta\)/.test(PREM_TAG)); }
    // 3. totaux : une seule fonction, séances éclair exclues partout
    S().sessions = [{ id: 'm', date: today(), sport: 'muscu', dur: 0.3, mini: 1 }, { id: 'n', date: today(), sport: 'muscu', dur: 30 }]; save();
    const TT = sessTot(S().sessions); assert.equal(TT.n, 1); assert.equal(weekStats0(0).n, 1); const d = new Date(); assert.equal(monthTrack(d.getFullYear(), d.getMonth()).n, 1); assert.equal(bilan('semaine').n, 1);
    // 12. simulation : la boucle donne des distances justes
    const a = simAt(0), b = simAt(100); assert.ok(Math.abs(hav2([a.lat, a.lon], [b.lat, b.lon]) - 100) < 1);
  } finally { __ctx.S = s0; }
});
await t('v20.2 vague 3 : images lisibles et justes, nouveautés, objectif du mois expliqué', () => {
  const s0 = JSON.parse(JSON.stringify(S()));
  try {
    const ex = f => fs.existsSync(new URL('../img/' + f, import.meta.url));
    assert.equal(IMG.pompegenoux[0], 'svg', 'demi-pompe : sa propre image'); assert.ok(ex('pompegenoux-0.svg') && ex('pompegenoux-1.svg') && ex('heelwalk-0.svg'));
    Object.keys(IMG_BR).forEach(k => assert.ok(ex(k + '-0.webp'), 'photo éclaircie inconnue : ' + k));
    ['pompegenoux', 'pompemur', 'squatchaise', 'dipschaise', 'heelwalk', 'molletiso', 'pont', 'gainage', 'chatvache'].forEach(id => assert.ok(IMG[id], 'image de base : ' + id));
    assert.ok(/<ul/.test(clPoints('Un point ; deux points ; trois.')) && CHANGELOG[0][0] === APP_VERSION);
    S().profile.jours = 3; S().profile.since = '2020-01-01'; const d = new Date(), t0 = monthTrack(d.getFullYear(), d.getMonth()); assert.equal(t0.goal, Math.round(3 * t0.nd / 7));
  } finally { __ctx.S = s0; }
});
await t('v22.3 Démarrer : 4 actions puis Plus, aucune fonction perdue, libellé accessible au nombre réel', () => {
  const s0 = JSON.parse(JSON.stringify(S())), run = a => a[a.length - 1].split(';')[0];
  assert.deepEqual([...START4.map(a => a[1])], ['Séance du jour', 'Séance libre', 'GPS', 'Noter']); assert.equal(startLab(), 'Démarrer : 4 actions, et le reste dans Plus');
  assert.deepEqual([...STARTP.map(a => a[1])], ['WOD', 'Test', 'Chrono', 'Planifier', 'Programme', 'Exercice', 'Sport', 'Rééducation', 'Outils', 'Défi']);
  [...START4, ...STARTP].forEach(a => { const c = run(a); assert.ok(/^(go\(|SOCT)/.test(c) || typeof window[c.replace(/\(.*$/, '')] === 'function', a[1]); });
  ['vSante', 'sportsTab', 'trSea', 'suTop', 'moiGo', 'legalSheet', 'pushSection', 'syncSection'].forEach(f => assert.equal(typeof window[f], 'function', f));
  assert.ok(['reh_tibia', 'reh_achille'].every(id => PROGRAMS.some(p => p.id === id)));
  try { // les outils restent tous là, dans les deux modes ; le chrono a une seule porte
    const rest = () => ['mes', 'calc', 'gps'].map(k => TR_SUB[k][1]()).join('') + trFam('endu') + csLib(), n = h => (h.match(/class="cs /g) || []).length; S().easy = false; const A = trSea(); S().easy = true; const B = trSea(); assert.equal(n(A), n(B)); assert.ok(/zenSheet/.test(B.split('Pour aller plus loin')[0]) && /ivSheet/.test(B.split('Pour aller plus loin')[1]) && !/quickTimer/.test(A + B));
    for (const f of ['startPicker()', 'createSession()', "go('wods')", 'vaOpen()', 'bkBuilder()', 'triPlanForm()', 'rtPick()', 'offSheet()', 'vocSheet(', 'gmSheet(', 'plateCalc()', "go('charges')", 'openCoach()', 'knownStats()', 'ivSheet()', 'guideSheet()', 'zenSheet()', 'abdosSheet()', "sport:'ergo'", "{s:'mob'}"]) [A, B].forEach(x => assert.ok((x + rest()).includes(f), f));
    // v36.0 : chaque programme est dans une famille, une seule fois ; chaque sport est sur la page Mon sport
    const G = csProg(), all = Object.values(G).flatMap(g => g.L.map(p => p.id)), ids = progFamRows().flatMap(r => r[2].map(p => p.id)); assert.equal(new Set(all).size, all.length); assert.deepEqual([...all].sort(), [...ids].sort()); assert.equal(Object.values(G).flatMap(g => g[2].filter(x => x[0] === 'Créés pour toi')).flatMap(x => x[1].filter(p => !/^(pb|auto|custom)/.test(p.id)).map(p => p.id)).join(), '', 'programme sans famille');
    const sp = sportsTab(); Object.keys(SPEC).forEach(k => assert.ok(sp.includes(`openSpec('${k}')`), k)); [trProg(), sp, A, B, rest(), suTop(true)].forEach(h => (h.match(/objets\/([a-z]+)\.webp/g) || []).forEach(o => assert.ok(fs.existsSync(new URL('../' + o, import.meta.url)), o)));
  } finally { __ctx.S = s0; }
});
await t('v22.3 mode débutant : amis, défis et badges attendent la première séance ou la fin de la première semaine', () => {
  const s0 = JSON.parse(JSON.stringify(S())); try {
    S().easy = true; S().sessions = []; S().social = {}; delete S().myCoach; delete S().coach; delete S().socShow; S().profile.since = today(); assert.equal(socHid(), true);
    S().profile.since = ymd(new Date(Date.now() - 8 * 864e5)); assert.equal(socHid(), false, 'première semaine passée'); S().profile.since = today();
    S().sessions = [{ id: 'a', date: today(), sport: 'muscu', dur: 20 }]; assert.equal(socHid(), false, 'première séance faite'); S().sessions = [{ id: 'a', date: today(), sport: 'muscu', dur: 1, secR: 60, mini: 1 }]; assert.equal(socHid(), true, 'une séance de moins de 2 min ne compte pas'); S().sessions = [];
    S().myCoach = { n: 'x' }; assert.equal(socHid(), false, 'un coach : jamais masqué'); delete S().myCoach; S().easy = false; assert.equal(socHid(), false);
  } finally { __ctx.S = s0; }
});
await t('v22.3 doublons : une porte par fonction, coach nommé partout pareil, premium sans promesse', () => {
  const src = fs.readdirSync(new URL('../src/fonctions/', import.meta.url)).map(f => fs.readFileSync(new URL('../src/fonctions/' + f, import.meta.url), 'utf8')).join('\n');
  assert.ok(!/Je suis coach|Mon coach me suit|Suivi › Amis|Notifications et rappels\)/.test(src)); const F = searchHits('coach').filter(r => r.d === 'Fonction').map(r => r.n); assert.deepEqual(F.slice(0, 2), ['Mon coach', 'Espace coach'], F.join()); assert.ok(!F.includes('Bilan PDF'));
  assert.ok(!/réécrit|rojection|kiné'/.test(premOffer.toString()) && /Gratuit pendant la bêta, aucun paiement demandé/.test(premOffer.toString())); assert.equal(PREM_TAG, '');
  assert.ok(!/srvU/.test(pushSection() + syncSection())); assert.ok(/data-set/.test(rpeField('x', 'E', 6)) && !/type="range"/.test(rpeField('x'))); assert.ok(!/bugReport/.test(versionFooter()));
});
await t('v22.3 WOD du jour : jamais à risque, quel que soit le jour de l’année', () => {
  const s0 = JSON.parse(JSON.stringify(S())), n0 = Date.now; try { S().health = { done: today(), items: [{ id: 'h', zone: 'genou', type: 'ligament', date: ymd(new Date(n0() - 100 * 864e5)).slice(0, 7), status: 'gene' }], conds: {} };
    ['aucun', 'halteres', 'salle'].forEach(m => { S().profile.mat = [m]; for (let k = 0; k < 160; k++) { Date.now = () => n0() + k * 864e5; const w = wodOfDay(); assert.ok(!wodRisk(w, 'deb'), `${m}, jour ${k} : ${w.n}`); } });
  } finally { Date.now = n0; __ctx.S = s0; }
});
await t('v22.4 recherche : « planning » trouve le planning, « test » sans bruit, Cooper et Ruffier trouvables', () => {
  const H = q => searchHits(q), N = q => H(q).map(r => r.n); assert.equal(N('planning')[0], 'Planifier ma semaine'); assert.ok(N('planif').includes('Planifier ma semaine'));
  const T = H('test'); assert.ok(T.some(r => r.n === 'Test de capacités') && T.every(r => /test/i.test(r.n) || r.d === 'Fonction'), N('test').join(' | ')); assert.ok(!/ootball|rail|oxe/.test(N('test').join()));
  ['cooper', 'Ruffier'].forEach(q => assert.ok(N(q).some(n => /Cooper, Ruffier/.test(n)), q)); ['pompe', 'squat', 'murph', 'marathon', 'dev couche', 'coach', 'strava', 'achille', 'velo'].forEach(q => assert.ok(H(q).length, q + ' trouve quelque chose'));
});
await t('v22.4 profil : reprise à la bonne étape, réponses et accord gardés', () => {
  const s0 = JSON.parse(JSON.stringify(S())); try {
    delete S().obDone; S().consent = { cgu: PRIV_V, cguAt: today() }; S().health = { items: [], conds: {} }; Object.assign(S().profile, { prenom: 'Nat', start: 'debut', obj: 'forme', jours: 3 }); assert.equal(obFirstTodo(), 3, 'ancien profil : seule la santé reste');
    S().obDone = { 0: today() }; S().profile.start = ''; assert.equal(obFirstTodo(), 1); S().obDone = {}; Object.assign(S().profile, { prenom: '', start: '', obj: '', jours: '' }); assert.equal(obFirstTodo(), 0);
  } finally { __ctx.S = s0; }
});
await t('v25.0 règles par sport : les 26 sports, un contexte juste autour de chaque date', () => {
  assert.deepEqual(Object.keys(SPR).sort(), Object.keys(SPEC).sort()); Object.keys(SPEC).forEach(k => { const R = evRule(k); assert.ok(R.g && R.pre >= 1 && R.post >= 1, k); (R.g.k || []).forEach(m => assert.ok(ZN[m], m)); assert.ok(evRuleLines(k).length >= 3 && !/undefined|\[object/.test(cRuleHtml(k)), k); if (k !== 'tir') assert.ok(evZones(k).length, 'zones ' + k); });
  const st = S(), sv = [st.season, st.myCoach]; delete st.myCoach; const at = (sp, n, ds = 1) => { st.season = { sport: sp, phase: 'saison', wd: ds ? [] : [evDow(ymdAdd(today(), n))], dates: ds ? [ymdAdd(today(), n)] : [] }; return matchCtx(); };
  assert.deepEqual([0, 1, -1, 2, -2, 4].map(n => at('hand', n)), ['match', 'veille', 'lendemain', 'j2', null, null]); assert.equal(at('rugby', -2), 'p2'); assert.equal(at('tir', 2), null, 'tir : seule la veille compte'); assert.equal(at('trail', 5), 'sem'); assert.equal(at('trail', 4, 0), null, 'jour habituel : pas de dernière semaine allégée');
  // les muscles allégés dépendent du sport
  const run = (sp, n) => { at(sp, n); const I = ['squat', 'dc', 'dm', 'tractions'].map(mv => ({ mv, sets: Array.from({ length: 4 }, () => ({ reps: 8, kg: 60 })) })); applySeason(I); return I.map(it => (it.sets[0].kg < 60 ? '-' : '=') + it.sets.length).join(' '); };
  assert.equal(run('foot', 2), '-3 =4 =4 =4'); assert.equal(run('hand', 2), '-3 =4 -3 =4'); assert.equal(run('escalade', 2), '=4 -3 -3 -3'); assert.equal(run('judo', 2), '-3 -3 -3 -3'); assert.equal(run('trail', 6), '=3 =3 =3 =3'); assert.equal(run('foot', -1), '=4 =4 =4 =4');
  at('foot', 2); const co = [{ mv: 'squat', cp: 1, sets: [{ kg: 60 }, { kg: 60 }, { kg: 60 }] }]; applySeason(co); assert.deepEqual([co[0].sets.length, co[0].sets[0].kg], [3, 60], 'séance du coach intacte');
  at('rugby', -1); assert.ok(/Choc à la tête/.test(MC_TXT.lendemain[2])); at('volley', -1); assert.ok(!/Choc/.test(MC_TXT.lendemain[2])); at('trail', 0); assert.ok(/avant la course/.test(MC_TXT.match[2])); [st.season, st.myCoach] = sv;
});
await t('v25.0 calendrier du coach : s’ajoute à celui du joueur, absences, nettoyage, planning', () => {
  const st = S(), sv = JSON.parse(JSON.stringify([st.season || null, st.myCoach || null, st.prog || null, st.sessions, st.pain || {}, st.coach || null])), D = n => ymdAdd(today(), n); st.season = { sport: 'foot', phase: 'saison', wd: [], dates: [D(9)] }; st.pain = {};
  st.myCoach = { id: 'ABCDEFGH', n: 'Marc', share: {}, seaOn: 1, sea: { t: 5, L: [{ n: 'Seniors', sp: 'hand', phase: 'saison', wd: [], skip: [], dates: [{ d: D(3), x: 'Brest' }, { d: D(0), x: '' }] }] } };
  assert.ok(isMatch(D(3)) && isMatch(D(9)) && isMatch(D(0))); st.myCoach.seaAbs = [D(0)]; assert.ok(!isMatch(D(0)), 'absent : ce jour ne compte plus'); assert.deepEqual(coachPayload().cal, { t: 5, abs: [D(0)] }); assert.equal(st.season.dates.length, 1, 'son calendrier n’est pas touché');
  st.sessions = []; st.prog = { id: 'fb', start: today(), done: [], v22: 1 }; const all = [0, 1].flatMap(o => weekPlan(o).items.map(i => i.date)); assert.ok(all.every(d => !evBusy(d)), all.join()); assert.ok([...plannedMap().keys()].every(d => !evBusy(d)));
  st.myCoach.sea.L[0].phase = 'treve'; assert.ok(!isMatch(D(3))); delete st.myCoach.seaOn; st.myCoach.sea.L[0].phase = 'saison'; assert.ok(!isMatch(D(3)), 'pas suivi : aucun effet');
  const c = seaClean({ t: '7', L: [{ n: '<b>x</b>'.repeat(9), sp: '__proto__', phase: 'zz', wd: [1, 1, 9, 'a', 0], skip: ['x'], dates: [{ d: '2026-13-45' }, { d: '2027-01-02', x: 'y'.repeat(99) }, null] }, null] }); assert.deepEqual([c.t, c.L.length, c.L[0].n.length, c.L[0].sp, c.L[0].phase, c.L[0].wd, c.L[0].skip, c.L[0].dates.length, c.L[0].dates[0].x.length], [7, 1, 30, '', 'saison', [0, 1], [], 1, 40]); assert.equal(seaClean('x'), null); assert.deepEqual(seaClean(c), c);
  [st.season, st.myCoach, st.prog, st.sessions, st.pain, st.coach] = sv; if (!st.myCoach) delete st.myCoach; if (!st.coach) delete st.coach; save();
});
await t('v25.0 groupes : version du calendrier, disponibilité, charge comparée à l’habitude', () => {
  const st = S(), sv = st.coach, D = n => ymdAdd(today(), n); st.coach = { space: { id: 'A', k: 'B', n: 'Marc' }, grp: [{ id: 'g1', n: 'Seniors', sp: 'hand', m: ['a', 'b'], cal: { phase: 'saison', wd: [5], skip: [], dates: [{ d: D(4), x: '' }] } }, { id: 'g2', n: 'Gardiens', sp: 'hand', m: ['a'] }] };
  const x = seaFor('a'); assert.equal(x.L.length, 1); assert.equal(seaFor('z'), null); seaMark('a', x); assert.equal(seaFor('a').t, x.t, 'inchangé : même version'); cGrp('g1').cal.dates[0].x = 'Brest'; assert.ok(seaFor('a').t > x.t); cGrpForget('a'); assert.ok(!cGrp('g1').m.includes('a') && !st.coach.seaT.a); st.coach.seaT.b = { t: 9, L: x.L }; cGrp('g1').m = []; assert.deepEqual(seaFor('b').L, [], 'sorti du groupe : calendrier retiré');
  const g = cGrp('g1'), s = (n, dur = 60, rpe = 5) => ({ d: D(-n), dur, rpe }), A = d => cAvail({ id: 'q' }, d, g).k, ok = { pain: [], sessions: [s(1)] };
  assert.equal(A(ok), 'ok'); assert.equal(A({ ...ok, pain: [{ z: 'Genou', lvl: 4 }] }), 'ada'); assert.equal(A({ ...ok, pain: [{ z: 'Genou', lvl: 2 }] }), 'ok'); assert.ok(/zone sensible/.test(cAvail({ id: 'q' }, { ...ok, pain: [{ z: 'Genou', lvl: 2 }] }, g).why[0])); assert.equal(A({ sessions: [s(1)] }), 'ask'); assert.equal(A({ pain: [], sessions: [s(12)] }), 'ask'); assert.equal(A(null), 'ask'); assert.equal(A({ ...ok, prog: { id: 'reh_genou' } }), 'ada'); assert.equal(A({ ...ok, cal: { abs: [today()] } }), 'abs');
  let l = cLoad({ sessions: [s(1), s(3), s(8), s(12), s(20), s(27)] }); assert.deepEqual([l.n, l.v, l.h, l.p], [2, 600, Math.round(1200 / 3), 50]); l = cLoad({ sessions: [s(1), s(9)] }); assert.equal(l.p, null, 'moins de 2 semaines de recul : pas de comparaison'); assert.equal(cLoad({}), null); assert.equal(cLoad({ sessions: [{ d: D(-1), dur: 60 }] }).v, 360);
  if (sv) st.coach = sv; else delete st.coach; save();
});
await t('v25.1 composeur : tous les modèles, matériel et douleurs respectés, placement dans la semaine', () => {
  const st = S(), sv = st.coach; st.coach = { space: { id: 'A', k: 'B', n: 'Marc' }, grp: [] }; const X = { nm: 'x', sp: '', mat: null, Z: [], lvl: 2, wd: [] };
  Object.values(CW_L).flat().concat(CW_M.mob.flatMap(m => m[2])).forEach(id => assert.ok(mvById(id), id));
  ['', ...Object.keys(SPEC)].forEach(sp => [null, ['aucun'], ['salle']].forEach(mat => [1, 3].forEach(lvl => Object.keys(CWT).forEach(ty => cwMods(ty, { ...X, sp }).forEach(([k]) => { const C = { ...X, sp, mat, lvl }, s = cwMake(ty, k, C), n = cwN(s); assert.ok(k === 'vide' ? !n : n >= 3, [sp, mat, lvl, ty, k, n].join()); assert.ok(k === 'vide' || cwMin(s) >= 5, [ty, k, cwMin(s)].join()); if (s.items) { assert.equal(new Set(s.items.map(i => i.mv)).size, n); s.items.forEach(it => assert.ok(cwOk(mvById(it.mv), C), [sp, mat, ty, it.mv].join())); } else s.blocks.forEach(b => assert.ok(!/undefined|NaN/.test(cwBTxt(b)))); })))));
  const G = cwMake('muscu', 'fbA', { ...X, Z: ['genou'] }); assert.ok(G.items.length >= 3 && G.items.every(it => !zoneHit(it.mv, ['genou'])));
  // placement : 7 séances au plus, dures écartées, rien le jour du match ni de dur la veille
  const mk = T => T.map(ty => cwMake(ty, '', X)), D = (T, wd = []) => cwLay(mk(T), { ...X, wd }).map(s => s && s.ty); for (let n = 1; n <= 7; n++) assert.equal(D(Array(n).fill('muscu')).filter(Boolean).length, n);
  const A = D(['muscu', 'muscu', 'muscu']), J = A.map((x, i) => x ? i : -1).filter(i => i >= 0); assert.ok(J.every((d, i) => !i || d - J[i - 1] > 1), A.join()); const B = D(['muscu', 'frac', 'renfo', 'mob'], [5]); assert.ok(!B[5] && !['muscu', 'frac'].includes(B[4]), B.join());
  // envoi : jours, contenu nettoyé, aller-retour
  cwGet('c:u').D = [mk(['muscu'])[0], null, mk(['course'])[0], null, null, null, null]; const p = cwPlan('c:u'); assert.deepEqual(p.seances.map(s => s.day), [0, 2]); assert.equal(p.freq, 2); assert.ok(p.seances[1].blocks[1].d.startsWith('30 min')); assert.deepEqual(coachPlanClean(JSON.parse(JSON.stringify(p))).seances, p.seances); cwFromPlan('c:v', p); assert.deepEqual(cwPlan('c:v').seances, p.seances, 'modifier un envoi redonne la même semaine');
  assert.equal(cwBTxt({ k: 'int', n: 6, e: 400, u: 'm', r: 90, i: 3 }), '6 × 400 m, récupération 1 min 30, dur mais régulier'); if (sv) st.coach = sv; else delete st.coach; save();
});
await t('v25.1 jours choisis par le coach : chaque séance reste sur son jour, une séance manquée ne décale rien', () => {
  const st = S(), sv = JSON.parse(JSON.stringify([st.prog || null, st.sessions, st.season || null, st.pain || {}, st.avail || {}, st.coachProg || null, st.myCoach || null])), n = evDow(today()), D = k => ymdAdd(today(), k), dy = k => (n + k + 70) % 7; st.season = null; st.pain = {}; st.avail = {}; delete st.myCoach;
  const I = [{ mv: 'squat', rest: 90, sets: [{ reps: 8 }] }]; const go1 = (ks, start, doneAt = []) => { st.sessions = doneAt.map(([k]) => ({ id: 'x' + k, date: D(k), prog: 'coachp', sport: 'muscu', nom: 'a', dur: 40 })); st.coachProg = { ...coachPlanClean({ nom: 'P', sem: 4, freq: ks.length, seances: ks.map(k => ({ nom: 'J' + dy(k), sport: 'muscu', day: dy(k), items: I })).sort((a, b) => a.day - b.day) }), from: 'M' }; coachProgInstall(); const p = PROGRAMS.find(x => x.id === 'coachp'), all = dayAll(p); st.prog = { id: 'coachp', start: D(start), v22: 1, done: doneAt.map(([k, w]) => all.find(s => s.day === dy(k) && s.week === w).key) }; return p; };
  go1([1, 3, 5], 0); assert.equal(nextProgSession().s.nom.slice(-2), 'J' + dy(1)); assert.equal(progPlan().next, D(1)); let W = [0, 1].flatMap(o => weekPlan(o).items); assert.ok(W.length >= 3 && W.every(i => i.s.day === evDow(i.date)), 'chaque séance à son jour'); assert.ok(ppSchedule(progPlan()).every(([d, s]) => s.day === evDow(d))); assert.ok([...plannedMap().keys()].every(d => [1, 3, 5].map(dy).includes(evDow(d))));
  go1([0, 2, 4], 0); assert.equal(progPlan().st, 'go'); assert.equal(progPlan().next, today()); st.season = { sport: 'foot', phase: 'saison', wd: [], dates: [D(0)] }; assert.equal(progPlan().next, D(2), 'jour de match : séance suivante'); st.season = null;
  go1([-1, 2, 4], -8, [[-8, 1]]); assert.equal(progPlan().next, today()); assert.equal(nextProgSession().s.day, dy(-1)); assert.ok(/hier/.test(progPlan().why), 'manquée hier : possible aujourd’hui');
  go1([-3, 0, 2], -10, [[-10, 1], [-7, 1], [-5, 1], [-3, 2]].filter(x => [-10, -7, -5, -3].includes(x[0]))); assert.equal(nextProgSession().s.day, dy(0)); assert.equal(nextProgSession().s.week, 2);
  go1([-2, 1], -9, [[-9 + 7, 2]]); nextProgSession(); assert.equal(st.prog.skip.length, 2, 'la semaine passée est close, rien ne s’accumule'); let k = 0; while (nextProgSession() && k < 40) { st.prog.done.push(nextProgSession().s.key); k++; } assert.ok(k <= 5 && !nextProgSession(), 'le programme se termine');
  [st.prog, st.sessions, st.season, st.pain, st.avail, st.coachProg, st.myCoach] = sv; if (!st.myCoach) delete st.myCoach; if (!st.coachProg) delete st.coachProg; const i = PROGRAMS.findIndex(x => x.id === 'coachp'); if (i >= 0 && !st.coachProg) PROGRAMS.splice(i, 1); save();
});
await t('v22.4 mots et nombres : saison selon le sport, 1 058 avec espace, nouveautés sans compteur', () => {
  assert.deepEqual(['trail', 'foot', 'boxe', 'tir', 'triathlon', 'tennis'].map(k => evW(k)[1]), ['courses', 'matchs', 'combats', 'compétitions', 'courses', 'matchs']); assert.equal(evW('inconnu')[0], 'match');
  assert.equal(nFr(1058), '1\u00a0058'); assert.equal(plFix('1\u202f058 exercices'), '1\u00a0058 exercices');
  const n = CHANGELOG.length; assert.ok(!new RegExp('\\b' + (n - 1) + '\\b|versions plus anciennes').test(changelogSheet.toString())); assert.equal((clOld(CHANGELOG.slice(1), 0).match(/<details/g) || []).length, 10);
  const dir = new URL('../src/', import.meta.url), all = ['fonctions', 'base', 'video'].flatMap(d => fs.readdirSync(new URL(d + '/', dir)).filter(x => /\.js$/.test(x) && !/^06-/.test(x)).map(x => fs.readFileSync(new URL(d + '/' + x, dir), 'utf8'))).join('\n'); assert.ok(!/Fais sur les genoux|Lances-en|🧑‍🏫/.test(all));
});
await t('v22.3 compteurs coach : 7 jours et moyenne par semaine comptés pareil', () => {
  const d = n => ymd(new Date(Date.now() - n * 864e5)), C = (...L) => cCount({ sessions: L.map(n => ({ d: d(n) })) });
  let k = C(0, 2, 4); assert.equal(k.n7, 3); assert.equal(k.avg, 3, 'client de 5 jours : la moyenne ne peut pas être plus basse que ses 7 jours'); k = C(1, 3, 8, 10, 15, 17, 22, 24, 40); assert.deepEqual([k.n7, k.n4, k.avg], [2, 8, 2]); assert.equal(C().avg, 0);
});
await t('v21.5 semaine standard : aucune réécriture appliquée', () => {
  const s0 = JSON.parse(JSON.stringify(S()));
  try { S().prog = { id: PROGRAMS.find(p => p.seances || p.weeks).id, start: today(), done: [], adj: { wk: 0, mode: 'allege', why: ['test'] }, wkStd: 1 }; const it = [{ mv: 'squat', sets: [{ reps: 5, kg: 100 }, { reps: 5, kg: 100 }, { reps: 5, kg: 100 }] }]; applyWeekAdj(it); assert.equal(it[0].sets.length, 3); assert.equal(it[0].sets[0].kg, 100); assert.ok(/Semaine standard/.test(wkModeHtml())); }
  finally { __ctx.S = s0; }
});
await t('v22.0 rythme des programmes : autant de séances que le programme en annonce, progression reprise au bon endroit', () => {
  const s0 = JSON.parse(JSON.stringify(S()));
  try {
    PROGRAMS.filter(p => (p.seances && !p.weeks) || p.reh).forEach(p => { const all = progSessions(p), n = Math.max(p.freq, (p.seances || []).length); for (let w = 1; w <= p.sem; w++) { const k = all.filter(s => s.week === w).length; assert.ok(p.reh ? k >= p.freq : k === n, `${p.id} semaine ${w} : ${k} au lieu de ${p.freq}`); } assert.equal(new Set(all.map(s => s.key)).size, all.length, 'clés uniques ' + p.id); });
    assert.equal(progSessions(PROGRAMS.find(p => p.id === 'reh_cheville')).length, 32);
    const F = progSessions(PROGRAMS.find(p => p.id === 'force')).slice(0, 6).map(s => /5 A/.test(s.nom) ? 'A' : 'B').join(''); assert.equal(F, 'ABABAB', 'les deux séances alternent');
    // reprise : 5 séances faites avec l’ancienne version (« semaine 6 ») = semaine 2 réelle, prévenue une fois
    S().sessions = []; S().prog = { id: 'reh_cheville', start: today(), done: ['0-0', '1-0', '2-0', '3-0', '4-0'] }; let nx = nextProgSession(); assert.equal(nx.s.week, 2); assert.equal(nx.done, 5); assert.deepEqual({ ...S().prog.note22 }, { was: 5, now: 2 });
    // force : semaines déjà passées closes, on ne revient pas en arrière
    S().prog = { id: 'force', start: today(), done: ['0-0', '0-1', '1-0', '1-1', '2-0'] }; nx = nextProgSession(); assert.equal(nx.s.key, '2-1'); assert.ok(S().prog.done.includes('0-2'));
    // rééducation : jamais de saut de semaine ; début différé respecté
    S().prog = { id: 'reh_cheville', start: '2025-01-01', done: [], v22: 1 }; assert.equal(progBehind(progPlan()), 0);
    const f = ymd(new Date(Date.now() + 5 * 864e5)); S().prog = { id: 'premiers', start: f, done: [], v22: 1 }; const P = progPlan(); assert.equal(P.wait, f); assert.equal(P.next, f); assert.ok(weekPlan(0).items.every(i => i.date >= f));
  } finally { __ctx.S = s0; }
});
await t('v22.0 nutrition : ni calories pendant la grossesse ou avant 18 ans, ni déficit si le poids est bas', () => {
  const s0 = JSON.parse(JSON.stringify(S())), P = () => S().profile;
  try {
    Object.assign(P(), { sexe: 'f', naissance: '1994-03-01', age: 32, taille: 168, poids: 70, obj: 'poids', jours: 3 }); S().health = { done: true, conds: {}, items: [] }; let N = nutPlan(); assert.ok(N.kcal < N.tdee * .9, 'cas normal inchangé');
    S().health.conds = { enceinte: true }; assert.equal(nutGuard(), 'enceinte'); assert.equal(nutPlan(), null); S().health.conds = {};
    P().naissance = ymd(new Date(Date.now() - 14 * 365.25 * 864e5)); assert.equal(nutGuard(), 'mineur'); assert.equal(nutPlan(), null); P().naissance = '1994-03-01';
    P().poids = 47; assert.equal(nutGuard(), 'maigre'); N = nutPlan(); assert.ok(N.kcal >= N.tdee - 10, 'maintien'); assert.ok(!/éficit/.test(N.tip));
  } finally { __ctx.S = s0; }
});
await t('v22.0 boutons : aucun retour à la ligne brut dans un onclick (le bouton ne ferait rien)', () => {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(new URL(e.name + '/', d)) : /\.js$/.test(e.name) ? [new URL(e.name, d)] : []);
  walk(new URL('../src/', import.meta.url)).forEach(f => (fs.readFileSync(f, 'utf8').match(/on(?:click|change|input)="[^"]*"/g) || []).forEach(x => assert.ok(!/(?<!\\)\\n/.test(x), f.pathname + ' : ' + x.slice(0, 90))));
});
await t('v22.0 accueil : la tuile articulations ouvre la bonne zone', () => {
  const s0 = JSON.parse(JSON.stringify(S())); try { S().health = { done: true, asked: 1, items: [], conds: {} }; assert.ok(!/jbSheet\(\)/.test(homeKpis())); } finally { __ctx.S = s0; }
});
await t('v22.0 grossesse, césarienne et autres profils santé : Santé, Moi et Suivi s’affichent', () => {
  const s0 = JSON.parse(JSON.stringify(S())); try {
    Object.keys(H_CONDS).forEach(c => { S().health = { done: true, asked: 1, items: [], conds: { [c]: true } }; S().pain = {}; assert.equal(typeof painNote(), 'string', c); });
    Object.keys(H_ZONES()).forEach(z => Object.keys(H_STATUS).forEach(st => Object.keys(H_TYPES).forEach(ty => { S().health = { done: true, asked: 1, items: [{ id: 'x', zone: z, type: ty, date: today().slice(0, 7), status: st }], conds: { enceinte: true } }; const h = painNote(); assert.ok(!/undefined/.test(h), z + ty); })));
  } finally { __ctx.S = s0; }
});
await t('v22.0 divers : score WOD reçu réduit à des nombres, Refaire une course, noms de zones, assiette retirée, rien de payant côté sécurité', () => {
  const w = WODS.find(x => x.type === 'time'), c = wodClean({ lv: '<b>x</b>', cap: 1, v: '<b>1</b>', sec: 'abc', extra: 1 }); assert.deepEqual({ ...c }, { lv: 'deb', cap: 1, sec: 0, v: 0, rounds: 0, reps: 0 });
  WODS.slice(0, 40).concat(w).forEach(x => assert.ok(!/</.test(wodRes(x, { cap: 1, v: '<b>1</b>', sec: '<b>', rounds: '<b>', reps: '<b>' })), x.id)); assert.ok(/12:05/.test(wodRes(w, { sec: 725, lv: 'rx' })));
  const T = toTemplate({ sport: 'course', nom: 'Footing', dur: 30, dist: 5 }, 'Footing'); assert.equal(T.items, null); assert.ok(T.blocks.length === 1 && /5,00 km/.test(T.blocks[0].d));
  [...JB_Z, ...Object.keys(ZONES)].forEach(z => assert.ok(JB_NOM_MIN[z], 'nom de zone : ' + z)); assert.equal(typeof plateStart, 'undefined');
  const src = fs.readFileSync(new URL('../src/fonctions/premium.js', import.meta.url), 'utf8'); assert.ok(!/Contrôle de passage \$\{PREM_TAG\}/.test(src));
});
await t('v22.1 : en tempo et sans tempo ne se mélangent pas (charge conseillée, records, courbes)', () => {
  const d = n => ymd(new Date(Date.now() - n * 864e5)), seq = (id, n, kg, tempo, tp) => ({ id, date: d(n), ts: 100 - n, sport: 'muscu', nom: 'x', dur: 40, items: [{ mv: 'squat', target: 8, rest: 90, ...(tempo ? { tempo } : {}), sets: [1, 2, 3].map(() => ({ reps: 8, kg, done: true, ...(tp != null ? { tp } : {}) })) }] });
  const S0 = S().sessions; S().sessions = [seq('a', 10, 80)];
  const a = suggest('squat', 8, false, '3-1-1-0'); assert.ok(a.kg < 80 && a.kg >= 70 && /sans tempo/.test(a.why), JSON.stringify(a));
  assert.ok(suggest('squat', 8, false, '').kg >= 80); assert.ok(suggest('squat', 8, false, '2-0-X-0').kg >= 80, 'un tempo rapide reste comparable');
  // la fois d’après, sans tempo à 90 kg : la charge en tempo ne bouge pas
  S().sessions = [seq('a', 10, 80), seq('b', 7, 75, '3-1-1-0', 1), seq('c', 3, 90, '3-1-1-0', 0)];
  const b = suggest('squat', 8, false, '3-1-1-0'); assert.ok(b.kg >= 75 && b.kg <= 80, JSON.stringify(b)); assert.ok(suggest('squat', 8, false, '').kg >= 90);
  assert.equal(itSlow(S().sessions[2].items[0]), false); assert.equal(mvMixed('squat'), true); assert.equal(mvHist('squat', true).length, 1); assert.equal(mvHist('squat', false).length, 2);
  assert.ok(bestE1('squat', true) < bestE1('squat')); assert.equal(setTUT({ tempo: '3-1-1-0' }, { reps: 8, tp: 0 }), 0); assert.equal(setTUT({ tempo: '3-1-1-0' }, { reps: 8 }), 40);
  // un record en tempo n’est pas annoncé face à une série sans tempo, ni l’inverse
  const s = seq('d', 0, 92.5, '3-1-1-0', 0); S().sessions.push(s); assert.ok(sessStats(s).prs.some(x => /1RM/.test(x) && !/en tempo/.test(x)));
  S().sessions.pop(); const e = seq('e', 0, 77.5, '3-1-1-0', 1); S().sessions.push(e); assert.ok(sessStats(e).prs.some(x => /en tempo : 1RM/.test(x)));
  S().sessions = S0;
});
await t('v22.1 : après une série, on passe à la suivante, même à une série sautée ; retrait d’une série', async () => {
  const K = L; L = { sport: 'muscu', items: [{ mv: 'squat', sets: [{ reps: 8 }, { reps: 8, done: true }, { reps: 8, done: true }] }, { mv: 'dc', sets: [{ reps: 8 }] }] };
  assert.deepEqual(nextSet(0, 2), [0, 0]); L.items[0].sets[0].done = true; assert.deepEqual(nextSet(0, 0), [1, 0]);
  assert.equal(liveShift(100, 800, { top: 500, bottom: 900 }, { top: 700, bottom: 750 }), 390, 'carte entière : placée sous l’en-tête');
  const y = liveShift(100, 800, { top: 200, bottom: 1500 }, { top: 1200, bottom: 1250 }); assert.ok(1200 - y > 100 && 1250 - y < 800, 'grande carte : la série reste visible');
  const L1 = L.items[0].sets.length, r = renderLive, sv = liveSaved; renderLive = () => {}; liveSaved = () => {}; await setDel(1, 0); assert.equal(L.items[1].sets.length, 1, 'jamais zéro série'); L.items[0].sets.push({ reps: 8 }); setDelLast(0); await 0; assert.equal(L.items[0].sets.length, L1); assert.ok(L.items[0].sets.every(z => z.done), 'la série non faite part en premier'); renderLive = r; liveSaved = sv; L = K;
});
await t('v22.1 : voix enregistrée : packs présents, annonces couvertes, rien ne passe par la voix du système', () => {
  for (const [k, f] of Object.entries(VX_FILES)) { const b = fs.readFileSync(new URL('../voix/' + f, import.meta.url)); vxIndex(k, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
  const all = (x, n) => { const p = vxPlan(x).filter(Boolean); assert.ok(p.length >= n, x + ' → ' + JSON.stringify(p)); return p; };
  assert.deepEqual(vxPlan('Série 2 sur 4. 8 répétitions à 62 virgule 5 kilos. En tempo.'), ['serie 2 sur 4', null, '8 repetitions', 'a 62', 'virgule 5 kilos', null, 'en tempo']);
  assert.deepEqual(vxPlan('à 125 kilos'), ['a 100', '25', 'kilos']); assert.deepEqual(vxPlan('Repos 1 minute 30'), ['repos', '1 minute', '30']); assert.deepEqual(vxPlan('C’est parti : Ma séance perso'), ['c est parti']);
  all('Développé couché. Série 1 sur 3. 45 secondes.', 3); all('Kilomètre 5. Temps 26 minutes 12. Allure moyenne 5 minutes 14 au kilomètre.', 8); all('Répétition 2 sur 8. 400 mètres, allure 4 minutes 30. Go !', 8);
  ZEN_TXT.calme.forEach(x => assert.ok(vxHas(x[0]), x[0])); WU_SAY.forEach(x => assert.ok(vxHas(x), x)); assert.ok(LIB.filter(m => !m.ext).every(m => vxHas(m.n)));
  const F = ORD.filter(f => !/voix\.js$/.test(f) && /speechSynthesis/.test(fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'))); assert.deepEqual(F, [], 'toute annonce passe par voix()');
});
await t('v22.2 : un seul cerveau blessure (profil de l’audit : cheville 5/10, périostite, Achille)', () => {
  const s0 = JSON.parse(JSON.stringify(S())), mo = n => { const d = new Date(); d.setMonth(d.getMonth() - n); return ymd(d).slice(0, 7); }, A0 = DAY.alt, W0 = { ...WLVL };
  const soins = s => s.items.filter(it => it.soin).map(it => it.mv).sort().join(), txt = h => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ');
  try {
    Object.assign(S(), { sessions: [], tests: [], templates: [], prog: null, ready: {}, reprise: null, easy: true }); Object.assign(S().profile, { sexe: 'f', mat: ['aucun'], start: 'debut', poids: 60, age: 30, obj: 'forme', min: 0, jours: 3, sports: [], pratique: [] });
    S().health = { done: today(), asked: 1, conds: {}, items: [{ zone: 'jambe', type: 'surmenage', inj: 'periostite', status: 'gene', date: mo(4) }, { zone: 'cheville', type: 'tendinite', inj: 'achille', status: 'gene', date: mo(6) }] };
    S().pain = { cheville: { lvl: 5, since: today() } };
    // mêmes soins partout, présents dans la liste quand ils sont annoncés, et la durée tenue
    for (const T of [15, 20, 30, 45, 60]) for (const a of [0, 1, 2]) { DAY.alt = a; const D = dayPlan(T); assert.equal(soins(D.s), 'alphabet,molletiso', T + ' min'); assert.ok(D.why.some(w => /Alphabet/.test(w)) && Math.abs(D.min - T) <= 2, T + ' → ' + D.min); assert.ok(!D.s.items.some(it => /epaule|rotext/.test(it.mv))); }
    DAY.alt = 0; assert.equal(itPlan({ mv: 'alphabet', sets: 2, reps: 1 }), '2 × A à Z par pied'); assert.equal(apSets({ mv: 'alphabet', sets: [{ reps: 1 }, { reps: 1 }] }), '2 × A à Z par pied');
    for (const id of ['pdcx', 'premiers', 'maison', 'hyrox', 'perte']) for (let k = 0; k < 2; k++) { const p = PROGRAMS.find(x => x.id === id), all = progSessions(p); S().prog = { id, start: today(), done: all.slice(0, k).map((s, i) => s.key || String(i)) }; const nx = nextProgSession().s; if (!nx.items) continue;
      assert.equal(soins(nx), 'alphabet,molletiso', id); assert.ok(!nx.items.some(it => ['isorotext', 'isoepaule', 'isowrist'].includes(it.mv)), id + ' : ' + nx.items.map(it => it.mv)); assert.ok(nx.items.every(it => !IMPACT_RE.test(mvName(it))), id);
      const g = guardSession(nx, { src: { type: 'prog' } }); assert.deepEqual(g.items.map(it => it.mv), nx.items.map(it => it.mv), 'aperçu = lancement'); if (id === 'pdcx') assert.ok(Math.abs(durOf(g, { src: { type: 'prog' } }) - 20) <= 2, 'Express 20 min = ' + durOf(g)); }
    S().prog = null;
    // aucun écran neutre pour la course, les sauts, le trail ; aucun feu vert
    ['course', 'hiit', 'collectif', 'raquette', 'combat'].forEach(k => assert.ok(/cheville/.test(sportRisk(k)), k)); ['velo', 'natation', 'muscu', 'mobilite'].forEach(k => assert.equal(sportRisk(k), '', k));
    assert.ok(/⚠️/.test(progRow(PROGRAMS.find(p => p.id === 'hyrox'))) && !/⚠️/.test(progRow(PROGRAMS.find(p => p.id === 'premiers'))), 'Hyrox signalé dans la liste'); for (const T of [15, 30, 60]) { const D = dayPlan(T); assert.ok(D.s.nom.endsWith(` · ${D.min} min`), D.s.nom); }
    ['trail', 'basket', 'foot', 'danse', 'sprint'].forEach(k => assert.ok(specRisk(k), k)); assert.equal(specRisk('tir'), '');
    assert.ok(readiness().score < 60 && !/Feu vert/.test(readiness().adv) && /Pas de feu vert/.test(readiness().adv)); assert.ok(/pas de feu vert/.test(txt(recovHtml(0))) && !/: feu vert/.test(txt(recovHtml(1))));
    // WOD : la carte et la fiche montrent la même version, avec la mention de la blessure
    const w = wodOfDay(); assert.equal(wodLvl(w.id), 'deb'); assert.ok(/Douleur du jour/.test(txt(wodCare(w, wodLvl(w.id)))));
    // tests : rien au maximum, pas de saut conseillé, tout se passe
    assert.ok(!tmodSuggest().includes('saut')); assert.ok(testSkip({ id: 'cardio' }) && testSkip({ id: 'squats' })); assert.ok(!testWarm([['Jumping jacks', '1 min'], ['10 squats lents + 10 fentes (5 par jambe)', '1 min']]).some(x => /Jumping|fente/.test(x[0])));
    // douleur forte : aucun soin sur la zone, avis médical
    S().pain = { cheville: { lvl: 8, since: today() } }; assert.equal(careSoins().length, 0); assert.ok(readiness().score <= 40 && /avis médical/.test(readiness().adv));
    // séance vide : ni soin ajouté, ni durée inventée
    const v = guardSession({ sport: 'muscu', nom: 'Libre', items: [] }, {}); assert.equal(v.items.length, 0); assert.equal(durOf(v), 0); assert.equal(realDur([]), 0);
  } finally { DAY.alt = A0; Object.keys(WLVL).forEach(k => delete WLVL[k]); Object.assign(WLVL, W0); __ctx.S = s0; }
});
await t('v22.2 : mode reprise : chocs déconseillés, plan en un geste, un jour de repos, réversible', () => {
  const s0 = JSON.parse(JSON.stringify(S()));
  try {
    Object.assign(S(), { sessions: [], tests: [], prog: null, pain: {}, ready: {}, avail: {}, remind: { days: [0, 1, 2, 3, 4, 5, 6] }, health: { done: today(), conds: {}, items: [] }, reprise: null }); Object.assign(S().profile, { start: 'regulier', mat: ['salle'], jours: 6, obj: 'muscle' });
    assert.equal(careOn(), false); assert.equal(sportRisk('course'), ''); assert.equal(careTip('x'), '');
    S().reprise = { on: 1, since: today(), z: ['genou'] }; assert.ok(/reprise/.test(runBlock()) && sportRisk('course') && sportRisk('hiit') && impactWhy()); assert.ok(mvRisk('boxjump') && mvRisk('burpee')); assert.ok(repPlans().some(p => p.id === 'reh_genou')); assert.ok(readiness().score <= 79);
    assert.equal(guardSession({ sport: 'course', nom: 'Footing', items: null, blocks: [{ t: 'a', d: '20 min de course' }] }, {}).sport, 'velo'); assert.ok(guardSession({ sport: 'hiit', nom: 'Hyrox', items: null, blocks: [{ t: 'a', d: '8 × 1 km de course + burpees' }] }, {}).careWarn);
    const g = guardSession({ sport: 'muscu', nom: 'x', items: [{ mv: 'dc', sets: 5, reps: 5, rest: 120 }] }, {}); assert.ok(g.items.filter(it => !it.soin).every(it => it.sets <= 3));
    for (const o of [0, 1]) { const D = weekPlan(o).items.map(i => i.date).sort(); D.forEach((d, i) => { if (i) assert.ok(ppDays(D[i - 1], d) >= 2, D.join()); assert.ok(d >= today()); }); }
    S().reprise = { on: 1, since: today(), z: ['epaule'] }; assert.ok(repPlans().some(p => p.id === 'reh_epaule')); assert.ok(sportRisk('course'), 'le mode reprise déconseille les chocs quelle que soit la zone');
    S().reprise.on = 0; assert.equal(careOn(), false); assert.equal(sportRisk('course'), ''); assert.equal(runBlock(), '');
  } finally { __ctx.S = s0; }
});
await t('v22.2 : durées : un seul calcul, échauffement affiché = échauffement compté, règle des 2 min, badges', () => {
  const s0 = JSON.parse(JSON.stringify(S())), K = L;
  try {
    Object.assign(S(), { sessions: [], tests: [], pain: {}, reprise: null, prog: null, badges: [], health: { done: today(), conds: {}, items: [] } });
    const s = { sport: 'muscu', items: [{ mv: 'pompe', sets: 3, reps: 10, rest: 60 }, { mv: 'gainage', sets: 2, sec: 30, rest: 30 }] };
    assert.equal(Math.round(itemsSec(s.items)), 96 + 180 + 10 + 70 + 30 + 10); assert.equal(realDur(s.items, s), Math.round(5 + itemsSec(s.items) / 60)); assert.equal(itemsSec([{ mv: 'fentes', sets: 1, reps: 10, rest: 0 }]), 64 + 10, 'les deux jambes comptent');
    L = { sport: 'muscu', items: liveItems(JSON.parse(JSON.stringify(s)), {}), warm: 3 }; const W = warmPlan(); assert.equal(W.min, 3); assert.equal(W.steps.reduce((a, x) => a + x.sec, 0), 180); L.warm = 5; const W5 = warmPlan(); assert.equal(W5.steps.reduce((a, x) => a + x.sec, 0), 300); L = K;
    S().sessions = [{ id: 'm1', date: today(), dur: 1, secR: 60, sport: 'muscu', items: [{ mv: 'pompe', sets: [{ reps: 10, done: true }] }] }]; const n = new Date(); const sv = S().warmDur, b = { sport: 'muscu', items: s.items };
    for (const v of [5, 8, 12, 15]) { S().warmDur = v; }
    S().warmDur = 15; assert.equal(warmMin(b), 5, 'au plus le tiers d’une séance courte'); assert.equal(warmMin({ sport: 'muscu', items: [{ mv: 'pompe', sets: 12, reps: 10, rest: 90 }] }), 12); assert.equal(warmMin({ ...b, sport: 'mobilite' }), 0); S().warmDur = sv;
    assert.equal(monthTrack(n.getFullYear(), n.getMonth()).n, 0); assert.equal(weekStats0(0).n, 0); assert.equal(weekPlan(0).done, 0);
    S().tests = [{ id: 't', date: today(), res: {}, scores: {} }]; const h = badgesSectionV2(); assert.ok(S().badges.includes('b_test')); assert.ok(h.includes(`${S().badges.length}/${BADGES.length}`));
  } finally { L = K; __ctx.S = s0; }
});
await t('v36.0 séance modifiée avant de commencer : appliquée après le garde-fou, jamais sur un soin ni une rééducation', () => {
  const s0 = JSON.parse(JSON.stringify(S())), K = L, r0 = render, a0 = seanceApercu; L = null; render = seanceApercu = () => {}; try {
    Object.assign(S(), { sessions: [], tests: [], ready: {}, reprise: null, event: null, season: null, pain: {}, swaps: {}, prog2: null, health: { done: today(), items: [], conds: {} }, prog: { id: 'fb', start: today(), done: [], v22: 1 } }); Object.assign(S().profile, { mat: ['salle'], start: 'regulier', min: 0 });
    const it0 = nextProgSession().s.items, mv = it0.find(i => !i.soin && !i.sec).mv, dur0 = durOf(nextProgSession().s, { src: { type: 'prog' } }); edGet(mv, 0).n = 6; edGet(mv, 0).r = 5; edGet(mv, 0).kg = 42.5; edDone();
    const a = nextProgSession().s.items.find(i => i.mv === mv); assert.deepEqual([a.sets, a.reps, a.eo], [6, 5, [mv, 0]]); assert.ok(durOf(nextProgSession().s, { src: { type: 'prog' } }) > dur0, 'la durée suit');
    // au lancement le garde-fou repasse : le réglage reste, et le prévu est gardé pour le coach
    const g = guardSession(nextProgSession().s, { src: { type: 'prog' } }), o = liveObj(g, { src: { type: 'prog', key: '0' } }).items.find(i => i.mv === mv), W = o.sets.filter(z => z.w !== 'E'); assert.ok(W.length === 6 && W.every(z => z.reps === 5 && z.kg === 42.5)); assert.equal(o.pm, mv); assert.equal(o.pl.length, it0.find(i => i.mv === mv).sets);
    // une semaine allégée ne reprend pas une série réglée à la main
    S().deload = { [mv]: today() }; const d = liveObj(nextProgSession().s, { src: { type: 'prog', key: '0' } }).items.find(i => i.mv === mv).sets.filter(z => z.w !== 'E'); assert.ok(d.length === 6 && d[0].kg === 42.5); delete S().deload;
    // remplacement : tous les exercices de tous les programmes savent être remplacés sans mélanger durée et répétitions
    const to = edAlts(edItem(mv, 0), new Set(it0.map(i => i.mv)))[0].id; edSwap(mv, 0, to); const b = nextProgSession().s; assert.ok(b.items.some(i => i.mv === to && i.sets === 6 && !(i.sec && i.reps))); assert.ok(!b.items.some(i => i.mv === mv)); assert.ok(/modifiée par toi$/.test(b.nom));
    // retrait ; on ne vide jamais une séance
    edRemove(mv, 0); assert.equal(nextProgSession().s.items.length, it0.length - 1); it0.filter(i => !i.soin).forEach(i => { edGet(i.mv, 0).x = 1; }); assert.ok(nextProgSession().s.items.length > 0); delete S().prog.ed;
    assert.ok(!PROGRAMS.filter(p => p.reh).some(p => { S().prog = { id: p.id, start: today(), done: [], v22: 1 }; const n = nextProgSession(); return n && (n.s.items || []).some(i => i.eo); }), 'rééducation');
  } finally { L = K; render = r0; seanceApercu = a0; __ctx.S = s0; }
});
await t('v36.4 octogone : 8 mouvements, vrais chiffres, barèmes des tests, tempo à part, rien d’inventé', () => {
  const S = __ctx.S, k0 = [S.sessions, S.tests, S.tmods, S.profile, S.body, S.goals], st = (j, mv, sets, x = {}) => ({ id: mv + j, date: ymdAdd(today(), -j), sport: 'muscu', nom: 'x', items: [{ mv, sets: sets.map(z => ({ done: 1, ...z })), ...x }] });
  S.profile = { sexe: 'h', age: 30, poids: 80 }; S.tests = []; S.tmods = []; S.body = []; S.goals = S.goals || [];
  // chaque mouvement existe et a un barème croissant
  Object.entries(OC_F).forEach(([k, [, M]]) => M.forEach(mv => { assert.ok(mvById(mv), mv); const t = ocTh(mv); assert.ok(t.length === 3 && t[0] < t[1] && t[1] < t[2], mv + t); }));
  assert.equal(ocLv(80, [80, 100, 120]).toFixed(3), '0.333'); assert.equal(ocLv(100, [80, 100, 120]).toFixed(3), '0.667'); assert.equal(ocLv(500, [80, 100, 120]), 1); assert.ok(ocLv(20, [80, 100, 120]) < .1);
  S.sessions = [st(1, 'dc', [{ kg: 60, reps: 8 }]), st(1, 'squat', [{ kg: 80, reps: 8 }])]; assert.equal(octo(), ''); // deux mouvements : la page ne change pas
  S.sessions.push(st(2, 'rowb', [{ kg: 50, reps: 10 }]), st(100, 'dc', [{ kg: 50, reps: 8 }]), st(3, 'dc', [{ kg: 200, reps: 1, w: 'E' }, { kg: 190, reps: 3, done: 0 }]));
  let { A, per } = ocAxes(), a = k => A.find(x => x.k === k); assert.equal(A.length, 8); assert.equal(per, 84); assert.equal(A.filter(x => x.v).length, 3); assert.equal(Math.round(a('couche').v), 76); assert.equal(Math.round(a('couche').a), 63); assert.equal(a('squat').a, 0); assert.equal(a('terre').lv, null);
  let h = octo(); assert.equal((h.match(/class="oc-l /g) || []).length, 8); assert.equal((h.match(/pas encore<\/span>/g) || []).length, 5); assert.equal((h.match(/class="oc-p"/g) || []).length, 3); assert.equal((h.match(/class="oc-a"/g) || []).length, 1); assert.ok(h.includes('Couché : +20 % en 12 semaines') && h.includes('<span>76 kg</span>') && !/NaN|undefined|Infinity/.test(h));
  // en tempo : à part, sauf s’il n’y a que ça (ramené à la charge sans tempo)
  S.sessions.push(st(1, 'dm', [{ kg: 40, reps: 5 }]), st(1, 'dm', [{ kg: 60, reps: 5 }], { tempo: '6-0-1-0' })); A = ocAxes().A; assert.equal(Math.round(a('epaules').v), 47); S.sessions = S.sessions.filter(s => s.items[0].tempo || s.items[0].mv !== 'dm'); A = ocAxes().A; assert.equal(Math.round(a('epaules').v), Math.round(70 / tpFac('6-0-1-0', 5)));
  // poids du corps, tractions lestées, tests ; ce qui date de plus de 5 mois ne compte plus
  S.sessions.push(st(1, 'tractions', [{ reps: 5, kg: 20 }]), st(160, 'sdt', [{ kg: 150, reps: 5 }])); S.tests = [{ date: today(), res: { pompes: 40, gainage: 95 }, scores: {} }]; A = ocAxes().A; assert.equal(Math.floor(a('tractions').v), 13); assert.equal(a('pompes').lv, 1); assert.equal(a('gainage') ? ocTx(a('gainage')) : '1 min 35 s', '1 min 35 s'); assert.ok(!a('terre') || !a('terre').v);
  // les plus faits d’abord, toujours 8, ordre du tour stable ; sans poids : les charges restent affichées, sans niveau
  S.sessions = ['dm', 'dc', 'pompe', 'curl', 'squat', 'presse', 'fentes', 'hipthrust', 'sdt', 'rowb', 'tractions'].flatMap((mv, i) => Array.from({ length: i + 1 }, (_, j) => st(j + 1, mv, [{ kg: mv === 'pompe' || mv === 'tractions' ? 0 : 40, reps: 8 }]))); S.tests = []; A = ocAxes().A; assert.deepEqual(A.map(x => x.k), ['curl', 'squat', 'presse', 'fentes', 'hip', 'terre', 'rowing', 'tractions']);
  S.profile.poids = 0; h = octo(); assert.ok(h.includes('Noter mon poids') && h.includes('kg</span>') && !/NaN|undefined/.test(h)); S.profile.sexe = 'f'; S.profile.poids = 60; assert.ok(ocTh('dc', false)[1] < RM_BW.dc[1] * 60 && !/NaN|undefined/.test(octo()));
  [S.sessions, S.tests, S.tmods, S.profile, S.body, S.goals] = k0;
});
await t('v36.3 bonhomme : un geste pour chaque programme, membres jamais étirés, boucle sans à-coup, avancement exact', () => {
  const num = d => (String(d).match(/-?[\d.]+/g) || []).map(Number), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const k of Object.keys(BH_M)) {
    const f = BH_M[k][1], len = {}; assert.ok(BH_M[k][0] >= .6 && BH_M[k][0] <= 8, k);
    for (let i = 0; i < 60; i++) { const p = f(i / 60), q = f(((i + 1) % 60) / 60), P = bhPose(k, i / 60); assert.ok(P.hd.every(Number.isFinite) && !/NaN|undefined|Infinity/.test(P.d.join()), k + ' ' + i);
      assert.ok(dist(p.head, q.head) < 4 && dist(p.tr[0], q.tr[0]) < 4, k + ' : à-coup à ' + i); const L = p.tr && dist(...p.tr); assert.ok(L > 12 && L < 19, k + ' : buste ' + L);
      if (p.an) { const m = q.an; assert.ok(dist(p.an.at(-1), m.at(-1)) < 9, k + ' : bras saute à ' + i); [0, 1].forEach(j => { const l = dist(p.an[j], p.an[j + 1]); len[j] = len[j] || l; assert.ok(Math.abs(l - len[j]) < .05, k + ' : bras étiré'); }); }
      p.ln.concat(p.lf).flat().forEach(z => assert.ok(z[1] < 61.5 && z[0] > -6 && z[0] < 70, k + ' : hors du cadre ' + z)); }
  }
  // chaque programme (préparations, rééducation, vélo, triathlon compris) a un geste qui existe ; les sports d’endurance sont le bon
  const all = [...new Set(PROGRAMS.concat(progFamRows().flatMap(r => r[2])))], K = {}; all.forEach(p => (progSessions(p) || []).forEach(s => { const k = bhKind(p, s); assert.ok(BH_M[k], p.id + ' ' + k); (K[p.id] = K[p.id] || new Set()).add(k); }));
  assert.deepEqual([...K['5k']], ['course']); assert.deepEqual([...K.nage], ['nage']); assert.deepEqual([...K.veloP], ['velo']); assert.deepEqual([...K.rame1], ['rame']); assert.deepEqual([...K.ski3], ['ski']); assert.deepEqual([...K.fb], ['barre']); assert.deepEqual([...K.tri_M].sort(), ['course', 'nage', 'velo']); assert.deepEqual([...K.sp_boxe], ['boxe']); all.filter(p => p.reh).forEach(p => K[p.id].forEach(k => assert.ok(['mob', 'velo', 'course', 'marche'].includes(k), p.id)));
  const h = bhBar({ p: { id: 'fb' }, s: { sport: 'muscu', items: [{ mv: 'squat' }] } }, { wk: 2, nWk: 8, doneWk: 1, inWk: [1, 2, 3] }); assert.ok(h.includes('data-x="29.17"') && h.includes('--f:33%') && (h.match(/class="ok"/g) || []).length === 2 && /Semaine 3 sur 8, 1 séance sur 3 cette semaine/.test(h) && /data-bh="barre"/.test(h));
});
const AUD = () => { const m = n => { const d = new Date(); d.setMonth(d.getMonth() - n); return ymd(d).slice(0, 7); }; Object.assign(S(), { sessions: [], tests: [], templates: [], prog: null, ready: {}, avail: {}, remind: null, easy: true, reprise: null, event: null, season: null, pain: { cheville: { lvl: 5, since: today() } }, health: { done: today(), asked: 1, conds: {}, items: [{ id: 'a', zone: 'jambe', type: 'surmenage', inj: 'periostite', status: 'gene', date: m(4) }, { id: 'b', zone: 'cheville', type: 'tendinite', inj: 'achille', status: 'gene', date: m(6) }] } }); Object.assign(S().profile, { sexe: 'f', mat: ['aucun'], start: 'debut', poids: 60, age: 30, obj: 'forme', min: 0, jours: 3, pratique: ['trail'], sports: ['course'] }); };
await t('v22.5 portes blessure : la même alerte partout, rien de déconseillé choisi d’office', () => {
  const s0 = JSON.parse(JSON.stringify(S())); try {
    AUD(); assert.ok(['gps', 'iv', 'tri', 'wod', 'runplan', 'course', 'ski'].every(k => doorRisk(k)), 'toutes les portes'); assert.ok(!['velo', 'marche', 'natation', 'mobilite', 'muscu'].some(k => doorRisk(k)));
    assert.ok(!sportRisk(safeSport([...practiced(), 'course']))); S().easy = false; const T = trSea() + trFam('endu'); assert.ok(/Une course datée ⚠️/.test(T) && /Fractionné ⚠️/.test(T) && /Sortie GPS ⚠️/.test(T) && !/Vélo ⚠️/.test(T)); S().easy = true;
    const F = csProg(); assert.ok(F.endu.bad > 0 && F.mob.bad === 0 && /⚠️ \d+ sur \d+ déconseillés/.test(trProg())); assert.ok(/sans forcer/.test(tNom(TESTS.find(x => x.id === 'pompes'))));
    S().pain = {}; S().health.items = []; assert.ok(!doorRisk('gps') && !/⚠️/.test(trSea() + trProg() + trFam('endu'))); assert.equal(tNom(TESTS.find(x => x.id === 'pompes')), 'Pompes maximum');
  } finally { __ctx.S = s0; }
});
await t('v22.5 durées : 15 à 60 min tenues, et le même chiffre sur la fiche, au lancement, dans la vérification et la séance enregistrée', () => {
  const s0 = JSON.parse(JSON.stringify(S())); try {
    [() => { AUD(); delete S().warmDur; }, () => { AUD(); S().pain = {}; S().health.items = []; S().warmDur = 15; }, () => { S().warmDur = 12; AUD(); S().pain = {}; S().health.items = []; S().profile.mat = ['salle']; S().profile.start = 'regulier'; S().profile.obj = 'muscle'; }].forEach((prof, p) => { prof(); for (const T of [15, 20, 30, 45, 60]) for (const alt of [0, 1, 2]) { DAY.alt = alt; const D = dayPlan(T), n = `profil ${p}, ${T} min, proposition ${alt + 1}`;
      assert.ok(Math.abs(D.min - T) <= 2, `${n} : ${D.min}`); const tpl = { id: 't', sport: D.s.sport, nom: D.s.nom, items: JSON.parse(JSON.stringify(D.s.items)) };
      assert.equal(durOf(tpl), D.min, n + ' enregistrée'); assert.equal(sessAnalyze(tpl).min, D.min, n + ' vérification'); if (p < 2 && T >= 30) { const x = durParts(D.s), re = +(x.match(/installation (\d+)/) || [])[1] || 0; assert.ok(re <= T * .52, `${n} : trop de repos (${x})`); }
      assert.ok(D.s.items.every(it => it.soin || nS(it) >= 2), n + ' : jamais une série isolée');
      const sum = durParts(D.s).match(/\d+/g).map(Number).reduce((a, b) => a + b, 0); assert.equal(sum, D.min, n + ' : ' + durParts(D.s)); } }); DAY.alt = 0;
    assert.equal(durOf({ sport: 'muscu', items: careSoins() }), 0);
  } finally { DAY.alt = 0; __ctx.S = s0; }
});
await t('v22.5 planning : jamais deux jours de suite en reprise, quelles que soient les disponibilités', () => {
  const s0 = JSON.parse(JSON.stringify(S())), n0 = Date.now; try {
    AUD(); S().reprise = { on: 1, since: today(), z: [] }; const gap = (L, n) => L.sort().forEach((d, i) => { if (i) assert.ok(ppDays(L[i - 1], d) >= 2, `${n} : ${L[i - 1]} puis ${d}`); });
    for (const prog of [null, 'premiers', 'maison']) for (const R of [null, { days: [0, 1, 2, 3, 4, 5, 6], time: '18:00' }, { days: [0, 6], time: '18:00' }]) for (let k = 0; k < 60; k++) {
      S().prog = prog ? { id: prog, start: today(), done: [], v22: 1 } : null; S().remind = R; S().avail = {}; [...weekDates(0), ...weekDates(1)].forEach((d, i) => { const x = (k * 7 + i * 13) % 5; if (x < 2) S().avail[d] = x ? 'court' : 'off'; });
      gap([...plannedDays()], `calendrier ${prog} ${k}`); if (prog) { const P = progPlan(); gap(ppSchedule(P).map(x => x[0]), `programme ${prog} ${k}`); assert.ok(ppSchedule(P).every(([d]) => S().avail[d] !== 'off'), 'jour indisponible'); }
    }
  } finally { Date.now = n0; __ctx.S = s0; }
});
await t('v22.5 WOD : une seule durée, carte du jour comprise', () => { WODS.forEach(w => ['deb', 'sc', 'rx'].forEach(l => { const x = wodTime(w, l); assert.ok(!/undefined|NaN/.test(x)); if (w.dur || w.cap) assert.ok(/min/.test(x), w.n); })); assert.equal((vWods.toString().match(/wodTime\(/g) || []).length >= 2, true); });
await t('v23.0 : titre du grand bloc, largeur des nombres, « Ensuite » en clair', () => {
  assert.equal(heroTx('Sem. 1 · 5 × 5 A · squat, rowing').join('|'), '5 × 5 A|Squat, rowing'); assert.equal(heroTx('Haut du corps').join('|'), 'Haut du corps|');
  assert.equal(nLen('72,5'), 3.5); assert.equal(nLen('100'), 3); assert.equal(nLen(''), 1); assert.equal(nLen(null), 1);
  assert.equal(setTx1({ reps: 8, kg: 72.5 }), ', 8 × 72,5 kg'); assert.equal(setTx1({ sec: 40 }), ', 40 s'); assert.equal(setTx1({ reps: 12, kg: '' }), ', 12 répétitions');
});
await t('v23.0 : encre lisible (4,5:1) sur le grand bloc, pour chaque couleur du thème', () => {
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, k = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05);
  Object.entries(THEMES).forEach(([n, x]) => { const d = k('#03140a', x.ac) >= k('#ffffff', x.ac), b = k(d ? '#03140a' : '#ffffff', heroBg(x.ac, d)); assert.ok(b >= 4.5, n + ' ' + b.toFixed(2)); });
});
await t('v23.1 : image du lien partagé et images de la page de présentation présentes', () => {
  const root = new URL('..', import.meta.url), h = fs.readFileSync(new URL('src/head.html', root), 'utf8'), og = (h.match(/og:image" content="https:\/\/[^/]+\/([^"?]+)/) || [])[1];
  assert.ok(og && fs.statSync(new URL(og, root)).size < 300000, 'image de partage absente ou trop lourde (300 Ko maximum)');
  const L = [...fs.readFileSync(new URL('src/fonctions/accueil.js', root), 'utf8').matchAll(/src="(vitrine\/[^"]+)"/g)].map(m => m[1]); assert.ok(L.length >= 2); L.forEach(f => assert.ok(fs.existsSync(new URL(f, root)), f));
});
await t('v24.0 coach : numéro WhatsApp reconnu ou refusé, lien sans donnée de santé', () => {
  const ok33 = '33612345678'; ['06 12 34 56 78', '06.12.34.56.78', '+33 6 12 34 56 78', '0033612345678', '+33 (0)6 12 34 56 78', '612345678', '33612345678'].forEach(x => assert.equal(waNum(x, '33'), ok33, x));
  ['', '06 12 34', 'abc', '061234567890123', '0'].forEach(x => assert.equal(waNum(x, '33'), '', x)); assert.equal(waNum('0470 12 34 56', '32'), '32470123456'); assert.equal(waNum('+48 512 345 678', '33'), '48512345678'); assert.equal(waNum('514 555 1234', '1'), '15145551234');
  assert.equal(waFmt(ok33), '+33 6 12 34 56 78'); const d = { name: 'Léa', pain: [{ z: 'Genou', lvl: 7 }] }; ['pain', 'drop', 'late', 'hard', 'refus'].forEach(k => assert.ok(!/douleur|genou|mal\b|bless/i.test(cTalkTxt(d, k)), k)); assert.ok(waUrl(ok33, 'a&b é').endsWith('text=a%26b%20%C3%A9'));
  assert.equal(cSan({ wa: '33<b>' }).wa, ''); assert.equal(cSan({ wa: ok33 }).wa, ok33);
});
await t('v24.0 coach : séances reçues nettoyées, charges du coach tenues, santé prioritaire', () => {
  const bad = coachPlanClean({ nom: '<b>x', sem: 999, freq: -3, exo: [{ id: "u_1');alert(1)", n: 'x' }, { id: 'u_ok1', n: 'Tirage maison', g: 'Dos', mat: 'Autre' }], seances: [{ nom: 'A', sport: '__proto__', items: [{ mv: "x');alert(1)//", sets: [{ reps: 5 }] }, { mv: 'squat', rest: 1e9, tempo: '<img>', sets: [{ reps: 8, kg: 60 }, { reps: 6, kg: 1e9 }] }, { mv: 'u_ok1', sets: [{ reps: 10 }] }, { mv: 'inconnu', sets: [{ reps: 1 }] }] }, { items: [] }, null] });
  assert.equal(bad.sem, 26); assert.equal(bad.freq, 1); assert.equal(bad.seances.length, 1); assert.equal(bad.seances[0].sport, 'muscu'); assert.deepEqual(bad.seances[0].items.map(i => i.mv), ['squat', 'u_ok1']); assert.equal(bad.miss, 2); assert.equal(bad.exo.length, 1); assert.equal(bad.seances[0].items[0].rest, 900); assert.ok(!bad.seances[0].items[0].tempo); assert.equal(bad.seances[0].items[0].sets[1].kg, 600);
  [null, 3, {}, { seances: 'x' }, { seances: [] }].forEach(x => assert.equal(coachPlanClean(x), null));
  const n0 = catCount().prog, sv = JSON.stringify(S().sessions || []); S().sessions = [{ id: 'z', date: today(), ts: 1, sport: 'muscu', items: [{ mv: 'squat', target: 8, sets: [{ reps: 8, kg: 100, done: true }] }] }]; Object.assign(S().profile, { mat: ['salle'], start: 'debut', sexe: 'h' }); S().pain = {}; S().health = { items: [], conds: {} }; delete S().reprise;
  S().coachProg = { ...coachPlanClean({ nom: 'Plan', sem: 3, freq: 3, seances: [{ nom: 'Bas', sport: 'muscu', items: [{ mv: 'squat', rest: 120, sets: [{ reps: 10, kg: 60 }, { reps: 8, kg: 65 }, { reps: 6, kg: 70 }] }, { mv: 'gainage', rest: 30, sets: [{ sec: 40 }, { sec: 40 }, { sec: 40 }] }] }, { nom: 'Haut', sport: 'muscu', items: [{ mv: 'dc', ss: true, rest: 0, sets: [{ reps: 10 }, { reps: 10 }] }, { mv: 'rowh', rest: 90, sets: [{ reps: 10 }, { reps: 10 }] }] }, { nom: 'Footing', sport: 'course', blocks: [{ t: 'Corps', d: '30 min' }] }] }), from: 'Marc' };
  coachProgInstall(); coachProgInstall(); assert.equal(PROGRAMS.filter(p => p.id === CPID).length, 1); assert.equal(catCount().prog, n0, 'hors catalogue'); S().prog = { id: CPID, start: today(), done: [], v22: 1, wkStd: 1 };
  let nx = nextProgSession(); assert.equal(nx.total, 9); const live = () => liveItems(nextProgSession().s, { src: { type: 'prog' } }); let I = live();
  assert.deepEqual(plOf(I[0]), [[10, 60], [8, 65], [6, 70]], 'charges et répétitions du coach, série par série'); assert.deepEqual(plOf(I.find(i => i.mv === 'gainage')), [[40, 0], [40, 0], [40, 0]]);
  S().diff = { coachp: 2 }; assert.deepEqual(plOf(live()[0]), [[10, 60], [8, 65], [6, 70]], 'la difficulté ne réécrit pas le coach'); S().diff = {};
  S().prog.done = ['0-0']; I = live(); assert.ok(I[0].ss && !I[1].ss, 'superset gardé'); assert.equal(I[0].sets[0].reps, 10); S().prog.done = [];
  S().pain = { genou: { lvl: 6, since: today() } }; I = live(); assert.ok(!I.some(i => i.mv === 'squat'), 'genou à 6/10 : le squat du coach est remplacé'); assert.ok(I.filter(i => !i.soin).every(i => !i.cp), 'la charge du squat ne passe pas sur un autre exercice');
  assert.ok(cPainHit({ name: 'Léa', pain: [{ z: ZONES.genou, lvl: 6 }] }, S().coachProg).includes('sera remplacé')); assert.equal(cPainHit({ name: 'Léa', pain: [{ z: ZONES.genou, lvl: 2 }] }, S().coachProg), ''); assert.ok(cMatHit({ name: 'Léa', prof: { mat: ['aucun'] } }, S().coachProg).includes('n’a pas le matériel')); assert.deepEqual(S().profile.mat, ['salle']);
  S().pain = {}; S().prog = null; delete S().coachProg; PROGRAMS.splice(PROGRAMS.findIndex(p => p.id === CPID), 1); S().sessions = JSON.parse(sv);
});
await t('v24.0 coach : ce qui part (Strava et soins exclus), empreinte stable, à faire, prévu et fait, bilan', () => {
  const D = n => ymd(new Date(Date.now() - n * 864e5)), sv = S().sessions, it = (mv, d, x = {}) => ({ mv, n: mvName({ mv }), rest: 90, sets: d.map(([r, kg, ok = true]) => ({ reps: r, kg, done: ok })), ...x });
  S().sessions = [{ id: 'a', date: D(9), sport: 'muscu', nom: 'A', dur: 40, items: [it('dc', [[8, 50], [8, 50]])] }, { id: 's', date: D(3), sport: 'course', nom: 'Strava', dur: 50, ext: { src: 'strava' } }, { id: 'b', date: D(1), sport: 'muscu', nom: 'B', dur: 45, rpe: 7, items: [it('dc', [[8, 55], [6, 55], [0, 55, false]], { pl: [[8, 55], [8, 55], [8, 55]], pm: 'dc' }), it('isoepaule', [[1, 0]], { soin: 'épaule' })] }];
  S().myCoach = { id: 'ABCDEFGH', k: 'K', n: 'Marc', name: 'Léa', share: { sessions: true, pain: true }, det: true }; S().profile.naissance = '1990-01-01'; S().pain = {}; S().prog = null;
  let o = coachPayload(); assert.deepEqual(o.sessions.map(s => s.n), ['A', 'B']); assert.equal(o.sessions[1].x.length, 1, 'soin non transmis'); assert.deepEqual(o.sessions[1].x[0].d, [[8, 55], [6, 55]]); assert.equal(coachSig(o), coachSig(coachPayload()));
  const g = coachSig(o); S().pain = { genou: { lvl: 5, since: today() } }; assert.notEqual(coachSig(coachPayload()), g, 'une douleur change l’empreinte'); S().pain = {}; S().myCoach.det = false; assert.ok(!coachPayload().sessions[1].x); S().myCoach.det = true;
  S().myCoach.wa = '33612345678'; assert.equal(coachPayload().wa, '33612345678'); S().profile.naissance = D(16 * 365); assert.ok(!coachPayload().wa, 'mineur'); S().profile.naissance = '1990-01-01';
  o = cSan(JSON.parse(JSON.stringify(coachPayload()))); assert.equal(cKept(o.sessions[1].x[0]), 0); assert.equal(cPlanTxt(o.sessions[1].x[0].p, 0), '3 × 8 à 55 kg'); assert.equal(cDidTxt(o.sessions[1].x[0].d, 0), '8, 6 à 55 kg'); assert.ok(cGains(o)[0].includes('8 à 55 kg (avant 8 à 50 kg)'), cGains(o).join());
  const B = cBilanTxt(o); assert.ok(B.includes('1 séance') && B.includes('2 séances sur 3') === false && B.includes('2 séries faites sur 3') && B.length <= 1000, B); assert.ok(!cSessRow(cSan({ sessions: [{ d: D(1), n: '<img src=x>', x: [{ n: '<script>', k: 1, d: [['<b>', 2]] }] }] }).sessions[0]).match(/<img|<script|<b>[^<]*<\/b>'/));
  const sc = S().coach; S().coach = { space: { id: 'X', k: 'Y', n: 'Marc' } }; const R = (c, d) => cReasons({ id: 'c1', mt: Date.now(), mrc: 1, ...c }, d).map(r => r.k);
  assert.deepEqual(R({}, { name: 'L', pain: [{ z: 'Genou', lvl: 6 }], sessions: [{ d: D(9) }] }), ['pain', 'drop']); assert.deepEqual(R({ mst: 'refuse' }, { sessions: [{ d: D(1) }] }), ['refus']); assert.deepEqual(R({ mt: 0 }, { sessions: [] }), ['new']); assert.deepEqual(R({}, { prog: { nom: 'P', end: 1 } }), ['end']); assert.deepEqual(R({ mt: Date.now() - 4 * 864e5, mrc: 0 }, {}), ['late']); assert.deepEqual(R({}, { pain: [{ z: 'Genou', lvl: 3 }], sessions: [{ d: D(2) }] }), []);
  CLIST = [{ id: 'c1', mt: 1, mrc: 1 }]; CDATA = { c1: { name: 'L', pain: [{ z: 'Genou', lvl: 6 }] } }; assert.equal(cTodo().length, 1); cDone('c1', 1); assert.equal(cTodo().length, 0, 'vu'); CDATA.c1.pain[0].lvl = 8; assert.equal(cTodo().length, 1, 'revient si ça s’aggrave');
  CLIST = null; CDATA = {}; S().coach = sc; delete S().myCoach; S().sessions = sv;
});
await t('v24.1 coach : lien sans clé transmise, code masqué, recherche, statuts, accords séparés', () => {
  const all = fs.readdirSync(new URL('../src/fonctions/', import.meta.url)).map(f => fs.readFileSync(new URL('../src/fonctions/' + f, import.meta.url), 'utf8')).join('\n');
  assert.ok(!/pathname\}\?coach=/.test(all), 'la clé ne doit jamais être dans la partie de l’adresse envoyée au serveur'); assert.ok(/pathname\}#coach=/.test(all));
  const sc = S().coach, ss = S().social; S().coach = { space: { id: 'ABCDEFGH', k: 'K'.repeat(20), n: 'Marc', v: 1 } };
  const F = q => searchHits(q).filter(r => r.d === 'Fonction'); assert.equal(F('coach')[0].n, 'Espace coach', 'un coach arrive d’abord sur son espace'); assert.equal(F('coach')[0].a, "go('coach')"); delete S().coach; assert.equal(F('coach')[0].a, "go('moncoach')"); assert.equal(F('clients')[0].n, 'Espace coach');
  assert.ok(/clients/.test(consentOk.toString()) && !/amis|groupes|classement/.test(consentOk.toString().match(/coachpro: '((?:[^'\\]|\\.)*)'/)[1]), 'accord de création : ni amis ni groupes');
  S().social = { uid: 'u', key: 'k', tech: 1 }; assert.equal(socOn(), false); assert.ok(amisHtml().includes('Crée ton profil d’amis')); S().social = { uid: 'u', key: 'k', pseudo: 'Nat' }; assert.equal(socOn(), true); S().social = ss; if (!ss) delete S().social; if (sc) S().coach = sc;
  const D = n => ymd(new Date(Date.now() - n * 864e5)), st = (c, d) => { CDATA = 'd' in c ? {} : { c1: d || null }; return cState({ id: 'c1', ...c }, d).t; };
  assert.equal(st({}, null), 'En attente du premier partage'); assert.equal(st({}, { sessions: [{ d: D(2) }], pain: [] }), 'Actif'); assert.equal(st({}, { sessions: [{ d: D(7) }] }), 'Actif'); assert.equal(st({}, { sessions: [{ d: D(8) }] }), 'À surveiller'); assert.equal(st({}, { sessions: [{ d: D(0) }], pain: [{ z: 'Genou', lvl: 4 }] }), 'À surveiller'); assert.equal(st({}, { sessions: [{ d: D(0) }], pain: [{ z: 'Genou', lvl: 3 }] }), 'Actif'); assert.equal(st({}, { pain: [] }), 'Séances non partagées');
  CDERR.c1 = 'net'; assert.equal(st({}, null), 'Pas chargé'); CDERR.c1 = 'key'; assert.equal(st({}, null), 'Illisible'); delete CDERR.c1; CDATA = {};
  assert.equal(cErr(new Error('Failed to fetch')), 'pas de connexion au serveur'); assert.ok(!/Erreur|403/.test(cErr(new Error('Erreur 403'))));
});
await t('v25.2 sécurité : barrière HTML, gestes de l’appli intacts, sauvegarde sans clés, mise à jour détectée', () => {
  // un texte piégé est repéré, quelle que soit l’écriture
  for (const h of ['<img src=x onerror=a()>', '<img/onerror=a() src=x>', '<b a="1"onload=a()>', '<svg onLoad = a()>', '<script>a()</script>', '<iframe src=x>', '<a href="javascript:a()">', '<details open ontoggle="a()">', '<div onscroll="a()">', '<svg><animate attributeName=href>']) assert.ok(htmlSuspect(h), h);
  // aucun gabarit de l’appli n’utilise un événement que la barrière retirerait
  const evs = [...src.matchAll(/\bon([a-z]+)="([^"]*)"/g)]; assert.ok(evs.length > 1000);
  for (const [, n, v] of evs) assert.ok(htmlAttrOk('on' + n, v.replace(/\$\{\w+\}/, 'x')), 'événement refusé : on' + n + '="' + v.slice(0, 60));
  assert.ok(!htmlSuspect('<button onclick="go(1)">Bouton</button><details ontoggle="OPEN[\'a-b\']=this.open"><div onscroll="hhDot(this)">à fond, on = oui</div>'));
  assert.ok(!htmlAttrOk('href', 'java\nscript:a()') && !htmlAttrOk('onerror', 'a()') && htmlAttrOk('href', 'https://a.fr'));
  // fichier sans mot de passe : aucune clé, tout le reste
  const o = { sessions: [1], adminKey: 'SECRET', social: { uid: 'u', key: 'SECRET' }, strava: { k: 'SECRET' }, myCoach: { k: 'SECRET' }, pendCoach: 'SECRET', pushId: 'SECRET', coach: { space: { id: 'a', k: 'SECRET' }, notes: { a: 'n' }, wk: { b: 1 } } }, f = JSON.parse(JSON.stringify(bkNoKeys(o)));
  assert.ok(!JSON.stringify(f).includes('SECRET') && f.sessions.length === 1 && f.coach.notes.a === 'n' && f.coach.wk.b === 1 && o.coach.space.k === 'SECRET');
  const r = bkKeepKeys(f, o); assert.ok(r.social.key === 'SECRET' && r.coach.space.k === 'SECRET' && r.coach.notes.a === 'n' && !('_nokeys' in r)); // même téléphone : liens gardés
  // page publiée : empreintes des deux scripts à jour, version lisible par « Vérifier la mise à jour »
  const pg = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), csp = pg.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1], H = [...pg.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => "'sha256-" + createHash('sha256').update(m[1]).digest('base64') + "'");
  assert.equal(H.length, 2); H.forEach(h => assert.ok(csp.includes(h), 'empreinte périmée : relancer build.sh')); assert.ok(!/script-src-elem[^;]*unsafe-inline/.test(csp));
  // « Vérifier la mise à jour » lit version.json ; les versions jusqu’à la 25.2 cherchent encore le numéro dans la page
  assert.equal(JSON.parse(fs.readFileSync(new URL('../version.json', import.meta.url), 'utf8')).v, APP_VERSION); assert.ok(checkUpdate.toString().includes("'version.json'") && (pg.match(/APP_VERSION ?= ?["']([\d.]+)["']/) || [])[1] === APP_VERSION);
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'); assert.ok(/const CACHE = 'apexfit-[0-9a-f]{10}'/.test(sw));
});
await t('v25.4 captures : dates, unités, libellés, regroupement, rien de Strava partagé', () => {
  assert.deepEqual(capDate('4 mars 2026 à 16:10'), { d: '2026-03-04', h: '16:10', sure: 1 }); assert.deepEqual(capDate('March 4, 2026 at 4:10 PM'), { d: '2026-03-04', h: '16:10', sure: 1 }); assert.equal(capDate('1 août 2026').d, '2026-08-01'); assert.equal(capDate('Aujourd’hui à 9:05').d, today()); assert.equal(capDate('Distance 12 km'), null); assert.equal(capDate('4 mars 2090 à 16:10'), null);
  assert.equal(capSec('45:30'), 2730); assert.equal(capSec('1:12:30'), 4350); assert.equal(capSec('1h 05'), 3900); assert.equal(capSport('Morning Trail Run'), 'course'); assert.equal(capSport('Musculation en soirée'), 'muscu');
  const w = (t, x0, y0, h = 20) => t.split(' ').map((m, i, L) => { const a = x0 + L.slice(0, i).join(' ').length * 11 + (i ? 11 : 0); return { t: m, c: 90, x0: a, y0, x1: a + m.length * 11, y1: y0 + h }; });
  const F = capFacts([...w('Distance', 50, 100), ...w('7,58 km', 50, 130, 30), ...w('Allure moyenne', 500, 100), ...w('6:00 /km', 500, 130, 30), ...w('Durée', 50, 200), ...w('45:30', 50, 230, 30), ...w('Fréquence cardiaque', 500, 200), ...w('moyenne', 500, 225), ...w('149 bpm', 500, 255, 30), ...w('Calories', 50, 300), ...w('Lyon', 50, 330, 30)], 1000);
  assert.equal(F.dist, 7.58); assert.equal(F.sec, 2730); assert.equal(F.pace, 360); assert.equal(F.hr, 149); assert.equal(F.kcal, undefined); // une valeur qui n’a pas la bonne forme n’est jamais prise
  const X = o => ({ F: o, th: '' }); assert.equal(capMerge([X({ hr: 112, hrmax: 140, tot: 4000 }), X({ dist: 7.58, sec: 2730 }), X({ hr: 149, dist: 7.58 })]).length, 2); assert.equal(capMerge([X({ hr: 112 }), X({ hr: 149 })]).length, 2); assert.equal(capMerge([X({ dist: 5, sec: 1500 }), X({ hr: 150, hrmax: 170 })]).length, 1);
  assert.ok(!capMerge([X({ dist: 5, sec: 1500, kmt: [{ km: 1, sec: 300 }, { km: 2, sec: 300 }] })])[0].F.kmt); // tableau incomplet : refusé
  const st = S(), S0 = { sessions: st.sessions, myCoach: st.myCoach }; Object.assign(st, { sessions: [{ id: 'a', date: today(), sport: 'course', nom: 'Lac secret', dur: 50, dist: 8, kmt: [{ km: 1, sec: 300 }], ext: { src: 'strava', cap: 1, start: today() + 'T12:00' } }, { id: 'b', date: today(), sport: 'muscu', nom: 'Haut du corps', dur: 55, items: [], hrd: { avg: 118, max: 151, src: 'strava', cap: 1, pts: [[0, 151]] } }], myCoach: { name: 'x', share: { sessions: 1 }, det: 1 } });
  try { const L = coachPayload().sessions; assert.deepEqual(L.map(x => x.n), ['Haut du corps']); assert.ok(!/hrd|151|118/.test(JSON.stringify({ ...L[0], d: '' }))); } finally { Object.assign(st, S0); if (!S0.myCoach) delete st.myCoach; }
});
await t('v25.6 deux programmes : 6 semaines simulées sur 45 paires (classique, rééducation, coach à jours fixes, douleur, jours pris)', () => {
  const st = S(), K0 = {}, RD = Date, KS = ['sessions', 'progs', 'avail', 'pain', 'remind', 'progDone', 'duoPick', 'event', 'season', 'reprise', 'prog', 'prog2', 'coachProg', 'health', '_ts', 'myCoach']; KS.forEach(k => { K0[k] = st[k]; }); const j0 = st.profile.jours; let now = 0, rnd = 11; const R = n => (rnd = (rnd * 48271) % 2147483647) % n;
  class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
  try {
    globalThis.Date = FD; const ids = PROGRAMS.filter(p => !p.coach && !PDEF[p.id] && p.id !== 'custom').map(p => p.id), reh = ids.filter(pgIsReh), nor = ids.filter(x => !pgIsReh(x)); let n = 0;
    for (let c = 0; c < 45; c++) {
      const kind = c % 5 === 0 ? 'reh' : c % 5 === 1 ? 'coach' : 'nor', a = nor[R(nor.length)]; let b = kind === 'reh' ? reh[R(reh.length)] : kind === 'coach' ? 'coachp' : nor[R(nor.length)]; if (a === b) continue; const tag = `${a} + ${b}`;
      now = new RD('2027-01-04T10:00:00').getTime() + R(7) * 864e5; Object.assign(st, { sessions: [], progs: [], avail: {}, pain: R(4) ? {} : { genou: { lvl: 5, since: today() } }, remind: R(3) ? null : { time: '18:00', alert: 0, days: [[0, 2, 4], [5, 6], [0, 1, 3]][R(3)] }, progDone: [], duoPick: undefined, event: null, season: undefined, reprise: undefined, health: null, _ts: 1 });
      if (kind === 'coach') { st.coachProg = { ...coachPlanClean({ nom: 'P', sem: 8, freq: 2, seances: [1, 4].map(day => ({ nom: 'J' + day, sport: 'muscu', day, items: [{ mv: 'squat', rest: 90, sets: [{ reps: 8 }] }] })) }), from: 'M' }; coachProgInstall(); }
      st.prog = { id: b, start: today(), done: [], v22: 1, u: 'aa' + c }; st.prog2 = { G: { id: a, start: today(), done: [], v22: 1, u: 'zz' + c }, def: null, nom: 'x', ic: 'x' }; const X = duoX(), P = {}, N = {}; X.forEach(x => { if (!x.p.reh && !x.p.days) x.G.n = 1 + R(Math.min(3, x.f)); P[x.G.u] = x.p; N[x.G.u] = x.G.n || x.f; }); const wk = {}, pain = careGap();
      for (let d = 0; d < 42 && st.prog2; d++, now += 864e5) {
        if (!R(9)) st.avail[today()] = 'off'; const I = duoItems(), by = {}; I.forEach(o => { (by[o.date] = by[o.date] || []).push(o); assert.ok(o.date >= today() && st.avail[o.date] !== 'off', tag + ' jour pris ou passé'); });
        Object.values(by).forEach(v => assert.ok(v.filter(o => !P[o.u].reh).length <= 1, tag + ' : deux séances le même jour')); const nd = I.filter(o => !P[o.u].reh).map(o => o.date); if (pain) nd.forEach((x, q) => q && assert.ok(ppDays(nd[q - 1], x) >= 2, tag + ' : jours collés malgré la douleur'));
        for (let k = 0; k < 2 && st.prog2; k++) { duoTurn(); const o = st.prog2 && duoItems().find(q => q.date === today()); if (!o) break; assert.equal(o.u, st.prog.u, tag + ' : tour'); const nx = nextProgSession(); assert.equal(progPlan(nx).st, 'go', tag); if (R(100) < 12) break;
          st.sessions.push({ id: c + '-' + d + k, date: today(), sport: o.s.sport, nom: o.s.nom, dur: 40, sec: 2400, prog: st.prog.id, pu: st.prog.u, items: o.s.items && [{ mv: o.s.items[0].mv, sets: [{ reps: 5, done: true }] }] }); assert.ok(!st.prog.done.includes(o.key)); st.prog.done.push(o.key); st._ts++; n++; const w = ymd(monday(new Date())) + o.u; wk[w] = (wk[w] || 0) + 1; assert.ok(wk[w] <= N[o.u], tag + ' : trop de séances dans la semaine'); }
      }
      const tot = Object.keys(P).map(u => Object.keys(wk).filter(w => w.endsWith(u)).length); assert.ok(tot.every(x => x >= (pain ? 1 : 3)), `${tag} : un des deux est oublié ${tot} ${pain ? 'douleur' : ''} ${JSON.stringify(st.remind)}`); // avec une douleur, le jour d’écart passe avant
    }
    assert.ok(n > 600, 'séances simulées ' + n);
  } finally { globalThis.Date = RD; Object.assign(st, K0); st.profile.jours = j0; KS.forEach(k => { if (K0[k] === undefined) delete st[k]; }); const i = PROGRAMS.findIndex(p => p.id === 'coachp'); if (i >= 0 && !K0.coachProg) PROGRAMS.splice(i, 1); }
});
await t('v25.6 deux programmes : zone en rééducation protégée, partage coach stable, terminé → l’autre continue, limites', () => {
  const st = S(), KS = ['sessions', 'prog', 'prog2', 'pain', 'health', 'myCoach', 'progs', 'duoPick'], K0 = {}; KS.forEach(k => { K0[k] = st[k]; }); const j0 = st.profile.jours, two = PROGRAMS.filter(p => !p.reh && !p.coach && !PDEF[p.id] && p.id !== 'custom').slice(0, 2).map(p => p.id);
  try {
    Object.assign(st, { sessions: [], pain: {}, health: null, progs: [], prog: { id: two[0], start: today(), done: [], v22: 1, u: 'b' }, prog2: { G: { id: 'reh_genou', start: today(), done: [], v22: 1, u: 'a' }, def: null, nom: 'Genou', ic: '' } }); delete st.duoPick;
    assert.ok(careZones().genou >= 2); assert.ok(duoWhyNot2('reh_dos', 'reh_genou') && duoWhyNot2('reh_dos', 'coachp') && !duoWhyNot2('reh_dos', two[0]));
    st.prog2.G.id = two[1]; st.myCoach = { name: 'x', share: { prog: 1 } }; const a = coachPayload().prog.id; pgSwap(); assert.equal(coachPayload().prog.id, a); assert.equal(st.prog.u, 'a');
    st.prog.done = dayAll(PROGRAMS.find(p => p.id === st.prog.id)).map(s => s.key); duoTurn(); assert.equal(st.prog.u, 'b'); assert.equal(st.prog2, null);
  } finally { Object.assign(st, K0); st.profile.jours = j0; KS.forEach(k => { if (K0[k] === undefined) delete st[k]; }); }
});
await t('v26.0 rythme : une seule vérité en reprise, aucun retard, objectif d’avant retrouvé ensuite', () => {
  const s0 = JSON.parse(JSON.stringify(S())); try {
    AUD(); Object.assign(S(), { prog2: null, goalLog: undefined }); S().profile.jours = 3; assert.equal(weekGoal(), 3); assert.equal(careSlow(), true);
    S().pain = {}; assert.equal(weekGoal(), 3); S().profile.jours = 5; assert.equal(weekGoal(), 5); S().pain = { genou: { lvl: 6, since: today() } }; assert.equal(weekGoal(), 3); S().pain = {};
    S().reprise = { on: 1, since: today(), z: ['cheville'] }; const y = new Date().getFullYear(), m = new Date().getMonth();
    for (const id of [null, 'premiers', 'maison', 'perte']) for (const j of [2, 3, 5]) { S().prog = id ? { id, start: today(), done: [], v22: 1 } : null; S().profile.jours = j; const n = `${id} ${j}`;
      assert.equal(wantPerWeek(), 2, n); assert.equal(weekGoal(), 2, n); const M = monthTrack(y, m); assert.ok(M.slow && M.goal === Math.round(2 * M.nd / 7), n); const H = homeCal(1); assert.ok(!/retard/.test(H.replace(/rien à rattraper/, '')) && /2 séances par semaine pendant ta reprise/.test(H), n);
      assert.ok(weekPlan(1).items.length <= 2 && weekPlan(1).want === 2, n); const W = {}; plannedDays().forEach(d => { const k = ymd(monday(parseD(d))); W[k] = (W[k] || 0) + 1; }); assert.ok(Object.values(W).every(x => x <= 2), n + JSON.stringify(W));
      if (id) { const P = progPlan(); assert.equal(P.rate, 2, n); assert.equal(P.pat.length, 2, n); assert.equal(progBehind(P), 0); assert.ok(/cette semaine 0\/2/.test(progCard(nextProgSession())), n); } }
    S().prog = { id: 'reh_cheville', start: today(), done: [], v22: 1 }; const f = PROGRAMS.find(p => p.id === 'reh_cheville').freq; assert.equal(wantPerWeek(), f, 'rééducation : son propre rythme'); assert.equal(weekGoal(), f);
    // objectif personnel et pénalité : jamais de reproche
    S().prog = null; S().goals = [{ id: 'g', titre: '4 séances', type: 'seances', sport: 'all', target: 4, penalite: 'Burpees' }, { id: 'h', titre: 'course', type: 'km', sport: 'course', target: 10 }]; S().sessions = [{ id: 'x', date: ymdAdd(today(), -20), sport: 'muscu', dur: 30, items: [] }]; assert.equal(penMissed().length, 0); assert.equal(goalProgress(S().goals[0]).tg, 2); assert.ok(goalProgress(S().goals[1]).stop);
    // après la reprise : les semaines passées gardent leur objectif, le programme n’est pas en retard
    S().reprise.on = 0; S().profile.jours = 4; S().goalLog = [[ymdAdd(today(), -28), 2], [ymdAdd(today(), -7), 0]]; assert.equal(goalOn(ymdAdd(today(), -10)), 2); assert.equal(goalOn(ymdAdd(today(), -40)), 4); assert.equal(goalOn(today()), 4); assert.equal(weekGoal(-3), 2); assert.equal(weekGoal(-8), 4);
    S().prog = { id: 'fb', start: ymdAdd(today(), -28), done: [], v22: 1 }; assert.equal(progBehind(progPlan()), 1, '4 semaines dont 3 en reprise : une seule compte');
    S().goalLog = undefined; S().reprise = { on: 1, since: ymdAdd(today(), -3), z: [] }; careLog(); assert.deepEqual(S().goalLog, [[ymdAdd(today(), -3), 2]]); S().reprise.on = 0; careLog(); assert.equal(S().goalLog.at(-1)[1], 0); S().reprise.on = 1; careLog(); assert.equal(S().goalLog.length, 1, 'aller-retour le même jour : aucune trace');
  } finally { __ctx.S = s0; }
});
await t('v26.0 deux programmes en reprise : 2 séances au total, réglage habituel gardé', () => {
  const s0 = JSON.parse(JSON.stringify(S())); try {
    AUD(); S().pain = {}; S().health.items = []; S().prog = { id: 'fb', u: 'a', n: 3, start: today(), done: [], v22: 1 }; S().prog2 = { G: { id: 'maison', u: 'b', n: 2, start: today(), done: [], v22: 1 }, nom: 'x', ic: '' }; assert.equal(wantPerWeek(), 5);
    S().reprise = { on: 1, since: today(), z: [] }; assert.equal(wantPerWeek(), 2); duoTotal(); assert.equal(S().profile.jours, 5); const D = duoCalc(); D.W.forEach(w => assert.ok(w.items.length <= 2)); S().reprise.on = 0; assert.equal(wantPerWeek(), 5);
  } finally { __ctx.S = s0; DUO_M = null; }
});
await t('v26.0 séances : jamais deux fois le même exercice (sauf écrit), pauses et soins limités', () => {
  const s0 = JSON.parse(JSON.stringify(S())), K = L; try { L = null;
    const dup = s => { const c = {}; (s.items || []).forEach(it => { (c[it.mv] = c[it.mv] || []).push(it); }); return Object.values(c).filter(x => x.length > 1 && !x.slice(1).every(it => it.again)); };
    const P = [() => AUD(), () => { AUD(); S().reprise = { on: 1, since: today(), z: [] }; }, () => { AUD(); S().pain = {}; S().health.items = []; }, () => { AUD(); S().pain = { genou: { lvl: 5, since: today() } }; S().health.items = []; S().profile.mat = ['salle']; S().profile.start = 'regulier'; }];
    P.forEach((f, i) => { f(); PROGRAMS.filter(p => !p.spec && !p.reh).forEach(p => (p.weeks ? p.weeks.flat() : p.seances).filter(s => s.items).forEach(s => { const g = guardSession(personalize(JSON.parse(JSON.stringify(s)))); assert.equal(dup(g).length, 0, `${i} ${p.id} ${s.nom} : ${dup(g).map(x => x[0].mv)}`); assert.ok(g.items.length, p.id); }));
      Object.keys(SPEC).forEach(k => specSeances(k).forEach(s => { const g = guardSession(personalize(s)); assert.equal(dup(g).length, 0, `${i} ${k} ${s.nom}`); }));
      for (const T of [15, 20, 30, 45, 60]) for (const alt of [0, 1, 2]) { DAY.alt = alt; const D = dayPlan(T), x = durParts(D.s), n = k => +(x.match(new RegExp(k + ' (\\d+)')) || [])[1] || 0; assert.equal(dup(D.s).length, 0); assert.ok(!/installation/.test(x)); if (i < 3 && T >= 30) { assert.ok(n('pauses entre les séries') <= T * .36, `${i} ${T} ${x}`); assert.ok(n('soins') <= Math.max(6, T * .2 + .5), `${i} ${T} ${x}`); } } });
  } finally { DAY.alt = 0; L = K; __ctx.S = s0; }
});
await t('v26.0 icônes : chaque emoji des textes a son icône ; attributs, listes et réactions intacts', () => {
  const keep = /^(🔟|☄|🦁|🐺|🦅|🌋|🐂|🦍|🪵|🗿|🎪)/u, files = ORD.filter(f => !/00-icones/.test(f)), miss = new Set(); // seulement dans les badges et les avatars
  files.forEach(f => (fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').match(EMO_ONE) || []).forEach(e => { if (!emoOf(e) && !keep.test(e)) miss.add(e + ' ' + f); })); assert.deepEqual([...miss], []);
  Object.values(EMO).forEach(v => assert.ok(EMO_IC[v.split('|')[0]], v)); assert.ok(!/fill="(?!none)/.test(Object.values(EMO_IC).join('')), 'jamais d’icône pleine');
  const h = emoHtml('<button aria-label="Ami 💪" onclick="toast(\'✅ ok\')">🔥 Go</button><select><option>🏃 Course</option></select><input placeholder="🔎 Chercher"><span class="em">⏱️</span>'); assert.ok(h.includes('aria-label="Ami 💪"') && h.includes("toast('✅ ok')") && h.includes('<option>Course</option>') && h.includes('placeholder="Chercher"')); assert.ok(/<svg class="i ei s g"/.test(h) && /<span class="em"><svg class="i ei"/.test(h));
  assert.equal(emoHtml(`<b>${emo('👏')} ${emo(emo('💪'))}</b>`), '<b>👏 💪</b>'); assert.equal(emoHtml('a < b 5 €'), 'a < b 5 €');
});
await t('v36.5 charges justes : poids, taille, âge, sexe, ressenti, pause, tempo', () => {
  const S = __ctx.S, k0 = [S.sessions, S.tests, S.tmods, S.profile, S.body, S.lvlLog]; let n = 0;
  const P = o => { S.profile = { sexe: 'h', age: 30, poids: 78, taille: 178, obj: 'muscle', start: 'regulier', mat: ['salle'], sports: [], ...o }; S.tests = []; S.tmods = []; S.body = []; S.sessions = []; S.lvlLog = []; };
  const ses = (j, mv, kg, reps, z = {}, it = {}) => S.sessions.push({ id: 'v' + n++, date: ymdAdd(today(), -j), sport: 'muscu', nom: 'x', rpe: 7, items: [{ mv, target: reps, sets: [1, 2, 3].map(() => ({ kg, reps, done: true, ...z })), ...it }] });
  try {
    // une seule échelle de force : croît avec le poids, mais moins vite ; baisse avec l’âge ; plus grand au même poids = pas moins fort ; « non précisé » entre les deux
    const e = o => { P(o); return estE1('squat').e1; };
    for (const sexe of ['h', 'f', 'n']) for (const taille of [0, 150, 165, 180, 200]) { let a = 0; for (let w = 45; w <= 180; w += 5) { const b = e({ sexe, taille, poids: w }); assert.ok(b > a && b < 400, `${sexe} ${taille} ${w}`); a = b; } assert.ok(e({ sexe, taille, poids: 130 }) < 1.9 * e({ sexe, taille, poids: 65 })); }
    let a = 1e9; for (let age = 15; age <= 90; age += 5) { const b = e({ age }); assert.ok(b <= a && b > 40); a = b; } assert.equal(e({ age: 20 }), e({ age: 35 })); assert.ok(e({ taille: 195, poids: 100 }) > e({ taille: 165, poids: 100 }));
    assert.ok(e({ sexe: 'f' }) < e({ sexe: 'n' }) && e({ sexe: 'n' }) < e({ sexe: 'h' })); assert.equal(e({ poids: 0 }), 0); assert.ok(Number.isFinite(e({ age: '', taille: '', sexe: '' })));
    P(); const T = strTh('dc'); assert.equal(ocTh('dc')[1], T[1]); assert.equal(strScore('dc', T[2] + 1, 78), 5); assert.ok(strScore('dc', T[0] - 1, 78) <= 2);
    // moins que la barre : c’est dit
    P({ sexe: 'f', poids: 60, taille: 165, start: 'debut' }); const it = { mv: 'dc', target: 12, sets: [{ reps: 12, kg: '' }] }; applySuggestions([it]); assert.ok(it.sets[0].kg < 20 && /barre olympique/.test(it.sug.why), JSON.stringify(it.sug)); assert.equal(barNote('dc', 40), ''); assert.equal(barNote('curlincl', 8), '');
    // le ressenti compte quand on change de répétitions ; les records n’en tiennent pas compte
    const chg = (z, tg) => { P(); ses(3, 'dc', 60, 10, z); return suggest('dc', tg).kg; };
    for (const tg of [5, 6, 15]) assert.ok(chg({ feel: 'f' }, tg) >= chg({ feel: 'j' }, tg) && chg({ feel: 'j' }, tg) >= chg({ feel: 'd' }, tg), 'reps ' + tg); assert.ok(chg({ rir: 4 }, 5) > chg({ rir: 0 }, 5)); assert.ok(chg({ feel: 'd' }, 5) >= 60 && chg({ feel: 'f' }, 15) < 60);
    P(); ses(3, 'dc', 60, 10, { rir: 4 }); assert.equal(Math.round(bestE1('dc')), 80); assert.ok(workE1('dc', false) > 80); P(); ses(3, 'dc', 60, 10); assert.equal(Math.round(workE1('dc', false)), 80); assert.equal(rirVu({ feel: 'f', w: 'F' }), 0);
    for (let r = 4, p = 1e9; r <= 15; r++) { P(); ses(3, 'dc', 60, 10, { feel: 'j' }); const k = suggest('dc', r).kg; assert.ok(k <= p, 'plus de répétitions = jamais plus lourd (' + r + ')'); p = k; }
    // réussite facile : deux crans au plus, et jamais plus de +10 % (sauf si un seul cran dépasse déjà)
    for (const mv of ['dc', 'dm', 'squat', 'rowb', 'presse']) for (let kg = 20; kg <= 200; kg += loadStep(mv, kg)) { P(); ses(3, mv, kg, 6, { feel: 'f' }); const k = suggest(mv, 6).kg, un = roundStep(mv, kg + loadStep(mv, kg)); assert.ok(k <= Math.max(kg * 1.1 + .01, un), `${mv} ${kg} → ${k}`); }
    // pause : jamais plus de force après une pause plus longue ; perte moindre si le muscle a travaillé autrement ; davantage après 65 ans
    P(); for (let j = 0, p = 1; j <= 400; j++) { const f = pauseF('squat', j); assert.ok(f <= p && f >= .65); p = f; } const sec = pauseF('squat', 45); [2, 6, 9].forEach(j => ses(j, 'presse', 150, 10)); assert.ok(pauseF('squat', 45) > sec); assert.equal(pauseF('dc', 45), sec); P({ age: 70 }); assert.ok(pauseF('squat', 45) < sec);
    // programme qui alterne 12 et 8 répétitions : chaque genre de séance progresse sur le sien (avant : 17,5 kg pour toujours)
    P({ sexe: 'f', poids: 65, taille: 164, start: 'debut' }); let k = 17.5; for (let i = 0; i < 12; i++) { S.sessions.forEach(x => x.date = ymdAdd(x.date, -4)); ses(4, 'squat', k, i % 2 ? 8 : 12, { feel: 'f' }); k = suggest('squat', i % 2 ? 12 : 8).kg; } assert.ok(k >= 30, 'alternance : ' + k);
    P(); ses(9, 'dc', 60, 8); ses(4, 'dc', 75, 4, { feel: 'd' }); assert.equal(suggest('dc', 8).kg, 62.5, 'comparé à la dernière séance de 8'); P(); ses(40, 'dc', 60, 8); ses(4, 'dc', 75, 4); assert.ok(suggest('dc', 8).kg > 60, 'trop ancienne : recalculé');
    // facile après une charge ratée : on repasse par le cran juste en dessous
    P(); ses(9, 'dc', 60, 8, {}, { sets: [8, 7, 6].map(r => ({ kg: 60, reps: r, done: true })) }); ses(4, 'dc', 55, 8, { feel: 'f' }); assert.equal(suggest('dc', 8).kg, 57.5); P(); ses(4, 'dc', 55, 8, { feel: 'f' }); assert.equal(suggest('dc', 8).kg, 60);
    // vieille meilleure série : ne commande plus la charge
    P(); ses(300, 'dc', 120, 5); ses(3, 'dc', 60, 8); assert.ok(workE1('dc', false) < 90);
    // tempo : baisse avec la durée d’une répétition et leur nombre, dans la fourchette mesurée
    assert.equal(tpFac(''), 1); assert.equal(tpFac('2-0-1-0', 10), 1); for (const r of [1, 5, 8, 12]) assert.ok(tpFac('4-0-1-0', r) > tpFac('6-0-1-0', r) && tpFac('6-0-1-0', r) > tpFac('6-0-4-0', r)); assert.ok(tpFac('4-0-1-0', 1) > tpFac('4-0-1-0', 10)); assert.equal(tpFac('4-0-1-0', 10).toFixed(2), '0.93'); assert.equal(tpFac('5-0-3-0', 10).toFixed(2), '0.83'); const lent = 1 / (1 + 7 * 7 / 4 / 30) * (1 + 7 / 30); assert.ok(Math.abs(tpFac('5-0-3-0', 7) - lent) < .03, 'Wilk 2018 : ' + lent);
  } finally { [S.sessions, S.tests, S.tmods, S.profile, S.body, S.lvlLog] = k0; }
});
await t('v36.5 test cardio : marche rapide par défaut, barème par âge, anciens tests renotés', () => {
  const S = __ctx.S, k0 = [S.tests, S.profile, S.perf, S.body, S.pain, S.easy, S.lvlLog, S.health, S.reprise]; try {
    Object.assign(S, { tests: [], body: [], pain: {}, lvlLog: [], easy: 0, reprise: { on: 0 }, health: { items: [], conds: {} } }); const P = o => S.profile = { sexe: 'h', age: 30, poids: 78, taille: 178, start: 'regulier', sports: [], pratique: [], ...o };
    // jamais un effort à fond proposé d’office à qui ne le pratique pas
    for (const o of [{}, { start: 'debut', sports: ['course'] }, { start: 'peu', endu: 'course' }, { sports: ['muscu', 'foot'] }]) { P(o); assert.equal(testCardioFor(), 'marche', JSON.stringify(o)); } P({ sports: ['course'] }); assert.equal(testCardioFor(), 'cooper'); S.easy = 1; assert.equal(testCardioFor(), 'marche'); S.easy = 0;
    S.health.conds = { hypertension: 1 }; assert.equal(testCardioFor(), 'marche'); S.health.conds = { cardiaque: 1 }; assert.ok(testSkip(TESTS.find(x => x.cardio))); S.health.conds = {};
    // à fond juste après les autres épreuves : l’appli conseille un autre jour
    P(); const ti = TESTS.findIndex(x => x.cardio); TS = { step: 6, res: {}, cardio: 'cooper' }; assert.ok(/un autre jour/.test(testRestHTML(TESTS[ti], ti))); TS.cardio = 'marche'; assert.ok(!/un autre jour/.test(testRestHTML(TESTS[ti], ti))); TS = null;
    // barème par âge : même distance, jamais moins bien noté en vieillissant
    const sc = (age, m, sexe = 'h') => { P({ age, sexe }); return scoreTest({ cooper: m }).scores.cardio; }; assert.equal(sc(25, 2300), 3); assert.equal(sc(45, 1800), 3); assert.equal(sc(35, 1450, 'f'), 2); assert.equal(sc(45, 1600, 'f'), 3);
    for (const sx of ['h', 'f', 'n']) for (let m = 900; m <= 3000; m += 100) for (let g = 18, p = 0; g <= 85; g += 3) { const s = sc(g, m, sx); assert.ok(s >= p, `${sx} ${g} ${m}`); p = s; }
    // marche de Rockport : 45 ans, 80 kg, 15 min, 130 → 38,8 (formule publiée) ; plus lent ou pouls plus haut = moins bien
    P({ age: 45, poids: 80 }); assert.equal(rockport(900, 130).toFixed(1), '38.8'); assert.ok(rockport(1000, 130) < rockport(900, 130) && rockport(900, 150) < rockport(900, 130)); let r = scoreTest({ ct: { t: 'marche', v: 900, fc: 130 } }); assert.equal(r.scores.cardio, 4); assert.ok(!r.info.vma && testResultHTML({ date: today(), ...r }).includes('à 4 ou 5 points près'));
    // renotés une seule fois, sans toucher aux allures ni aux chiffres saisis à la main
    S.perf = { ftp: 260 }; S.tests = [{ date: today(), res: { cooper: 1800 }, scores: { cardio: 2 }, level: 1, v51: 1, v57: 1 }, { date: today(), src: 'saisie', res: { cooper: 1800 }, scores: { cardio: 2 }, level: 1 }]; rescoreTests(); assert.equal(S.tests[0].scores.cardio, 3); assert.equal(S.tests[1].scores.cardio, 2); assert.equal(JSON.stringify(S.perf), '{"ftp":260}');
    assert.equal(TC_OPTS[0][0], 'marche'); assert.equal(TC_OPTS.length, 7);
  } finally { [S.tests, S.profile, S.perf, S.body, S.pain, S.easy, S.lvlLog, S.health, S.reprise] = k0; }
});
await t('v36.6 ton année : semaines, totaux, moments forts vrais, ouverture et invitation', () => {
  const S = __ctx.S, k0 = [S.sessions, S.anVu, S.profile]; let n = 0; const se = (date, o = {}) => S.sessions.push({ id: 'y' + n++, date, sport: 'muscu', nom: 'x', dur: 60, rpe: 6, ...o }), mu = (mv, kg) => ({ items: [{ mv, target: 5, sets: [{ reps: 5, kg, done: true }, { reps: 5, kg: 500, done: false }] }] }), J = (y, m, d) => new Date(y, m - 1, d, 12);
  try {
    S.sessions = []; S.anVu = 0; assert.equal(anCalc(2026, J(2027, 1, 1)), null); assert.deepEqual([...anYears(J(2027, 1, 1))], []); assert.equal(anInvite(J(2027, 1, 1)), ''); assert.ok(/encore 8 semaines/.test(anCase(J(2027, 1, 1))));
    // de la première séance (mercredi 18 novembre) au 31 décembre : 7 semaines, aucun jour perdu ni compté deux fois
    for (let i = 0; i < 7; i++) se(ymdAdd('2026-11-18', i * 7), { dur: 40 + i * 10, ...mu('squat', 60 + i * 5) }); se('2027-01-01', { dur: 600 }); let D = anCalc(2026, J(2027, 1, 1));
    assert.equal(D.w0, '2026-11-16'); assert.equal(D.N, 7); assert.equal(D.wk, 7); assert.equal(D.tot.n, 7); assert.equal(D.tot.min, 490); assert.equal(Math.round(D.tot.t * 1000), 7 * 5 * 75, 'séries non faites ignorées'); assert.ok(D.neuf);
    const T = D.F.map(f => f.t + ' | ' + f.s); assert.ok(T.some(x => x.startsWith('Ton plus haut sommet | 1 h 40, semaine du 28 décembre')), T.join()); assert.ok(T.includes('Squat : 90 kg | 30 décembre') || !T.some(x => /Squat/.test(x)), T.join()); assert.ok(T.includes('Ta première séance | 18 novembre')); assert.ok(!T.some(x => /pause/.test(x)));
    // année finie : 4 semaines suffisent ; année en cours : 8
    assert.deepEqual([...anYears(J(2027, 1, 1))].map(x => x.y), [2026]); assert.ok(!anOk(anCalc(2026, J(2026, 12, 31)), J(2026, 12, 31)), '7 semaines : encore une'); assert.ok(/encore 1 semaine d/.test(anCase(J(2026, 12, 31)))); assert.ok(/Ton année 2026/.test(anCase(J(2027, 1, 1))));
    // invitation : du 26 décembre au 15 janvier, puis plus jamais une fois vue
    assert.ok(/Ton année 2026 est prête/.test(anInvite(J(2027, 1, 1)))); assert.ok(anInvite(J(2027, 1, 15))); assert.equal(anInvite(J(2027, 1, 16)), ''); assert.equal(anInvite(J(2026, 12, 27)), '', 'pas assez de semaines'); S.anVu = 2026; assert.equal(anInvite(J(2027, 1, 1)), ''); S.anVu = 0;
    // une année complète, avec une coupure de 3 semaines et un changement d’heure
    S.sessions = []; se('2025-12-30', mu('dc', 80)); for (let i = 0; i < 52; i++) if (i < 30 || i > 32) { const d = ymdAdd('2026-01-05', i * 7); se(d, mu('dc', i === 20 ? 75 : 50)); se(ymdAdd(d, 2), { sport: 'course', dist: i === 40 ? 21.1 : 8, dur: i === 40 ? 112 : 45 }); } D = anCalc(2026, J(2027, 3, 1));
    assert.equal(D.w0, '2025-12-29'); assert.equal(D.N, 53); assert.ok(!D.neuf); assert.equal(D.L.length, 98, 'le 30 décembre 2025 n’en fait pas partie'); assert.equal(D.C.reduce((a, c) => a + c.min, 0), D.tot.min); const F = D.F.map(f => f.t + ' | ' + f.s);
    assert.ok(F.includes('Ta plus longue course | 21,1 km, 14 octobre') || F.some(x => /sommet/.test(x)), F.join()); assert.ok(F.some(x => x.startsWith('3 semaines de pause | ')), F.join()); assert.ok(!F.some(x => /Couché/.test(x)), 'déjà mieux avant : pas un record'); assert.ok(!F.some(x => /première/.test(x)));
    // jamais deux panneaux l’un sur l’autre, toujours dans l’année ; courbe toujours entre 0 et 1,1, même sans durée
    for (const N of [4, 9, 30, 53]) { const c = anCrete(Array.from({ length: N }, (_, i) => i % 3 * 2)); for (let t = -1; t <= N + 1; t += .1) assert.ok(c(t) > 0 && c(t) < 1.25, `${N} ${t}`); } D.F.forEach((f, i) => { assert.ok(f.x >= 0 && f.x <= D.N); if (i) assert.ok(f.x > D.F[i - 1].x); }); assert.ok(D.F.length <= 8);
    S.sessions = []; for (let i = 0; i < 10; i++) se(ymdAdd('2026-03-02', i * 7), { dur: 0 }); D = anCalc(2026, J(2027, 1, 1)); assert.ok(D.F.every(f => !/NaN|undefined|null/.test(f.t + f.s)) && !/NaN/.test(anRidge(D))); S.sessions.push({ id: 'sansdate' }); assert.ok(anYears(J(2027, 1, 1)).length <= 1);
  } finally { [S.sessions, S.anVu, S.profile] = k0; }
});
await t('v36.8 bilan PDF : chiffres du mois, comparaison à la même date, santé seulement sur accord, mois vide', () => {
  const S = __ctx.S, k0 = [S.sessions, S.body, S.ready, S.tests, S.tmods, S.health, S.goalLog]; let n = 0; const se = (date, o = {}) => S.sessions.push({ id: 'p' + n++, date, sport: 'muscu', nom: 'Haut', dur: 60, rpe: 7, ...o }), sq = kg => ({ items: [{ mv: 'squat', target: 5, sets: [1, 2, 3].map(() => ({ reps: 5, kg, done: true })) }] });
  try {
    S.sessions = []; S.body = []; S.ready = {}; S.tests = []; S.tmods = []; S.health = { items: [], conds: { osteoporose: 1 } };
    let D = pdData('2026-10', {}, '2026-12-20'); assert.equal(D.t.n, 0); assert.ok(/Aucune séance/.test(D.phrase)); assert.equal(D.next[0][0], 'Relancer en douceur'); assert.equal(D.sante.length, 0);
    se('2026-10-05', sq(80)); se('2026-10-28', sq(80)); se('2026-11-03', { ...sq(90), pain: 3 }); se('2026-11-10', { sport: 'course', dist: 8, dur: 48, nom: 'Footing' });
    D = pdData('2026-11', {}, '2026-11-15'); assert.ok(D.cur); assert.equal(D.t.n, 2); assert.equal(D.p.n, 1, 'octobre compté jusqu’au 15'); assert.equal(D.jours.length, 30); assert.equal(D.sem.reduce((a, s) => a + s.n, 0), 2); assert.equal(D.ch[0].s, '5 × 90 kg'); assert.ok(D.ch[0].d > 0 && D.plus.some(x => /maximum/.test(x[1])));
    assert.ok(!/ouleur/.test(JSON.stringify(D.jour))); D = pdData('2026-11', { sante: 1 }, '2026-12-20'); assert.equal(D.p.n, 2, 'mois fini : octobre entier'); assert.ok(/Douleur 3/.test(JSON.stringify(D.jour)) && D.sante.length === 1); assert.ok(D.next.length <= 3 && !/NaN|undefined|null/.test(JSON.stringify([D.next, D.plus, D.jour, D.phrase]))); assert.equal(pdU('≈ 3 🏃 cœur…'), 'env. 3 cœur…');
  } finally { [S.sessions, S.body, S.ready, S.tests, S.tmods, S.health, S.goalLog] = k0; }
});
console.log(`\n${ok} tests réussis`);
