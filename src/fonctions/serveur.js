// ===================== Serveur facultatif (notifications, sauvegarde en ligne) =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

async function srv(path, opt = {}) {
  if (!SRV()) throw new Error('Aucun serveur configuré');
  const r = await fetch(SRV() + '/api' + (path === '/' ? '' : path), opt); if (!r.ok && r.status !== 404) { let e = ''; try { e = (await r.json()).err; } catch (x) {} throw new Error(e || 'Erreur ' + r.status); }
  return r;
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
      <button class="btn ghost w" style="margin-top:6px" onclick="ask('Arrêter la sauvegarde en ligne et l’effacer du serveur ?').then(o=>{if(o){syncKey().then(k=>srv('/sync/'+k.sid,{method:'DELETE'})).catch(()=>{});delete S.syncCode;save();render()}})">Arrêter et effacer en ligne</button>`
      : `<div class="mu small">Retrouvez vos données sur un nouveau téléphone. Chiffrées avant l’envoi : seul votre code permet de les lire.</div>
      <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="syncCreate()">Activer</button><button class="btn" onclick="syncRestoreForm()">J’ai déjà un code</button></div>`}</div>` : ''}`;
}
function srvSave() {
  let u = $('#srvU').value.trim(); if (u && !/^https:\/\//.test(u)) u = 'https://' + u.replace(/^http:\/\//, '');
  S.server = u; save(); render(); toast(u ? 'Serveur enregistré' : 'Serveur retiré'); if (u) srvTest();
}
async function srvTest() { try { const o = await (await srv('/')).json(); toast(o.ok ? `✅ Serveur Bogatyr joignable (v${o.v})` : '⚠️ ' + (o.err || 'réponse inattendue'), 4000); } catch (e) { toast('⚠️ Serveur injoignable : ' + e.message, 5000); } }
// ---------- confidentialité : ce qui reste sur le téléphone, ce qui part (et seulement si vous l’activez) ----------
/* écran « Vos données » : voir v84.js (RGPD) */
// accord explicite avant le premier envoi (les données de santé sont des données sensibles)
async function consentOk(kind) {
  if ((S.consent || {})[kind]) return true;
  const t = { sync: 'Vos données, y compris votre profil santé, seront chiffrées sur ce téléphone puis envoyées sur le serveur Bogatyr (Cloudflare). Sans votre code secret, elles sont illisibles. Vous pourrez tout effacer à tout moment.',
    push: 'Le serveur Bogatyr (Cloudflare) gardera l’adresse de notification de ce téléphone, votre fuseau horaire et vos jours de rappel. Aucune donnée de santé.',
    social: 'Votre pseudo, votre avatar et vos chiffres d’entraînement (séances et minutes de la semaine, XP, rang, série, nombre de succès) seront visibles par les membres de vos groupes, et dans le classement général si vous le cochez. Jamais votre santé, votre poids ni votre nom. Vous pourrez tout supprimer.',
    coach: 'Les informations que vous cochez seront chiffrées sur ce téléphone avec la clé du code de votre coach, puis déposées sur le serveur Bogatyr. Seul votre coach pourra les lire. Vous pourrez arrêter à tout moment.',
    strava: 'Bogatyr va se connecter à votre compte Strava. Le serveur Bogatyr (Cloudflare) gardera vos jetons d’accès Strava et votre prénom Strava pour importer vos activités ; les activités sont copiées sur ce téléphone, pas sur le serveur. Elles ne sont jamais montrées aux autres. Vous pourrez déconnecter Strava à tout moment.',
    ai: 'Vos questions et un résumé de votre entraînement (sans votre prénom, sans votre santé sauf si vous l’autorisez) seront envoyés directement depuis ce téléphone au fournisseur d’IA dont vous avez saisi la clé (Google, Groq…), souvent situé aux États-Unis, selon ses propres conditions. Avec l’offre gratuite de Google, les échanges peuvent servir à améliorer ses produits.' }[kind] + '\n\nAccepter ? (Vous pourrez retirer votre accord dans Profil › Confidentialité.)';
  if (!await ask(t)) return false; S.consent = Object.assign(S.consent || {}, { [kind]: today() }); save(); return true;
}
