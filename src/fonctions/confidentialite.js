// ===================== Confidentialité, effacement, signalement =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

/* premier écran : information + âge, obligatoire avant de continuer */
function privCheckHtml() {
  return `<label class="row priv-ok" style="gap:10px;align-items:flex-start;margin-top:14px"><input type="checkbox" id="oPriv" ${(S.consent || {}).cgu ? 'checked' : ''} style="margin-top:4px;width:20px;height:20px;flex:none">
    <span class="small" style="line-height:1.5">J’accepte les <a href="cgu.html" target="_blank">conditions d’utilisation</a> et j’ai lu la <a href="confidentialite.html" target="_blank">politique de confidentialité</a> : mes données restent sur mon téléphone, rien n’est envoyé sans mon accord. J’ai <b>15 ans ou plus</b> (ou l’accord d’un parent).</span></label>`;
}
function privCheckOk() { const c = $('#oPriv'); if (c && !c.checked) { toast('Coche la case pour continuer (confidentialité et âge)', 3500); return false; } privAccept(); return true; }
function privAccept() { S.consent = Object.assign(S.consent || {}, { cgu: PRIV_V, cguAt: today() }); save(); }
/* utilisateurs déjà inscrits : une carte sur l’accueil tant que la version n’a pas été lue */
function privCard() {
  if (!S.onb || (S.consent || {}).cgu === PRIV_V) return '';
  return `<div class="card" style="border-color:rgba(34,197,94,.45)"><b>🔒 Confidentialité : ce qui change</b><p class="mu small" style="margin:6px 0 10px;line-height:1.5">Conditions d’utilisation, politique de confidentialité et mentions légales, accords fonction par fonction, et un bouton pour tout effacer (téléphone et serveur). Tes données restent sur ton téléphone.</p>
    <div class="grid2"><button class="btn" onclick="privacySheet()">Voir mes données</button><button class="btn pri" onclick="privAccept();render();toast('Merci !')">J’ai compris</button></div></div>`;
}
function privacySheet() {
  const C = S.consent || {}, fmt = d => d && d.length >= 10 ? fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  sheet(`<h2>🔒 Tes données</h2><p class="small" style="line-height:1.5">Pas de compte, pas de publicité, pas de mesure d’audience, pas de cookies. <b>Tout reste sur ce téléphone</b> (profil, santé, séances, mesures, photos, tracés). Rien ne part sans ton accord, et ce qui part vers le serveur Bogatyr est soit <b>chiffré</b> sur le téléphone, soit sans donnée de santé.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0"><a class="btn sm" href="confidentialite.html" target="_blank">📄 Politique de confidentialité</a><a class="btn sm ghost" href="cgu.html" target="_blank">Conditions d’utilisation</a><a class="btn sm ghost" href="mentions-legales.html" target="_blank">Mentions légales</a></div>
    <h3 class="sec">Tes accords</h3>
    ${PRIV_KINDS.map(([k, n, on]) => { const a = on(); return `<div class="card" style="padding:10px 12px"><div class="row" style="justify-content:space-between;align-items:center;gap:8px"><div><b>${n}</b><div class="mu tiny">${a ? `Actif${C[k] ? ' · accord du ' + fmt(C[k]) : ''}` : 'Inactif : rien n’est envoyé'}</div></div>${a || C[k] ? `<button class="btn sm ghost" style="color:#f87171" onclick="privRevoke('${k}')">Retirer et effacer</button>` : ''}</div></div>`; }).join('')}
    ${statsOn() ? '<a class="small" onclick="statsDetail()">📊 Voir exactement ce qui est envoyé</a>' : ''}
    <h3 class="sec">Tes droits</h3>
    <button class="btn w" onclick="closeSheet();exportData()">💾 Récupérer toutes mes données (fichier)</button>
    <button class="btn dan w" style="margin-top:8px" onclick="wipeAll()">🗑 Supprimer toutes mes données (téléphone + serveur)</button>
    <p class="mu tiny" style="margin-top:10px;line-height:1.5">Autre demande (accès, rectification, opposition) : <a href="https://github.com/rinate83/sport-suivi-/issues" target="_blank">contacter l’éditeur</a>. Réclamation possible auprès de la <a href="https://www.cnil.fr/fr/plaintes" target="_blank">CNIL</a>. Données en ligne effacées automatiquement après 13 mois sans utilisation. Bogatyr donne des conseils généraux et ne remplace pas l’avis d’un médecin.</p>`);
}
/* retirer un accord = arrêter la fonction ET effacer ce qui est sur le serveur */
async function privRevokeRaw(k) {
  // v18.6 : si le serveur ne répond pas (hors ligne), on garde les identifiants pour pouvoir réessayer, au lieu d'annoncer un effacement qui n'a pas eu lieu
  let fail = false; const q = p => Promise.race([Promise.resolve(p).then(() => true), new Promise(r => setTimeout(() => r(false), 6000))]).catch(() => false).then(ok => { if (!ok) fail = true; return ok; });
  if (k === 'sync' && S.syncCode) { if (await q(syncKey().then(x => srv('/sync/' + x.sid, { method: 'DELETE' })))) delete S.syncCode; }
  if (k === 'push') { await q((async () => { try { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {} if (S.pushId) await srv('/sub/' + S.pushId, { method: 'DELETE' }); })()); S.pushOn = 0; }
  if (k === 'coach' || k === 'social') {
    if (S.myCoach) await q(api(`/coach/${S.myCoach.id}/leave`, auth())); if (S.coach && S.coach.space) await q(api(`/coach/${S.coach.space.id}/del`, auth()));
    if (!fail) { delete S.myCoach; delete S.coach; }
  }
  if (k === 'social' && S.social && S.social.uid) { if (S.coach && S.coach.space && !fail) await q(api(`/coach/${S.coach.space.id}/del`, auth())); if (await q(api('/me', auth(), 'DELETE'))) delete S.social; }
  if (k === 'strava' && S.strava && S.strava.k) { if (await q(api('/strava/off', { k: S.strava.k }))) delete S.strava; }
  if (k === 'stats' && (S.statsIds || []).length) { if (await q(api('/stats', { ids: S.statsIds }, 'DELETE'))) { delete S.statsIds; delete S.statsSent; } }
  if (k === 'ai') { try { localStorage.removeItem(AIK); } catch (e) {} delete S.aiChat; delete S.aiLast; delete S.aiWeek; }
  S.consent = S.consent || {}; if (!fail) delete S.consent[k];
  return !fail;
}
async function privRevoke(k) {
  const n = (PRIV_KINDS.find(x => x[0] === k) || [])[1] || k;
  if (!await ask(`Retirer ton accord pour « ${n} » ? La fonction sera arrêtée et tes données correspondantes effacées du serveur.`)) return;
  toast('Effacement en cours…'); const ok = await privRevokeRaw(k); save(); closeSheet(); render(); toast(ok ? '✅ Accord retiré, données effacées' : '⚠️ Serveur injoignable : rien n’a été effacé. Réessaie quand tu as du réseau.', 5000);
}
function errLog(msg, src) {
  try { const L = JSON.parse(localStorage.getItem(ERRK) || '[]'); L.push({ t: new Date().toISOString().slice(0, 16), v: typeof APP_VERSION !== 'undefined' ? APP_VERSION : '?', m: String(msg).slice(0, 200), s: String(src || '').slice(-80) }); localStorage.setItem(ERRK, JSON.stringify(L.slice(-20))); } catch (e) {}
}
function bugReport() {
  let L = []; try { L = JSON.parse(localStorage.getItem(ERRK) || '[]'); } catch (e) {}
  sheet(`<h2>🐞 Signaler un problème</h2><p class="mu small">Décris ce qui ne marche pas. Tu peux joindre les erreurs techniques notées sur ce téléphone (aucune donnée personnelle : seulement le message d’erreur, l’heure et la version).</p>
    <label class="f">Que s’est-il passé ?<textarea class="in" id="bgT" rows="4" placeholder="ex. En lançant ma séance vélo, l’écran reste noir…"></textarea></label>
    <label class="row" style="gap:10px;margin:6px 0"><input type="checkbox" id="bgE" ${L.length ? 'checked' : 'disabled'}><span class="small">Joindre les ${L.length} erreur${L.length > 1 ? 's' : ''} technique${L.length > 1 ? 's' : ''} notée${L.length > 1 ? 's' : ''}</span></label>
    ${L.length ? `<details class="small mu"><summary>Voir</summary><pre style="white-space:pre-wrap;font-size:11px">${esc(L.slice(-8).map(x => `${x.t} v${x.v} ${x.m} ${x.s}`).join('\n'))}</pre></details>` : ''}
    <button class="btn pri w" style="margin-top:10px" onclick="bugSend()">Envoyer le signalement</button><p class="mu tiny" style="margin-top:8px">Ouvre une page de signalement sur GitHub (compte gratuit nécessaire), avec ton texte prérempli.</p>`);
}
function bugSend() {
  const t = ($('#bgT') || {}).value || '', withE = ($('#bgE') || {}).checked; let L = []; try { L = JSON.parse(localStorage.getItem(ERRK) || '[]'); } catch (e) {}
  if (t.trim().length < 5) return toast('Décris le problème en quelques mots');
  const body = `${t.trim()}\n\n---\nVersion : ${APP_VERSION} · ${navigator.userAgent.replace(/\(([^)]*)\)/, m => m.slice(0, 60) + ')')}${withE && L.length ? '\n\nErreurs :\n```\n' + L.slice(-8).map(x => `${x.t} v${x.v} ${x.m} ${x.s}`).join('\n') + '\n```' : ''}`;
  window.open('https://github.com/rinate83/sport-suivi-/issues/new?' + new URLSearchParams({ title: '[Bug] ' + t.trim().slice(0, 60), body: body.slice(0, 6000) }), '_blank'); closeSheet();
}
