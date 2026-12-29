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
function pushSection() {
  if (!SRV()) return srvOff();
  return `<h3 class="sec">Notifications du téléphone</h3><div class="card"><div class="small">Rappels de séance (selon tes jours de rappel) et pesée du mois (le ${mesDay()} à 7 h 30) : <b>${S.pushOn ? '🔔 activées' : 'désactivées'}</b></div>
      <div class="grid2" style="margin-top:10px">${S.pushOn ? `<button class="btn" onclick="srv('/test/'+S.pushId,{method:'POST'}).then(()=>toast('Notification envoyée')).catch(e=>toast(e.message))">Tester</button><button class="btn dan" onclick="pushOff()">Désactiver</button>` : `<button class="btn pri" style="grid-column:1/-1" onclick="pushOn()">🔔 Activer les notifications</button>`}</div>
      ${S.pushOn ? `<div class="mu small" style="margin-top:12px"><b>Rappels intelligents</b></div>${[['ni', '⏱️ Après 3 jours sans séance', 'propose une séance express de 15 min'], ['wb', '📊 Bilan de la semaine', 'le dimanche à 19 h'], ['td', '📋 Test de capacités à refaire', '3 mois après ton dernier test']].map(([k, a, b]) => `<label class="row tgl" style="margin-top:6px"><span style="flex:1">${a} <small class="mu">${b}</small></span><input type="checkbox" ${(S.smartRem || {})[k] !== false ? 'checked' : ''} onchange="S.smartRem=S.smartRem||{};S.smartRem.${k}=this.checked;save()"></label>`).join('')}<div class="mu tiny" style="margin-top:4px">Le serveur ne reçoit que des dates (dernière séance, prochain test), jamais le contenu de tes séances.</div>` : ''}
      ${IOS && !STANDALONE() ? '<p class="mu tiny" style="margin:8px 0 0">Sur iPhone : ouvre l’appli depuis son icône sur l’écran d’accueil pour pouvoir activer les notifications.</p>' : ''}</div>`;
}
function syncSection() {
  if (!SRV()) return srvOff();
  return `<h3 class="sec">Sauvegarde en ligne chiffrée</h3><div class="card">${S.syncCode ? `<div class="small">Code : <b style="font-family:ui-monospace,monospace">${esc(S.syncCode)}</b><br><span class="mu">Dernier envoi : ${S.syncAt ? new Date(S.syncAt).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'jamais'} · automatique après chaque séance<br>Inclus : séances, programmes, tests, pesées, réglages${SYNC.allTrk ? ` et ${SYNC.nTrk < SYNC.allTrk ? SYNC.nTrk + ' / ' + SYNC.allTrk : SYNC.allTrk} tracés GPS` : ' et tracés GPS'} · photos : uniquement dans la sauvegarde fichier</span></div>
      <div class="grid2" style="margin-top:10px"><button class="btn" onclick="syncUp(true)">☁️ Envoyer maintenant</button><button class="btn" onclick="syncDown()">⬇️ Récupérer</button></div>
      <button class="btn ghost w" style="margin-top:6px" onclick="syncStop()">Arrêter et effacer en ligne</button>`
      : `<div class="mu small">Retrouve tes données sur un nouveau téléphone. Chiffrées avant l’envoi : seul ton code permet de les lire.</div>
      <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="syncCreate()">Activer</button><button class="btn" onclick="syncRestoreForm()">J’ai déjà un code</button></div>`}</div>`;
}
// serveur retiré à la main dans une ancienne version : un bouton pour le remettre, sans adresse à taper
function srvOff() { return `<div class="card"><b>📡 Services en ligne coupés</b><p class="mu small" style="line-height:1.5">Notifications, sauvegarde en ligne, amis et coach passent par le serveur Bogatyr. Rien n’est envoyé sans ton accord.</p><button class="btn pri w" onclick="delete S.server;save();render()">Réactiver</button></div>`; }
// adresse du serveur : réservée au tableau de bord (elle n’a pas sa place dans les réglages)
function srvForm() { return `<details class="card"><summary><b>📡 Adresse du serveur</b></summary><label class="f">Adresse<input class="in" id="srvU" placeholder="https://sport-suivi.bogatyr.workers.dev" value="${esc(SRV())}" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="url"></label>
    <div class="grid2"><button class="btn" onclick="srvSave()">Enregistrer</button><button class="btn" onclick="srvTest()">Tester</button></div></details>`; }
