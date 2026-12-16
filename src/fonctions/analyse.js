/* v15.6 — Analyse d'une séance créée par l'utilisateur.
   Regarde la séance comme un coach : volume par muscle, nombre de muscles, temps de repos, répétitions
   par rapport à l'objectif, ordre des exercices, équilibre pousser/tirer, durée, matériel, antécédents.
   Repères :
   - ~6 à 10 séries dures par muscle et par séance ; au-delà, le gain supplémentaire est faible (Schoenfeld 2017, Remmert 2023)
   - repos : 2 à 5 min sur les gros mouvements lourds, 1 à 2 min en hypertrophie, 30 à 90 s en endurance musculaire (Schoenfeld 2016, Grgic 2017, ACSM 2009)
   - polyarticulaires avant isolation, abdos et lombaires plutôt en fin de séance (Simão 2012)
   - équilibre pousser / tirer pour la santé des épaules */

const ANA_PUSH = ['pecs', 'triceps'], ANA_PULL = ['dorsaux', 'milieudos', 'biceps'], ANA_KNEE = ['quadris'], ANA_HIP = ['ischios', 'fessiers'];

// nombre de séries « dures » d'un exercice (sans l'échauffement), que les séries soient une liste ou un nombre
function anaSets(it) { return Array.isArray(it.sets) ? it.sets.filter(z => z && z.w !== 'E').length : (+it.sets || 0); }
function anaReps(it) { const L = Array.isArray(it.sets) ? it.sets.filter(z => z && z.w !== 'E') : [it]; const r = L.map(z => +z.reps).filter(x => x > 0); return r.length ? Math.round(r.reduce((a, b) => a + b, 0) / r.length) : 0; }
function anaSec(it) { const L = Array.isArray(it.sets) ? it.sets : [it]; const v = L.map(z => +z.sec).filter(x => x > 0); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0; }
function anaRest(it) { return +it.rest || (Array.isArray(it.sets) && it.sets.find(z => +z.r) || {}).r || 90; }

// repos conseillé selon le type de mouvement et les répétitions
function anaRestTarget(it) {
  const m = mvById(it.mv) || {}, poly = typeof isPoly === 'function' && isPoly(m), reps = anaReps(it), sec = anaSec(it), core = (m.pk || []).some(k => k === 'abdos');
  if (sec && !reps) return core ? { lo: 30, hi: 75, why: 'gainage / exercice en durée' } : { lo: 45, hi: 120, why: 'exercice en durée' };
  if (reps && reps <= 5) return poly ? { lo: 150, hi: 300, why: 'mouvement lourd (≤ 5 rép.)' } : { lo: 120, hi: 240, why: 'charge lourde (≤ 5 rép.)' };
  if (reps >= 15) return { lo: 30, hi: 90, why: 'séries longues (≥ 15 rép.)' };
  return poly ? { lo: 90, hi: 180, why: 'gros mouvement en 6–14 rép.' } : core ? { lo: 30, hi: 75, why: 'abdos' } : { lo: 60, hi: 120, why: 'exercice d’isolation' };
}
const anaN = v => Math.round(v * 2) / 2 % 1 ? fr(Math.round(v * 2) / 2, 1) : String(Math.round(v));
const anaFmt = s => s >= 60 ? (s % 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : `${s / 60} min`) : `${s} s`;

