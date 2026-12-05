/* =====================================================================
   Bogatyr v10.0 : TEMPO, TEMPS SOUS TENSION, ISOMÉTRIE LOURDE ET TENDONS
   - tempo précis « 3-1-1-0 » = descente 3 s · pause en bas 1 s · montée 1 s · pause en haut 0 s (X = explosif)
   - métronome pendant la série (bips + voix), temps sous tension calculé et affiché
   - isométrie lourde ajoutée aux programmes de force et aux préparations par sport (tendons à risque de chaque sport)
   - programme « Tendons solides » de 12 semaines (isométrie → charge lente lourde → pliométrie)
   Bases : Bohm, Mersmann & Arampatzis 2015 (charge élevée, > 12 semaines) ; Rio et al. 2015 (isométrie et douleur rotulienne) ;
   Kongsgaard et al. 2009 (charge lente lourde, 3 s / 3 s) ; Schoenfeld et al. 2015 (0,5 à 8 s par répétition : même hypertrophie).
   ===================================================================== */
/* anciens repères gardés, traduits en tempo chiffré */
const TEMPO_OLD = { lent: '3-0-1-0', pause: '2-0-1-1', explosif: '2-0-X-0' };
const tempoCode = t => !t ? '' : TEMPO_OLD[t] || (/^[\dX](-[\dX]){3}$/i.test(String(t)) ? String(t).toUpperCase() : '');
function tempoParse(t) { const c = tempoCode(t); if (!c) return null; return c.split('-').map(x => x === 'X' ? .6 : +x); }
const tempoCycle = t => { const p = tempoParse(t); return p ? p.reduce((a, b) => a + b, 0) : 0; };
function tempoLabel(t, long) {
  const p = tempoParse(t), c = tempoCode(t); if (!p) return '';
  const d = v => v === .6 ? 'explosive' : v + ' s';
  return long ? `Tempo ${c} : descente ${d(p[0])}${p[1] ? ` · pause en bas ${p[1]} s` : ''} · montée ${d(p[2])}${p[3] ? ` · pause en haut ${p[3]} s` : ''}` : `🎵 ${c}`;
}
/* temps sous tension d’une série : répétitions × durée du tempo, ou durée tenue pour l’isométrie */
function setTUT(it, z) { if (+z.sec) return +z.sec; const c = tempoCycle(it.tempo); return c && +z.reps ? Math.round(+z.reps * c) : 0; }
function sessTUT(s) { return (s.items || []).reduce((a, it) => a + (it.sets || []).filter(z => z.done).reduce((b, z) => b + (z.tut || setTUT(it, z)), 0), 0); }

