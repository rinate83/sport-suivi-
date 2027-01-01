// ===================== v36.0 : S’ENTRAÎNER ET SUIVI EN CASES =====================
// Demandé et validé par Nat le 31/12/2026 (« des carrés de taille différente plutôt qu’une liste qui ne donne pas envie de lire », images en métal). S’entraîner et Suivi seulement : ne pas l’étendre à Aujourd’hui, Santé ou Moi sans demander.
// Une case = un titre et au plus une ligne vraie (un chiffre vivant), jamais une explication. Sa taille dit son importance, sa couleur dit la famille, un objet en métal par case (objets/*.webp, voir outils/objets).
// Cases sombres et texte blanc dans tous les thèmes : le contraste ne dépend pas du thème.
const CS_K = { feu: ['#8a3d12', '#3a1808'], vert: ['#1c5a3a', '#0b2418'], bleu: ['#1d4b86', '#0b1d3a'], prune: ['#6a2750', '#280d20'], ocre: ['#6b5316', '#271e08'], mer: ['#17606a', '#08262b'], viol: ['#4b3199', '#1b1140'], rouge: ['#86242f', '#330c12'], ard: ['#33405a', '#141b2a'] };
const csK = k => `--k1:${CS_K[k][0]};--k2:${CS_K[k][1]}`, csIm = (o, st, cl = '') => `<img class="cs-o ${cl}" src="objets/${o}.webp" alt="" draggable="false" style="${st}">`;
// [colonnes sur 6, rangées, couleur, objet, titre, détail, action, place de l’objet, classes : g grand titre · p petite case · l texte à gauche]
const csC = t => t.split(' ').filter(Boolean).map(x => 'k-' + x).join(' '); // préfixe : les classes d’une lettre existent déjà dans les thèmes
const cs = ([c, r, k, o, n, d, a, pl = '', cl = '']) => `<button class="cs ${csC(cl + (o ? '' : ' n'))}" onclick="${a}" style="${csK(k)};grid-column:span ${c};grid-row:span ${r}">${o ? csIm(o, pl) : ''}<b>${n}</b>${d ? `<small>${d}</small>` : ''}</button>`;
const csG = L => `<div class="cs-g">${L.filter(Boolean).map(cs).join('')}</div>`;
const csH = (k, h, cl = '') => `<div class="cs-h ${cl}" style="${csK(k)}">${h}</div>`;
const csNb = (n, w, un) => `${n} ${n > 1 ? w : un || w.replace(/s$/, '')}`;
const trGo = k => `go('programmes',{s:'${k}'})`, suGo = k => `go('sports',{s:'${k}'})`;
// case dont la porte est déconseillée (blessure, douleur, reprise) : la raison remplace le détail
const csR = (r, x) => { if (!r || !doorRisk(r)) return x; x = [...x]; x[4] += DOOR_BAD; x[5] = r === 'wod' ? 'sauts à éviter' : r === 'gps' ? 'marche ou vélo conseillés' : repOn() ? 'course bloquée' : 'course déconseillée'; return x; };

