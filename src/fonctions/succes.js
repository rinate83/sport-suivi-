// ===================== Succès et parcours débutant =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

function startCard() {
  if (S.profile.start || S.sessions.length >= 3) return '';
  return `<div class="card" style="border-color:rgba(var(--acR),.45)"><b>👋 Bienvenue ! D’où partez-vous ?</b><div class="mu small" style="margin:4px 0 8px">Pour vous proposer le bon point de départ, sans vous brusquer.</div>${Object.entries(STARTS).map(([k, [e, l]]) => `<button class="li" onclick="startChoose('${k}')"><span class="em">${e}</span><span class="t"><b>${l}</b></span>${ic('right')}</button>`).join('')}</div>`;
}
function startChoose(k) {
  S.profile.start = k; S.easy = k === 'debut' || k === 'peu'; save();
  if (k === 'athlete' || k === 'regulier') { render(); return toast(k === 'athlete' ? '🏆 Faites le test de capacités : les barèmes vont jusqu’au niveau Élite.' : '💪 Faites le test de capacités pour des charges et un programme adaptés.', 4500); }
  const f = S.profile.sexe === 'f';
  sheet(`<h2>🌱 On démarre en douceur</h2><p class="small" style="line-height:1.5">Le <b>mode débutant</b> est activé : écrans simplifiés, explications des mots du sport, bouton « Trop dur ? » pour une version plus facile, repos plus longs. Vous pourrez le couper dans le Profil.</p>
    <div class="tip">💡 Le plus important au début : la régularité. 3 petites séances par semaine valent mieux qu’une grosse séance qui vous dégoûte. Les courbatures des premiers jours sont normales et passent vite.</div>
    <h3 class="sec">Choisissez votre programme</h3>${['premiers', f ? 'feminin' : null, 'courir30', f ? 'postpartum' : null].filter(Boolean).map(id => { const p = PROGRAMS.find(x => x.id === id); return `<button class="li" onclick="closeSheet();openProg('${id}')"><span class="em" style="font-size:24px">${p.ic}</span><span class="t"><b>${esc(p.nom)}</b><small>${p.sem} semaines · ${p.freq} séances / sem.</small></span>${ic('right')}</button>`; }).join('')}
    ${f ? '' : `<button class="li" onclick="closeSheet();openProg('feminin')"><span class="em" style="font-size:24px">🌸</span><span class="t"><b>Remise en forme au féminin</b><small>8 semaines · 3 séances / sem.</small></span>${ic('right')}</button>`}
    <p class="mu tiny" style="margin-top:10px">Reprise après une grossesse, une blessure ou avec un problème de santé : demandez d’abord l’avis de votre médecin.</p>`);
}
// parcours des premières semaines (mode débutant)
function beginnerCard() {
  if (!S.easy) return ''; const n = S.sessions.length; if (n >= 12) return '';
  const steps = [['Choisir un programme', !!S.prog], ['Faire sa 1re séance', n >= 1], ['3 séances dans la même semaine', weekStats(0).n >= 3 || weeksOk() >= 1], ['Remplir sa forme du jour', Object.keys(S.ready || {}).length > 0], ['Noter son poids ou une photo', (S.body || []).length > 0], ['10 séances', n >= 10]];
  const d = steps.filter(s => s[1]).length;
  return `<div class="card"><div class="row" style="justify-content:space-between"><b>🌱 Mon parcours débutant</b><span class="mu tiny">${d}/${steps.length}</span></div><div class="pbar" style="margin:8px 0"><i style="width:${Math.round(d / steps.length * 100)}%"></i></div>
    ${steps.map(([l, ok]) => `<div class="small" style="padding:3px 0;${ok ? 'color:var(--ac2)' : ''}">${ok ? '✅' : '⬜'} ${l}</div>`).join('')}<p class="mu tiny" style="margin:6px 0 0">${['Chaque champion a commencé par une première séance.', 'Bravo pour ce premier pas ! Le plus dur est fait.', 'Vous êtes lancé(e) : visez 3 séances cette semaine.', 'La régularité paie : vos progrès arrivent vite au début.'][Math.min(3, Math.floor(n / 3))]}</p></div>`;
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
  const ph = d <= 5 ? ['🩸', 'Règles', 'Écoutez-vous : séance plus douce si douleurs ou fatigue. Bouger soulage souvent les crampes ; hydratez-vous.'] : d <= 13 ? ['🌱', 'Phase folliculaire', 'Énergie en hausse : bon moment pour les séances intenses et les records.']
    : d <= 16 ? ['✨', 'Ovulation', 'Force au plus haut, mais ligaments plus souples : échauffement soigné, attention aux changements de direction.'] : ['🌙', 'Phase lutéale', 'Fatigue et chaleur possibles en fin de cycle : privilégiez endurance modérée et techniques, buvez davantage.'];
  return { d, len, e: ph[0], n: ph[1], tip: ph[2] };
}
function cycleHtml() { const c = cyclePhase(); return c ? `<div class="tip" style="margin-top:10px">${c.e} <b>${c.n}</b> (jour ${c.d}/${c.len}) : ${c.tip}</div>` : ''; }
function cycleSheet() {
  const C = S.cycle || {};
  sheet(`<h2>🌸 Suivi du cycle</h2><p class="mu small" style="line-height:1.5">Facultatif. Indiquez le 1er jour de vos dernières règles : l’appli affiche la phase du cycle et un conseil d’entraînement dans « Forme du jour ». Ces informations restent uniquement sur votre téléphone.</p>
    <div class="grid2"><label class="f">1er jour des dernières règles<input class="in" type="date" id="cyS" value="${C.start || ''}"></label><label class="f">Durée du cycle (jours)<input class="in" type="number" id="cyL" value="${C.len || 28}"></label></div>
    <button class="btn pri w" onclick="S.cycle={start:$('#cyS').value,len:+$('#cyL').value||28};save();closeSheet();render();toast('🌸 Enregistré')">${ic('check')}Enregistrer</button>${S.cycle ? `<button class="btn ghost w" style="margin-top:8px" onclick="delete S.cycle;save();closeSheet();render()">Désactiver et effacer</button>` : ''}`);
}
function comeback() { const D = [...new Set(S.sessions.map(s => s.date))].sort(); for (let i = 1; i < D.length; i++) if ((parseD(D[i]) - parseD(D[i - 1])) / 864e5 >= 14) return 1; return 0; }
function addBadges() { if (BADGES.some(b => b[0] === 'b_3')) return; BADGES2.forEach(b => { BADGES.push(b.slice(0, 5)); BADGE_OF[b[0]] = b[5]; }); }
function badgesSectionV2() {
  S.badges = S.badges || []; const open = window.__bcat || 'premiers';
  const counts = Object.keys(BADGE_CAT).map(k => [k, BADGES.filter(b => BADGE_OF[b[0]] === k)]);
  return `<h3 class="sec">Succès <span class="mu tiny" style="font-weight:600">${S.badges.length}/${BADGES.length}</span></h3><div class="card">${challengeLine()}
    <div class="chips hs" style="margin-top:10px">${counts.map(([k, L0]) => `<button class="chip ${open === k ? 'on' : ''}" onclick="window.__bcat='${k}';render()">${BADGE_CAT[k]} ${L0.filter(b => S.badges.includes(b[0])).length}/${L0.length}</button>`).join('')}</div>
    <div class="badges">${(counts.find(c => c[0] === open) || counts[0])[1].map(([id, e, n, d, f]) => { const ok = S.badges.includes(id); let c = 0, t = 1; try { [c, t] = f(); } catch (x) {} return `<div class="bdg ${ok ? 'on' : ''}" title="${esc(d)}"><span>${e}</span><b>${n}</b><small>${ok ? d : esc(d) + ' · ' + Math.min(c, t) + '/' + t}</small>${ok ? '' : `<i class="bp" style="width:${Math.round(Math.min(1, c / t) * 100)}%"></i>`}</div>`; }).join('')}</div></div>`;
}
function xpTotal() {
  let x = 0; S.sessions.forEach(s => { const sets = (s.items || []).reduce((a, it) => a + it.sets.filter(z => z.done).length, 0), pr = (s.items || []).reduce((a, it) => a + it.sets.filter(z => z.pr).length, 0);
    x += 40 + Math.min(120, +s.dur || 0) + sets * 3 + pr * 30 + Math.round(distKm(s) * 4); });
  return x + (S.badges || []).length * 60 + (S.tests || []).length * 80 + (S.progFinished || 0) * 400;
}
// emblème : bouclier hexagonal dégradé, étoiles selon le rang, reflet animé
function emblem(i, size = 84, anim) {
  const r = RANKS[i], id = 'rg' + i + Math.random().toString(36).slice(2, 6), stars = Math.min(5, Math.ceil((i + 1) / 2));
  return `<svg class="emb ${anim ? 'anim' : ''}" width="${size}" height="${size * 1.12}" viewBox="0 0 100 112" aria-label="Rang ${r.n}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${r.c[1]}"/><stop offset="1" stop-color="${r.c[0]}"/></linearGradient>
    <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="${id}c"><path d="M50 4 92 26v42c0 20-18 34-42 40C26 102 8 88 8 68V26z"/></clipPath></defs>
    ${i >= 7 ? `<path d="M50 0 98 24v44c0 24-22 38-48 44C24 106 2 92 2 68V24z" fill="${r.c[1]}" opacity=".35" class="aura"/>` : ''}
    <path d="M50 4 92 26v42c0 20-18 34-42 40C26 102 8 88 8 68V26z" fill="url(#${id})" stroke="rgba(255,255,255,.7)" stroke-width="2.5"/>
    <path d="M50 14 82 31v35c0 15-13 26-32 31C31 92 18 81 18 66V31z" fill="rgba(0,0,0,.22)" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/>
    <text x="50" y="66" text-anchor="middle" font-size="34">${r.ic}</text>
    <g fill="#fde68a" stroke="#92400e" stroke-width=".6">${Array.from({ length: stars }, (_, k) => { const x = 50 + (k - (stars - 1) / 2) * 11; return `<path transform="translate(${x} 88) scale(.42)" d="M0-10 3 -3 10-3 4 2 6 10 0 5-6 10-4 2-10-3-3-3z"/>`; }).join('')}</g>
    <g clip-path="url(#${id}c)"><rect class="shine" x="-60" y="0" width="40" height="112" fill="url(#${id}s)" transform="skewX(-20)"/></g></svg>`;
}
// passage de rang : animation plein écran
function checkRank() {
  const R = rankOf(); if (S.rank == null) { S.rank = R.i; save(); return; }
  if (R.i > S.rank) { S.rank = R.i; save(); setTimeout(() => rankUp(R.i), 1400); }
}
function checkBadges(quiet) {
  S.badges = S.badges || []; const got = [];
  BADGES.forEach(([id, e, n, , f]) => { const [c, t] = f(); if (c >= t && !S.badges.includes(id)) { S.badges.push(id); got.push(e + ' ' + n); } });
  if (got.length) { save(); if (!quiet) { setTimeout(() => { toast(got.length > 1 ? `🏅 ${got.length} badges débloqués : ${got.slice(0, 2).join(', ')}${got.length > 2 ? '…' : ''}` : '🏅 Badge débloqué : ' + got[0], 3500); confetti(80); }, 900); } }
}
function badgesSection() {
  S.badges = S.badges || [];
  return `<h3 class="sec">Trophées <span class="mu tiny" style="font-weight:600">${S.badges.length}/${BADGES.length}</span></h3><div class="card">${challengeLine()}<div class="badges">${BADGES.map(([id, e, n, d, f]) => { const ok = S.badges.includes(id), [c, t] = f(); return `<div class="bdg ${ok ? 'on' : ''}" title="${esc(d)}"><span>${e}</span><b>${n}</b><small>${ok ? d : Math.min(c, t) + '/' + t}</small></div>`; }).join('')}</div></div>`;
}
