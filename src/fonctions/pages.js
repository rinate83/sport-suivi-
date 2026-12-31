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

// v36.0 : S’entraîner et Suivi sont dans cases.js
// ---------- Moi : ton rang ----------
function moiScene() {
  const P = S.profile, R = rankOf(), T = sessTot(S.sessions);
  return `<div class="sc sc-moi" style="--ra:${R.r.c[0]};--rb:${R.r.c[1]}">${P.photo ? `<button class="moi-em ph" onclick="photoSheet()" aria-label="Changer ma photo">${avatarHtml(104)}</button>` : `<button class="moi-em" onclick="ranksSheet()" aria-label="Voir les rangs">${emblem(R.i, 128, 0, R.g)}</button>`}<div class="sc-t"><h1>${esc(P.prenom || 'Toi')}</h1><p>${esc(R.n)}${R.nx ? `, encore ${nFr(R.left)} XP avant ${esc(R.nn)}` : ''}</p>${gradeBar(R)}</div>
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
