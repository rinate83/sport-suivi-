// ===================== v27.0 : UNE SCÈNE PAR PAGE, LE RESTE EN MENUS DÉROULANTS =====================
// Demande de Nat (27/12/2026) : « tout a la même configuration, plus rien ne se démarque, trop d’informations par page ».
// Règle : 1. une seule scène en haut, différente sur chaque page (silhouette, photo, barres, rang) ; 2. au plus une action ; 3. le reste dans 3 à 5 menus fermés, un seul ouvert à la fois.
// Une ligne de menu = un titre et une valeur vivante à droite (jamais une description). Couleur de la page : --pg (style.css, body[data-pg]).
const MNO = {}; // menu ouvert par page, gardé tant que l’appli reste ouverte
function mnu(pg, L) {
  return `<div class="mnu">${L.filter(Boolean).map(([k, e, t, v, body, hot]) => { const on = MNO[pg] === k; return `<section class="mn${on ? ' on' : ''}" data-mn="${k}"><button class="mn-h" aria-expanded="${on}" onclick="mnTog('${pg}','${k}',this)"><span class="mn-i">${e}</span><b>${t}</b>${v ? `<span class="mn-v${hot ? ' hot' : ''}">${v}</span>` : ''}${ic('right')}</button><div class="mn-b"${on ? '' : ' inert'}><div>${body}</div></div></section>`; }).join('')}</div>`;
}
function mnTog(pg, k, b) {
  const on = MNO[pg] !== k; MNO[pg] = on ? k : ''; haptic(5);
  b.closest('.mnu').querySelectorAll(':scope>.mn').forEach(s => { const o = on && s.dataset.mn === k; s.classList.toggle('on', o); s.querySelector('.mn-h').setAttribute('aria-expanded', o); s.querySelector('.mn-b').inert = !o; });
  if (on) { loadThumbs(); setTimeout(() => { const r = b.getBoundingClientRect(); if (r.top < 70 || r.top > innerHeight * .6) window.scrollBy({ top: r.top - 90, behavior: S.calm ? 'auto' : 'smooth' }); }, 260); }
}
// ligne d’un menu ouvert : un titre, une valeur courte
const mnr = (t, v, a, cls = '') => `<button class="mnr ${cls}" onclick="${a}"><span>${t}</span>${v ? `<small>${v}</small>` : ''}${ic('right')}</button>`;
const mnShow = (pg, k, v, t) => { MNO[pg] = k; go(v, { t }); }; // ouvre une page sur un menu déjà déroulé
const mnGo = (v, s, t, x) => mnr(t, x, `go('${v}',{s:'${s}'})`);