// ---------- S’entraîner › Programmes ----------
// Les familles de PFAM, regroupées par ce qu’on vient chercher. Un programme absent de ces listes va dans « Autres » : aucun n’est perdu (testé).
function csProg() {
  const rows = progFamRows(), R = Object.fromEntries(rows.map(([k, , L]) => [k, L])), all = rows.flatMap(r => r[2]), seen = new Set();
  const s = (t, o, ...L) => [t, L.flat().map(x => typeof x === 'string' ? all.find(p => p.id === x) : x).filter(p => p && !seen.has(p.id) && seen.add(p.id)), o];
  const G = { debut: ['Débuter', 'vert', [s('', 'pousse', R.debut)]],
    maison: ['À la maison', 'prune', [s('Sans matériel', 'maison', R.maison), s('Avec une kettlebell', 'kettle', R.kb)]],
    muscle: ['Muscle et force', 'feu', [s('En salle', 'barre', R.muscle, 'p531', 'ppl6', 'powerb'), s('Au poids du corps', 'chrono', R.obj, 'calav')]],
    endu: ['Endurance', 'bleu', [s('Courir', 'chrono', '5k', '10k', 'objcourse', 'runav'), s('Rouler', 'roue', 'veloP', R.velo), s('Nager', '', 'nage'), s('Triathlon', 'cible', R.tri), s('Ramer et skier', 'rames', R.ergo), s('HYROX', 'flamme', 'hyrox')]],
    poids: ['Perdre du poids', 'ocre', [s('', 'balance', R.poids)]], mob: ['Mobilité', 'viol', [s('Bouger mieux', 'tapis', R.mob), s('Tendons solides', '', R.tendon)]] };
  const rest = all.filter(p => !seen.has(p.id)); if (rest.length) G.muscle[2].push(['Créés pour toi', rest, '']);
  Object.values(G).forEach(g => { g[2] = g[2].filter(x => x[1].length); g.L = g[2].flatMap(x => x[1]); g.bad = careOn() ? g.L.filter(progHealthWhy).length : 0; }); return G;
}
function trHero() {
  const nx = nextProgSession(), pp = nx && progPlan(nx), rec = !nx && recommend()[0], paused = pgList().length; if (!nx && !rec) return '';
  const rest = pp && (pp.st === 'repos' || pp.st === 'fait'), late = nx ? progBehind(pp) : 0, nom = esc(csNom((nx ? nx.p : rec).nom)[0]);
  return csH('feu', `${csIm('barre', 'width:184px;right:-26px;top:-14px;rotate:-6deg')}<h1 class="nar${nom.length > 18 ? ' s2' : ''}">${nom}</h1><p>${nx ? `Prochaine : ${esc(heroTx(nx.s.nom)[0])}${rest ? ', après un jour de repos' : ''}` : `Conseillé pour toi, ${rec.sem} semaines`}</p>
    ${pp ? `${bhBar(nx, pp)}<span>semaine ${pp.wk + 1} sur ${pp.nWk}${late ? `, ${late} de retard` : ''}</span></div>` : ''}
    <div class="cs-act">${nx ? `<button class="btn pri" onclick="startProgSession()">${ic('play')}${rest ? 'Faire quand même' : 'Démarrer'}</button><button class="btn cs-2" onclick="${trGo('mien')}">${duoOn() || paused ? 'Mes programmes' : 'Mon plan'}</button>` : `<button class="btn pri" onclick="openProg('${rec.id}')">Voir ce programme</button>${paused || S.prog ? `<button class="btn cs-2" onclick="${trGo('mien')}">Mes programmes</button>` : ''}`}</div>`);
}
const recN = () => S.easy ? 3 : 6; // mode débutant : 3 conseils
function csRec() { const IR = injRecs().slice(0, 2), rec = recommend(); return IR.concat(rec.filter(p => !IR.some(x => x.p.id === p.id)).map(p => ({ p }))).slice(0, recN()); }
function trProg() {
  const G = csProg(), n = k => G[k].bad ? `⚠️ ${G[k].bad} sur ${G[k].L.length}` : G[k].L.length, d = k => G[k].bad ? `⚠️ ${G[k].bad} sur ${G[k].L.length} déconseillés` : csNb(G[k].L.length, 'programmes'), nR = PROGRAMS.filter(p => p.reh).length, nx = nextProgSession(), rc = csRec().length;
  const rec = rc && ['ard', 'cible', 'Choisis pour toi', csNb(rc, 'conseils')], top = rec && S.easy && !nx;
  return trHero() + csG([top && [6, 2, ...rec, trGo('rec'), 'height:132%;right:2%;top:-14%', 'g l'],
    [4, 3, 'feu', 'kettle', 'Muscle et force', d('muscle'), trGo('muscle'), 'width:62%;right:-6%;top:-7%', 'g'], [2, 3, 'vert', 'pousse', 'Débuter', n('debut'), trGo('debut'), 'width:84%;left:8%;top:7%', 'p'],
    [2, 2, 'prune', 'maison', 'À la maison', n('maison'), trGo('maison'), 'width:62%;left:30%;top:3%', 'p'], [4, 3, 'bleu', 'roue', 'Endurance', G.endu.bad ? d('endu') : `courir, rouler, nager : ${G.endu.L.length}`, trGo('endu'), 'width:72%;right:-14%;top:-20%', 'g'], [2, 1, 'ocre', '', 'Perdre du poids', '', trGo('poids'), '', 'p l'],
    [6, 2, 'mer', 'ballon', 'Mon sport', csNb(catCount().sp, 'préparations'), trGo('sport'), 'height:138%;right:-4%;top:-12%', 'g l'], [3, 2, 'viol', 'tapis', 'Mobilité', d('mob'), trGo('mob'), 'width:60%;right:-10%;top:-13%'], [3, 2, 'rouge', 'pans', 'Après une blessure', `${nR}, dans Santé`, "go('sante',{s:'reh'})", 'width:44%;right:-6%;top:-14%'],
    rec && !top && [4, 2, ...rec, trGo('rec'), 'height:112%;right:-7%;top:-14%', 'l'], [rec && !top ? 2 : 6, 2, 'ocre', 'crayon', 'Créer', rec && !top ? '' : 'mon programme', trGo('creer'), rec && !top ? 'width:78%;left:18%;top:4%' : 'height:112%;right:0;top:-4%', rec && !top ? 'p' : 'g l']]);
}
// une fiche de programme : le nom, puis la durée en grand, le niveau et le rythme
const csLv = n => `<span class="cs-lv"><i class="o"></i><i${n > 1 ? ' class="o"' : ''}></i><i${n > 2 ? ' class="o"' : ''}></i><span>${fem(NIV[n] || '')}</span></span>`;
// « Vélo — foncier », « VO2max (intervalles 30/15) · Intermédiaire » : le nom, puis la précision ; le niveau est déjà écrit sur la fiche
const csNom = n => { const t = String(n).replace(/ · (Débutante?|Intermédiaire|Confirmée?|Avancée?|Élite)$/, ''), [a, b] = t.split(' — ').length > 1 ? t.split(' — ') : (/^(.+?) \((.+)\)$/.exec(t) || [0, t, '']).slice(1); return [a, b.replace(/ · /g, ', ')]; };
function csCard(p, k, o, wide, why) {
  const no = careOn() && progHealthWhy(p), [a, b] = csNom(p.nom);
  return `<button class="cs${wide ? ' k-x' : ''}" onclick="openProg('${p.id}')" style="${csK(k)}">${wide && o ? csIm(o, 'width:38%;right:-4%;top:-10%') : ''}<span><b>${esc(a)}</b>${why || b ? `<small>${esc(why || b)}</small>` : ''}</span><span><span class="cs-du"><i>${p.sem}</i>semaines</span>${no ? '<small class="cs-no">⚠️ Déconseillé pour l’instant</small>' : p.reh ? '<small>Avec l’accord de ton kiné</small>' : `${csLv(p.niv)}<small>${p.freq} fois par semaine</small>`}</span></button>`;
}
const csCards = (L, k, o) => `<div class="cs-pg">${L.map((p, i) => csCard(p, k, i ? '' : o, !i || (L.length % 2 === 0 && i === L.length - 1))).join('')}</div>`;
// ---------- S’entraîner › Séances ----------
const csAb = '<span class="cs-gros">8</span><br>min d’abdos';
function trSea() {
  const m = DAY.set ? DAY.min : dayMinDefault(), T = (S.templates || []).length;
  const lib = [2, 3, 'ard', 'disque', 'Séance libre', '', 'startPicker()', 'width:112%;left:12%;top:-6%', 'p'], gpsT = csR('gps', [3, 3, 'vert', 'pin', 'Sortie GPS', 'course, vélo, marche', 'gpsSheet()', 'width:62%;right:-5%;top:-6%']), wod = csR('wod', [4, 3, 'rouge', 'flamme', 'WOD', csNb(catCount().wod, 'classiques'), "go('wods')", 'width:60%;right:-5%;top:-6%', 'g']);
  const velo = [3, 2, 'bleu', 'roue', 'Vélo', 'intervalles, Zwift', 'bkBuilder()', 'width:66%;right:-14%;top:-14%'], iv = csR('iv', [3, 1, 'feu', '', 'Fractionné', '', 'ivSheet()', '', 'l']); iv[5] = '';
  const guide = [4, 2, 'viol', 'audio', 'Cardio guidé', 'à la voix', 'guideSheet()', 'height:92%;right:-17%;top:10%', 'l'], abs = [2, 2, 'prune', '', csAb, '', 'abdosSheet()', '', 'p'], ram = [4, 2, 'mer', 'rames', 'Rameur', 'coups par minute', "startLive({sport:'ergo',nom:'Rameur',items:null,blocks:[]})", 'height:112%;right:-12%;top:-6%', 'l'];
  const mes = [2, 2, 'ocre', 'crayon', 'Mes séances', T || '', trGo('mes'), 'width:62%;left:34%;top:-3%', 'p'], mob = [3, 2, 'viol', 'tapis', 'Mobilité', '', trGo('mob'), 'width:62%;right:-6%;top:-9%'], zen = [3, 2, 'ard', 'galets', 'Détente', 'respirer, méditer', 'zenSheet()', 'width:56%;right:-5%;top:-7%'];
  const cal = [3, 2, 'mer', 'calc', 'Calculs', 'disques, 1RM, zones', trGo('calc'), 'width:46%;right:-3%;top:-14%'], gps = [3, 2, 'vert', '', 'Réglages GPS', 'cartes, parcours, voix', trGo('gps')];
  return csH('feu', `${csIm('chrono', 'width:98px;right:-14px;top:-20px;rotate:-6deg')}<h1>Tu as combien<br>de temps ?</h1><div class="cs-min">${DAY_MINS.map(x => `<button aria-pressed="${m === x}" onclick="DAY.min=${x};DAY.set=1;DAY.alt=0;render()">${x}<small>min</small></button>`).join('')}</div><button class="btn pri cs-go" onclick="dayPlanSheet(${m})">Voir ma séance de ${m} min</button>`)
    + (careOn() ? `<div style="height:9px"></div>${careTip('Les cases marquées ⚠️ passent par la course ou les sauts. Le vélo, la mobilité et le renforcement restent possibles.')}` : '')
    // mode débutant : l’essentiel d’abord, le reste sous un titre ; rien n’est retiré
    + (S.easy ? csG([[6, 2, 'ard', 'disque', 'Séance libre', 'chrono, séries, repos', 'startPicker()', 'height:138%;right:-4%;top:-16%', 'g l'], guide, abs, zen, mob, gpsT, [3, 3, ...mes.slice(2, 7), 'width:66%;right:0;top:-2%']]) + '<h2 class="cs-t">Pour aller plus loin</h2>' + csG([wod, [2, 3, ...velo.slice(2, 5), '', velo[6], 'width:112%;left:22%;top:-8%', 'p'], ram, [2, 2, ...iv.slice(2, 7), '', 'p'], cal, gps])
      : csG([wod, lib, gpsT, velo, iv, abs, ram, guide, mes, mob, zen, cal, gps]));
}
// ---------- S’entraîner › Exercices : la recherche et la silhouette, puis quatre cases (bibliotheque.js) ----------
const csLib = () => csG([[4, 2, 'feu', 'camera', 'Analyser ma technique', 'en vidéo, bêta', 'vaOpen()', 'height:84%;right:-21%;top:8%', 'l'], [2, 2, 'ard', 'disque', 'Par matériel', '', 'libFiltSheet()', 'width:104%;left:20%;top:-14%', 'p'], [3, 1, 'bleu', '', `Les ${Object.keys(ZN).length} muscles`, '', 'libZoneSheet()', '', 'l'], [3, 1, 'mer', '', 'Par type', '', "LX.mode='tree';LX.path=[];libRefresh();window.scrollTo(0,0)", '', 'l']]);
function libFiltSheet() {
  const nF = (LX.eq !== 'all') + !!LX.niv + !!LX.sec, B = (on, l, a) => `<button class="chip ${on ? 'on' : ''}" aria-pressed="${!!on}" onclick="${a};libRefresh();libFiltSheet()">${l}</button>`;
  sheet(`<h2>Filtrer les exercices</h2><h3 class="sec">Matériel</h3><div class="chips" style="flex-wrap:wrap">${EQG.map(([k, l]) => B(LX.eq === k, l, `LX.eq='${k}'`)).join('')}</div><h3 class="sec">Niveau</h3><div class="chips" style="flex-wrap:wrap">${[[0, 'Tous niveaux'], [1, fem('Débutant')], [2, 'Intermédiaire'], [3, fem('Avancé')]].map(([k, l]) => B(LX.niv === k, l, 'LX.niv=' + k)).join('')}${B(LX.sec, '+ muscles secondaires', 'LX.sec=!LX.sec')}</div>
    <button class="btn pri w" style="margin-top:16px" onclick="closeSheet()">Voir les exercices</button>${nF ? '<button class="btn ghost w" style="margin-top:8px" onclick="LX.eq=\'all\';LX.niv=0;LX.sec=false;libRefresh();libFiltSheet()">Retirer les filtres</button>' : ''}`);
}
function libZoneSheet() {
  const base = libBase(), c = k => base.filter(m => (m.pk || []).includes(k) || (LX.sec && (m.sk || []).includes(k))).length;
  sheet(`<h2>Les muscles</h2>${Object.keys(ZN).map(k => mnr(ZN[k], c(k), `closeSheet();libZone('${k}')`)).join('')}<p class="mu tiny" style="margin:8px 5px 0;line-height:1.45">Un exercice qui travaille plusieurs muscles est rangé dans chacun ; course, vélo et natation ne sont dans aucun : la somme ne donne donc pas le total.</p>`);
}
// ---------- S’entraîner : sous-pages ----------
const SP_FAM = [['combat', 'bouclier', 'Combat', ['boxe', 'muaythai', 'mma', 'judo', 'grappling', 'karate', 'escrime'], 'rouge'], ['ballon', 'ballon', 'Ballon', ['foot', 'rugby', 'basket', 'volley', 'hand'], 'vert'], ['prec', 'cible', 'Raquettes et précision', ['tennis', 'padel', 'golf', 'tir'], 'ocre'],
  ['dehors', 'pin', 'Montagne, eau et plein air', ['escalade', 'ski', 'surf', 'trail', 'aviron', 'equitation'], 'bleu'], ['corps', 'chrono', 'Course, danse et poids du corps', ['triathlon', 'sprint', 'danse', 'calisthenie'], 'viol']];
