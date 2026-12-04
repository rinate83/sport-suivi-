/* =====================================================================
   Bogatyr v9.7 : RGPD
   - information claire dès le premier écran + âge (15 ans) + politique de confidentialité et mentions légales
   - accord explicite fonction par fonction (sauvegarde, rappels, classement, coach, Strava, IA), retirable à tout moment
   - « Supprimer toutes mes données » : efface le téléphone ET tout ce qui est sur le serveur
   ===================================================================== */
const PRIV_V = '2026-12-04'; /* version de la politique : en cas de changement important, l’appli le signale à l’ouverture */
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
    <span class="small" style="line-height:1.5">J’ai lu la <a href="confidentialite.html" target="_blank">politique de confidentialité</a> : mes données restent sur mon téléphone, rien n’est envoyé sans mon accord. J’ai <b>15 ans ou plus</b> (ou l’accord d’un parent).</span></label>`;
}
function privCheckOk() { const c = $('#oPriv'); if (c && !c.checked) { toast('Cochez la case pour continuer (confidentialité et âge)', 3500); return false; } privAccept(); return true; }
function privAccept() { S.consent = Object.assign(S.consent || {}, { cgu: PRIV_V, cguAt: today() }); save(); }
/* utilisateurs déjà inscrits : une carte sur l’accueil tant que la version n’a pas été lue */
function privCard() {
  if (!S.onb || (S.consent || {}).cgu === PRIV_V) return '';
  return `<div class="card" style="border-color:rgba(34,197,94,.45)"><b>🔒 Confidentialité : ce qui change</b><p class="mu small" style="margin:6px 0 10px;line-height:1.5">Nouvelle politique de confidentialité et mentions légales, accords fonction par fonction, et un bouton pour tout effacer (téléphone et serveur). Vos données restent sur votre téléphone.</p>
    <div class="grid2"><button class="btn" onclick="privacySheet()">Voir mes données</button><button class="btn pri" onclick="privAccept();render();toast('Merci !')">J’ai compris</button></div></div>`;
}
function privacySheet() {
  const C = S.consent || {}, fmt = d => d && d.length >= 10 ? fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  sheet(`<h2>🔒 Vos données</h2><p class="small" style="line-height:1.5">Pas de compte, pas de publicité, pas de mesure d’audience, pas de cookies. <b>Tout reste sur ce téléphone</b> (profil, santé, séances, mesures, photos, tracés). Rien ne part sans votre accord, et ce qui part vers le serveur Bogatyr est soit <b>chiffré</b> sur le téléphone, soit sans donnée de santé.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0"><a class="btn sm" href="confidentialite.html" target="_blank">📄 Politique de confidentialité</a><a class="btn sm ghost" href="mentions-legales.html" target="_blank">Mentions légales</a></div>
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