/* ---------- dans la séance : ligne tempo + métronome ---------- */
const TEMPO_PRESETS = ['3-1-1-0', '3-0-1-0', '2-0-X-0', '3-0-3-0', '4-0-1-0', '2-2-1-0'];
function tempoRow(i) {
  const it = L.items[i]; if (!it || !it.sets || it.sets.every(z => z.sec != null)) return '';
  if (!it.tempo) return `<div class="tempo-row"><button class="btn sm ghost" onclick="tempoSet(${i})">🎵 Ajouter un tempo</button></div>`;
  const c = tempoCycle(it.tempo), r = +(it.sets.find(z => !z.done) || it.sets[0] || {}).reps || it.target || 0;
  return `<div class="tempo-row"><span class="pill ok" onclick="tempoSet(${i})" style="cursor:pointer" title="Changer le tempo">${tempoLabel(it.tempo)}</span><span class="mu tiny">${tempoLabel(it.tempo, 1).replace(/^Tempo [^:]+: /, '')}${r ? ` · ⏱ ${Math.round(r * c)} s sous tension` : ''}</span><button class="btn sm" onclick="tempoGo(${i})">▶ Métronome</button></div>`;
}
function tempoSet(i) {
  const it = L.items[i];
  sheet(`<h2>🎵 Tempo · ${esc(mvName(it))}</h2><p class="mu small">4 chiffres : <b>descente</b> · <b>pause en bas</b> · <b>montée</b> · <b>pause en haut</b> (X = explosive). Ex. 3-1-1-0 : 3 s pour descendre, 1 s arrêté en bas, 1 s pour remonter.</p>
    <div class="chips" style="flex-wrap:wrap;margin:8px 0">${TEMPO_PRESETS.map(t => `<button class="chip ${tempoCode(it.tempo) === t ? 'on' : ''}" onclick="tempoPick(${i},'${t}')">${t}</button>`).join('')}<button class="chip" onclick="tempoPick(${i},'')">Aucun</button></div>
    <label class="f">Ou le vôtre<input class="in" id="tpC" placeholder="3-1-2-0" value="${esc(tempoCode(it.tempo))}"></label><button class="btn pri w" onclick="tempoPick(${i},$('#tpC').value.trim())">Valider</button>
    <p class="mu tiny" style="margin-top:8px">💡 Descente lente (3-4 s) et pauses : contrôle, tendons, technique. Montée explosive (X) : force et vitesse. Au-delà de 10 s par répétition, le muscle progresse moins.</p>`);
}
function tempoPick(i, t) { const it = L.items[i]; if (t && !tempoCode(t)) return toast('Format : 4 chiffres séparés par des tirets, ex. 3-1-1-0'); if (t) it.tempo = tempoCode(t); else delete it.tempo; closeSheet(); renderLive(); livePersist(); }
/* métronome : guide chaque répétition de la prochaine série (bips + voix), puis valide la série */
let MET = null;
function tempoGo(i) {
  const it = L.items[i], j = it.sets.findIndex(z => !z.done); if (j < 0) return toast('Toutes les séries sont faites');
  const z = it.sets[j], reps = +z.reps || it.target || 8, p = tempoParse(it.tempo || '3-0-1-0'), ph = [['⬇️ Descends', p[0], 520], ['⏸ Pause en bas', p[1], 400], ['⬆️ Monte', p[2], 880], ['⏸ Pause en haut', p[3], 400]].filter(x => x[1] > 0);
  metStop(); MET = { i, j, reps, rep: 1, ph, k: 0, t0: performance.now() + 3000, tut: reps * p.reduce((a, b) => a + b, 0) };
  let d = $('#metBar'); if (!d) { d = document.createElement('div'); d.id = 'metBar'; document.body.appendChild(d); }
  d.className = 'met-bar'; d.innerHTML = `<div class="met-ph" id="metPh">Prêt…</div><div class="met-n" id="metN">3</div><div class="met-sub">${esc(mvName(it))} · série ${j + 1} · ${reps} rép. · ${tempoCode(it.tempo || '3-0-1-0')}</div><button class="btn sm" onclick="metStop()">Arrêter</button>`;
  if (S.voice !== false) say('Prêt. Trois, deux, un.'); MET.iv = setInterval(metTick, 100);
}
function metTick() {
  if (!MET) return; const now = performance.now();
  if (now < MET.t0) { const n = Math.ceil((MET.t0 - now) / 1000); if (MET.cd !== n) { MET.cd = n; beep(660, 80); $('#metN').textContent = n; } return; }
  let el = (now - MET.t0) / 1000, cyc = MET.ph.reduce((a, x) => a + x[1], 0), rep = Math.floor(el / cyc) + 1;
  if (rep > MET.reps) { const it = L.items[MET.i], z = it.sets[MET.j]; beep(990, 500); if (S.voice !== false) say('Série terminée'); z.tut = Math.round(MET.tut); const { i, j } = MET; metStop(); if (!z.done) toggleSet(i, j); return; }
  let t = el % cyc, k = 0; while (k < MET.ph.length - 1 && t >= MET.ph[k][1]) { t -= MET.ph[k][1]; k++; }
  if (rep !== MET.rep || k !== MET.k || !MET.started) { MET.started = 1; MET.rep = rep; MET.k = k; beep(MET.ph[k][2], k === 0 ? 160 : 90); if (S.voice !== false && MET.ph[k][1] >= 2) say(k === 0 ? (rep === MET.reps ? 'Dernière' : String(rep)) : MET.ph[k][0].replace(/^\S+ /, '')); }
  const e1 = $('#metPh'), e2 = $('#metN'); if (e1) e1.textContent = MET.ph[k][0]; if (e2) e2.textContent = `${rep}/${MET.reps}`;
  const s = Math.floor(t), last = MET.lastS; if (s !== last) { MET.lastS = s; if (s > 0) beep(300, 30); }
}
function metStop() { if (MET) clearInterval(MET.iv); MET = null; const d = $('#metBar'); if (d) d.remove(); }