// ---------- Santé : la silhouette, avec les zones douloureuses posées dessus ----------
const PT_F = { cou: [50, 36], epaule: [28, 50], coude: [19, 88], poignet: [10, 116], hanche: [40, 108], genou: [39, 158], cheville: [41, 212] }, PT_B = { dos: [50, 92], jambe: [40, 186] };
function sanScene() {
  const R = muscleRecov(), main = ['pecs', 'dorsaux', 'epaules', 'quadris', 'ischios', 'fessiers', 'abdos', 'biceps', 'triceps', 'mollets'], ok = main.filter(k => R[k] >= 75).length, tired = main.filter(k => R[k] < 75).sort((a, b) => R[a] - R[b]), Z = careZones ? Object.keys(careZones()) : [], P = painZs(1);
  const dots = (M, svg) => svg.replace('<text x="50" y="230"', Object.entries(M).filter(([z]) => P.includes(z) || Z.includes(z)).map(([z, [x, y]]) => `<g class="pz${painLvl(z) >= 4 ? ' hi' : ''}"><circle cx="${x}" cy="${y}" r="7"/><circle cx="${x}" cy="${y}" r="3"/></g>`).join('') + '<text x="50" y="230"'), col = k => R[k] < 50 ? '#f0576f' : R[k] < 75 ? '#f2a33c' : null;
  const z0 = P[0], big = z0 ? `${zNom(z0)}<i>${painLvl(z0)}/10</i>` : tired.length ? `${ok} muscles<i>sur ${main.length} prêts</i>` : 'Tout est prêt';
  const txt = z0 ? 'Tes séances évitent cette zone.' : tired.length ? `${tired.slice(0, 2).map((k, i) => i ? ZN[k].toLowerCase() : ZN[k]).join(' et ')} récupère${tired.length > 1 ? 'nt' : ''} encore.` : 'Tous tes muscles ont récupéré.';
  return `<div class="sc sc-san"><div class="sc-t"><h1>Santé</h1><div class="sc-big">${big}</div><p>${txt}</p><button class="btn sc-go" onclick="painForm()">${z0 ? 'Mettre à jour' : 'J’ai mal'}</button></div><div class="sc-body" onclick="go('sante',{s:'recup'})">${dots(PT_F, bodySvg('f', col))}${dots(PT_B, bodySvg('b', col))}</div></div>`;
}
function vSanteTop() {
  const H = S.health || {}, nA = (H.items || []).length, t = S.tests.at(-1), IR = injRecs(), on = repOn();
  return sanScene() + `<p class="sc-warn"><b>Douleur à 7/10 ou plus, gonflement, fourmillements, ou douleur depuis plus d’une semaine : arrête et consulte.</b> Bogatyr ne remplace ni ton médecin ni ton kiné.</p>`
    + mnu('sante', [
      ['rep', ic('loop'), 'Reprise après blessure', on ? 'Activée' : 'Arrêtée', repCard(), on],
      ['ant', ic('clip'), 'Mes blessures', H.done ? (nA ? nA + ' notée' + (nA > 1 ? 's' : '') : 'Aucune') : 'À remplir', mnGo('sante', 'ant', 'Antécédents et zones sensibles', '') + (IR[0] ? mnr(esc(IR[0].p.nom), 'Conseillé', `openProg('${IR[0].p.id}')`) : '') + mnGo('sante', 'reh', 'Programmes de rééducation', PROGRAMS.filter(p => p.reh).length), !H.done],
      ['forme', ic('batt'), 'Récupération', readiness().score + '/100', mnGo('sante', 'recup', 'Muscles et repères du jour', '') + mnr('Noter ma forme', '', 'readyForm()') + mnr('Pouls au repos', (S.fcLog || []).length ? S.fcLog.at(-1).v + ' bpm' : '', 'fcRestSheet()') + (S.profile.sexe === 'f' ? mnr('Suivi du cycle', S.cycle ? 'Activé' : '', 'cycleSheet()') : '')],
      ['test', ic('test'), 'Tests', t ? lvTxt(t) : 'Jamais fait', mnr(S.tests.length ? 'Refaire le test de capacités' : 'Test de capacités', '25 min', 'startTest()') + mnr('Tests complémentaires', '', 'tmodHub()') + mnr('Mes chiffres connus', '', 'knownStats()')]]);
}

// ---------- S’entraîner : la photo de la prochaine séance ----------
// photos assez belles pour tenir en grand ; toujours un exercice de la séance elle-même, sinon pas de photo
const SC_PH = ['squat', 'sdt', 'dc', 'tractions', 'dm', 'pompe', 'hipthrust', 'goblet', 'swing', 'fentes', 'thruster', 'rameur', 'presse', 'tirage', 'dips', 'gainage', 'worlds', 'boxjump'];
function trScene(P) {
  const nx = nextProgSession(), pp = nx && progPlan(nx), rec = !nx && recommend()[0], s = nx ? nx.s : rec && progSessions(rec)[0], its = ((s && s.items) || []).filter(i => !i.soin).map(i => i.mv), mv = SC_PH.find(id => its.includes(id) && IMG[id] && IMG[id][0] === 'webp' && !IMG[id][2]), im = mv && IMG[mv], src = im ? `img/${im[2] || ''}${im[3] || mv}-0.${im[0]}` : '';
  if (!nx && !rec) return '';
  const rest = pp && (pp.st === 'repos' || pp.st === 'fait');
  return `<div class="sc sc-tr${src ? '' : ' np'}"${nx ? '' : ` onclick="openProg('${rec.id}')"`}>${src ? `<img src="${src}" alt="" class="sc-ph">` : ''}<div class="sc-t"><h1>${esc((nx ? nx.p.nom : rec.nom).split(' — ')[0])}</h1><p>${nx ? `Prochaine séance : ${esc(heroTx(nx.s.nom)[0])}${rest ? ', après un jour de repos' : ''}` : `Conseillé pour toi, ${rec.sem} semaines`}</p>
    ${pp ? `<div class="sc-dots" role="img" aria-label="Semaine ${pp.wk + 1} sur ${pp.nWk}">${Array.from({ length: pp.nWk }, (_, i) => `<i class="${i < pp.wk ? 'ok' : i === pp.wk ? 'cur' : ''}"></i>`).join('')}<span>semaine ${pp.wk + 1} sur ${pp.nWk}</span></div>` : ''}
    <div class="sc-act">${nx ? `<button class="btn pri sc-go" onclick="startProgSession()">${ic('play')}${rest ? 'Faire quand même' : 'Démarrer'}</button><button class="btn sc-2" onclick="progPlanSheet()">Planning</button>` : `<button class="btn pri sc-go">Voir ce programme</button>`}</div></div></div>`;
}
function vTrainTop(P, recB) {
  const nx = nextProgSession(), n = catCount(), b = nx ? progBehind(progPlan(nx)) : 0;
  return trScene(P) + mnu('train', [
    (nx || S.prog || pgList().length) && ['suivi', ic('list'), nx ? 'Mon programme' : 'Mes programmes', b ? `${b} sem. de retard` : nx ? `${nx.done}/${nx.total}` : 'En pause', `<div class="mn-raw">${P.encours}</div>`, b],
    ['rec', '🎯', 'Choisis pour toi', '', recB],
    ['tout', ic('search'), 'Tous les programmes', n.prog, `<div class="mn-raw">${progFamilies()}</div>`],
    ['creer', ic('edit'), 'Créer le mien', '', mnr('Créer pas à pas', '10 questions', 'pbOpen()') + (S.pb && S.pb.T ? mnr('Modifier mon programme', '', 'PB_DRAFT=JSON.parse(JSON.stringify(S.pb));PB_WK=0;pbPreview()') : '') + mnr('Programme automatique', 'Sans question', 'customProgSheet()') + mnr('Tester mes capacités d’abord', '25 min', 'startTest()')]]);
}

