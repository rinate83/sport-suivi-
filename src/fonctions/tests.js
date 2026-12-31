// ===================== Tests de capacités =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// récupération obligatoire entre deux tests : la saisie reste verrouillée tant qu'elle n'est pas faite (ou déclarée faite)
function testRestNeed(t, ti) { return !!(ti && TEST_REST[t.id] && !(TS.restOk || {})[ti]); }
function testRestGo(ti, sec) { TS.restRun = ti; testTimer(sec, 'tR', 1); clearTimeout(TS.restTo); TS.restTo = setTimeout(() => { (TS.restOk = TS.restOk || {})[ti] = 1; if (TS && TS.step === ti + 2) { renderTest(); toast('✅ Récupération terminée : à toi !'); } }, sec * 1000); }
function testRestSkip(ti) { (TS.restOk = TS.restOk || {})[ti] = 1; clearTimeout(TS.restTo); renderTest(); }
// étape facultative ou cardio : on peut la passer, le bilan sera partiel
function testPass(ti) { const t = TESTS[ti]; delete TS.res[t.id]; if (t.cardio) { delete TS.res.cooper; delete TS.res.ruffier; delete TS.res.ct; } TS.step++; renderTest(); }
function testRestHTML(t, ti) {
  const r = t.cardio && !TC_DOUX.includes(TS.cardio) ? [600, 'Juste après les autres tests, un cardio à fond donne un résultat trop bas. Le mieux : passe cette étape et fais-le un autre jour (Santé › Me tester › Tests complémentaires). Sinon, 10 min de repos.'] : t.cardio && TS.cardio === 'marche' ? [180, 'Attends que ton souffle et ton cœur soient redescendus, sinon le pouls à l’arrivée sera trop haut et ta forme sous-estimée.'] : TEST_REST[t.id]; if (!ti || !r) return '';
  return `<div class="card" style="border-color:rgba(56,189,248,.45);margin-bottom:12px"><b>⏸ Ne pas enchaîner : ${restTxt(r[0])} de récupération</b><div class="mu small" style="margin:4px 0 8px;line-height:1.45">${r[1]} ${t.cardio ? '' : careOn() ? 'Sans repos, les résultats suivants seraient faussés.' : 'Chaque test est un effort maximal : sans repos, les résultats suivants seraient faussés.'}</div>
    <div class="row" style="gap:10px;flex-wrap:wrap"><span class="bigclock" id="tR" style="font-size:30px;margin:0">${mmss(r[0])}</span>${(TS.restOk || {})[ti] ? '<b style="color:var(--acT2)">✅ Récupéré</b>' : `<button class="btn sm" onclick="testRestGo(${ti},${r[0]})">${ic('play')}Lancer la récupération</button><button class="btn sm ghost" onclick="testRestSkip(${ti})">J’ai déjà récupéré</button>`}</div>${(TS.restOk || {})[ti] ? '' : '<div class="mu tiny" style="margin-top:6px">La saisie du résultat se débloque à la fin de la récupération.</div>'}</div>`;
}
// ---------- test : 5 s de préparation avant tout chrono ----------
function testPrep(id, go) {
  const e = $('#' + id); let r = 5; beep(660, 100); say('Prépare-toi');
  if (e) { e.classList.add('prep'); e.textContent = 'Prêt… 5'; }
  TS.t = setInterval(() => { r--; const x = $('#' + id); if (!x) return clearInterval(TS.t);
    if (r > 0) { x.textContent = 'Prêt… ' + r; beep(660, 90); } else { clearInterval(TS.t); x.classList.remove('prep'); say('Pars'); go(); } }, 1000);
}
// ---------- test : Ruffier-Dickson guidé (pouls de repos, 30 squats en 45 s au bip, pouls juste après, pouls à 1 min) ----------
function ruffierGuide() {
  clearInterval(TS.t); const steps = [
    ['Allonge-toi, au calme', 300, 'Respire normalement. (Touche « Passer » si tu es déjà au repos depuis 5 min.)'],
    ['Compte ton pouls : P0', 15, 'Deux doigts sur le poignet ou le cou. Compte les battements jusqu’au bip, puis × 4.', 'r0'],
    ['Debout : 30 squats en 45 s', 45, 'Descends à chaque bip (1 squat toutes les 1,5 s), cuisses parallèles au sol, bras tendus devant.', 'sq'],
    ['Tout de suite : P1', 15, 'Debout, sans attendre. Compte jusqu’au bip, puis × 4.', 'r1'],
    ['Allonge-toi', 45, 'Récupère allongé, le pouls sera repris 1 minute après la fin des squats.'],
    ['Compte : P2', 15, 'Toujours allongé. Compte jusqu’au bip, puis × 4.', 'r2']];
  let k = 0;
  const run = () => {
    const [ti, sec, how, tag] = steps[k], box = $('#rgBox'); if (!box) return;
    box.innerHTML = `<div class="mu tiny">Étape ${k + 1} / ${steps.length}</div><b style="font-size:17px">${ti}</b><div class="mu small" style="margin:4px 0">${how}</div><div class="bigclock" id="rgC" style="margin:6px 0">${mmss(sec)}</div>
      <div class="grid2"><button class="btn sm" onclick="clearInterval(TS.t);TS.rgNext()">Passer</button><button class="btn sm ghost" onclick="clearInterval(TS.t);clearInterval(TS.sq);$('#rgBox').innerHTML='';">Arrêter</button></div>`;
    let r = sec; say(ti); beep(880, 160); clearInterval(TS.sq);
    if (tag === 'sq') { let n = 1; TS.sq = setInterval(() => { if (n++ >= 30 || !$('#rgC')) return clearInterval(TS.sq); beep(740, 70); }, 1500); } // 1 squat au bip, toutes les 1,5 s
    TS.t = setInterval(() => {
      r--; const c = $('#rgC'); if (!c) return clearInterval(TS.t); c.textContent = mmss(Math.max(0, r));
      if (r <= 0) { clearInterval(TS.t); beep(990, 400); if (tag && tag[0] === 'r') { const f = $('#' + tag); if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); } toast('Note les battements comptés × 4 dans ' + tag.toUpperCase().replace('R', 'P'), 3500); } TS.rgNext(); }
    }, 1000);
  };
  TS.rgNext = () => { k++; if (k < steps.length) setTimeout(run, k === 3 ? 0 : 400); else { const b = $('#rgBox'); if (b) b.innerHTML = '<b>✅ Terminé.</b> <span class="mu small">Vérifie P0, P1 et P2 puis touche « Suivant ».</span>'; } };
  testPrep('rgStart', run);
}
// ---------- barèmes : recalcul des tests enregistrés avec les nouveaux repères ----------
function rescoreTests() {
  const p0 = JSON.stringify(S.perf || {}); // les allures et la FTP d’aujourd’hui ne sont pas remplacées par celles d’un vieux test
  (S.tests || []).forEach(t => { if (t.v65 || !t.res || t.src === 'saisie') return; const r = scoreTest(t.res); Object.assign(t, { scores: r.scores, avg: r.avg, level: r.level, levelTxt: r.levelTxt, info: r.info, warn: r.warn, elite: r.elite, v51: 1, v57: 1, v65: 1 }); });
  S.perf = JSON.parse(p0);
}
function isPoly(m) { if (!m || ISO.test(m.n)) return false; return (m.pk || []).some(k => ['quadris', 'ischios', 'fessiers', 'dorsaux', 'milieudos', 'pecs', 'lombaires'].includes(k)) || /développé|squat|soulevé|rowing|traction|dips|fente|presse|tirage|pompe|hip thrust|épaulé|arraché/i.test(m.n); }
function bwMax(mv) {
  const t = S.tests.at(-1), R = t ? t.res : {}, m = mvById(mv) || {};
  if (/pompe/.test(mv) || /^Pompes/.test(m.n || '')) return maxFor('pompe') * (mv === 'pompe' ? 1 : mv === 'pompemur' ? 2 : /archer|pike|piqu/.test(mv + m.n) ? .4 : .8);
  if (/^trac/.test(mv) || /Tractions/.test(m.n || '')) return maxFor('tractions');
  if (/squat|fente|bulgare/i.test(m.n || '') && !/barre|haltère/i.test(m.mat || '') && R.squats) return R.squats / 2.2;
  if (/dips/i.test(m.n || '')) return Math.max(3, maxFor('pompe') * .5);
  return 0;
}
// ===================== v17.7 : une seule source pour le niveau et le 1RM =====================
// niveau 1 à 4 : le dernier test de capacités (s'il a moins de 8 mois), sinon le niveau déclaré ;
// si tu as changé de niveau après ton test (« Tu as progressé »), c'est le plus haut des deux qui compte
const START_LVL = { debut: 1, peu: 1, regulier: 2, athlete: 3 };
function lvTxt(t) { return t && NIV[t.level] ? NIV[t.level] : fem((t && t.levelTxt) || ''); } // v20.1 : accord selon le profil actuel, pas celui du jour du test
function userLvl() {
  const t = (S.tests || []).at(-1), sl = START_LVL[(S.profile || {}).start] || 0, tl = t && t.level && daysSince(t.date) <= 240 ? t.level : 0;
  const up = (S.lvlLog || []).filter(x => !x.prog).at(-1), after = up && t && up.t > (Date.parse(t.date) || 0);
  return Math.max(1, Math.min(4, tl ? (after ? Math.max(tl, sl) : tl) : sl || (t && t.level) || 1));
}
// exercice qui se fait sans charge (poids du corps, tapis, élastique…)
function noKgOf(m) { return !m || /^aucun|tapis|mur|chaise|barre fixe|barres parallèles|élastique|mini-bande|sol\b/i.test(m.mat || ''); }
// 1RM estimé : ton historique (séries de 12 rép. max, 5 derniers mois, test de force) ; sinon une estimation selon ton poids, ton niveau et ton sexe
function estE1(mv) {
  const b = workE1m({ mv }); if (b) return { e1: b, src: 'hist' };
  const m = mvById(mv), t = m && strTh(mv); if (!t) return { e1: 0, src: '' };
  const lvl = userLvl(); return { e1: t[Math.min(lvl, 3) - 1] * (lvl >= 4 ? 1.2 : 1), src: 'estim' };
}
// charge pour un nombre de répétitions en gardant « rir » répétitions en réserve (formule d'Epley inversée)
function kgFor(mv, e1, reps, rir) { return e1 && reps ? Math.max(1, roundStep(mv, e1 / (1 + (reps + (rir ?? 2)) / 30))) : 0; }
function prescribe(mv) {
  const m = mvById(mv); if (!m) return null;
  const P = S.profile, t = S.tests.at(-1), lvl = userLvl(), O = RX_OBJ[P.obj] || RX_OBJ.forme, poly = isPoly(m), fem = P.sexe === 'f';
  const timed = m.t || (/(\d+)\s*s\b/.test(m.dose || '') && !/rép|rep/.test(m.dose || '')), noKg = /^aucun|tapis|mur|chaise|barre fixe|barres parallèles|élastique|mini-bande|sol\b/i.test(m.mat || '');
  let sets = lvl >= 3 ? O.s[1] : lvl === 2 ? Math.round((O.s[0] + O.s[1]) / 2) : O.s[0], reps = poly ? O.r[0] + (lvl === 1 ? 2 : 0) : O.r[1] + 2, rest = poly ? O.rest : Math.max(45, Math.round(O.rest * .6 / 15) * 15), kg = '', src = '', sec = null;
  if (m.cat === 'etir') return { sets: 2, sec: 30, rest: 20, why: `2 × 30 s, sans forcer, repos 20 s : étirement en fin de séance.` };
  if (m.t === 600 || m.cat === 'cardio') return { sets: 1, sec: 600, rest: 0, why: `10 min à allure facile (tu peux parler).` };
  if (timed) {
    const g = t && t.res.gainage ? t.res.gainage : 30; sec = Math.max(15, Math.min(90, Math.round(g * (lvl === 1 ? .45 : .55) / 5) * 5)); sets = Math.min(sets, 3); rest = Math.max(30, Math.round(sec * .8 / 15) * 15);
    return { sets, sec, rest, why: `${sets} × ${secTxt(sec)} (≈ la moitié de ton gainage au test${t && t.res.gainage ? ' : ' + t.res.gainage + ' s' : ''}), repos ${restTxt(rest)}.` };
  }
  if (noKg) {
    const mx = bwMax(mv);
    if (mx) { const f = { force: .8, muscle: .7, forme: .6, poids: .6, endurance: .65, mobilite: .5 }[P.obj] || .6; reps = Math.max(1, Math.round(mx * f)); src = ` (${Math.round(f * 100)} % de ton maximum estimé : ${Math.round(mx)})`; }
    if (mx && mx < 3 && /trac/i.test(mv)) return { sets: 4, reps: 1, rest: 120, why: 'Maximum inférieur à 3 tractions : 4 × 1 traction (ou négatives de 5 s), repos 2 min. Le programme « Objectif tractions » est fait pour toi.' };
  } else {
    // charge : d’abord ton historique, sinon une estimation selon le poids de corps et le niveau (même calcul partout : estE1)
    const E = estE1(mv), best = E.e1;
    if (E.src === 'estim') src = ' (charge estimée d’après ton poids et ton niveau : fais une 1re série prudente et ajuste)'; else if (best) src = ` (d’après ta meilleure série : 1RM ≈ ${Math.round(best)} kg)`;
    if (best) { const step = /haltère|kettlebell/i.test(m.mat) ? 1 : 2.5; kg = rnd(best / (1 + (reps + O.rir) / 30), step); src += barNote(mv, kg); }
  }
  const pz = prudZones().filter(z => mvZones(mv).includes(z)); if (pz.length) { if (kg) kg = rnd(kg * .85, /haltère|kettlebell/i.test(m.mat) ? 1 : 2.5); reps = Math.max(reps, poly ? 8 : 12); src += ` (charge réduite : ${pz.map(z => zNom(z).toLowerCase()).join(', ')} à ménager)`; }
  if (S.easy) { sets = Math.min(sets, S.sessions.length < 9 ? 2 : 3); rest = Math.max(rest, 75); if (kg) kg = rnd(kg * .9, /haltère|kettlebell/i.test(m.mat) ? 1 : 2.5); }
  const why = `${sets} × ${reps}${kg ? ` à ${String(kg).replace('.', ',')} kg` : ''}, repos ${restTxt(rest)} · ${O.n}, niveau ${NIV[lvl].toLowerCase()}${poly ? ', exercice poly-articulaire' : ', exercice d’isolation'}${src}.${!kg && !noKg ? ` Charge : un poids qui permet ${reps} répétitions en en gardant ${O.rir} « en réserve ».` : ''}`;
  return { sets, reps, kg, rest, why };
}
function quickInner() {
  const base = libBase(), z = QZ.find(x => x[0] === LX.qz) || QZ[0];
  let h = `<div class="chips hs" style="margin-top:8px">${QZ.map(([k, l]) => `<button class="chip ${LX.qz === k ? 'on' : ''}" onclick="LX.qz='${k}';LX.more=false;libRefresh()">${l}</button>`).join('')}</div>`;
  const row = m => libRow(m).replace('</button>', LX.ids.includes(m.id) ? '<span class="pill ok" style="margin-left:4px">✓</span></button>' : '</button>');
  if (z[0] === 'all') {
    const R = recentMv().map(mvById).filter(m => m && base.includes(m)), E = ESSENTIELS.map(mvById).filter(m => m && base.includes(m) && !R.includes(m));
    if (R.length) h += `<h3 class="sec">🕘 Tes exercices habituels</h3>${R.map(row).join('')}`;
    h += `<h3 class="sec">⭐ Les essentiels</h3>${E.map(row).join('')}<p class="mu tiny" style="text-align:center;margin-top:10px">Choisis un muscle ci-dessus ou cherche par nom (ex. « dev couché », « traction », « fessiers ») parmi ${nFr(catCount().ex)} exercices.</p>`;
    return h;
  }
  const keys = z[2] || [z[0]], f = z[3] || (m => (m.pk || []).some(k => keys.includes(k))), R = base.filter(f).sort((a, b) => (ESSENTIELS.includes(b.id) - ESSENTIELS.includes(a.id)) || (a.ext || 0) - (b.ext || 0) || a.niv - b.niv || a.n.localeCompare(b.n, 'fr'));
  const shown = LX.more ? R : R.slice(0, 20);
  return h + `<div class="mu small" style="margin:10px 4px 6px">${R.length} exercices · les plus courants d’abord</div>${shown.map(row).join('')}${R.length > shown.length ? `<button class="btn w" style="margin-top:8px" onclick="LX.more=true;libRefresh()">Voir les ${R.length - shown.length} autres</button>` : ''}`;
}
function awakeOn() { if (S.noAwake) return; AW.want = true; awakeApply(); }
function awakeOff() { AW.want = !!S.awakeAll && !S.noAwake; if (AW.want) return; try { AW.lock && AW.lock.release(); } catch (e) {} AW.lock = null; if (AW.vid) AW.vid.pause(); }
async function awakeApply() {
  if (!AW.want || document.visibilityState !== 'visible') return;
  if ('wakeLock' in navigator && !AW.lock) { try { AW.lock = await navigator.wakeLock.request('screen'); AW.lock.addEventListener('release', () => { AW.lock = null; }); } catch (e) { AW.lock = null; } }
  if (IOS || !('wakeLock' in navigator)) {
    if (!AW.vid) { const v = document.createElement('video'); v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.setAttribute('aria-hidden', 'true'); v.muted = true; v.loop = true; v.src = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAW+bW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAB9AAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAld0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAB9AAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAfQAAAAAAABAAAAAAHPbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAABAAAAAgABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABem1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAATpzdGJsAAAAtnN0c2QAAAAAAAAAAQAAAKZhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABFUxhdmM2MC4zMS4xMDIgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAALGF2Y0MBQsAK/+EAFWdCwAraewEQAAADABAAAAMAIPEiagEABGjOD8gAAAAQcGFzcAAAAAEAAAABAAAAFGJ0cnQAAAAAAAAKQAAACkAAAAAYc3R0cwAAAAAAAAABAAAAAgAAQAAAAAAUc3RzcwAAAAAAAAABAAAAAQAAABxzdHNjAAAAAAAAAAEAAAABAAAAAQAAAAEAAAAcc3RzegAAAAAAAAAAAAAAAgAAAoYAAAAKAAAAGHN0Y28AAAAAAAAAAgAABgMAAAipAAACkXRyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAIAAAAAAAAH0AAAAAAAAAAAAAAAAQEAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAACRlZHRzAAAAHGVsc3QAAAAAAAAAAQAAB9AAAAQAAAEAAAAAAgltZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAAB9AAABCgFXEAAAAAAAtaGRscgAAAAAAAAAAc291bgAAAAAAAAAAAAAAAFNvdW5kSGFuZGxlcgAAAAG0bWluZgAAABBzbWhkAAAAAAAAAAAAAAAkZGluZgAAABxkcmVmAAAAAAAAAAEAAAAMdXJsIAAAAAEAAAF4c3RibAAAAH5zdHNkAAAAAAAAAAEAAABubXA0YQAAAAAAAAABAAAAAAAAAAAAAQAQAAAAAB9AAAAAAAA2ZXNkcwAAAAADgICAJQACAASAgIAXQBUAAAAAAB9AAAABPwWAgIAFFYhW5QAGgICAAQIAAAAUYnRydAAAAAAAAB9AAAABPwAAACBzdHRzAAAAAAAAAAIAAAAQAAAEAAAAAAEAAAKAAAAAKHN0c2MAAAAAAAAAAgAAAAEAAAABAAAAAQAAAAIAAAAIAAAAAQAAAFhzdHN6AAAAAAAAAAAAAAARAAAAFQAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAcc3RjbwAAAAAAAAADAAAF7gAACIkAAAizAAAAGnNncGQBAAAAcm9sbAAAAAIAAAAB//8AAAAcc2JncAAAAAByb2xsAAAAAQAAABEAAAABAAAAYnVkdGEAAABabWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAtaWxzdAAAACWpdG9vAAAAHWRhdGEAAAABAAAAAExhdmY2MC4xNi4xMDAAAAAIZnJlZQAAAu1tZGF03gIATGF2YzYwLjMxLjEwMgACMEAOAAACbwYF//9r3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE2NCByMzEwOCAzMWUxOWY5IC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAyMyAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTAgcmVmPTEgZGVibG9jaz0xOi0zOi0zIGFuYWx5c2U9MHgxOjB4MSBtZT1oZXggc3VibWU9MiBwc3k9MSBwc3lfcmQ9Mi4wMDowLjcwIG1peGVkX3JlZj0wIG1lX3JhbmdlPTE2IGNocm9tYV9tZT0xIHRyZWxsaXM9MCA4eDhkY3Q9MCBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21hX3FwX29mZnNldD0wIHRocmVhZHM9MSBsb29rYWhlYWRfdGhyZWFkcz0xIHNsaWNlZF90aHJlYWRzPTAgbnI9MCBkZWNpbWF0ZT0xIGludGVybGFjZWQ9MCBibHVyYXlfY29tcGF0PTAgY29uc3RyYWluZWRfaW50cmE9MCBiZnJhbWVzPTAgd2VpZ2h0cD0wIGtleWludD0yNTAga2V5aW50X21pbj0xIHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9MTAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4yMACAAAAAD2WIhAXzn///D0UAAVefgAEYIAcBGCAHARggBwEYIAcBGCAHARggBwEYIAcBGCAHAAAABkGaIBfOdQEYIAcBGCAHARggBwEYIAcBGCAHARggBwEYIAcBGCAH'; v.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:.01;pointer-events:none;z-index:-1'; document.body.appendChild(v); AW.vid = v; }
    if (AW.vid.paused) AW.vid.play().catch(() => {});
  }
}
function testPersist() { if (!TS) return; try { localStorage.setItem(TESTKEY, JSON.stringify({ step: TS.step, res: TS.res, cardio: TS.cardio, cardioSet: TS.cardioSet, at: Date.now() })); } catch (e) {} }
function testClear() { try { localStorage.removeItem(TESTKEY); } catch (e) {} }
function testResume() { let t = null; try { t = JSON.parse(localStorage.getItem(TESTKEY)); } catch (e) {} closeSheet(); if (!t) return; startTest(); Object.assign(TS, { step: t.step, res: t.res || {}, cardio: t.cardio || testCardioFor(), cardioSet: t.cardioSet }); renderTest(); }
// ---------- test de capacités adapté ----------
function testSkip(t) {
  if (t.id === 'tractions' && !(S.profile.mat || []).some(k => ['barre', 'salle'].includes(k))) return 'pas de barre de traction dans ton matériel';
  const Z = careZones(), C = (S.health || {}).conds || {}, st = z => (Z[z] || 0) >= 3, pr = z => (Z[z] || 0) >= 2;
  const r = { pompes: st('epaule') || st('coude') || st('poignet') ? 'épaule, coude ou poignet à protéger' : null, squats: st('genou') || st('hanche') || st('cheville') ? 'genou, hanche ou cheville à protéger' : null,
    gainage: st('dos') || st('epaule') || st('ventre') ? 'dos, épaule ou ventre à protéger' : null, tractions: pr('epaule') || pr('coude') ? 'épaule ou coude à ménager' : null, souplesse: st('dos') ? 'dos à protéger' : null,
    cardio: C.cardiaque || C.vertiges ? 'test d’effort déconseillé sans avis médical' : st('genou') || st('cheville') || st('hanche') || st('jambe') ? 'marche rapide, course et flexions répétées déconseillées pour l’instant' : null }[t.id];
  return r;
}
function testNote(t) {
  const Z = careZones(), pr = z => (Z[z] || 0) >= 2, C = (S.health || {}).conds || {};
  const n = { pompes: pr('epaule') || pr('poignet') || pr('coude') ? 'Fais-les sur les genoux ou mains sur un banc, et arrête à la première gêne.' : '', squats: pr('genou') || pr('hanche') || pr('cheville') || pr('jambe') ? 'Descends seulement jusqu’à une chaise (assis-debout), sans sauter, et arrête à la moindre douleur.' : '',
    gainage: pr('dos') || pr('ventre') ? 'Version genoux au sol, bassin neutre, arrêt dès que le dos tire.' : '', cardio: C.hypertension || C.enceinte || C.asthme || C.diabete || pr('genou') || pr('cheville') || pr('jambe') ? `Préfère la marche rapide (sans course ni flexion), à une allure où tu peux encore parler si besoin${C.asthme ? ', inhalateur à portée de main' : ''}${C.diabete ? ', collation disponible' : ''}.` : '' }[t.id];
  return n ? `<div class="tip" style="border-color:rgba(56,189,248,.5);margin-bottom:10px">🩺 Adapté à ton profil : ${n}</div>` : '';
}
// échauffement du test sans impact ni flexion profonde si une zone est à protéger
function testWarm(L) {
  const Z = careZones(), low = LOWB.some(z => (Z[z] || 0) >= 2), up = ['epaule', 'coude', 'poignet'].some(z => (Z[z] || 0) >= 2);
  return L.map(([n, d]) => low && /^Montées de genoux$/i.test(n) ? ['Balancés de jambes en se tenant au mur', d] : low && /trottin/i.test(n) ? ['Marche sur place active', d] : low && /jumping/i.test(n) ? ['Montées de genoux douces sans sauter (ou vélo)', d] : low && /squat|fente/i.test(n) ? ['Ponts fessiers + mobilité de cheville assise', d] : up && /pompes/i.test(n) ? ['Cercles de bras et poignets, sans appui', d] : [n, d]);
}
// ---------- profil par qualité ----------
function qualProfile(t) {
  t = t || S.tests.at(-1); const sc = t ? t.scores || {} : {}, Q = {}, td = t ? t.date : '';
  const put = (q, s, src, date) => { if (s && (!Q[q] || (date || '') >= (Q[q].date || ''))) Q[q] = { s: Math.max(1, Math.min(5, Math.round(s))), src, date }; };
  const fb = [sc.force_haut, sc.force_bas].filter(Boolean); if (fb.length) put('force', fb.reduce((a, b) => a + b, 0) / fb.length, 'test de base', td);
  put('cardio', sc.cardio, 'test de base', td); put('mobilite', sc.souplesse, 'test de base', td); put('gainage', sc.gainage, 'test de base', td);
  const f = tmLast('force'); if (f) put('force', f.sc, 'test de force', f.date);
  const c = tmLast('cardio'); if (c) put('cardio', c.sc, CARDIO_T[c.t].n, c.date);
  const m = tmLast('mob'); if (m) put('mobilite', m.sc, 'test de mobilité', m.date);
  const s = tmLast('saut'); if (s) put('explo', s.sc, 'saut en longueur', s.date);
  return Q;
}
function progQLvl(p, lvl, t) {
  const Q = qualProfile(t), pick = q => Q[q] ? qLevelOf(Q[q].s) : null;
  const v = ['force', 'muscle'].includes(p.obj) ? pick('force') : p.obj === 'endurance' ? pick('cardio') : p.obj === 'mobilite' ? pick('mobilite') : null;
  return v || lvl;
}
function qualCard(t) {
  const Q = qualProfile(t), K = Object.keys(TMQ).filter(k => Q[k]); if (!K.length) return '';
  return `<div class="card"><b>📊 Mon profil par qualité</b><p class="mu tiny" style="margin:4px 0 8px">Un niveau pour chaque qualité : tes programmes s’adaptent à celle qu’ils travaillent.</p>${K.map(k => `<div class="score"><span>${TMQ[k]}</span><div class="pbar"><i style="width:${Q[k].s * 20}%"></i></div><b style="width:104px;text-align:right;font-size:12px">${NIV[qLevelOf(Q[k].s)]}</b></div><div class="mu tiny" style="margin:2px 0 10px">${SC_WORD[Q[k].s]} · ${esc(Q[k].src)}${Q[k].date ? ' · ' + fmtDate(Q[k].date, { day: 'numeric', month: 'short' }) : ''}</div>`).join('')}</div>`;
}
// ---------- accueil des modules ----------
function tmodDueK() { return Object.keys(TMOD).filter(k => { const l = tmLast(k); return l && daysSince(l.date) >= 56; }); }
function tmodSuggest() {
  const P = S.profile, mat = P.mat || [], o = [];
  if (mat.includes('salle') || mat.includes('halteres') || ['force', 'muscle'].includes(P.obj)) o.push('force');
  o.push('cardio', 'mob'); if (!impactWhy() && (P.obj === 'sport' || (+P.age || 30) < 50)) o.push('saut'); return o;
}
function tmodHub() {
  const sug = tmodSuggest(), due = tmodDueK();
  sheet(`<h2>🔬 Tests complémentaires</h2><p class="mu small" style="line-height:1.5">Facultatifs et courts, à faire quand tu veux (pas le même jour qu’une grosse séance). À refaire toutes les 8 semaines pour mesurer tes progrès.</p>${careTip('Le test de saut est déconseillé pour l’instant. Commence par la mobilité.')}
    ${Object.entries(TMOD).map(([k, m]) => { const l = tmLast(k); return `<button class="li" onclick="tmodStart('${k}')"><span class="em" style="font-size:26px">${m.ic}</span><span class="t"><b>${m.n}${sug.includes(k) && !l ? ' <span class="pill ok" style="font-size:10px">conseillé</span>' : ''}${k === 'saut' && impactWhy() ? ' <span class="pill dan" style="font-size:10px">déconseillé</span>' : due.includes(k) ? ' <span class="pill warn" style="font-size:10px">à refaire</span>' : ''}</b><small>${m.d} · ${l ? 'dernier : ' + esc(tmSummary(l)) : esc(m.why)}</small></span>${ic('right')}</button>`; }).join('')}
    ${qualCard()}`);
}
function tmodInvite() {
  return `<div class="card" style="border-color:rgba(129,140,248,.45)"><b>🔬 Aller plus loin (facultatif)</b><p class="mu small" style="line-height:1.5;margin:6px 0 10px">Le test de base suffit pour démarrer. Si tu fais déjà du sport, des tests courts affinent ton niveau <b>qualité par qualité</b> : charges de départ en salle, allures cardio, mobilité.</p><button class="btn w" onclick="saveTest(true);tmodHub()">Voir les tests complémentaires</button></div>`;
}
function tmodSection() {
  const L = (S.tmods || []).slice().reverse();
  return `${qualCard()}<button class="btn w" style="margin:4px 0 10px" onclick="tmodHub()">🔬 Tests complémentaires (force, cardio, mobilité, saut)</button>${L.length ? L.slice(0, 8).map(m => `<button class="li" onclick="tmodShow('${m.id}')"><span class="em">${TMOD[m.k].ic}</span><span class="t"><b>${esc(tmSummary(m))}</b><small>${TMOD[m.k].n} · ${fmtDate(m.date, { day: 'numeric', month: 'long', year: 'numeric' })}</small></span>${ic('right')}</button>`).join('') : ''}`;
}
function tmodStart(k) { ({ force: tmForce, cardio: tmCardio, mob: tmMob, saut: tmSaut })[k](); }
function tmSave(o) {
  S.tmods = S.tmods || []; o.id = uid(); o.date = today(); S.tmods.push(o); save(); try { syncSoon(true); } catch (e) {}
  confetti(70); tmodShow(o.id, true);
}
function tmSummary(m) {
  if (m.k === 'force') return Object.entries(m.res).map(([mv, x]) => `${(TM_LIFT_N[mv] || mvName({ mv }))} ${Math.round(x.e1)} kg`).join(' · ');
  if (m.k === 'cardio') { const T = CARDIO_T[m.t]; return `${T.n} : ${T.fmt(m.res.v)}`; }
  if (m.k === 'mob') return `Mobilité ${m.res.pts}/8`;
  return `Saut ${m.res.cm} cm`;
}
function tmTimer(sec, id) {
  clearInterval(TMT); let r = sec; beep(880, 150); const el = () => $('#' + id); haptic(20);
  TMT = setInterval(() => { r--; const e = el(); if (!e) return clearInterval(TMT); e.textContent = mmss(Math.max(0, r)); if (r <= 3 && r > 0) beep(660, 100); if (r <= 0) { clearInterval(TMT); beep(990, 600); haptic([80, 60, 80]); } }, 1000);
}
function tmWatch(id, out) {
  if (TMT && TMT.w) { clearInterval(TMT); const s = Math.round((Date.now() - TMT.t0) / 1000); TMT = null; beep(990, 300); const o = $('#' + out); if (o) o.value = s; return; }
  clearInterval(TMT); beep(880, 150); const t0 = Date.now(); TMT = setInterval(() => { const e = $('#' + id); if (!e) return clearInterval(TMT); e.textContent = mmss((Date.now() - t0) / 1000); }, 250); TMT.w = 1; TMT.t0 = t0;
}
function tmForce(eq) {
  const mat = S.profile.mat || []; if (eq) TMF = eq; else TMF = mat.includes('salle') || !mat.includes('halteres') ? 'salle' : 'halteres';
  const bw = bodyKg ? bodyKg() : +S.profile.poids;
  sheet(`<h2>🏋️ Test de force</h2>
    <div class="seg" style="margin:8px 0"><button class="${TMF === 'salle' ? 'on' : ''}" onclick="tmForce('salle')">Barre (salle)</button><button class="${TMF === 'halteres' ? 'on' : ''}" onclick="tmForce('halteres')">Haltères</button></div>
    <div class="tip" style="line-height:1.55">📋 <b>Pour chaque mouvement :</b> échauffe-toi en montant (l’appli calcule les paliers), puis fais <b>une seule série lourde de 3 à 6 répétitions propres</b>, en t’arrêtant quand il te reste 1 répétition. <b>On ne cherche pas le maximum réel</b> : l’appli l’estime. 3 min de repos entre les mouvements. ${TMF === 'salle' ? 'Squat dans une cage avec sécurités, pareur conseillé au développé couché.' : ''}</div>
    ${!bw ? `<label class="f">Ton poids (kg)<input class="in" id="tmBw" type="number" inputmode="decimal" placeholder="75"></label>` : ''}
    ${TM_LIFTS[TMF].map(([mv, n]) => { const r = mvRisk(mv); return `<div class="card" style="padding:12px;margin-top:10px"><div class="row" style="justify-content:space-between"><b>${esc(n)}</b><button class="btn sm ghost" onclick="openMv('${mv}',1)">${ic('info')}Technique</button></div>
      ${r && r.lvl >= 2 ? `<div class="mu small" style="color:#fbbf24;margin:4px 0">🛡️ ${esc(r.why)} : laisse vide.</div>` : ''}
      <div class="grid2"><label class="f">Charge (kg)<input class="in" type="number" inputmode="decimal" id="tmK_${mv}" oninput="tmFLive('${mv}')"></label><label class="f">Répétitions<input class="in" type="number" inputmode="numeric" id="tmR_${mv}" placeholder="3 à 6" oninput="tmFLive('${mv}')"></label></div>
      <div class="mu small" id="tmO_${mv}" style="line-height:1.5">Entre la charge visée pour voir l’échauffement.</div></div>`; }).join('')}
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn" style="flex:1" onclick="tmTimer(180,'tmRest')">⏱️ Repos 3 min</button><div class="bigclock" id="tmRest" style="font-size:24px;margin:0;flex:1;text-align:center">3:00</div></div>
    <button class="btn pri w" style="margin-top:12px" onclick="tmForceSave()">${ic('check')}Enregistrer mes résultats</button>`);
}
function tmFLive(mv) {
  const kg = +String($('#tmK_' + mv).value).replace(',', '.'), r = +$('#tmR_' + mv).value, o = $('#tmO_' + mv); if (!o) return;
  if (!kg) { o.textContent = 'Entre la charge visée pour voir l’échauffement.'; return; }
  const db = TMF === 'halteres', bar = db ? 0 : 20, st = db ? 1 : 2.5, w = [[.5, 5], [.7, 3], [.85, 1]].map(([p, n]) => `${n} × ${String(Math.max(bar, Math.round(kg * p / st) * st)).replace('.', ',')} kg`);
  o.innerHTML = `Échauffement : ${db ? '' : '10 × barre (20 kg) · '}${w.join(' · ')} · puis la série test.${r ? `<br>➡️ 1RM estimé : <b>${Math.round(e1rm(kg, Math.min(r, 12)))} kg</b>${r > 8 ? ' <span style="color:#fbbf24">(au-delà de 8 répétitions, l’estimation est moins précise)</span>' : ''}` : ''}`;
}
function strScore(mv, e1, bw) {
  const t = strTh(mv, bw); if (!t) return 3; const r = e1, [d, i, c] = t;
  return r >= c ? 5 : r >= i ? 4 : r >= d ? 3 : r >= d * .7 ? 2 : 1;
}
function tmForceSave() {
  if ($('#tmBw') && +$('#tmBw').value) { S.profile.poids = +$('#tmBw').value; }
  const bw = bodyKg ? bodyKg() : +S.profile.poids, res = {};
  for (const [mv] of TM_LIFTS[TMF]) { const kg = +String($('#tmK_' + mv).value).replace(',', '.'), r = +$('#tmR_' + mv).value; if (!kg && !r) continue; if (!kg || !r) return toast('Indique la charge ET les répétitions'); if (r > 12) return toast('12 répétitions maximum : prends plus lourd'); if (kg > 500 || kg < 1) return toast('Charge invalide (1 à 500 kg)'); const e1 = e1rm(kg, r); res[mv] = { kg, reps: r, e1: Math.round(e1 * 10) / 10, s: strScore(mv, e1, bw) }; }
  const v = Object.values(res); if (!v.length) return toast('Renseigne au moins un mouvement');
  tmSave({ k: 'force', eq: TMF, bw, res, sc: Math.round(v.reduce((a, x) => a + x.s, 0) / v.length) });
}
// 1RM issu du test (valable 6 mois) : utilisé pour les % du 1RM et les charges au RIR
function tmodE1(mv) { const f = tmList('force').filter(m => daysSince(m.date) <= 180 && m.res[mv]).at(-1); return f ? f.res[mv].e1 : 0; }
function tmCardio(t) {
  if (!t) { const pr = practiced(); t = TMC || (pr.includes('ergo') ? 'row2k' : pr.includes('velo') && !pr.includes('course') ? 'ftp20' : pr.includes('natation') && !pr.includes('course') ? 'nage400' : pr.includes('course') && testCardioFor() !== 'marche' ? 'vma6' : 'marche'); }
  TMC = t; const T = CARDIO_T[t], g = typeof guideRisk === 'function' && t === 'vma6' ? guideRisk({ sp: 'course' }) : '';
  sheet(`<h2>❤️ Test cardio</h2><div class="chips" style="margin:8px 0;flex-wrap:wrap">${Object.entries(CARDIO_T).map(([k, x]) => `<button class="chip ${k === t ? 'on' : ''}" onclick="tmCardio('${k}')">${x.ic} ${x.n}</button>`).join('')}</div>
    ${g ? `<div class="tip" style="border-color:rgba(244,63,94,.5)">⚠️ ${esc(g)}</div>` : ''}${medHigh && medHigh() ? '<div class="tip" style="border-color:rgba(244,63,94,.5)">⚠️ Effort maximal : demande d’abord l’avis de ton médecin.</div>' : ''}
    <p class="small" style="line-height:1.55">${esc(T.how)}</p>
    ${T.timer ? `<div class="bigclock" id="tmC">${mmss(T.timer)}</div><button class="btn w" onclick="tmTimer(${T.timer},'tmC')">${ic('play')}Lancer ${T.timer / 60} min</button>` : ''}
    <label class="f">${T.lab}<input class="in" id="tmV" inputmode="decimal" placeholder="ex. ${T.ph}"></label>${T.fc ? fcRow('tmF') : ''}
    ${T.w && !(bodyKg && bodyKg()) ? '<label class="f">Ton poids (kg)<input class="in" id="tmBw" type="number" inputmode="decimal"></label>' : ''}
    <button class="btn pri w" style="margin-top:12px" onclick="tmCardioSave()">${ic('check')}Enregistrer</button>`);
}
function tmCardioSave() {
  const t = TMC, T = CARDIO_T[t], raw = $('#tmV').value; let v = T.time ? ivParse(raw, 'course') : +String(raw).replace(',', '.');
  if (!v) return toast(T.time ? 'Indique le temps, par ex. 7:45' : 'Indique ton résultat');
  if ($('#tmBw') && +$('#tmBw').value) S.profile.poids = +$('#tmBw').value;
  const a = TM_AGE(), sx = S.profile.sexe === 'f' ? 'f' : 'h', info = {}; let sc;
  if (t === 'marche') { const fc = fcRead('tmF', v); if (!fc) return; info.fc = fc; info.vo2 = Math.round(rockport(v, fc) * 10) / 10; sc = coopScore(vo2ToCoop(info.vo2)); }
  else if (t === 'ftp20') { const bw = bodyKg ? bodyKg() : +S.profile.poids; if (!bw) return toast('Indique ton poids'); info.ftp = Math.round(v * .95); info.wkg = Math.round(info.ftp / bw * 100) / 100; sc = bandHi(info.wkg, T[sx].map(x => x * (1 - .07 * a))); S.perf = S.perf || {}; S.perf.ftp = info.ftp; }
  else if (T.hi) { sc = coopScore(vmaToCoop(v / 100)); info.vma = Math.round(v / 10) / 10; S.perf = S.perf || {}; S.perf.vma = info.vma; }
  else { sc = bandLo(v, T[sx].map(x => x * (1 + .07 * a))); const d = t === 'row2k' ? 2000 : 400; info.p = t === 'row2k' ? `${fmtMS(v / 4)} /500 m` : `${fmtMS(v / 4)} /100 m`;
    S.sessions.push({ id: uid(), date: today(), sport: T.sp, nom: t === 'row2k' ? 'Rameur — test 2 000 m' : 'Natation — test 400 m', dur: Math.max(1, Math.round(v / 60)), sec: v, dist: d, rpe: 10, notes: 'Test cardio' }); if (!S.profile.sports.includes(T.sp)) S.profile.sports.push(T.sp); }
  tmSave({ k: 'cardio', t, res: { v, ...info }, sc });
}
function tmMob() {
  const age = +S.profile.age || 30;
  sheet(`<h2>🧘 Mobilité & équilibre</h2><p class="mu small">4 vérifications simples, sans échauffement intense. Ne force jamais dans la douleur.</p>
    ${MOB_Q.map(q => `<div class="card" style="padding:12px;margin-top:10px"><b>${q.n}</b><p class="mu small" style="margin:4px 0 8px">${esc(q.how)}</p><div class="choice">${q.c.map((c, i) => `<button class="btn ${MOB_ST[q.id] === i ? 'on' : ''}" onclick="MOB_ST.${q.id}=${i};this.parentNode.querySelectorAll('.btn').forEach((b,j)=>b.classList.toggle('on',j===${i}))">${esc(c)}</button>`).join('')}</div></div>`).join('')}
    <div class="card" style="padding:12px;margin-top:10px"><b>Cheville (genou au mur)</b><p class="mu small" style="margin:4px 0 8px">Face au mur, en fente : le genou avant doit toucher le mur, talon au sol. Recule le pied jusqu’à la limite et mesure la distance orteil–mur. Note le côté le plus raide.</p><label class="f">Distance (cm)<input class="in" id="tmAnk" type="number" inputmode="decimal" placeholder="10"></label></div>
    <div class="card" style="padding:12px;margin-top:10px"><b>Équilibre sur une jambe</b><p class="mu small" style="margin:4px 0 8px">Yeux ouverts, bras croisés sur la poitrine, pied levé contre le mollet. Arrête quand le pied touche le sol ou que les bras se décroisent (maximum 45 s). Note la jambe la plus faible.${age >= 60 ? ' Reste près d’un mur ou d’une chaise.' : ''}</p>
      <div class="row" style="gap:8px"><button class="btn" onclick="tmWatch('tmBc','tmBal')">⏱️ Départ / Stop</button><div class="bigclock" id="tmBc" style="font-size:22px;margin:0">00:00</div></div><label class="f">Secondes<input class="in" id="tmBal" type="number" inputmode="numeric" placeholder="30"></label></div>
    <button class="btn pri w" style="margin-top:12px" onclick="tmMobSave()">${ic('check')}Enregistrer</button>`);
}
function tmMobSave() {
  if (MOB_ST.sq == null || MOB_ST.ep == null) return toast('Réponds au squat et aux épaules');
  const ank = +String($('#tmAnk').value).replace(',', '.'), bal = Math.min(45, +$('#tmBal').value || 0), age = +S.profile.age || 30;
  if (!$('#tmAnk').value || !$('#tmBal').value) return toast('Indique la cheville et l’équilibre');
  const pa = ank >= 10 ? 2 : ank >= 6 ? 1 : 0, [g2, g1] = age < 40 ? [40, 25] : age < 60 ? [30, 15] : [20, 10], pb = bal >= g2 ? 2 : bal >= g1 ? 1 : 0;
  const pts = MOB_ST.sq + MOB_ST.ep + pa + pb, sc = pts <= 1 ? 1 : pts <= 3 ? 2 : pts <= 5 ? 3 : pts <= 7 ? 4 : 5;
  tmSave({ k: 'mob', res: { sq: MOB_ST.sq, ep: MOB_ST.ep, ank, bal, pa, pb, pts }, sc });
}
function mobAdvice(r) {
  const a = [];
  if (r.sq === 0) a.push('Squat limité : en attendant, squatte avec les talons surélevés (disque de 2 cm) et ajoute 5 min de mobilité hanches/chevilles avant les jambes.');
  if (r.ep === 0) a.push('Épaules raides : évite le développé militaire lourd et les mouvements bras tendus au-dessus de la tête ; travaille les ouvertures d’épaules (programme Mobilité).');
  else if (r.ep === 1) a.push('Épaules : garde les abdos serrés sur les mouvements au-dessus de la tête pour ne pas creuser le dos.');
  if (r.pa === 0) a.push('Chevilles raides (moins de 6 cm) : étire les mollets chaque jour ; c’est une cause fréquente de douleurs aux genoux en course et en squat.');
  if (r.pb === 0) a.push((+S.profile.age || 30) >= 60 ? 'Équilibre à travailler : 2 × 30 s par jambe chaque jour en te tenant près d’un appui. C’est le meilleur moyen de prévenir les chutes.' : 'Équilibre à travailler : ajoute des exercices sur une jambe (fentes, soulevé de terre une jambe).');
  if (!a.length) a.push('Très bonne mobilité : continue à t’étirer après les séances pour la garder.');
  return a;
}
// ---------- 4. Explosivité ----------
function tmSaut() {
  const st = careList(2).filter(z => [...LOWB, 'dos'].includes(z));
  if (st.length || repOn()) return sheet(`<h2>🦘 Explosivité</h2><div class="card" style="text-align:center"><div style="font-size:40px">🛡️</div><b>Test non conseillé pour l’instant</b><p class="mu small">${esc(careWhy()[0].toUpperCase() + careWhy().slice(1))}. Les sauts seront proposés plus tard.</p></div>`);
  sheet(`<h2>🦘 Saut en longueur sans élan</h2><p class="small" style="line-height:1.55">Après 5 min d’échauffement (montées de genoux, 5 squats sautés légers) : pieds joints derrière une ligne, balance les bras et saute le plus loin possible. <b>Réception stable sur les deux pieds</b>. Mesure de la ligne au talon le plus proche. 3 essais, 1 min de repos entre chaque : garde le meilleur.</p>
    <label class="f">Meilleur saut (cm)<input class="in" id="tmJ" type="number" inputmode="numeric" placeholder="190"></label>
    <button class="btn pri w" style="margin-top:12px" onclick="tmSautSave()">${ic('check')}Enregistrer</button>`);
}
function tmSautSave() {
  const cm = +$('#tmJ').value; if (!cm || cm < 30 || cm > 400) return toast('Indique la distance en cm');
  const a = TM_AGE(), th = (S.profile.sexe === 'f' ? [110, 140, 165, 190] : [150, 180, 210, 240]).map(x => x * (1 - .07 * a));
  tmSave({ k: 'saut', res: { cm }, sc: bandHi(cm, th) });
}
// ---------- résultats d’un module ----------
function tmodShow(id, fresh) {
  const m = (S.tmods || []).find(x => x.id === id); if (!m) return; const all = S.tmods || [], prev = all.slice(0, all.indexOf(m)).filter(x => x.k === m.k && x.t === m.t).at(-1);
  let h = `<h2>${TMOD[m.k].ic} ${TMOD[m.k].n}</h2><div class="mu small">${fmtDate(m.date, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
    <div class="card hero" style="text-align:center;margin-top:10px"><div class="mu small">Résultat</div><div style="font-size:26px;font-weight:800;margin:4px 0">${SC_WORD[m.sc]}</div><div class="mu small">Niveau ${NIV[qLevelOf(m.sc)].toLowerCase()} pour cette qualité</div></div>`;
  if (m.k === 'force') {
    h += `<div class="card">${Object.entries(m.res).map(([mv, x]) => { const p = prev && prev.res[mv]; return `<div class="row" style="justify-content:space-between;padding:6px 0"><span><b>${esc(mvName({ mv }))}</b><br><small class="mu">${x.reps} × ${String(x.kg).replace('.', ',')} kg${m.bw ? ` · ${fr(x.e1 / m.bw, 2)} × poids du corps` : ''}</small></span><span style="text-align:right"><b>1RM ≈ ${Math.round(x.e1)} kg</b>${p ? `<br><small style="color:${x.e1 >= p.e1 ? 'var(--acT2)' : '#fbbf24'}">${x.e1 >= p.e1 ? '+' : ''}${Math.round(x.e1 - p.e1)} kg</small>` : ''}<br><small class="mu">${SC_WORD[x.s]}</small></span></div>`; }).join('')}</div>
      <div class="tip">✅ Les charges de tes programmes sont maintenant calculées sur ces valeurs (séries en % du 1RM et au RIR). Max d’entraînement pour le 5/3/1 (90 %) : ${Object.entries(m.res).map(([mv, x]) => `${TM_LIFT_N[mv] || mv} ${String(r25(x.e1 * .9)).replace('.', ',')} kg`).join(' · ')}.</div>`;
  } else if (m.k === 'cardio') {
    const T = CARDIO_T[m.t], r = m.res, p = prev && !T.fc && prev.res.v;
    h += `<div class="card"><b>${T.ic} ${T.n} : ${T.fmt(r.v)}</b>${p ? ` <small style="color:${(T.hi ? r.v >= p : r.v <= p) ? 'var(--acT2)' : '#fbbf24'}">(avant : ${T.fmt(p)})</small>` : ''}<div class="mu small" style="margin-top:6px;line-height:1.8">
      ${r.vma ? `VMA ≈ <b>${String(r.vma).replace('.', ',')} km/h</b><br>Endurance (70 %) : <b>${pace(60 / (r.vma * .7))}/km</b> · Seuil (85 %) : <b>${pace(60 / (r.vma * .85))}/km</b> · VMA : <b>${pace(60 / r.vma)}/km</b>` : ''}
      ${r.ftp ? `FTP ≈ <b>${r.ftp} W</b> (${String(r.wkg).replace('.', ',')} W/kg)<br>Endurance : <b>${Math.round(r.ftp * .6)}–${Math.round(r.ftp * .75)} W</b> · Seuil : <b>${Math.round(r.ftp * .9)}–${Math.round(r.ftp * 1.05)} W</b>` : ''}
      ${r.vo2 ? `VO₂max estimée : <b>${fr(r.vo2, 0)}</b> ml/kg/min, à 4 ou 5 points près (pouls à l’arrivée : ${r.fc})${prev && prev.res.vo2 ? `, avant : ${fr(prev.res.vo2, 0)}` : ''}` : ''}
      ${r.p ? `Allure : <b>${r.p}</b> — enregistrée dans tes séances et tes records.` : ''}</div></div>
      ${r.vma ? '<div class="tip">✅ VMA enregistrée : le fractionné GPS guidé et tes programmes de course utilisent ces allures.</div>' : ''}`;
  } else if (m.k === 'mob') {
    const r = m.res; h += `<div class="card"><div class="mu small" style="line-height:1.8">Squat : <b>${['limité', 'correct', 'complet'][r.sq]}</b> · Épaules : <b>${['raides', 'correctes', 'libres'][r.ep]}</b><br>Cheville : <b>${r.ank} cm</b> · Équilibre : <b>${r.bal} s</b> · Total <b>${r.pts}/8</b></div></div><h3 class="sec">💡 Conseils</h3>${mobAdvice(r).map(t => `<div class="tipx">${esc(t)}</div>`).join('')}`;
  } else {
    const p = prev && prev.res.cm; h += `<div class="card"><b>Saut : ${m.res.cm} cm</b>${p ? ` <small style="color:${m.res.cm >= p ? 'var(--acT2)' : '#fbbf24'}">(avant : ${p} cm)</small>` : ''}<p class="mu small" style="margin:6px 0 0">Pour progresser : squats sautés, fentes sautées et soulevé de terre, 2 fois par semaine, sur des séries courtes et rapides.</p></div>`;
  }
  h += qualCard() + `<div class="grid2" style="margin-top:12px"><button class="btn" onclick="tmodHub()">Autres tests</button><button class="btn pri" onclick="closeSheet();go('programmes')">Mes programmes</button></div>`;
  if (!fresh) h += `<button class="btn ghost w" style="margin-top:8px;color:#f87171" onclick="ask('Supprimer ce résultat ?').then(o=>{if(o){S.tmods=S.tmods.filter(x=>x.id!=='${m.id}');save();closeSheet();render()}})">Supprimer ce résultat</button>`;
  sheet(h); if (fresh) render();
}
// rappel à l’accueil : un module de plus de 8 semaines
function tmodDueCard() {
  const d = tmodDueK(); if (!d.length || retestDue()) return '';
  return `<div class="card row" onclick="tmodHub()" style="cursor:pointer"><div class="em" style="font-size:26px">🔬</div><div style="flex:1"><b>8 semaines depuis ton test ${d.map(k => TMOD[k].n.toLowerCase()).join(', ')}</b><div class="mu small">Refais-le pour mesurer tes progrès.</div></div>${ic('right')}</div>`;
}
/* ---------------------- TEST INITIAL : cardio adapté au sport pratiqué ---------------------- */
/* v36.5 : la marche rapide par défaut (« beaucoup trop dur », Nat 31/12/2026) ; un test à fond seulement dans le sport d’endurance déclaré, et jamais pour débuter, en reprise ou avec une douleur */
function testCardioFor() {
  if (runBlock() || careLow().length || repOn() || medHigh() || S.easy || userLvl() < 2) return 'marche';
  const e = S.profile.endu; if (e) return { course: 'cooper', velo: 'ftp20', natation: 'nage400', ergo: 'row2k', tri: 'cooper' }[e] || 'marche';
  const pr = (S.profile.pratique || []).concat(S.profile.sports || []), has = k => pr.includes(k);
  if (has('ergo') || has('aviron')) return 'row2k'; if (has('course')) return 'cooper'; if (has('velo')) return 'ftp20'; if (has('natation')) return 'nage400';
  return 'marche';
}
function testCardioChips() {
  const rec = testCardioFor(), sp = { cooper: 'course', vma6: 'course', ftp20: 'vélo', nage400: 'natation', row2k: 'rameur' }[rec];
  return `<div class="tip" style="margin-top:12px">${sp ? `🎯 Test choisi pour ton sport (${sp}) : un effort à fond, qui mesure ta forme là où tu t’entraînes. Trop dur aujourd’hui ? Prends la marche rapide.` : '🚶 Marche rapide conseillée : sans courir et sans aller au maximum. Les autres, sauf Ruffier, sont des efforts à fond, pour ceux qui s’entraînent déjà dans ce sport.'}</div>
    <div class="chips" style="margin-top:10px;flex-wrap:wrap">${TC_OPTS.filter(([k]) => !(runBlock() && ['cooper', 'vma6'].includes(k))).map(([k, l]) => `<button class="chip ${TS.cardio === k ? 'on' : ''}" onclick="TS.cardio='${k}';renderTest()">${l}${k === rec ? ' ⭐' : ''}</button>`).join('')}</div>`;
}
/* marche rapide : le pouls à l’arrivée, et le poids s’il manque */
const fcRow = (id, v) => `<label class="f">Pouls à l’arrivée (battements par minute)<input class="in" id="${id}" type="number" inputmode="numeric" placeholder="ex. 132" value="${v || ''}"></label><p class="mu tiny" style="margin:6px 0 8px;line-height:1.45">Sans attendre : lis ta montre, ou compte 15 secondes et multiplie par 4.</p>${bodyKg() ? '' : '<label class="f">Ton poids (kg)<input class="in" id="tmBw" type="number" inputmode="decimal" placeholder="75"></label>'}`;
function fcRead(id, v) {
  if ($('#tmBw') && +$('#tmBw').value) S.profile.poids = +$('#tmBw').value; const f = +$('#' + id).value;
  if (v < 480 || v > 2400) return toast('Indique un temps entre 8 et 40 minutes, par ex. 15:30'); if (!(f >= 60 && f <= 220)) return toast('Indique ton pouls à l’arrivée'); if (!bodyKg()) return toast('Indique ton poids'); return f;
}
function testSportCardio(t) {
  const T = CARDIO_T[t], v = TS.res.ct && TS.res.ct.t === t ? TS.res.ct.v : '';
  return `<p class="mu small" style="margin-top:10px">${esc(T.how)}</p>${t === 'ftp20' ? '<p class="mu tiny">Pas de capteur de puissance ni de vélo qui affiche les watts ? Choisis plutôt la marche rapide.</p>' : ''}
    ${T.fc ? `<div class="bigclock" id="tC">00:00</div><div class="grid2"><button class="btn" onclick="testWatch('tC')">${ic('play')}Départ</button><button class="btn" onclick="testWatchStop()">${ic('check')}Arrivée</button></div>` : ''}${T.timer ? `<div class="bigclock" id="tC">${bkClk(T.timer)}</div><button class="btn w" onclick="testTimer(${T.timer},'tC')">${ic('play')}Lancer ${T.timer / 60} min</button>` : ''}
    <label class="f">${T.lab}<input class="in" id="tV" inputmode="${T.time ? 'text' : 'decimal'}" placeholder="ex. ${T.ph}" value="${v ? (T.time ? fmtMS(v) : v) : ''}"></label>${T.fc ? fcRow('tF', (TS.res.ct || {}).fc) : ''}`;
}
/* note de 1 à 5 avec les mêmes repères (selon le sexe et l’âge) que les tests cardio du suivi */
function testSportScore(ct, sc, sx) {
  const T = CARDIO_T[ct.t], a = TM_AGE(), info = {};
  if (ct.t === 'marche') { info.vo2 = rockport(ct.v, ct.fc); sc.cardio = coopScore(vo2ToCoop(info.vo2)); return info; }
  if (ct.t === 'ftp20') { const bw = bodyKg() || +S.profile.poids || 70; info.ftp = Math.round(ct.v * .95); info.wkg = Math.round(info.ftp / bw * 100) / 100; sc.cardio = bandHi(info.wkg, T[sx].map(x => x * (1 - .07 * a))); S.perf = S.perf || {}; S.perf.ftp = info.ftp; }
  else if (T.hi) { sc.cardio = coopScore(vmaToCoop(ct.v / 100)); info.vma = ct.v / 100; S.perf = S.perf || {}; S.perf.vma = Math.round(info.vma * 10) / 10; }
  else { sc.cardio = bandLo(ct.v, T[sx].map(x => x * (1 + .07 * a))); info.p = ct.t === 'row2k' ? `${fmtMS(ct.v / 4)} /500 m` : `${fmtMS(ct.v / 4)} /100 m`; }
  return info;
}
function knownStats() {
  const p = perf(), f = (id, lab, ph, v, mode = 'decimal') => `<label class="f">${lab}<input class="in" id="kn_${id}" inputmode="${mode}" placeholder="${ph}" value="${v || ''}"></label>`;
  const e1 = mv => { const m = tmList('force').filter(x => x.res[mv]).at(-1); return m ? Math.round(m.res[mv].e1) : ''; };
  sheet(`<h2>✍️ J’ai déjà mes chiffres</h2><p class="mu small">Tu fais déjà du sport et connais tes valeurs ? Entre celles que tu as (toutes sont facultatives) : l’appli s’en sert comme d’un test pour tes zones, allures, charges et programmes. Mets des valeurs <b>récentes</b> (moins de 3 mois).</p>
    <h3 class="sec">❤️ Cœur</h3><div class="grid2">${f('fcmax', 'FC max', '190', S.perf && S.perf.fcmax, 'numeric')}${f('fcrep', 'FC au repos', '52', p.fcrep, 'numeric')}</div>${f('vo2', 'VO₂max (montre ou labo, ml/kg/min)', '52', S.perf && S.perf.vo2)}
    <h3 class="sec">🏃 Course</h3><div class="grid2">${f('vma', 'VMA (km/h)', '16,5', S.perf && S.perf.vma)}<div></div>
      <label class="f">ou un chrono récent<select class="in" id="kn_rd">${KN_RUN.map(([d, n]) => `<option value="${d}" ${d === 10 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${f('rt', 'Temps (h:mm:ss)', '45:00', '', 'text')}</div>
    <h3 class="sec">🚴 Vélo</h3><div class="grid2">${f('ftp', 'FTP (watts)', '250', p.ftp, 'numeric')}<div></div></div>
    <h3 class="sec">🏊 Natation · 🚣 Rameur</h3><div class="grid2">${f('n400', '400 m nage libre', '7:30', '', 'text')}${f('r2k', '2 000 m rameur', '7:40', '', 'text')}</div>
    <h3 class="sec">🏋️ Force (1RM = charge max sur 1 répétition)</h3><div class="grid2">${f('squat', 'Squat 1RM (kg)', '100', e1('squat'))}${f('dc', 'Développé couché 1RM', '80', e1('dc'))}${f('sdt', 'Soulevé de terre 1RM', '130', e1('sdt'))}${f('dm', 'Développé militaire 1RM', '50', e1('dm'))}
      ${f('trac', 'Tractions max (rép.)', '12', '', 'numeric')}${f('pomp', 'Pompes max (rép.)', '40', '', 'numeric')}</div>
    <p class="mu tiny">Tu connais plutôt une série (ex. 90 kg × 5) ? Fais le test de force guidé : l’appli estime le 1RM.</p>
    <button class="btn pri w" style="margin-top:10px" onclick="knownSave()">${ic('check')}Enregistrer mes chiffres</button>`);
}
function knownSave() {
  const num = (id, a, b) => { const e = $('#kn_' + id); if (!e || !String(e.value).trim()) return null; const v = +String(e.value).replace(',', '.'); if (!(v >= a && v <= b)) throw new Error(e.closest('label').firstChild.textContent.trim()); return v; };
  const tim = (id, a, b) => { const e = $('#kn_' + id); if (!e || !String(e.value).trim()) return null; const v = triSec(e.value); if (!(v >= a && v <= b)) throw new Error(e.closest('label').firstChild.textContent.trim()); return v; };
  let V; try { V = { fcmax: num('fcmax', 120, 230), fcrep: num('fcrep', 30, 110), vo2: num('vo2', 20, 95), vma: num('vma', 8, 26), rt: tim('rt', 600, 8 * 3600), ftp: num('ftp', 60, 600), n400: tim('n400', 200, 1800), r2k: tim('r2k', 330, 1200),
    squat: num('squat', 10, 450), dc: num('dc', 10, 350), sdt: num('sdt', 10, 500), dm: num('dm', 5, 250), trac: num('trac', 0, 80), pomp: num('pomp', 0, 200) }; }
  catch (e) { return toast('Valeur improbable : ' + e.message, 4000); }
  if (V.rt && !V.vma) { const d = +$('#kn_rd').value, k = KN_RUN.find(x => x[0] === d)[2]; V.vma = Math.round(d / (V.rt / 3600) / k * 10) / 10; }
  if (!Object.values(V).some(v => v != null)) return toast('Entre au moins une valeur');
  const P = S.perf = S.perf || {}, bw = bodyKg() || +S.profile.poids || 0, sx = S.profile.sexe === 'f' ? 'f' : 'h', push = o => { S.tmods = S.tmods || []; S.tmods.push({ id: uid(), date: today(), src: 'saisie', ...o }); };
  ['fcmax', 'fcrep', 'vo2', 'vma', 'ftp'].forEach(k => { if (V[k] != null) P[k] = V[k]; });
  /* chaque valeur cardio devient un résultat de test (mêmes repères que les tests guidés) */
  const card = []; if (V.vma) card.push({ t: 'vma6', v: Math.round(V.vma * 100) }); if (V.ftp) card.push({ t: 'ftp20', v: Math.round(V.ftp / .95) }); if (V.n400) card.push({ t: 'nage400', v: V.n400 }); if (V.r2k) card.push({ t: 'row2k', v: V.r2k });
  card.forEach(c => { const sc = {}, info = testSportScore(c, sc, sx); push({ k: 'cardio', t: c.t, res: { v: c.v, ...info }, sc: sc.cardio }); });
  const res = {}; ['squat', 'dc', 'sdt', 'dm'].forEach(mv => { if (V[mv]) res[mv] = { kg: V[mv], reps: 1, e1: V[mv], s: strScore(mv, V[mv], bw) }; });
  if (Object.keys(res).length) push({ k: 'force', eq: 'salle', bw, res, sc: Math.round(Object.values(res).reduce((a, x) => a + x.s, 0) / Object.keys(res).length) });
  /* niveau global : comme le test de départ, avec ce qui a été saisi */
  const tr = {}; if (V.pomp != null) tr.pompes = V.pomp; if (V.trac != null) tr.tractions = V.trac;
  const best = card.map(c => { const sc = {}; testSportScore(c, sc, sx); return [sc.cardio, c]; }).sort((a, b) => b[0] - a[0])[0]; if (best) tr.ct = best[1]; else if (V.vo2) tr.cooper = Math.round(V.vo2 * 44.73 + 504.9);
  const r = scoreTest(tr), sc = r.scores;
  if (res.squat || res.sdt) sc.force_bas = Math.max(...[res.squat, res.sdt].filter(Boolean).map(x => x.s));
  const up = [res.dc, res.dm].filter(Boolean).map(x => x.s); if (up.length) sc.force_haut = sc.force_haut ? Math.round((sc.force_haut + Math.max(...up)) / 2) : Math.max(...up);
  const vals = Object.values(sc);
  if (vals.length) { r.avg = vals.reduce((a, b) => a + b, 0) / vals.length; const mn = Math.min(...vals); r.level = r.avg >= 3.9 && mn >= 3 && vals.length >= 3 ? 3 : r.avg >= 2.8 ? 2 : 1; if (r.level === 3 && r.avg >= 4.6 && Object.keys(r.elite || {}).length >= 1) r.level = 4; r.levelTxt = NIV[r.level];
    S.tests.push({ date: today(), age: +S.profile.age || null, ...r, src: 'saisie' }); }
  S.skipTest = true; save(); closeSheet(); render(); try { syncSoon(true); } catch (e) {}
  toast(`✅ Chiffres enregistrés${vals.length ? ' · niveau ' + r.levelTxt : ''} : zones, allures et charges mises à jour`, 4500);
}
function testEvo() {
  const T = S.tests.filter(t => t.scores); if (T.length < 2) return '';
  return `<div class="card"><b>📈 Évolution de tes capacités</b><canvas class="ch" id="testEvo" height="170" style="margin-top:8px"></canvas><div class="legend">${Object.entries(QUAL).map(([k, n], i) => `<span><i style="background:${QCOL[i]}"></i>${n}</span>`).join('')}</div></div>`;
}
function startTest() {
  closeSheet(); TS = { step: 0, res: {}, cardio: testCardioFor() }; awakeOn();
  const el = document.createElement('div'); el.id = 'live'; el.className = 'live'; document.body.appendChild(el); document.body.style.overflow = 'hidden'; renderTest();
}
// une douleur ou une reprise : on ne demande jamais un maximum
const tNom = t => careOn() ? t.nom.replace(/ maximum/, ' sans forcer') : t.nom;
function testShell(title, body, foot) {
  const n = TESTS.length + 3;
  $('#live').innerHTML = `<div class="lh"><button class="back btn sm ghost" aria-label="Quitter le test" onclick="ask('Quitter le test ?').then(o=>{if(o){endTest()}})">${ic('x')}</button><div style="flex:1"><div class="test-step">Test de capacités · étape ${TS.step + 1}/${n}</div><b>${title}</b></div></div>
    <div class="pbar" style="margin:0 16px;height:5px"><i style="width:${(TS.step + 1) / n * 100}%"></i></div><div style="padding:16px">${body}</div>
    <div style="position:fixed;left:0;right:0;bottom:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--bg) 30%)"><div style="max-width:620px;margin:0 auto" class="grid2">${foot}</div></div>`;
}
function endTest() { testClear(); awakeOff(); clearInterval(TS && TS.t); clearInterval(TS && TS.sq); TS = null; const el = $('#live'); if (el) el.remove(); document.body.style.overflow = ''; render(); }
function renderTest() {
  testPersist(); clearInterval(TS.t); const P = S.profile, st = TS.step;
  const back = st ? `<button class="btn" onclick="TS.step--;renderTest()">Retour</button>` : '<span></span>';
  const care = careOn() ? careTip('Va à ton rythme : arrête chaque test dès la première gêne, sans chercher le maximum. Aucun saut ni course. Tu peux passer chaque étape.') : '';
  const pass = f => `<button class="btn ghost w" style="margin-top:10px" onclick="${f}">Passer cette étape</button>`;
  if (st === 0) return testShell('Ton profil', `${care}<p class="mu">Ces informations servent à comparer tes résultats aux repères de ton âge et à choisir le bon programme.</p>
      <div class="grid2"><label class="f">Prénom<input class="in" id="tP" value="${esc(P.prenom)}"></label>${birthInput('tA')}</div>
      <div class="grid3"><label class="f">Sexe<select class="in" id="tS"><option value="" ${!P.sexe ? 'selected' : ''} disabled>Choisir…</option><option value="h" ${P.sexe === 'h' ? 'selected' : ''}>Homme</option><option value="f" ${P.sexe === 'f' ? 'selected' : ''}>Femme</option><option value="n" ${P.sexe === 'n' ? 'selected' : ''}>Ne pas préciser</option></select></label><label class="f">Poids (kg)<input class="in" type="number" id="tW" value="${P.poids || ''}"></label><label class="f">Taille (cm)<input class="in" type="number" id="tH" value="${P.taille || ''}"></label></div>
      <label class="f">Objectif principal<select class="in" id="tO">${Object.entries(OBJ).map(([k, v]) => `<option value="${k}" ${P.obj === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="f">Séances possibles par semaine<select class="in" id="tJ">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option ${+P.jours === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="f">Tu pratiques un sport ? (préparation spécifique)</label>${sportChips(P.pratique || [], 'tSp')}
      <label class="f">Sport d’endurance principal (pour adapter le test cardio)<select class="in" id="tEn">${[['', 'Aucun en particulier'], ['course', '🏃 Course à pied'], ['velo', '🚴 Vélo'], ['natation', '🏊 Natation'], ['ergo', '🚣 Rameur / aviron'], ['tri', '🏊🚴🏃 Triathlon']].map(([k, l]) => `<option value="${k}" ${(P.endu || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="f">Matériel disponible</label><div class="chips" style="flex-wrap:wrap">${[['aucun', 'Rien (maison)'], ['halteres', 'Haltères'], ['kb', 'Kettlebell'], ['barre', 'Barre de traction'], ['salle', 'Salle de sport'], ['piscine', 'Piscine'], ['velo', 'Vélo']].map(([k, v]) => `<button class="chip ${P.mat.includes(k) ? 'on' : ''}" onclick="obMat(this)" data-m="${k}">${v}</button>`).join('')}</div>
      <button class="btn w" style="margin-top:12px" onclick="endTest();setTimeout(knownStats,200)">✍️ Sportif ? Entre directement tes chiffres connus (FTP, VMA, 1RM…)</button>
      <div class="tip" style="margin-top:14px">⚠️ En cas de problème de santé, de douleur ou de reprise après une longue pause, demande l’avis d’un médecin avant les tests d’effort maximal.</div>`,
    `<button class="btn" onclick="TS.step++;renderTest()">Passer</button><button class="btn pri" onclick="saveTestProfile()">Continuer</button>`);
  if (st === 1) return testShell('Échauffement — 6 minutes', `${care}<p class="mu">${careOn() ? 'Indispensable pour préparer tes articulations. Suis le minuteur, sans douleur.' : 'Indispensable avant de pousser au maximum. Suis le minuteur.'}</p>
      ${testWarm([['Marche sur place puis trottinement', '1 min'], ['Jumping jacks', '1 min'], ['Rotations d’épaules et de hanches', '1 min'], ['10 squats lents + 10 fentes (5 par jambe)', '1 min 30'], ['5 pompes faciles (genoux)', '30 s'], ['Montées de genoux', '1 min']]).map(([a, b]) => `<div class="block"><span class="ck"></span><div style="flex:1"><b>${a}</b><div class="mu small">${b}</div></div></div>`).join('')}
      <div class="tip" style="margin-top:10px">📋 <b>Déroulé :</b> les tests se font dans l’ordre, <b>sans les enchaîner</b>. ${typeof medHigh === 'function' && medHigh() ? 'Avec ton profil santé, <b>ne va pas à l’épuisement</b> : arrête chaque test dès que l’effort devient dur (7/10) et ne bloque jamais la respiration. ' : careOn() ? 'Avec ta zone à ménager, <b>ne cherche pas le maximum</b> : arrête à la première gêne. ' : 'Chacun est un effort maximal. '}L’appli t’indique le temps de récupération avant chaque test (1 à 3 min) avec un minuteur. Chaque chrono démarre après 5 s de préparation.</div><div class="bigclock" id="tC">06:00</div><button class="btn w" onclick="testTimer(360,'tC',1)">${ic('play')}Lancer le minuteur</button>${pass('TS.step++;renderTest()')}`,
    `${back}<button class="btn pri" onclick="TS.step++;renderTest()">✅ Échauffement fait</button>`);
  const ti = st - 2;
  if (ti < TESTS.length) {
    const t = TESTS[ti], m = mvById(t.mv), v = TS.res[t.id], skip = testSkip(t);
    if (skip) return testShell(tNom(t), `${/matériel/.test(skip) ? `<div class="card" style="text-align:center"><div style="font-size:40px">⏭️</div><b>Étape sautée</b><p class="mu small">${esc(skip[0].toUpperCase() + skip.slice(1))} : ce test n’est pas nécessaire. Le reste du bilan reste valable.</p></div>` : `<div class="card" style="text-align:center"><div style="font-size:40px">🛡️</div><b>Test non réalisé pour te protéger</b><p class="mu small">${esc(skip[0].toUpperCase() + skip.slice(1))}. Ce point sera évalué plus tard, quand ton état le permettra. Le reste du test reste valable.</p></div>`}`, `${back}<button class="btn pri" onclick="delete TS.res['${t.id}'];TS.step++;renderTest()">${ti === TESTS.length - 1 ? 'Voir mes résultats' : 'Test suivant'}</button>`);
    if (t.cardio && !TS.cardioSet) { TS.cardioSet = 1; TS.cardio = testCardioFor(); }
    let body = `${care}${testRestHTML(t, ti)}${testNote(t)}${t.cardio && TS.cardio !== 'cooper' ? '' : mvImg(t.img || t.mv, 'big')}<p>${esc(t.how)}</p>${m && !t.img && !(t.cardio && TS.cardio !== 'cooper') ? `<button class="btn sm" onclick="openMv('${m.id}',1)">${ic('info')}Technique : ${esc(m.n)}</button>` : ''}${t.f_note && P.sexe === 'f' ? `<p class="mu small">${t.f_note}</p>` : ''}`;
    if (t.choices) body += `<div class="choice">${t.choices.map((c, i) => `<button class="btn ${v === i ? 'on' : ''}" onclick="TS.res.${t.id}=${i};renderTest()">${c}</button>`).join('')}</div>`;
    else if (t.cardio) {
      if (!TS.cardioSet) { TS.cardioSet = 1; TS.cardio = testCardioFor(); }
      body += testCardioChips();
      body += CARDIO_T[TS.cardio] ? testSportCardio(TS.cardio) : TS.cardio === 'cooper' ? `<p class="mu small">Sur une piste ou un parcours mesuré (montre GPS), cours à allure régulière le plus loin possible en 12 minutes. Marcher est autorisé.</p><div class="bigclock" id="tC">12:00</div><button class="btn w" onclick="testTimer(720,'tC')">${ic('play')}Lancer 12 min</button>
          <label class="f">Distance parcourue (mètres)<input class="in" type="number" inputmode="numeric" id="tV" value="${TS.res.cooper || ''}" placeholder="2300"></label>`
        : `<ol class="how"><li>Allongé 5 min au calme, compte ton pouls 15 s puis × 4 → <b>P0</b>.</li><li>Debout, 30 squats complets en 45 s (un au bip toutes les 1,5 s).</li><li>Aussitôt, debout : pouls 15 s × 4 → <b>P1</b>.</li><li>Allongé, 1 minute après la fin des squats : pouls 15 s × 4 → <b>P2</b>.</li></ol>
          <div class="card" style="text-align:center"><div class="bigclock" id="rgStart" style="font-size:22px;margin:0 0 8px">Test guidé pas à pas</div><div id="rgBox"></div><button class="btn pri w" style="margin-top:8px" onclick="ruffierGuide()">${ic('play')}Démarrer le test guidé (bips + minuteurs)</button></div>
          <div class="grid3"><label class="f">P0 (repos)<input class="in" type="number" inputmode="numeric" id="r0" placeholder="ex. 68" value="${(TS.res.ruffier || [])[0] || ''}"></label><label class="f">P1 (après)<input class="in" type="number" inputmode="numeric" id="r1" placeholder="ex. 124" value="${(TS.res.ruffier || [])[1] || ''}"></label><label class="f">P2 (1 min)<input class="in" type="number" inputmode="numeric" id="r2" placeholder="ex. 88" value="${(TS.res.ruffier || [])[2] || ''}"></label></div>
          <label class="row" style="gap:8px;margin:6px 2px"><input type="checkbox" id="rW" ${TS.res.montre ? 'checked' : ''}> <span class="small">J’ai pris P1 / P2 avec une montre connectée</span></label>${RUFFIER_WATCH}${RUFFIER_WHAT}`;
    } else {
      if (t.timer) body += `<div class="bigclock" id="tC">${mmss(t.timer)}</div><button class="btn w" onclick="testTimer(${t.timer},'tC')">${ic('play')}Lancer ${t.timer} s</button>`;
      if (t.stopwatch) body += `<div class="bigclock" id="tC">00:00</div><div class="grid2"><button class="btn" onclick="testWatch('tC')">${ic('play')}Départ</button><button class="btn" onclick="testWatchStop()">${ic('check')}Stop</button></div>`;
      body += `<label class="f">Résultat (${t.unit})<input class="in" type="number" inputmode="numeric" id="tV" value="${v ?? ''}" placeholder="${t.optional ? 'Laisser vide si pas de barre' : ''}"></label>`;
      if (t.id === 'pompes') body += `<label class="row" style="gap:8px;margin:6px 2px"><input type="checkbox" ${TS.res.pgen ? 'checked' : ''} onchange="TS.res.pgen=this.checked?1:0"> <span class="small">Pompes faites sur les genoux</span></label>`;
    }
    const lock = testRestNeed(t, ti);
    if (lock) body = body.replace(/<input class="in"/g, '<input class="in" disabled');
    body += `<button class="btn ghost w" style="margin-top:10px" onclick="testPass(${ti})">Passer cette étape${t.cardio ? ' (bilan sans le cardio)' : ''}</button>`;
    return testShell(tNom(t), body, `${back}<button class="btn pri" ${lock ? 'disabled aria-disabled="true"' : ''} onclick="saveTestValue(${ti})">${ti === TESTS.length - 1 ? 'Voir mes résultats' : 'Suivant'}</button>`);
  }
  // résultats
  const r = scoreTest(TS.res);
  return testShell('Tes résultats', testResultHTML(r, true), `${back}<button class="btn pri" onclick="saveTest()">${ic('check')}Enregistrer</button>`), drawRadar(r.scores);
}
function testTimer(sec, id, noPrep) { clearInterval(TS.t); if (!noPrep) return testPrep(id, () => testTimer(sec, id, 1)); let r = sec; beep(880, 150); TS.t = setInterval(() => { r--; const e = $('#' + id); if (!e) return clearInterval(TS.t); e.textContent = mmss(Math.max(0, r)); if (r <= 3 && r > 0) beep(660, 100); if (r <= 0) { clearInterval(TS.t); beep(990, 500); } }, 1000); }
function testWatch(id, go) { clearInterval(TS.t); if (!go) return testPrep(id, () => testWatch(id, 1)); const t0 = TS.t0 = Date.now(); beep(880, 150); TS.t = setInterval(() => { const e = $('#' + id); if (!e) return clearInterval(TS.t); e.textContent = mmss((Date.now() - t0) / 1000); TS.w = Math.round((Date.now() - t0) / 1000); }, 250); }
function testWatchStop() { clearInterval(TS.t); beep(990, 300); if (TS.t0) { TS.w = Math.round((Date.now() - TS.t0) / 1000); TS.t0 = 0; } if (TS.w) $('#tV').value = $('#tF') ? fmtMS(TS.w) : TS.w; }
// barèmes : seuils [faible, moyen, bon, très bon] -> score 1..5, ajustés avec l'âge
function band(v, th) { let s = 1; th.forEach(t => { if (v >= t) s++; }); return s; }
function scoreTest(res) {
  const P = S.profile, age = +P.age || 30, f = 1 - 0.08 * Math.max(0, (age - 30) / 10), sx = P.sexe === 'f' ? 'f' : 'h', sc = {}, info = {};
  const T = id => TESTS.find(t => t.id === id), adj = th => th.map(v => Math.round(v * f));
  if (res.pompes != null) sc.force_haut = band(res.pompes, ageTh(POMP_H, POMP_F));
  if (res.tractions != null) { const s2 = band(res.tractions, T('tractions')[sx]); sc.force_haut = sc.force_haut ? Math.round((sc.force_haut + s2) / 2) : s2; }
  if (res.squats != null) sc.force_bas = band(res.squats, adj(T('squats')[sx]));
  if (res.gainage != null) sc.gainage = band(res.gainage, adj(T('gainage')[sx]));
  if (res.souplesse != null) sc.souplesse = res.souplesse + 1;
  if (res.cooper) { sc.cardio = coopScore(res.cooper); info.vo2 = Math.max(10, (res.cooper - 504.9) / 44.73); info.vma = res.cooper / 200 * 1.05; }
  if (res.ct && CARDIO_T[res.ct.t]) Object.assign(info, testSportScore(res.ct, sc, sx));
  const warn = [];
  if (res.ruffier) {
    const [a, b, c] = res.ruffier, ix = (a + b + c - 200) / 10, dk = ((b - 70) + 2 * (c - a)) / 10; info.ruffier = ix; info.dickson = dk;
    const s1 = ix <= 0 ? 5 : ix <= 5 ? 4 : ix <= 10 ? 3 : ix <= 15 ? 2 : 1, s2 = dk <= 2 ? 5 : dk <= 4 ? 4 : dk <= 6 ? 3 : dk <= 8 ? 2 : 1; sc.cardio = s2 < s1 - 1 ? s1 - 1 : s1; // Ruffier, corrigé si Dickson (moins sensible au pouls de repos) est nettement moins bon
    if (b - a < 25) { sc.cardio = Math.min(sc.cardio, 3); warn.push(`Pouls après les squats (P1 = ${b}) seulement ${b - a} au-dessus du repos : c’est inhabituellement bas. Squats complets et cadence respectée ? Pouls pris tout de suite ?${res.montre ? ' Avec une montre, la valeur est souvent en retard.' : ''} Score cardio limité à « Moyen » par prudence.`); }
    else if (res.montre) { sc.cardio = Math.min(sc.cardio, 4); warn.push('P1 et P2 pris avec une montre : souvent trop bas juste après l’effort, donc un indice trop flatteur. Score cardio limité à « Bon » ; refais le test en comptant toi-même pour un résultat sûr.'); }
  }
  const vals = Object.values(sc), avg = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
  const mn = Math.min(...vals), elite = eliteOf(res); Object.keys(elite).forEach(k => { if ((sc[k] || 0) < 5) delete elite[k]; }); const ne = Object.keys(elite).length; /* « Élite » seulement si la qualité est déjà au maximum */ let level = avg >= 3.9 && mn >= 3 && vals.length >= 4 ? 3 : avg >= 2.8 ? 2 : 1; if (level === 3 && avg >= 4.6 && ne >= 2) level = 4;
  if (P.poids && P.taille) info.imc = P.poids / (P.taille / 100) ** 2;
  return { scores: sc, avg, level, levelTxt: NIV[level], info, warn, elite, res: { ...res }, v51: 1, v57: 1, v65: 1 };
}
function testResultHTML(r, fresh) {
  if (!r.scores || !Object.keys(r.scores).length) return `<div class="card" style="text-align:center"><div style="font-size:34px">🛡️</div><b>Aucun test réalisé</b><p class="mu small">Tous les tests ont été sautés pour te protéger. Le bilan est reporté : refais le test quand tes zones sensibles iront mieux, ou demande l’avis de ton kiné.</p></div>`;
  const sc = r.scores, weak = Object.entries(sc).sort((a, b) => a[1] - b[1])[0], strong = Object.entries(sc).sort((a, b) => b[1] - a[1])[0], word = ['', 'Insuffisant', 'Faible', 'Moyen', 'Bon', 'Très bon'];
  let h = `<div class="card hero" style="text-align:center"><div class="mu small">Niveau global</div><div style="font-size:30px;font-weight:800;margin:4px 0">${esc(fem(r.levelTxt))}</div><div class="mu small">Score moyen ${r.avg.toFixed(1)} / 5</div><div class="mu tiny" style="margin-top:6px;line-height:1.45">Repères : la population générale de ton âge et de ton sexe (pas des sportifs entraînés). « Confirmé » demande au moins 4 tests et aucun point faible ; « Élite » est réservé aux performances d’athlète (bien au-delà de « Très bon »).</div></div>
    <div class="card"><canvas id="radar" class="ch" height="300"></canvas><div class="mu tiny" style="margin:0 0 8px;line-height:1.45">Échelle (comparée aux personnes de ton âge et de ton sexe) : <b>Insuffisant</b> · <b>Faible</b> (sous la moyenne) · <b>Moyen</b> · <b>Bon</b> · <b>Très bon</b>. Chaque barre = 1 à 5.</div>${Object.entries(QUAL).filter(([k]) => sc[k]).map(([k, v]) => `<div class="score"><span>${v}</span><div class="pbar"><i style="width:${sc[k] * 20}%"></i></div><b style="width:78px;text-align:right;font-size:13px">${r.elite && r.elite[k] && sc[k] >= 5 ? 'Élite 🏅' : word[sc[k]]}</b></div><div class="mu tiny" style="margin:-4px 0 6px">${r.elite && r.elite[k] && sc[k] >= 5 ? 'au niveau des sportifs très entraînés' : PCTL[sc[k]]}</div>`).join('')}</div>${(r.warn || []).map(w => `<div class="tip" style="border-color:rgba(245,158,11,.5)">⚠️ ${w}</div>`).join('')}`;
  const I = r.info, R = r.res;
  h += `<div class="card"><b>Tes mesures</b><div class="mu small" style="margin-top:6px;line-height:1.7">${R.pompes != null ? `Pompes : <b>${R.pompes}</b> · ` : ''}${R.squats != null ? `Squats/min : <b>${R.squats}</b> · ` : ''}${R.gainage != null ? `Gainage : <b>${R.gainage} s</b> · ` : ''}${R.tractions != null ? `Tractions : <b>${R.tractions}</b> · ` : ''}${R.souplesse != null ? `Souplesse : <b>${TESTS.find(t => t.id === 'souplesse').choices[R.souplesse]}</b>` : ''}
    ${R.ct && CARDIO_T[R.ct.t] ? `<br>${CARDIO_T[R.ct.t].ic} ${esc(CARDIO_T[R.ct.t].n)} : <b>${CARDIO_T[R.ct.t].fmt(R.ct.v)}</b>${I.ftp ? ` → FTP ≈ <b>${I.ftp} W</b> (${String(I.wkg).replace('.', ',')} W/kg)` : I.vma ? ` → VMA ≈ <b>${fr(I.vma, 1)} km/h</b>` : I.p ? ` → <b>${I.p}</b>` : R.ct.fc ? ` (pouls ${R.ct.fc}) → VO₂max estimée <b>${I.vo2.toFixed(0)}</b> ml/kg/min, à 4 ou 5 points près` : ''}` : ''}${R.cooper ? `<br>Cooper : <b>${R.cooper} m</b> → VO₂max estimée <b>${I.vo2.toFixed(0)}</b> ml/kg/min · VMA ≈ <b>${fr(I.vma, 1)} km/h</b>` : ''}${I.ruffier != null ? `<br>Indice de Ruffier : <b>${fr(I.ruffier, 1)}</b> (repère : 0 à 5 bon, 5 à 10 moyen, plus de 10 faible)${I.dickson != null ? ` · Dickson : <b>${fr(I.dickson, 1)}</b>` : ''} — pouls ${R.ruffier.join(' / ')}${R.montre ? ' (montre)' : ''}` : ''}${I.imc ? `<br>IMC : <b>${fr(I.imc, 1)}</b>` : ''}</div></div>`;
  if (I.vma) h += `<div class="card"><b>🏃 Tes allures d’entraînement</b><div class="mu small" style="margin-top:6px;line-height:1.8">Endurance fondamentale (70 % VMA) : <b>${pace(60 / (I.vma * .7))}/km</b><br>Seuil (85 %) : <b>${pace(60 / (I.vma * .85))}/km</b><br>Fractionné court (100 %) : <b>${pace(60 / I.vma)}/km</b> · 400 m en <b>${mmss(400 / (I.vma / 3.6))}</b></div></div>`;
  h += `<div class="card"><b>💡 Analyse</b><p class="small" style="line-height:1.55">${weak[0] === strong[0] ? `Une seule qualité mesurée pour l’instant : <b>${QUAL[weak[0]]}</b>.` : `Point fort : <b>${QUAL[strong[0]]}</b>. À améliorer en priorité : <b>${QUAL[weak[0]]}</b>.`}
    ${weak[0] === 'cardio' ? 'Ajoute 2 séances d’endurance fondamentale par semaine.' : weak[0] === 'souplesse' ? 'Ajoute 10 min de mobilité après chaque séance (programme Mobilité).' : weak[0] === 'gainage' ? 'Termine chaque séance par 3 séries de gainage.' : 'Les séances de renforcement de ton programme cibleront ce point.'}</p></div>`;
  if (fresh) h += tmodInvite();
  const IR = injRecs().slice(0, 2), rec = IR.map(x => x.p).concat(recommend(r).filter(p => !IR.some(x => x.p.id === p.id))).slice(0, 3);
  if (rec.length) h += `<h3 class="sec">Programmes conseillés</h3>${rec.map((p, i) => `<button class="li"${IR[i] ? ' style="border-color:rgba(56,189,248,.55)"' : ''} onclick="${fresh ? 'saveTest(true);' : ''}openProg('${p.id}')"><span class="em" style="font-size:24px">${p.ic}</span><span class="t"><b>${i === 0 ? '⭐ ' : ''}${esc(p.nom)}</b><small>${IR[i] ? '🩹 ' + esc(IR[i].why) : `${NIV[p.niv]} · ${p.freq}×/sem · ${p.sem} sem.`}</small></span>${ic('right')}</button>`).join('')}`;
  return h;
}
function drawRadar(sc) {
  const c = $('#radar'); if (!c) return; const W = c.width = c.clientWidth * 2, H = c.height = 600, x = c.getContext('2d'), K = Object.keys(QUAL).filter(k => sc[k]), n = K.length; if (n < 3) return c.remove();
  const cx = W / 2, cy = H / 2 + 10, R = Math.min(W, H) / 2 - 80, P = (i, r) => [cx + Math.sin(i / n * 2 * Math.PI) * r, cy - Math.cos(i / n * 2 * Math.PI) * r];
  x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 2;
  for (let l = 1; l <= 5; l++) { x.beginPath(); K.forEach((_, i) => { const [a, b] = P(i, R * l / 5); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.stroke(); }
  x.beginPath(); K.forEach((k, i) => { const [a, b] = P(i, R * sc[k] / 5); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.fillStyle = 'rgba(34,197,94,.3)'; x.fill(); x.strokeStyle = '#4ade80'; x.lineWidth = 5; x.stroke();
  x.fillStyle = '#c7d2e3'; x.font = '600 24px -apple-system,system-ui'; x.textAlign = 'center'; K.forEach((k, i) => { const [a, b] = P(i, R + 44); x.fillText(QUAL[k], a, b + 8); });
}
function showTest(i) { const t = S.tests[i]; sheet(`<h2>Test du ${fmtDate(t.date, { day: 'numeric', month: 'long', year: 'numeric' })}</h2>${testResultHTML(t)}${i > 0 ? compareTests(S.tests[i - 1], t) : ''}`); setTimeout(() => drawRadar(t.scores), 30); }
function compareTests(a, b) { const R = ['pompes', 'squats', 'gainage', 'tractions', 'cooper']; const rows = R.filter(k => a.res[k] != null && b.res[k] != null).map(k => { const d = b.res[k] - a.res[k]; return `<div class="row" style="justify-content:space-between;padding:4px 0"><span class="mu small">${TESTS.find(t => t.id === k)?.nom || 'Cooper (m)'}</span><b>${a.res[k]} → ${b.res[k]} <span style="color:${d >= 0 ? 'var(--acT2)' : '#fb7185'}">${d >= 0 ? '+' : ''}${d}</span></b></div>`; }); const x = a.info || {}, y = b.info || {}, ca = a.res.ct, cb = b.res.ct; if (ca && cb && ca.t === cb.t && ca.t === 'marche') rows.push(`<div class="row" style="justify-content:space-between;padding:4px 0"><span class="mu small">Marche rapide (VO₂max estimée)</span><b>${fr(x.vo2, 0)} → ${fr(y.vo2, 0)}</b></div>`); return rows.length ? `<h3 class="sec">Évolution depuis le test précédent</h3><div class="card">${rows.join('')}</div>` : ''; }
// recommandation : objectif, niveau, matériel et disponibilité
function recommend(r) {
  const t = r || S.tests.at(-1), P = S.profile, lvl = r ? r.level || 1 : userLvl(), mat = P.mat || ['aucun'];
  const ok = p => p.mat === 'aucun' || (p.mat === 'kb' && (mat.includes('kb') || mat.includes('salle'))) || (p.mat === 'salle' && mat.includes('salle')) || (p.mat === 'piscine' && mat.includes('piscine')) || (p.mat === 'velo' && mat.includes('velo'));
  const weakCardio = t && t.scores && t.scores.cardio && t.scores.cardio <= 2;
  const pr = P.pratique || [];
  return PROGRAMS.filter(ok).filter(p => !p.reh).filter(p => P.sexe === 'f' || !['postpartum', 'feminin'].includes(p.id)).filter(p => p.id !== 'postpartum' || ((S.health || {}).items || []).some(h => h.type === 'cesarienne' && monthsSince(h.date) < 18) || (P.obj === 'postpartum')) /* v19.2 : « Reprise après bébé » seulement si une naissance récente est indiquée, pas juste parce qu’on est une femme */ /* programmes au féminin : seulement si « Femme » a été indiqué */.filter(p => typeof progHealthOk !== 'function' || progHealthOk(p)).filter(p => !p.spec || pr.includes(p.spec)).map(p => ({ p, s: (S.easy ? (p.debut ? -3 : p.niv > 1 ? 2 : 0) : (p.debut && lvl >= 2 ? 4 : 0)) + ((p.id === 'postpartum' || p.id === 'feminin') && P.sexe !== 'f' ? 99 : 0) + (p.spec ? -1 : 0) + (p.obj === P.obj ? 0 : 3) + Math.abs(p.niv - (typeof progQLvl === 'function' ? progQLvl(p, lvl, t) : lvl)) * 1.5 + (p.freq > (+P.jours || 3) ? 2 : 0) + (weakCardio && p.obj === 'endurance' && p.niv === 1 ? -1 : 0) })).sort((a, b) => a.s - b.s).map(x => x.p);
}
function qLvl(q, L) {
  const t = S.tests.at(-1); if (!q || !t || !t.scores || t.scores[q] == null) return L;
  const v = t.scores[q], ql = v <= 2 ? 1 : v === 3 ? 2 : 3;
  return clamp(ql, Math.max(1, L - 1), Math.min(3, L + 1));
}
function weakKey(k) { const t = S.tests.at(-1); if (!t) return null; return SPEC[k].key.filter(q => (t.scores || {})[q] != null && (t.scores || {})[q] <= 2).sort((a, b) => t.scores[a] - t.scores[b])[0] || null; }