const SP_BIG = ['foot', 'rugby', 'tennis', 'escalade', 'mma', 'boxe', 'triathlon', 'ski'];
function sportsTab() {
  const pr = (S.profile.pratique || []).filter(k => SPEC[k]), seen = SP_FAM.flatMap(x => x[3]), rest = Object.keys(SPEC).filter(k => !seen.includes(k)), F = rest.length ? SP_FAM.concat([['autres', 'etoile', 'Autres', rest, 'ard']]) : SP_FAM, fam = k => F.find(x => x[3].includes(k)), bad = k => specRisk(k);
  return careTip('Les sports marqués ⚠️ sollicitent ta zone : la pratique est déconseillée pour l’instant, la préparation est adaptée.', carePlanBtn())
    + csG(pr.length ? pr.map(k => [6, 2, fam(k)[4], fam(k)[1], esc(SPEC[k].nom) + (bad(k) ? DOOR_BAD : ''), bad(k) ? 'déconseillé pour l’instant' : `mon sport, niveau ${LV[specLevel(k)].toLowerCase()}`, `openSpec('${k}')`, 'height:112%;right:3%;top:-8%', 'g l']) : [[6, 2, 'mer', 'ballon', 'Quel est ton sport ?', 'une préparation faite pour lui', 'sportsPicker()', 'height:138%;right:-4%;top:-12%', 'g l']])
    + F.map(([, , t, L, k]) => `<h2 class="cs-t">${t}</h2><div class="cs-sp" style="${csK(k)}">${L.filter(x => SPEC[x]).map(x => `<button class="${SP_BIG.includes(x) ? 'gd' : ''}" onclick="openSpec('${x}')">${esc(SPEC[x].nom)}${bad(x) ? DOOR_BAD : ''}</button>`).join('')}</div>`).join('')
    + (pr.length ? '<button class="btn ghost w" style="margin-top:21px" onclick="sportsPicker()">Changer mes sports</button>' : '');
}
const TR_SUB = {
  sport: ['Mon sport', sportsTab], mien: ['Mon plan', () => { const p = progRaw().split(/<!--§(\w+)-->/), i = p.indexOf('encours'); return `<div class="cs-raw">${p[i + 1] || ''}</div><button class="btn w" style="margin-top:13px" onclick="${trGo('creer')}">Créer un programme</button>`; }],
  rec: ['Choisis pour toi', () => { const L = csRec(); return `<div class="cs-pg">${L.map((x, i) => csCard(x.p, x.why ? 'rouge' : 'ard', x.why ? 'pans' : i ? '' : 'cible', !i || x.why || (L.length % 2 === 0 && i === L.length - 1), x.why)).join('')}</div>`; }],
  creer: ['Créer', () => csG([[6, 2, 'ocre', 'crayon', 'Pas à pas', '10 questions', 'pbOpen()', 'height:112%;right:0;top:-4%', 'g l'], S.pb && S.pb.T && [6, 2, 'ard', 'feuille', 'Modifier le mien', 'exercices, séries, puis relancer', 'PB_DRAFT=JSON.parse(JSON.stringify(S.pb));PB_WK=0;pbPreview()', 'height:124%;right:0;top:-7%', 'g l'], [3, 2, 'viol', '', 'Automatique', 'sans question', 'customProgSheet()'], [3, 2, 'vert', 'chrono', 'Me tester', '25 min', 'startTest()', 'width:52%;right:-6%;top:-14%']])],
  mes: ['Mes séances', () => { const T = S.templates || []; return csG([[6, 2, 'ocre', 'crayon', 'Créer', 'ma séance', 'createSession()', 'height:112%;right:0;top:-4%', 'g l'], ...T.slice().reverse().map((t, i) => [3, 2, SPORTS[t.sport] && SPORTS[t.sport].dist ? 'vert' : 'bleu', '', esc(t.nom), t.items && t.items.length ? csNb(t.items.length, 'exercices') : esc((SPORTS[t.sport] || SPORTS.autre).nom), `tplSheet('${t.id}')`])]) + (T.length ? '' : '<p class="mu small" style="margin:14px 5px 0;line-height:1.5">À la fin d’une séance, coche « Enregistrer comme séance type » : elle arrive ici, prête à refaire.</p>'); }],
  calc: ['Calculs', () => csG([[4, 3, 'ard', 'disque', 'Disques', 'quoi mettre sur la barre', 'plateCalc()', 'width:74%;right:-12%;top:-14%', 'g'], [2, 3, 'feu', '', '<span class="cs-gros">1</span><br>RM', '', "go('charges')", '', 'p'], [3, 2, 'rouge', 'coeur', 'Zones cardio', 'FC max, allures', 'openCoach()', 'width:50%;right:-6%;top:-10%'], [3, 2, 'mer', 'calc', 'Mes chiffres', 'FTP, VMA, 1RM', 'knownStats()', 'width:46%;right:-3%;top:-12%']])],
  gps: ['Réglages GPS', () => csG([[4, 3, 'vert', 'pin', 'Parcours', 'suivre, battre un fantôme', 'rtPick()', 'width:56%;right:-4%;top:-5%', 'g'], [2, 3, 'bleu', 'loupe', 'Cartes hors ligne', '', 'offSheet()', 'width:92%;left:10%;top:0', 'p'], [3, 2, 'viol', 'audio', 'Annonces', 'vocales', "vocSheet('course')", 'width:56%;right:-4%;top:-2%'], [3, 2, 'ard', '', 'Indicateurs', 'à l’écran', "gmSheet('course')"]])] };
