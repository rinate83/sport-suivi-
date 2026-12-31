// parcours des premières semaines (mode débutant)
function beginnerCard() {
  if (!S.easy) return ''; const n = S.sessions.length; if (n >= 12) return ''; const G = careSlow() ? weekGoal() : 3;
  const steps = [['Choisir un programme', !!S.prog], ['Faire sa 1re séance', n >= 1], [`${G} séance${G > 1 ? 's' : ''} dans la même semaine`, weekStats(0).n >= G || weeksOk() >= 1], ['Remplir sa forme du jour', Object.keys(S.ready || {}).length > 0], ['Noter son poids ou une photo', (S.body || []).length > 0], ['10 séances', n >= 10]];
  const d = steps.filter(s => s[1]).length;
  return `<div class="card"><div class="row" style="justify-content:space-between"><b>🌱 Mon parcours débutant</b><span class="mu tiny">${d}/${steps.length}</span></div><div class="pbar" style="margin:8px 0"><i style="width:${Math.round(d / steps.length * 100)}%"></i></div>
    ${steps.map(([l, ok]) => `<div class="small" style="padding:3px 0;${ok ? 'color:var(--acT2)' : ''}">${ok ? '✅' : '⬜'} ${l}</div>`).join('')}<p class="mu tiny" style="margin:6px 0 0">${['Chaque champion a commencé par une première séance.', 'Bravo pour ce premier pas ! Le plus dur est fait.', `C’est lancé : vise ${G} séance${G > 1 ? 's' : ''} cette semaine.`, 'La régularité paie : tes progrès arrivent vite au début.'][Math.min(3, Math.floor(n / 3))]}</p></div>`;
}
// plus facile : échelon précédent de la progression, sinon une alternative de niveau plus bas
function easierOf(mv) {
  for (const L0 of LADDERS) { const i = L0.indexOf(mv); if (i > 0) return L0[i - 1]; }
  const m = mvById(mv), harder = x => LADDERS.some(L0 => L0.includes(mv) && L0.indexOf(x.id) > L0.indexOf(mv));
  return (altsFor(mv, 12).find(x => !harder(x) && (x.niv || 1) < (m.niv || 1)) || {}).id || null;
}
function tooHard(i) {
  const it = L.items[i], e = easierOf(it.mv);
  if (it.sets.some(z => +z.kg)) { it.sets.forEach(z => { if (!z.done && +z.kg) z.kg = Math.max(0, Math.round(z.kg * .85 / 2.5) * 2.5); }); renderLive(); return toast('😮‍💨 Charge baissée de 15 % : c’est très bien d’ajuster.'); }
  if (e) { const n = newItem(e); n.sets = it.sets.map((z, k) => z.done ? z : { ...(n.sets[k] || n.sets[0]) }); L.items[i] = n; renderLive(); return toast(`😮‍💨 Version plus facile : ${mvName(n)}. Aucune honte, c’est comme ça qu’on progresse.`, 4000); }
  it.sets.forEach(z => { if (!z.done) { if (z.reps) z.reps = Math.max(3, Math.round(z.reps * .7)); if (z.sec) z.sec = Math.max(10, Math.round(z.sec * .7)); } }); renderLive(); toast('😮‍💨 Moins de répétitions pour les séries suivantes.');
}
function lexiqueSheet() { sheet(`<h2>❓ Les mots du sport</h2>${LEXIQUE.map(([m, d]) => `<div class="kpi" style="margin-top:8px"><b>${m}</b><div class="mu small" style="margin-top:3px">${d}</div></div>`).join('')}`); }
// ---------- suivi du cycle (facultatif, reste sur le téléphone) ----------
function cyclePhase() {
  const C = S.cycle; if (!C || !C.start) return null; const len = clamp(+C.len || 28, 21, 40), d = ((Math.floor((Date.now() - parseD(C.start).getTime()) / 864e5) % len) + len) % len + 1;
  const ph = d <= 5 ? ['🩸', 'Règles', 'Écoute-toi : séance plus douce si douleurs ou fatigue. Bouger soulage souvent les crampes ; hydrate-toi.'] : d <= 13 ? ['🌱', 'Phase folliculaire', 'Énergie en hausse : bon moment pour les séances intenses et les records.']
    : d <= 16 ? ['✨', 'Ovulation', 'Force au plus haut, mais ligaments plus souples : échauffement soigné, attention aux changements de direction.'] : ['🌙', 'Phase lutéale', 'Fatigue et chaleur possibles en fin de cycle : privilégie endurance modérée et techniques, bois davantage.'];
  return { d, len, e: ph[0], n: ph[1], tip: ph[2] };
}
function cycleHtml() { const c = cyclePhase(); return c ? `<div class="tip" style="margin-top:10px">${c.e} <b>${c.n}</b> (jour ${c.d}/${c.len}) : ${c.tip}</div>` : ''; }
function cycleSheet() {
  const C = S.cycle || {};
  sheet(`<h2>🌸 Suivi du cycle</h2><p class="mu small" style="line-height:1.5">Facultatif. Indique le 1er jour de tes dernières règles : l’appli affiche la phase du cycle et un conseil d’entraînement dans « Forme du jour ». Ces informations restent uniquement sur ton téléphone.</p>
    <div class="grid2"><label class="f">1er jour des dernières règles<input class="in" type="date" id="cyS" value="${C.start || ''}"></label><label class="f">Durée du cycle (jours)<input class="in" type="number" id="cyL" value="${C.len || 28}"></label></div>
    <button class="btn pri w" onclick="S.cycle={start:$('#cyS').value,len:+$('#cyL').value||28};save();closeSheet();render();toast('🌸 Enregistré')">${ic('check')}Enregistrer</button>${S.cycle ? `<button class="btn ghost w" style="margin-top:8px" onclick="delete S.cycle;save();closeSheet();render()">Désactiver et effacer</button>` : ''}`);
}
function comeback() { const D = [...new Set(S.sessions.map(s => s.date))].sort(); for (let i = 1; i < D.length; i++) if ((parseD(D[i]) - parseD(D[i - 1])) / 864e5 >= 14) return 1; return 0; }
function addBadges() { if (BADGES.some(b => b[0] === 'b_3')) return; BADGES2.forEach(b => { BADGES.push(b.slice(0, 5)); BADGE_OF[b[0]] = b[5]; }); }
function badgesSectionV2() {
  checkBadges(1); const open = window.__bcat || 'premiers'; // v22.2 : un badge atteint est débloqué, donc compté
  const counts = Object.keys(BADGE_CAT).map(k => [k, BADGES.filter(b => BADGE_OF[b[0]] === k)]);
  return `<h3 class="sec">Succès <span class="mu tiny" style="font-weight:600">${S.badges.length}/${BADGES.length}</span></h3><div class="card">${challengeLine()}
    <div class="chips hs" style="margin-top:10px">${counts.map(([k, L0]) => `<button class="chip ${open === k ? 'on' : ''}" onclick="window.__bcat='${k}';render()">${BADGE_CAT[k]} ${L0.filter(b => S.badges.includes(b[0])).length}/${L0.length}</button>`).join('')}</div>
    <div class="badges">${(counts.find(c => c[0] === open) || counts[0])[1].map(([id, e, n, d, f]) => { const ok = S.badges.includes(id); let c = 0, t = 1; try { [c, t] = f(); } catch (x) {} return `<div class="bdg ${ok ? 'on' : ''}" title="${esc(d)}"><span>${emo(e)}</span><b>${n}</b><small>${ok ? d : esc(d) + ' · ' + Math.min(c, t) + '/' + t}</small>${ok ? '' : `<i class="bp" style="width:${Math.round(Math.min(1, c / t) * 100)}%"></i>`}</div>`; }).join('')}</div></div>`;
}
function xpTotal() {
  let x = 0; S.sessions.forEach(s => { const sets = (s.items || []).reduce((a, it) => a + it.sets.filter(z => z.done).length, 0), pr = (s.items || []).reduce((a, it) => a + it.sets.filter(z => z.pr).length, 0);
    x += 40 + Math.min(120, +s.dur || 0) + sets * 3 + pr * 30 + Math.round(distKm(s) * 4); });
  return x + (S.badges || []).length * 60 + (S.tests || []).length * 80 + (S.progFinished || 0) * 400;
}
// emblème : bouclier hexagonal dégradé, étoiles selon le rang, reflet animé
// v35.0 : insigne en métal (rendu 3D, outils/blasons/rangs3d.py) ; g = grade, de 0 à 3 losanges
const rankImg = (i, g) => `rangs/${i}${g ? '-' + g : ''}.webp`;
function emblem(i, size = 84, anim, g = 0) {
  const u = rankImg(i, g); return `<span class="emb ${anim ? 'anim' : ''}" style="width:${size}px;height:${size}px"><img src="${u}" width="${size}" height="${size}" alt="Insigne ${rankName(i, g)}" decoding="async">${anim ? `<i style="-webkit-mask-image:url(${u});mask-image:url(${u})"><b></b></i>` : ''}</span>`;
}
// passage de rang ou de grade : animation plein écran pour un rang, message pour un grade
function checkRank() {
  const R = rankOf(), k = R.i * 4 + R.g, k0 = S.rankK == null ? (S.rank == null ? k : S.rank < R.i ? S.rank * 4 : k) : S.rankK;
  if (S.rankK == null) { S.rank = R.i; S.rankK = k; save(); }
  if (k <= k0) return;
  S.rank = R.i; S.rankK = k; save(); Math.floor(k0 / 4) < R.i ? setTimeout(() => rankUp(R.i), 1400) : gradeUp(R);
}
function checkBadges(quiet) {
  S.badges = S.badges || []; const got = [], all = S.sessions;
  S.sessions = all.filter(countable); // badges : les séances éclair (moins de 2 min) ne comptent pas
  try { BADGES.forEach(([id, e, n, , f]) => { const [c, t] = f(); if (c >= t && !S.badges.includes(id)) { S.badges.push(id); got.push(emo(e) + ' ' + n); } }); } finally { S.sessions = all; }
  if (got.length) { save(); if (!quiet) { setTimeout(() => { toast(got.length > 1 ? `🏅 ${got.length} badges débloqués : ${got.slice(0, 2).join(', ')}${got.length > 2 ? '…' : ''}` : '🏅 Badge débloqué : ' + got[0], 3500); confetti(80); }, 900); } }
}