function sessAnalyze(sess) {
  const P = S.profile || {}, items = (sess.items || []).filter(it => it && it.mv && mvById(it.mv)), pts = [], Z = {};
  if (!items.length) return null;
  const add = (lvl, t, d, fix) => pts.push({ lvl, t, d, fix });
  let sets = 0, sec = 5 * 60; // 5 min d'échauffement général
  items.forEach((it, i) => {
    const m = mvById(it.mv), n = anaSets(it), reps = anaReps(it), s1 = anaSec(it) || (reps ? reps * 3.5 : 40);
    sets += n; sec += n * s1 + Math.max(0, n - 1) * (it.ss ? 15 : anaRest(it)) + (i ? 75 : 0); // 75 s pour changer d'exercice
    (m.pk || []).forEach(k => Z[k] = (Z[k] || 0) + n); (m.sk || []).forEach(k => Z[k] = (Z[k] || 0) + n / 2);
  });
  const min = Math.round(sec / 60), O = RX_OBJ[P.obj] || RX_OBJ.forme, debut = ['peu', 'jamais', 'debut', 'reprise'].includes(P.start) || ((S.tests.at(-1) || {}).level || 2) <= 1;

  // 1) volume par muscle
  const hi = Object.entries(Z).filter(([, v]) => v > (debut ? 8 : 10)).sort((a, b) => b[1] - a[1]);
  if (hi.length) add('warn', `Beaucoup de séries pour ${hi.map(([k]) => ZN[k].toLowerCase()).join(', ')}`, `${hi.map(([k, v]) => `${ZN[k]} : ${anaN(v)} séries`).join(' · ')}. Au-delà d’environ ${debut ? 8 : 10} séries par muscle dans la même séance, chaque série en plus rapporte peu et fatigue beaucoup. Gardez les meilleures ou répartissez sur une autre séance.`);
  const worked = Object.entries(Z).filter(([, v]) => v >= 3).map(([k]) => k);
  if (worked.length >= 7 && sets >= 22) add('warn', `Séance très dispersée : ${worked.length} muscles travaillés`, `Avec ${sets} séries réparties sur ${worked.length} groupes, chaque muscle reçoit peu et la séance s’allonge. Soit vous en faites une séance « corps entier » courte (1 à 2 exercices par grande zone, 2 à 3 séries), soit vous séparez en deux séances (haut / bas, ou pousser / tirer).`);
  else if (worked.length && worked.length <= 6) add('ok', `${worked.length} groupe${worked.length > 1 ? 's' : ''} musculaire${worked.length > 1 ? 's' : ''} ciblé${worked.length > 1 ? 's' : ''}`, `Séance bien centrée : ${worked.map(k => ZN[k].toLowerCase()).join(', ')}.`);

  // 2) volume total et durée
  const maxS = debut ? 16 : 26;
  if (sets > maxS) add('warn', `${sets} séries au total, c’est beaucoup${debut ? ' pour débuter' : ''}`, `Visez plutôt ${debut ? '10 à 16' : '15 à 25'} séries dures par séance. La qualité des dernières séries baisse nettement au-delà.`);
  else if (sets < 6) add('info', `Séance courte : ${sets} série${sets > 1 ? 's' : ''}`, 'Parfait pour une séance express ou un jour chargé. Pour progresser, visez au moins 8 à 10 séries par séance, ou plus de séances dans la semaine.');
  const tgt = +P.min || 0;
  if (tgt && min > tgt + 15) add('warn', `Durée estimée ${min} min, pour ${tgt} min prévues`, 'Réduisez une ou deux séries par exercice, ou raccourcissez les repos des exercices d’isolation (60–90 s suffisent).');
  else if (min > 95) add('warn', `Durée estimée ${min} min`, 'Au-delà d’1 h 30, la concentration et la qualité baissent. Coupez la séance en deux ou retirez les exercices les moins utiles.');

  // 3) temps de repos
  const restBad = [];
  items.forEach((it, i) => { if (it.ss || anaSets(it) < 2) return; const r = anaRest(it), T = anaRestTarget(it); if (r < T.lo - 10) restBad.push({ i, it, r, T, k: 'court' }); else if (r > T.hi + 60) restBad.push({ i, it, r, T, k: 'long' }); });
  if (restBad.length) add(restBad.some(x => x.k === 'court' && x.T.lo >= 120) ? 'bad' : 'warn', `Repos à ajuster sur ${restBad.length} exercice${restBad.length > 1 ? 's' : ''}`,
    restBad.map(x => `${mvName(x.it)} : ${anaFmt(x.r)} → ${anaFmt(x.T.lo)} à ${anaFmt(x.T.hi)} (${x.T.why})`).join('\n') + '\nTrop court sur un mouvement lourd : la charge chute dès la 2e série. Trop long sur un petit exercice : la séance s’étire pour rien.', 'restFix');
  else add('ok', 'Temps de repos adaptés', 'Les repos correspondent au type d’exercice et au nombre de répétitions.');

  // 4) répétitions et objectif
  const out = items.filter(it => { const r = anaReps(it); return r && (r < O.r[0] - 2 || r > O.r[1] + 5); });
  if (out.length && out.length >= Math.ceil(items.length / 2)) add('info', `Répétitions un peu loin de votre objectif (${O.n})`, `Pour « ${O.n} », visez surtout ${O.r[0]} à ${O.r[1]} répétitions. Exercices concernés : ${out.map(mvName).join(', ')}.`);

  // 5) ordre des exercices
  const isCore = it => { const m = mvById(it.mv) || {}; return ['abdos', 'lombaires'].includes((m.pk || [])[0]) && !(typeof isPoly === 'function' && isPoly(m)); };
  const poly = items.map(it => isCore(it) ? null : typeof isPoly === 'function' && isPoly(mvById(it.mv)));
  const iso = poly.indexOf(false), lastPoly = poly.lastIndexOf(true);
  if (iso >= 0 && lastPoly > iso && items.length >= 3) { const a = items[iso], b = items[lastPoly], ma = mvById(a.mv), mb = mvById(b.mv), same = (ma.pk || []).some(k => (mb.pk || []).concat(mb.sk || []).includes(k));
    if (same) add('warn', 'Ordre à revoir', `« ${mvName(a)} » (isolation) passe avant « ${mvName(b)} » (gros mouvement) qui sollicite les mêmes muscles : ils arriveront fatigués sur l’exercice le plus important. Mettez les gros mouvements en premier.`, 'orderFix'); }
  const coreI = items.findIndex(it => ((mvById(it.mv).pk || [])[0] === 'abdos' || (mvById(it.mv).pk || [])[0] === 'lombaires') && !(typeof isPoly === 'function' && isPoly(mvById(it.mv))));
  const heavyAfter = items.slice(coreI + 1).some(it => /squat|soulevé|sdt|développé|rowing|militaire/i.test(mvName(it)) && Array.isArray(it.sets) && it.sets.some(z => +z.kg > 0));
  if (coreI >= 0 && heavyAfter) add('warn', 'Abdos / lombaires trop tôt', `« ${mvName(items[coreI])} » fatigue le tronc avant des mouvements chargés qui en ont besoin pour protéger le dos. Placez-le en fin de séance.`, 'orderFix');

  // 6) équilibres
  const sum = ks => ks.reduce((a, k) => a + (Z[k] || 0), 0), pu = sum(ANA_PUSH), pl = sum(ANA_PULL), kn = sum(ANA_KNEE), hp = sum(ANA_HIP);
  if (pu >= 6 && pl < pu / 2) add('warn', 'Beaucoup de « pousser », peu de « tirer »', `Pectoraux / triceps : ${anaN(pu)} séries contre ${anaN(pl)} pour le dos. Sur la durée, ce déséquilibre enroule les épaules. Ajoutez un tirage (rowing, tractions, tirage horizontal) dans cette séance ou la suivante.`);
  if (kn >= 6 && hp < kn / 3) add('info', 'Arrière des jambes peu travaillé', `Quadriceps : ${anaN(kn)} séries, fessiers et ischios : ${anaN(hp)}. Un soulevé de terre jambes tendues, un pont fessier ou un leg curl équilibrerait les genoux.`);

  // 7) échauffement
  const first = items[0], fm = mvById(first.mv);
  if (typeof isPoly === 'function' && isPoly(fm) && Array.isArray(first.sets) && first.sets.some(z => +z.kg > 0) && !first.sets.some(z => z.w === 'E'))
    add('info', 'Pas de série d’échauffement', `« ${mvName(first)} » commence directement à la charge de travail. Ajoutez 2 séries légères (50 % puis 75 %) pour préparer les articulations.`, 'warmFix');

  // 8) doublons, matériel, antécédents
  const dup = items.filter((it, i) => items.findIndex(x => x.mv === it.mv) !== i);
  if (dup.length) add('info', 'Exercice en double', `${[...new Set(dup.map(mvName))].join(', ')} apparaît deux fois. Regroupez les séries, ou remplacez par une variante (autre angle, autre matériel).`);
  const noMat = items.filter(it => typeof matOk === 'function' && !matOk(mvById(it.mv)));
  if (noMat.length) add('warn', 'Matériel que vous n’avez pas indiqué', `${noMat.map(mvName).join(', ')} : vérifiez que vous avez le matériel, ou remplacez-les (bouton ⇄ sur l’exercice).`);
  const risk = items.map(it => ({ it, r: typeof mvRisk === 'function' ? mvRisk(it.mv) : null })).filter(x => x.r && x.r.lvl >= 2);
  if (risk.length) add('bad', 'Attention à vos antécédents', risk.map(x => `${mvName(x.it)} : ${x.r.why}`).join('\n'));

  const nb = pts.filter(p => p.lvl === 'bad').length, nw = pts.filter(p => p.lvl === 'warn').length;
  const score = clamp(100 - nb * 18 - nw * 8 - pts.filter(p => p.lvl === 'info').length * 2, 25, 100);
  const verdict = score >= 85 ? 'Séance bien construite' : score >= 65 ? 'Bonne base, quelques réglages' : 'À retravailler';
  pts.sort((a, b) => ({ bad: 0, warn: 1, info: 2, ok: 3 })[a.lvl] - ({ bad: 0, warn: 1, info: 2, ok: 3 })[b.lvl]);
  return { score, verdict, sets, min, Z, pts, n: items.length };
}