// une famille de programmes
function trFam(k) {
  const G = csProg()[k]; if (!G) return ''; const [, c, T] = G;
  return (G.bad ? careTip('Les programmes marqués ⚠️ sont déconseillés pour l’instant. Les autres s’adaptent à ta zone.', carePlanBtn()) : '') + (T.length > 2 ? `<div class="cs-ch">${T.map((x, i) => `<button onclick="document.getElementById('csp${i}').scrollIntoView({block:'start'})">${x[0]}</button>`).join('')}</div>` : '')
    + T.map(([t, L, o], i) => `${t && T.length > 1 ? `<h2 class="cs-t" id="csp${i}">${t}</h2>` : '<div style="height:13px"></div>'}${csCards(L, c, o)}${t === 'Triathlon' ? csG([csR('tri', [6, 2, 'mer', 'cible', 'Une course datée', 'ton plan jusqu’au jour J', 'triPlanForm()', 'height:132%;right:-6%;top:-14%', 'g l'])]) : ''}`).join('');
}
// une séance type : lancer, vérifier, modifier, partager, supprimer (les mêmes actions que dans la page du sport)
function tplSheet(id) {
  const t = (S.templates || []).find(x => x.id === id); if (!t) return;
  sheet(`<h2>${esc(t.nom)}</h2><p class="mu small">${esc(sessDesc(t))}</p><button class="btn pri w big-cta" onclick="closeSheet();startTpl('${id}')">${ic('play')}Démarrer</button><div class="grid2" style="margin-top:8px"><button class="btn" onclick="closeSheet();tplEdit('${id}')">Modifier</button><button class="btn" onclick="shareTpl('${id}')">Partager</button></div>${(t.items || []).length ? `<button class="btn w" style="margin-top:8px" onclick="anaSheet('${id}')">Vérifier la séance</button>` : ''}<button class="btn ghost w" style="margin-top:8px" onclick="ask('Supprimer la séance type ?').then(o=>{if(o){S.templates=S.templates.filter(x=>x.id!=='${id}');save();closeSheet();render()}})">Supprimer</button>`);
}
function vProgrammes() {
  // anciennes adresses : « Sports » est la page Mon sport, « Outils » est l’onglet Séances
  if (route.t) { trT = route.t; delete route.t; } if (trT === 'sports') { trT = 'prog'; route.s = 'sport'; } if (trT === 'tools') trT = 'sea'; if (!['prog', 'sea', 'ex'].includes(trT)) trT = 'prog';
  const k = route.s, sub = TR_SUB[k], G = !sub && k && csProg()[k], back = ['mes', 'calc', 'gps'].includes(k) ? 'Séances' : trT === 'sea' && k === 'mob' ? 'Séances' : 'Programmes'; if (back === 'Séances') trT = 'sea'; else if (sub || G) trT = 'prog';
  if (sub || G) { $('#view').innerHTML = subHead('programmes', back, sub ? sub[0] : G[0]) + (sub ? sub[1]() : trFam(k)); loadThumbs(); return; }
  const T = [['prog', 'Programmes'], ['sea', 'Séances'], ['ex', 'Exercices']], sg = `<div class="seg">${T.map(([x, l]) => `<button class="${trT === x ? 'on' : ''}" aria-pressed="${trT === x}" onclick="trT='${x}';render();window.scrollTo(0,0)">${l}</button>`).join('')}</div>`;
  $('#view').innerHTML = trT === 'ex' ? `<h1 class="vh">S’entraîner</h1>${sg}${libExplorer('view')}` : sg + (trT === 'prog' ? trProg() : trSea()); if (trT === 'ex') loadThumbs(); if (trT === 'prog') bhInit();
}

