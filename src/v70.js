// =====================================================================
// Bogatyr v7.0
//  • Positionnement : « Le coach qui s’adapte à ton corps, blessures comprises. » + page de présentation
//  • Classements : groupes d’amis (code d’invitation) et classement général facultatif, fondés sur la régularité
//  • Mode coach : un coach invite ses clients ; le client choisit ce qu’il partage, chiffré de bout en bout
// =====================================================================
const SLOGAN = 'Le coach qui s’adapte à ton corps, blessures comprises.';
const SUB = 'Programmes, test de capacités et rééducation, sans compte et sans pub. Vos données restent à vous.';

// ---------- page de présentation ----------
function landingShow(fromProfile) {
  let el = $('#land'); if (!el) { el = document.createElement('div'); el.id = 'land'; document.body.appendChild(el); }
  const nEx = LIB.length, nProg = PROGRAMS.filter(p => !p.reh).length, nReh = PROGRAMS.filter(p => p.reh).length;
  const F = [['🩺', 'Adapté à votre santé', 'Antécédents datés, opérations, douleurs : les exercices à risque sont retirés et remplacés automatiquement.'],
    ['🧪', 'Un vrai test de départ', 'Force, gainage, souplesse, cardio : votre niveau réel, refait toutes les 6 semaines.'],
    ['📋', `${nProg} programmes`, 'Du tout premier pas à l’élite : musculation, maison, course, vélo, natation, mobilité.'],
    ['🩹', `${nReh} programmes de rééducation`, 'Genou, épaule, dos, cheville, césarienne… par phases, avec l’accord de votre kiné.'],
    ['📚', `${nExFmt(nEx)} exercices animés`, 'Position de départ et d’arrivée en boucle, consignes, erreurs à éviter.'],
    ['🏆', 'Entre amis', 'Groupes et classements qui récompensent la régularité, pas l’excès.'],
    ['🧑‍🏫', 'Mode coach', 'Votre coach suit vos séances et vous envoie votre programme.'],
    ['🔒', 'Privé par défaut', 'Pas de compte, pas de pub, pas de pistage. Sauvegarde en ligne chiffrée si vous le voulez.']];
  el.innerHTML = `<div class="land">
    <div class="land-hero"><div class="land-logo">${helmIcon(72)}</div><div class="land-brand land-wm">${WORDMARK}</div>
      <h1>${SLOGAN}</h1><p>${SUB}</p>
      <button class="btn pri land-cta" onclick="landStart()">Commencer gratuitement</button>
      ${!STANDALONE() && (IOS || ANDROID) ? `<button class="btn w" style="margin-top:8px" onclick="installGate()">📲 Installer sur mon ${IOS ? 'iPhone' : 'téléphone'}</button>` : ''}
      <button class="btn ghost w" style="margin-top:8px" onclick="landClose();syncRestoreForm()">J’ai déjà mes données (code de sauvegarde)</button>
      <div class="land-proof"><span>✅ Gratuit</span><span>✅ Sans compte</span><span>✅ iPhone et Android</span></div></div>
    <h2 class="land-h">Comment ça marche</h2>
    <div class="land-steps">${[['1', 'Votre profil', 'Niveau, objectif, matériel, et vos antécédents de santé.'], ['2', 'Le test', '25 minutes pour connaître votre vrai point de départ.'], ['3', 'Votre programme', 'Des séances guidées à la voix, qui s’adaptent à votre forme du jour.']].map(([n, t, d]) => `<div class="land-step"><b>${n}</b><div><strong>${t}</strong><p>${d}</p></div></div>`).join('')}</div>
    <h2 class="land-h">Ce qui change tout</h2><div class="land-grid">${F.map(([e, t, d]) => `<div class="land-f"><span>${e}</span><strong>${t}</strong><p>${d}</p></div>`).join('')}</div>
    <div class="land-demo">${['squat', 'pompe', 'fentes'].map(id => mvImg(id, 'big')).join('')}</div>
    <h2 class="land-h">L’installer sur votre téléphone</h2>
    <div class="land-f" style="text-align:left"><p><b>iPhone</b> : dans Safari, bouton Partager › <b>Sur l’écran d’accueil</b>.<br><b>Android</b> : menu ⋮ › <b>Installer l’application</b>.<br>Elle s’ouvre ensuite comme une vraie appli, même sans réseau.</p></div>
    <button class="btn pri land-cta" style="margin-top:18px" onclick="landStart()">Créer mon profil</button>
    <p class="land-foot">Bogatyr donne des conseils sportifs généraux et ne remplace pas un avis médical. · <a onclick="privacySheet()">Vos données</a>${fromProfile ? ` · <a onclick="landShare()">Partager</a>` : ''}</p>
    ${fromProfile || S.landSeen ? `<button class="btn sm ghost land-x" onclick="landClose()">${ic('x')}</button>` : ''}</div>`;
  document.body.style.overflow = 'hidden'; el.scrollTop = 0;
}
const nExFmt = n => Math.floor(n / 50) * 50 + '+';
function landClose() { const el = $('#land'); if (el) el.remove(); S.landSeen = 1; save(); document.body.style.overflow = ''; }
function landStart() { landClose(); const nb = !(S.health && S.health.done); if (nb && needInstall()) return installGate('onboard'); if (nb) onboardStart(); else render(); }
function landShare() { const url = location.origin + location.pathname, t = `Bogatyr — ${SLOGAN}`; if (navigator.share) navigator.share({ title: 'Bogatyr', text: t, url }).catch(() => {}); else copyTxt(url, 'Lien copié'); }

