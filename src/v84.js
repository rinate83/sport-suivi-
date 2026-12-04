/* =====================================================================
   Bogatyr v9.7 : RGPD
   - information claire dès le premier écran + âge (15 ans) + politique de confidentialité et mentions légales
   - accord explicite fonction par fonction (sauvegarde, rappels, classement, coach, Strava, IA), retirable à tout moment
   - « Supprimer toutes mes données » : efface le téléphone ET tout ce qui est sur le serveur
   ===================================================================== */
const PRIV_V = '2026-12-04b'; /* version de la politique : en cas de changement important, l’appli le signale à l’ouverture */
const PRIV_KINDS = [
  ['sync', '☁️ Sauvegarde en ligne chiffrée', () => !!S.syncCode],
  ['push', '🔔 Rappels (notifications)', () => !!S.pushOn],
  ['social', '🏆 Groupes et classement', () => !!(S.social && S.social.uid)],
  ['coach', '🧑‍🏫 Coach', () => !!(S.myCoach || (S.coach && S.coach.space))],
  ['strava', '🟧 Strava', () => !!(S.strava && S.strava.k)],
  ['ai', '🤖 Coach IA', () => { try { return !!JSON.parse(localStorage.getItem(AIK) || '{}').key; } catch (e) { return false; } }]];