// ---------- Suivi › Aperçu ----------
function suHero(tag = 'h1') {
  if (!S.sessions.length) return csH('viol', `${csIm('barres', 'width:150px;right:-20px;top:-18px')}<h1 class="nar">Ta courbe</h1><p>commence à ta première séance</p><div class="cs-act"><button class="btn pri" onclick="plusMenu()">${ic('play')}Démarrer</button></div>`);
  const W = Array.from({ length: 12 }, (_, i) => weekStats(i - 11)), mx = Math.max(60, ...W.map(w => w.min)), t = monthTrack(new Date().getFullYear(), new Date().getMonth()), d0 = parseD(today()), m = fmtDate(today(), { month: 'long' }), pd = new Date(d0.getFullYear(), d0.getMonth() - 1, 1);
  const pm = ymd(pd).slice(0, 7), dn = +today().slice(8), a = sessTot(S.sessions.filter(s => s.date.startsWith(today().slice(0, 7)))).min, b = sessTot(S.sessions.filter(s => s.date.startsWith(pm) && +s.date.slice(8) <= dn)).min, d = b >= 60 ? Math.round((a - b) / b * 100) : null, de = 'en ' + fmtDate(ymd(pd), { month: 'long' });
  return csH('viol', `<${tag} class="cs-nb"><b class="sc-big">${t.n}</b><span>séance${t.n > 1 ? 's' : ''}<br>en ${m}</span></${tag}><p>${hmin(a) || 'Pas encore de temps noté'}${d != null && !careSlow() ? d ? `, soit ${Math.abs(d)} % de ${d > 0 ? 'plus' : 'moins'} qu’${de} à la même date` : `, comme ${de} à la même date` : ''}</p>
    <div class="sc-bars" role="img" aria-label="Temps d’entraînement des 12 dernières semaines">${W.map((w, i) => `<span class="${i === 11 ? 'cur' : ''}${w.n >= weekGoal(i - 11) ? ' ok' : ''}"><i style="height:${Math.max(3, Math.round(w.min / mx * 100))}%"></i></span>`).join('')}</div><div class="cs-leg"><span>il y a 12 semaines</span><span>cette semaine</span></div>`, 'sc-su');
}
function suTop(soc) {
  const up = stuckLifts().slice(0, 2).length, w = weekStats(), R = rankOf(), G = S.goals.length, best = progList(28).filter(x => x.pc >= 2).sort((a, b) => b.pc - a.pc)[0], M = muscleRecov(), main = ['pecs', 'dorsaux', 'epaules', 'quadris', 'ischios', 'fessiers', 'abdos', 'biceps', 'triceps', 'mollets'], ok = main.filter(k => M[k] >= 75).length;
  const bn = best && mvName({ mv: best.mv });
  const O = octo(), sem = [2, 2, 'mer', '', `<span class="cs-ng">${w.n}<em>/${weekGoal()}</em></span><br>cette semaine`, '', suGo('coup'), '', 'p'], bil = L => [L, 2, 'viol', 'feuille', 'Mes bilans', 'semaine, mois, PDF', suGo('bilans'), 'height:124%;right:-1%;top:-7%', 'l'];
  const rg = soc ? `<button class="cs k-g k-l cs-rg" onclick="${suGo('badges')}" style="${csK('ard')}"><span class="cs-ro" aria-hidden="true">${emblem(R.i, 128, 0, R.g)}</span><b>${esc(R.n)}</b><small>${R.nx ? `encore ${nFr(R.left)} XP avant ${esc(R.nn)}` : 'badges et série'}</small></button>` : '';
  // v36.4 : dès 3 mouvements notés, l’octogone (octogone.js) prend la grande place ; les 12 semaines passent dans « cette semaine »
  return (O ? '<h1 class="vh">Suivi</h1>' + rg + O + csG([sem, [4, 2, 'ocre', 'trophee', 'Mes records', '', suGo('rec'), 'height:100%;right:2%;top:2%', 'l'], bil(6)])
    : suHero() + csG([[4, 3, 'bleu', 'barres', 'Mes progrès', up ? `${csNb(up, 'charges')} à monter` : bn && bn.length < 22 ? `${esc(bn)} : +${best.pc} % en 4 semaines` : 'ce qui monte, ce qui stagne', suGo('prog'), 'width:78%;right:-10%;top:-5%', 'g'], [2, 3, 'ocre', 'trophee', 'Mes records', '', suGo('rec'), 'width:88%;right:3%;top:5%', 'p'], sem, bil(4)]) + rg)
    + csG([[2, 2, 'rouge', 'cible', 'Objectifs', G || '', suGo('obj'), 'width:78%;right:-6%;top:-4%', 'p'], [4, 2, 'feu', 'disque', 'Mes charges', 'exercice par exercice', "go('charges')", 'height:112%;right:-19%;top:-6%', 'l'],
      [3, 2, 'prune', 'bouclier', 'Articulations', 'charge de la semaine', suGo('charge'), 'height:68%;right:3%;top:-20%'], [3, 2, 'vert', 'batterie', 'Muscles', `${ok} sur ${main.length} prêts`, suGo('recup'), 'width:58%;right:-8%;top:-9%']])
    + (soc ? '' : '<p class="mu small" style="margin:14px 2px 0;line-height:1.5">Badges, amis et défis arrivent après ta première séance. <button class="lnk" onclick="S.socShow=1;save();render()">Les afficher maintenant</button></p>');
}
const SU_SUB = {
  coup: ['En un coup d’œil', () => (octo() ? suHero('div') : '') + homeKpis() + homeGlance() || '<div class="card empty">Pas encore de séance.</div>'], charge: ['Charge de la semaine', () => chargeCard()], prog: ['Mes progrès et records', () => stuckCard() + progHtml() + projCard() + vaProgressCard()],
  recup: ['Récupération et muscles', () => recovHtml() + '<h3 class="sec">🫀 Muscles travaillés cette semaine</h3>' + muscleMapCard()], badges: ['Badges, rangs et série', P => rankCard() + P.succes], obj: ['Objectifs', P => goalsCard() + P.goals + (S.event && S.event.type && S.event.type !== 'compet' && phase() ? objCard() : '')],
  rec: ['Records par sport', () => vSports()], bilans: ['Mes bilans', () => anCase() + csG([[4, 3, 'viol', 'feuille', 'Bilan de la semaine', '', 'bilanSheet()', 'width:52%;right:-3%;top:-10%', 'g'], [2, 3, 'rouge', 'bloc', 'Rapport du mois', '', 'monthReport()', 'width:92%;right:1%;top:4%', 'p'], [3, 2, 'feu', 'flamme', 'Carte de chaleur', '', 'heatSheet()', 'width:40%;right:0;top:-11%'], [3, 2, 'ard', '', 'Bilan en PDF', '', 'pdfSheet()'], [6, 2, 'bleu', 'etoile', 'Partager', 'ma semaine en image', 'weekRecapImage(0)', 'height:118%;right:-2%;top:-9%', 'g l']])] };