/* ---------- programmes : isométrie lourde + tempo, selon les tendons à risque ---------- */
const TISO = { genou: 'squatesp', achille: 'molletisoL', ischio: 'ponthold', coude: 'isowrist', epaule: 'isorotext', adduct: 'copenhague', force: 'isomtp' };
const SPORT_TENDONS = { foot: ['genou', 'achille', 'adduct'], basket: ['genou', 'achille'], volley: ['genou', 'achille', 'epaule'], hand: ['genou', 'epaule'], rugby: ['ischio', 'genou', 'epaule'],
  trail: ['achille', 'genou'], sprint: ['ischio', 'achille'], triathlon: ['achille', 'epaule'], tennis: ['coude', 'epaule', 'achille'], padel: ['coude', 'epaule', 'achille'], escalade: ['coude', 'epaule'], golf: ['coude', 'epaule'],
  boxe: ['epaule', 'achille'], muaythai: ['epaule', 'genou'], mma: ['epaule', 'adduct'], karate: ['epaule', 'achille'], judo: ['epaule', 'adduct'], grappling: ['epaule', 'adduct'], escrime: ['achille', 'genou'],
  aviron: ['coude', 'genou'], ski: ['genou'], surf: ['epaule', 'genou'], equitation: ['adduct'], danse: ['achille', 'genou'], calisthenie: ['coude', 'epaule'], tir: ['epaule'] };
const STRENGTH_P = ['fb', 'hb', 'force', 'remise', 'perte', 'maison', 'ppl6', 'powerb', 'p531', 'calav', 'hyrox', 'pdc1', 'pdc2', 'pdc3', 'pdcx', 'premiers'];
const TEMPO_MV = new Set(['squat', 'presse', 'presse1', 'bulgare', 'bulgareh', 'dc', 'dm', 'rowb', 'rowh', 'tractions', 'pompe', 'dips', 'hipthrust', 'sdtr', 'squatchaise', 'pompemur', 'rowinv', 'mollets', 'legext', 'legcurl', 'meadows', 'sealrow', 'rowappui', 'tirhoriz', 'beltsquat', 'hipthrustm', 'hipthrust1', 'zpress', 'vikingpress']);
const LOWER = /squat|presse|bulgare|fente|sdt|hipthrust|mollet|legext|legcurl|pont|nordic|step|goblet/;
const UPPER = /^(dc|dm|row|tractions|pompe|dips|tir|meadows|seal|zpress|viking|hspu|pompearch)/;
const isWarm = it => it.sec && (it.rest || 0) <= 30;
/* tempo selon la phase : fondations (contrôle) → développement → force (intention explosive) */
const phaseTempo = (pr, heavy) => heavy ? '2-0-X-0' : pr < .34 ? '3-1-1-0' : pr < .67 ? '3-0-1-0' : '2-0-X-0';
function isoItem(z, pr, deb) { const sec = Math.round(lerp(30, 45, pr) / 5) * 5, mv = TISO[z]; return { mv, sets: Math.round(lerp(deb ? 3 : 4, 5, pr)), sec: mv === 'isomtp' ? 5 : mv === 'copenhague' || mv === 'isorotext' || mv === 'ponthold' ? Math.min(sec, 30) : sec, rest: mv === 'isomtp' ? 120 : 90, iso: 1, note: 'Isométrie lourde : effort fort (7-8/10), douleur ≤ 3/10' }; }
function tendonize() {
  for (const p of PROGRAMS) {
    if (p._tendon || p.spec || /^(reh_|v_|tri_|bikeplan|triplan|tendons|sp_)/.test(p.id)) continue;
    const sp = p.id.startsWith('sp_') ? p.id.slice(3) : null; if (!sp && !STRENGTH_P.includes(p.id)) continue;
    const zones = sp ? SPORT_TENDONS[sp] || ['genou', 'achille'] : ['genou', 'achille', 'epaule'], deb = (p.niv || 1) <= 1;
    const weeks = p.weeks || (p.seances ? [p.seances] : []), N = weeks.length;
    weeks.forEach((wk, k) => {
      const pr = N > 1 ? k / (N - 1) : .4; let lowDone = false, upDone = false, spDone = 0;
      wk.forEach(s => {
        if (!s.items || s.sport === 'mobilite') return;
        s.items.forEach(it => { if (!it.tempo && !it.sec && !it.test && !it.pyrReps && TEMPO_MV.has(it.mv)) it.tempo = phaseTempo(pr, !!it.pct || (it.reps && it.reps <= 5)); });
        const mvs = s.items.map(it => it.mv).join(' '), low = LOWER.test(mvs), up = s.items.some(it => UPPER.test(it.mv));
        let add = [];
        if (sp) { if (spDone < 2) { add = zones.slice(spDone ? 1 : 0, spDone ? 3 : 2).map(z => isoItem(z, pr, deb)); spDone++; } }
        else { if (low && !lowDone) { add = ['genou', 'achille'].map(z => isoItem(z, pr, deb)); lowDone = true; } else if (up && !upDone) { add = [isoItem('epaule', pr, deb)]; upDone = true; } }
        add = add.filter(a => a.mv && !s.items.some(it => it.mv === a.mv)); if (!add.length) return;
        let at = 0; while (at < s.items.length && isWarm(s.items[at])) at++;
        s.items.splice(at, 0, ...add);
      });
    });
    p._tendon = 1;
    if (p.prog && !/isométrie lourde/.test(p.prog)) p.prog += ' Tendons : isométrie lourde en début de séance et tempo contrôlé (descente lente, pauses) qui évolue vers une montée explosive.';
  }
}