/* premier écran : information + âge, obligatoire avant de continuer */
function privCheckHtml() {
  return `<label class="row priv-ok" style="gap:10px;align-items:flex-start;margin-top:14px"><input type="checkbox" id="oPriv" ${(S.consent || {}).cgu ? 'checked' : ''} style="margin-top:4px;width:20px;height:20px;flex:none">
    <span class="small" style="line-height:1.5">J’accepte les <a href="cgu.html" target="_blank">conditions d’utilisation</a> et j’ai lu la <a href="confidentialite.html" target="_blank">politique de confidentialité</a> : mes données restent sur mon téléphone, rien n’est envoyé sans mon accord. J’ai <b>15 ans ou plus</b> (ou l’accord d’un parent).</span></label>`;
}
function privCheckOk() { const c = $('#oPriv'); if (c && !c.checked) { toast('Cochez la case pour continuer (confidentialité et âge)', 3500); return false; } privAccept(); return true; }
function privAccept() { S.consent = Object.assign(S.consent || {}, { cgu: PRIV_V, cguAt: today() }); save(); }
/* utilisateurs déjà inscrits : une carte sur l’accueil tant que la version n’a pas été lue */
function privCard() {
  if (!S.onb || (S.consent || {}).cgu === PRIV_V) return '';
  return `<div class="card" style="border-color:rgba(34,197,94,.45)"><b>🔒 Confidentialité : ce qui change</b><p class="mu small" style="margin:6px 0 10px;line-height:1.5">Conditions d’utilisation, politique de confidentialité et mentions légales, accords fonction par fonction, et un bouton pour tout effacer (téléphone et serveur). Vos données restent sur votre téléphone.</p>
    <div class="grid2"><button class="btn" onclick="privacySheet()">Voir mes données</button><button class="btn pri" onclick="privAccept();render();toast('Merci !')">J’ai compris</button></div></div>`;
}
function privacySheet() {
  const C = S.consent || {}, fmt = d => d && d.length >= 10 ? fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  sheet(`<h2>🔒 Vos données</h2><p class="small" style="line-height:1.5">Pas de compte, pas de publicité, pas de mesure d’audience, pas de cookies. <b>Tout reste sur ce téléphone</b> (profil, santé, séances, mesures, photos, tracés). Rien ne part sans votre accord, et ce qui part vers le serveur Bogatyr est soit <b>chiffré</b> sur le téléphone, soit sans donnée de santé.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0"><a class="btn sm" href="confidentialite.html" target="_blank">📄 Politique de confidentialité</a><a class="btn sm ghost" href="cgu.html" target="_blank">Conditions d’utilisation</a><a class="btn sm ghost" href="mentions-legales.html" target="_blank">Mentions légales</a></div>
    <h3 class="sec">Vos accords</h3>
    ${PRIV_KINDS.map(([k, n, on]) => { const a = on(); return `<div class="card" style="padding:10px 12px"><div class="row" style="justify-content:space-between;align-items:center;gap:8px"><div><b>${n}</b><div class="mu tiny">${a ? `Actif${C[k] ? ' · accord du ' + fmt(C[k]) : ''}` : 'Inactif : rien n’est envoyé'}</div></div>${a || C[k] ? `<button class="btn sm ghost" style="color:#f87171" onclick="privRevoke('${k}')">Retirer et effacer</button>` : ''}</div></div>`; }).join('')}
    <label class="row tgl" style="margin-top:6px"><span style="flex:1" class="small">Inclure mes antécédents de santé dans les questions à l’IA</span><input type="checkbox" ${S.aiHealth ? 'checked' : ''} onchange="S.aiHealth=this.checked;save()"></label>
    <h3 class="sec">Vos droits</h3>
    <button class="btn w" onclick="closeSheet();exportData()">💾 Récupérer toutes mes données (fichier)</button>
    <button class="btn dan w" style="margin-top:8px" onclick="wipeAll()">🗑 Supprimer toutes mes données (téléphone + serveur)</button>
    <p class="mu tiny" style="margin-top:10px;line-height:1.5">Autre demande (accès, rectification, opposition) : <a href="https://github.com/rinate83/sport-suivi-/issues" target="_blank">contacter l’éditeur</a>. Réclamation possible auprès de la <a href="https://www.cnil.fr/fr/plaintes" target="_blank">CNIL</a>. Données en ligne effacées automatiquement après 13 mois sans utilisation. Bogatyr donne des conseils généraux et ne remplace pas l’avis d’un médecin.</p>`);
}
/* retirer un accord = arrêter la fonction ET effacer ce qui est sur le serveur */
async function privRevokeRaw(k) {
  const q = p => Promise.race([p, new Promise(r => setTimeout(r, 6000))]).catch(() => {});
  if (k === 'sync' && S.syncCode) { await q(syncKey().then(x => srv('/sync/' + x.sid, { method: 'DELETE' }))); delete S.syncCode; }
  if (k === 'push') { await q((async () => { try { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {} if (S.pushId) await srv('/sub/' + S.pushId, { method: 'DELETE' }); })()); S.pushOn = 0; }
  if (k === 'coach' || k === 'social') {
    if (S.myCoach) await q(api(`/coach/${S.myCoach.id}/leave`, auth())); if (S.coach && S.coach.space) await q(api(`/coach/${S.coach.space.id}/del`, auth()));
    delete S.myCoach; delete S.coach;
  }
  if (k === 'social' && S.social && S.social.uid) { await q(api('/me', auth(), 'DELETE')); delete S.social; }
  if (k === 'strava' && S.strava && S.strava.k) { await q(api('/strava/off', { k: S.strava.k })); delete S.strava; }
  if (k === 'ai') { try { localStorage.removeItem(AIK); } catch (e) {} delete S.aiChat; delete S.aiLast; delete S.aiWeek; }
  S.consent = S.consent || {}; delete S.consent[k];
}
async function privRevoke(k) {
  const n = (PRIV_KINDS.find(x => x[0] === k) || [])[1] || k;
  if (!confirm(`Retirer votre accord pour « ${n} » ? La fonction sera arrêtée et vos données correspondantes effacées du serveur.`)) return;
  toast('Effacement en cours…'); await privRevokeRaw(k); save(); closeSheet(); render(); toast('✅ Accord retiré, données effacées');
}
/* droit à l’effacement : tout, partout */
async function wipeAll() {
  if (!confirm('Supprimer TOUTES vos données ?\n\nSur ce téléphone : profil, santé, séances, photos, tracés, réglages.\nSur le serveur : sauvegarde en ligne, rappels, classement, coach, Strava.\n\nConseil : faites d’abord une sauvegarde (Tout sauvegarder) si vous voulez les garder.')) return;
  if (!confirm('Dernière confirmation : tout effacer définitivement ?')) return;
  toast('Effacement en cours…', 6000);
  for (const [k] of PRIV_KINDS) { try { await privRevokeRaw(k); } catch (e) {} }
  try { Object.keys(localStorage).filter(k => /^(apexfit|bogatyr|bog_)/i.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  for (const db of ['apexfit', 'apexfit-save']) { try { indexedDB.deleteDatabase(db); } catch (e) {} }
  try { sessionStorage.clear(); } catch (e) {}
  S = blank(); try { localStorage.removeItem(KEY); } catch (e) {}
  alert('Toutes vos données ont été effacées.'); location.reload();
}
/* modération : signaler un pseudo insultant ou inapproprié (3 signalements = pseudo remplacé automatiquement) */
async function socReport(id, p) {
  if (!SO().uid) return toast('Créez votre profil de classement pour pouvoir signaler');
  if (!confirm(`Signaler « ${p} » comme insultant ou inapproprié ?\nÀ partir de 3 signalements, le pseudo est remplacé automatiquement.`)) return;
  try { await api('/report', { ...auth(), t: id }); toast('Merci, signalement envoyé'); } catch (e) { toast('⚠️ ' + e.message); }
}

/* ===================== Rapport de problème (sans traceur) =====================
   Les erreurs sont notées seulement sur le téléphone (20 dernières). Rien n’est envoyé automatiquement :
   l’utilisateur choisit de les joindre à un signalement. */
const ERRK = 'apexfit_err';
function errLog(msg, src) {
  try { const L = JSON.parse(localStorage.getItem(ERRK) || '[]'); L.push({ t: new Date().toISOString().slice(0, 16), v: typeof APP_VERSION !== 'undefined' ? APP_VERSION : '?', m: String(msg).slice(0, 200), s: String(src || '').slice(-80) }); localStorage.setItem(ERRK, JSON.stringify(L.slice(-20))); } catch (e) {}
}
window.addEventListener('error', e => errLog(e.message, (e.filename || '') + ':' + (e.lineno || '')));
window.addEventListener('unhandledrejection', e => errLog('promesse : ' + ((e.reason && e.reason.message) || e.reason), ''));
function bugReport() {
  let L = []; try { L = JSON.parse(localStorage.getItem(ERRK) || '[]'); } catch (e) {}
  sheet(`<h2>🐞 Signaler un problème</h2><p class="mu small">Décrivez ce qui ne marche pas. Vous pouvez joindre les erreurs techniques notées sur ce téléphone (aucune donnée personnelle : seulement le message d’erreur, l’heure et la version).</p>
    <label class="f">Que s’est-il passé ?<textarea class="in" id="bgT" rows="4" placeholder="ex. En lançant ma séance vélo, l’écran reste noir…"></textarea></label>
    <label class="row" style="gap:10px;margin:6px 0"><input type="checkbox" id="bgE" ${L.length ? 'checked' : 'disabled'}><span class="small">Joindre les ${L.length} erreur${L.length > 1 ? 's' : ''} technique${L.length > 1 ? 's' : ''} notée${L.length > 1 ? 's' : ''}</span></label>
    ${L.length ? `<details class="small mu"><summary>Voir</summary><pre style="white-space:pre-wrap;font-size:11px">${esc(L.slice(-8).map(x => `${x.t} v${x.v} ${x.m} ${x.s}`).join('\n'))}</pre></details>` : ''}
    <button class="btn pri w" style="margin-top:10px" onclick="bugSend()">Envoyer le signalement</button><p class="mu tiny" style="margin-top:8px">Ouvre une page de signalement sur GitHub (compte gratuit nécessaire), avec votre texte prérempli.</p>`);
}
function bugSend() {
  const t = ($('#bgT') || {}).value || '', withE = ($('#bgE') || {}).checked; let L = []; try { L = JSON.parse(localStorage.getItem(ERRK) || '[]'); } catch (e) {}
  if (t.trim().length < 5) return toast('Décrivez le problème en quelques mots');
  const body = `${t.trim()}\n\n---\nVersion : ${APP_VERSION} · ${navigator.userAgent.replace(/\(([^)]*)\)/, m => m.slice(0, 60) + ')')}${withE && L.length ? '\n\nErreurs :\n```\n' + L.slice(-8).map(x => `${x.t} v${x.v} ${x.m} ${x.s}`).join('\n') + '\n```' : ''}`;
  window.open('https://github.com/rinate83/sport-suivi-/issues/new?' + new URLSearchParams({ title: '[Bug] ' + t.trim().slice(0, 60), body: body.slice(0, 6000) }), '_blank'); closeSheet();
}