// ---------- Suivi › Historique : le calendrier (inchangé), puis les séances ; la hauteur d’une case suit la durée ----------
function seaCase(s) {
  const sp = SPORTS[s.sport] || SPORTS.autre, km = s.dist ? (sp.dist === 'm' ? nFr(s.dist) + ' m' : fr(+s.dist, 1) + ' km') : s.km ? fr(+s.km, 1) + ' km' : '', c = { muscu: 'bleu', hiit: 'feu', mobilite: 'viol', velo: 'ocre', natation: 'mer', ergo: 'mer', combat: 'rouge', course: 'vert', marche: 'vert' }[s.sport] || 'ard', o = { muscu: 'barre', hiit: 'flamme', mobilite: 'tapis', velo: 'roue', natation: 'chrono', ergo: 'rames', combat: 'bouclier', course: 'pin', marche: 'pin', collectif: 'ballon' }[s.sport] || 'chrono';
  const h = Math.round(clamp(84 + ((+s.dur || 0) - 30) * 1.7, 84, 190)); return [h, `<button class="cs" onclick="openSession('${s.id}')" style="${csK(c)};height:${h}px">${h > 124 ? csIm(o, /barre|tapis|rames/.test(o) ? 'width:62%;right:-9%;top:-3%' : 'height:62%;right:0;top:-8%') : ''}<b>${esc(heroTx(s.nom || sp.nom)[0])}</b><small>${[s.dur ? durTxt(s) : '', km].filter(Boolean).join(', ')}${s.mini ? 'éclair, non comptée' : ''}<br>${fmtDate(s.date, { day: 'numeric', month: 'short' })}</small></button>`];
}
function seaCols(L) { const H = [0, 0], O = [[], []]; L.forEach(s => { const i = H[0] <= H[1] ? 0 : 1, [h, x] = seaCase(s); O[i].push(x); H[i] += h + 9; }); return `<div class="cs-ma"><div>${O[0].join('')}</div><div>${O[1].join('')}</div></div>`; }
const suHist = () => homeCal() + histHtml();
// ---------- Suivi › Corps ----------
function suCorps(P) {
  const B = [...S.body].filter(b => +b.poids).sort((a, b) => a.date.localeCompare(b.date)), l = B.at(-1), a = B[0], d = l && B.length > 1 ? Math.round((l.poids - a.poids) * 10) / 10 : 0, br = [...S.body].sort((x, y) => x.date.localeCompare(y.date)).filter(b => +b.bras).at(-1), t = S.tests.at(-1), fc = (S.fcLog || []).at(-1);
  const X = B.map(b => parseD(b.date).getTime()), x0 = X[0], x1 = X.at(-1), mn = Math.min(...B.map(b => +b.poids)), mx = Math.max(...B.map(b => +b.poids)), pt = B.map((b, i) => [x1 > x0 ? 4 + (X[i] - x0) / (x1 - x0) * 310 : 4, mx > mn ? 10 + (mx - b.poids) / (mx - mn) * 72 : 46].map(v => v.toFixed(1)).join(' '));
  const hero = l ? csH('vert', `<h1 class="cs-nb v"><b>${fr(+l.poids, 1).replace(/,0$/, '')}</b><span>kg${d ? `<br>${fr(Math.abs(d), 1).replace(/,0$/, '')} de ${d < 0 ? 'moins' : 'plus'}` : ''}</span></h1><p>${B.length > 1 ? `depuis le ${fmtDate(a.date, { day: 'numeric', month: 'long' })}` : `le ${fmtDate(l.date, { day: 'numeric', month: 'long' })}`}</p>${B.length > 2 && x1 > x0 ? `<svg class="cs-co" viewBox="0 0 318 96" preserveAspectRatio="none" role="img" aria-label="Poids du ${fmtDate(a.date, { day: 'numeric', month: 'long' })} au ${fmtDate(l.date, { day: 'numeric', month: 'long' })}"><path d="M${pt.join('L')}L314 96L4 96Z" fill="#4ade8026"/><path d="M${pt.join('L')}" fill="none" stroke="#4ade80" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>` : ''}`)
    : csH('vert', `${csIm('balance', 'width:150px;right:-14px;top:-14px')}<h1>Ton poids</h1><p>note-le une fois par mois</p><div class="cs-act"><button class="btn pri" onclick="mesStart()">Première mesure</button></div>`);
  return hero + csG([[4, 2, 'feu', 'metre', 'Me mesurer', 'poids, tours de bras, de taille', 'mesStart()', 'height:70%;right:-26%;top:16%', 'l'], [2, 2, 'ard', '', br ? `<span class="cs-ng s">${fr(+br.bras, 1)}</span><br>cm de bras` : 'Mes tours', '', suGo('mes'), '', 'p'],
    [3, 2, 'prune', 'camera', 'Photo du mois', 'pour comparer', 'photoMonthSheet()', 'width:52%;right:-8%;top:-6%'], [3, 2, 'rouge', 'coeur', 'Pouls', fc ? `${fc.v} au repos` : 'au repos', 'fcRestSheet()', 'width:58%;right:-9%;top:-5%'],
    [2, 2, 'ocre', 'calc', 'Zones cardio', '', 'openCoach()', 'width:58%;right:2%;top:-4%', 'p'], [4, 2, 'mer', 'chrono', 'Me tester', t ? esc(lvTxt(t)) : '25 min', suGo('tests'), 'height:122%;right:-7%;top:-14%', 'g l'], [6, 1, 'bleu', '', 'Toutes mes mesures', '', suGo('mes'), '', 'l']]);
}
Object.assign(SU_SUB, { mes: ['Mes mesures', P => P.corps], tests: ['Me tester', P => csG([[6, 3, 'mer', 'chrono', 'Test de<br>capacités', '25 min', 'startTest()', 'height:104%;right:-4%;top:-8%', 'g'], [3, 2, 'feu', 'disque', 'Tests précis', 'force, cardio, saut', 'tmodHub()', 'width:56%;right:-10%;top:-14%'], [3, 2, 'ocre', 'calc', 'Mes chiffres', 'FTP, VMA, 1RM', 'knownStats()', 'width:44%;right:-1%;top:-13%']]) + (S.tests.length ? `<div class="cs-raw" style="margin-top:21px">${P.tests}</div>` : '')], amis: ['Mon profil d’amis', () => amisHtml()] });
// ---------- Suivi, onglet Amis ----------
function suAmis() {
  const off = SRV() && !socOn();
  return (off ? csG([[6, 3, 'bleu', 'pions', 'Crée ton<br>profil d’amis', 'un pseudo et tes chiffres d’entraînement, jamais ta santé, ton poids ni ton nom', suGo('amis'), 'height:78%;right:-5%;top:11%', 'g am']]) : amisHtml()) + csG([[3, 2, 'rouge', 'flamme', 'Défis par lien', 'sans compte', "go('defis')", 'width:42%;right:0;top:-8%'], [3, 2, 'ocre', 'sifflet', 'Coach', 'dans Moi', "go('profil')", 'width:64%;right:-9%;top:-9%']]);
}
function vProgres() {
  if (route.t) { progT = route.t; delete route.t; } if (progT === 'succes') { progT = 'apercu'; OPEN.succes = true; } if (progT === 'sports') progT = 'histo'; if (route.s === 'outils') route.s = 'bilans';
  const soc = !socHid(); // mode débutant, première semaine : amis, défis et badges attendent la première séance
  let P0; const P = new Proxy({}, { get: (_, k) => (P0 = P0 || profilSegs())[k] }); // v25.3 : calculé seulement par la page qui s’en sert
  // badges hors séance (tests, mensurations…) : vérifiés une fois après l’affichage, seulement si les données ont changé
  if (window.__bdgT !== S._ts) { window.__bdgT = S._ts; setTimeout(() => checkBadges(1), 600); }
  const k = route.s && SU_SUB[route.s] ? route.s : null, own = { mes: 'corps', tests: 'corps', amis: 'amis' }[k];
  if (k) { if (own) progT = own; $('#view').innerHTML = subHead('sports', own === 'corps' ? 'Corps' : own ? 'Amis' : progT === 'histo' ? 'Historique' : 'Aperçu', SU_SUB[k][0]) + SU_SUB[k][1](P); }
  else {
    const T = [['apercu', 'Aperçu'], ['histo', 'Historique'], ['corps', 'Corps'], ...(soc || progT === 'amis' ? [['amis', 'Amis']] : [])], sg = `<div class="seg">${T.map(([x, l]) => `<button class="${progT === x ? 'on' : ''}" aria-pressed="${progT === x}" onclick="progT='${x}';render();window.scrollTo(0,0)">${l}</button>`).join('')}</div>`, vh = '<h1 class="vh">Suivi</h1>';
    $('#view').innerHTML = progT === 'apercu' ? sg + suTop(soc) : progT === 'histo' ? vh + sg + suHist() : progT === 'corps' ? sg + suCorps(P) : vh + sg + suAmis();
  }
  if (k === 'mes') bodyChart(); if (k === 'tests') drawTestEvo(); if (!k && progT === 'histo') hcarInit(); if (k === 'coup') hhInit(); if (!k && progT === 'apercu') ocInit(); loadThumbs();
}