/* ---------- programme « Tendons solides » ---------- */
function buildTendons() {
  const H = (mv, sets, reps, tempo, rest = 120) => ({ mv, sets, reps, rest, tempo }), weeks = [];
  for (let k = 0; k < 12; k++) {
    const ph = k < 4 ? 0 : k < 8 ? 1 : 2, de = k === 3 || k === 7, pr = k / 11, isoS = de ? 3 : ph === 2 ? 3 : Math.round(lerp(4, 5, pr * 2)), isoT = ph === 0 ? Math.round(lerp(30, 45, k / 3) / 5) * 5 : 45;
    const reps = ph === 0 ? 15 : ph === 1 ? Math.round(lerp(12, 8, (k - 4) / 3)) : 6, hs = de ? 2 : ph === 0 ? 3 : 4, T3 = ph === 2 ? '3-0-X-0' : '3-0-3-0';
    const iso = (mv, s = isoS, t = isoT, r = 90) => ({ mv, sets: s, sec: t, rest: r, iso: 1 }), lab = ['isométrie et charge lente', 'charge lente lourde', 'ressort et vitesse'][ph] + (de ? ' (allégée)' : '');
    const plyo = ph === 2 ? [{ mv: 'pogo', sets: de ? 2 : 4, reps: 20, rest: 60 }, { mv: 'squatjump', sets: 3, reps: 6, rest: 90, tempo: '2-0-X-0' }] : [];
    weeks.push([
      { nom: `Sem. ${k + 1} · Genoux et chevilles · ${lab}`, sport: 'muscu', key: `${k}-0`, week: k + 1, ph: de ? 'D' : 'V', items: [T('jj', 1, 60, 30), iso('squatesp'), iso('molletisoL'), H('presse', hs, reps, T3), H('mollets', hs, reps, T3, 90), ...plyo] },
      { nom: `Sem. ${k + 1} · Coudes et épaules · ${lab}`, sport: 'muscu', key: `${k}-1`, week: k + 1, ph: de ? 'D' : 'V', items: [T('jj', 1, 60, 30), iso('isowrist'), iso('isorotext', isoS, Math.min(isoT, 30), 45), H('pompe', hs, Math.min(reps, 12), ph === 2 ? '2-0-X-0' : '3-1-1-0', 90), H('rowh', hs, reps, T3, 90), { mv: 'wristecc', sets: 3, reps: 15, rest: 60, tempo: '4-0-1-0' }] },
      { nom: `Sem. ${k + 1} · Hanches et ischios · ${lab}`, sport: 'muscu', key: `${k}-2`, week: k + 1, ph: de ? 'D' : 'V', items: [T('jj', 1, 60, 30), iso('ponthold', isoS, Math.min(isoT, 30), 60), iso('copenhague', isoS - 1, Math.min(isoT, 30), 60), H('sdtr', hs, reps, T3), H('bulgareh', hs - 1, Math.min(reps, 10), T3, 90), ...(ph >= 1 ? [{ mv: 'nordic', sets: 3, reps: ph === 1 ? 4 : 6, rest: 120, tempo: '5-0-X-0' }] : [])] }]);
  }
  return { id: 'tendons', nom: 'Tendons solides (prévention)', obj: 'force', niv: 2, sem: 12, freq: 3, mat: 'salle', ic: '🦴',
    desc: 'Rendre les tendons plus solides et plus « ressorts » : rotulien, Achille, coude, épaule, ischios et adducteurs. 3 séances de 30 à 40 min par semaine, en complément de votre sport. Pour une douleur déjà présente, voyez d’abord un professionnel de santé et les programmes de rééducation.',
    prog: 'Semaines 1-4 : isométrie lourde (30 → 45 s) et charge lente (3 s / 3 s, 15 répétitions). Semaines 5-8 : charge lente plus lourde (12 → 8 répétitions). Semaines 9-12 : on garde la force et on ajoute la pliométrie (pogo, sauts) pour un tendon « ressort ». Semaines 4 et 8 allégées. Effort fort, mais douleur ≤ 3/10 pendant et le lendemain.',
    sci: 'Bohm, Mersmann & Arampatzis 2015 (méta-analyse : la charge élevée est la clé, sur plus de 12 semaines) ; Rio et al. 2015 (isométrie et douleur du tendon rotulien) ; Kongsgaard et al. 2009 (charge lente lourde 3 s / 3 s) ; Lazarczuk et al. 2022 (les protocoles à forte déformation du tendon donnent la plus grande raideur)',
    curve: weeks.map((w, k) => ({ h: +(w.reduce((a, s) => a + 35, 0) / 60).toFixed(1) * (k === 3 || k === 7 ? .7 : 1), ph: k === 3 || k === 7 ? 'D' : k < 4 ? 'base' : k < 8 ? 'dev' : 'spe' })), cfg: { kind: 'info' }, weeks };
}
function tendonsInstall() { const p = buildTendons(), i = PROGRAMS.findIndex(x => x.id === 'tendons'); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }

