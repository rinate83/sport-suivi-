// ===================== v7.9 — Navigation claire, recherche, 2 séances par jour, haltères =====================

// ---------- Haltères : on note le poids d’UN haltère ----------
function kgLab(m) {
  const t = m ? (m.mat || '') + ' ' + (m.n || '') : '';
  if (/kettlebell/i.test(t) && !/barre/i.test(m.mat || '')) return 'Kg / kettlebell 🧮';
  if (/haltère/i.test(t)) return /barre/i.test(m.mat || '') ? 'Kg (1 haltère) 🧮' : 'Kg / haltère 🧮';
  return 'Kg 🧮';
}
// ---------- Deux séances par jour ----------
function perDaySetting() {
  const v = +S.profile.perDay || 1;
  return `<div class="card" style="margin-top:8px"><b>Séances par jour</b><p class="mu tiny" style="margin:4px 0 8px">À 2, l’accueil propose la séance suivante après la première (par exemple muscu le matin, cardio le soir) et vérifie que tu ne retravailles pas les mêmes muscles.</p>
    <div class="seg">${[1, 2].map(n => `<button class="${v === n ? 'on' : ''}" onclick="S.profile.perDay=${n};save();render()">${n} par jour</button>`).join('')}</div></div>`;
}
function dayMuscles(items) { const M = new Set(); (items || []).forEach(it => { const m = mvById(it.mv); (m && m.pk || []).forEach(k => M.add(k)); }); return M; }
function dayLoad(L) { return L.reduce((a, s) => a + (+s.dur || 0) * rpeOf(s), 0); } // charge = durée × effort ressenti
function searchSheet() {
  sheet(`<h2>🔍 Rechercher</h2><input class="in" id="srchI" type="search" placeholder="Fonction, exercice…" value="${esc(SRCH)}" oninput="SRCH=this.value;searchRun()" autocomplete="off" style="font-size:17px">
    <div id="srchR" style="margin-top:10px"></div>`);
  searchRun(); setTimeout(() => { const i = $('#srchI'); if (i) i.focus(); }, 120);
}
function searchHits(q) {
  // v22.4 : un mot doit commencer comme ce qui est tapé (« test » ne trouve plus « protester »), et la description d’un programme ne sert que si son nom ou une fonction n’a rien donné
  const w = srchNorm(q).split(/\s+/).filter(Boolean); if (!w.length) return null; const ok = t => { const n = ' ' + srchNorm(t).replace(/[^a-z0-9.]+/g, ' '); return w.every(x => n.includes(' ' + x)); }, R = [];
  FEAT.forEach(([e, n, k, a]) => { if (ok(n + ' ' + k)) R.push({ e, n, d: 'Fonction', a }); });
  if (w.some(x => x.length > 2 && 'coach'.startsWith(x))) { const rk = r => (r.n === 'Espace coach' ? (S.coach || {}).space ? 3 : 1 : r.n === 'Mon coach' ? 2 : 0); R.sort((a, b) => rk(b) - rk(a)); } // « coach » : les deux écrans du coach d’abord, le tien en tête
  Object.entries(SPORTS).forEach(([k, sp]) => { if (ok(sp.nom + ' ' + (sp.sub || []).join(' '))) R.push({ e: sp.ic, n: sp.nom, d: 'Mes séances de ce sport', a: `go('sport',{sp:'${k}'})` }); });
  const PN = PROGRAMS.filter(p => ok(p.nom)); (PN.length || R.length ? PN : PROGRAMS.filter(p => ok(p.nom + ' ' + (p.desc || '')))).slice(0, 6).forEach(p => R.push({ e: p.ic || '📋', n: p.nom, d: 'Programme · ' + (NIV[p.niv] || ''), a: `openProg('${p.id}')` }));
  (typeof WODS !== 'undefined' ? WODS : []).filter(x => ok(x.n)).slice(0, 4).forEach(x => R.push({ e: '🔥', n: x.n, d: 'WOD', a: `wodSheet('${x.id}')` }));
  libSearch(q, LIB.filter(m => !m.dup)).filter(m => !R.some(r => r.d === 'Fonction') || ok(m.n + ' ' + (m.en || '') + ' ' + (m.al || ''))).slice(0, 6).forEach(m => R.push({ e: '💪', n: m.n, d: 'Exercice · ' + (m.g || ''), a: `openMv('${m.id}',1)` }));
  return R;
}
function searchRun() {
  const el = $('#srchR'); if (!el) return; const R = searchHits(SRCH);
  if (!R) { el.innerHTML = `<div class="mu tiny" style="margin:4px 2px 8px">Raccourcis</div><div class="chips" style="flex-wrap:wrap">${['GPS', 'Pesée', 'Bilan PDF', 'Test', 'Strava', 'Amis', 'Programmes', 'WOD', 'Rappels', 'Sauvegarde'].map(t => `<button class="chip" onclick="SRCH='${t}';$('#srchI').value='${t}';searchRun()">${t}</button>`).join('')}</div>`; return; }
  el.innerHTML = R.length ? R.slice(0, 24).map(r => `<button class="li" onclick="closeSheet();setTimeout(()=>{${r.a.replace(/"/g, '&quot;')}},180)"><span class="em">${r.e}</span><span class="t"><b>${esc(r.n)}</b><small>${esc(r.d)}</small></span>${ic('right')}</button>`).join('') : `<p class="mu small">Rien trouvé pour « ${esc(SRCH)} ». Essaie un autre mot.</p>`;
}
// ---------- carte de l’appli ----------
function whereSheet() {
  const R = (e, t, d, a) => `<button class="li" onclick="closeSheet();setTimeout(()=>{${a}},150)"><span class="em">${e}</span><span class="t"><b>${t}</b><small>${d}</small></span>${ic('right')}</button>`;
  sheet(`<h2>🧭 Où trouver quoi ?</h2><p class="mu small">Les 5 boutons du bas, la loupe 🔍 en haut pour tout retrouver en tapant un mot, ton avatar <b>Moi</b> pour tes réglages. Sur chaque page, le reste est dans les menus : touche un titre pour le dérouler.</p>
    <h3 class="sec">🏠 Aujourd’hui</h3>${R('⚡', 'Ma séance du jour', 'Forme et douleur du jour, ta séance, ta semaine, le calendrier', "go('home')")}
    <h3 class="sec">🏋️ S’entraîner</h3>${R('📋', 'Programmes', 'Créer le mien, programme automatique, ' + catCount().prog + ' programmes tout prêts', "trT='prog';go('programmes')")}${R('📚', 'Exercices', nFr(catCount().ex) + ' exercices, par muscle et par type', "trT='ex';go('programmes')")}${R('🏅', 'Sports', catCount().sp + ' préparations physiques', "trT='sports';go('programmes')")}${R('🧰', 'Outils', 'Disques, 1RM, zones cardio, vélo, GPS, séances guidées', "trT='tools';go('programmes')")}
    <h3 class="sec">▶ Démarrer (au centre)</h3>${R('▶️', 'Séance du jour, séance libre, GPS, noter', 'Et dans « Plus » : WOD, test, chrono, planifier, programme, exercice, sport, rééducation, outils, défi', 'plusMenu()')}
    <h3 class="sec">🩺 Santé</h3>${R('🩹', 'Douleur, blessures, rééducation, tests, récupération', 'Mode reprise, antécédents, articulations, test de capacités, pouls au repos', "go('sante')")}
    <h3 class="sec">📈 Suivi</h3>${R('📊', 'Aperçu', 'Progrès, records, récupération, badges, série', "progT='apercu';go('sports')")}${R('📅', 'Historique', 'Le calendrier, toutes mes séances', "go('sports',{t:'histo'})")}${R('🧪', 'Corps et tests', 'Test de capacités, mensurations, zones cardio', "go('sports',{t:'corps'})")}${R('👥', 'Amis et classement', 'Facultatif : défis, groupes, classement', "go('sports',{t:'amis'})")}
    <h3 class="sec">👤 Moi (l’avatar en haut)</h3>${R('🎓', 'Mon coach', 'Entrer son code, choisir ce que tu partages, ses envois', "go('moncoach')")}${R('📋', 'Espace coach', 'Suivre tes clients et leur envoyer des programmes', "go('coach')")}${R('⚙️', 'Profil et réglages', 'Connexions, installation, notifications, thème, séance, données, aide, mise à jour', "go('profil')")}`);
}
// ---------- menu ＋ : recherche + démarrer + enregistrer ----------
function plusRun() { const q = SRCH.trim(), b = $('#plusBody'), r = $('#srchR'); if (!b || !r) return; b.hidden = !!q; if (q) searchRun(); else r.innerHTML = ''; }
// v21.0 : plusMenu (menu « Démarrer ») est dans fonctions/onglets.js
function expressLog(keep) { // keep = l’utilisateur a touché un sport ou un jour ; sinon on ouvre, et rien de déconseillé n’est choisi d’office
  const P = [...new Set([...(typeof practiced === 'function' ? practiced() : []), ...S.sessions.slice(-30).map(s => s.sport), 'course', 'muscu', 'velo', 'marche'])].filter(k => SPORTS[k]).slice(0, 8);
  if (!EXL.sp || !P.includes(EXL.sp)) EXL.sp = P[0]; if (!keep && sportRisk(EXL.sp)) EXL.sp = safeSport(P); if (!P.includes(EXL.sp)) P.unshift(EXL.sp);
  const rk = sportRisk(EXL.sp);
  const dl = EXL.d ? 'hier' : 'aujourd’hui';
  sheet(`<h2>✍️ Noter une séance</h2><p class="mu small">1. Le sport · 2. La durée : c’est enregistré (${dl}), en plus des séances déjà faites. Le détail reste facultatif.</p>
    <button class="li" style="margin-bottom:8px" onclick="abs8Log(EXL.d)"><span class="em">🔥</span><span class="t"><b>Abdos en 8 minutes</b><small>Faits avec la vidéo, sans lancer le guide</small></span>${ic('right')}</button>
    <div class="exl-g">${P.map(k => `<button class="${EXL.sp === k ? 'on' : ''}" onclick="EXL.sp='${k}';expressLog(1)"><span>${SPORTS[k].ic}</span>${esc(SPORTS[k].nom)}${sportRisk(k) ? DOOR_BAD : ''}</button>`).join('')}</div>${rk ? `<div style="margin-top:12px">${careTip(`${esc(SPORTS[EXL.sp].nom)} : déconseillé pour l’instant. Si tu l’as faite, note-la, puis mets à jour ta douleur.`)}</div>` : ''}
    <h3 class="sec">Durée</h3><div class="exl-d">${[5, 10, 15, 20, 30, 45, 60, 75, 90, 120].map(m => `<button onclick="exlSave(${m})">${hmin(m)}</button>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:8px"><input class="in" id="exlMin" type="number" inputmode="numeric" min="1" max="600" placeholder="Autre durée (min)" style="flex:1"><button class="btn sm" onclick="const v=Math.round(+$('#exlMin').value);if(v>0&&v<=600)exlSave(v);else toast('Indique une durée en minutes')">OK</button></div>
    <div class="row" style="gap:8px;margin-top:12px"><button class="chip ${EXL.d ? '' : 'on'}" onclick="EXL.d=0;expressLog(1)">Aujourd’hui</button><button class="chip ${EXL.d ? 'on' : ''}" onclick="EXL.d=1;expressLog(1)">Hier</button>
    <button class="btn ghost sm" style="margin-left:auto" onclick="logForm(EXL.sp${EXL.d ? ",ymd(new Date(Date.now()-864e5))" : ''})">Plus de détails…</button></div>
    <h3 class="sec">Noter autrement</h3>${liRow('🎙️', 'En la racontant', 'Dictée ou texte : « squat 3 séries de 10 »', 'quickLog()')}${liRow('⚖️', 'Pesée et mensurations', 'Poids, tour de taille, photo', 'mesStart()')}`);
}
function exlSave(min) {
  const sp = EXL.sp, d = EXL.d ? ymd(new Date(Date.now() - 864e5)) : today();
  closeSheet(); addSession({ id: uid(), date: d, sport: sp, nom: SPORTS[sp].nom, dur: min, quick: 1 });
  setTimeout(() => toast(`✅ ${SPORTS[sp].nom} · ${hmin(min)} enregistré — touche la séance dans l’historique pour ajouter des détails`, 4000), 400);
}
function toast(t, ms = 2200) { try { toast0(t, ms); } catch (e) {} }
function toastAction(t, label, fn, ms = 6000) { try { TQ.length = 0; const bx = document.querySelector('#toasts'), c0 = bx && bx.firstChild; if (c0) { clearTimeout(c0._to); c0.remove(); } toast0(t, ms); const box = document.querySelector('#toasts'), d = box && box.lastChild; if (!d) return; d.classList.add('act'); const b = document.createElement('button'); b.className = 'btn sm'; b.textContent = label; b.onclick = () => { d.remove(); fn(); }; d.appendChild(b); toastPlace(box, d); } catch (e) {} }
function toast0(t, ms) { /* v15 : file d'attente — un seul message à la fois, jamais superposés, sans doublon */
  let box = document.querySelector('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  const cur = box.firstChild; if ((cur && cur.dataset.x === t) || TQ.some(q => q[0] === t)) return;
  TQ.push([t, ms]); if (TQ.length > 3) TQ.splice(0, TQ.length - 3);
  if (!cur) toastNext(); else if (Date.now() - (+cur.dataset.t || 0) > 1200) { clearTimeout(cur._to); cur.remove(); toastNext(); } // le message affiché depuis un moment laisse sa place
}
const TQ = [];
function toastNext() {
  const box = document.querySelector('#toasts'); if (!box || box.firstChild || !TQ.length) return; const [t, ms] = TQ.shift();
  const d = document.createElement('div'); d.className = 'toast'; d.dataset.x = t; d.textContent = plFix(t); d.dataset.t = Date.now(); box.appendChild(d); toastPlace(box, d);
  d._to = setTimeout(() => { d.remove(); toastNext(); }, Math.min(ms, 4000) + Math.min(1500, t.length * 15));
}
// v22.4 : le message cherche la place où il ne cache aucun bouton, champ, chrono ni « Ensuite » (sinon le moins possible).
// Fenêtre ouverte : il reste au-dessus d’elle (style.css).
function toastFree(box) { box.classList.remove('in-top'); ['top', 'bottom', 'left', 'max-width'].forEach(k => box.style.removeProperty(k)); }
function toastPlace(box, d) {
  try {
    toastFree(box); if ($('#sheetBg') || $('#askBg')) return;
    const H = innerHeight, full = document.querySelector('#rcp,#live,#ced,#onb,#guide,#gps,#bkL,#wodT,#vid,#vrp,#land,#igate'), nav = $('#nav'), navT = !full && nav && !wideNav() ? nav.getBoundingClientRect().top - 24 : H - 6;
    // écran normal : dans l’en-tête, à gauche de la loupe, donc ni sur le contenu ni en bas ; trop long ou avec bouton : juste au-dessus de la barre
    const sb = !full && !d.classList.contains('act') && $('#top .srch'), bk = $('#top .back');
    if (sb) {
      const x0 = bk ? bk.getBoundingClientRect().right + 8 : Math.max(10, $('#top').getBoundingClientRect().left + 10), wd = sb.getBoundingClientRect().left - x0 - 8;
      box.classList.add('in-top'); box.style.setProperty('left', x0 + 'px', 'important'); box.style.setProperty('max-width', wd + 'px', 'important'); box.style.setProperty('top', 'calc(env(safe-area-inset-top) + 6px)', 'important'); box.style.setProperty('bottom', 'auto', 'important');
      if (wd > 150 && d.scrollHeight <= d.clientHeight + 2) return; toastFree(box);
    }
    const r0 = d.getBoundingClientRect(), h = r0.height, x1 = r0.left, x2 = r0.right, hard = [], soft = [], add = (L, W) => L.forEach(e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > H || r.right < x1 || r.left > x2) return; const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(H - 1, Math.max(0, r.top + r.height / 2)), t = document.elementFromPoint(cx, cy); if (t && (e.contains(t) || t.contains(e))) W.push([r.top, r.bottom]); });
    add((full || document).querySelectorAll('button,input:not([type=hidden]),select,textarea,a[href],[role="button"],.gnext,.gclock,.big,#bkNx,.restbar,.ex.cur'), hard); if ($('#restbar')) add([$('#restbar')], hard); add((full || $('#view')).querySelectorAll('h1,h2,b,p'), soft);
    const cost = y => { const o = W => W.reduce((a, [t, b]) => a + Math.max(0, Math.min(b, y + h) - Math.max(t, y)), 0); return o(hard) * 20 + o(soft); };
    const top0 = 8, lo = full ? top0 : Math.max(top0, navT - h - 60), hi = navT - h; let best = hi, bc = Infinity;
    for (let y = hi; y >= lo; y -= 4) { const c = cost(y) + (hi - y) * .02; if (c < bc) { bc = c; best = y; } }
    box.style.setProperty('top', Math.round(best) + 'px', 'important'); box.style.setProperty('bottom', 'auto', 'important');
  } catch (e) { /* place par défaut */ }
}
// navigation : chaque écran ouvert est mémorisé, le bouton retour ramène à l'écran précédent (pas à l'accueil)
const RSTACK = [];
function go(v, p = {}) {
  const back = p._back; p = Object.assign({}, p); delete p._back;
  if (v === 'sport' && p.sp !== route.sp) { spTab = 'suivi'; libQ = ''; libG = 'Tous'; }
  if (!back && route && (route.v !== v || JSON.stringify(route) !== JSON.stringify(Object.assign({ v }, p)))) { RSTACK.push(Object.assign({}, route)); if (RSTACK.length > 40) RSTACK.shift(); }
  route = Object.assign({ v }, p); MV.bk = back; render(); window.scrollTo(0, 0); if (!back) navPage();
}
// v21.9 : l’écran en cours est gardé si la page est rechargée (même onglet)
function rtKeep() { try { sessionStorage.setItem('bgRt', JSON.stringify({ route, progT, trT, SOCT })); } catch (e) {} }
// ---------- barre de navigation : en bas sur téléphone, à gauche sur tablette et ordinateur (style.css) ----------
// v25.1 : raccourci « Coach » dès que l’espace coach est ouvert, avec un point quand un client attend quelque chose. « Démarrer » reste au centre.
const isCoach = () => !!(S.coach && S.coach.space && !S.coach.closed); let NAV_C = null;
function navDraw() {
  const n = $('#nav'), c = isCoach(); if (!n) return; if (NAV_C !== c) { NAV_C = c; const B = (v, i, t, a) => `<button data-v="${v}" onclick="${a || `go('${v}')`}">${ic(i)}<span>${t}</span></button>`; n.classList.toggle('six', c);
    n.innerHTML = B('home', 'home', 'Aujourd’hui') + B('programmes', 'dumb', 'S’entraîner', "trT='prog';go('programmes')") + `<button class="plus" onclick="plusMenu()" aria-label="${startLab()}">${ic('play')}<span>Démarrer</span></button>` + B('sante', 'heart', 'Santé') + B('sports', 'trend', 'Suivi', "progT='apercu';go('sports')") + (c ? B('coach', 'users', 'Coach') : ''); }
  const b = n.querySelector('[data-v="coach"]'); if (b) b.classList.toggle('dot', !!CLIST && CLIST.every(x => x.id in CDATA) && cTodo().length > 0);
}
const wideNav = () => { const n = document.getElementById('nav'), r = n && n.getBoundingClientRect(); return !!r && r.height > r.width; };
function render() {
  duoTurn(); rtKeep(); navDraw();
  if (route.v === 'lib') { route = { v: 'programmes' }; trT = 'ex'; } /* v21.0 : la bibliothèque est l’onglet Exercices de S’entraîner */
  const v = route.v; document.body.classList.toggle('calm', !!S.calm); document.body.classList.toggle('orig', !!S.imgOrig); document.body.dataset.pg = { sante: 'sante', sports: 'suivi', sport: 'suivi', charges: 'suivi', programmes: 'train', wods: 'train', profil: 'moi', coach: 'moi', moncoach: 'moi' }[v] || 'jour'; ageSync();
  $$('.nav button[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v || ((v === 'sport' || v === 'charges') && b.dataset.v === 'sports') || ((v === 'lib' || v === 'wods') && b.dataset.v === 'programmes') || (v === 'defis' && b.dataset.v === 'sports')));
  const back = ['sport', 'lib', 'defis', 'charges'].includes(v), bT = v === 'lib' ? '📚 Exercices' : v === 'defis' ? '🏆 Défis' : v === 'charges' ? '📈 Charges' : '';
  $('#top').innerHTML = `${back ? `<button class="back" aria-label="Retour" onclick="route.v === 'defis' ? go('sports', { t: 'amis' }) : go(route.v === 'sport' || route.v === 'charges' ? 'sports' : route.v === 'lib' || route.v === 'wods' ? 'programmes' : 'home')">${ic('left')}</button>` : helmIcon(40)}
    <div><b>${back ? esc(bT || SPORTS[route.sp].ic + ' ' + SPORTS[route.sp].nom) : WORDMARK}</b><small>${back ? (bT ? 'Bogatyr' : 'Suivi, mouvements, séances types') : greeting()}</small></div>
    <button class="srch" onclick="searchSheet()" aria-label="Rechercher">${ic('search')}</button><button class="streak moi-btn ${['profil', 'coach', 'moncoach'].includes(v) ? 'on' : ''}" onclick="go('profil')" aria-label="Moi : profil, réglages et données">${avatarHtml(24)}<span>Moi</span></button>`; coachBadge();
  try { ({ home: vHome, sante: vSante, sports: vProgres, sport: vSport, programmes: vProgrammes, profil: vProfil, coach: vCoach, moncoach: vMonCoach, wods: vWods, lib: vLib, defis: vDefis, charges: vCharges })[v](); if (v === 'profil' && route.s === 'aide') $('#view').insertAdjacentHTML('beforeend', versionFooter()); /* v22.3 : version et mise à jour seulement dans Moi › Aide */
  enhance(); if ($('#svSt')) saveStatusHtml().then(h => { const e = $('#svSt'); if (e) e.innerHTML = h; });
  }
  catch (e) { console.error(e); $('#view').innerHTML = `<div class="card empty"><div class="e">⚠️</div>Un problème d’affichage est survenu.<br><small class="mu">${esc(e.message)}</small></div>`; }
}
// ===================== FEUILLES =====================
// accords : « 1 séries validées » → « 1 série validée », « 0 tours » → « 0 tour » (texte affiché uniquement)
const PL_N = { séries: 'série', séances: 'séance', tours: 'tour', répétitions: 'répétition', exercices: 'exercice', exos: 'exo', jours: 'jour', semaines: 'semaine', minutes: 'minute', heures: 'heure', sorties: 'sortie', programmes: 'programme', mouvements: 'mouvement', résultats: 'résultat', kilomètres: 'kilomètre', intervalles: 'intervalle', activités: 'activité', mesures: 'mesure', défis: 'défi', records: 'record', reps: 'rép.', clients: 'client', amis: 'ami', membres: 'membre', badges: 'badge', points: 'point' };
const PL_A = { validées: 'validée', validés: 'validé', faites: 'faite', faits: 'fait', terminées: 'terminée', terminés: 'terminé', complets: 'complet', complètes: 'complète', réussies: 'réussie', comptées: 'comptée', enregistrées: 'enregistrée', prévues: 'prévue', actifs: 'actif', restantes: 'restante', restants: 'restant', importées: 'importée' };
const PL_RE = new RegExp(`(^|[^\\d,.\\/\\u202f\\u00a0])([01]) (${Object.keys(PL_N).join('|')})(?: (${Object.keys(PL_A).join('|')}))?(?![\\wÀ-ÿ])`, 'g');
function plFix(t) {
  if (typeof t === 'string') t = t.replace(/(\d)\u202f(?=\d)/g, '$1\u00a0');
  if (typeof t !== 'string' || !/\d /.test(t)) return t;
  if (t.includes('(s)')) t = t.replace(/(\d+) ([A-Za-zÀ-ÿ’']+)\(s\)(?: ([A-Za-zÀ-ÿ]+)\(s\))?/g, (m, n, w, a) => +n > 1 ? `${n} ${w}s${a ? ' ' + a + 's' : ''}` : `${n} ${w}${a ? ' ' + a : ''}`);
  return /[01] /.test(t) ? t.replace(PL_RE, (m, a, n, w, adj) => `${a}${n} ${PL_N[w]}${adj ? ' ' + PL_A[adj] : ''}`) : t;
}
function plFixIn(root) { try { if (!root) return; const tw = document.createTreeWalker(root, 4 /* texte seulement */); let n; while ((n = tw.nextNode())) { const v = n.nodeValue; if (/\d[ \u202f]/.test(v)) { const f = plFix(v); if (f !== v) n.nodeValue = f; } } } catch (e) {} }
// accessibilité : un bouton qui n'affiche qu'une icône reçoit un nom lisible par les lecteurs d'écran
const A11Y_IC = { x: 'Fermer', trash: 'Supprimer', check: 'Valider', plus: 'Ajouter', minus: 'Retirer', edit: 'Modifier', play: 'Démarrer', pause: 'Pause', right: 'Ouvrir', left: 'Retour', info: 'Informations', save: 'Enregistrer', share: 'Partager', flame: 'Série de jours', search: 'Rechercher' };
const A11Y_TX = { '✕': 'Fermer', '×': 'Fermer', '−': 'Moins', '-': 'Moins', '+': 'Plus', '＋': 'Ajouter', '✓': 'Valider', '✔': 'Valider', '⇄': 'Remplacer', '⏸': 'Pause', '▶': 'Reprendre', '↑': 'Monter', '↓': 'Descendre', '⧉': 'Dupliquer', '☆': 'Ajouter aux favoris', '★': 'Retirer des favoris', '🗑': 'Supprimer', '✏️': 'Modifier', '✏': 'Modifier', '🎥': 'Vidéo', '❓': 'Aide', 'ⓘ': 'Informations' };
function a11yFix(root) { try { (root || document).querySelectorAll('button:not([aria-label]),[role="button"]:not([aria-label])').forEach(b => { let t = (b.textContent || '').trim(); const ei = !t && b.querySelector('svg.ei'); if (ei) t = ei.dataset.e; if (t.length > 2 && !/^\p{Extended_Pictographic}/u.test(t)) return; const sv = b.querySelector('svg[data-ic]'), l = (sv && !t && A11Y_IC[sv.dataset.ic]) || A11Y_TX[t] || A11Y_TX[t.replace(/\uFE0F/g, '')]; if (l) b.setAttribute('aria-label', l); }); } catch (e) {} }
function sheet(html) { const was = $('.sheet-bg'); if (was) was.remove(); /* v30.0 : une feuille qui en remplace une autre ne rejoue pas l’ouverture */ const b = document.createElement('div'); b.className = 'sheet-bg' + (was ? ' swap' : ''); b.id = 'sheetBg'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.innerHTML = `<div class="sheet"><div class="grab"></div><button class="sheet-x" aria-label="Fermer" onclick="closeSheet()">✕</button>${html}</div>`; b.addEventListener('click', e => { if (e.target === b) closeSheet(); }); document.body.appendChild(b); swipeClose(b.firstChild); plFixIn(b); a11yFix(b); }
/* Confirmation dans l'appli (remplace confirm() du navigateur : lisible, gros boutons, jamais bloquée par le téléphone).
   ask('Question ?', { ok: 'Oui', no: 'Annuler', danger: true }) → Promise<boolean> */
function ask(msg, o = {}) {
  return new Promise(res => {
    const old = document.getElementById('askBg'); if (old) old.remove();
    const b = document.createElement('div'); b.id = 'askBg'; b.className = 'ask-bg'; b.setAttribute('role', 'alertdialog'); b.setAttribute('aria-modal', 'true');
    const parts = String(msg).split('\n\n'), t = parts.shift();
    b.innerHTML = `<div class="ask"><p class="ask-t"></p>${parts.length ? '<p class="mu small ask-d"></p>' : ''}<div class="grid2"><button class="btn" data-a="0"></button><button class="btn ${o.danger === false ? 'pri' : 'dan'}" data-a="1"></button></div></div>`;
    b.querySelector('.ask-t').textContent = t; if (parts.length) b.querySelector('.ask-d').textContent = parts.join('\n\n');
    const [bn, by] = b.querySelectorAll('button'); bn.textContent = o.no || 'Annuler'; by.textContent = o.ok || 'Confirmer';
    const done = v => { mvOut(b, b.firstChild, { transform: 'scale(.97)' }, 140); document.removeEventListener('keydown', kd, true); res(v); };
    const kd = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } else if (e.key === 'Enter') { e.preventDefault(); done(true); } };
    bn.onclick = () => done(false); by.onclick = () => done(true); b.addEventListener('click', e => { if (e.target === b) done(false); });
    document.addEventListener('keydown', kd, true); document.body.appendChild(b); setTimeout(() => by.focus(), 30); try { haptic(8); } catch (e) {}
  });
}
function closeSheet() { const b = $('#sheetBg'); if (!b) return; mvOut(b, b.firstChild, { transform: innerWidth >= 700 ? 'translateY(34px)' : 'translateY(100%)' }, 200); if (b.isConnected) queueMicrotask(navSync); }