// ---------- identité sociale (sans compte) ----------
const AVATARS = ['💪', '🏃', '🚴', '🏊', '🧘', '🥊', '🏋️', '⚡', '🔥', '🦁', '🐺', '🦅', '🐉', '🌟', '🎯', '🏔️'];
const SO = () => S.social || {};
function isoWeek(d = new Date()) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7); return `${y}-W${String(w).padStart(2, '0')}`; }
function socStats() {
  const m0 = ymd(monday(new Date())), W = S.sessions.filter(s => s.date >= m0 && !(s.ext && s.ext.src === 'strava')); // règles Strava : ses données ne sont pas montrées aux autres
  return { w: isoWeek(), s: W.length, m: Math.round(W.reduce((a, s) => a + Math.min(+s.dur || 0, 180), 0)), xp: xpTotal(), rk: rankOf().i, str: streak(), b: (S.badges || []).length, ...(typeof monthStats === 'function' ? monthStats() : {}) };
}
async function api(path, body, method = 'POST') {
  const r = await srv(path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const o = await r.json().catch(() => ({})); if (!r.ok || o.ok === false) throw new Error(o.err || 'Erreur ' + r.status); return o;
}
const auth = () => ({ uid: SO().uid, key: SO().key });
async function socEnsure(pseudo, quiet) {
  if (!SRV()) throw new Error('Aucun serveur configuré (Profil › Notifications et sauvegarde en ligne)');
  S.social = S.social || {}; const O = S.social; if (!O.uid) { O.uid = rid(24); O.key = rid(40); }
  O.pseudo = pseudo || O.pseudo || (S.profile.prenom || 'Sportif'); O.av = O.av || '💪';
  const r = await api('/me', { ...auth(), pseudo: O.pseudo, av: O.av, pub: !!O.pub, st: socStats() }); O.groupsSrv = r.groups; O.pushedAt = Date.now(); O.pushedSt = JSON.stringify(socStats()); save(); if (!quiet) render(); return O;
}
// mise à jour des chiffres après une séance (regroupée)
let SOC_T = null;
function socSoon(now) { if (!SO().uid || !SRV()) return; clearTimeout(SOC_T); SOC_T = setTimeout(() => { if (JSON.stringify(socStats()) !== SO().pushedSt) socEnsure(null, true).catch(() => {}); }, now ? 1500 : 60000); }

// ---------- écran Amis (dans Progrès) ----------
let SOCT = 'grp', GVIEW = {}, TOP = null;
function amisHtml() {
  const O = SO();
  if (!SRV()) return `<div class="card"><b>🏆 Classements entre amis</b><p class="mu small">Ils passent par le serveur Bogatyr. Indiquez son adresse dans Profil › Notifications et sauvegarde en ligne.</p></div>`;
  if (!O.uid) return `<div class="card"><b>🏆 Rejoignez vos amis</b><p class="mu small" style="line-height:1.5">Créez des groupes, comparez votre <b>régularité</b> de la semaine et votre progression. Seuls un pseudo et des chiffres d’entraînement sont partagés : jamais votre santé, votre poids ou votre nom.</p>${socForm()}</div>`;
  let h = `<div class="card row" style="gap:12px"><span style="font-size:30px">${O.av}</span><div style="flex:1"><b>${esc(O.pseudo)}</b><div class="mu tiny">${O.pub ? 'Visible dans le classement général' : 'Visible seulement dans vos groupes'}</div></div><button class="btn sm" onclick="socEdit()">Modifier</button></div>
    <div class="seg" style="margin-top:6px"><button class="${SOCT === 'grp' ? 'on' : ''}" onclick="SOCT='grp';render()">Mes groupes</button><button class="${SOCT === 'top' ? 'on' : ''}" onclick="SOCT='top';render()">Général</button></div>`;
  if (SOCT === 'grp') {
    const G = O.groups || [];
    h += G.map(g => { const v = GVIEW[g.code], tb = GTAB[g.code] || 'mois'; return `<div class="card"><div class="row" style="justify-content:space-between"><b>👥 ${esc(g.n)}</b><span class="mu tiny">code <b style="font-family:ui-monospace,monospace;letter-spacing:.08em">${g.code}</b></span></div>
      <div class="seg" style="margin:8px 0"><button class="${tb === 'mois' ? 'on' : ''}" onclick="GTAB['${g.code}']='mois';render()">🏆 Défi du mois</button><button class="${tb === 'sem' ? 'on' : ''}" onclick="GTAB['${g.code}']='sem';render()">📅 Semaine</button></div>
      ${tb === 'mois' ? defiHead() : ''}${v ? (tb === 'mois' ? defiBoard(v.rows) : boardHtml(v.rows, 'week')) : `<div class="mu small" style="padding:10px 0">Chargement…</div>`}
      <div class="grid2" style="margin-top:8px"><button class="btn sm" onclick="grpInvite('${g.code}')">📨 Inviter</button><button class="btn sm ghost" onclick="grpLeave('${g.code}')">Quitter</button></div></div>`; }).join('');
    h += `<div class="card"><b>${G.length ? 'Un autre groupe' : 'Créez votre premier groupe'}</b><div class="row" style="gap:8px;margin-top:8px"><input class="in" id="gN" placeholder="Nom du groupe (ex. Les potes)" maxlength="20" style="flex:1"><button class="btn pri" onclick="grpCreate()">Créer</button></div>
      <div class="row" style="gap:8px;margin-top:8px"><input class="in" id="gC" placeholder="Code reçu (6 caractères)" maxlength="6" autocapitalize="characters" style="flex:1;font-family:ui-monospace,monospace;letter-spacing:.1em"><button class="btn" onclick="grpJoin($('#gC').value)">Rejoindre</button></div></div>`;
    setTimeout(() => G.forEach(g => grpLoad(g.code)), 0);
  } else {
    h += `<p class="mu tiny" style="line-height:1.5;margin:6px 2px">Cette semaine : la <b>régularité</b> compte (au-delà de 6 séances ou 6 h, plus de points : on ne récompense pas le surentraînement). Mis à jour toutes les 15 minutes.</p>`;
    if (!O.pub) h += `<div class="card small">Vous n’apparaissez pas dans le classement général. <a onclick="socEdit()">Y participer</a></div>`;
    h += TOP ? `${TOP.month ? `<div class="card">${defiHead()}${defiBoard(TOP.month, O.pseudo)}</div>` : ''}<div class="card"><b>📅 Cette semaine</b>${boardHtml(TOP.week, 'week', O.pseudo)}</div><div class="card"><b>⭐ Expérience totale</b>${boardHtml(TOP.xp, 'xp', O.pseudo)}</div><div class="mu tiny" style="text-align:center">${TOP.n || 0} participants</div>` : '<div class="mu small" style="padding:12px">Chargement…</div>';
    if (!TOP) setTimeout(topLoad, 0);
  }
  return h + `<div class="mu tiny" style="text-align:center;margin:14px 0"><a onclick="socDelete()">Supprimer mon profil de classement</a></div>`;
}
function boardHtml(rows, mode, mePseudo) {
  rows = [...(rows || [])]; if (!rows.length) return '<div class="mu small" style="padding:8px 0">Personne pour l’instant : invitez vos amis !</div>';
  if (mode === 'week') rows.sort((a, b) => (Math.min(b.s, 6) * 100 + Math.min(b.m, 360) / 3) - (Math.min(a.s, 6) * 100 + Math.min(a.m, 360) / 3)); else rows.sort((a, b) => b.xp - a.xp);
  return rows.map((r, i) => { const me = r.me || (mePseudo && r.p === mePseudo && mode !== 'grp'); return `<div class="lb ${me ? 'me' : ''}"><span class="lb-n">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="lb-a">${r.a || '💪'}</span><span class="lb-p"><b>${esc(r.p)}${r.id && !me && r.id !== SO().uid ? `<button class="lb-rep" onclick="event.stopPropagation();socReport('${esc(r.id)}','${esc(r.p).replace(/'/g, '')}')" aria-label="Signaler ce pseudo" title="Signaler ce pseudo">⚑</button>` : ''}</b><small>${RANKS[r.rk] ? RANKS[r.rk].ic + ' ' + RANKS[r.rk].n : ''}${r.str > 1 ? ' · 🔥 ' + r.str + ' j' : ''}</small></span>
    <span class="lb-v">${mode === 'week' ? `<b>${r.s}</b> séance${r.s > 1 ? 's' : ''}<small>${Math.round(r.m / 60 * 10) / 10} h</small>` : `<b>${r.xp.toLocaleString('fr-FR')}</b> XP<small>${r.b || 0} succès</small>`}</span></div>`; }).join('');
}
function socForm() {
  const O = SO();
  return `<label class="f" style="margin-top:8px">Pseudo (2 à 20 caractères, évitez votre nom complet)<input class="in" id="soP" maxlength="20" value="${esc(O.pseudo || '')}"></label>
    <label class="f">Avatar</label><div class="chips" style="flex-wrap:wrap">${AVATARS.map(a => `<button class="chip ${O.av === a || (!O.av && a === '💪') ? 'on' : ''}" style="font-size:20px" onclick="$$('[data-av]').forEach(b=>b.classList.remove('on'));this.classList.add('on')" data-av="${a}">${a}</button>`).join('')}</div>
    <label class="row tgl" style="margin-top:8px"><span style="flex:1">Apparaître aussi dans le classement général</span><input type="checkbox" id="soPub" ${O.pub ? 'checked' : ''}></label>
    <button class="btn pri w" style="margin-top:10px" onclick="socSave()">Enregistrer</button>`;
}
function socEdit() { sheet(`<h2>🏆 Mon profil de classement</h2>${socForm()}`); }
async function socSave() {
  const p = ($('#soP') || {}).value || ''; if (p.trim().length < 2) return toast('Pseudo trop court');
  if (!consentOk('social')) return;
  S.social = S.social || {}; S.social.av = ($('[data-av].on') || {}).dataset?.av || '💪'; S.social.pub = !!($('#soPub') || {}).checked;
  try { await socEnsure(p.trim()); closeSheet(); TOP = null; toast('✅ Profil enregistré'); render(); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
async function grpLoad(code) { try { const v = await api(`/grp/${code}/view`, auth()); GVIEW[code] = v; const g = (SO().groups || []).find(x => x.code === code); if (g) g.n = v.n; if (route.v === 'sports') render(); } catch (e) { GVIEW[code] = { rows: [] }; if (/introuvable|partie/.test(e.message)) { S.social.groups = SO().groups.filter(g => g.code !== code); save(); } } }
async function topLoad() { try { TOP = await api('/top', null, 'GET'); } catch (e) { TOP = { week: [], xp: [], n: 0 }; } if (route.v === 'sports') render(); }
async function grpCreate() {
  const n = ($('#gN') || {}).value || ''; try { const o = SO().uid ? SO() : await socEnsure();
    const r = await api('/grp', { ...auth(), name: n.trim() || 'Mes amis' }); o.groups = [...(o.groups || []), { code: r.code, n: n.trim() || 'Mes amis' }]; save(); render(); grpInvite(r.code); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
async function grpJoin(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 6) return toast('Le code fait 6 caractères');
  try { if (!SO().uid) { if (!consentOk('social')) return; await socEnsure(null, true); }
    const r = await api(`/grp/${code}/join`, auth()); S.social.groups = [...(SO().groups || []).filter(g => g.code !== code), { code, n: r.n }]; save(); progT = 'amis'; SOCT = 'grp'; go('sports'); toast(`👥 Bienvenue dans « ${r.n} »`); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
async function grpLeave(code) { if (!confirm('Quitter ce groupe ?')) return; try { await api(`/grp/${code}/leave`, auth()); } catch (e) {} S.social.groups = SO().groups.filter(g => g.code !== code); delete GVIEW[code]; save(); render(); }
function grpInvite(code) {
  const url = `${location.origin}${location.pathname}?g=${code}`, t = `Rejoins mon groupe Bogatyr ! Code : ${code}`;
  if (navigator.share) navigator.share({ title: 'Bogatyr', text: t, url }).catch(() => {}); else copyTxt(t + ' ' + url, 'Invitation copiée : ' + code);
}
async function socDelete() {
  if (!confirm('Supprimer votre pseudo, vos groupes et votre place au classement sur le serveur ?')) return;
  try { if (S.myCoach) await api(`/coach/${S.myCoach.id}/leave`, auth()); await api('/me', auth(), 'DELETE'); } catch (e) {} delete S.social; delete S.myCoach; delete S.coach; save(); TOP = null; GVIEW = {}; render(); toast('Profil de classement supprimé');
}

// ---------- chiffrement du mode coach (clé contenue dans le code d’invitation, jamais envoyée au serveur) ----------
const CK = {};
async function coachKey(k) {
  if (CK[k]) return CK[k]; const enc = new TextEncoder(), base = await crypto.subtle.importKey('raw', enc.encode(k), 'PBKDF2', false, ['deriveKey']);
  return (CK[k] = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('apexfit-coach-v1'), iterations: 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
}
const CODE_RE = /^([A-Z2-9]{8})-([A-Z2-9]{20})$/;
const normCoach = c => { const s = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === 28 ? s.slice(0, 8) + '-' + s.slice(8) : s; };
async function cFetch(path, opt = {}, extra = {}) { return srv(path, { ...opt, headers: { 'X-Uid': SO().uid, 'X-Key': SO().key, ...extra, ...(opt.headers || {}) } }); }
async function cPut(path, obj, k, extra) { const r = await cFetch(path, { method: 'PUT', body: await seal(obj, await coachKey(k)) }, extra); const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.err || 'Erreur ' + r.status); return o; }
async function cGet(path, k, extra) { const r = await cFetch(path, {}, extra); if (r.status === 404) return null; if (!r.ok) throw new Error('Erreur ' + r.status); const o = await unseal(await r.arrayBuffer(), await coachKey(k)); o._t = +r.headers.get('X-Stamp') || 0; o._r = +r.headers.get('X-Read') || 0; return o; }

// ---------- côté client : rejoindre son coach ----------
const SHARE = [['sessions', '🏋️ Mes séances (date, durée, effort ressenti)', 1], ['prog', '📋 Mon programme et ma progression', 1], ['tests', '🧪 Mes tests de capacités', 1], ['pain', '🤕 Mes douleurs déclarées', 1], ['body', '⚖️ Mon poids et mes mensurations', 0], ['health', '🩺 Mes antécédents de santé', 0]];
function myCoachHtml() {
  const M = S.myCoach;
  if (!M) return `<div class="card"><b>🧑‍🏫 Vous avez un coach ?</b><p class="mu small">Entrez le code qu’il vous a donné. Vous choisirez ensuite ce que vous partagez.</p><div class="row" style="gap:8px"><input class="in" id="cJ" placeholder="XXXXXXXX-XXXXXXXXXXXXXXXXXXXX" autocapitalize="characters" style="flex:1;font-family:ui-monospace,monospace;font-size:13px"><button class="btn pri" onclick="coachJoinForm($('#cJ').value)">OK</button></div></div>`;
  return `<div class="card"><div class="row" style="justify-content:space-between"><b>🧑‍🏫 Coach : ${esc(M.n)}</b><span class="mu tiny">partagé ${M.sent ? new Date(M.sent).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'jamais'}</span></div>
    <div class="mu tiny" style="margin:4px 0 8px">Chiffré : seul votre coach peut lire ce que vous partagez.</div>
    ${SHARE.map(([k, l]) => `<label class="row tgl"><span style="flex:1" class="small">${l}</span><input type="checkbox" ${M.share[k] ? 'checked' : ''} onchange="S.myCoach.share['${k}']=this.checked;save();coachShare(1)"></label>`).join('')}
    <div class="grid2" style="margin-top:10px"><button class="btn" onclick="coachShare(1,1)">Partager maintenant</button><button class="btn ghost" onclick="coachQuit()">Quitter ce coach</button></div></div>`;
}
function coachJoinForm(code) {
  code = normCoach(code); if (!CODE_RE.test(code)) return toast('Code coach incomplet (8 + 20 caractères)');
  sheet(`<h2>🧑‍🏫 Rejoindre mon coach</h2><p class="mu small" style="line-height:1.5">Choisissez ce que votre coach pourra voir. Tout est <b>chiffré sur votre téléphone</b> : le serveur ne peut pas le lire. Vous pourrez changer d’avis ou quitter à tout moment.</p>
    ${SHARE.map(([k, l, d]) => `<label class="row tgl"><span style="flex:1" class="small">${l}</span><input type="checkbox" data-sh="${k}" ${d ? 'checked' : ''}></label>`).join('')}
    <label class="f" style="margin-top:8px">Nom affiché pour votre coach<input class="in" id="cNm" value="${esc(S.profile.prenom || '')}" maxlength="30"></label>
    <button class="btn pri w" style="margin-top:10px" onclick="coachJoin('${code}')">Rejoindre et partager</button>`);
}
async function coachJoin(code) {
  if (!consentOk('coach')) return; const [, id, k] = code.match(CODE_RE), share = {}; $$('[data-sh]').forEach(i => share[i.dataset.sh] = i.checked);
  try { if (!SO().uid) await socEnsure(null, true); const r = await api(`/coach/${id}/join`, auth());
    S.myCoach = { id, k, n: r.n, share, name: ($('#cNm') || {}).value.trim() || SO().pseudo }; save(); closeSheet(); await coachShare(1); render(); toast(`✅ Vous êtes suivi par ${r.n}`); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
function coachPayload() {
  const M = S.myCoach, sh = M.share, since = ymd(new Date(Date.now() - 70 * 864e5)), p = S.prog && PROGRAMS.find(x => x.id === S.prog.id), o = { v: 1, name: M.name, t: Date.now(), week: socStats() };
  if (sh.sessions) o.sessions = S.sessions.filter(s => s.date >= since && !(s.ext && s.ext.src === 'strava')).map(s => ({ d: s.date, sp: s.sport, n: s.nom, dur: s.dur, rpe: s.rpe, kg: Math.round(volKg(s)), feel: s.feel }));
  if (sh.prog && p) { const nx = nextProgSession(); o.prog = { id: p.id, nom: p.nom, done: nx ? nx.done : (S.prog.done || []).length, total: nx ? nx.total : 0, diff: diffOf(p.id) }; }
  if (sh.tests) o.tests = S.tests.slice(-3).map(t => ({ d: t.date, avg: t.avg, lvl: t.lvl, sc: t.sc }));
  if (sh.pain) o.pain = Object.entries(S.pain || {}).map(([z, p]) => ({ z: ZONES[z] || z, lvl: p.lvl, since: p.since }));
  if (sh.body) o.body = (S.body || []).filter(b => b.poids).slice(-8).map(b => ({ d: b.date, kg: b.poids, taille: b.taille_t }));
  if (sh.health && S.health && S.health.done) o.health = { items: (S.health.items || []).map(h => ({ zone: H_ZONES()[h.zone], type: H_TYPES[h.type][1], date: h.date, etat: H_STATUS[h.status], niveau: ['aucune', 'vigilance', 'prudence', 'zone protégée'][hLevel(h)] })), conds: Object.keys(S.health.conds || {}).filter(k => S.health.conds[k]).map(k => H_CONDS[k][1]) };
  return o;
}
let CSH_T = null;
async function coachShare(now, manual) {
  const M = S.myCoach; if (!M || !SRV()) return; clearTimeout(CSH_T);
  const go_ = async () => { try { await cPut(`/coach/${M.id}/data`, coachPayload(), M.k); M.sent = Date.now(); save(); if (manual) { toast('✅ Partagé avec votre coach'); render(); } } catch (e) { if (manual) toast('⚠️ ' + e.message, 4000); } };
  if (now) return go_(); CSH_T = setTimeout(go_, 30000);
}
async function coachQuit() { if (!confirm('Ne plus être suivi par ce coach ? Vos données partagées seront effacées du serveur.')) return; try { await api(`/coach/${S.myCoach.id}/leave`, auth()); } catch (e) {} delete S.myCoach; save(); render(); }
// message / programme envoyé par le coach
let CMSG = null;
async function coachMsgCheck() { const M = S.myCoach; if (!M || !SRV()) return; try { const m = await cGet(`/coach/${M.id}/msg`, M.k); if (m && m._t > (M.seen || 0)) { CMSG = m; if (route.v === 'home') render(); } } catch (e) {} }
function coachMsgCard() {
  const m = CMSG; if (!m || !S.myCoach) return ''; const p = m.pid && PROGRAMS.find(x => x.id === m.pid);
  return `<div class="card" style="border-color:rgba(129,140,248,.6)"><b>🧑‍🏫 ${esc(S.myCoach.n)} vous a écrit</b>${m.note ? `<p class="small" style="white-space:pre-wrap;line-height:1.5;margin:8px 0">${esc(m.note)}</p>` : ''}
    ${p ? `<div class="li" style="cursor:default"><span class="em">${p.ic}</span><span class="t"><b>Programme proposé : ${esc(p.nom)}</b><small>${p.sem} semaines · ${p.freq} séances/semaine${m.diff ? ' · difficulté ' + m.diff : ''}</small></span></div>` : ''}
    <div class="grid2" style="margin-top:8px">${p ? `<button class="btn pri" onclick="coachMsgSeen();${m.diff ? `S.diff=S.diff||{};S.diff['${p.id}']=${+m.diff};save();` : ''}openProg('${p.id}')">Voir le programme</button>` : ''}<button class="btn ${p ? 'ghost' : 'pri'}" style="${p ? '' : 'grid-column:1/-1'}" onclick="coachMsgSeen()">${p ? 'Plus tard' : 'Bien reçu 👍'}</button></div></div>`;
}
function coachMsgSeen() { if (!CMSG) return; S.myCoach.seen = CMSG._t; save(); api(`/coach/${S.myCoach.id}/msg`, auth()).catch(() => {}); CMSG = null; render(); }

// ---------- côté coach : tableau de bord ----------
let CDATA = {}, CLIST = null;
function vCoach() {
  const C = (S.coach || {}).space;
  let h = `<h1 class="vt">🧑‍🏫 Espace coach</h1>`;
  if (!SRV()) h += `<div class="card">Configurez d’abord le serveur (Profil › Notifications et sauvegarde en ligne).</div>`;
  else if (!C) h += `<div class="card"><b>Suivez vos clients dans Bogatyr</b><p class="mu small" style="line-height:1.5">Vous recevez un code à donner à vos clients. Chacun choisit ce qu’il partage (séances, tests, douleurs…), <b>chiffré de bout en bout</b> : seuls vous et lui pouvez le lire. Vous voyez qui s’entraîne, qui décroche, qui a mal, et vous leur envoyez un programme.</p>
    <label class="f">Nom affiché à vos clients<input class="in" id="coN" maxlength="20" value="${esc(SO().pseudo || S.profile.prenom || '')}" placeholder="Coach Marc"></label><button class="btn pri w" onclick="coachCreate()">Créer mon espace coach</button></div>`;
  else {
    const code = C.id + '-' + C.k;
    h += `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(C.n)}</b><button class="btn sm" onclick="coachInvite()">📨 Inviter un client</button></div><div class="mu tiny" style="margin-top:6px">Code client : <b style="font-family:ui-monospace,monospace;user-select:all;word-break:break-all">${code}</b></div><div class="mu tiny" style="margin-top:4px">⚠️ Ce code contient la clé de lecture : ne le donnez qu’à vos clients.</div></div>`;
    if (!CLIST) { h += '<div class="mu small" style="padding:12px">Chargement des clients…</div>'; setTimeout(coachLoad, 0); }
    else if (!CLIST.length) h += `<div class="card mu small">Aucun client pour l’instant. Donnez-leur votre code : ils l’entrent dans Progrès › Amis &amp; défis.</div>`;
    else {
      const rows = CLIST.map(c => ({ c, d: CDATA[c.id] })).sort((a, b) => coachAlert(b.d) - coachAlert(a.d));
      const act = rows.filter(r => r.d && r.d.week && r.d.week.s > 0).length;
      h += `<div class="grid3" style="margin:10px 0"><div class="card" style="text-align:center;margin:0"><b style="font-size:22px">${rows.length}</b><div class="mu tiny">clients</div></div><div class="card" style="text-align:center;margin:0"><b style="font-size:22px;color:var(--ac2)">${act}</b><div class="mu tiny">actifs cette semaine</div></div><div class="card" style="text-align:center;margin:0"><b style="font-size:22px;color:#f59e0b">${rows.filter(r => coachAlert(r.d) >= 2).length}</b><div class="mu tiny">à surveiller</div></div></div>`;
      h += rows.map(({ c, d }) => coachRow(c, d)).join('');
    }
    h += `<div class="mu tiny" style="text-align:center;margin:16px 0"><a onclick="CLIST=null;CDATA={};render()">Actualiser</a> · <a onclick="if(confirm('Fermer votre espace coach sur ce téléphone ? (vos clients restent inscrits)')){delete S.coach;save();render()}">Fermer l’espace sur ce téléphone</a></div>`;
  }
  $('#view').innerHTML = h;
}
function coachAlert(d) { if (!d) return 1; const last = (d.sessions || []).map(s => s.d).sort().at(-1), ds = last ? daysSince(last) : 99; return ((d.pain || []).some(p => p.lvl >= 4) ? 3 : 0) + (ds > 10 ? 2 : ds > 5 ? 1 : 0); }
function coachRow(c, d) {
  if (!d) return `<div class="li" style="cursor:default"><span class="em">⏳</span><span class="t"><b>Client</b><small>${c.t ? 'données illisibles (code changé ?)' : 'n’a encore rien partagé'}</small></span><button class="btn sm ghost" onclick="coachRemove('${c.id}')">${ic('trash')}</button></div>`;
  const S2 = d.sessions || [], last = S2.map(s => s.d).sort().at(-1), ds = last ? daysSince(last) : null, wk = d.week || {}, pain = (d.pain || []).filter(p => p.lvl >= 4);
  const four = S2.filter(s => daysSince(s.d) < 28).length / 4, col = ds == null ? 'var(--mu)' : ds > 10 ? '#f43f5e' : ds > 5 ? '#f59e0b' : '#4ade80';
  return `<button class="li" onclick="coachClient('${c.id}')"><span class="em" style="font-size:24px">${pain.length ? '🤕' : ds != null && ds <= 5 ? '💪' : '😴'}</span><span class="t"><b>${esc(d.name || 'Client')}</b>
    <small><span style="color:${col}">${ds == null ? 'aucune séance partagée' : ds === 0 ? 'séance aujourd’hui' : `dernière séance il y a ${ds} j`}</span> · ${wk.s || 0} cette semaine (moy. ${four.toFixed(1)})${d.prog ? ` · ${esc(d.prog.nom)} ${d.prog.done}/${d.prog.total}` : ''}${pain.length ? ` · <span style="color:#f43f5e">douleur ${pain.map(p => esc(p.z)).join(', ')}</span>` : ''}${c.mt ? ` · message ${c.mr ? 'lu ✓' : 'non lu'}` : ''}</small></span>${ic('right')}</button>`;
}
async function coachCreate() {
  const n = ($('#coN') || {}).value.trim(); if (n.length < 2) return toast('Indiquez un nom');
  if (!consentOk('social')) return;
  try { if (!SO().uid) await socEnsure(n, true); const r = await api('/coach', { ...auth(), name: n }); S.coach = { space: { id: r.id, k: [...crypto.getRandomValues(new Uint8Array(20))].map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(''), n } }; save(); CLIST = []; render(); coachInvite(); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
function coachInvite() {
  const C = S.coach.space, code = `${C.id}-${C.k}`, url = `${location.origin}${location.pathname}?coach=${code}`, t = `Votre coach ${C.n} vous invite sur Bogatyr. Code : ${code}`;
  if (navigator.share) navigator.share({ title: 'Bogatyr coach', text: t, url }).catch(() => {}); else copyTxt(t + '\n' + url, 'Invitation copiée');
}
async function coachLoad() {
  const C = S.coach.space;
  try { const r = await api(`/coach/${C.id}/list`, auth()); CLIST = r.list; render();
    await Promise.all(r.list.map(async c => { try { CDATA[c.id] = await cGet(`/coach/${C.id}/data`, C.k, { 'X-Member': c.id }); } catch (e) { CDATA[c.id] = null; } })); if (route.v === 'coach') render();
  } catch (e) { CLIST = []; toast('⚠️ ' + e.message, 4000); render(); }
}
function coachClient(id) {
  const d = CDATA[id]; if (!d) return; const T = d.tests || [], P = d.pain || [], B = d.body || [];
  sheet(`<h2>${esc(d.name || 'Client')}</h2><p class="mu tiny">Partagé le ${new Date(d._t || d.t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</p>
    ${d.prog ? `<div class="card"><b>📋 ${esc(d.prog.nom)}</b><div class="pbar" style="margin-top:8px"><i style="width:${d.prog.total ? d.prog.done / d.prog.total * 100 : 0}%"></i></div><div class="mu tiny" style="margin-top:4px">${d.prog.done}/${d.prog.total} séances${d.prog.diff ? ' · difficulté ' + d.prog.diff + '/5' : ''}</div></div>` : ''}
    ${P.length ? `<div class="card" style="border-color:rgba(244,63,94,.5)"><b>🤕 Douleurs</b>${P.map(p => `<div class="small">${esc(p.z)} : ${p.lvl}/10 depuis le ${fmtDate(p.since, { day: 'numeric', month: 'short' })}</div>`).join('')}</div>` : ''}
    ${d.health ? `<div class="card"><b>🩺 Santé</b>${d.health.items.map(h => `<div class="small">${esc(h.type)} · ${esc(h.zone)} · ${esc(h.date || '?')} · ${esc(h.etat)} → <b>${esc(h.niveau)}</b></div>`).join('') || '<div class="mu small">Aucun antécédent</div>'}${d.health.conds.length ? `<div class="small" style="margin-top:4px">Conditions : ${d.health.conds.map(esc).join(', ')}</div>` : ''}</div>` : ''}
    ${d.sessions ? `<h3 class="sec">Séances (10 dernières)</h3>${d.sessions.slice(-10).reverse().map(s => `<div class="row small" style="padding:6px 0;border-bottom:1px solid var(--line);gap:8px"><span style="width:64px" class="mu">${fmtDate(s.d, { day: 'numeric', month: 'short' })}</span><span style="flex:1">${esc(s.n || s.sp)}</span><span class="mu">${s.dur || '?'} min${s.rpe ? ' · effort ' + s.rpe + '/10' : ''}${s.kg ? ' · ' + s.kg.toLocaleString('fr-FR') + ' kg' : ''}</span></div>`).join('') || '<div class="mu small">Aucune</div>'}` : ''}
    ${T.length ? `<h3 class="sec">Tests</h3>${T.map(t => `<div class="small">${fmtDate(t.d, { day: 'numeric', month: 'short', year: 'numeric' })} : niveau ${NIV[t.lvl] || '?'}${t.avg ? ' · moyenne ' + (+t.avg).toFixed(1) + '/5' : ''}</div>`).join('')}` : ''}
    ${B.length ? `<h3 class="sec">Poids</h3><div class="small">${B.map(b => `${fmtDate(b.d, { day: 'numeric', month: 'short' })} : <b>${String(b.kg).replace('.', ',')} kg</b>`).join(' · ')}</div>` : ''}
    <div class="grid2" style="margin-top:14px"><button class="btn pri" onclick="coachSendForm('${id}')">📋 Programme / message</button><button class="btn ghost" onclick="coachRemove('${id}')">Retirer</button></div>`);
}
function coachSendForm(id) {
  const d = CDATA[id] || {};
  sheet(`<h2>Envoyer à ${esc(d.name || 'ce client')}</h2><label class="f">Programme (facultatif)<select class="in" id="csP"><option value="">— Aucun, juste un message —</option>${PROGRAMS.filter(p => p.seances || p.weeks).map(p => `<option value="${p.id}">${p.reh ? '🩹 ' : ''}${esc(p.nom)} (${p.sem} sem., ${NIV[p.niv] || ''})</option>`).join('')}</select></label>
    <label class="f">Difficulté<select class="in" id="csD"><option value="">Inchangée</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}">${n} ${['', '(très facile)', '(facile)', '(normale)', '(difficile)', '(très difficile)'][n]}</option>`).join('')}</select></label>
    <label class="f">Message<textarea class="in" id="csM" rows="4" maxlength="1000" placeholder="Ex. Super semaine ! On passe au programme force, 3 séances. Préviens-moi si le genou tire."></textarea></label>
    <button class="btn pri w" onclick="coachSend('${id}')">Envoyer (chiffré)</button>`);
}
async function coachSend(id) {
  const C = S.coach.space, o = { v: 1, pid: $('#csP').value || null, diff: +$('#csD').value || null, note: $('#csM').value.trim().slice(0, 1000), from: C.n };
  if (!o.pid && !o.note) return toast('Choisissez un programme ou écrivez un message');
  try { await cPut(`/coach/${C.id}/msg`, o, C.k, { 'X-Member': id }); closeSheet(); toast('✅ Envoyé'); CLIST = null; render(); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
async function coachRemove(id) { if (!confirm('Retirer ce client de votre espace ? Ses données partagées seront effacées.')) return; try { await api(`/coach/${S.coach.space.id}/leave`, { ...auth(), member: id }); } catch (e) {} closeSheet(); CLIST = null; render(); }

// ---------- section Profil : amis et coach ----------
function socialSection() {
  const O = SO();
  return `<div class="card row" style="gap:12px">${O.uid ? `<span style="font-size:26px">${O.av}</span><div style="flex:1"><b>${esc(O.pseudo)}</b><div class="mu tiny">${(O.groups || []).length} groupe(s)${O.pub ? ' · classement général' : ''}</div></div><button class="btn sm" onclick="progT='amis';go('sports')">Classements</button>` : `<span style="font-size:26px">🏆</span><div style="flex:1"><b>Classements entre amis</b><div class="mu tiny">Pseudo + chiffres d’entraînement, jamais votre santé</div></div><button class="btn sm pri" onclick="progT='amis';go('sports')">Rejoindre</button>`}</div>
    ${myCoachHtml()}
    <button class="li" onclick="go('coach')"><span class="em">🧑‍🏫</span><span class="t"><b>Je suis coach</b><small>${(S.coach || {}).space ? 'Ouvrir mon espace : ' + esc(S.coach.space.n) : 'Suivre mes clients et leur envoyer des programmes'}</small></span>${ic('right')}</button>`;
}
// liens d’invitation : ?g=CODE (groupe) et ?coach=CODE
function inviteLinks() {
  const q = new URLSearchParams(location.search), g = q.get('g'), c = q.get('coach'); if (!g && !c) return;
  history.replaceState(null, '', location.pathname);
  setTimeout(() => { if (g && confirm(`Rejoindre le groupe d’amis ${g.toUpperCase()} ?`)) grpJoin(g); if (c) coachJoinForm(c); }, 1200);
}

function copyTxt(t, ok) { try { navigator.clipboard.writeText(t).then(() => toast(ok, 3500), () => sheet(`<h2>Copiez ce texte</h2><textarea class="in" rows="4" readonly onclick="this.select()">${esc(t)}</textarea>`)); } catch (e) { sheet(`<h2>Copiez ce texte</h2><textarea class="in" rows="4" readonly>${esc(t)}</textarea>`); } }