function tutBox(s) {
  const t = sessTUT(s); if (t < 20) return '';
  const iso = (s.items || []).filter(it => it.iso || (it.sets || []).some(z => +z.sec)).reduce((a, it) => a + it.sets.filter(z => z.done).reduce((b, z) => b + (+z.sec || 0), 0), 0);
  return `<p class="mu small" style="margin-top:8px">⏱ Temps sous tension : <b>${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')}</b>${iso ? ` (dont ${Math.floor(iso / 60) ? Math.floor(iso / 60) + ' min ' : ''}${iso % 60} s d’isométrie)` : ''}</p>`;
}

/* préparations par sport (séances générées selon le niveau) : 2 blocs d’isométrie pour les tendons à risque du sport + tempo */
function tendonSpec(list, k, L) {
  const zones = SPORT_TENDONS[k] || ['genou', 'achille'], pr = [0, .2, .5, .8][L] != null ? [0, .2, .5, .8][L] : .4; let n = 0;
  list.forEach(s => {
    if (!s || !s.items || s.sport === 'mobilite') return;
    s.items.forEach(it => { if (!it.tempo && !it.sec && !it.test && TEMPO_MV.has(it.mv)) it.tempo = phaseTempo(pr, it.reps && it.reps <= 5); });
    if (n >= 2 || !s.items.some(it => it.reps)) return;
    const add = zones.slice(n ? 1 : 0, n ? 3 : 2).map(z => isoItem(z, pr, L <= 1)).filter(a => a.mv && !s.items.some(it => it.mv === a.mv)); if (!add.length) return;
    let at = 0; while (at < s.items.length && isWarm(s.items[at])) at++; s.items.splice(at, 0, ...add); n++;
  });
  return list;
}