// ---------- Suivi : tes douze dernières semaines ----------
function suScene() {
  const W = Array.from({ length: 12 }, (_, i) => weekStats(i - 11)), mx = Math.max(60, ...W.map(w => w.min)), t = monthTrack(new Date().getFullYear(), new Date().getMonth()), m = fmtDate(today(), { month: 'long' }), pd = parseD(today().slice(0, 8) + '01'); pd.setMonth(pd.getMonth() - 1);
  const pm = ymd(pd).slice(0, 7), dn = +today().slice(8), a = sessTot(S.sessions.filter(s => s.date.startsWith(today().slice(0, 7)))).min, b = sessTot(S.sessions.filter(s => s.date.startsWith(pm) && +s.date.slice(8) <= dn)).min, d = b >= 60 ? Math.round((a - b) / b * 100) : null;
  if (!S.sessions.length) return `<div class="sc sc-su"><div class="sc-t"><h1>Suivi</h1><div class="sc-big first">Ta courbe<i>commence à ta première séance</i></div><button class="btn pri sc-go" onclick="plusMenu()">${ic('play')}Démarrer</button></div></div>`;
  return `<div class="sc sc-su"><div class="sc-t"><h1>Suivi</h1><div class="sc-big">${t.n}<i>séance${t.n > 1 ? 's' : ''} en ${m}</i></div><p>${hmin(a) || 'Pas encore de temps noté'}${d != null && !careSlow() ? `, ${d >= 0 ? '+' : ''}${d} % de temps par rapport au mois dernier à la même date` : ''}</p></div>
    <div class="sc-bars" role="img" aria-label="Temps d’entraînement des 12 dernières semaines">${W.map((w, i) => `<span class="${i === 11 ? 'cur' : ''}${w.n >= weekGoal(i - 11) ? ' ok' : ''}"><i style="height:${Math.max(3, Math.round(w.min / mx * 100))}%"></i></span>`).join('')}</div><div class="sc-leg"><span>il y a 12 semaines</span><span>cette semaine</span></div></div>`;
}
function vSuiviTop(SB, soc) {
  const up = stuckLifts().slice(0, 2).length, R = rankOf(), G = S.goals.length, w = weekStats();
  return mnu('suivi', [
    ['prog', ic('trend'), 'Mes progrès', up ? `${up} charge${up > 1 ? 's' : ''} à monter` : '', (up ? `<div class="mn-raw">${stuckCard()}</div>` : '') + mnGo('sports', 'prog', 'Progrès et records', '') + mnr('Mes charges', '', "go('charges')") + mnGo('sports', 'obj', 'Objectifs', G || ''), up],
    ['sem', '📅', 'Ma semaine', `${w.n}/${weekGoal()}`, mnGo('sports', 'coup', 'En un coup d’œil', '') + mnGo('sports', 'charge', 'Charge par articulation', '') + mnGo('sports', 'recup', 'Récupération et muscles', '')],
    ['bil', '📄', 'Bilans', '', mnr('Bilan de la semaine', '', 'bilanSheet()') + mnr('Rapport du mois', '', 'monthReport()') + mnr('Carte de chaleur', '', 'heatSheet()') + mnr('Bilan en PDF', '', 'pdfSheet()') + mnr('Partager ma semaine', '', 'weekRecapImage(0)')],
    soc && ['soc', ic('users'), 'Badges et amis', esc(R.r.n), mnGo('sports', 'badges', 'Badges, rangs et série', '') + mnr('Défis et classement', '', "progT='amis';render();window.scrollTo(0,0)")]]) + (soc ? '' : '<p class="mu small" style="margin:14px 2px 0;line-height:1.5">Badges, amis et défis arrivent après ta première séance. <button class="lnk" onclick="S.socShow=1;save();render()">Les afficher maintenant</button></p>');
}

