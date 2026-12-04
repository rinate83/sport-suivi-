// =====================================================================
// Bogatyr v6.8 : serveur facultatif (Cloudflare Workers gratuit, voir serveur/LISEZMOI.md)
//  • vraies notifications : rappels de séance et pesée du mois (iPhone : appli installée sur l’écran d’accueil, iOS 16.4+)
//  • sauvegarde en ligne CHIFFRÉE sur le téléphone avec un code secret : le serveur ne peut pas lire les données
// Sans serveur configuré, l’appli fonctionne exactement comme avant (100 % sur le téléphone).
// =====================================================================
const APP_HOST = 'https://sport-suivi.bogatyr.workers.dev'; /* SEULE adresse à changer si le sous-domaine Cloudflare change */
const SRV_DEF = typeof location !== 'undefined' && /\.workers\.dev$/.test(location.hostname) ? location.origin : APP_HOST; // serveur de l’appli (modifiable dans les réglages)
const SRV = () => (S.server == null ? SRV_DEF : S.server).replace(/\/+$/, '').replace(/\/api$/, '');
async function srv(path, opt = {}) {
  if (!SRV()) throw new Error('Aucun serveur configuré');
  const r = await fetch(SRV() + '/api' + (path === '/' ? '' : path), opt); if (!r.ok && r.status !== 404) { let e = ''; try { e = (await r.json()).err; } catch (x) {} throw new Error(e || 'Erreur ' + r.status); }
  return r;
}
const rid = (n = 24) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const devId = () => S.devId || (S.devId = rid(12));

// ---------- notifications ----------
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function pushPlan() {
  const P = S.profile, R = S.remind, p = S.prog && PROGRAMS.find(x => x.id === S.prog.id);
  let st = null; if (R && R.days && R.days.length) { const m = (+R.time.split(':')[0]) * 60 + (+R.time.split(':')[1] || 0) - (+R.alert || 0); st = `${pad(Math.floor(((m + 1440) % 1440) / 60))}:${pad((m + 1440) % 60)}`; }
  return { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, md: S.mesOff ? 0 : mesDay(), mt: '07:30', sd: R && R.days ? R.days : null, st }; // rien de personnel : ni nom, ni programme, ni santé
}
async function pushOn() {
  if (!SRV()) return toast('Indiquez d’abord l’adresse du serveur');
  if (!consentOk('push')) return;
  if (!pushOk()) return toast(IOS ? 'Sur iPhone, installez d’abord l’appli sur l’écran d’accueil (Partager › Sur l’écran d’accueil), puis ouvrez-la depuis l’icône.' : 'Ce navigateur ne gère pas les notifications', 6000);
  try {
    if (await Notification.requestPermission() !== 'granted') return toast('Notifications refusées : autorisez-les dans les réglages du téléphone', 5000);
    const reg = await navigator.serviceWorker.ready, { key } = await (await srv('/vapid')).json();
    let sub = await reg.pushManager.getSubscription(); if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(key) });
    S.pushId = S.pushId || rid(24); await pushSend(sub); S.pushOn = 1; save(); render();
    await srv('/test/' + S.pushId, { method: 'POST' }); toast('🔔 Notifications activées : une notification de test arrive', 4000);
  } catch (e) { toast('⚠️ ' + e.message, 5000); }
}
async function pushSend(sub) {
  sub = sub || await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (!sub) throw new Error('Abonnement perdu : réactivez les notifications');
  await srv('/sub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: S.pushId, sub: sub.toJSON(), plan: pushPlan() }) });
  try { const c = await caches.open('apexfit-cfg'); await c.put('cfg', new Response(JSON.stringify({ srv: SRV() + '/api', id: S.pushId }))); } catch (e) {}
  S.pushPlan = JSON.stringify(pushPlan());
}
async function pushOff() {
  try { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (sub) await sub.unsubscribe(); if (S.pushId) await srv('/sub/' + S.pushId, { method: 'DELETE' }); } catch (e) {}
  S.pushOn = 0; save(); render(); toast('Notifications désactivées');
}
// renvoie le planning au serveur quand les rappels changent (jour de pesée, jours de séance…)
function pushRefresh() { if (S.pushOn && SRV() && S.pushPlan !== JSON.stringify(pushPlan())) pushSend().catch(() => {}); }
const u8 = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };

