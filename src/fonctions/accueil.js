// ===================== Onglet Accueil =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// =====================================================================
// Bogatyr v6.6 : réorganisation de l’interface
//  Accueil = aujourd’hui (quoi faire maintenant)   ·   S’entraîner = programmes, séances, outils
//  Progrès = statistiques, calendrier, corps, tests, succès   ·   Profil = moi, santé, réglages
// Pour un nouveau venu : une seule carte « Tes premiers pas » qui guide étape par étape.
// =====================================================================
// ---------- premiers pas ----------
function firstSteps() {
  const H = S.health || {};
  return [
    { k: 'profil', l: 'Créer mon profil (santé, antécédents)', ok: !!H.done, go: "onboardStart('sante')", b: 'Compléter mon profil' },
    { k: 'test', l: 'Faire le test de capacités (25 min)', ok: !!S.tests.length || !!S.skipTest, go: 'startTest()', b: 'Commencer', skip: "S.skipTest=true;save();render()" },
    { k: 'prog', l: 'Choisir un programme', ok: !!S.prog, go: "go('programmes')", b: 'Voir les programmes' },
    { k: 'seance', l: 'Faire ma première séance', ok: S.sessions.length > 0, go: S.prog ? 'startProgSession()' : 'dayPlanSheet()', b: 'C’est parti' },
    { k: 'install', l: 'Installer l’appli sur l’écran d’accueil', ok: STANDALONE() || !!S.installHide, go: 'installApp()', b: 'Installer', skip: 'S.installHide=1;save();render()', opt: 1 },
  ];
}
function firstStepsCard() {
  if (!isNewbie()) return '';
  const L = firstSteps(), n = L.find(s => !s.ok), d = L.filter(s => s.ok).length;
  return `<div class="card" style="border-color:rgba(var(--acR),.5)"><div class="row" style="justify-content:space-between"><b>🚀 Tes premiers pas</b><span class="mu tiny">${d}/${L.length}</span></div>
    <div class="pbar" style="margin:8px 0 10px"><i style="width:${d / L.length * 100}%"></i></div>
    ${L.map(s => `<div class="row small" style="padding:5px 0;gap:8px;${s.ok ? 'color:var(--acT2)' : s === n ? 'font-weight:800' : 'color:var(--mu)'}"><span>${s.ok ? '✅' : s === n ? '👉' : '⬜'}</span><span style="flex:1">${s.l}${s.opt ? ' <span class="mu tiny">(conseillé)</span>' : ''}</span></div>`).join('')}
    ${n ? `<div class="grid2" style="margin-top:10px"><button class="btn pri" style="${n.skip ? '' : 'grid-column:1/-1'}" onclick="${n.go}">${n.b}</button>${n.skip ? `<button class="btn ghost" onclick="${n.skip}">Plus tard</button>` : ''}</div>` : ''}
    <div class="mu tiny" style="text-align:right;margin-top:8px"><a onclick="S.stepsHide=1;save();render()">Masquer ce guide</a></div></div>`;
}
// ---------- page de présentation ----------
function landingShow(fromProfile) {
  let el = $('#land'); if (!el) { el = document.createElement('div'); el.id = 'land'; document.body.appendChild(el); }
  // v23.1 (maquette A validée par Nat) : la promesse, l’appli en vrai, un seul bouton, trois arguments. Toujours en sombre, quel que soit le thème.
  const C = catCount(), mob = !STANDALONE() && (IOS || ANDROID), go1 = `<button class="ld-go" onclick="landStart()">Commencer gratuitement</button>`;
  const step = (n, t, d) => `<li><b aria-hidden="true">${n}</b><div><strong>${t}</strong><p>${d}</p></div></li>`;
  el.innerHTML = `<div class="ld">
    <div class="ld-top">${WORDMARK}${fromProfile || S.landSeen ? `<button class="ld-x" onclick="landClose()" aria-label="Fermer">${ic('x')}</button>` : '<button class="ld-re" onclick="landClose();syncRestoreForm()">Reprendre mes données</button>'}</div>
    <div class="ld-hero"><div class="ld-tx"><h1>${SLOGAN}</h1><p>Quelques questions, et ta première séance est prête.</p>${go1}<small>Sans compte, sans pub. iPhone et Android.</small></div>
      <div class="ld-vis"><img class="ld-helm" src="icons/logo.svg" alt="" draggable="false"><div class="ld-ph"><img src="vitrine/seance.webp" width="612" height="1324" alt="Une séance en cours dans Bogatyr : la série à faire en grand, avec les répétitions et le poids" draggable="false"></div></div></div>
    <section><h2>Mal au genou&nbsp;? Ta&nbsp;séance change.</h2><p>Tu notes ta douleur, les exercices déconseillés sont remplacés.</p>
      <div class="ld-demo"><div class="ld-pain"><span><small>Douleur du jour</small><strong>Genou</strong></span><b>6<i>/10</i></b></div>
        <div class="ld-sw off">${ic('x')}<s>Squat barre</s></div><div class="ld-sw on">${ic('check')}Hip thrust</div><div class="ld-sw">${ic('plus')}Un soin pour le genou</div></div>
      <small>Bogatyr ne remplace pas l’avis d’un médecin ou d’un kiné.</small></section>
    <section><h2>Tu vois chaque semaine réussie.</h2><p>Une pastille par séance, une coche par semaine tenue.</p><img class="ld-cal" src="vitrine/calendrier.webp" width="716" height="432" loading="lazy" alt="Un mois de séances dans le calendrier : une pastille de couleur par séance et une coche par semaine tenue" draggable="false"></section>
    <section class="ld-lock">${ic('lock')}<div><h2>Tout reste sur ton téléphone.</h2><p>Rien n’est envoyé sans ton accord.</p></div></section>
    <section><h2>Pour commencer</h2><ol class="ld-st">${step(1, 'Réponds à quelques questions', 'Niveau, matériel, douleurs et blessures.')}${step(2, 'Fais ta première séance', 'Guidée à la voix, exercice par exercice.')}${step(3, 'La suite s’ajuste', 'Selon ta forme et ce que tu as réussi.')}</ol><p class="ld-s">Le test complet de 25&nbsp;minutes vient quand tu veux.</p></section>
    <p class="ld-s ld-in">Dedans : ${C.prog} programmes, ${C.sp} préparations par sport, ${C.reh} rééducations et ${nFr(C.ex)} exercices. Avec tes amis ou ton coach, si tu veux.</p>
    <div class="ld-end"><div><h2>Ta première séance t’attend.</h2>${go1}${mob ? '<button class="ld-lk" onclick="installGate()">Comment l’installer sur ton téléphone</button>' : STANDALONE() ? '' : '<p>Ouvre ce lien sur ton téléphone pour l’installer comme une vraie appli.</p>'}
      <p>Conseils sportifs généraux, sans remplacer un avis médical.</p><div class="ld-ft"><button class="ld-lk" onclick="privacySheet()">Tes données</button>${fromProfile ? '<button class="ld-lk" onclick="landShare()">Partager</button>' : ''}${fromProfile || S.landSeen ? '<button class="ld-lk" onclick="landClose();syncRestoreForm()">Reprendre mes données</button>' : ''}</div></div></div></div>`;
  document.body.style.overflow = 'hidden'; el.scrollTop = 0;
}
function landClose() { const el = $('#land'); if (el) el.remove(); S.landSeen = 1; save(); document.body.style.overflow = ''; }
function landStart() { landClose(); const nb = !(S.health && S.health.done); if (nb && needInstall()) return installGate('onboard'); if (nb) onboardStart(); else render(); }
function landShare() { const url = location.origin + location.pathname, t = `Bogatyr — ${SLOGAN}`; if (navigator.share) navigator.share({ title: 'Bogatyr', text: t, url }).catch(() => {}); else copyTxt(url, 'Lien copié'); }
function bogHelm(x, y, s, c) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" fill-rule="evenodd"><path d="M0.5 -0.30 L0.565 0.03 L0.435 0.03 Z"/><circle cx="0.5" cy="-0.32" r="0.05"/><path d="M0.07 0.5 C0.07 0.2 0.28 0.05 0.5 0.01 C0.72 0.05 0.93 0.2 0.93 0.5 Z M0.485 0.06 L0.515 0.06 L0.515 0.47 L0.485 0.47 Z"/><rect x="0" y="0.47" width="1" height="0.13" rx="0.03"/><path d="M0.04 0.63 L0.96 0.63 L0.96 0.86 Q0.5 1.1 0.04 0.86 Z M0.11 0.69 Q0.27 0.64 0.43 0.72 L0.43 0.8 Q0.27 0.75 0.11 0.81 Z M0.89 0.69 Q0.73 0.64 0.57 0.72 L0.57 0.8 Q0.73 0.75 0.89 0.81 Z M0.454 0.63 L0.476 0.63 L0.476 0.99 L0.454 0.99 Z M0.524 0.63 L0.546 0.63 L0.546 0.99 L0.524 0.99 Z"/></g>`;
}
function bogWrap(t, n) { const L = []; let cur = ''; String(t).split(' ').forEach(w => { if ((cur + ' ' + w).trim().length > n && cur) { L.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) L.push(cur); return L; }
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
  if (w.km) st.push([fr(w.km, 1) + ' km', 'parcourus']); if (vol) st.push([vol >= 1000 ? fr(vol / 1000, 1) + ' t' : Math.round(vol) + ' kg', 'soulevés']); if (pr) st.push([String(pr), pr > 1 ? 'records' : 'record']);
  const S4 = st.slice(0, 4), cw = (W_ - 120) / S4.length;
  S4.forEach(([v, l], i) => { const x = 60 + i * cw + cw / 2; g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = RU(S4.length > 3 ? 64 : 76); g.fillText(v, x, 800); g.fillStyle = '#94a3b8'; g.font = F(28, 600); g.fillText(l.toUpperCase(), x, 850); }); g.textAlign = 'left';
  const sk = streak(); if (sk > 1) { g.fillStyle = t.ac2; g.font = F(40, 800); g.textAlign = 'center'; g.fillText(`🔥 ${sk} jours d’affilée`, W_ / 2, 980); g.textAlign = 'left'; }
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(60, 1130, W_ - 120, 2);
  g.fillStyle = '#e5e7eb'; g.font = F(34, 800); g.fillText('Bogatyr', 70, 1205); g.fillStyle = '#94a3b8'; g.font = F(28, 600); g.fillText('Le coach qui s’adapte à ton corps', 70, 1250);
  const blob = await new Promise(res => c.toBlob(res, 'image/png')), file = new File([blob], `bogatyr-semaine-${ymd(a)}.png`, { type: 'image/png' });
  sendShare({ file, text: `Ma semaine sur Bogatyr : ${w.n} séance${w.n > 1 ? 's' : ''}, ${hmin(w.min)}` });
}
/* ===================== ACCUEIL : séances faites aujourd’hui, avec leurs chiffres (touche pour le détail) ===================== */
function todayDone(list) {
  const nb = n => Math.round(n).toLocaleString('fr-FR');
  const rows = list.map(x => { const sp = SPORTS[x.sport] || SPORTS.autre || { ic: '🏅', nom: 'Séance' }, km = distKm(x), ser = (x.items || []).reduce((a, it) => a + (it.sets || []).filter(z => z.done).length, 0), v = x.items ? volKg(x) : 0, k = kc(x);
    const st = [x.dur ? '⏱️ ' + durTxt(x) : '', v ? '🏋️ ' + nb(v) + ' kg' : '', ser ? ser + ' série' + (ser > 1 ? 's' : '') : '', km ? '📍 ' + frDec(+km.toFixed(2)) + ' km' : '', k ? '🔥 ' + nb(k) + ' kcal' : '', x.rpe ? 'effort ' + x.rpe + '/10' : ''].filter(Boolean);
    return `<button class="td-row" onclick="openSession('${x.id}')"><span class="td-ic" style="--c:${sp.c || 'var(--ac)'}">${sp.ic}</span><span class="td-t"><b>${esc(x.nom || sp.nom)}</b><small>${st.map(t => '<span style="white-space:nowrap">' + t + '</span>').join(' · ') || 'Voir le détail'}</small></span><span class="td-go">›</span></button>`; }).join('');
  return `<div class="td-list">${rows}</div>${streak() > 1 ? `<div class="mu small" style="margin-top:6px;font-weight:600">🔥 ${streak()} jours d’affilée</div>` : ''}`;
}
function homeCal(solo) { // solo : le calendrier seul (Aujourd’hui) ; sinon le carrousel complet (Suivi › Historique)
  const y = calMonth.getFullYear(), m = calMonth.getMonth(), t = monthTrack(y, m), pc = clamp(Math.round(t.n / Math.max(1, t.goal) * 100), 0, 100);
  const late = t.cur && !t.slow && t.n < t.soFar, st = (v, l) => `<div style="flex:1;text-align:center"><b style="font-size:15px">${v}</b><div class="mu tiny">${l}</div></div>`;
  const s1 = `${calendar()}
    <div class="row" style="margin-top:6px;gap:4px"><div style="flex:1;text-align:center;cursor:pointer" role="button" tabindex="0" aria-label="Objectif du mois : explication" onclick="monthGoalInfo(${y},${m})"><b style="font-size:15px">${t.before ? '—' : t.n + '/' + t.goal}</b><div class="mu tiny">séances / objectif ⓘ</div></div>${st(t.days, 'jour' + (t.days > 1 ? 's' : '') + ' actif' + (t.days > 1 ? 's' : ''))}${st(hmin(t.min) || '0 min', 'au total')}${t.km ? st(t.km.toFixed(t.km < 100 ? 1 : 0).replace('.', ','), 'km') : ''}</div>
    <div class="pbar" style="margin:6px 2px 4px"><i style="width:${pc}%"></i></div>
    <div class="mu tiny hc-1l" style="text-align:center">${t.cur ? (t.before ? 'Profil créé après ce mois-ci : pas d’objectif' : t.n >= t.goal && t.goal ? '🏆 Objectif du mois atteint !' : late ? `⏳ ${t.soFar - t.n} séance${t.soFar - t.n > 1 ? 's' : ''} de retard sur l’objectif` : t.slow ? `🔄 ${careRateTxt()}, rien à rattraper` : '✅ Dans les temps pour l’objectif du mois') : t.goal ? `${pc} % de l’objectif du mois` : 'Pas d’objectif ce mois-là'}</div>`;
  if (solo) return `<div class="card hcs cal-solo">${s1}</div>`;
  const slides = [['📅 Calendrier', s1], ['🏅 Par sport', hcSports(y, m)], ['📆 Semaine par semaine', hcWeeks(y, m)], ['📈 Tendances', hcTrends(y, m)], ['💪 Mes progrès', progHtml(1)], ['🔋 Récupération', recovHtml(1)]];
  return `<div class="hcar-w"><div class="hcar" id="hcar" onscroll="hcarDot(this)">${slides.map(([n, b], i) => `<div class="card hcs">${i ? `<div class="hc-t"><b>${n}</b><span class="mu tiny cap1">${i === 5 ? 'en ce moment' : i === 4 ? (PG_W === 28 ? '4' : '12') + ' dernières semaines' : new Date(y, m, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</span></div>` : ''}${b}</div>`).join('')}</div>
    <div class="hcdots">${slides.map(([n], i) => `<button aria-label="${esc(n)}" class="${i === HC_I ? 'on' : ''}" onclick="hcarGo(${i})"></button>`).join('')}</div>
    <div class="row" style="justify-content:center;gap:18px;margin-top:8px"><a class="mu small" style="cursor:pointer" onclick="go('sports',{t:'histo'})">📜 Toutes mes séances</a><a class="mu small" style="cursor:pointer" onclick="go('sports',{t:'apercu'})">💪 Mes progrès</a></div></div>`;
}
// v20.2 : objectif du mois expliqué, relié au nombre de séances par semaine choisi
function monthGoalInfo(y, m) {
  const t = monthTrack(y, m), j0 = +S.profile.jours || 3, j = t.slow ? wantPerWeek() : j0, mix = !t.slow && !t.before && Math.round(j * t.nd / 7) !== t.goal, part = t.d1 > 1 && !t.before;
  sheet(`<h2>🎯 Objectif du mois</h2><p class="small" style="line-height:1.5">${t.slow ? `Il suit le rythme demandé : <b>${careRateTxt()}</b>. Ton rythme habituel (${j0} par semaine) reviendra tout seul ensuite.` : `Il découle de ton rythme : <b>${j} séance${j > 1 ? 's' : ''} par semaine</b>.`}</p>
    <div class="card small" style="line-height:1.6">${t.before ? 'Ton profil a été créé après ce mois : pas d’objectif pour lui.' : `${mix ? 'Avec un rythme plus doux les jours de reprise ou de douleur : ' : `${j} × ${t.nd} jour${t.nd > 1 ? 's' : ''} ÷ 7 = `}<b>${t.goal} séance${t.goal > 1 ? 's' : ''}</b> ${part ? `(à partir du ${t.d1}, jour de création de ton profil)` : 'sur le mois'}.<br>${t.slow ? `Tu en as fait <b>${t.n}</b>. Rien à rattraper.` : t.cur ? `À ce jour, être « dans les temps » = au moins <b>${t.soFar}</b> séance${t.soFar > 1 ? 's' : ''}. Tu en as fait <b>${t.n}</b>.` : `Tu en as fait <b>${t.n}</b>.`}`}</div>
    <p class="mu tiny" style="line-height:1.5">Seules les séances comptées font avancer la jauge (une séance de moins de 2 min ne compte pas).</p>
    <h3 class="sec">${t.slow ? 'Mon rythme habituel, après' : 'Changer mon rythme'}</h3><div class="chips">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button class="chip ${n === j0 ? 'on' : ''}" aria-pressed="${n === j0}" onclick="S.profile.jours=${n};save();render();monthGoalInfo(${y},${m})">${n}/sem.</button>`).join('')}</div>`);
}
function hcarInit() { const c = $('#hcar'); if (!c) return; if (HC_I) { c.style.scrollBehavior = 'auto'; c.scrollLeft = HC_I * c.clientWidth; c.style.scrollBehavior = ''; } hcarFit(); }
function hcarFit() { /* hauteur fixe identique pour toutes les diapos (CSS) */ }
// Le changement de hauteur n'a lieu qu'une fois le glissement terminé : le modifier en plein geste faisait sauter la page sur iPhone.
function hcarDot(c) { const i = Math.round(c.scrollLeft / Math.max(1, c.clientWidth)); if (i !== HC_I) { HC_I = i; haptic(5); $$('.hcdots button').forEach((b, k) => b.classList.toggle('on', k === i)); } clearTimeout(HC_T); HC_T = setTimeout(hcarFit, 160); }
function hcarGo(i) { const c = $('#hcar'); if (c) c.scrollTo({ left: i * c.clientWidth, behavior: 'smooth' }); }
function hcSports(y, m) {
  const [a, b] = hcRange(y, m), L = S.sessions.filter(s => s.date >= a && s.date <= b), by = {};
  L.forEach(s => { const o = by[s.sport] = by[s.sport] || { n: 0, min: 0, km: 0 }; o.n++; o.min += +s.dur || 0; o.km += distKm(s); });
  const E = Object.entries(by).sort((p, q) => q[1].min - p[1].min).slice(0, 4), mx = Math.max(1, ...E.map(e => e[1].min));
  if (!E.length) return '<div class="mu small" style="padding:30px 0;text-align:center">Aucune séance ce mois-ci.</div>';
  return E.map(([k, o]) => { const sp = SPORTS[k] || SPORTS.autre; return `<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><b>${sp.ic} ${esc(sp.nom)}</b><span class="mu small">${o.n} séance${o.n > 1 ? 's' : ''} · ${hmin(o.min)}${o.km ? ' · ' + fr(o.km, 1) + ' km' : ''}</span></div>${hcBar(o.min, mx, sp.c)}</div>`; }).join('')
    + `<div class="mu tiny" style="margin-top:8px">Part du temps : ${E.map(([k, o]) => `${(SPORTS[k] || SPORTS.autre).ic} ${Math.round(o.min / Math.max(1, E.reduce((x, e) => x + e[1].min, 0)) * 100)} %`).join(' · ')}</div>`;
}
function hcWeeks(y, m) {
  const d0 = monday(new Date(y, m, 1)), out = [];
  for (let w = 0; w < 6; w++) { const a = new Date(d0); a.setDate(a.getDate() + 7 * w); if (a.getMonth() !== m && a > new Date(y, m, 1)) break; const days = [...Array(7)].map((_, i) => { const d = new Date(a); d.setDate(d.getDate() + i); return ymd(d); });
    const L = S.sessions.filter(s => days.includes(s.date)), act = L.filter(countable).length, min = L.reduce((x, s) => x + (+s.dur || 0), 0), fut = days[0] > today(), goal = goalOfWeek(days[0]);
    out.push(`<div style="margin:5px 0"><div class="row" style="justify-content:space-between"><b>Sem. du ${parseD(days[0]).getDate()} ${parseD(days[0]).toLocaleDateString('fr-FR', { month: 'short' })}</b><span class="mu small">${fut ? 'à venir' : `${act}/${goal} séance${goal > 1 ? 's' : ''} · ${hmin(min) || '0 min'}`}${!fut && act >= goal ? ' ✅' : ''}</span></div>
      <div class="row" style="gap:3px;margin-top:4px">${days.map(d => { const n = S.sessions.filter(s => s.date === d), c = n.length ? (SPORTS[n[0].sport] || SPORTS.autre).c : d === today() ? 'rgba(34,197,94,.35)' : 'rgba(127,127,127,.15)'; return `<i style="flex:1;height:10px;border-radius:3px;background:${c};opacity:${parseD(d).getMonth() === m ? 1 : .35}"></i>`; }).join('')}</div></div>`); }
  return out.join('') + `<div class="mu tiny" style="margin-top:6px">${careSlow() ? `Rythme demandé : ${careRateTxt()}.` : `Objectif : ${weekGoal()} séance${weekGoal() > 1 ? 's' : ''} par semaine (modifiable dans le profil).`}</div>`;
}
function hcTrends(y, m) {
  // 12 semaines jusqu’à la fin du mois affiché (ou aujourd’hui)
  const end = new Date(Math.min(Date.now(), new Date(y, m + 1, 0).getTime())), mon = monday(end), W = [];
  for (let k = 11; k >= 0; k--) { const a = new Date(mon); a.setDate(a.getDate() - 7 * k); const b = new Date(a); b.setDate(b.getDate() + 6); const A = ymd(a), B = ymd(b), L = S.sessions.filter(s => s.date >= A && s.date <= B); W.push({ a, min: L.reduce((x, s) => x + (+s.dur || 0), 0), days: new Set(L.map(s => s.date)).size }); }
  const [a0, b0] = hcRange(y, m), L = S.sessions.filter(s => s.date >= a0 && s.date <= b0), rpe = L.filter(s => s.rpe), long = [...L].sort((p, q) => (+q.dur || 0) - (+p.dur || 0))[0], far = [...L].sort((p, q) => distKm(q) - distKm(p))[0];
  let prs = 0; L.forEach(s => { try { prs += sessStats(s).prs.length; } catch (e) {} });
  const avg = a => a.length ? a.reduce((x, v) => x + v, 0) / a.length : 0, l4 = avg(W.slice(8).map(w => w.min)), p8 = avg(W.slice(0, 8).map(w => w.min));
  return `<div class="mu tiny" style="margin:2px 0 4px">Temps d’entraînement par semaine (12 semaines)</div>
    ${lineSvg(W.map(w => w.min), W.map((w, i) => i % 3 === 0 || i === 11 ? `${w.a.getDate()}/${w.a.getMonth() + 1}` : ''), { fmt: v => hmin(Math.round(v)) || '0', live: ymd(end) === today() && new Date().getDay() !== 0, h: 140 })}
    <div class="hc-k3">
      <div class="kpi"><b>${p8 ? (l4 >= p8 ? '▲ ' : '▼ ') + Math.abs(Math.round((l4 / p8 - 1) * 100)) + ' %' : '—'}</b><div class="mu tiny">4 sem. vs 8 d’avant</div></div>
      <div class="kpi"><b>${rpe.length ? fr(avg(rpe.map(s => +s.rpe)), 1) + '/10' : '—'}</b><div class="mu tiny">effort moyen</div></div>
      <div class="kpi"><b>${long ? hmin(+long.dur || 0) : '—'}</b><div class="mu tiny">plus longue ${long ? (SPORTS[long.sport] || SPORTS.autre).ic : ''}</div></div>
      </div>`;
}
// ===================== v12.2 — chaque onglet plus simple =====================
// Accueil : alerte récupération dans la carte du jour · S’entraîner : démarrage en 3 questions, favoris
// Bouton + : saisie express en 2 appuis, « refaire comme la dernière fois » · Progrès : résumé du mois, comparer depuis l’historique
// Profil : 3 blocs + rappels d’infos à mettre à jour
// ---------------------------------------------------------------------------------

// ---------- Accueil : une ligne d’alerte utile, au plus ----------
function todayAlert(nx) {
  // v22.2 : douleur ou reprise d’abord : la séance proposée en tient compte
  if (careOn()) return `<div class="today-al" onclick="go('sante')" style="cursor:pointer">🩹 ${esc(careWhy()[0].toUpperCase() + careWhy().slice(1))}. Séance adaptée ›</div>`;
  const R = muscleRecov();
  if (nx && nx.s && nx.s.items) {
    const Z = [...new Set(nx.s.items.filter(it => { const m = mvById(it.mv); return m && m.cat === 'force' && !(typeof isWarm === 'function' && isWarm(it)); }).flatMap(it => (mvById(it.mv) || {}).pk || []))].filter(k => R[k] < 50).sort((a, b) => R[a] - R[b]);
    if (Z.length) return `<div class="today-al" onclick="recovSheet()">🔋 ${Z.slice(0, 2).map(k => `${ZN[k]} ${R[k]} %`).join(' · ')} : pas encore récupéré${Z.length > 1 ? 's' : ''}, allège ou prends « Autre séance »</div>`;
  }
  const tired = Object.entries(R).filter(([k, v]) => v < 40 && ['quadris', 'pecs', 'dorsaux', 'ischios', 'fessiers', 'epaules'].includes(k));
  if (!nx && tired.length) return `<div class="today-al" onclick="recovSheet()">🔋 ${tired.slice(0, 2).map(([k, v]) => `${ZN[k]} ${v} %`).join(' · ')} : la séance du jour les épargnera</div>`;
  return '';
}
function greeting() { const h = new Date().getHours(); return `${h < 18 ? 'Bonjour' : 'Bonsoir'}${S.profile.prenom ? ' ' + esc(S.profile.prenom) : ''} · ${fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long' })}`; }
// série réelle : jours consécutifs avec au moins une séance (aujourd'hui ou hier pour ne pas casser la série du jour)
function streak() {
  const days = new Set(S.sessions.filter(countable).map(x => x.date)); let d = new Date(); if (!days.has(ymd(d))) d.setDate(d.getDate() - 1);
  let n = 0; while (days.has(ymd(d))) { n++; d.setDate(d.getDate() - 1); } return n;
}
function mgHide() { S.manga = false; save(); render(); toast('Bannières masquées · réactivables dans Moi › Thème et couleur'); }
function homeBanner() {
  if (S.manga === false) return '';
  const done = S.sessions.some(x => x.date === today()), planned = plannedMap().has(today());
  const st = streak();
  // la grande affiche « VICTOIRE » ne s’affiche qu’un moment ; ensuite on revient à l’affiche du jour
  if (done && mgIdx == null && S.vicSeen !== today()) { clearTimeout(window.__vic); window.__vic = setTimeout(() => { S.vicSeen = today(); save(); }, 8000); return bogB(['VICTOIRE', st > 1 ? `${st} jours d’affilée. Rien ne peut t’arrêter !` : 'Séance faite aujourd’hui. Bravo, bogatyr.'], { tag: 'AUJOURD’HUI ✓', click: 'nextBanner()' }); }
  if (!planned && (S.prog || (S.remind && S.remind.days.length)) && mgIdx == null) return bogA(BOG_PROV[4], { tag: 'JOUR DE REPOS', click: 'nextBanner()' });
  const i = mgIdx == null ? Math.floor(Date.now() / 864e5) : mgIdx;
  return bogOfDay(i, { click: 'nextBanner()' });
}
function nextBanner() {
  haptic(10); mgIdx = (mgIdx == null ? Math.floor(Date.now() / 864e5) : mgIdx) + 1;
  const el = $('#view .bog'); if (el) { el.outerHTML = bogOfDay(mgIdx, { click: 'nextBanner()', cls: 'slam' }); }
}
function readyToday() { const r = (S.ready || {})[today()]; if (!r) return null; const v = READY_Q.map(([k]) => r[k] || 3), avg = v.reduce((a, b) => a + b, 0) / v.length; return { ...r, avg, mode: avg >= 3.5 ? 'go' : avg >= 2.5 ? 'light' : 'rest' }; }
function readyForm(after) {
  const r = (S.ready || {})[today()] || {};
  sheet(`<h2>Comment te sens-tu ?</h2><p class="mu small">30 secondes pour adapter la séance du jour à ta forme.</p>
    ${READY_Q.map(([k, e, l, lab]) => `<label class="f">${e} ${l}</label><div class="rq" data-k="${k}">${[1, 2, 3, 4, 5].map(v => `<button class="${(r[k] || 0) === v ? 'on' : ''}" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on'));this.classList.add('on');haptic(5)" title="${lab[v - 1]}"><b>${v}</b><small>${lab[v - 1]}</small></button>`).join('')}</div>`).join('')}
    <button class="btn pri w" style="margin-top:16px" onclick="saveReady(${after ? 1 : 0})">Valider</button>`);
}
function challengeLine() { const c = monthChallenge(), p = clamp(c.cur / c.target, 0, 1); return `<div class="chal"><span>${c.ic} Défi de ${c.month} : ${Math.min(c.cur, c.target)}/${c.target} ${c.lab}${p >= 1 ? ' ✅' : ''}</span><div class="pbar"><i style="width:${Math.round(p * 100)}%"></i></div></div>`; }
// v19.2.1 : séance interrompue (rechargement, appli fermée) toujours visible en haut de l’accueil, même si la fenêtre de reprise a été recouverte
function liveResumeCard() {
  if (typeof L !== 'undefined' && L) return ''; let o = null; try { o = JSON.parse(localStorage.getItem(LIVEKEY)); } catch (e) {}
  if (!o || Date.now() - (o.at || 0) > 18 * 36e5) return '';
  return `<div class="card row notice" style="border-color:rgba(34,197,94,.6)"><span class="em">⏯️</span><div style="flex:1"><b>Séance en cours : ${esc(o.nom || (SPORTS[o.sport] || {}).nom || '')}</b><div class="mu small">Rien n’est perdu, reprends où tu en étais.</div></div><button class="btn sm pri" onclick="liveResume()">Reprendre</button></div>`;
}
function vHome() {
  // Accueil minimaliste (façon Hevy / Apple Forme) : 1. la bande du jour, 2. la séance du jour + Démarrer, 3. la semaine en une ligne,
  // 4. un seul rappel à la fois (les autres derrière « N rappels »). Le carrousel, la forme, les plateaux… sont dans Progrès.
  const w = weekStats(), goal = weekGoal(), p = clamp(Math.round(w.n / goal * 100), 0, 100); // un seul compteur partout : le nombre de séances de la semaine
  const nx = nextProgSession(), r = readyToday(), tp = plannedMap().get(today()), doneToday = S.sessions.filter(x => x.date === today()), ph = phase(), PPH = nx ? progPlan(nx) : null;
  let h = liveResumeCard() + homeStrip() + coachMsgCard() + coachSeaCard();
  // ---- la séance du jour
  const title = doneToday.length ? `✅ ${doneToday.length > 1 ? doneToday.length + ' séances faites' : 'Séance faite'}` : tp && tp.express ? 'Aujourd’hui · journée chargée' : PPH && PPH.wait ? `Début du programme : ${ppJour(PPH.wait, today())}` : tp ? 'Prévue aujourd’hui' : nx ? 'Prochaine séance' : 'Aujourd’hui';
  const sub = doneToday.length ? todayDone(doneToday) : nx ? `${esc(nx.s.nom)}` : 'Une séance adaptée à ton temps et ton matériel';
  const meta = !doneToday.length && nx ? `${SPORTS[nx.s.sport].ic} ${esc(sessDesc(nx.s))}` : '';
  // v23.0 (maquette validée par Nat) : la séance à faire est le seul grand bloc plein de l’écran ; une fois faite, la carte redevient calme
  h += doneToday.length ? `<div class="card today min">${decoArt(null)}<div class="t-k">${title}</div><div class="t-n">${sub}</div>${duoOn() && duoToday() || secondSession(doneToday, nx)}</div>` : homeHero(nx, PPH, title, sub, meta, r, ph);
  h += homeState() + remStrip();
  // ---- la semaine en une ligne
  h += `<button class="card wk-line" onclick="go('sports',{t:'apercu'})"><div class="ring sm" style="--p:${p}" role="img" aria-label="${w.n} séance${w.n > 1 ? 's' : ''} sur ${goal}"><div><b>${w.n}/${goal}</b></div></div>
    <div class="t"><b>Cette semaine</b><small>${w.n ? [hmin(w.min) || '', w.km ? fr(w.km, 1).replace(/,0$/, '') + ' km' : '', streak() > 1 ? streak() + ' jours d’affilée' : ''].filter(Boolean).join(', ') || `${w.n} séance${w.n > 1 ? 's' : ''}` : 'Pas encore de séance'}</small></div>${ic('right')}</button>`;
  const hA = h; h = homeCal(1); /* v21.3 : le calendrier du mois sur Aujourd’hui, à la demande de Nat (confirmé en v22.3) ; les analyses du carrousel restent dans Suivi › Historique */
  if (typeof lvlUpCard === 'function') h += lvlUpCard() || (typeof pbLvlCard === 'function' ? pbLvlCard() : '');
  // ---- un seul rappel affiché, les autres regroupés
  const N = homeNotices();
  if (N.length) h += N[0] + (N.length > 1 ? `<button class="notice-more" onclick="noticesSheet()">🔔 ${N.length - 1} autre${N.length > 2 ? 's' : ''} rappel${N.length > 2 ? 's' : ''} ›</button>` : '');
  if (!S.sessions.length) h += `<div class="mu small" style="text-align:center;margin-top:14px">Première fois ? Touche <b>Ma séance du jour</b> : elle est déjà prête.</div>`;
  $('#view').innerHTML = `<div class="hm"><div class="hm-a">${hA}</div><div class="hm-b">${h}</div></div>`; hhInit(); hcarInit();
}
// grand bloc de la séance : « Sem. 1 · 5 × 5 A · squat, rowing » → titre court en grand, le reste en dessous
function heroTx(nom) { const [a, ...b] = String(nom || '').replace(/^Sem\. \d+ · /, '').split(' · '), t = b.join(' · '); return [a, t ? t[0].toUpperCase() + t.slice(1) : '']; }
function homeHero(nx, P, title, sub, meta, r, ph) {
  const [big, rest] = nx ? heroTx(nx.s.nom) : ['Ma séance du jour', sub], see = nx ? ' onclick="seanceApercu()" style="cursor:pointer"' : '';
  const dur = nx ? durLab(nx.s, { src: { type: 'prog' } }) : '', w = P ? P.inWk.length || P.perWk : 0;
  return `<div class="hbl"><div class="hero-r"><span>${title}${P && P.st === 'go' && !P.wait && title === 'Prochaine séance' ? ', c’est le bon jour' : ''}</span><b>${dur}</b></div>
    <div class="hero-r"><b class="hero-n${big.length > 22 ? ' s3' : big.length > 11 ? ' s2' : ''}"${see}>${esc(big)}</b>${nx ? `<button class="hero-d" onclick="seanceApercu()" aria-label="Voir le détail de la séance">Détail${ic('right')}</button>` : ''}</div>
    <div class="hero-t"${see}>${esc(rest) || meta.replace(/^\S+ /, '')}</div>
    ${nx ? `<button class="hero-p" onclick="${P ? 'progPlanSheet()' : 'seanceApercu()'}" aria-label="${P ? 'Voir mon planning' : 'Avancement'}"><span class="pbar"><i style="width:${Math.max(2, Math.round(nx.done / nx.total * 100))}%"></i></span><span>${P ? `Semaine ${P.wk + 1}/${P.nWk}, séance ${Math.min(P.doneWk + 1, w)}${careSlow() && P.rate < w ? '' : '/' + w}` : `${nx.done}/${nx.total}`}${ph ? ', ' + PH[ph.k][1] : ''}</span></button>` : ''}
    <button class="hero-go today-go" onclick="${nx ? 'startAdapted()' : 'dayPlanSheet()'}">${ic('play')}${nx ? (r && r.mode !== 'go' ? 'Démarrer (adaptée)' : 'Démarrer') : 'C’est parti'}</button></div>
    ${P && (P.st !== 'go' || P.wait) ? `<div class="today-al plan" onclick="progPlanSheet()">${progPlanLine(P)}${P.st === 'repos' ? ' · touche pour ton planning' : ''}</div>` : ''}${duoLine()}${typeof seasonLine === 'function' ? seasonLine() : ''}${todayAlert(nx)}
    <div class="t-l">${nx ? `<button onclick="dayPlanSheet()">Autre</button><button onclick="startProgSession(1)">Express</button>` : `<button onclick="go('programmes')">Programmes</button>`}<button onclick="expressLog()">Déjà faite</button></div>`;
}
// v22.3 : l’état du jour en deux touches (forme, douleur) ; récupération, articulations et série sont dans Suivi › En un coup d’œil
function homeState() {
  const r = readyToday(), R = readiness().score, z = painZs(1).sort((a, b) => painLvl(b) - painLvl(a))[0], col = v => v >= 70 ? '#22c55e' : v >= 45 ? '#f59e0b' : '#f43f5e', seen = r || S.sessions.length;
  const T = (v, l, c, a) => `<button class="hk" onclick="${a}"><b class="hc" style="--hc:${c || 'currentColor'}">${v}</b><small>${l}</small></button>`, sm = x => `<i>/${x}</i>`;
  return `<div class="hk-row hk2">${T(seen ? R + sm(100) : 'À noter', 'forme du jour', seen ? col(R) : '', seen && r ? 'readinessSheet()' : 'readyForm()')}${T(z ? painLvl(z) + sm(10) : 'Aucune', z ? 'douleur ' + esc(zNom(z).toLowerCase()) : 'douleur du jour', z ? (painLvl(z) >= 4 ? '#f43f5e' : '#f59e0b') : '', 'painForm()')}</div>`;
}
// image décorative de la carte du jour (style verre) : choisie selon le sport de la séance. Fichiers img/deco-*.
function decoArt(sess) {
  const sp = sess ? sess.sport : null, k = SPORTS[sp] ? SPORTS[sp].kind : null, txt = sess ? JSON.stringify(sess.items || '').toLowerCase() : '';
  const f = !sess ? 'casque' : /kettle|swing|goblet/.test(txt) || sp === 'hiit' || sp === 'combat' ? 'kettlebell' : sp === 'muscu' ? 'haltere' : sp === 'mobilite' ? 'rouleau' : k === 'cardio' || ['course', 'velo', 'natation', 'marche', 'ergo'].includes(sp) ? 'chrono' : 'ballon';
  return objArt(f, 't-art' + (/haltere|rouleau/.test(f) ? '' : ' r'));
}
// demandes d'ami en attente : c'est toi qui choisis (accepter, refuser ou bloquer)
function friendReqNotice() {
  const n = SO().uid && SO().rqN; if (!n) return '';
  return `<div class="card row notice" onclick="amiList()" style="cursor:pointer"><span class="em">👋</span><div style="flex:1"><b>${n > 1 ? n + ' demandes d’ami' : 'Une demande d’ami'}</b><div class="mu small">Tu choisis : accepter, refuser ou bloquer. Sans ton accord, rien n’est partagé.</div></div>${ic('right')}</div>`;
}
// v17.9 : 3 jours ou plus sans séance → une séance express de 15 min, déjà adaptée
function idleCard() {
  const last = (S.sessions || []).reduce((a, x) => x.date > a ? x.date : a, ''); if (!last || (S.smartRem || {}).ni === false) return '';
  const n = daysSince(last); if (n < (careSlow() ? 6 : 3) || S.idleHide === today() || (typeof L !== 'undefined' && L)) return '';
  return `<div class="card row notice"><span class="em">⏱️</span><div style="flex:1;cursor:pointer" onclick="DAY.alt=0;dayPlanSheet(15)"><b>${n} jours sans séance</b><div class="mu small">Une version de 15 min, adaptée à ta forme du jour ? Ça suffit pour garder le rythme.</div></div><button class="btn ghost sm" onclick="S.idleHide=today();save();render()" aria-label="Plus tard">✕</button></div>`;
}
// v19.9 : rappels de suivi discrets (pesée, mensurations, photo, pouls, tests, sauvegarde) — une ligne de pastilles ambre sous les indicateurs
function remItems() {
  if (isNewbie() && !(S.body || []).length) return [];
  const off = S.remOff || [], sn = S.remSnooze || {}, R = [], add = (k, ic, n, sub, go) => { if (!off.includes(k) && !(sn[k] && sn[k] > today())) R.push({ k, ic, n, sub, go }); };
  const W = [...(S.body || [])].filter(b => b.poids).map(b => b.date).sort().at(-1), mon = mesDue() ? mesChk() : [];
  if (!W) { if (S.profile.poids) add('poids', '⚖️', 'Pesée', 'à noter', 'mesStart()'); } else if (daysSince(W) >= 7) add('poids', '⚖️', 'Pesée', daysSince(W) + ' j', 'mesStart()');
  mon.filter(x => !x.ok && x.k !== 'poids').forEach(x => add(x.k, x.ic, { mes: 'Mensurations', photo: 'Photo du mois', fc: 'Pouls au repos', test: x.n.startsWith('Refaire le test') ? 'Retest' : 'Test complémentaire' }[x.k] || x.n, x.k === 'test' ? '6 sem.' : 'du mois', x.go));
  if (!mon.some(x => x.k === 'photo') && photoDue()) add('photo', '📸', 'Photo du mois', '', 'photoMonthSheet()');
  if (!mon.some(x => x.k === 'test')) { if (!S.tests.length && !S.skipTest) add('test', '🧪', 'Test initial', '20 min', 'startTest()'); else if (retestDue()) add('test', '🧪', 'Retest', '6 sem.', 'startTest()'); else if (tmodDueK().length) add('test', '🔬', 'Test complémentaire', '8 sem.', 'tmodHub()'); }
  if (needBackup()) add('save', '💾', 'Sauvegarde', daysSince(S.lastBackup) > 400 ? 'jamais' : daysSince(S.lastBackup) + ' j', 'exportData()');
  return R;
}
function remStrip() {
  const R = remItems(); if (!R.length) return '';
  const x = R[0], n = R.length - 1; // v23.0 : le premier rappel en clair, les autres et les réglages à droite
  return `<div class="rem-1"><button class="rem-go" onclick="${x.go}"><i></i>À faire : ${x.n.toLowerCase()}</button><button class="rem-o" onclick="remSheet()" aria-label="${n ? `Voir ${n} autre${n > 1 ? 's' : ''} rappel${n > 1 ? 's' : ''}` : 'Gérer les rappels'}">${n ? `et ${n} autre${n > 1 ? 's' : ''}` : 'Gérer'}${ic('right')}</button></div>`;
}
function remSheet() {
  const R = remItems(), all = [['poids', '⚖️ Pesée chaque semaine'], ['mes', '📏 Mensurations du mois'], ['photo', '📸 Photo du mois'], ['fc', '💓 Pouls au repos'], ['test', '🧪 Test de capacités (toutes les 6 semaines)'], ['save', '💾 Sauvegarde']], off = S.remOff || [];
  sheet(`<h2>📌 Rappels de suivi</h2><p class="mu small">Ils s’affichent en petit sous tes indicateurs, seulement quand c’est le moment.</p>
    ${R.length ? R.map(x => `<div class="row" style="gap:8px;margin:6px 0"><button class="li" style="flex:1;margin:0" onclick="closeSheet();${x.go}"><span class="em">${x.ic}</span><span class="t"><b>${x.n}</b>${x.sub ? `<small>${x.sub}</small>` : ''}</span></button><button class="btn sm ghost" onclick="(S.remSnooze=S.remSnooze||{})['${x.k}']=ymd(new Date(Date.now()+3*864e5));save();render();remSheet()">Plus tard</button></div>`).join('') : '<p class="mu small">Rien à faire pour l’instant ✅</p>'}
    <h3 class="sec">Afficher</h3>${all.map(([k, n]) => `<label class="row tgl"><span style="flex:1">${n}</span><input type="checkbox" ${off.includes(k) ? '' : 'checked'} onchange="S.remOff=(S.remOff||[]).filter(x=>x!=='${k}');if(!this.checked)S.remOff.push('${k}');save();render()"></label>`).join('')}`);
}
// tous les rappels possibles, du plus important au moins important (affichés un par un sur l’accueil)
function homeNotices() {
  const nb = isNewbie(), ph = phase(), L = [];
  const push = x => { if (x && String(x).trim()) L.push(x); };
  push(privCard()); push(syncNewerCard()); push(rehCard()); push(healthHomeCard()); push(penCard(penMissed().filter(g => !penDone(g))));
  push(friendReqNotice()); if (typeof statsAskCard === 'function') push(statsAskCard()); if (typeof chNotice === 'function') push(chNotice()); push(idleCard()); push(bilanBanner()); if (S.event && ph && !(S.event.type && S.event.type !== 'compet')) push(eventCard()); push(planPrompt());

  if (!S.profile.naissance && S.health && S.health.done && !S.birthHide) push(`<div class="card row notice" onclick="go('profil')" style="cursor:pointer"><span class="em">🎂</span><div style="flex:1"><b>Ta date de naissance</b><div class="mu small">Pour que l’âge (FC max, calories) se mette à jour tout seul.</div></div>${ic('right')}</div>`);
  push(backupCard()); push(installCard());
  push(aiWeekCard());
  return L;
}
function noticesSheet() { sheet(`<h2>🔔 Rappels</h2><div class="notices">${homeNotices().join('')}</div>`); }
// bande du jour (remplace la grande affiche, toujours activable dans Moi › Réglages de séance)
function homeStrip() {
  if (S.manga === false) return '';
  if (S.posterBig) return homeBanner();
  const k = Math.floor(Date.now() / 864e5), done = S.sessions.some(x => x.date === today()), st = streak();
  if (done) return `<div class="strip ok"><b>Victoire</b><span>${st > 1 ? `${st} jours d’affilée. Rien ne peut t’arrêter.` : 'Séance faite. Bravo, bogatyr.'}</span></div>`;
  const P = BOG_PROV[k % BOG_PROV.length];
  return `<div class="strip" onclick="this.querySelector('span').textContent=BOG_PROV[(++window.__pv||(window.__pv=${k}+1))%BOG_PROV.length][0]"><span>${esc(P[0])}</span></div>`;
}
function weekChart(k = 1) {
  const c = $('#weekChart'); if (!c) return; const W = c.width = c.clientWidth * 2, H = c.height = 240, x = c.getContext('2d'), a = monday(new Date());
  const days = [...Array(7)].map((_, i) => { const d = new Date(a); d.setDate(d.getDate() + i); return ymd(d); });
  const per = days.map(d => S.sessions.filter(s => s.date === d)), mx = Math.max(30, ...per.map(L => L.reduce((s, z) => s + (+z.dur || 0), 0)));
  const bw = W / 7, lab = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  per.forEach((L, i) => {
    let y = H - 40; const x0 = i * bw + bw * .22, w = bw * .56;
    x.fillStyle = 'rgba(255,255,255,.06)'; roundRect(x, x0, 16, w, H - 56, 12); x.fill();
    L.forEach(s => { const h = (+s.dur || 0) / mx * (H - 60) * k; x.fillStyle = SPORTS[s.sport].c; roundRect(x, x0, y - h, w, Math.max(h, 6), 10); x.fill(); y -= h; });
    x.fillStyle = days[i] === today() ? '#4ade80' : '#64708a'; x.font = '700 22px -apple-system,system-ui'; x.textAlign = 'center'; x.fillText(lab[i], x0 + w / 2, H - 8);
  });
}
// chiffre foncé ou blanc selon la pastille : toujours le plus lisible des deux (mêmes parts de couleur que --k dans style.css)
function calDark(c, lvl) {
  const m = /^#([0-9a-f]{6})$/i.exec(c); if (!m) return false; const k = [0, .45, .65, .82, 1][lvl], b = [11, 18, 32], lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const L = [0, 2, 4].map((p, i) => lin(parseInt(m[1].slice(p, p + 2), 16) * k + b[i] * (1 - k))).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0); return (L + .05) / .055 > 1.05 / (L + .05);
}
function calendar() {
  // Calendrier v14.2 : pastilles rondes teintées par le sport principal (plus foncées = plus longue séance), jours d'affilée reliés,
  // séance prévue en pointillés, colonne « semaine » avec un mini-anneau séances / objectif, bouton « Aujourd'hui ».
  const y = calMonth.getFullYear(), m = calMonth.getMonth(), first = new Date(y, m, 1), start = monday(first), plan = plannedDays(), td = today();
  const byDay = {};
  S.sessions.forEach(s => { (byDay[s.date] = byDay[s.date] || []).push(s); });
  const cur = new Date(); const isCur = cur.getFullYear() === y && cur.getMonth() === m;
  let h = `<div class="cal-h cal2-h"><div><b class="cap1 cal2-m">${first.toLocaleDateString('fr-FR', { month: 'long' })}</b> <span class="mu cal2-y">${y}</span></div>
    <div class="row" style="gap:6px">${isCur ? '' : `<button class="cal2-today" onclick="calMonth=new Date(${cur.getFullYear()},${cur.getMonth()},1);haptic(6);render()">Aujourd’hui</button>`}<button aria-label="Mois précédent" onclick="calMonth=new Date(${y},${m - 1},1);render()">${ic('left')}</button><button aria-label="Mois suivant" onclick="calMonth=new Date(${y},${m + 1},1);render()">${ic('right')}</button></div></div>
    <div class="cal cal2">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => `<div class="dn${i > 4 ? ' we' : ''}">${d}</div>`).join('')}<div class="dn wk" title="Séances de la semaine / objectif">sem.</div>`;
  for (let w = 0; w < 6; w++) {
    const d0 = new Date(start); d0.setDate(d0.getDate() + w * 7);
    if (w >= 4 && d0.getMonth() !== m && d0 > first) break;
    let act = 0, past = 0; const goal = goalOfWeek(ymd(d0));
    const days = [...Array(7)].map((_, i) => { const d = new Date(d0); d.setDate(d.getDate() + i); const k = ymd(d); return { d, k, L: byDay[k] || [] }; });
    days.forEach((o, i) => {
      const { d, k, L } = o; act += L.length; if (k <= td) past++; // séances de la semaine (même compteur que l’accueil)
      const min = L.reduce((a, s) => a + (+s.dur || 0), 0), lvl = !L.length ? 0 : min >= 75 ? 4 : min >= 45 ? 3 : min >= 25 ? 2 : 1;
      const main = L.length ? [...L].sort((p, q) => (+q.dur || 0) - (+p.dur || 0))[0].sport : null, col = main && SPORTS[main] ? SPORTS[main].c : 'var(--ac)';
      const prevA = i > 0 && days[i - 1].L.length, nextA = i < 6 && days[i + 1].L.length, others = [...new Set(L.map(s => s.sport))].filter(x => x !== main).slice(0, 2);
      const cls = ['d', d.getMonth() !== m ? 'out' : '', k === td ? 'today' : '', L.length ? 'act l' + lvl + (calDark(col, lvl) ? ' dk' : '') : '', L.length && prevA ? 'jl' : '', L.length && nextA ? 'jr' : '', plan.has(k) && !L.length && k >= td ? 'plan' : '', S.avail[k] ? 'av-' + S.avail[k] : '', k > td ? 'fut' : ''].filter(Boolean).join(' ');
      const lab = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + (L.length ? ` : ${L.length} séance${L.length > 1 ? 's' : ''}, ${hmin(min) || ''}` : plan.has(k) ? ' : séance prévue' : '');
      h += `<button class="${cls}" style="--c:${col}" onclick="openDay('${k}')" aria-label="${esc(lab)}"><span class="n">${d.getDate()}</span>${L.length > 1 ? `<span class="x">${L.length}</span>` : ''}${others.length ? `<span class="dots">${others.map(x => `<i style="background:${SPORTS[x] ? SPORTS[x].c : '#999'}"></i>`).join('')}</span>` : ''}</button>`;
    });
    const p = Math.min(1, act / goal), C = 2 * Math.PI * 11, ok = act >= goal;
    const fut = !past;
    h += `<div class="wk${ok ? ' ok' : ''}${fut ? ' fut' : ''}" aria-label="Semaine : ${act} séance${act > 1 ? 's' : ''} sur ${goal}"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="11" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="3.5"/><circle cx="15" cy="15" r="11" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 15 15)"${p ? '' : ' opacity="0"'}/></svg><b>${ok ? '✓' : fut ? '' : act}</b></div>`;
  }
  const used = [...new Set(S.sessions.filter(s => s.date.slice(0, 7) === ymd(first).slice(0, 7)).map(s => s.sport))].filter(s => SPORTS[s]).slice(0, 5);
  return h + `</div><div class="legend cal2-leg">${used.map(s => `<span><i style="background:${SPORTS[s].c}"></i>${SPORTS[s].nom}</span>`).join('')}${plan.size ? '<span><i class="pl"></i>Prévue</span>' : ''}<span><i class="int"></i>plus foncé = plus long</span>${Object.keys(S.avail || {}).length ? '<span><i style="background:#94a3b8"></i>Indispo</span>' : ''}</div>`;
}
function enhance() {
  plFixIn($('#view')); a11yFix($('#view')); a11yFix($('#top'));
  const key = route.v + (route.sp || '') + (route.v === 'sport' ? spTab : '') + (route.v === 'programmes' ? progF : '');
  const fresh = key !== lastKey; lastKey = key;
  if (fresh && !reduced()) {
    [...$('#view').children].forEach((el, i) => { el.style.setProperty('--i', Math.min(i, 12)); el.classList.add('rise'); });
    countUp(); fillBars(); ringFill();
    if ($('#weekChart')) { const t0 = performance.now(); const st = t => { const k = Math.min(1, (t - t0) / 700); weekChart(1 - Math.pow(1 - k, 3)); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }
  }
  const cal = $('#view .cal'); if (cal) swipeCal(cal.parentElement);
  $$('#view .li[onclick^="openSession"]').forEach(swipeDelete);
}
// chiffres qui défilent jusqu'à leur valeur
function countUp() {
  $$('#view .kpi .v, #view .ring b, #view .hero [data-count]').forEach(el => {
    const tn = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent)); if (!tn) return;
    const m = tn.textContent.match(/(\d+(?:[.,]\d+)?)/); if (!m) return;
    const target = parseFloat(m[1].replace(',', '.')), dec = (m[1].split(/[.,]/)[1] || '').length, pre = tn.textContent.slice(0, m.index), post = tn.textContent.slice(m.index + m[1].length);
    if (!target) return; const t0 = performance.now(), D = 800;
    const st = t => { const k = Math.min(1, (t - t0) / D), v = target * (1 - Math.pow(1 - k, 3)); tn.textContent = pre + v.toFixed(dec) + post; if (k < 1) requestAnimationFrame(st); };
    requestAnimationFrame(st);
  });
}
function fillBars() { $$('#view .pbar i').forEach(i => { const w = i.style.width; i.style.width = '0'; requestAnimationFrame(() => requestAnimationFrame(() => { i.style.width = w; })); }); }
function ringFill() { const r = $('#view .ring'); if (!r) return; const p = +getComputedStyle(r).getPropertyValue('--p') || 0, t0 = performance.now(); const st = t => { const k = Math.min(1, (t - t0) / 900); r.style.setProperty('--p', (p * (1 - Math.pow(1 - k, 3))).toFixed(1)); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }
// calendrier : balayer pour changer de mois
function swipeCal(box) {
  if (box.dataset.sw || box.closest('.hcar')) return; box.dataset.sw = 1; let x0 = null, y0 = 0;
  box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + (dx < 0 ? 1 : -1), 1); haptic(8); render(); const c = $('#view .cal'); if (c) c.classList.add(dx < 0 ? 'slideL' : 'slideR'); } });
}
// confettis
function confetti(n = 100) {
  if (reduced()) return; const c = document.createElement('canvas'), W = c.width = innerWidth * 2, H = c.height = innerHeight * 2, x = c.getContext('2d');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:300'; document.body.appendChild(c);
  const col = ['#22c55e', '#4ade80', '#14b8a6', '#facc15', '#818cf8', '#f472b6', '#fb923c'];
  const P = Array.from({ length: n }, () => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .55, vx: (Math.random() - .5) * 34, vy: -Math.random() * 46 - 18, r: Math.random() * 10 + 6, a: Math.random() * 6, va: (Math.random() - .5) * .4, c: col[Math.random() * col.length | 0] }));
  const t0 = performance.now(); const st = t => { x.clearRect(0, 0, W, H); P.forEach(p => { p.vy += 1.4; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
    if (t - t0 < 2200) requestAnimationFrame(st); else c.remove(); }; requestAnimationFrame(st);
}