// ---------- Moi : ton rang ----------
function moiScene() {
  const P = S.profile, R = rankOf(), T = sessTot(S.sessions);
  return `<div class="sc sc-moi" style="--ra:${R.r.c[0]};--rb:${R.r.c[1]}">${P.photo ? `<button class="moi-em ph" onclick="photoSheet()" aria-label="Changer ma photo">${avatarHtml(104)}</button>` : `<button class="moi-em" onclick="ranksSheet()" aria-label="Voir les rangs">${emblem(R.i, 104)}</button>`}<div class="sc-t"><h1>${esc(P.prenom || 'Toi')}</h1><p>${esc(R.r.n)}${R.nx ? `, encore ${nFr(R.nx.xp - R.xp)} XP avant ${esc(R.nx.n)}` : ''}</p><div class="xpbar"><i style="width:${Math.round(R.pct * 100)}%"></i></div></div>
    <div class="moi-n"><div><b>${T.n}</b><small>séance${T.n > 1 ? 's' : ''}</small></div><div><b>${hmin(T.min) || '0'}</b><small>au total</small></div><div><b>${weeksOk()}</b><small>semaine${weeksOk() > 1 ? 's' : ''} tenue${weeksOk() > 1 ? 's' : ''}</small></div></div></div>`;
}
function vMoiTop() {
  const M = S.myCoach, K = S.coach || {}, co = typeof coachPending === 'function' && coachPending();
  return moiScene() + (isNewbie() ? firstStepsCard() : '') + mnu('moi', [
    ['prof', ic('user'), 'Mon profil', `${+S.profile.jours || '?'} séances/sem.`, mnr('Modifier mon profil', '', 'editProfile()') + mnr(S.profile.photo ? 'Changer ma photo' : 'Ajouter ma photo', '', 'photoSheet()') + mnGo('profil', 'profil', 'Niveau, matériel et sports', '') + `<div class="mn-raw">${staleCard()}</div>`],
    ['coach', ic('users'), 'Coach', co ? 'Nouvel envoi' : M ? esc(M.n) : '', mnr('Mon coach', M ? esc(M.n) : 'Entrer un code', "go('moncoach')") + mnr('Espace coach', K.space && !K.closed ? 'Mes clients' : '', "go('coach')"), co],
    ['app', ic('swap'), 'Appli et réglages', '', mnGo('profil', 'con', 'Strava, Garmin, installation', '') + mnGo('profil', 'notif', 'Notifications et rappels', '') + mnGo('profil', 'reg', 'Thème et couleur', '') + mnGo('profil', 'seance', 'Réglages de séance', '')],
    ['dat', ic('save'), 'Mes données', '', mnGo('profil', 'dat', 'Sauvegarder, restaurer, effacer', '') + mnr('Confidentialité', '', 'privacySheet()')],
    ['aide', ic('help'), 'Aide', 'v' + APP_VERSION, mnGo('profil', 'aide', 'Aide, nouveautés, signaler', '') + mnr('Premium', PAY_OPEN ? '' : 'Gratuit pendant la bêta', 'premOffer()')]]);
}