function srvSave() {
  let u = $('#srvU').value.trim(); if (u && !/^https:\/\//.test(u)) u = 'https://' + u.replace(/^http:\/\//, '');
  if (u && ![location.origin, SRV_DEF].includes(new URL(u).origin)) return toast('🔒 Par sécurité, l’appli ne parle qu’au serveur Bogatyr officiel.', 4500);
  S.server = u; save(); render(); toast(u ? 'Serveur enregistré' : 'Serveur retiré'); if (u) srvTest();
}
async function srvTest() { try { const o = await (await srv('/')).json(); toast(o.ok ? `✅ Serveur Bogatyr joignable (v${o.v})` : '⚠️ ' + (o.err || 'réponse inattendue'), 4000); } catch (e) { toast('⚠️ Serveur injoignable : ' + e.message, 5000); } }
// ---------- confidentialité : ce qui reste sur le téléphone, ce qui part (et seulement si tu l’actives) ----------
/* écran « Tes données » : voir v84.js (RGPD) */
// accord explicite avant le premier envoi (les données de santé sont des données sensibles)
async function consentOk(kind) {
  if ((S.consent || {})[kind]) return true;
  // v22.0 : fonctions en ligne réservées aux 15 ans et plus, ou avec l’accord d’un parent
  const age = S.profile && S.profile.naissance ? ageFrom(S.profile.naissance) : null;
  if (age != null && age < 15 && !S.parentOk) { if (!await ask('Tu as moins de 15 ans : pour utiliser une fonction en ligne, il faut l’accord d’un parent.\n\nDemande à un parent de lire ce message et de confirmer lui-même.', { ok: 'Je suis le parent, j’accepte' })) return false; S.parentOk = today(); save(); }
  const t = { sync: 'Tes données, y compris ton profil santé, seront chiffrées sur ce téléphone puis envoyées sur le serveur Bogatyr (Cloudflare). Sans ton code secret, elles sont illisibles. Tu pourras tout effacer à tout moment.',
    push: 'Le serveur Bogatyr (Cloudflare) gardera l’adresse de notification de ce téléphone, ton fuseau horaire et tes jours de rappel. Aucune donnée de santé.',
    social: 'Ton pseudo, ton avatar et tes chiffres d’entraînement (séances et minutes de la semaine, XP, rang, série, nombre de succès) seront visibles par les membres de tes groupes, et dans le classement général si tu le coches. Jamais ta santé, ton poids ni ton nom. Tu pourras tout supprimer.',
    feed: 'À chaque séance enregistrée avec Bogatyr, un résumé (sport, nom, durée, date, exercices avec séries, répétitions et charge max, records) sera déposé sur le serveur Bogatyr (Cloudflare) et visible seulement par tes amis acceptés. Jamais ta santé, tes douleurs, ton poids, ta position GPS, tes vidéos ni tes activités Strava. Effacé automatiquement au bout de 30 jours ; tu peux retirer une activité ou tout arrêter à tout moment.',
    stats: 'Chaque jour au plus, ce téléphone enverra au serveur Bogatyr (Cloudflare) des totaux anonymes des 30 derniers jours : nombre de séances par sport, durée moyenne, part de séries ratées, ressenti, effort moyen, sorties GPS coupées, fonctions utilisées, version de l’appli et erreurs rencontrées. Jamais tes dates, tes parcours, tes notes, ton poids, tes douleurs ni tes données Strava. L’identifiant est tiré au hasard et change chaque mois. Seul l’éditeur de l’appli voit les totaux. Tu peux arrêter et tout effacer à tout moment.',
    coachpro: 'Tu vas créer ton espace coach.\n\nTes clients : tu les invites avec un code. Chacun choisit ce qu’il te montre (séances, programme, tests, douleurs…) et peut arrêter à tout moment.\n\nChiffrement : ce qu’ils partagent est illisible pour le serveur. Seul ce téléphone peut le lire, grâce à la clé contenue dans ton code.\n\nCe que garde le serveur Bogatyr (Cloudflare) : ton nom de coach, un identifiant tiré au hasard, la liste de tes clients (identifiants) et les dates d’envoi. Aucun profil public n’est créé.',
    coach: 'Les informations que tu coches seront chiffrées sur ce téléphone avec la clé du code de ton coach, puis déposées sur le serveur Bogatyr à chaque changement (séance, douleur, programme…). Seul ton coach pourra les lire. Tu pourras arrêter à tout moment.',
    strava: 'Bogatyr va se connecter à ton compte Strava. Le serveur Bogatyr (Cloudflare) gardera tes jetons d’accès Strava et ton prénom Strava pour importer tes activités ; les activités sont copiées sur ce téléphone, pas sur le serveur. Elles ne sont jamais montrées aux autres. Tu pourras déconnecter Strava à tout moment.',
    montre: 'Ta séance (exercices, charges, repos), ta fréquence cardiaque maximale et ce que ta montre mesure (séries faites, pouls, parcours GPS) passeront par le serveur Bogatyr (Cloudflare) entre ce téléphone et ta montre. Tout est chiffré avec le code affiché par ta montre : le serveur ne peut rien lire. Une séance reçue par le téléphone est effacée du serveur, le reste au bout de 60 jours sans usage. La montre garde aussi l’activité dans ton compte Garmin Connect. Tu pourras délier la montre à tout moment.',
    ai: 'Tes questions et un résumé de ton entraînement (sans ton prénom, sans ta santé sauf si tu l’autorises) seront envoyés directement depuis ce téléphone au fournisseur d’IA dont tu as saisi la clé (Google, Groq…), souvent situé aux États-Unis, selon ses propres conditions. Avec l’offre gratuite de Google, les échanges peuvent servir à améliorer ses produits.' }[kind] + '\n\nAccepter ? (Tu pourras retirer ton accord dans Moi › Données › Confidentialité et accords.)';
  if (!await ask(t)) return false; S.consent = Object.assign(S.consent || {}, { [kind]: today() }); save(); return true;
}