// ---------- sauvegarde chiffrée ----------
const CODE_AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => [...crypto.getRandomValues(new Uint8Array(20))].map(b => CODE_AB[b % CODE_AB.length]).join('').match(/.{5}/g).join('-');
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
async function syncKeys(code) {
  const c = normCode(code), enc = new TextEncoder(), h = await crypto.subtle.digest('SHA-256', enc.encode('apexfit-id:' + c));
  const base = await crypto.subtle.importKey('raw', enc.encode(c), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('apexfit-sync-v1'), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return { sid: [...new Uint8Array(h)].slice(0, 20).map(b => b.toString(16).padStart(2, '0')).join(''), key };
}
async function gz(u, inflate) {
  const s = new Blob([u]).stream().pipeThrough(inflate ? new DecompressionStream('gzip') : new CompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function seal(obj, key) {
  let data = new TextEncoder().encode(JSON.stringify(obj)), fl = 1; if (typeof CompressionStream === 'function') { data = await gz(data); fl = 2; }
  const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data));
  const out = new Uint8Array(13 + ct.length); out[0] = fl; out.set(iv, 1); out.set(ct, 13); return out;
}
async function unseal(buf, key) {
  const u = new Uint8Array(buf); let data = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(1, 13) }, key, u.slice(13)));
  if (u[0] === 2) data = await gz(data, true); return JSON.parse(new TextDecoder().decode(data));
}
let SYNC = { busy: false, t: null, k: null };
const SYNC_MAX = 9.5 * 1024 * 1024;
/* Tracés GPS pour la sauvegarde en ligne : allégés (≈ 1 m de précision), du plus récent au plus ancien */
const trkSlim = P => (P || []).map(p => Array.isArray(p) ? p.map((v, i) => typeof v !== 'number' ? v : i < 2 ? Math.round(v * 1e5) / 1e5 : Math.round(v * 10) / 10) : p);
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
    if (r.status === 429) { if (manual) toast('Patientez 30 secondes entre deux envois'); return; }
    S.syncAt = Date.now(); S.syncT = S._ts; localStorage.setItem(KEY, JSON.stringify(S)); if (manual) { toast('☁️ Sauvegarde en ligne à jour'); render(); }
  } catch (e) { if (manual) toast('⚠️ ' + e.message, 5000); } finally { SYNC.busy = false; }
}
// envoi automatique, regroupé : au plus une fois toutes les 10 minutes, et après chaque séance enregistrée
function syncSoon(now) { if (!S.syncCode || !SRV()) return; clearTimeout(SYNC.t); SYNC.t = setTimeout(syncUp, now ? 2000 : Math.max(5000, 6e5 - (Date.now() - (S.syncAt || 0)))); }
async function syncCheck() {
  if (!S.syncCode || !SRV() || !navigator.onLine) return;
  try { const { sid } = await syncKey(), m = await (await srv('/sync/' + sid + '?meta')).json();
    if (m.t && m.dev && m.dev !== devId() && m.t > (S.syncT || 0) && m.t > (S._ts || 0) - 1000) { SYNC.newer = m; if (route.v === 'home') render(); }
  } catch (e) {}
}
async function syncDown(code) {
  code = code || S.syncCode; if (!normCode(code) || normCode(code).length < 20) return toast('Code incomplet (20 caractères)');
  try {
    const { sid, key } = await syncKeys(code), r = await srv('/sync/' + sid); if (r.status === 404) return toast('Aucune sauvegarde pour ce code (vérifiez l’adresse du serveur et le code)', 5000);
    let o; try { o = await unseal(await r.arrayBuffer(), key); } catch (e) { return toast('Code incorrect : impossible de déchiffrer'); }
    if (!o || o.v !== 3) return toast('Sauvegarde illisible');
    if (S.sessions.length && !confirm(`Remplacer les données de ce téléphone (${S.sessions.length} séances) par la sauvegarde en ligne (${(o.sessions || []).length} séances, ${fmtDate(new Date(+r.headers.get('X-Stamp') || Date.now()).toISOString().slice(0, 10), { day: 'numeric', month: 'long' })}) ?`)) return;
    try { await svPut('avant-restauration', JSON.stringify(S)); } catch (e) {}
    const keep = { server: S.server, devId: devId(), pushId: S.pushId, pushOn: S.pushOn };
    const trk = o._trk || {}; delete o._trk; for (const [k, v] of Object.entries(trk)) { try { await idbPut(k, v); } catch (e) {} }
    S = migrate(Object.assign(blank(), o, keep, { syncCode: normCode(code).match(/.{5}/g).join('-'), syncT: +r.headers.get('X-Stamp') || Date.now() })); SYNC.newer = null; saveNow(); try { myExoSync(); } catch (e) {} closeSheet(); render();
    toast(`☁️ Données récupérées ✅ · ${Object.keys(trk).length} tracés GPS (les photos restent sur l’ancien téléphone)`, 5000);
  } catch (e) { toast('⚠️ ' + e.message, 5000); }
}
function syncNewerCard() {
  const m = SYNC.newer; if (!m) return '';
  return `<div class="card" style="border-color:rgba(56,189,248,.55)"><b>☁️ Version plus récente sur un autre appareil</b><div class="mu small">Enregistrée le ${new Date(m.t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.</div>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="syncDown()">Récupérer</button><button class="btn ghost" onclick="SYNC.newer=null;S.syncT=${m.t};save();render()">Garder ce téléphone</button></div></div>`;
}
function syncCreate() {
  if (!SRV()) return toast('Indiquez d’abord l’adresse du serveur');
  if (!consentOk('sync')) return;
  const c = newCode(); S.syncCode = c; save();
  sheet(`<h2>🔐 Votre code secret</h2><p class="small" style="line-height:1.5">Ce code chiffre vos données <b>sur le téléphone</b> avant l’envoi : le serveur ne reçoit que des données illisibles. <b>Notez-le</b> (gestionnaire de mots de passe, papier) : sans lui, personne, pas même vous, ne pourra les récupérer.</p>
    <div class="card" style="text-align:center;font:800 20px ui-monospace,monospace;letter-spacing:.06em;user-select:all">${c}</div>
    <div class="grid2"><button class="btn" onclick="navigator.clipboard&&navigator.clipboard.writeText('${c}').then(()=>toast('Code copié'))">📋 Copier</button><button class="btn pri" onclick="closeSheet();syncUp(true)">C’est noté, envoyer</button></div>`);
}
// ---------- section des réglages ----------
function serverSection() {
  const on = !!SRV(), ps = S.pushOn ? '🔔 activées' : 'désactivées';
  return `<div class="card"><label class="f">Adresse du serveur<input class="in" id="srvU" placeholder="https://sport-suivi.bogatyr.workers.dev" value="${esc(SRV())}" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="url"></label>
    <div class="grid2"><button class="btn" onclick="srvSave()">Enregistrer</button><button class="btn" onclick="srvTest()">Tester</button></div>
    <p class="mu tiny" style="margin:8px 0 0">Rien n’est envoyé tant que vous n’activez pas les notifications ou la sauvegarde en ligne. Champ vide = aucun serveur. <a onclick="privacySheet()">Vos données ›</a></p></div>
    ${on ? `<h3 class="sec">Notifications</h3><div class="card"><div class="small">Rappels de séance (selon vos jours de rappel) et pesée du mois (le ${mesDay()} à 7 h 30) : <b>${ps}</b></div>
      <div class="grid2" style="margin-top:10px">${S.pushOn ? `<button class="btn" onclick="srv('/test/'+S.pushId,{method:'POST'}).then(()=>toast('Notification envoyée')).catch(e=>toast(e.message))">Tester</button><button class="btn dan" onclick="pushOff()">Désactiver</button>` : `<button class="btn pri" style="grid-column:1/-1" onclick="pushOn()">🔔 Activer les notifications</button>`}</div>
      ${IOS && !STANDALONE() ? '<p class="mu tiny" style="margin:8px 0 0">Sur iPhone : ouvrez l’appli depuis son icône sur l’écran d’accueil pour pouvoir activer les notifications.</p>' : ''}</div>
    <h3 class="sec">Sauvegarde en ligne chiffrée</h3><div class="card">${S.syncCode ? `<div class="small">Code : <b style="font-family:ui-monospace,monospace">${esc(S.syncCode)}</b><br><span class="mu">Dernier envoi : ${S.syncAt ? new Date(S.syncAt).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'jamais'} · automatique après chaque séance<br>Inclus : séances, programmes, tests, pesées, réglages${SYNC.allTrk ? ` et ${SYNC.nTrk < SYNC.allTrk ? SYNC.nTrk + ' / ' + SYNC.allTrk : SYNC.allTrk} tracés GPS` : ' et tracés GPS'} · photos : uniquement dans la sauvegarde fichier</span></div>
      <div class="grid2" style="margin-top:10px"><button class="btn" onclick="syncUp(true)">☁️ Envoyer maintenant</button><button class="btn" onclick="syncDown()">⬇️ Récupérer</button></div>
      <button class="btn ghost w" style="margin-top:6px" onclick="if(confirm('Arrêter la sauvegarde en ligne et l’effacer du serveur ?')){syncKey().then(k=>srv('/sync/'+k.sid,{method:'DELETE'})).catch(()=>{});delete S.syncCode;save();render()}">Arrêter et effacer en ligne</button>`
      : `<div class="mu small">Retrouvez vos données sur un nouveau téléphone. Chiffrées avant l’envoi : seul votre code permet de les lire.</div>
      <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="syncCreate()">Activer</button><button class="btn" onclick="syncRestoreForm()">J’ai déjà un code</button></div>`}</div>` : ''}`;
}
function syncRestoreForm() { sheet(`<h2>⬇️ Récupérer mes données</h2><p class="mu small">Entrez le code secret affiché sur votre ancien téléphone.</p><label class="f">Code<input class="in" id="syC" placeholder="XXXXX-XXXXX-XXXXX-XXXXX" autocapitalize="characters" autocorrect="off" spellcheck="false" style="font-family:ui-monospace,monospace"></label><button class="btn pri w" style="margin-top:10px" onclick="syncDown($('#syC').value)">Récupérer</button>`); }
function srvSave() {
  let u = $('#srvU').value.trim(); if (u && !/^https:\/\//.test(u)) u = 'https://' + u.replace(/^http:\/\//, '');
  S.server = u; save(); render(); toast(u ? 'Serveur enregistré' : 'Serveur retiré'); if (u) srvTest();
}
async function srvTest() { try { const o = await (await srv('/')).json(); toast(o.ok ? `✅ Serveur Bogatyr joignable (v${o.v})` : '⚠️ ' + (o.err || 'réponse inattendue'), 4000); } catch (e) { toast('⚠️ Serveur injoignable : ' + e.message, 5000); } }

// ---------- confidentialité : ce qui reste sur le téléphone, ce qui part (et seulement si vous l’activez) ----------
function privacySheet() {
  sheet(`<h2>🔒 Vos données</h2><p class="small" style="line-height:1.5">Bogatyr n’a pas de compte, pas de publicité, pas de mesure d’audience. Par défaut, <b>tout reste sur ce téléphone</b> (profil, santé, séances, mesures, photos, vidéos).</p>
    <h3 class="sec">Seulement si vous l’activez</h3>
    <div class="card small" style="line-height:1.5"><b>☁️ Sauvegarde en ligne</b> : vos données (sans photos ni vidéos), y compris votre profil santé, sont <b>chiffrées sur le téléphone</b> avec votre code secret avant l’envoi. Le serveur ne stocke que des données illisibles ; sans le code, personne ne peut les lire, ni le propriétaire du serveur ni Cloudflare. Vous pouvez les effacer à tout moment (« Arrêter et effacer en ligne »).</div>
    <div class="card small" style="line-height:1.5"><b>🔔 Notifications</b> : le serveur garde l’adresse technique de notification de votre téléphone, votre fuseau horaire, vos jours et heure de rappel et le jour de pesée. Aucune donnée de santé, aucun nom. « Désactiver » efface tout.</div>
    <div class="card small" style="line-height:1.5"><b>🤖 Coach IA</b> : si vous ajoutez votre propre clé, vos questions et un résumé de votre entraînement sont envoyés au fournisseur d’IA que vous avez choisi, selon ses propres conditions. Votre profil santé n’est ajouté que si vous l’autorisez :
      <label class="row tgl" style="margin-top:6px"><span style="flex:1">Inclure mes antécédents de santé dans les questions à l’IA</span><input type="checkbox" ${S.aiHealth ? 'checked' : ''} onchange="S.aiHealth=this.checked;save()"></label></div>
    <div class="card small" style="line-height:1.5"><b>🏆 Classements</b> : un pseudo, un avatar et des chiffres d’entraînement (séances, minutes, XP, rang, série). Jamais de santé, de poids ni de nom. Le classement général est facultatif. « Supprimer mon profil de classement » efface tout.</div>
    <div class="card small" style="line-height:1.5"><b>🧑‍🏫 Coach</b> : vous choisissez ce que vous partagez ; c’est chiffré avec la clé du code de votre coach, que le serveur ne connaît pas. Quitter le coach efface vos données partagées.</div>
    <div class="card small" style="line-height:1.5"><b>⌚ Montre / Strava</b> : uniquement des fichiers que vous importez vous-même ; rien n’est envoyé.</div>
    <h3 class="sec">Hébergement</h3><p class="small mu" style="line-height:1.5">Appli : GitHub Pages et Cloudflare. Serveur facultatif : Cloudflare Workers. Code source ouvert : chacun peut vérifier ce que fait l’appli et installer son propre serveur.</p>
    <p class="mu tiny">Bogatyr donne des conseils généraux de sport et ne remplace pas l’avis d’un médecin ou d’un kinésithérapeute.</p>`);
}
// accord explicite avant le premier envoi (les données de santé sont des données sensibles)
function consentOk(kind) {
  if ((S.consent || {})[kind]) return true;
  const t = { sync: 'Vos données, y compris votre profil santé, seront chiffrées sur ce téléphone puis envoyées sur le serveur Bogatyr (Cloudflare). Sans votre code secret, elles sont illisibles. Vous pourrez tout effacer à tout moment.',
    push: 'Le serveur Bogatyr (Cloudflare) gardera l’adresse de notification de ce téléphone, votre fuseau horaire et vos jours de rappel. Aucune donnée de santé.',
    social: 'Votre pseudo, votre avatar et vos chiffres d’entraînement (séances et minutes de la semaine, XP, rang, série, nombre de succès) seront visibles par les membres de vos groupes, et dans le classement général si vous le cochez. Jamais votre santé, votre poids ni votre nom. Vous pourrez tout supprimer.',
    coach: 'Les informations que vous cochez seront chiffrées sur ce téléphone avec la clé du code de votre coach, puis déposées sur le serveur Bogatyr. Seul votre coach pourra les lire. Vous pourrez arrêter à tout moment.' }[kind] + '\n\nAccepter ?';
  if (!confirm(t)) return false; S.consent = Object.assign(S.consent || {}, { [kind]: today() }); save(); return true;
}
