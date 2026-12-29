// ===================== Confidentialité, effacement, signalement =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

/* premier écran : information + âge, obligatoire avant de continuer */
function privCheckHtml() {
  const C = S.consent || {}; if (C.cgu === PRIV_V && C.cguAt) return `<div class="small mu priv-ok" style="margin-top:14px">✅ Conditions d’utilisation et confidentialité acceptées le ${fmtDate(C.cguAt, { day: 'numeric', month: 'long', year: 'numeric' })} (version ${esc(String(C.cgu))}). <a href="cgu.html" target="_blank">Relire</a><input type="checkbox" id="oPriv" checked hidden></div>`;
  return `<label class="row priv-ok" style="gap:10px;align-items:flex-start;margin-top:14px"><input type="checkbox" id="oPriv" ${(S.consent || {}).cgu ? 'checked' : ''} style="margin-top:4px;width:20px;height:20px;flex:none">
    <span class="small" style="line-height:1.5">J’accepte les <a href="cgu.html" target="_blank">conditions d’utilisation</a> et j’ai lu la <a href="confidentialite.html" target="_blank">politique de confidentialité</a> : mes données restent sur mon téléphone, rien n’est envoyé sans mon accord. J’ai <b>15 ans ou plus</b> (ou l’accord d’un parent).</span></label>`;
}
function privCheckOk() { const c = $('#oPriv'); if (c && !c.checked) { toast('Coche la case pour continuer (confidentialité et âge)', 3500); return false; } privAccept(); return true; }
function privAccept() { const C = S.consent || {}; if (C.cgu === PRIV_V && C.cguAt) return; S.consent = Object.assign(C, { cgu: PRIV_V, cguAt: today(), log: (C.log || []).concat({ v: PRIV_V, at: new Date().toISOString() }).slice(-10) }); save(); }
/* utilisateurs déjà inscrits : une carte sur l’accueil tant que la version n’a pas été lue */
function privCard() {
  if (!S.onb || (S.consent || {}).cgu === PRIV_V) return '';
  return `<div class="card" style="border-color:rgba(34,197,94,.45)"><b>🔒 Confidentialité : ce qui change</b><p class="mu small" style="margin:6px 0 10px;line-height:1.5">Conditions d’utilisation, politique de confidentialité et mentions légales, accords fonction par fonction, et un bouton pour tout effacer (téléphone et serveur). Tes données restent sur ton téléphone.</p>
    <div class="grid2"><button class="btn" onclick="privacySheet()">Voir mes données</button><button class="btn pri" onclick="privAccept();render();toast('Merci !')">J’ai compris</button></div></div>`;
}
// v20.1 : versions des textes légaux (une seule source ; un test vérifie que chaque page affiche la même)
const LEGAL_DOCS = [['cgu.html', 'Conditions d’utilisation', '2026-12-22'], ['confidentialite.html', 'Politique de confidentialité', '2026-12-29'], ['mentions-legales.html', 'Mentions légales', '2026-12-27']];
function privacySheet() {
  const C = S.consent || {}, fmt = d => d && d.length >= 10 ? fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  sheet(`<h2>🔒 Tes données</h2><p class="small" style="line-height:1.5">Pas de compte, pas de publicité, pas de cookie publicitaire ni de pistage. <b>Tout reste sur ce téléphone</b> (profil, santé, séances, mesures, photos, tracés). Rien ne part sans ton accord, et ce qui part vers le serveur Bogatyr est soit <b>chiffré</b> sur le téléphone, soit sans donnée de santé.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0"><a class="btn sm" href="confidentialite.html" target="_blank">📄 Politique de confidentialité</a><a class="btn sm ghost" href="cgu.html" target="_blank">Conditions d’utilisation</a><a class="btn sm ghost" href="mentions-legales.html" target="_blank">Mentions légales</a></div>
    <div class="mu tiny" style="margin:-2px 2px 8px;line-height:1.5">Versions en vigueur : ${LEGAL_DOCS.map(([, n, v]) => `${n.split(' ')[0] === 'Politique' ? 'Confidentialité' : n.split(' ')[0] === 'Conditions' ? 'Conditions' : 'Mentions'} du ${fmtDate(v, { day: 'numeric', month: 'short', year: 'numeric' })}`).join(' · ')}</div>
    <div class="card small" style="margin:8px 0">📜 ${C.cguAt ? `Conditions et confidentialité acceptées le <b>${fmt(C.cguAt)}</b> (version ${esc(String(C.cgu || ''))})${(C.log || []).length > 1 ? ` · ${C.log.length} acceptations enregistrées` : ''}.` : '<b>Conditions pas encore acceptées</b> sur ce téléphone.'}</div>
    <h3 class="sec">Tes accords</h3>
    ${PRIV_KINDS.map(([k, n, on]) => { const a = on(); return `<div class="card" style="padding:10px 12px"><div class="row" style="justify-content:space-between;align-items:center;gap:8px"><div><b>${n}</b><div class="mu tiny">${a ? `Actif${C[k] ? ' · accord du ' + fmt(C[k]) : ''}` : 'Inactif : rien n’est envoyé'}</div></div>${a || C[k] ? `<button class="btn sm ghost" style="color:#f87171" onclick="privRevoke('${k}')">Retirer et effacer</button>` : ''}</div></div>`; }).join('')}
    ${statsOn() ? '<a class="small" onclick="statsDetail()">📊 Voir exactement ce qui est envoyé</a>' : ''}
    <h3 class="sec">Tes droits</h3>
    <button class="btn w" onclick="closeSheet();exportData()">💾 Récupérer toutes mes données (fichier)</button>
    <button class="btn dan w" style="margin-top:8px" onclick="wipeAll()">🗑️ Supprimer toutes mes données (téléphone + serveur)</button>
    <p class="mu tiny" style="margin-top:10px;line-height:1.5">Autre demande (accès, rectification, opposition) : <a onclick="closeSheet();bugReport('Demande sur mes données : ')">écrire à l’éditeur</a>, sans compte (laisse un moyen de te répondre). Réclamation possible auprès de la <a href="https://www.cnil.fr/fr/plaintes" target="_blank">CNIL</a>. Données en ligne effacées automatiquement après 13 mois sans utilisation. Bogatyr donne des conseils généraux et ne remplace pas l’avis d’un médecin.</p>`);
}
/* retirer un accord = arrêter la fonction ET effacer ce qui est sur le serveur */
async function privRevokeRaw(k) {
  // v18.6 : si le serveur ne répond pas (hors ligne), on garde les identifiants pour pouvoir réessayer, au lieu d'annoncer un effacement qui n'a pas eu lieu
  let fail = false; const q = p => Promise.race([Promise.resolve(p).then(() => true), new Promise(r => setTimeout(() => r(false), 6000))]).catch(() => false).then(ok => { if (!ok) fail = true; return ok; });
  if (k === 'sync' && S.syncCode) { if (await q(syncKey().then(x => srv('/sync/' + x.sid, { method: 'DELETE' })))) delete S.syncCode; }
  if (k === 'push') { await q((async () => { try { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {} if (S.pushId) await srv('/sub/' + S.pushId, { method: 'DELETE' }); })()); S.pushOn = 0; }
  // v24.1 : chaque accord n’efface que ce qu’il couvre. Retirer « Amis » ne détache plus d’un coach ni de ses clients.
  const gone = e => { if (!/introuvable|inconnu|non membre|40[34]/i.test(e.message || '')) throw e; };
  if (k === 'coach' && S.myCoach && await q(api(`/coach/${S.myCoach.id}/leave`, auth()).catch(gone))) { delete S.myCoach; CMSG = null; }
  if (k === 'coachpro' && S.coach && (!S.coach.space || await q(api(`/coach/${S.coach.space.id}/del`, auth()).catch(gone)))) { delete S.coach; CLIST = null; CDATA = {}; }
  if (k === 'social' && socOn()) { const keep = coachAny(); if (await q(api('/me', { ...auth(), ...(keep ? { keep: 1 } : {}) }, 'DELETE'))) { if (keep) S.social = { uid: SO().uid, key: SO().key, tech: 1, pushedAt: Date.now() }; else delete S.social; } }
  if ((k === 'coach' || k === 'coachpro') && !fail && SO().tech && !coachAny() && await q(api('/me', auth(), 'DELETE'))) delete S.social;
  if (k === 'montre' && S.watch && S.watch.c) { if (await q(wtKeys(S.watch.c).then(K => api(`/montre/${K.id}`, null, 'DELETE')))) { delete S.watch; WTK.c = ''; } }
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
  try { const L = JSON.parse(localStorage.getItem(ERRK) || '[]'); L.push({ t: new Date().toISOString().slice(0, 16), v: typeof APP_VERSION !== 'undefined' ? APP_VERSION : '?', m: String(msg).slice(0, 200), s: String(src || '').slice(-80) }); localStorage.setItem(ERRK, JSON.stringify(L.slice(-20))); if (!/ResizeObserver|Script error|AbortError|NotAllowedError/i.test(String(msg))) bugNudge(); } catch (e) {}
}
// v19.8 : signalement envoyé directement au serveur Bogatyr (sans compte), lu dans le tableau de bord admin ; capture d’écran facultative
let BUG_SHOT = null;
function bugReport(pre) {
  let L = []; try { L = JSON.parse(localStorage.getItem(ERRK) || '[]'); } catch (e) { /* rien */ }
  BUG_SHOT = null;
  sheet(`<h2>🐞 Signaler un problème</h2><p class="mu small">Un bug, un calcul bizarre, un exercice mal adapté ? Décris-le : ça part directement à l’équipe Bogatyr, sans compte.</p>
    <label class="f">Que s’est-il passé ?<textarea class="in" id="bgT" rows="4" placeholder="ex. En lançant ma séance vélo, l’écran reste noir…">${esc(pre || '')}</textarea></label>
    <label class="f">Capture d’écran (facultatif)<input class="in" type="file" accept="image/*" id="bgS" onchange="bugShot(this)"></label><div id="bgSp"></div>
    ${L.length ? `<label class="row" style="gap:10px;margin:6px 0"><input type="checkbox" id="bgE" checked><span class="small">Joindre les ${L.length} erreur${L.length > 1 ? 's' : ''} technique${L.length > 1 ? 's' : ''} notée${L.length > 1 ? 's' : ''} sur ce téléphone</span></label>` : ''}
    <label class="f">Pour te répondre (facultatif)<input class="in" id="bgW" maxlength="60" placeholder="e-mail ou pseudo" value="${esc((S.soc && S.soc.pseudo) || '')}"></label>
    <details class="small mu"><summary>Ce qui sera envoyé</summary><div style="margin-top:6px">Ton texte, la version de l’appli (${APP_VERSION}), le type de téléphone, l’écran où tu étais${L.length ? ', les erreurs techniques si la case est cochée' : ''}, la capture si tu en ajoutes une, et ce que tu laisses pour te répondre. Rien d’autre : pas tes séances ni tes données de santé. Gardé 6 mois (la capture : 30 jours), lu seulement par l’éditeur.</div></details>
    <button class="btn pri w" style="margin-top:10px" id="bgGo" onclick="bugSend()">Envoyer le signalement</button>`);
}
function bugShot(inp) {
  const f = inp.files && inp.files[0]; if (!f) return; const img = new Image(), url = URL.createObjectURL(f);
  img.onload = () => { const k = Math.min(1, 1100 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    let q = .7, d = c.toDataURL('image/jpeg', q); while (d.length > 400000 && q > .3) { q -= .1; d = c.toDataURL('image/jpeg', q); } BUG_SHOT = d.length <= 410000 ? d : null;
    const p = $('#bgSp'); if (p) p.innerHTML = BUG_SHOT ? `<img src="${BUG_SHOT}" style="max-width:100%;max-height:200px;border-radius:10px;margin:4px 0"><button class="btn sm ghost" onclick="BUG_SHOT=null;$('#bgSp').innerHTML='';$('#bgS').value=''">Retirer</button>` : '<span class="mu small">Image trop lourde</span>'; };
  img.onerror = () => toast('Image illisible'); img.src = url;
}
async function bugSend() {
  const t = ($('#bgT') || {}).value || '', withE = ($('#bgE') || {}).checked; let EL = []; try { EL = JSON.parse(localStorage.getItem(ERRK) || '[]'); } catch (e) { /* rien */ }
  if (t.trim().length < 5) return toast('Décris le problème en quelques mots');
  const b = $('#bgGo'); if (b) { b.disabled = true; b.textContent = 'Envoi…'; }
  const os = (navigator.userAgent.match(/iPhone OS [\d_]+|Android [\d.]+|Mac OS X [\d_]+|Windows NT [\d.]+/) || ['autre'])[0].replace(/_/g, '.') + (matchMedia('(display-mode: standalone)').matches ? ' · installée' : '');
  try {
    await api('/bug', { t: t.trim(), v: APP_VERSION, os, scr: (typeof L !== 'undefined' && L) ? 'séance en cours' : ((typeof route === 'object' && route && route.v) || ''), who: (($('#bgW') || {}).value || '').trim(), err: withE ? EL.slice(-8).map(x => `${x.t} v${x.v} ${x.m} ${x.s}`) : [], shot: BUG_SHOT });
    closeSheet(); toast('✅ Merci ! Signalement envoyé', 3500); BUG_SHOT = null;
  } catch (e) {
    if (b) { b.disabled = false; b.textContent = 'Envoyer le signalement'; }
    toast('⚠️ Envoi impossible (' + e.message + '). Réessaie avec du réseau.', 5000);
  }
}
// une erreur technique vient d’arriver : proposer (une fois par ouverture) de la signaler
let BUG_ASKED = false;
function bugNudge() { if (BUG_ASKED || typeof toastAction !== 'function') return; BUG_ASKED = true; setTimeout(() => toastAction('😕 Un souci technique est survenu.', 'Le signaler', () => bugReport()), 1500); }
