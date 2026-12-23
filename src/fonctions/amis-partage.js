// ===================== Amis, partage, coach, synchronisation =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// ---------- supersets / circuits ----------
// it.ss = true : l’exercice est enchaîné avec le suivant, sans repos ; le repos vient après le dernier du groupe
function grpOf(i) { let a = i, b = i; while (a > 0 && L.items[a - 1].ss) a--; while (L.items[b].ss && b + 1 < L.items.length) b++; return [a, b]; }
function svDb() {
  if (SV.db) return SV.db;
  return SV.db = new Promise((r, j) => { const q = indexedDB.open('apexfit-save', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); }).catch(e => { SV.db = null; throw e; });
}
async function svPut(k, v) { const d = await svDb(); return new Promise((r, j) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = r; t.onerror = () => j(t.error); }); }
async function svGet(k) { const d = await svDb(); return new Promise(r => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); }
async function svKeys() { const d = await svDb(); return new Promise(r => { const q = d.transaction('kv').objectStore('kv').getAllKeys(); q.onsuccess = () => r(q.result || []); q.onerror = () => r([]); }); }
async function svDel(k) { const d = await svDb(); return new Promise(r => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = r; t.onerror = r; }); }
async function svMirror() {
  try {
    const txt = JSON.stringify(S); await svPut('state', txt); SV.mirror = Date.now();
    const k = 'snap-' + today(); await svPut(k, txt); // une copie par jour, on garde les 10 dernières
    const snaps = (await svKeys()).filter(x => /^snap-/.test(x)).sort(); for (const old of snaps.slice(0, -10)) await svDel(old);
  } catch (e) { SV.err = SV.err || 'secours'; }
}
// ---------- le coach : analyse des 3 dernières séances du programme ----------
function coachDiff(pid) {
  const L0 = S.sessions.filter(s => s.prog === pid && s.items).slice(-3), d = diffOf(pid), why = [];
  if (!L0.length) return { dir: 0, n: 0, why: ['Fais 2 ou 3 séances : le coach pourra alors juger si le niveau te convient.'] };
  const plan = L0.reduce((a, s) => a + s.items.reduce((b, it) => b + it.sets.length, 0), 0), done = L0.reduce((a, s) => a + s.items.reduce((b, it) => b + it.sets.filter(z => z.done).length, 0), 0), comp = plan ? done / plan : 1;
  const rpe = L0.filter(s => s.rpe).map(s => +s.rpe), avgR = rpe.length ? rpe.reduce((a, b) => a + b, 0) / rpe.length : null;
  const feels = L0.flatMap(s => s.items.flatMap(it => it.sets.map(z => z.feel).filter(Boolean))), easy = feels.filter(x => x === 'f').length, hard = feels.filter(x => x === 'd').length;
  const pain = L0.filter(s => s.pain != null).map(s => s.pain), maxPain = pain.length ? Math.max(...pain) : null, R = readiness();
  let score = 0;
  if (comp < .75) { score -= 2; why.push(`Seulement ${Math.round(comp * 100)} % des séries réussies sur les ${L0.length} dernières séances.`); } else if (comp >= .95) { score += 1; why.push(`${Math.round(comp * 100)} % des séries réussies : tu termines tout.`); }
  if (avgR != null) { if (avgR >= 9) { score -= 2; why.push(`Ressenti moyen ${fr(avgR, 1)}/10 : c’est très dur à chaque fois.`); } else if (avgR <= 5.5) { score += 1; why.push(`Ressenti moyen ${fr(avgR, 1)}/10 : il reste de la marge.`); } else why.push(`Ressenti moyen ${fr(avgR, 1)}/10 : zone idéale (6 à 8).`); }
  if (feels.length >= 3) { if (easy / feels.length >= .5) { score += 1; why.push(`Séries notées « facile » ${easy} fois sur ${feels.length}.`); } if (hard / feels.length >= .4) { score -= 1; why.push(`Séries notées « à fond » ${hard} fois sur ${feels.length}.`); } }
  if (maxPain != null && maxPain > 5) { score -= 3; why.push(`Douleur jusqu’à ${maxPain}/10 : on protège la blessure.`); } else if (maxPain != null && maxPain <= 2 && pain.length >= 2) { score += 1; why.push('Aucune douleur notable : la zone tolère bien la charge.'); }
  if (R.score < 45) { score -= 1; why.push(`Forme du jour basse (${R.score}/100) : récupération à privilégier.`); }
  const dir = L0.length < 2 && Math.abs(score) < 3 ? 0 : score >= 3 ? 1 : score <= -2 ? -1 : 0;
  const ok = (dir > 0 && d >= 2) || (dir < 0 && d <= -2) ? 0 : dir;
  return { dir: ok, n: L0.length, comp, avgR, why, score };
}
function coachLine(pid) {
  const c = coachDiff(pid), d = diffOf(pid);
  return c.dir > 0 ? `🤖 Le coach conseille de <b>monter d’un cran</b> (vers « ${DIFF[d + 1][1]} ») : le programme semble trop facile.` : c.dir < 0 ? `🤖 Le coach conseille de <b>baisser d’un cran</b> (vers « ${DIFF[d - 1][1]} ») : le programme semble trop dur en ce moment.` : c.n < 2 ? '🤖 Le coach observe tes premières séances.' : '🤖 Le niveau te convient : garde ce réglage.';
}
function pushPlan() {
  const P = S.profile, R = S.remind, p = S.prog && PROGRAMS.find(x => x.id === S.prog.id);
  let st = null; if (R && R.days && R.days.length) { const m = (+R.time.split(':')[0]) * 60 + (+R.time.split(':')[1] || 0) - (+R.alert || 0); st = `${pad(Math.floor(((m + 1440) % 1440) / 60))}:${pad((m + 1440) % 60)}`; }
  // v17.9 rappels intelligents : seulement des dates (dernière séance, test à refaire), jamais le contenu des séances
  const SR = S.smartRem || {}, ls = (S.sessions || []).reduce((a, x) => x.date > a ? x.date : a, ''), lt = (S.tests || []).at(-1), td = lt && lt.date ? ymd(new Date(Date.parse(lt.date) + 90 * 864e5)) : null;
  return { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, md: S.mesOff ? 0 : mesDay(), mt: '07:30', sd: R && R.days ? R.days : null, st, ls: SR.ni === false ? null : ls || null, ni: SR.ni !== false, td: SR.td === false ? null : td, wb: SR.wb !== false }; // rien de personnel : ni nom, ni programme, ni santé
}
async function pushOn() {
  if (!SRV()) return toast('Indique d’abord l’adresse du serveur');
  if (!(await consentOk('push'))) return;
  if (!pushOk()) return toast(IOS ? 'Sur iPhone, installe d’abord l’appli sur l’écran d’accueil (Partager › Sur l’écran d’accueil), puis ouvre-la depuis l’icône.' : 'Ce navigateur ne gère pas les notifications', 6000);
  try {
    if (await Notification.requestPermission() !== 'granted') return toast('Notifications refusées : autorise-les dans les réglages du téléphone', 5000);
    const reg = await navigator.serviceWorker.ready, { key } = await (await srv('/vapid')).json();
    let sub = await reg.pushManager.getSubscription(); if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(key) });
    S.pushId = S.pushId || rid(24); await pushSend(sub); S.pushOn = 1; save(); render();
    await srv('/test/' + S.pushId, { method: 'POST' }); toast('🔔 Notifications activées : une notification de test arrive', 4000);
  } catch (e) { toast('⚠️ ' + e.message, 5000); }
}
async function pushSend(sub) {
  sub = sub || await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (!sub) throw new Error('Abonnement perdu : réactive les notifications');
  await srv('/sub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: S.pushId, sub: sub.toJSON(), plan: pushPlan() }) });
  try { const c = await caches.open('apexfit-cfg'); await c.put('cfg', new Response(JSON.stringify({ srv: SRV() + '/api', id: S.pushId }))); } catch (e) {}
  S.pushPlan = JSON.stringify(pushPlan());
}
async function pushOff() {
  let ok = true; try { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {}
  try { if (S.pushId) await srv('/sub/' + S.pushId, { method: 'DELETE' }); } catch (e) { ok = false; }
  S.pushOn = 0; save(); render(); toast(ok ? 'Notifications désactivées' : 'Notifications coupées sur ce téléphone. Le serveur n’a pas répondu : pour effacer l’adresse, refais-le depuis Moi › Données › Confidentialité et accords.', ok ? 2200 : 5000);
}
// renvoie le planning au serveur quand les rappels changent (jour de pesée, jours de séance…)
function pushRefresh() { if (S.pushOn && SRV() && S.pushPlan !== JSON.stringify(pushPlan())) pushSend().catch(() => {}); }
async function syncKeys(code) {
  const c = normCode(code), enc = new TextEncoder(), h = await crypto.subtle.digest('SHA-256', enc.encode('apexfit-id:' + c));
  const base = await crypto.subtle.importKey('raw', enc.encode(c), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('apexfit-sync-v1'), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return { sid: [...new Uint8Array(h)].slice(0, 20).map(b => b.toString(16).padStart(2, '0')).join(''), key };
}
async function syncTracks() {
  const out = []; for (const x of [...(S.sessions || [])].filter(x => x.trk).sort((a, b) => (b.ts || 0) - (a.ts || 0))) { try { const P = await idbGet('trk_' + x.id); if (P && P.length) out.push(['trk_' + x.id, trkSlim(P)]); } catch (e) {} }
  return out;
}
async function syncKey() { if (!SYNC.k || SYNC.k.code !== S.syncCode) SYNC.k = Object.assign(await syncKeys(S.syncCode), { code: S.syncCode }); return SYNC.k; }
async function syncUp(manual) {
  if (!S.syncCode || !SRV() || SYNC.busy) return; SYNC.busy = true;
  try {
    const { sid, key } = await syncKey(), o = JSON.parse(JSON.stringify(S)); delete o.syncCode; // le code ne voyage jamais
    let body = null, trk = await syncTracks(); /* tracés GPS inclus (les plus récents d'abord) ; s'il y en a trop, on garde ce qui tient */
    for (let n = trk.length; ; n = Math.floor(n / 2)) { o._trk = Object.fromEntries(trk.slice(0, n)); body = await seal(o, key); if (body.byteLength <= SYNC_MAX || !n) break; }
    SYNC.nTrk = Object.keys(o._trk).length; SYNC.allTrk = trk.length;
    const r = await srv('/sync/' + sid, { method: 'PUT', headers: { 'X-Stamp': String(S._ts || Date.now()), 'X-Dev': devId() }, body });
    if (r.status === 429) { if (manual) toast('Patiente 30 secondes entre deux envois'); return; }
    S.syncAt = Date.now(); S.syncT = S._ts; localStorage.setItem(KEY, JSON.stringify(S)); if (manual) { toast('☁️ Sauvegarde en ligne à jour'); render(); }
  } catch (e) { if (manual) toast('⚠️ ' + e.message, 5000); } finally { SYNC.busy = false; }
}
// envoi automatique, regroupé : au plus une fois toutes les 30 minutes, et après chaque séance enregistrée
function syncSoon(now) { if (!S.syncCode || !SRV()) return; clearTimeout(SYNC.t); SYNC.t = setTimeout(syncUp, now ? 2000 : Math.max(5000, 18e5 - (Date.now() - (S.syncAt || 0)))); }
async function syncCheck() {
  if (!S.syncCode || !SRV() || !navigator.onLine) return;
  try { const { sid } = await syncKey(), m = await (await srv('/sync/' + sid + '?meta')).json();
    if (m.t && m.dev && m.dev !== devId() && m.t > (S.syncT || 0) && m.t > (S._ts || 0) - 1000) { SYNC.newer = m; if (route.v === 'home') render(); }
  } catch (e) {}
}
async function syncDown(code) {
  code = code || S.syncCode; if (!normCode(code) || normCode(code).length < 20) return toast('Code incomplet (20 caractères)');
  try {
    const { sid, key } = await syncKeys(code), r = await srv('/sync/' + sid); if (r.status === 404) return toast('Aucune sauvegarde pour ce code (vérifie l’adresse du serveur et le code)', 5000);
    let o; try { o = await unseal(await r.arrayBuffer(), key); } catch (e) { return toast('Code incorrect : impossible de déchiffrer'); }
    if (!o || o.v !== 3) return toast('Sauvegarde illisible');
    if (S.sessions.length && !await ask(`Remplacer les données de ce téléphone (${S.sessions.length} séances) par la sauvegarde en ligne (${(o.sessions || []).length} séances, ${fmtDate(new Date(+r.headers.get('X-Stamp') || Date.now()).toISOString().slice(0, 10), { day: 'numeric', month: 'long' })}) ?`)) return;
    try { await svPut('avant-restauration', JSON.stringify(S)); } catch (e) {}
    const keep = { server: S.server, devId: devId(), pushId: S.pushId, pushOn: S.pushOn };
    const trk = o._trk || {}; delete o._trk; for (const [k, v] of Object.entries(trk)) { try { await idbPut(k, v); } catch (e) {} }
    S = migrate(Object.assign(blank(), o, keep, { syncCode: normCode(code).match(/.{5}/g).join('-'), syncT: +r.headers.get('X-Stamp') || Date.now() })); progReinstall(); SYNC.newer = null; saveNow(); try { myExoSync(); } catch (e) {} closeSheet(); render();
    toast(`☁️ Données récupérées ✅ · ${Object.keys(trk).length} tracés GPS (les photos restent sur l’ancien téléphone)`, 5000);
  } catch (e) { toast('⚠️ ' + e.message, 5000); }
}
function syncNewerCard() {
  const m = SYNC.newer; if (!m) return '';
  return `<div class="card" style="border-color:rgba(56,189,248,.55)"><b>☁️ Version plus récente sur un autre appareil</b><div class="mu small">Enregistrée le ${new Date(m.t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.</div>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="syncDown()">Récupérer</button><button class="btn ghost" onclick="SYNC.newer=null;S.syncT=${m.t};save();render()">Garder ce téléphone</button></div></div>`;
}
async function syncCreate() {
  if (!SRV()) return toast('Indique d’abord l’adresse du serveur');
  if (!(await consentOk('sync'))) return;
  const c = newCode(); S.syncCode = c; save();
  sheet(`<h2>🔐 Ton code secret</h2><p class="small" style="line-height:1.5">Ce code chiffre tes données <b>sur le téléphone</b> avant l’envoi : le serveur ne reçoit que des données illisibles. <b>Note-le</b> (gestionnaire de mots de passe, papier) : sans lui, personne, pas même toi, ne pourra les récupérer.</p>
    <div class="card" style="text-align:center;font:800 20px ui-monospace,monospace;letter-spacing:.06em;user-select:all">${c}</div>
    <div class="grid2"><button class="btn" onclick="navigator.clipboard&&navigator.clipboard.writeText('${c}').then(()=>toast('Code copié'))">📋 Copier</button><button class="btn pri" onclick="closeSheet();syncUp(true)">C’est noté, envoyer</button></div>`);
}
function syncRestoreForm() { sheet(`<h2>⬇️ Récupérer mes données</h2><p class="mu small">Entre le code secret affiché sur ton ancien téléphone.</p><label class="f">Code<input class="in" id="syC" placeholder="XXXXX-XXXXX-XXXXX-XXXXX" autocapitalize="characters" autocorrect="off" spellcheck="false" style="font-family:ui-monospace,monospace"></label><button class="btn pri w" style="margin-top:10px" onclick="syncDown($('#syC').value)">Récupérer</button>`); }
function isoWeek(d = new Date()) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7); return `${y}-W${String(w).padStart(2, '0')}`; }
function socStats() {
  const m0 = ymd(monday(new Date())), W = S.sessions.filter(s => s.date >= m0 && !(s.ext && s.ext.src === 'strava')); // règles Strava : ses données ne sont pas montrées aux autres
  // règle Strava : rien de calculé à partir de ses activités n'est montré aux autres (xp, série, rang aussi)
  const all = S.sessions; S.sessions = all.filter(s => !(s.ext && s.ext.src === 'strava'));
  try { return { w: isoWeek(), s: W.length, m: Math.round(W.reduce((a, s) => a + Math.min(+s.dur || 0, 180), 0)), xp: xpTotal(), rk: rankOf().i, str: streak(), b: (S.badges || []).length, ...(typeof monthStats === 'function' ? monthStats() : {}) }; } finally { S.sessions = all; }
}
async function api(path, body, method = 'POST') {
  const r = await srv(path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const o = await r.json().catch(() => ({})); if (!r.ok || o.ok === false) throw new Error(o.err || 'Erreur ' + r.status); return o;
}
async function socEnsure(pseudo, quiet) {
  if (!SRV()) throw new Error('Aucun serveur configuré (Moi › Notifications et rappels)');
  S.social = S.social || {}; const O = S.social; if (!O.uid) { O.uid = rid(24); O.key = rid(40); }
  O.pseudo = pseudo || O.pseudo || (S.profile.prenom || 'Sportif'); O.av = O.av || '💪';
  const r = await api('/me', { ...auth(), pseudo: O.pseudo, av: O.av, pub: !!O.pub, find: !!O.find, feed: !!O.feed, st: socStats() }); O.groupsSrv = r.groups; O.rqN = r.rq || 0; O.pushedAt = Date.now(); O.pushedSt = JSON.stringify(socStats()); save(); if (!quiet) render(); return O;
}
function socSoon(now) { if (!SO().uid || !SRV()) return; if (typeof chSoon === 'function') chSoon(); clearTimeout(SOC_T); SOC_T = setTimeout(() => { if (JSON.stringify(socStats()) !== SO().pushedSt) socEnsure(null, true).catch(() => {}); }, now ? 1500 : 60000); }
function amisHtml() {
  const O = SO();
  if (!SRV()) return `<div class="card"><b>🏆 Classements entre amis</b><p class="mu small">Ils passent par le serveur Bogatyr. Indique son adresse dans Moi › Notifications et rappels.</p></div>`;
  if (!O.uid) return `<div class="card"><b>🏆 Crée ton profil d’amis</b><p class="mu small" style="line-height:1.5">Obligatoire pour ajouter des amis, voir leur fil et participer aux défis : chacun a son propre profil, et personne ne devient ton ami sans que tu acceptes. Compare ta <b>régularité</b> de la semaine et ta progression. Seuls un pseudo et des chiffres d’entraînement sont partagés : jamais ta santé, ton poids ou ton nom.</p>${socForm()}</div>`;
  let h = `<div class="card row" style="gap:12px"><span style="font-size:30px">${O.av}</span><div style="flex:1"><b>${esc(O.pseudo)}</b><div class="mu tiny">${O.pub ? 'Visible dans le classement général' : 'Visible par tes amis et tes groupes'}</div></div><button class="btn sm" onclick="socEdit()">Modifier</button></div>
    <div class="seg" style="margin-top:6px"><button class="${SOCT === 'fil' ? 'on' : ''}" onclick="SOCT='fil';render()">Fil d’amis</button><button class="${SOCT === 'grp' ? 'on' : ''}" onclick="SOCT='grp';render()">Groupes</button><button class="${SOCT === 'defis' ? 'on' : ''}" onclick="SOCT='defis';render()">Défis</button><button class="${SOCT === 'top' ? 'on' : ''}" onclick="SOCT='top';render()">Général</button></div>`;
  if (SOCT === 'fil') return h + filHtml();
  if (SOCT === 'defis') return h + chHtml();
  if (SOCT === 'grp') {
    const G = O.groups || [];
    h += G.map(g => { const v = GVIEW[g.code], tb = GTAB[g.code] || 'mois'; return `<div class="card"><div class="row" style="justify-content:space-between"><b>👥 ${esc(g.n)}</b><span class="mu tiny">code <b style="font-family:ui-monospace,monospace;letter-spacing:.08em">${g.code}</b></span></div>
      <div class="seg" style="margin:8px 0"><button class="${tb === 'mois' ? 'on' : ''}" onclick="GTAB['${g.code}']='mois';render()">🏆 Défi du mois</button><button class="${tb === 'sem' ? 'on' : ''}" onclick="GTAB['${g.code}']='sem';render()">📅 Semaine</button></div>
      ${tb === 'mois' ? defiHead() : ''}${v ? (tb === 'mois' ? defiBoard(v.rows) : boardHtml(v.rows, 'week')) : `<div class="mu small" style="padding:10px 0">Chargement…</div>`}
      <div class="grid2" style="margin-top:8px"><button class="btn sm" onclick="grpInvite('${g.code}')">📨 Inviter</button><button class="btn sm ghost" onclick="grpLeave('${g.code}')">Quitter</button></div></div>`; }).join('');
    h += `<div class="card"><b>${G.length ? 'Un autre groupe' : 'Crée ton premier groupe'}</b><div class="row" style="gap:8px;margin-top:8px"><input class="in" id="gN" placeholder="Nom du groupe (ex. Les potes)" maxlength="20" style="flex:1"><button class="btn pri" onclick="grpCreate()">Créer</button></div>
      <div class="row" style="gap:8px;margin-top:8px"><input class="in" id="gC" placeholder="Code reçu (6 caractères)" maxlength="6" autocapitalize="characters" style="flex:1;font-family:ui-monospace,monospace;letter-spacing:.1em"><button class="btn" onclick="grpJoin($('#gC').value)">Rejoindre</button></div></div>`;
    setTimeout(() => G.forEach(g => grpLoad(g.code)), 0);
  } else {
    h += `<p class="mu tiny" style="line-height:1.5;margin:6px 2px">Cette semaine : la <b>régularité</b> compte (au-delà de 6 séances ou 6 h, plus de points : on ne récompense pas le surentraînement). Mis à jour toutes les 15 minutes.</p>`;
    if (!O.pub) h += `<div class="card small">Tu n’apparais pas dans le classement général. <a onclick="socEdit()">Y participer</a></div>`;
    h += TOP ? `${TOP.month ? `<div class="card">${defiHead()}${defiBoard(TOP.month, O.pseudo)}</div>` : ''}<div class="card"><b>📅 Cette semaine</b>${boardHtml(TOP.week, 'week', O.pseudo)}</div><div class="card"><b>⭐ Expérience totale</b>${boardHtml(TOP.xp, 'xp', O.pseudo)}</div><div class="mu tiny" style="text-align:center">${TOP.n || 0} participants</div>` : '<div class="mu small" style="padding:12px">Chargement…</div>';
    if (!TOP) setTimeout(topLoad, 0);
  }
  return h + `<div class="mu tiny" style="text-align:center;margin:14px 0"><a onclick="socDelete()">Supprimer mon profil de classement</a></div>`;
}
function boardHtml(rows, mode, mePseudo) {
  rows = [...(rows || [])]; if (!rows.length) return '<div class="mu small" style="padding:8px 0">Personne pour l’instant : invite tes amis !</div>';
  if (mode === 'week') rows.sort((a, b) => (Math.min(b.s, 6) * 100 + Math.min(b.m, 360) / 3) - (Math.min(a.s, 6) * 100 + Math.min(a.m, 360) / 3)); else rows.sort((a, b) => b.xp - a.xp);
  return rows.map((r, i) => { const me = r.me || (mePseudo && r.p === mePseudo && mode !== 'grp'); return `<div class="lb ${me ? 'me' : ''}"><span class="lb-n">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="lb-a">${r.a || '💪'}</span><span class="lb-p"><b>${esc(r.p)}${r.id && !me && r.id !== SO().uid ? `<button class="lb-rep" onclick="event.stopPropagation();socReport('${esc(r.id)}','${esc(r.p).replace(/'/g, '')}')" aria-label="Signaler ce pseudo" title="Signaler ce pseudo">⚑</button>` : ''}</b><small>${RANKS[r.rk] ? RANKS[r.rk].ic + ' ' + RANKS[r.rk].n : ''}${r.str > 1 ? ' · 🔥 ' + r.str + ' j' : ''}</small></span>
    <span class="lb-v">${mode === 'week' ? `<b>${r.s}</b> séance${r.s > 1 ? 's' : ''}<small>${Math.round(r.m / 60 * 10) / 10} h</small>` : `<b>${r.xp.toLocaleString('fr-FR')}</b> XP<small>${r.b || 0} succès</small>`}</span></div>`; }).join('');
}
function socForm() {
  const O = SO();
  return `<label class="f" style="margin-top:8px">Pseudo (2 à 20 caractères, évite ton nom complet)<input class="in" id="soP" maxlength="20" value="${esc(O.pseudo || '')}"></label>
    <label class="f">Avatar</label><div class="chips" style="flex-wrap:wrap">${AVATARS.map(a => `<button class="chip ${O.av === a || (!O.av && a === '💪') ? 'on' : ''}" style="font-size:20px" onclick="$$('[data-av]').forEach(b=>b.classList.remove('on'));this.classList.add('on')" data-av="${a}">${a}</button>`).join('')}</div>
    <label class="row tgl" style="margin-top:8px"><span style="flex:1">Apparaître aussi dans le classement général</span><input type="checkbox" id="soPub" ${O.pub ? 'checked' : ''}></label>
    <button class="btn pri w" style="margin-top:10px" onclick="socSave()">Enregistrer</button>`;
}
function socEdit() { sheet(`<h2>🏆 Mon profil de classement</h2>${socForm()}`); }
async function socSave() {
  const p = ($('#soP') || {}).value || ''; if (p.trim().length < 2) return toast('Pseudo trop court');
  if (!(await consentOk('social'))) return;
  S.social = S.social || {}; S.social.av = ($('[data-av].on') || {}).dataset?.av || '💪'; S.social.pub = !!($('#soPub') || {}).checked;
  try { await socEnsure(p.trim()); closeSheet(); TOP = null; toast('✅ Profil enregistré'); render(); if (S.pendingAmi) { const a = S.pendingAmi; delete S.pendingAmi; save(); amiFromLink(a); } } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
async function grpLoad(code) { try { const v = await api(`/grp/${code}/view`, auth()); GVIEW[code] = v; const g = (SO().groups || []).find(x => x.code === code); if (g) g.n = v.n; if (route.v === 'sports') render(); } catch (e) { GVIEW[code] = { rows: [] }; if (/introuvable|partie/.test(e.message)) { S.social.groups = SO().groups.filter(g => g.code !== code); save(); } } }
async function topLoad() { try { TOP = await api('/top', null, 'GET'); } catch (e) { TOP = { week: [], xp: [], n: 0 }; } if (route.v === 'sports') render(); }
async function grpCreate() {
  const n = ($('#gN') || {}).value || ''; try { const o = SO().uid ? SO() : await socEnsure();
    const r = await api('/grp', { ...auth(), name: n.trim() || 'Mes amis' }); o.groups = [...(o.groups || []), { code: r.code, n: n.trim() || 'Mes amis' }]; save(); render(); grpInvite(r.code); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
async function grpJoin(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 6) return toast('Le code fait 6 caractères');
  try { if (!SO().uid) { if (!(await consentOk('social'))) return; await socEnsure(null, true); }
    const r = await api(`/grp/${code}/join`, auth()); S.social.groups = [...(SO().groups || []).filter(g => g.code !== code), { code, n: r.n }]; save(); progT = 'amis'; SOCT = 'grp'; go('sports'); toast(`👥 Bienvenue dans « ${r.n} »`); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
async function grpLeave(code) { if (!await ask('Quitter ce groupe ?')) return; try { await api(`/grp/${code}/leave`, auth()); } catch (e) {} S.social.groups = SO().groups.filter(g => g.code !== code); delete GVIEW[code]; save(); render(); }
function grpInvite(code) {
  const url = `${location.origin}${location.pathname}?g=${code}`, t = `Rejoins mon groupe Bogatyr ! Code : ${code}`;
  if (navigator.share) navigator.share({ title: 'Bogatyr', text: t, url }).catch(() => {}); else copyTxt(t + ' ' + url, 'Invitation copiée : ' + code);
}
async function socDelete() {
  if (!await ask('Supprimer ton pseudo, tes groupes et ta place au classement sur le serveur ?')) return;
  try { if (S.myCoach) await api(`/coach/${S.myCoach.id}/leave`, auth()).catch(e => { if (!/introuvable|inconnu|40[34]/i.test(e.message || '')) throw e; }); await api('/me', { ...auth(), coach: (S.myCoach || {}).id }, 'DELETE'); }
  catch (e) { if (!/non autorisé/i.test(e.message || '')) return toast('⚠️ Rien n’a été effacé : ' + cErr(e) + '. Réessaie quand tu as du réseau.', 5000); }
  delete S.social; delete S.myCoach; delete S.coach; save(); TOP = null; GVIEW = {}; render(); toast('Profil de classement supprimé');
}
async function coachKey(k) {
  if (CK[k]) return CK[k]; const enc = new TextEncoder(), base = await crypto.subtle.importKey('raw', enc.encode(k), 'PBKDF2', false, ['deriveKey']);
  return (CK[k] = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('apexfit-coach-v1'), iterations: 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
}
// données reçues d'un autre téléphone (client ou coach) : chiffres forcés en nombres, dates vérifiées (pas d'HTML injecté)
function cSan(o) {
  if (!o || typeof o !== 'object') return o; const N = v => (isFinite(+v) ? +v : 0), D = v => (/^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : '');
  if (o.week) o.week = { ...o.week, s: N(o.week.s) }; if (o.prog) o.prog = { ...o.prog, done: N(o.prog.done), total: N(o.prog.total), diff: o.prog.diff == null ? null : N(o.prog.diff) };
  if (Array.isArray(o.pain)) o.pain = o.pain.map(p => ({ ...p, lvl: N(p.lvl), since: D(p.since) }));
  if (Array.isArray(o.sessions)) o.sessions = o.sessions.map(x => ({ ...x, d: D(x.d), dur: x.dur == null ? null : N(x.dur), rpe: x.rpe == null ? null : N(x.rpe) }));
  if (Array.isArray(o.body)) o.body = o.body.map(b => { const x = { d: D(b.d), kg: N(b.kg) }; Object.keys(MES).forEach(k => { if (b[k] != null) x[k] = N(b[k]); }); return x; });
  if ('sh' in o) o.sh = (Array.isArray(o.sh) ? o.sh : []).filter(k => SHARE.some(x => x[0] === k));
  if (o.prof) o.prof = { lvl: N(o.prof.lvl), jours: N(o.prof.jours), start: String(o.prof.start || '').slice(0, 80), obj: String(o.prof.obj || '').slice(0, 20), mat: (Array.isArray(o.prof.mat) ? o.prof.mat : []).slice(0, 10).map(m => String(m).slice(0, 20)) };
  if ('start' in o) o.start = D(o.start); if ('edit' in o) o.edit = o.edit ? 1 : 0; if ('diff' in o) o.diff = o.diff == null ? null : N(o.diff);
  return o;
}
async function cFetch(path, opt = {}, extra = {}) { return srv(path, { ...opt, headers: { 'X-Uid': SO().uid, 'X-Key': SO().key, ...extra, ...(opt.headers || {}) } }); }
async function cPut(path, obj, k, extra) { const r = await cFetch(path, { method: 'PUT', body: await seal(obj, await coachKey(k)) }, extra); const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.err || 'Erreur ' + r.status); return o; }
async function cGet(path, k, extra) { const r = await cFetch(path, {}, extra); if (r.status === 404) return null; if (!r.ok) throw new Error('Erreur ' + r.status); const o = await unseal(await r.arrayBuffer(), await coachKey(k)); cSan(o); o._t = +r.headers.get('X-Stamp') || 0; o._r = +r.headers.get('X-Read') || 0; o._rc = +r.headers.get('X-Recv') || 0; o._st = r.headers.get('X-State') || ''; return o; }
// en tête de Suivi › Amis : l’envoi du coach + l’état de la vérification (avec Réessayer)
function coachInbox() {
  const M = S.myCoach; if (!M) return '';
  if (!M.chk || Date.now() - M.chk > 20000) setTimeout(() => coachMsgCheck(), 0);
  const chk = M.chkErr ? `<div class="card row" style="gap:8px;border-color:rgba(244,63,94,.5)"><span class="small" style="flex:1">⚠️ Impossible de vérifier les envois de ton coach (${esc(M.chkErr)}).</span><button class="btn sm" onclick="coachMsgCheck(1)">Réessayer</button></div>`
    : `<div class="mu tiny" style="margin:-4px 0 8px 4px"><span id="cChk">${coachChkTxt()}</span> · <a onclick="coachMsgCheck(1)">vérifier</a></div>`;
  return coachMsgCard('amis') + chk;
}
function coachToggle(k, on) {
  S.myCoach.share[k] = on; save(); coachShare(1); const l = (SHARE.find(x => x[0] === k) || [])[1] || k;
  toast(on ? `✅ Ton coach verra : ${l.replace(/^\S+ /, '').toLowerCase()}` : `🔒 Ton coach ne voit plus : ${l.replace(/^\S+ /, '').toLowerCase()}. C’est retiré de ce qu’il reçoit ; rien n’est effacé sur ton téléphone.`, 4500);
}
function myCoachHtml() {
  const M = S.myCoach;
  if (!M) return `<div class="card"><b>🧑‍🏫 Tu as un coach ?</b><p class="mu small">Entre le code qu’il t’a donné. Tu choisiras ensuite ce que tu partages.</p><div class="row" style="gap:8px"><input class="in" id="cJ" placeholder="XXXXXXXX-XXXXXXXXXXXXXXXXXXXX" autocapitalize="characters" style="flex:1;font-family:ui-monospace,monospace;font-size:13px"><button class="btn pri" onclick="coachJoinForm($('#cJ').value)">OK</button></div></div>`;
  return `${M.gone ? `<div class="tip" style="border-color:rgba(244,63,94,.6)">⚠️ Ton coach a changé son code ou fermé son espace : tes données ne lui arrivent plus. Demande-lui son nouveau code, puis quitte ce coach et entre le nouveau.</div>` : ''}<div class="card"><div class="row" style="justify-content:space-between"><b>🧑‍🏫 Coach : ${esc(M.n)}</b><span class="mu tiny">partagé ${M.sent ? new Date(M.sent).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'jamais'}</span></div>
    <div class="mu tiny" style="margin:4px 0 8px">Chiffré : seul ton coach peut lire ce que tu partages.</div>
    ${SHARE.map(([k, l]) => `<label class="row tgl"><span style="flex:1" class="small">${l}${k === 'prog' && M.prof ? '<br><span class="mu tiny">avec ton niveau, ton objectif et ton matériel</span>' : ''}</span><input type="checkbox" ${M.share[k] ? 'checked' : ''} onchange="coachToggle('${k}',this.checked)"></label>`).join('')}
    ${M.share.prog && M.prof == null ? `<div class="tip" style="margin-top:8px">Nouveau : avec ton programme, tu peux aussi montrer ton niveau, ton objectif et ton matériel à ton coach.<div class="row" style="gap:8px;margin-top:6px"><button class="btn sm pri" onclick="S.myCoach.prof=true;save();coachShare(1,1)">Partager aussi</button><button class="btn sm ghost" onclick="S.myCoach.prof=false;save();render()">Non merci</button></div></div>` : ''}
    <div class="grid2" style="margin-top:10px"><button class="btn" onclick="coachShare(1,1)">Partager maintenant</button><button class="btn ghost" onclick="coachQuit()">Quitter ce coach</button></div></div>`;
}
function coachJoinForm(code) {
  code = normCoach(code); if (!CODE_RE.test(code)) return toast('Code coach incomplet (8 + 20 caractères)');
  const [, cid0] = code.match(CODE_RE);
  setTimeout(async () => { const z = $('#cjN'); if (!z) return; try { const r = await srv(`/coach/${cid0}/info`, { method: "GET" }).then(x => x.json()); z.innerHTML = r.ok ? `Tu vas partager avec <b>${esc(r.n)}</b>.` : `⚠️ ${esc(r.err || 'Code coach inconnu')} : vérifie le code avec ton coach.`; if (!r.ok) { const bt = $('#cjGo'); if (bt) bt.disabled = true; } } catch (e) { z.textContent = 'Nom du coach indisponible (pas de connexion).'; } }, 0);
  sheet(`<h2>🧑‍🏫 Rejoindre mon coach</h2><div class="card small" id="cjN" style="margin:6px 0 10px">Recherche du coach…</div><p class="mu small" style="line-height:1.5">Choisis ce que ton coach pourra voir. Tout est <b>chiffré sur ton téléphone</b> : le serveur ne peut pas le lire. Tu pourras changer d’avis ou quitter à tout moment.</p>
    ${SHARE.map(([k, l, d]) => `<label class="row tgl"><span style="flex:1" class="small">${l}${k === 'prog' ? '<br><span class="mu tiny">avec ton niveau, ton objectif et ton matériel</span>' : ''}</span><input type="checkbox" data-sh="${k}" ${d ? 'checked' : ''}></label>`).join('')}
    <label class="f" style="margin-top:8px">Nom affiché pour ton coach<input class="in" id="cNm" value="${esc(S.profile.prenom || '')}" maxlength="30"></label>
    <button class="btn pri w" id="cjGo" style="margin-top:10px" onclick="coachJoin('${code}')">Rejoindre et partager</button>`);
}
async function coachJoin(code) {
  if (!(await consentOk('coach'))) return; const [, id, k] = code.match(CODE_RE), share = {}; $$('[data-sh]').forEach(i => share[i.dataset.sh] = i.checked);
  try { if (!SO().uid) await socEnsure(null, true); const r = await api(`/coach/${id}/join`, auth());
    S.myCoach = { id, k, n: r.n, share, prof: !!share.prog, name: ($('#cNm') || {}).value.trim() || SO().pseudo }; save(); closeSheet(); await coachShare(1); render(); toast(`✅ Tu es suivi par ${r.n}`); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
function coachPayload() {
  const M = S.myCoach, sh = M.share, since = ymd(new Date(Date.now() - 182 * 864e5)), p = S.prog && PROGRAMS.find(x => x.id === S.prog.id), o = { v: 1, name: M.name, t: Date.now(), week: socStats(), sh: SHARE.map(x => x[0]).filter(k => sh[k]) };
  if (sh.sessions) o.sessions = S.sessions.filter(s => s.date >= since && !(s.ext && s.ext.src === 'strava')).slice(-200).map(s => ({ d: s.date, sp: s.sport, n: s.nom, dur: s.dur, rpe: s.rpe, kg: Math.round(volKg(s)), feel: s.feel }));
  if (sh.prog && p) { const nx = nextProgSession(); o.prog = { id: p.id, nom: p.nom, done: nx ? nx.done : (S.prog.done || []).length, total: nx ? nx.total : 0, diff: diffOf(p.id) }; }
  if (sh.prog && M.prof) { const P = S.profile || {}; o.prof = { lvl: userLvl(), start: (STARTS[P.start] || [])[1] || '', obj: P.obj || '', mat: P.mat || ['aucun'], jours: +P.jours || 0 }; }
  if (sh.tests) o.tests = S.tests.slice(-10).map(t => ({ d: t.date, avg: t.avg, lvl: t.lvl, sc: t.sc }));
  if (sh.pain) o.pain = Object.entries(S.pain || {}).map(([z, p]) => ({ z: ZONES[z] || z, lvl: p.lvl, since: p.since }));
  if (sh.body) o.body = (S.body || []).filter(b => Object.keys(MES).some(k => b[k])).slice(-12).map(b => { const x = { d: b.date }; Object.keys(MES).forEach(k => { if (b[k]) x[k] = b[k]; }); if (b.poids) x.kg = b.poids; return x; });
  if (sh.health && S.health && S.health.done) o.health = { items: (S.health.items || []).map(h => ({ zone: H_ZONES()[h.zone], type: H_TYPES[h.type][1], date: h.date, etat: H_STATUS[h.status], niveau: ['aucune', 'vigilance', 'prudence', 'zone protégée'][hLevel(h)] })), conds: Object.keys(S.health.conds || {}).filter(k => S.health.conds[k]).map(k => H_CONDS[k][1]) };
  return o;
}
async function coachShare(now, manual) {
  const M = S.myCoach; if (!M || !SRV()) return; clearTimeout(CSH_T);
  const go_ = async () => { try { await cPut(`/coach/${M.id}/data`, coachPayload(), M.k); M.sent = Date.now(); M.gone = 0; save(); if (manual) { toast('✅ Partagé avec ton coach'); coachMsgCheck(1); render(); } } catch (e) { if (/40[34]|inconnu|introuvable|membre|autoris/i.test(e.message || '')) { M.gone = 1; save(); } if (manual || now) toast('⚠️ Partage avec ton coach impossible : ' + cErr(e), 4000); } };
  if (now) return go_(); CSH_T = setTimeout(go_, 30000);
}
async function coachQuit() { if (!await ask('Ne plus être suivi par ce coach ? Tes données partagées seront effacées du serveur.')) return; try { await api(`/coach/${S.myCoach.id}/leave`, auth()); } catch (e) { if (!/introuvable|inconnu|40[34]/i.test(e.message || '')) return toast('⚠️ Rien n’a été effacé : ' + cErr(e) + '. Réessaie quand tu as du réseau.', 5000); } delete S.myCoach; CMSG = null; coachBadge(); save(); render(); toast('✅ Tu n’es plus suivi par ce coach, tes données partagées sont effacées', 3500); }
// ---------- v21.7 : réception des envois du coach (programme + message), statuts réels ----------
// Vérifié à l’ouverture, au retour sur l’appli, toutes les 30 s, en ouvrant Suivi › Amis et après « Partager maintenant ».
const CST = { recu: 'reçu', lu: 'lu', applique: 'appliqué', refuse: 'refusé', plus_tard: 'mis de côté', retire: 'retiré', remplace: 'remplacé par un envoi plus récent' };
async function coachAck(st) { const M = S.myCoach; if (!M || !CMSG) return; M.st = M.st || {}; M.st[CMSG._t] = st; save(); try { await api(`/coach/${M.id}/msg`, { ...auth(), s: st, t: CMSG._t }); } catch (e) { M.ackErr = 1; save(); toast('⚠️ Statut non transmis à ton coach (réseau) : il sera renvoyé', 3500); } }
async function coachMsgCheck(manual) {
  const M = S.myCoach; if (!M || !SRV()) return;
  // toutes les 30 s pendant les 5 premières minutes, puis toutes les 60 s (moins de batterie, moins d’appels au serveur)
  if (!CMSG_I) { let k = 0; CMSG_I = setInterval(() => { k++; if (S.myCoach && document.visibilityState === 'visible' && (k <= 10 || k % 2 === 0)) coachMsgCheck(); }, 30000); }
  const sig = () => JSON.stringify([CMSG && CMSG._t, M.st, M.ackErr, M.pendApply, M.chkErr, M.gone]), was = sig();
  try {
    const m = await cGet(`/coach/${M.id}/msg`, M.k); M.chk = Date.now(); M.chkErr = ''; M.st = M.st || {};
    if (!m) { if (CMSG && !M.st[CMSG._t]) toast('🧑‍🏫 Ton coach a retiré son dernier envoi'); CMSG = null; }
    else { const isNew = !CMSG || CMSG._t !== m._t; CMSG = m;
      if (M.pendApply === m._t && S.prog && S.prog.id === m.pid) { M.pendApply = 0; M.st[m._t] = 'applique'; M.ackErr = 1; }
      if (!M.st[m._t] || M.ackErr) { M.ackErr = 0; M.st[m._t] = M.st[m._t] || 'recu'; await api(`/coach/${M.id}/msg`, { ...auth(), s: M.st[m._t], t: m._t }).catch(() => { M.ackErr = 1; }); if (isNew && !manual) toast(`🧑‍🏫 Nouveau de ${M.n} : ${m.pid ? 'un programme' : 'un message'}`, 4000); }
    }
  } catch (e) { M.chk = Date.now(); M.chkErr = cErr(e); if (manual) toast('⚠️ Impossible de vérifier les envois de ton coach : ' + M.chkErr, 4000); }
  coachBadge(); const changed = sig() !== was; if (changed) save(); // v22.0 : rien n’est enregistré ni redessiné si rien n’a changé
  const T = $('#cChk'); if (T) T.textContent = coachChkTxt();
  if ((changed || manual) && ['home', 'sports'].includes(route.v) && !$('#sheetBg')) coachRedraw();
}
const coachChkTxt = () => { const M = S.myCoach || {}; return 'Envois du coach vérifiés ' + (M.chk ? 'à ' + new Date(M.chk).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '…'); };
// ne jamais effacer un texte en cours de saisie : on attend que le champ soit quitté
function coachRedraw() {
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && $('#view').contains(a)) { a.addEventListener('blur', () => setTimeout(() => { if (['home', 'sports'].includes(route.v) && !$('#sheetBg')) coachRedraw(); }, 400), { once: true }); return; }
  render();
}
const coachPending = () => !!(CMSG && S.myCoach && !['applique', 'refuse', ...(CMSG.pid ? [] : ['lu'])].includes((S.myCoach.st || {})[CMSG._t]));
function coachBadge() { const b = $('#nav [data-v="sports"]'); if (b) b.classList.toggle('dot', coachPending()); }
let CMSG_I = 0;
function coachMsgCard(where) {
  const m = CMSG, M = S.myCoach; if (!m || !M) return ''; const st = (M.st || {})[m._t], p = m.pid && PROGRAMS.find(x => x.id === m.pid);
  if (where !== 'amis' && (['applique', 'refuse'].includes(st) || (st === 'lu' && !m.pid) || (st === 'plus_tard' && M.later === today()))) return '';
  const when = new Date(m._t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return `<div class="card coach-in" style="border-color:rgba(129,140,248,.7)"><div class="row" style="justify-content:space-between;gap:8px"><b>🧑‍🏫 ${p ? 'Programme de ton coach' : 'Message de ton coach'}</b><span class="mu tiny">${when}</span></div>
    <div class="mu small" style="margin-top:2px">De <b>${esc(M.n)}</b>${m.edit ? ' · modifié par ton coach' : ''}${st && st !== 'recu' ? ` · ${CST[st]}` : ''}</div>
    ${m.note ? `<p class="small" style="white-space:pre-wrap;line-height:1.5;margin:8px 0">${esc(m.note)}</p>` : ''}
    ${p ? `<button class="li" onclick="openProg('${p.id}')"><span class="em">${p.ic}</span><span class="t"><b>${esc(p.nom)}</b><small>${p.sem} semaines · ${p.freq} séances/semaine${m.diff ? ' · difficulté ' + m.diff + '/5' : ''}${m.start ? ' · début ' + fmtDate(m.start, { day: 'numeric', month: 'short' }) : ''} · voir le détail</small></span>${ic('right')}</button>` : (m.pid ? '<div class="mu small">Programme inconnu de ta version : mets l’appli à jour.</div>' : '')}
    ${st === 'applique' ? '<div class="tip" style="margin-top:8px">✅ Appliqué : c’est ton programme en cours.</div>' : st === 'refuse' ? '<div class="mu small" style="margin-top:8px">Tu as refusé cet envoi.</div>'
    : p ? `<div class="grid3" style="margin-top:8px"><button class="btn pri" onclick="coachApply()">Appliquer</button><button class="btn" onclick="coachLater()">Plus tard</button><button class="btn ghost" onclick="coachRefuse()">Refuser</button></div>`
    : st === 'lu' ? '<div class="mu small" style="margin-top:8px">✅ Lu : ton coach le sait.</div>' : `<button class="btn pri w" style="margin-top:8px" onclick="coachGot()">Bien reçu 👍</button>`}</div>`;
}
async function coachApply() {
  const m = CMSG, p = m && PROGRAMS.find(x => x.id === m.pid); if (!p) return;
  if (S.prog && S.prog.id !== p.id && !(await ask(`Remplacer ton programme en cours par « ${p.nom} » ?`, { ok: 'Appliquer' }))) return;
  if (p.reh) { S.myCoach.pendApply = m._t; save(); toast('🩹 Rééducation : coche l’accord de ton kiné pour commencer'); return openProg(p.id); }
  S.prog = { id: p.id, start: m.start && m.start > today() ? m.start : today(), done: [], v22: 1, coach: m._t }; if (m.diff) { S.diff = S.diff || {}; S.diff[p.id] = +m.diff; } S.profile.jours = Math.max(S.profile.jours || 0, p.freq); save();
  await coachAck('applique'); coachBadge(); go('home'); toast(`✅ Programme de ${S.myCoach.n} appliqué${m.start && m.start > today() ? ' (début le ' + fmtDate(m.start, { day: 'numeric', month: 'long' }) + ')' : ''}`);
}
async function coachLater() { S.myCoach.later = today(); save(); await coachAck('plus_tard'); render(); toast('Gardé dans Suivi › Amis'); }
async function coachRefuse() { if (!(await ask('Refuser cet envoi de ton coach ? Il le verra.', { ok: 'Refuser', danger: true }))) return; await coachAck('refuse'); coachBadge(); render(); }
async function coachGot() { const p = coachAck('lu'); coachBadge(); render(); toast('👍 Ton coach verra que tu l’as lu. Le message reste dans Suivi › Amis.', 3500); await p; }
function vCoach() {
  const K = S.coach || {}, C = K.closed ? null : K.space;
  let h = `<h1 class="vt">🧑‍🏫 Espace coach</h1>`;
  if (!SRV()) h += `<div class="card">Configure d’abord le serveur (Moi › Notifications et rappels).</div>`;
  else if (K.closed && K.space) h += `<div class="card"><b>Espace « ${esc(K.space.n)} » fermé sur ce téléphone</b><p class="mu small" style="line-height:1.5">Tes clients, ton code et tes notes sont gardés.</p><button class="btn pri w" onclick="delete S.coach.closed;CLIST=null;save();render()">Rouvrir mon espace</button><button class="btn dan w" style="margin-top:8px" onclick="coachDelete()">Supprimer définitivement</button></div>`;
  else if (!C) h += `<div class="card"><b>Suis tes clients dans Bogatyr</b><p class="mu small" style="line-height:1.5">Tu reçois un code à donner à tes clients. Chacun choisit ce qu’il partage (séances, tests, douleurs…), <b>chiffré de bout en bout</b> : seuls toi et lui pouvez le lire. Tu vois qui s’entraîne, qui décroche, qui a mal, et tu leur envoies un programme.</p>
    <label class="f">Nom affiché à tes clients<input class="in" id="coN" maxlength="20" value="${esc(SO().pseudo || S.profile.prenom || '')}" placeholder="Coach Marc"></label><button class="btn pri w" onclick="coachCreate()">Créer mon espace coach</button></div>`;
  else {
    const code = C.id + '-' + C.k;
    h += `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(C.n)}</b><button class="btn sm" onclick="coachInvite()">📨 Inviter un client</button></div><div class="mu tiny" style="margin-top:6px">Code client : <b style="font-family:ui-monospace,monospace;user-select:all;word-break:break-all">${code}</b></div><div class="mu tiny" style="margin-top:4px">⚠️ Ce code contient la clé de lecture : ne le donne qu’à tes clients.</div><a class="tiny" style="display:inline-block;margin-top:6px" onclick="coachRegen()">Changer de code</a></div>`;
    if (!CLIST) { h += '<div class="mu small" style="padding:12px">Chargement des clients…</div>'; setTimeout(coachLoad, 0); }
    else if (!CLIST.length) h += `<div class="card mu small">Aucun client pour l’instant. Donne-leur ton code : ils l’entrent dans Suivi › Amis.</div>`;
    else {
      const rows = CLIST.map(c => ({ c, d: CDATA[c.id] })).sort((a, b) => coachAlert(b.d) - coachAlert(a.d));
      const act = rows.filter(r => cLastDays(r.d) != null && cLastDays(r.d) <= CDROP).length, watch = rows.filter(r => coachAlert(r.d) >= 2).length, n = rows.length;
      const tile = (v, l, c) => `<div class="card" style="text-align:center;margin:0"><b style="font-size:22px${c ? ';color:' + c : ''}">${v}</b><div class="mu tiny">${l}</div></div>`;
      h += `<div class="grid3" style="margin:10px 0">${tile(n, n > 1 ? 'clients' : 'client')}${tile(act, act > 1 ? 'actifs' : 'actif', 'var(--acT2)')}${tile(watch, 'à surveiller', '#f59e0b')}</div>
        <div class="mu tiny" style="margin:-2px 4px 10px;line-height:1.5">Actif = au moins une séance ces ${CDROP} derniers jours. À surveiller = douleur ≥ ${CPAIN}/10 ou plus de ${CDROP} jours sans séance partagée. Les douleurs plus légères sont signalées en jaune sur la ligne du client.</div>`;
      h += rows.map(({ c, d }) => coachRow(c, d)).join('');
    }
    h += `<div class="mu tiny" style="text-align:center;margin:16px 0"><a onclick="CLIST=null;CDATA={};render()">Actualiser</a> · <a onclick="ask('Fermer ton espace coach sur ce téléphone ?\\n\\nTes clients restent inscrits. Tu pourras le rouvrir ici, avec le même code.',{ok:'Fermer'}).then(o=>{if(o){S.coach.closed=1;save();render()}})">Fermer l’espace</a> · <a onclick="coachDelete()">Supprimer l’espace</a></div>`;
  }
  $('#view').innerHTML = h;
}
// seuils écrits à l’écran : douleur ≥ 4/10 et plus de 7 jours sans séance = à surveiller
const CPAIN = 4, CDROP = 7;
function cLastDays(d) { if (!d) return null; const last = (d.sessions || []).map(s => s.d).sort().at(-1); return last ? daysSince(last) : (d.week && d.week.s > 0 ? 0 : null); }
function coachAlert(d) { if (!d) return 1; const ds = cLastDays(d), P = d.pain || []; return (P.some(p => p.lvl >= CPAIN) ? 3 : P.some(p => p.lvl > 0) ? 1 : 0) + (d.sessions && (ds == null || ds > CDROP) ? 2 : 0); }
const cPerWk = d => (d.sessions || []).filter(s => daysSince(s.d) < 28).length / 4;
function coachRow(c, d) {
  if (!d) return `<div class="li" style="cursor:default"><span class="em">⏳</span><span class="t"><b>Client</b><small>${c.t ? 'données illisibles : le client utilise un ancien code' : 'inscrit, premier partage en attente (il part à la prochaine ouverture de son appli)'}</small></span><button class="btn sm ghost" aria-label="Retirer ce client" onclick="coachRemove('${c.id}')">${ic('trash')}</button></div>`;
  const ds = cLastDays(d), wk = d.week || {}, P = (d.pain || []).filter(p => p.lvl > 0), hi = P.filter(p => p.lvl >= CPAIN);
  const col = ds == null ? 'var(--mu)' : ds > CDROP ? '#f43f5e' : ds > 4 ? '#f59e0b' : '#4ade80';
  const reg = d.sessions ? ` · ${wk.s || 0} séance${(wk.s || 0) > 1 ? 's' : ''} cette semaine · ${fr(cPerWk(d), 1)}/sem. en moyenne (4 dernières semaines)` : ' · séances non partagées';
  return `<button class="li" onclick="coachClient('${c.id}')"><span class="em" style="font-size:24px">${hi.length ? '🤕' : ds != null && ds <= CDROP ? '💪' : '😴'}</span><span class="t"><b>${esc(d.name || 'Client')}</b>
    <small><span class="hc" style="--hc:${col}">${ds == null ? (d.sessions ? 'aucune séance partagée' : '') : ds === 0 ? 'séance aujourd’hui' : `dernière séance il y a ${ds} j${ds > CDROP ? ' (décroche)' : ''}`}</span>${reg}${d.prog ? ` · ${esc(d.prog.nom)} ${d.prog.done}/${d.prog.total}` : ''}${P.length ? ` · <span class="hc" style="--hc:${hi.length ? '#f43f5e' : '#f59e0b'}">douleur ${P.map(p => esc(p.z) + ' ' + p.lvl + '/10').join(', ')}</span>` : ''}${c.mt ? ` · ${coachStShort(c)}` : ''}</small></span>${ic('right')}</button>`;
}
async function coachDelete() {
  const C = S.coach.space; if (!(await ask('Supprimer définitivement ton espace coach ?\n\nTes clients sont détachés. Leurs données partagées et tes envois sont effacés du serveur, tes notes de ce téléphone. Impossible de revenir en arrière.', { ok: 'Supprimer', danger: true }))) return;
  try { await api(`/coach/${C.id}/del`, auth()); } catch (e) { if (!/introuvable/i.test(e.message || '')) return toast('⚠️ Rien n’a été effacé : ' + cErr(e) + '. Réessaie.', 5000); }
  delete S.coach; CLIST = null; CDATA = {}; save(); render(); toast('✅ Espace coach supprimé');
}
function coachNote(id, v) { S.coach.notes = S.coach.notes || {}; v = v.trim().slice(0, 2000); if (v) S.coach.notes[id] = v; else delete S.coach.notes[id]; save(); toast('Note enregistrée'); }
// résumé texte daté : seulement les catégories que le client partage
function coachExport(id) {
  const d = CDATA[id]; if (!d) return; const L = [], nm = d.name || 'Client', ln = s => L.push(s), sh = Array.isArray(d.sh) ? d.sh : null;
  ln(`Résumé Bogatyr — ${nm}`); ln(`Établi le ${fmtDate(today(), { day: 'numeric', month: 'long', year: 'numeric' })} · données partagées le ${new Date(d._t || d.t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`);
  if (sh) ln('Catégories partagées : ' + SHARE.filter(x => sh.includes(x[0])).map(x => x[1].replace(/^\S+ /, '')).join(', '));
  const pf = d.prof; if (pf) { ln(''); ln('PROFIL'); ln(`Niveau : ${NIV[pf.lvl] || '?'} · objectif : ${OBJ[pf.obj] || 'non précisé'} · matériel : ${(pf.mat || []).map(m => CMAT[m] || m).join(', ')}${pf.jours ? ' · ' + pf.jours + ' séances/semaine visées' : ''}`); }
  if (d.prog) { ln(''); ln('PROGRAMME'); ln(`${d.prog.nom} : ${d.prog.done}/${d.prog.total} séances${d.prog.diff ? ', difficulté ' + d.prog.diff + '/5' : ''}`); }
  if (d.sessions) { const S2 = d.sessions.slice().sort((a, b) => a.d < b.d ? 1 : -1), n4 = S2.filter(s => daysSince(s.d) < 28).length; ln(''); ln(`SÉANCES (${S2.length} sur 6 mois ; 4 dernières semaines : ${n4}, soit ${fr(n4 / 4, 1)} par semaine)`); S2.forEach(s => ln(`${s.d} · ${s.n || s.sp || 'Séance'} · ${s.dur ? s.dur + ' min' : 'durée ?'} · ${s.rpe ? 'effort ' + s.rpe + '/10' : 'effort non noté'}`)); }
  if (d.pain) { ln(''); ln('DOULEURS'); const P = d.pain.filter(p => p.lvl > 0); P.forEach(p => ln(`${p.z} : ${p.lvl}/10 depuis le ${p.since}`)); if (!P.length) ln('Aucune déclarée'); }
  if (d.health) { ln(''); ln('ANTÉCÉDENTS'); d.health.items.forEach(h => ln(`${h.type} · ${h.zone} · ${h.date || '?'} · ${h.etat} → ${h.niveau}`)); if (!d.health.items.length) ln('Aucun'); if (d.health.conds.length) ln('Conditions : ' + d.health.conds.join(', ')); }
  if (d.tests) { ln(''); ln('TESTS'); d.tests.forEach(t => ln(`${t.d} : niveau ${NIV[t.lvl] || '?'}${t.avg ? ', moyenne ' + fr(+t.avg, 1) + '/5' : ''}`)); if (!d.tests.length) ln('Aucun'); }
  if (d.body) { ln(''); ln('POIDS ET MENSURATIONS'); d.body.forEach(b => ln(`${b.d} : ` + Object.keys(MES).filter(k => b[k] || (k === 'poids' && b.kg)).map(k => `${MES[k][0]} ${fr(+(b[k] || b.kg), 1)} ${MES[k][1]}`).join(', '))); }
  ln(''); ln('Données de santé confidentielles : à ne transmettre qu’avec l’accord de ton client.');
  const txt = L.join('\n'), fn = `bogatyr-${norm(nm).replace(/[^a-z0-9]+/g, '-')}-${today()}.txt`;
  try { const f = new File([txt], fn, { type: 'text/plain' }); if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: fn }).catch(() => {}); } catch (e) {}
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); toast('📄 Résumé téléchargé : ' + fn);
}
// nouveau code : l’ancien ne marche plus, les clients liés doivent entrer le nouveau
async function coachRegen() {
  const C = S.coach.space, n = (CLIST || []).length;
  if (!(await ask(`Changer de code ?\n\nL’ancien code ne marchera plus.${n ? ` Tes ${n} client${n > 1 ? 's' : ''} actuel${n > 1 ? 's' : ''} ser${n > 1 ? 'ont' : 'a'} détaché${n > 1 ? 's' : ''} : leurs données partagées et tes envois en cours sont effacés du serveur. Ils verront un message et devront entrer ton nouveau code.` : ''}\n\nTes notes privées restent sur ce téléphone.`, { ok: 'Changer de code', danger: true }))) return;
  try { const r = await api('/coach', { ...auth(), name: C.n }); await api(`/coach/${C.id}/del`, auth()).catch(() => {}); S.coach.space = { id: r.id, k: [...crypto.getRandomValues(new Uint8Array(20))].map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(''), n: C.n }; save(); CLIST = []; CDATA = {}; render(); toast('✅ Nouveau code créé'); coachInvite(); }
  catch (e) { toast('⚠️ Code non changé : ' + cErr(e), 4000); }
}
async function coachCreate() {
  const n = ($('#coN') || {}).value.trim(); if (n.length < 2) return toast('Indique un nom');
  if (!(await consentOk('social'))) return;
  try { if (!SO().uid) await socEnsure(n, true); const r = await api('/coach', { ...auth(), name: n }); S.coach = { space: { id: r.id, k: [...crypto.getRandomValues(new Uint8Array(20))].map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(''), n } }; save(); CLIST = []; render(); coachInvite(); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
function coachInvite() {
  const C = S.coach.space, code = `${C.id}-${C.k}`, url = `${location.origin}${location.pathname}?coach=${code}`, t = `Ton coach ${C.n} t’invite sur Bogatyr. Code : ${code}`;
  if (navigator.share) navigator.share({ title: 'Bogatyr coach', text: t, url }).catch(() => {}); else copyTxt(t + '\n' + url, 'Invitation copiée');
}
async function coachLoad() {
  const C = S.coach.space;
  try { const r = await api(`/coach/${C.id}/list`, auth()); CLIST = r.list; render();
    await Promise.all(r.list.map(async c => { try { CDATA[c.id] = await cGet(`/coach/${C.id}/data`, C.k, { 'X-Member': c.id }); } catch (e) { CDATA[c.id] = null; } })); if (route.v === 'coach') render();
  } catch (e) { CLIST = []; toast('⚠️ ' + e.message, 4000); render(); }
}
const CMAT = { aucun: 'rien (maison)', halteres: 'haltères', kb: 'kettlebell', barre: 'barre de traction', salle: 'salle de sport', piscine: 'piscine', velo: 'vélo', elastique: 'élastique' };
const cD = (d, y) => fmtDate(d, y ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
function cSessRow(s) { return `<div class="row small" style="padding:6px 0;border-bottom:1px solid var(--line);gap:8px"><span style="width:64px" class="mu">${cD(s.d)}</span><span style="flex:1">${esc(s.n || s.sp || 'Séance')}</span><span class="mu">${s.dur ? s.dur + ' min' : 'durée ?'} · ${s.rpe ? 'effort ' + s.rpe + '/10' : 'effort non noté'}${s.kg ? ' · ' + s.kg.toLocaleString('fr-FR') + ' kg' : ''}</span></div>`; }
function coachClient(id, all) {
  const d = CDATA[id]; if (!d) return; const T = d.tests || [], P = (d.pain || []).filter(p => p.lvl > 0), B = d.body || [], L = (d.sessions || []).slice().sort((a, b) => a.d < b.d ? -1 : 1).reverse(); if (!CHIST[id] || !CHIST[id].h) setTimeout(() => coachHist(id), 0);
  const off = [['sessions', 'séances'], ['prog', 'programme'], ['tests', 'tests'], ['pain', 'douleurs'], ['body', 'poids et mensurations'], ['health', 'antécédents']].filter(([k]) => (Array.isArray(d.sh) ? !d.sh.includes(k) : !(k in d))).map(x => x[1]), sc = document.querySelector('.sheet') && document.querySelector('.sheet').scrollTop;
  const n4 = L.filter(s => daysSince(s.d) < 28).length, ds = cLastDays(d), pf = d.prof;
  sheet(`<h2>${esc(d.name || 'Client')}</h2><p class="mu tiny">Partagé le ${new Date(d._t || d.t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}${off.length ? ` · non partagé : ${off.join(', ')}` : ''}</p>
    ${pf ? `<div class="card"><b>🧍 Profil sportif</b><div class="small" style="margin-top:4px;line-height:1.6">Niveau : <b>${NIV[pf.lvl] || '?'}</b>${pf.start ? ` · ${esc(pf.start.toLowerCase())}` : ''}<br>Objectif : <b>${esc(OBJ[pf.obj] || 'non précisé')}</b>${pf.jours ? ` · ${pf.jours} séance${pf.jours > 1 ? 's' : ''}/semaine visée${pf.jours > 1 ? 's' : ''}` : ''}<br>Matériel : ${esc((pf.mat || []).map(m => CMAT[m] || m).join(', ') || 'non précisé')}</div></div>` : ''}
    ${d.sessions ? `<div class="card"><b>📅 Assiduité</b><div class="small" style="margin-top:4px;line-height:1.6">${ds == null ? 'Aucune séance partagée' : ds === 0 ? 'Dernière séance : aujourd’hui' : `Dernière séance : il y a ${ds} jour${ds > 1 ? 's' : ''}`}${ds != null && ds > CDROP ? ' <span class="hc" style="--hc:#f43f5e">(plus de ' + CDROP + ' jours : décroche)</span>' : ''}<br>Cette semaine : <b>${(d.week || {}).s || 0}</b> séance${((d.week || {}).s || 0) > 1 ? 's' : ''}${pf && pf.jours ? ' sur ' + pf.jours + ' visées' : ''}<br>4 dernières semaines : <b>${n4}</b> séance${n4 > 1 ? 's' : ''}, soit <b>${fr(n4 / 4, 1)}</b> par semaine en moyenne</div></div>` : ''}
    ${!d.prog && Array.isArray(d.sh) && d.sh.includes('prog') ? '<div class="card mu small">📋 Pas de programme en cours</div>' : ''}${d.prog ? `<div class="card"><b>📋 ${esc(d.prog.nom)}</b><div class="pbar" style="margin-top:8px"><i style="width:${d.prog.total ? d.prog.done / d.prog.total * 100 : 0}%"></i></div><div class="mu tiny" style="margin-top:4px">${d.prog.done}/${d.prog.total} séances faites${d.prog.diff ? ' · difficulté ' + d.prog.diff + '/5' : ''}</div></div>` : ''}
    ${'pain' in d ? `<div class="card" ${P.some(p => p.lvl >= CPAIN) ? 'style="border-color:rgba(244,63,94,.5)"' : ''}><b>🤕 Douleurs</b>${P.map(p => `<div class="small">${esc(p.z)} : <b>${p.lvl}/10</b>${p.lvl >= CPAIN ? ' (à surveiller)' : ' (légère)'} · depuis le ${cD(p.since)}</div>`).join('') || '<div class="mu small">Aucune douleur déclarée</div>'}<div class="mu tiny" style="margin-top:4px">À surveiller à partir de ${CPAIN}/10.</div></div>` : ''}
    ${d.health ? `<div class="card"><b>🩺 Antécédents</b>${d.health.items.map(h => `<div class="small">${esc(h.type)} · ${esc(h.zone)} · ${esc(h.date || '?')} · ${esc(h.etat)} → <b>${esc(h.niveau)}</b></div>`).join('') || '<div class="mu small">Aucun antécédent</div>'}${d.health.conds.length ? `<div class="small" style="margin-top:4px">Conditions : ${d.health.conds.map(esc).join(', ')}</div>` : ''}</div>` : ''}
    ${d.sessions ? `<h3 class="sec">Séances (${L.length} sur 6 mois)</h3>${L.slice(0, all ? 200 : 10).map(cSessRow).join('') || '<div class="mu small">Aucune</div>'}${!all && L.length > 10 ? `<button class="btn ghost w" style="margin-top:6px" onclick="coachClient('${id}',1)">Voir les ${L.length} séances</button>` : ''}` : ''}
    ${'tests' in d ? `<h3 class="sec">Tests</h3>${T.slice().reverse().map(t => `<div class="small">${cD(t.d, 1)} : niveau ${NIV[t.lvl] || '?'}${t.avg ? ' · moyenne ' + fr(+t.avg, 1) + '/5' : ''}</div>`).join('') || '<div class="mu small">Aucun test</div>'}` : ''}
    ${'body' in d ? `<h3 class="sec">Poids et mensurations</h3>${B.slice().reverse().map(b => `<div class="small" style="padding:3px 0">${cD(b.d, 1)} : ${Object.keys(MES).filter(k => b[k] || (k === 'poids' && b.kg)).map(k => `${MES[k][0]} <b>${fr(+(b[k] || b.kg), 1)} ${MES[k][1]}</b>`).join(' · ')}</div>`).join('') || '<div class="mu small">Aucune mesure</div>'}` : ''}
    <h3 class="sec">Tes notes privées</h3><textarea class="in" rows="3" maxlength="2000" aria-label="Notes privées sur ce client" placeholder="Visible seulement par toi (et dans ta sauvegarde en ligne chiffrée, si tu l’as activée)" onchange="coachNote('${id}',this.value)">${esc(((S.coach || {}).notes || {})[id] || '')}</textarea>
    <h3 class="sec">Tes envois</h3><div id="cHist">${coachHistHtml(id)}</div>
    <button class="btn ghost w" style="margin-top:10px" onclick="coachExport('${id}')">📄 Exporter un résumé daté</button>
    <div class="grid2" style="margin-top:14px"><button class="btn pri" onclick="coachSendForm('${id}')">📋 Programme / message</button><button class="btn ghost" onclick="coachRemove('${id}')">Retirer</button></div>`);
  if (all && sc) { const el = document.querySelector('.sheet'); if (el) el.scrollTop = sc; }
}
// v21.8 : choix du programme en 3 groupes (54 programmes · préparations · rééducation), recherche, filtres, aperçu
// durée estimée = 1re séance + 8 min (échauffement, transitions)
const CPK = { q: '', niv: '', mat: '', dur: '', obj: '', sel: '' }, CDUR = {};
const cMatOf = p => p.bar ? 'barre' : p.mat;
const CMATP = { aucun: 'Sans matériel', barre: 'Barre de traction', salle: 'Salle', piscine: 'Piscine', velo: 'Vélo', kb: 'Kettlebell' };
function cGroups() { const fam = progFamRows().flatMap(r => r[2]), all = PROGRAMS.filter(p => p.seances || p.weeks); return [['prog', `Programmes (${fam.length})`, fam], ['spec', `Préparations sportives (${all.filter(p => p.spec && !p.reh).length})`, all.filter(p => p.spec && !p.reh)], ['reh', `🩹 Rééducation (${all.filter(p => p.reh).length})`, all.filter(p => p.reh)]]; }
const cFirst = p => ((p.weeks ? p.weeks[0] : p.seances) || [])[0];
function cDurOf(p) { if (p.id in CDUR) return CDUR[p.id]; let m = 0; try { const s0 = cFirst(p); m = s0 && s0.items ? realDur(JSON.parse(JSON.stringify(s0.items)), s0) : 0; } catch (e) { m = 0; } return (CDUR[p.id] = m); }
function cMatch(p) {
  const F = CPK, q = norm(F.q || ''); if (q && !norm(p.nom + ' ' + (p.desc || '') + ' ' + (OBJ[p.obj] || '')).includes(q)) return false;
  if (F.niv && p.niv !== +F.niv) return false; if (F.mat && cMatOf(p) !== F.mat) return false; if (F.obj && p.obj !== F.obj) return false;
  if (F.dur) { const m = cDurOf(p); if (!m || (F.dur === 'c' ? m > 30 : F.dur === 'm' ? m <= 30 || m > 45 : m <= 45)) return false; } return true;
}
function cPickList() {
  const G = cGroups().map(([k, t, L]) => [k, t, L.filter(cMatch)]), n = G.reduce((a, g) => a + g[2].length, 0);
  return `<div class="mu tiny" style="margin:4px 0 6px">${n} programme${n > 1 ? 's' : ''} trouvé${n > 1 ? 's' : ''}</div>` + G.filter(g => g[2].length).map(([k, t, L]) => `<div class="mu tiny" style="font-weight:700;margin:10px 0 4px;text-transform:uppercase;letter-spacing:.04em">${t.replace(/\(\d+\)/, `(${L.length}${L.length !== cGroups().find(g => g[0] === k)[2].length ? ' sur ' + cGroups().find(g => g[0] === k)[2].length : ''})`)}</div>` + L.map(p => `<button class="li${CPK.sel === p.id ? ' on' : ''}" style="${CPK.sel === p.id ? 'border-color:var(--ac)' : ''}" onclick="cPick('${p.id}')"><span class="em">${p.ic}</span><span class="t"><b>${esc(p.nom)}</b><small>${NIV[p.niv] || ''} · ${p.sem} sem. · ${p.freq}×/sem · ${CMATP[cMatOf(p)] || 'Matériel'}${cDurOf(p) ? ' · ~' + cDurOf(p) + ' min' : ''}</small></span>${CPK.sel === p.id ? '✓' : ''}</button>`).join('')).join('') || '<div class="mu small" style="padding:8px">Aucun programme avec ces filtres.</div>';
}
function cPreview() {
  const p = PROGRAMS.find(x => x.id === CPK.sel); if (!p) return `<div class="mu small">Aucun programme : seul ton message sera envoyé.</div>`;
  const s0 = cFirst(p), it = (s0 && s0.items) || [];
  return `<div class="card" style="margin:0"><div class="row" style="justify-content:space-between;gap:8px"><b>${p.ic} ${esc(p.nom)}</b><a class="tiny" onclick="cPick('')">Retirer</a></div>
    <div class="small" style="margin-top:4px">${p.sem} semaines · ${p.freq} séances par semaine · ${NIV[p.niv] || ''} · ${CMATP[cMatOf(p)] || 'Matériel'}${cDurOf(p) ? ' · environ ' + cDurOf(p) + ' min par séance' : ''}</div>
    ${p.desc ? `<div class="mu small" style="margin-top:6px;line-height:1.5">${esc(p.desc)}</div>` : ''}
    ${s0 ? `<div class="small" style="margin-top:8px"><b>1re séance : ${esc(s0.nom || 'Séance 1')}</b></div><div class="mu small" style="line-height:1.5">${it.slice(0, 8).map(x => esc(mvName(x))).join(' · ')}${it.length > 8 ? ' …' : ''}</div>` : ''}
    <div class="mu tiny" style="margin:6px 0">Chez ton client, les exercices sont adaptés à son matériel et à ses douleurs.</div><a class="tiny" onclick="openProg('${p.id}')">Voir la fiche complète</a></div>`;
}
function cPick(id) { CPK.sel = id; const a = $('#csList'), b = $('#csPrev'); if (a) a.innerHTML = cPickList(); if (b) b.innerHTML = cPreview(); }
function cFilt(k, v) { CPK[k] = v; const a = $('#csList'); if (a) a.innerHTML = cPickList(); }
function coachSendForm(id, pre) {
  const d = CDATA[id] || {}; pre = pre || {}; Object.assign(CPK, { q: '', niv: '', mat: '', dur: '', obj: '', sel: pre.pid || '' });
  const sel = (k, l, o) => `<select class="in" style="padding:8px" aria-label="${l}" onchange="cFilt('${k}',this.value)"><option value="">${l}</option>${o.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`;
  sheet(`<h2>${pre.edit ? 'Modifier l’envoi à ' : 'Envoyer à '}${esc(d.name || 'ce client')}</h2>
    <input class="in" type="search" placeholder="🔍 Chercher un programme (ex. débutant, course, dos)" aria-label="Chercher un programme" oninput="cFilt('q',this.value)">
    <div class="grid2" style="gap:6px;margin-top:6px">${sel('niv', 'Niveau', [[1, NIV[1]], [2, NIV[2]], [3, NIV[3]]])}${sel('mat', 'Matériel', Object.entries(CMATP))}${sel('dur', 'Durée', [['c', '30 min ou moins'], ['m', '30 à 45 min'], ['l', 'plus de 45 min']])}${sel('obj', 'Objectif', Object.entries({ forme: OBJ.forme, muscle: OBJ.muscle, force: OBJ.force, poids: OBJ.poids, endurance: OBJ.endurance, mobilite: OBJ.mobilite, sport: 'Sport' }))}</div>
    <div class="mu tiny" style="margin-top:6px;line-height:1.5">Le catalogue compte ${catCount().prog} programmes, plus les préparations à un sport et la rééducation : les trois sont rangés à part ci-dessous.</div>
    <div id="csList" style="max-height:42vh;overflow:auto;margin-top:4px">${cPickList()}</div>
    <h3 class="sec">Aperçu</h3><div id="csPrev">${cPreview()}</div>
    <label class="f" style="margin-top:10px">Début du programme<input class="in" type="date" id="csS" value="${pre.start && pre.start > today() ? pre.start : today()}" min="${today()}"></label>
    <label class="f">Difficulté<select class="in" id="csD"><option value="">Inchangée</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${+pre.diff === n ? 'selected' : ''}>${n} ${['', '(très facile)', '(facile)', '(normale)', '(difficile)', '(très difficile)'][n]}</option>`).join('')}</select></label>
    <label class="f">Message<textarea class="in" id="csM" rows="4" maxlength="1000" placeholder="Ex. Super semaine ! On passe au programme force, 3 séances. Préviens-moi si le genou tire.">${esc(pre.note || '')}</textarea></label>
    <div id="csErr"></div><button class="btn pri w" id="csGo" onclick="coachSend('${id}'${pre.edit ? ',1' : ''})">${pre.edit ? 'Envoyer la version modifiée' : 'Envoyer (chiffré)'}</button>
    <p class="mu tiny" style="margin-top:8px">${pre.edit ? 'Ton client verra la nouvelle version à la place de l’ancienne, marquée « modifié par ton coach ».' : 'Un nouvel envoi remplace le précédent chez ton client.'}</p>`);
}
// envoi vérifié : « Envoyé » seulement si le serveur renvoie bien ce dépôt, lisible avec la clé
async function coachSend(id, edit) {
  const C = S.coach.space, o = { v: 1, edit: edit ? 1 : 0, pid: CPK.sel || null, diff: +$('#csD').value || null, start: ($('#csS') || {}).value || today(), note: $('#csM').value.trim().slice(0, 1000), from: C.n };
  if (!o.pid && !o.note) return toast('Choisis un programme ou écris un message');
  const b = $('#csGo'); if (b) { b.disabled = true; b.textContent = 'Envoi…'; }
  try {
    const r = await cPut(`/coach/${C.id}/msg`, o, C.k, { 'X-Member': id }), back = await cGet(`/coach/${C.id}/msg`, C.k, { 'X-Member': id }).catch(() => null);
    if (!r.t || (back && back._t === r.t && (back.note !== o.note || back.pid !== o.pid))) throw new Error('dépôt non vérifié'); // relecture plus ancienne = cache du serveur (60 s), le dépôt est bien fait
    closeSheet(); toast('✅ Envoyé : ton client le verra à sa prochaine ouverture (en général moins d’une minute)', 4000); CHIST[id] = null; CLIST = null; render();
  } catch (e) { const z = $('#csErr'); if (z) z.innerHTML = `<div class="tip" style="border-color:rgba(244,63,94,.6);margin-bottom:8px">⚠️ Pas envoyé : ${esc(cErr(e))}. Ton texte est gardé, réessaie.</div>`; if (b) { b.disabled = false; b.textContent = 'Réessayer l’envoi'; } }
}
const CHIST = {};
const cErr = e => (/fetch|load failed|network/i.test((e && e.message) || '') ? 'pas de connexion au serveur' : (e && e.message) || 'réseau');
const cWhen = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function coachStatus(h) {
  if (!h || !h.t) return '';
  if (h.st === 'retire') return `↩️ retiré le ${cWhen(h.sa)}`; if (h.st === 'remplace') return `🔁 remplacé par un envoi plus récent (${cWhen(h.sa)})`;
  if (h.st === 'applique') return `✅ appliqué le ${cWhen(h.sa)}`; if (h.st === 'refuse') return `❌ refusé le ${cWhen(h.sa)}`;
  if (h.st === 'plus_tard') return `⏸️ mis de côté le ${cWhen(h.sa)} (lu)`;
  if (h.r) return `👀 lu le ${cWhen(h.r)}`; if (h.rc) return `📥 reçu le ${cWhen(h.rc)}, pas encore ouvert`; return `📤 envoyé le ${cWhen(h.t)}, pas encore reçu`;
}
const coachStShort = c => !c.mt ? '' : c.mst === 'applique' ? 'programme appliqué ✅' : c.mst === 'refuse' ? 'envoi refusé' : c.mst === 'plus_tard' ? 'envoi mis de côté' : c.mr ? 'envoi lu' : c.mrc ? 'envoi reçu' : 'envoi pas encore reçu';
async function coachHist(id) {
  const C = S.coach.space; CHIST[id] = { load: 1 };
  try { const [h, m] = await Promise.all([cFetch(`/coach/${C.id}/msg/hist`, {}, { 'X-Member': id }).then(r => r.json()).catch(() => null), cGet(`/coach/${C.id}/msg`, C.k, { 'X-Member': id })]); CHIST[id] = { h: (h && h.hist) || [], m }; }
  catch (e) { CHIST[id] = { err: cErr(e) }; }
  const z = $('#cHist'); if (z) z.innerHTML = coachHistHtml(id);
}
function coachHistHtml(id) {
  const H = CHIST[id]; if (!H || H.load) return '<div class="mu small">Chargement des envois…</div>';
  if (H.err) return `<div class="row" style="gap:8px"><span class="small" style="flex:1">⚠️ Envois illisibles (${esc(H.err)})</span><button class="btn sm" onclick="coachHist('${id}')">Réessayer</button></div>`;
  const m = H.m, p = m && m.pid && PROGRAMS.find(x => x.id === m.pid), cur = H.h.find(h => m && h.t === m._t) || (m ? { t: m._t, r: m._r, rc: m._rc, st: m._st } : null);
  return `${m ? `<div class="card" style="margin:6px 0"><b>${p ? '📋 ' + esc(p.nom) : '💬 Message'}</b>${m.start && p ? `<span class="mu tiny"> · début ${fmtDate(m.start, { day: 'numeric', month: 'short' })}</span>` : ''}${m.note ? `<div class="small mu" style="margin-top:4px;white-space:pre-wrap">${esc(m.note.slice(0, 200))}${m.note.length > 200 ? '…' : ''}</div>` : ''}<div class="small" style="margin-top:6px">${coachStatus(cur)}</div>
    <div class="row" style="gap:12px;margin-top:6px"><a class="tiny" onclick="coachHist('${id}')">Actualiser</a><a class="tiny" onclick="coachSendForm('${id}',{...CHIST['${id}'].m,edit:1})">Modifier</a><a class="tiny" onclick="coachWithdraw('${id}')">Retirer cet envoi</a></div></div>` : '<div class="mu small">Aucun envoi en cours.</div>'}
    ${H.h.filter(h => !m || h.t !== m._t).reverse().slice(0, 10).map(h => `<div class="small mu" style="padding:4px 0;border-bottom:1px solid var(--line)">${cWhen(h.t)} · ${coachStatus(h)}</div>`).join('')}`;
}
async function coachWithdraw(id) {
  if (!(await ask('Retirer cet envoi ? Ton client ne le verra plus (s’il l’a déjà appliqué, son programme reste en place).', { ok: 'Retirer' }))) return;
  const C = S.coach.space; try { const r = await cFetch(`/coach/${C.id}/msg`, { method: 'DELETE' }, { 'X-Member': id }); if (!r.ok) throw new Error('Erreur ' + r.status); toast('Envoi retiré'); coachHist(id); CLIST = null; } catch (e) { toast('⚠️ ' + e.message + ' · réessaie', 4000); }
}
async function coachRemove(id) { if (!await ask('Retirer ce client de ton espace ? Ses données partagées seront effacées.')) return; try { await api(`/coach/${S.coach.space.id}/leave`, { ...auth(), member: id }); } catch (e) {} closeSheet(); CLIST = null; render(); }
// ---------- section Profil : amis et coach ----------
function socialSection() {
  const O = SO();
  return `<div class="card row" style="gap:12px">${O.uid ? `<span style="font-size:26px">${O.av}</span><div style="flex:1"><b>${esc(O.pseudo)}</b><div class="mu tiny">${(O.groups || []).length} groupe(s)${O.pub ? ' · classement général' : ''}</div></div><button class="btn sm" onclick="progT='amis';go('sports')">Classements</button>` : `<span style="font-size:26px">🏆</span><div style="flex:1"><b>Classements entre amis</b><div class="mu tiny">Pseudo + chiffres d’entraînement, jamais ta santé</div></div><button class="btn sm pri" onclick="progT='amis';go('sports')">Rejoindre</button>`}</div>
    ${myCoachHtml()}
    <button class="li" onclick="go('coach')"><span class="em">🧑‍🏫</span><span class="t"><b>Je suis coach</b><small>${(S.coach || {}).space ? 'Ouvrir mon espace : ' + esc(S.coach.space.n) : 'Suivre mes clients et leur envoyer des programmes'}</small></span>${ic('right')}</button>`;
}
// liens d’invitation : ?g=CODE (groupe) et ?coach=CODE
function inviteLinks() {
  const q = new URLSearchParams(location.search), g = q.get('g'), c = q.get('coach'), am = q.get('ami'); if (!g && !c && !am) return;
  history.replaceState(null, '', location.pathname);
  setTimeout(async () => { if (g && await ask(`Rejoindre le groupe d’amis ${g.toUpperCase()} ?`)) grpJoin(g); if (c) coachJoinForm(c); if (am && /^[a-z0-9]{16,40}$/.test(am)) amiFromLink(am); }, 1200);
}
function copyTxt(t, ok) { try { navigator.clipboard.writeText(t).then(() => toast(ok, 3500), () => sheet(`<h2>Copie ce texte</h2><textarea class="in" rows="4" readonly onclick="this.select()">${esc(t)}</textarea>`)); } catch (e) { sheet(`<h2>Copie ce texte</h2><textarea class="in" rows="4" readonly>${esc(t)}</textarea>`); } }
function shareSheet(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; const w = s.wod && WODS.find(x => x.id === s.wod);
  sheet(`<h2>📤 Partager à un ami</h2><p class="mu small">« ${esc(s.nom)} » · ${fmtDate(s.date, { day: 'numeric', month: 'long' })}</p>
    <button class="li" onclick="shareImage('${id}')"><span class="em">🖼️</span><span class="t"><b>Image de ma séance</b><small>Stats${s.trk ? ', parcours' : ''}${w ? ', résultat du WOD' : ''} : pour Messages, WhatsApp, Instagram…</small></span>${ic('right')}</button>
    ${w ? `<button class="li" onclick="wodChallenge('${id}')"><span class="em">🔥</span><span class="t"><b>Défier un ami sur ${esc(w.n)}</b><small>Il reçoit le WOD et ton score à battre</small></span>${ic('right')}</button>` : ''}
    ${s.trk ? `<button class="li" onclick="shareRoute('${id}')"><span class="em">🗺️</span><span class="t"><b>Envoyer mon parcours</b><small>Ton ami l’ouvre sur la carte dans Bogatyr</small></span>${ic('right')}</button>` : ''}
    ${s.items && s.items.length ? `<button class="li" onclick="closeSheet();shareSession(S.sessions.find(x=>x.id==='${id}'))"><span class="em">🏋️</span><span class="t"><b>« Refais ma séance »</b><small>Lien avec les exercices, il la lance en un geste</small></span>${ic('right')}</button>` : ''}
    <p class="mu tiny" style="margin-top:10px">Rien ne passe par un serveur : tout est contenu dans l’image ou le lien.</p>`);
}
async function sendShare(o) {
  try { if (o.file && navigator.canShare && navigator.canShare({ files: [o.file] })) { await navigator.share({ files: [o.file], text: o.text || '' }); return; }
    if (navigator.share && !o.file) { await navigator.share({ title: 'Bogatyr', text: o.text, url: o.url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  if (o.file) { const a = document.createElement('a'); a.href = URL.createObjectURL(o.file); a.download = o.file.name; document.body.appendChild(a); a.click(); a.remove(); toast('🖼️ Image enregistrée : envoie-la depuis tes photos', 4000); return; }
  copyTxt(o.text + '\n' + o.url, '🔗 Lien copié : colle-le dans un message');
}
// ---------- image de la séance ----------
async function shareImage(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; const sp = SPORTS[s.sport] || SPORTS.autre, w = s.wod && WODS.find(x => x.id === s.wod);
  const W_ = 1080, H_ = 1350, c = document.createElement('canvas'); c.width = W_; c.height = H_; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W_, H_); bg.addColorStop(0, '#0b1424'); bg.addColorStop(1, '#05070d'); g.fillStyle = bg; g.fillRect(0, 0, W_, H_);
  const glow = g.createRadialGradient(W_ * .85, 80, 10, W_ * .85, 80, 700); glow.addColorStop(0, 'rgba(34,197,94,.35)'); glow.addColorStop(1, 'rgba(34,197,94,0)'); g.fillStyle = glow; g.fillRect(0, 0, W_, H_);
  const F = (sz, wt = 800) => `${wt} ${sz}px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif`;
  g.font = `34px 'Russo One', -apple-system, sans-serif`; g.fillStyle = '#eef2f9'; g.fillText('BOGA', 70, 110); g.fillStyle = (THEMES[S.theme] || THEMES.vert).ac; g.fillText('TYR', 70 + g.measureText('BOGA').width, 110);
  g.fillStyle = '#94a3b8'; g.font = F(30, 600); g.textAlign = 'right'; g.fillText(fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'long' }), W_ - 70, 110); g.textAlign = 'left';
  g.fillStyle = '#fff'; g.font = F(76, 900); const title = w ? `🔥 ${w.n}` : `${sp.ic} ${s.nom || sp.nom}`; let tt = title; while (g.measureText(tt).width > W_ - 140 && tt.length > 8) tt = tt.slice(0, -2); g.fillText(tt === title ? tt : tt + '…', 70, 230);
  if (S.profile.prenom) { g.fillStyle = '#94a3b8'; g.font = F(34, 600); g.fillText(`par ${S.profile.prenom}`, 70, 285); }
  // zone centrale : parcours, WOD ou exercices
  const top = 330, bh = 560; g.fillStyle = 'rgba(255,255,255,.04)'; rr(g, 60, top, W_ - 120, bh, 36); g.fill();
  const P = s.trk ? await trkGet(s.id) : null;
  if (P && P.length > 1) {
    const la = P.map(p => p[0]), lo = P.map(p => p[1]), a0 = Math.min(...la), a1 = Math.max(...la), o0 = Math.min(...lo), o1 = Math.max(...lo), k = Math.cos(a0 * Math.PI / 180), ww = Math.max((o1 - o0) * k, 1e-5), hh = Math.max(a1 - a0, 1e-5), sc = Math.min((W_ - 240) / ww, (bh - 120) / hh), ox = 60 + (W_ - 120 - ww * sc) / 2, oy = top + (bh - hh * sc) / 2;
    const X = p => ox + (p[1] - o0) * k * sc, Y = p => oy + (a1 - p[0]) * sc;
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = 'rgba(34,197,94,.25)'; g.lineWidth = 26; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p))); g.stroke();
    const lg = g.createLinearGradient(X(P[0]), Y(P[0]), X(P.at(-1)), Y(P.at(-1))); lg.addColorStop(0, '#22c55e'); lg.addColorStop(1, '#38bdf8'); g.strokeStyle = lg; g.lineWidth = 10; g.stroke();
    [[P[0], '#22c55e'], [P.at(-1), '#f43f5e']].forEach(([p, col]) => { g.beginPath(); g.arc(X(p), Y(p), 16, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); });
  } else if (w) {
    const r = ((S.wods || {})[w.id] || []).slice(-1)[0];
    g.fillStyle = '#fb923c'; g.font = F(34, 800); g.fillText(`🔥 WOD ${w.n.toUpperCase()} · ${WOD_TYPE[w.type][1].toUpperCase()}`, 110, top + 80);
    g.fillStyle = '#fff'; g.font = F(92, 900); g.fillText(r ? wodRes(w, r).split(' · ')[0] : '—', 110, top + 210);
    g.fillStyle = '#cbd5e1'; g.font = F(34, 600); (s.nom.match(/\((.*)\)/) ? w[r ? r.lv : 'rx'] : w.rx).slice(0, 6).forEach((l, i) => g.fillText(l.length > 46 ? l.slice(0, 45) + '…' : l, 110, top + 300 + i * 46));
  } else if (s.items && s.items.length) {
    g.fillStyle = '#cbd5e1'; g.font = F(38, 700); s.items.slice(0, 8).forEach((it, i) => { const n = mvName(it), sets = Array.isArray(it.sets) ? it.sets.length : it.sets; g.fillText(`• ${n.length > 32 ? n.slice(0, 31) + '…' : n}`, 110, top + 90 + i * 60); g.fillStyle = '#94a3b8'; g.textAlign = 'right'; g.fillText(`${sets || ''} séries`, W_ - 110, top + 90 + i * 60); g.textAlign = 'left'; g.fillStyle = '#cbd5e1'; });
    if (s.items.length > 8) { g.fillStyle = '#94a3b8'; g.fillText(`+ ${s.items.length - 8} autres exercices`, 110, top + 90 + 8 * 60); }
  } else { g.font = F(220, 400); g.textAlign = 'center'; g.fillText(sp.ic, W_ / 2, top + bh / 2 + 80); g.textAlign = 'left'; }
  // statistiques
  const st = [];
  if (s.dist) st.push([sp.dist === 'm' ? s.dist + ' m' : String(s.dist).replace('.', ',') + ' km', 'distance']);
  if (s.dur) st.push([hmin(s.dur), 'durée']);
  if (s.dist && s.dur && sp.dist !== 'm') st.push([pace((s.sec ? s.sec / 60 : s.dur) / s.dist), 'allure /km']);
  if (s.deniv) st.push(['+' + s.deniv + ' m', 'dénivelé']);
  if (s.items) st.push([Math.round(volKg(s)).toLocaleString('fr-FR') + ' kg', 'soulevés']);
  if (s.ext && s.ext.hr) st.push([s.ext.hr + ' bpm', 'pouls moyen']);
  if (s.rpe && st.length < 4) st.push([s.rpe + '/10', 'effort']);
  const S4 = st.slice(0, 4), cw = (W_ - 120) / Math.max(1, S4.length);
  S4.forEach(([v, l], i) => { const x = 60 + i * cw + cw / 2; g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = F(S4.length > 3 ? 58 : 68, 900); g.fillText(v, x, 1010); g.fillStyle = '#94a3b8'; g.font = F(28, 600); g.fillText(l.toUpperCase(), x, 1058); });
  g.textAlign = 'left';
  // pied
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(60, 1130, W_ - 120, 2);
  g.fillStyle = '#e5e7eb'; g.font = F(34, 800); g.fillText('Bogatyr', 70, 1205); g.fillStyle = '#94a3b8'; g.font = F(28, 600); g.fillText('Le coach qui s’adapte à ton corps', 70, 1250);
  const r = rankOf(); g.textAlign = 'right'; g.fillStyle = '#e5e7eb'; g.font = F(34, 800); g.fillText(`${r.r.ic} ${r.r.n}`, W_ - 70, 1205); if (streak() > 1) { g.fillStyle = '#fb923c'; g.font = F(28, 700); g.fillText(`🔥 ${streak()} jours de suite`, W_ - 70, 1250); } g.textAlign = 'left';
  const blob = await new Promise(res => c.toBlob(res, 'image/png'));
  const file = new File([blob], `bogatyr-${s.date}.png`, { type: 'image/png' });
  closeSheet(); sendShare({ file, text: `${sp.ic} ${s.nom} sur Bogatyr` });
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// ---------- parcours ----------
async function shareRoute(id) {
  const s = S.sessions.find(x => x.id === id), P = s && await trkGet(id); if (!P) return toast('Parcours indisponible');
  const Q = trkSimplify(P, 250).map(p => [Math.round(p[0] * 1e5), Math.round(p[1] * 1e5), p[2] != null ? Math.round(p[2]) : null, Math.round(p[3])]);
  const url = appUrl() + '#r=' + await pack({ n: s.nom, sp: s.sport, d: s.date, f: S.profile.prenom || '', dist: s.dist, dur: s.dur, dz: s.deniv, p: Q });
  closeSheet(); sendShare({ url, text: `🗺️ ${S.profile.prenom ? S.profile.prenom + ' te partage' : 'Voici'} son parcours « ${s.nom} »${s.dist ? ' (' + String(s.dist).replace('.', ',') + ' km)' : ''} sur Bogatyr` });
}
// ---------- liens reçus ----------
async function friendHash() {
  const m = location.hash.match(/^#([wr])=([\w-]+)/); if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  let o; try { o = await unpack(m[2]); } catch (e) { return toast('Lien de partage illisible'); }
  if (m[1] === 'w') {
    const w = WODS.find(x => x.id === o.i); if (!w) return;
    o.f = String(o.f || '').slice(0, 30); o.r = wodClean(o.r); const res = o.r ? wodRes(w, o.r) : null; S.wodDefis = S.wodDefis || {}; if (res) { S.wodDefis[w.id] = { f: String(o.f || 'Un ami').slice(0, 30), r: o.r, d: today() }; save(); }
    route = { v: 'wods' }; render(); setTimeout(() => { wodSheet(w.id, o.r && o.r.lv); }, 300);
    toast(`🔥 ${o.f || 'Un ami'} te défie sur ${w.n}${res ? ' : ' + res : ''}`, 5000);
  } else {
    o.dist = +o.dist || 0; o.dur = +o.dur || 0; o.dz = +o.dz || 0; o.d = /^\d{4}-\d{2}-\d{2}$/.test(o.d || '') ? o.d : ''; o.sp = SPORTS[o.sp] ? o.sp : 'course'; o.n = String(o.n || '').slice(0, 60); o.f = String(o.f || '').slice(0, 30);
    const P = (o.p || []).filter(p => Array.isArray(p)).map(p => [+p[0] / 1e5, +p[1] / 1e5, p[2] == null ? null : +p[2], +p[3] || 0]).filter(p => isFinite(p[0]) && isFinite(p[1])); if (P.length < 2) return;
    const sp = SPORTS[o.sp] || SPORTS.autre;
    sheet(`<h2>🗺️ ${esc(o.n || 'Parcours')}</h2><p class="mu small">${o.f ? 'Partagé par ' + esc(o.f) + ' · ' : ''}${sp.ic} ${sp.nom}${o.d ? ' · ' + fmtDate(o.d, { day: 'numeric', month: 'long' }) : ''}</p>
      <div class="grid3" style="margin:10px 0"><div class="kpi"><div class="l">Distance</div><div class="v">${o.dist ? String(o.dist).replace('.', ',') + '<small> km</small>' : '—'}</div></div><div class="kpi"><div class="l">Durée</div><div class="v">${o.dur ? hmin(o.dur) : '—'}</div></div><div class="kpi"><div class="l">D+</div><div class="v">${o.dz != null ? o.dz + '<small> m</small>' : '—'}</div></div></div>
      <div class="trkmap" id="trkMap"></div><canvas id="trkAlt" class="trkalt" height="110"></canvas><div id="trkSplits"></div>
      <button class="btn pri w" style="margin-top:12px" onclick="rtUseShared()">🛰️ Faire ce parcours${P.at(-1)[3] > 0 ? ' contre son fantôme' : ' moi aussi'}</button>`);
    window.__sharedRoute = o; const fake = { id: '_shared_', trk: P.length }; window.__sharedTrk = P; setTimeout(() => trkDraw(fake), 80);
  }
}
function shareAppCard() {
  return `<div class="card" style="border-color:rgba(var(--acR),.55);background:linear-gradient(135deg,rgba(var(--acR),.14),rgba(56,189,248,.08))"><div class="row" style="gap:12px"><span style="font-size:30px">📣</span><div style="flex:1"><b>Partager Bogatyr à mes proches</b><div class="mu tiny">WhatsApp, Messages, Messenger, mail… ou un QR code à scanner.</div></div></div>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="shareAppNow()">📤 Envoyer le lien</button><button class="btn" onclick="shareAppQr()">🔳 QR code</button></div></div>`;
}
function shareAppNow() { sendShare({ url: APP_LINK, text: APP_PITCH }); }
async function shareAppQr() {
  try { await loadVendor('vendor/qrgen.min.js'); } catch (e) { return shareAppNow(); }
  const q = qrcode(0, 'M'); q.addData(APP_LINK); q.make();
  sheet(`<h2>🔳 Scanne pour installer Bogatyr</h2><p class="mu small">Ton proche ouvre l’appareil photo de son téléphone et vise ce code.</p>
    <div style="background:#fff;border-radius:18px;padding:16px;margin:12px auto;max-width:300px">${q.createSvgTag({ cellSize: 6, margin: 1, scalable: true })}</div>
    <div class="mu small" style="text-align:center;word-break:break-all">${APP_LINK}</div>
    <div class="card small" style="margin-top:12px;line-height:1.6"><b>Ensuite, pour l’avoir comme une vraie appli :</b><br>• <b>iPhone</b> : dans Safari, Partager › <b>Sur l’écran d’accueil</b><br>• <b>Android</b> : menu ⋮ › <b>Installer l’application</b></div>
    <button class="btn pri w" style="margin-top:10px" onclick="shareAppNow()">📤 Envoyer plutôt le lien</button>`);
}
/* ===================== COACH IA : bilans automatiques, progression des charges, test de clé ===================== */
/* historique des 3 dernières performances par exercice, pour proposer des charges réalistes */
function aiPerfHist(ids) {
  const out = {}, ss = [...S.sessions].sort((a, b) => b.date.localeCompare(a.date));
  for (const id of [...new Set(ids)].slice(0, 12)) { const h = [];
    for (const s of ss) { const it = (s.items || []).find(i => i.mv === id && (i.sets || []).some(z => z.done)); if (!it) continue;
      h.push({ date: s.date, series: it.sets.filter(z => z.done).map(z => (z.sec ? secTxt(z.sec) : z.reps) + (+z.kg ? '×' + z.kg + 'kg' : '')).join(', '), effort: s.rpe || undefined }); if (h.length >= 3) break; }
    out[id] = h; }
  return out;
}
/* charge proposée par l’IA bornée : jamais plus de +10 % sur le meilleur récent, arrondie à 0,5 kg */
function aiKg(id, kg) {
  if (!(kg > 0)) return 0; const lp = lastPerf(id), best = lp ? Math.max(0, ...lp.sets.map(z => +z.kg || 0)) : 0;
  const cap = best ? best * 1.1 : Math.max(20, (+S.profile.poids || 70) * 1.2);
  return Math.round(Math.min(kg, cap, 300) * 2) / 2;
}
async function aiTest() {
  const c = { prov: $('#aiProv').value, key: $('#aiKey').value.trim(), base: ($('#aiBase') || {}).value || '', model: ($('#aiModel') || {}).value || '' };
  if (!c.key) return toast('Colle d’abord une clé');
  try { localStorage.setItem(AIK, JSON.stringify(c)); } catch (e) {}
  toast('🔌 Test en cours…');
  try { const t = await aiCall('Réponds uniquement par le mot OK.', 'Test de connexion'); toast(`✅ Clé valide · modèle ${AI_USED}${/ok/i.test(t) ? '' : ' (réponse inattendue)'}`, 4000); }
  catch (e) { toast('❌ ' + (/key|API_KEY|401|403/i.test(e.message) ? 'Clé refusée : vérifie-la ou recrées-en une' : /quota|429|exhausted/i.test(e.message) ? 'Clé valide mais limite gratuite atteinte pour aujourd’hui' : e.message), 5000); }
}
/* bilan de 2-3 lignes juste après une séance, comparé à la précédente du même type */
function aiDebriefSoon(s) { if (!aiAutoOn() || !s || s.date !== today() || s.ai) return; setTimeout(() => aiDebrief(s.id).catch(() => {}), 1500); }
async function aiDebrief(id, force) {
  const s = S.sessions.find(x => x.id === id); if (!s || (s.ai && !force)) return;
  const prev = [...S.sessions].filter(x => x.id !== id && x.sport === s.sport && x.date <= s.date && (!s.nom || x.nom === s.nom || !x.nom)).sort((a, b) => b.date.localeCompare(a.date))[0];
  const d = x => x && { date: x.date, nom: x.nom, min: x.dur, effort: x.rpe, km: distKm(x) ? +distKm(x).toFixed(2) : undefined, exos: (x.items || []).map(it => `${it.n || mvName(it)}: ${it.sets.filter(z => z.done).map(z => (z.sec ? secTxt(z.sec) : z.reps) + (+z.kg ? '×' + z.kg + 'kg' : '')).join(', ')}`).slice(0, 10), note: x.note || undefined };
  const txt = await aiCall(AI_SYS, `Contexte (JSON) :\n${aiContext()}\n\nSéance qui vient d’être faite : ${JSON.stringify(d(s))}\nSéance précédente comparable : ${JSON.stringify(d(prev) || null)}\n\nFais un bilan très court (3 lignes maximum, sans titre) : 1 point fort concret, 1 point à surveiller, et quoi faire la prochaine fois (charges ou répétitions précises si c’est de la musculation).`);
  const x = S.sessions.find(y => y.id === id); if (!x) return;
  x.ai = txt.trim().slice(0, 700); save();
  toast('🤖 Le bilan du coach est prêt : ouvre la séance', 3500);
  if ($('#aiDeb_' + id)) $('#aiDeb_' + id).outerHTML = aiSessBox(x);
}
function aiSessBox(s) {
  if (s.ai) return `<div class="aibox" id="aiDeb_${s.id}" style="margin-top:10px"><div class="mu tiny" style="margin-bottom:4px">🤖 Le mot du coach</div>${mdLite(s.ai)}</div>`;
  if (!aiOn() || !s.sport) return '';
  return `<div id="aiDeb_${s.id}" style="margin-top:10px"><button class="btn sm" onclick="this.disabled=true;this.textContent='🤖 Analyse…';aiDebrief('${s.id}',1).catch(e=>{toast('⚠️ '+e.message,4000);this.disabled=false;this.textContent='🤖 Bilan du coach'})">🤖 Bilan du coach</button></div>`;
}
function aiWeekKey() { const n = new Date(), m = monday(n); if (n.getDay() === 0 && n.getHours() >= 18) return ymd(m); if (n.getDay() >= 1 && n.getDay() <= 2) { m.setDate(m.getDate() - 7); return ymd(m); } return null; }
function aiWeekCheck() {
  const k = aiWeekKey(); if (!k || AI_WK_BUSY || !aiAutoOn() || (S.aiWeek && S.aiWeek.k === k)) return;
  const e = new Date(k + 'T12:00:00'); e.setDate(e.getDate() + 6); const ke = ymd(e), W = S.sessions.filter(x => x.date >= k && x.date <= ke);
  if (!W.length) return; AI_WK_BUSY = true;
  aiCall(AI_SYS, `Données (JSON) :\n${aiContext()}\n\nFais le récap de ma semaine du ${k} au ${ke} (${W.length} séance${W.length > 1 ? 's' : ''}) en 5 lignes maximum : bilan chiffré (séances, temps, records éventuels), 1 point fort, 1 point à améliorer, et l’objectif concret pour la semaine qui vient. Ton motivant, sans titre.`)
    .then(t => { S.aiWeek = { k, t: t.trim().slice(0, 1200), d: today() }; save(); if (route.v === 'home') render(); }).catch(() => {}).finally(() => { AI_WK_BUSY = false; });
}
function aiWeekCard() {
  try { aiWeekCheck(); } catch (e) {}
  const w = S.aiWeek; if (!w || w.hide || (Date.now() - new Date(w.d + 'T12:00:00')) / 864e5 > 4) return '';
  return `<div class="card aibox" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px"><b>🤖 Récap de la semaine</b><button class="btn sm ghost" onclick="S.aiWeek.hide=1;save();render()" aria-label="Masquer">✕</button></div>${mdLite(w.t)}<button class="btn sm" style="margin-top:8px" onclick="openCoach()">💬 En parler au coach</button></div>`;
}
/* modération : signaler un pseudo insultant ou inapproprié (3 signalements = pseudo remplacé automatiquement) */
async function socReport(id, p) {
  if (!SO().uid) return toast('Crée ton profil de classement pour pouvoir signaler');
  if (!await ask(`Signaler « ${p} » comme insultant ou inapproprié ?\nÀ partir de 3 signalements, le pseudo est remplacé automatiquement.`)) return;
  try { await api('/report', { ...auth(), t: id }); toast('Merci, signalement envoyé'); } catch (e) { toast('⚠️ ' + e.message); }
}
// ---- conseils automatiques (règles simples, sans IA)
function coachTips() {
  const T = [], L = loadStats(), r = readyToday(), last = S.sessions.slice(-3), t = S.tests.at(-1);
  if (r) T.push([MODE[r.mode][0], MODE[r.mode][2]]);
  else T.push(['📝', 'Indique ta forme du jour : la séance sera ajustée automatiquement.']);
  if (L.ratio != null && L.hist) {
    if (L.ratio > 1.5) T.push(['⚠️', `Charge de la semaine bien plus haute que d’habitude (×${fr(L.ratio, 1)}). Allège les prochains jours pour limiter le risque de blessure.`]);
    else if (L.ratio < 0.8) T.push(['📉', 'Charge en baisse par rapport à tes 4 dernières semaines : reprends progressivement ton rythme.']);
    else T.push(['✅', 'Charge d’entraînement équilibrée par rapport à tes 4 dernières semaines.']);
  }
  if (last.length >= 2 && last.slice(-2).every(x => +x.rpe >= 9)) T.push(['😮‍💨', 'Tes 2 dernières séances étaient très dures (effort 9–10/10). Prévois une séance légère ou un jour de repos.']);
  // mouvements qui stagnent : 3 séances sans progrès de charge → décharge de 10 %
  const stall = []; const byMv = {};
  S.sessions.slice(-30).forEach(s => (s.items || []).forEach(it => { const b = Math.max(0, ...it.sets.filter(z => z.done && z.kg).map(z => +z.kg)); if (b) (byMv[it.mv] = byMv[it.mv] || []).push(b); }));
  Object.entries(byMv).forEach(([mv, v]) => { if (v.length >= 4 && Math.max(...v.slice(-3)) <= v[v.length - 4]) stall.push(mv); });
  if (stall.length) T.push(['🔁', `Stagnation sur ${stall.slice(0, 3).map(m => mvName({ mv: m })).join(', ')} : baisse la charge de 10 % pendant une semaine puis repars (décharge).`]);
  if (t) { const days = Math.round((Date.now() - parseD(t.date)) / 864e5); if (days > 42) T.push(['🧪', `Ton dernier test date de ${days} jours : refais-le pour mettre à jour niveaux et exercices.`]); }
  else T.push(['🧪', 'Fais le test de capacités : niveaux, exercices et conseils seront personnalisés.']);
  const imp = S.sessions.filter(x => x.ext).length; if (!imp) T.push(['⌚', 'Importe tes activités Garmin ou Strava pour que le coach tienne compte de tout ton entraînement.']);
  return T;
}
function aiSaveCfg() {
  const c = { prov: $('#aiProv').value, key: $('#aiKey').value.trim(), base: ($('#aiBase') || {}).value || '', model: ($('#aiModel') || {}).value || '' };
  try { localStorage.setItem(AIK, JSON.stringify(c)); } catch (e) {}
  toast(c.key ? '🤖 Clé enregistrée sur cet appareil' : 'Clé supprimée'); openCoach();
}
async function aiCall(system, user, json, hist) {
  throw new Error('Coach IA retiré'); // v18.1
  const c = aiCfg(); if (!c.key) throw new Error('Aucune clé IA'); if (!(await consentOk('ai'))) throw new Error('Accord nécessaire pour utiliser le coach IA');
  const H = (hist || []).slice(-12);
  if ((c.prov || 'gemini') === 'gemini') {
    const models = c.model ? [c.model] : ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite']; /* « latest » = toujours le dernier modèle Flash de Google */
    let err;
    for (const m of models) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [...H.map(x => ({ role: x.r === 'm' ? 'model' : 'user', parts: [{ text: x.t }] })), { role: 'user', parts: [{ text: user }] }], generationConfig: { temperature: .6, maxOutputTokens: 2048, ...(json ? { responseMimeType: 'application/json' } : {}) } }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { const t = (((d.candidates || [])[0] || {}).content || {}).parts; if (t) { AI_USED = m; return t.map(p => p.text || '').join(''); } err = new Error('Réponse vide'); continue; }
      err = new Error((d.error && d.error.message) || 'Erreur ' + r.status); if (r.status === 401 || r.status === 403 || (r.status === 400 && /key|API_KEY/i.test(err.message))) break;
    }
    throw err;
  }
  const base = (c.base || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
  const r = await fetch(base + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.key },
    body: JSON.stringify({ model: c.model || 'llama-3.3-70b-versatile', temperature: .6, messages: [{ role: 'system', content: system }, ...H.map(x => ({ role: x.r === 'm' ? 'assistant' : 'user', content: x.t })), { role: 'user', content: user }], ...(json ? { response_format: { type: 'json_object' } } : {}) }) });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error((d.error && (d.error.message || d.error)) || 'Erreur ' + r.status);
  AI_USED = c.model || 'llama-3.3-70b-versatile'; return d.choices[0].message.content;
}
// contexte envoyé à l'IA : résumé, sans nom ni données superflues
function aiContext() {
  const P = S.profile, t = S.tests.at(-1), L = loadStats(), r = readyToday(), nx = nextProgSession(), d28 = (() => { const d = new Date(); d.setDate(d.getDate() - 28); return ymd(d); })();
  const ses = S.sessions.filter(x => x.date > d28).slice(-40).map(x => ({ date: x.date, sport: x.sport, nom: x.nom || '', min: x.dur, effort: x.rpe, km: distKm(x) ? +distKm(x).toFixed(1) : undefined, kcal: kc(x) || undefined, fc: x.ext && x.ext.hr || undefined,
    exos: x.items ? x.items.map(it => `${it.n || mvName(it)}: ${it.sets.filter(z => z.done).map(z => (z.sec ? secTxt(z.sec) : z.reps) + (z.kg ? '×' + z.kg + 'kg' : '')).join(', ')}`).slice(0, 8) : undefined }));
  return JSON.stringify({ sante: S.aiHealth && S.health && S.health.done ? { antecedents: (S.health.items || []).map(h => ({ zone: h.zone, type: h.type, date: h.date, etat: h.status, protection: ['aucune', 'vigilance', 'prudence', 'stricte'][hLevel(h)] })), conditions: Object.keys(S.health.conds || {}).filter(k => S.health.conds[k]) } : null, profil: { age: P.age, sexe: P.sexe, poids: P.poids, taille: P.taille, objectif: OBJ[P.obj], seances_semaine_voulues: P.jours, materiel: P.mat, sports_pratiques: (P.pratique || []).map(k => SPEC[k] && SPEC[k].nom) },
    test: t ? { date: t.date, niveau: t.levelTxt, scores_sur_5: Object.fromEntries(Object.entries(t.scores).map(([k, v]) => [QUAL[k], v])), mesures: t.res } : null,
    forme_du_jour: r ? { sommeil: r.sleep, energie: r.energy, courbatures: r.sore, stress: r.stress, note_sur_5: +r.avg.toFixed(1) } : null,
    charge: { semaine: L.acute, moyenne_4_semaines: L.chronic, ratio: L.ratio && +L.ratio.toFixed(2) },
    programme: S.prog ? { nom: (PROGRAMS.find(p => p.id === S.prog.id) || {}).nom, faites: S.prog.done.length } : null,
    prochaine_seance: nx ? { nom: nx.s.nom, sport: nx.s.sport, exercices: (nx.s.items || []).map(it => ({ id: it.mv, nom: mvName(it), series: it.sets, reps: it.reps, sec: it.sec, repos: it.rest })), blocs: nx.s.blocks } : null,
    seances_28_jours: ses });
}
function aiThread() {
  const C = S.aiChat || []; if (!C.length) return '';
  return `<div class="aichat">${C.map(x => x.r === 'u' ? `<div class="aim u">${esc(x.t)}</div>` : `<div class="aim m aibox">${mdLite(x.t)}</div>`).join('')}</div><button class="btn sm ghost" style="margin-top:6px" onclick="aiReset()">🗑 Nouvelle conversation</button>`;
}
function aiReset() { S.aiChat = []; save(); const o = $('#aiOut'); if (o) o.innerHTML = ''; }
async function aiAsk(kind) {
  const out = $('#aiOut'); if (!out) return;
  const q = kind === 'chat' ? ($('#aiQ').value || '').trim() : '';
  if (kind === 'chat' && !q) return;
  const prompt = { week: 'Analyse mes 4 dernières semaines : points positifs, points à corriger, et 3 actions précises pour la semaine prochaine (fréquence, intensité, récupération, exercices).',
    plan: 'Propose ma semaine idéale (jours, type de séance, durée, intensité) en tenant compte de mon objectif, de ma forme, de ma charge et de mes sports pratiqués.', chat: q }[kind];
  const C = S.aiChat = (S.aiChat || []).slice(-16), hist = C.map(x => ({ r: x.r, t: x.t }));
  C.push({ r: 'u', t: AI_LBL[kind] || q, d: today() }); if ($('#aiQ')) $('#aiQ').value = '';
  out.innerHTML = aiThread() + '<div class="aiload"><i></i><i></i><i></i> Le coach réfléchit…</div>'; haptic(8); out.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  try {
    const txt = await aiCall(AI_SYS + ' Tu peux rebondir sur les échanges précédents de la conversation.', `Données de l’utilisateur à jour (JSON) :\n${aiContext()}\n\nDemande : ${prompt}`, false, hist);
    C.push({ r: 'm', t: txt.slice(0, 4000), d: today() }); S.aiLast = { date: today(), kind, txt: txt.slice(0, 4000) }; save();
    out.innerHTML = aiThread(); const lm = [...out.querySelectorAll('.aim')].pop(); if (lm) lm.scrollIntoView({ block: 'start', behavior: 'smooth' });
  } catch (e) { C.pop(); save(); out.innerHTML = aiThread() + `<div class="tip" style="border-color:rgba(244,63,94,.4);color:#fda4af">⚠️ ${esc(e.message)}${/quota|429|rate|exhausted/i.test(e.message) ? '<br>Limite gratuite atteinte : réessaie plus tard.' : /key|API_KEY|401|403/i.test(e.message) ? '<br>Vérifie ta clé dans les réglages ci-dessous.' : ''}</div>`; }
}
// l'IA ajuste la prochaine séance : uniquement des exercices de la bibliothèque, valeurs bornées
async function aiAdapt() {
  const nx = nextProgSession(), out = $('#aiOut'); if (!out) return;
  if (!nx || !nx.s.items) { out.innerHTML = '<div class="tip">Aucune séance de musculation à adapter : lance un programme ou une préparation sportive.</div>'; return; }
  out.innerHTML = '<div class="aiload"><i></i><i></i><i></i> Adaptation de la séance…</div>';
  const ids = LIB.filter(m => SPORTS[m.s].kind === 'force').map(m => m.id);
  const hx = aiPerfHist((nx.s.items || []).map(it => it.mv));
  const prompt = `Adapte la prochaine séance à ma forme du jour, à ma charge et à mon test. Garde la même logique. Pour chaque exercice, propose la CHARGE (kg) d’après mon historique ci-dessous (progression douce : +2,5 à 5 % si toutes les séries ont été réussies, maintien sinon, −10 % si forme basse ou douleur ; 0 si poids du corps ou inconnu). Historique par exercice (du plus récent au plus ancien) : ${JSON.stringify(hx)}. Réponds UNIQUEMENT en JSON : {"resume":"une phrase","items":[{"id":"identifiant","series":3,"reps":10,"sec":0,"kg":40,"repos":60,"note":"conseil court"}]}. Utilise "reps" OU "sec" (l’autre à 0). Identifiants autorisés : ${ids.join(',')}.`;
  try {
    const raw = await aiCall(AI_SYS, `Données (JSON) :\n${aiContext()}\n\n${prompt}`, true);
    const j = JSON.parse(raw.replace(/^```json|```$/g, '').trim());
    const items = (j.items || []).filter(x => ids.includes(x.id)).slice(0, 10).map(x => { const sec = clamp(Math.round(+x.sec || 0), 0, 600), it = { mv: x.id, sets: clamp(Math.round(+x.series || 3), 1, 8), rest: clamp(Math.round(+x.repos || 60), 0, 300), note: String(x.note || '').slice(0, 140) }; if (sec >= 5) it.sec = sec; else it.reps = clamp(Math.round(+x.reps || 10), 1, 50); it.kg = aiKg(x.id, +x.kg); return it; });
    if (!items.length) throw new Error('Proposition inutilisable, réessaie.');
    window.AI_SESS = { nom: nx.s.nom + ' · adaptée IA', sport: nx.s.sport, items: items.map(it => ({ mv: it.mv, rest: it.rest, note: it.note, sets: Array.from({ length: it.sets }, () => it.sec ? { sec: it.sec, ...(it.kg ? { kg: it.kg } : {}) } : { reps: it.reps, kg: it.kg || '' }) })), key: nx.s.key };
    out.innerHTML = `<div class="aibox"><b>🤖 ${esc(String(j.resume || 'Séance adaptée'))}</b><div class="spl">${items.map(it => `<div class="spi">${mvImg(it.mv, 'thumb')}<span><b>${esc(mvName(it))}</b><small>${it.sets} × ${it.sec ? secTxt(it.sec) : it.reps}${it.kg ? ' à <b>' + frDec(it.kg) + ' kg</b>' : ''} · repos ${it.rest} s${it.note ? ' · ' + esc(it.note) : ''}</small></span></div>`).join('')}</div>
      <div class="grid2" style="margin-top:12px"><button class="btn pri" onclick="closeSheet();startLive(AI_SESS,{src:{type:'prog',key:AI_SESS.key}})">${ic('play')}Lancer</button><button class="btn" onclick="aiAdapt()">↻ Autre</button></div></div>`;
  } catch (e) { out.innerHTML = `<div class="tip" style="border-color:rgba(244,63,94,.4);color:#fda4af">⚠️ ${esc(e.message)}</div>`; }
}
function openCoach() {
  const r = readyToday(), L = loadStats(), c = aiCfg(), tips = coachTips();
  const g = L.ratio == null ? 0 : clamp(L.ratio / 2, 0, 1);
  let h = `<h2>🧭 Coach</h2><p class="mu small">Adapte tes séances à ta forme, ta charge et ton test.</p>
    <div class="card" style="margin-top:10px"><div class="row"><div style="font-size:30px">${r ? MODE[r.mode][0] : '📝'}</div><div style="flex:1"><b>Forme du jour : ${readiness().score}/100</b><div class="mu small">${r ? `${MODE[r.mode][1]} · ressenti ${fr(r.avg, 1)}/5` : 'Ressenti pas encore renseigné'}</div></div><button class="btn sm" onclick="readyForm()">${r ? 'Modifier' : 'Renseigner'}</button></div>
    <button class="btn pri w" style="margin-top:12px" onclick="closeSheet();startAdapted()">${ic('play')}Séance adaptée à ma forme</button></div>
    <div class="card"><b>Charge d’entraînement</b><div class="mu tiny" style="margin-top:2px">Effort ressenti × durée · 7 jours comparés à la moyenne de 4 semaines</div>
      ${L.hist ? `<div class="gauge"><i style="left:${g * 100}%"></i></div><div class="row mu tiny" style="justify-content:space-between"><span>Sous-charge</span><span>Équilibrée</span><span>Risque</span></div>` : `<div class="tip" style="margin-top:10px">Pas encore assez d’historique pour juger (${L.span || 0} jour${(L.span || 0) > 1 ? 's' : ''} sur 21 nécessaires) : la jauge s’affichera ensuite. En attendant, fie-toi à tes sensations.</div>`}
      <div class="grid3" style="margin-top:10px"><div class="kpi"><div class="l">7 jours</div><div class="v" style="font-size:18px">${L.acute}</div></div><div class="kpi"><div class="l">Moy. / sem.</div><div class="v" style="font-size:18px">${L.chronic}</div></div><div class="kpi"><div class="l">Ratio</div><div class="v" style="font-size:18px">${L.ratio == null || !L.hist ? '—' : fr(L.ratio, 2)}</div></div></div></div>
    <div class="grid2"><button class="btn" onclick="painForm()">🩹 Douleurs${activePain().length ? ' (' + activePain().length + ')' : ''}</button><button class="btn" onclick="eventForm()">🎯 Objectif${S.event ? ' ✓' : ''}</button></div>${eventCard()}${zonesCard()}
    <h3 class="sec">Conseils du coach</h3><div class="card">${tips.map(([e, t]) => `<div class="tipline"><span>${e}</span><p>${esc(t)}</p></div>`).join('')}</div>
    <p class="mu tiny" style="margin:10px 2px">Tous ces conseils sont calculés sur ton téléphone, à partir de tes séances, de ta forme et de ton test. Rien n’est envoyé à une IA.</p>`;
  sheet(h);
}
async function shareSession(s) {
  const o = { v: 1, from: S.profile.prenom || '', nom: s.nom, sport: s.sport, items: s.items ? normItems(s.items) : null, blocks: s.blocks || null };
  const url = appUrl() + '#s=' + await pack(o), text = `💪 ${o.from ? o.from + ' te partage' : 'Séance partagée'} : « ${s.nom} » sur Bogatyr`;
  if (navigator.share) { try { await navigator.share({ title: 'Séance Bogatyr', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('🔗 Lien copié : envoie-le à tes amis'); } catch (e) { prompt('Copie ce lien :', url); }
}
function shareApp() { return shareAppNow(); }
function syncScrollLock() {
  const need = !!document.querySelector('#sheetBg, #live, .mg-splash');
  if (need === SCROLL_LOCK.on) return;
  const b = document.body;
  if (need) { SCROLL_LOCK.y = window.scrollY; Object.assign(b.style, { position: 'fixed', top: -SCROLL_LOCK.y + 'px', left: '0', right: '0', width: '100%' }); }
  else { Object.assign(b.style, { position: '', top: '', left: '', right: '', width: '', overflow: '' }); window.scrollTo(0, SCROLL_LOCK.y); }
  SCROLL_LOCK.on = need;
}

// ===================== v17.6 : fil d'activités des amis, recherche par pseudo, demandes d'ami =====================
// Partagé (si tu l'actives) : sport, nom, durée, date, exercices (séries, répétitions, charge max) et records — avec tes amis acceptés seulement.
// Jamais : santé, douleurs, poids, GPS, vidéos, données Strava. Effacé du serveur au bout de 30 jours.
let FEED = null, FRL = null;
const SP_EMO = { muscu: '🏋️', course: '🏃', velo: '🚴', natation: '🏊', marche: '🚶', hiit: '⚡', mobilite: '🧘', foot: '⚽', rugby: '🏉', basket: '🏀', tennis: '🎾', combat: '🥊', escalade: '🧗', ski: '⛷️', trail: '⛰️', ergo: '🚣', aviron: '🚣', danse: '💃', calisthenie: '🤸' };
function filHtml() {
  const O = SO(); let h = `<div class="grid2" style="margin-top:8px"><button class="btn" onclick="amiSearch()">🔍 Trouver des amis</button><button class="btn" onclick="amiList()">👥 Mes amis${FEED && FEED.rq ? ` <span class="pill" style="background:#ef4444;color:#fff">${FEED.rq}</span>` : ''}</button></div>`;
  if (!O.feedAsked) h += `<div class="card" style="border-color:var(--ac)"><b>📣 Partager tes séances avec tes amis ?</b><div class="small" style="margin-top:4px;line-height:1.5">Tes amis acceptés verront le sport, le nom, la durée, les exercices et tes records. <b>Jamais</b> ta santé, tes douleurs, ton poids, ta position GPS, tes vidéos ni tes activités Strava. Effacé au bout de 30 jours.</div>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="feedSet(true)">Oui, partager</button><button class="btn ghost" onclick="feedSet(false)">Pas maintenant</button></div></div>`;
  else if (!O.feed) h += `<div class="card small">Tes séances ne sont pas partagées. <a onclick="feedSet(true)">Les partager avec mes amis</a></div>`;
  if (!FEED) { setTimeout(feedLoad, 0); return h + '<div class="mu small" style="padding:14px 4px">Chargement du fil…</div>'; }
  if (FEED.err) return h + `<div class="card small">⚠️ ${esc(FEED.err)} <a onclick="FEED=null;render()">Réessayer</a></div>`;
  if (!FEED.rows.length) return h + `<div class="empty" style="margin-top:14px">Pas encore d’activité.<br><span class="small">Ajoute des amis, ou partage ton lien d’invitation.</span><br><button class="btn sm" style="margin-top:10px" onclick="amiInvite()">📨 Mon lien d’ami</button></div>`;
  return h + FEED.rows.map(actCard).join('') + `<div class="mu tiny" style="text-align:center;margin:10px 0">Les activités restent 30 jours.</div>`;
}
function actCard(a) {
  const ago = daysSince(a.d), when = ago <= 0 ? 'aujourd’hui' : ago === 1 ? 'hier' : `il y a ${ago} j`, ex = (a.ex || []).slice(0, 5);
  const line = e => `${esc(e.n)} : ${e.s ? e.s + ' série' + (e.s > 1 ? 's' : '') : ''}${e.r ? ` · ${e.r} rép.` : ''}${e.sec ? ` · ${mmss(e.sec)}` : ''}${e.kg ? ` · ${String(e.kg).replace('.', ',')} kg` : ''}`;
  return `<div class="card act"><div class="row" style="gap:10px"><span style="font-size:26px">${a.who.a || '💪'}</span><div style="flex:1;min-width:0"><b>${esc(a.who.p)}</b>${a.me ? ' <span class="mu tiny">(toi)</span>' : ` <span class="mu tiny">#${a.who.tag}</span>`}<div class="mu tiny">${when}</div></div>${a.me ? `<button class="btn sm ghost" onclick="actDel('${a.k}')" aria-label="Retirer cette activité du fil">✕</button>` : ''}</div>
    <div style="margin-top:8px"><b>${SP_EMO[a.sp] || '💪'} ${esc(a.n)}</b><div class="mu small">${a.dur ? a.dur + ' min' : ''}${a.km ? ` · ${String(a.km).replace('.', ',')} km` : ''}</div></div>
    ${ex.length ? `<div class="small" style="margin-top:6px;line-height:1.55">${ex.map(line).join('<br>')}${(a.ex || []).length > 5 ? `<br><span class="mu">+ ${a.ex.length - 5} exercice${a.ex.length - 5 > 1 ? 's' : ''}</span>` : ''}</div>` : ''}
    ${(a.pr || []).length ? `<div class="small" style="margin-top:6px">🏆 ${a.pr.map(esc).join(' · ')}</div>` : ''}
    <div class="row" style="gap:6px;margin-top:10px">${['👏', '🔥', '💪'].map(e => `<button class="chip ${a.mine === e ? 'on' : ''}" onclick="actReact('${a.who.id}','${a.k}','${e}')" aria-label="Réagir ${e}">${e}${a.r && a.r[e] ? ' ' + a.r[e] : ''}</button>`).join('')}</div></div>`;
}
async function feedLoad() { try { FEED = await api('/feed', auth()); SO().rqN = FEED.rq || 0; } catch (e) { FEED = { err: e.message, rows: [] }; } if (SOCT === 'fil') render(); }
async function feedSet(on) {
  const O = SO(); if (on && !(await consentOk('feed'))) return; O.feedAsked = 1; O.feed = !!on; save();
  try { await socEnsure(null, true); if (on) { const L0 = (S.sessions || []).filter(s => daysSince(s.date) <= 7).slice(-3); for (const s of L0) await actShare(s, true); } FEED = null; render(); toast(on ? '✓ Tes séances seront partagées avec tes amis' : 'D’accord, rien n’est partagé'); } catch (e) { toast('⚠️ ' + e.message, 4000); }
}
// résumé d'une séance pour le fil (aucune donnée de santé, de GPS ni de Strava)
function actOf(s) {
  const ex = (s.items || []).map(it => { const D = (Array.isArray(it.sets) ? it.sets : []).filter(z => z.done); if (!D.length) return null; return { n: mvName(it), s: D.length, r: D.reduce((a, z) => a + (+z.reps || 0), 0), kg: Math.max(0, ...D.map(z => +z.kg || 0)), sec: D.reduce((a, z) => a + (+z.sec || 0), 0) }; }).filter(Boolean);
  // records battus : meilleure charge estimée (kg × (1 + rép./30)) supérieure à toutes les séances précédentes
  const e1 = z => (+z.kg || 0) * (1 + (+z.reps || 0) / 30), pr = [];
  (s.items || []).forEach(it => { const D = (Array.isArray(it.sets) ? it.sets : []).filter(z => z.done && +z.kg > 0); if (!D.length) return; const b = D.reduce((a, z) => e1(z) > e1(a) ? z : a);
    const prev = (S.sessions || []).filter(x => x !== s && x.date <= s.date && x.id !== s.id).flatMap(x => (x.items || []).filter(i => i.mv === it.mv).flatMap(i => (Array.isArray(i.sets) ? i.sets : []).filter(z => z.done)));
    if (prev.length && e1(b) > Math.max(...prev.map(e1)) + .01) pr.push(`${mvName(it)} : ${String(b.kg).replace('.', ',')} kg × ${b.reps}`); });
  return { d: s.date, sp: s.sport, n: s.nom || (SPORTS[s.sport] || {}).nom || 'Séance', dur: Math.round(+s.dur || 0), km: +s.dist || 0, ex, pr: (Array.isArray(pr) ? pr : []).slice(0, 5).map(String) };
}
async function actShare(s, quiet) {
  const O = SO(); if (!O.uid || !O.feed || !SRV() || !s || s.ext) return; // Strava et imports : jamais montrés aux autres
  try { await api('/act', { ...auth(), sid: String(s.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 24), ts: s.ts || Date.now(), act: actOf(s) }); FEED = null; } catch (e) { if (!quiet) toast('Fil d’amis : ' + e.message, 3000); }
}
async function actDel(k) { if (!(await ask('Retirer cette activité du fil de tes amis ?', { ok: 'Retirer' }))) return; try { await api('/act', { ...auth(), k }, 'DELETE'); FEED = null; render(); } catch (e) { toast('⚠️ ' + e.message); } }
async function actReact(t, k, e) { try { await api('/react', { ...auth(), t, k, e }); const a = FEED && FEED.rows.find(x => x.k === k); if (a) { a.r = a.r || {}; if (a.mine) a.r[a.mine] = Math.max(0, (a.r[a.mine] || 1) - 1); if (a.mine === e) a.mine = null; else { a.mine = e; a.r[e] = (a.r[e] || 0) + 1; } } render(); haptic(10); } catch (x) { toast('⚠️ ' + x.message); } }
// ---- recherche
function amiSearch() {
  const O = SO();
  sheet(`<h2>🔍 Trouver des amis</h2><input class="in" id="amQ" placeholder="Pseudo (3 lettres minimum)" autocomplete="off" oninput="clearTimeout(window.__amT);window.__amT=setTimeout(amiFind,400)"><div id="amR" class="mu small" style="margin-top:8px">Seules les personnes qui ont choisi d’être trouvables apparaissent.</div>
    <label class="row tgl" style="margin-top:14px"><span style="flex:1">Être trouvable par mon pseudo <small class="mu">(${esc(O.pseudo || '')} #${(O.uid || '').slice(0, 4).toUpperCase()})</small></span><input type="checkbox" ${O.find ? 'checked' : ''} onchange="amiFindable(this.checked)"></label>
    <button class="btn w" style="margin-top:10px" onclick="amiInvite()">📨 Envoyer mon lien d’ami</button><div class="mu tiny" style="margin-top:6px">Le lien marche même si tu n’es pas trouvable.</div>`);
  setTimeout(() => { const e = $('#amQ'); if (e) e.focus(); }, 200);
}
async function amiFind() {
  const q = ($('#amQ') || {}).value || '', R = $('#amR'); if (!R) return; if (q.trim().length < 3) { R.innerHTML = 'Tape au moins 3 caractères.'; return; }
  try { const r = await api('/fr/find', { ...auth(), q }); R.innerHTML = r.rows.length ? r.rows.map(x => `<div class="li"><span class="em">${x.a || '💪'}</span><span class="t"><b>${esc(x.p)}</b><small>#${x.tag}</small></span>${x.st === 'ami' ? '<span class="pill">Ami ✓</span>' : x.st === 'envoyee' ? '<span class="pill">Demande envoyée</span>' : x.st === 'recue' ? `<button class="btn sm pri" onclick="amiAct('ok','${x.id}')">Accepter</button>` : `<button class="btn sm pri" onclick="amiAct('req','${x.id}',this)">Ajouter</button>`}</div>`).join('') : 'Personne trouvé. Ton ami doit avoir activé « Être trouvable », ou envoie-lui ton lien.'; }
  catch (e) { R.innerHTML = '⚠️ ' + esc(e.message); }
}
async function amiFindable(on) { const O = SO(); O.find = !!on; save(); try { await socEnsure(null, true); toast(on ? '✓ Tu es trouvable par ton pseudo' : 'Tu n’apparais plus dans la recherche'); } catch (e) { toast('⚠️ ' + e.message); } }
async function amiAct(a, t, btn) {
  if (a === 'block' && !(await ask('Bloquer cette personne ?\n\nElle ne pourra plus t’envoyer de demande ni voir tes activités. Elle n’est pas prévenue.', { ok: 'Bloquer', danger: true }))) return;
  if (a === 'del' && !(await ask('Retirer cet ami ?\n\nVous ne verrez plus vos activités respectives.', { ok: 'Retirer' }))) return;
  try { const r = await api('/fr/' + a, { ...auth(), t }); FEED = null; FRL = null; if (btn) { btn.outerHTML = `<span class="pill">${r.st === 'ami' ? 'Ami ✓' : 'Demande envoyée'}</span>`; } else amiList(); toast({ req: r.st === 'ami' ? '✓ Vous êtes amis' : '✓ Demande envoyée', ok: '✓ Ami ajouté', no: 'Demande refusée', del: 'Ami retiré', block: 'Personne bloquée' }[a] || '✓'); }
  catch (e) { toast('⚠️ ' + e.message); }
}
async function amiList() {
  sheet('<h2>👥 Mes amis</h2><div class="mu small">Chargement…</div>');
  try { FRL = await api('/fr/list', auth()); SO().rqN = FRL.rq.length; save(); } catch (e) { sheet(`<h2>👥 Mes amis</h2><div class="card small">⚠️ ${esc(e.message)}</div>`); return; }
  const row = (x, btns) => `<div class="li"><span class="em">${x.a || '💪'}</span><span class="t"><b>${esc(x.p)}</b><small>#${x.tag}</small></span>${btns}</div>`;
  sheet(`<h2>👥 Mes amis</h2>
    ${FRL.rq.length ? `<h3 class="sec">Demandes reçues</h3>${FRL.rq.map(x => row(x, `<button class="btn sm pri" onclick="amiAct('ok','${x.id}')">Accepter</button><button class="btn sm ghost" onclick="amiAct('no','${x.id}')" aria-label="Refuser">✕</button><button class="btn sm ghost" onclick="amiAct('block','${x.id}')" aria-label="Bloquer">🚫</button>`)).join('')}` : ''}
    <h3 class="sec">Amis (${FRL.fr.length})</h3>${FRL.fr.length ? FRL.fr.map(x => row(x, `<button class="btn sm ghost" onclick="amiMenu('${x.id}','${esc(x.p).replace(/'/g, '')}')" aria-label="Options">⋯</button>`)).join('') : '<div class="mu small">Pas encore d’ami. <a onclick="amiSearch()">Chercher</a> ou <a onclick="amiInvite()">envoyer ton lien</a>.</div>'}
    ${FRL.sq.length ? `<h3 class="sec">Demandes envoyées</h3>${FRL.sq.map(x => row(x, `<button class="btn sm ghost" onclick="amiAct('del','${x.id}')">Annuler</button>`)).join('')}` : ''}
    <div class="grid2" style="margin-top:12px"><button class="btn sm" onclick="amiSearch()">🔍 Chercher</button><button class="btn sm" onclick="amiInvite()">📨 Mon lien</button></div>
    <label class="row tgl" style="margin-top:10px"><span style="flex:1">Partager mes séances avec mes amis</span><input type="checkbox" ${SO().feed ? 'checked' : ''} onchange="feedSet(this.checked)"></label>`);
}
function amiMenu(id, p) {
  sheet(`<h2>${esc(p)}</h2><button class="li" onclick="amiAct('del','${id}')"><span class="em">➖</span><span class="t"><b>Retirer de mes amis</b></span></button>
    <button class="li" style="margin-top:8px" onclick="amiAct('block','${id}')"><span class="em">🚫</span><span class="t"><b>Bloquer</b><small>Plus de demande ni d’activité visible</small></span></button>
    <button class="li" style="margin-top:8px" onclick="socReport('${id}','${p}')"><span class="em">⚠️</span><span class="t"><b>Signaler le pseudo</b><small>Pseudo injurieux ou inapproprié</small></span></button>`);
}
function amiInvite() {
  const O = SO(); if (!O.uid) return toast('Crée d’abord ton profil'); const url = `${location.origin}${location.pathname}?ami=${O.uid}`, t = `Ajoute-moi en ami sur Bogatyr : ${O.pseudo} #${O.uid.slice(0, 4).toUpperCase()}`;
  if (navigator.share) navigator.share({ title: 'Bogatyr', text: t, url }).catch(() => {}); else copyTxt(t + ' ' + url, 'Lien copié');
}
async function amiFromLink(id) {
  const O = SO(); if (id === O.uid) return;
  if (!O.uid) { S.pendingAmi = id; save(); toast('Crée ton profil d’amis (onglet Amis) pour accepter l’invitation', 5000); return; }
  if (await ask('Envoyer une demande d’ami à la personne qui t’a invité ?', { ok: 'Envoyer' })) amiAct('req', id);
}