// ---------- affichage ----------
let ANA_SRC = null; // 'live' ou id de séance type
function anaGet() { if (ANA_SRC === 'live') return L && L.items ? { nom: L.nom, items: L.items } : null; return (S.templates || []).find(t => t.id === ANA_SRC) || null; }
function anaSheet(src) {
  ANA_SRC = src; const sess = anaGet(); if (!sess) return;
  const A = sessAnalyze(sess);
  if (!A) return sheet(`<h2>🔍 Analyse de la séance</h2><p class="mu">Ajoutez au moins un exercice de musculation pour lancer l’analyse.</p>`);
  const col = A.score >= 85 ? 'var(--ac)' : A.score >= 65 ? 'var(--warn,#f59e0b)' : 'var(--dan,#ef4444)', C = 2 * Math.PI * 30;
  const icon = { bad: '⛔', warn: '⚠️', info: '💡', ok: '✅' };
  const fixBtn = f => f === 'restFix' ? `<button class="btn sm" style="margin-top:8px" onclick="anaFix('rest')">⏱ Appliquer les repos conseillés</button>` : f === 'orderFix' ? `<button class="btn sm" style="margin-top:8px" onclick="anaFix('order')">↕️ Remettre dans le bon ordre</button>` : f === 'warmFix' && ANA_SRC === 'live' && typeof addWarmups === 'function' ? `<button class="btn sm" style="margin-top:8px" onclick="anaFix('warm')">🔥 Ajouter l’échauffement</button>` : '';
  const zs = Object.entries(A.Z).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]), mx = Math.max(10, ...zs.map(([, v]) => v));
  sheet(`<h2>🔍 Analyse de « ${esc(sess.nom || 'ma séance')} »</h2>
    <div class="row" style="gap:14px;align-items:center;margin:6px 0 12px"><svg width="76" height="76" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="30" fill="none" stroke="var(--line2,rgba(127,127,127,.25))" stroke-width="8"/><circle cx="38" cy="38" r="30" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - A.score / 100)}" transform="rotate(-90 38 38)"/><text x="38" y="44" text-anchor="middle" font-size="19" font-weight="800" fill="currentColor">${A.score}</text></svg>
      <div><b style="font-size:17px">${A.verdict}</b><div class="mu small">${A.n} exercice${A.n > 1 ? 's' : ''} · ${A.sets} séries · environ ${A.min} min</div></div></div>
    ${A.pts.map(p => `<div class="card ana-p ana-${p.lvl}" style="margin:8px 0;padding:12px 14px"><b>${icon[p.lvl]} ${esc(p.t)}</b><div class="mu small" style="margin-top:4px;white-space:pre-line;line-height:1.45">${esc(p.d)}</div>${p.fix ? fixBtn(p.fix) : ''}</div>`).join('')}
    ${zs.length ? `<h3 class="sec" style="margin-top:14px">Séries par muscle</h3><div class="card" style="padding:10px 14px">${zs.map(([k, v]) => `<div class="ana-z"><span>${ZN[k]}</span><i><b style="width:${Math.round(v / mx * 100)}%;background:${v > 10 ? 'var(--warn,#f59e0b)' : 'var(--ac)'}"></b></i><em>${anaN(v)}</em></div>`).join('')}<div class="mu tiny" style="margin-top:6px">Muscle principal = 1 série, muscle secondaire = ½. Repère : 6 à 10 séries par muscle et par séance.</div></div>` : ''}
    <p class="mu tiny" style="margin-top:10px">Analyse indicative, basée sur les repères des études en entraînement de force. Écoutez aussi vos sensations.</p>
    <button class="btn pri w" style="margin-top:6px" onclick="closeSheet()">J’ai compris</button>`);
}
// corrections en un toucher
function anaFix(k) {
  const sess = anaGet(); if (!sess) return; const items = sess.items;
  if (k === 'rest') items.forEach(it => { if (it.ss || anaSets(it) < 2) return; const T = anaRestTarget(it), r = anaRest(it); if (r < T.lo - 10 || r > T.hi + 60) { const v = Math.round((T.lo + T.hi) / 2 / 15) * 15; it.rest = v; if (Array.isArray(it.sets)) it.sets.forEach(z => { if (z.r != null) z.r = v; }); } });
  if (k === 'order') {
    const w = it => { const m = mvById(it.mv) || {}, core = ['abdos', 'lombaires'].includes((m.pk || [])[0]) && !(typeof isPoly === 'function' && isPoly(m)); return core ? 2 : typeof isPoly === 'function' && isPoly(m) ? 0 : 1; };
    const sorted = items.map((it, i) => ({ it, i, w: it.ss || (items[i - 1] && items[i - 1].ss) ? null : w(it) }));
    if (sorted.some(x => x.w === null)) { toast('Superset dans la séance : réorganisez à la main'); return; }
    sorted.sort((a, b) => a.w - b.w || a.i - b.i); items.splice(0, items.length, ...sorted.map(x => x.it));
  }
  if (k === 'warm' && ANA_SRC === 'live') { addWarmups(0); }
  if (ANA_SRC === 'live') renderLive(); else save();
  haptic(10); toast(k === 'rest' ? '⏱ Repos ajustés' : k === 'order' ? '↕️ Exercices réordonnés' : '🔥 Échauffement ajouté');
  anaSheet(ANA_SRC);
}