// ---------- Aujourd’hui : tout ce qui attend, dans un seul menu ----------
function homeTodo(N) {
  const R = remItems(), vital = new Set([privCard(), syncNewerCard(), rehCard(), healthHomeCard(), penCard(penMissed().filter(g => !penDone(g))), friendReqNotice()].filter(x => x && String(x).trim())), V = N.filter(x => vital.has(x)), O = N.filter(x => !vital.has(x)), n = R.length + O.length;
  return V.slice(0, 1).join('') + (n || V.length > 1 ? mnu('jour', [['todo', '📋', 'À faire quand tu veux', n + Math.max(0, V.length - 1), V.slice(1).join('') + R.map(x => mnr(x.n, '', x.go)).join('') + (O.length ? `<div class="mn-raw">${O[0]}</div>` : '') + (O.length > 1 ? mnr(`${O.length - 1} autre${O.length > 2 ? 's' : ''} message${O.length > 2 ? 's' : ''}`, '', 'noticesSheet()') : '') + mnr('Régler mes rappels', '', 'remSheet()')]]) : '');
}

// ---------- S’entraîner › Sports : les tiens en grand, les autres par famille ----------
const SP_FAM = [['combat', '🥊', 'Combat', ['boxe', 'muaythai', 'mma', 'judo', 'grappling', 'karate', 'escrime']], ['ballon', '⚽', 'Ballon', ['foot', 'rugby', 'basket', 'volley', 'hand']], ['prec', '🎾', 'Raquettes et précision', ['tennis', 'padel', 'golf', 'tir']],
  ['dehors', '⛰️', 'Montagne, eau et plein air', ['escalade', 'ski', 'surf', 'trail', 'aviron', 'equitation']], ['corps', '🤸', 'Course, danse et poids du corps', ['triathlon', 'sprint', 'danse', 'calisthenie']]];
function sportsTop() {
  const pr = (S.profile.pratique || []).filter(k => SPEC[k]), seen = SP_FAM.flatMap(x => x[3]), rest = Object.keys(SPEC).filter(k => !seen.includes(k)), F = rest.length ? SP_FAM.concat([['autres', '🏅', 'Autres', rest]]) : SP_FAM;
  const tile = k => { const r = specRisk(k); return `<button onclick="openSpec('${k}')"${r ? ' class="gs-no"' : ''}><span>${SPEC[k].ic}</span><b>${esc(SPEC[k].nom)}</b><small>${r ? 'Déconseillé pour l’instant' : 'Niveau ' + LV[specLevel(k)].toLowerCase()}</small></button>`; };
  return careTip('Les sports marqués ⚠️ sollicitent ta zone : la pratique est déconseillée pour l’instant, la préparation est adaptée.', carePlanBtn())
    + (pr.length ? `<div class="sc-tiles">${pr.map(tile).join('')}</div>` : `<div class="sc sc-tr np"><div class="sc-t"><h2>Quel est ton sport ?</h2><p>Une préparation physique faite pour lui, avec la prévention de ses blessures.</p><button class="btn pri sc-go" onclick="sportsPicker()">Choisir mes sports</button></div></div>`)
    + mnu('sports', F.map(([k, e, t, L]) => { const bad = L.filter(x => specRisk(x)).length; return [k, e, t, bad ? `${bad} déconseillé${bad > 1 ? 's' : ''}` : L.length, L.map(x => mnr(esc(SPEC[x].nom), specRisk(x) ? '⚠️ déconseillé' : pr.includes(x) ? 'mon sport' : '', `openSpec('${x}')`)).join(''), bad]; }))
    + (pr.length ? '<button class="btn ghost w" style="margin-top:13px" onclick="sportsPicker()">Changer mes sports</button>' : '');
}
// ---------- S’entraîner › Outils : quatre grandes portes, le reste par famille ----------
function toolsTop(B, big) {
  const E = { 'Séance': ['▶️', 'Séance'], 'Vélo, triathlon et GPS': ['🚴', 'Vélo, triathlon et GPS'], Calculateurs: ['🧮', 'Calculateurs'], 'Séances guidées': ['🎧', 'Séances guidées'] }, F = B.flatMap(x => x[1]);
  return `<div class="sc-tiles">${big.map(n => F.find(x => x[1] === n)).filter(Boolean).map(([e, n, d, a, r]) => `<button onclick="${a}"${r ? ' class="gs-no"' : ''}><span>${e}</span><b>${n}${r ? DOOR_BAD : ''}</b><small>${esc(d)}</small></button>`).join('')}</div>`
    + mnu('outils', B.map(([t, L]) => [norm(t).replace(/\W+/g, ''), E[t][0], E[t][1], L.length, L.map(([, n, d, a, r]) => mnr(n + (r ? DOOR_BAD : ''), esc(d), a)).join('')])) + '<p class="mu small" style="margin:14px 5px 0">Le chrono de repos est dans Démarrer › Plus.</p>';
}
