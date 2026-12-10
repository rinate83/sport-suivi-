// =====================================================================
// Bogatyr v6.3 : Android (Chrome, Samsung Internet…) aussi bien que l’iPhone
// - bouton « Installer l’appli » (invite d’installation Android) + mode d’emploi iPhone
// - bouton retour d’Android : ferme la fenêtre ouverte / revient à l’accueil au lieu de quitter l’appli
// - raccourcis sur l’icône (appui long sur Android), vibrations, écran allumé natifs
// =====================================================================
const ANDROID = /Android/i.test(navigator.userAgent), STANDALONE = () => matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
let INSTALL_EVT = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); INSTALL_EVT = e; if (typeof render === 'function' && route && ['home', 'profil'].includes(route.v)) render(); });
window.addEventListener('appinstalled', () => { INSTALL_EVT = null; toast('✅ Bogatyr est installée : retrouvez-la sur votre écran d’accueil'); });
async function installApp() {
  if (INSTALL_EVT) { INSTALL_EVT.prompt(); const r = await INSTALL_EVT.userChoice.catch(() => ({})); INSTALL_EVT = null; if (r.outcome === 'accepted') toast('📲 Installation en cours…'); render(); return; }
  sheet(`<h2>📲 Installer Bogatyr</h2>${IOS ? `<ol class="how"><li>Dans <b>Safari</b>, touchez le bouton Partager ⬆️ en bas de l’écran.</li><li>Choisissez <b>« Sur l’écran d’accueil »</b> puis « Ajouter ».</li><li>Ouvrez Bogatyr depuis la nouvelle icône : plein écran, comme une vraie appli.</li></ol>`
    : `<ol class="how"><li>Dans <b>Chrome</b>, touchez le menu <b>⋮</b> en haut à droite.</li><li>Choisissez <b>« Installer l’application »</b> (ou « Ajouter à l’écran d’accueil »).</li><li>Samsung Internet : menu ☰ › « Ajouter la page à » › « Écran d’accueil ».</li></ol>`}
    <p class="mu small">L’appli fonctionne ensuite hors ligne, en plein écran, et garde vos données sur le téléphone.</p>`);
}
// ---------- installation dès le premier lancement (avant de créer le profil) ----------
// iPhone : l’appli installée a ses propres données, séparées de Safari → on installe d’abord.
const INAPP = /FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|musical_ly|LinkedInApp|Twitter|; wv\)|GSA\//i.test(navigator.userAgent);
const SHARE_SVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-5px"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>`;
const ADD_SVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:-5px"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`;
function installGate(next) {
  let el = $('#igate'); if (!el) { el = document.createElement('div'); el.id = 'igate'; document.body.appendChild(el); }
  const crios = /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent), url = location.origin + location.pathname;
  const step = (n, t) => `<div class="ig-step"><span>${n}</span><div>${t}</div></div>`;
  let body;
  if (INAPP) body = `<p>Vous avez ouvert Bogatyr depuis une autre appli (Instagram, Facebook…). Pour l’installer, ouvrez ce lien dans <b>${IOS ? 'Safari' : 'Chrome'}</b> :</p>
    ${step(1, `Touchez <b>⋯</b> ${IOS ? 'ou l’icône boussole' : ''} en haut ou en bas de l’écran.`)}${step(2, `Choisissez <b>« Ouvrir dans ${IOS ? 'Safari' : 'le navigateur'} »</b>.`)}
    <button class="btn w" style="margin-top:6px" onclick="igCopy()">📋 Ou copier le lien</button>`;
  else if (IOS) body = `${step(1, `Touchez le bouton <b>Partager</b> ${SHARE_SVG} ${crios ? 'en haut à droite' : 'en bas de l’écran'}${crios ? '' : ' (sur les iPhone récents : touchez d’abord <b>⋯</b>, puis <b>Partager</b>)'}.`)}
    ${step(2, `Faites défiler et choisissez <b>« Sur l’écran d’accueil »</b> ${ADD_SVG}.`)}${step(3, `Touchez <b>« Ajouter »</b>, puis ouvrez <b>Bogatyr</b> depuis sa nouvelle icône.`)}
    <div class="tip" style="margin-top:10px">⚠️ Sur iPhone, l’appli installée garde ses <b>propres données</b>, séparées de ${crios ? 'ce navigateur' : 'Safari'}. Installez-la <b>maintenant</b>, puis créez votre profil depuis l’icône.</div>
    ${crios ? '' : `<div class="ig-arrow">⬇️</div>`}`;
  else if (ANDROID && INSTALL_EVT) body = `<p>Un seul toucher : Bogatyr s’ajoute à votre écran d’accueil et s’ouvre en plein écran, même sans réseau.</p>
    <button class="btn pri w" style="min-height:58px;font-size:18px" onclick="igInstall()">📲 Installer maintenant</button>`;
  else body = `${step(1, 'Touchez le menu <b>⋮</b> en haut à droite de Chrome.')}${step(2, 'Choisissez <b>« Installer l’application »</b> ou <b>« Ajouter à l’écran d’accueil »</b>.')}${step(3, 'Ouvrez Bogatyr depuis sa nouvelle icône.')}
    <p class="mu small">Samsung Internet : menu ☰ › « Ajouter la page à » › « Écran d’accueil ».</p>`;
  el.innerHTML = `<div class="ig"><div style="text-align:center">${helmIcon(64)}</div><h1>📲 Installez Bogatyr sur votre écran d’accueil</h1>
    <p class="mu">Comme une vraie appli : plein écran, hors ligne, rappels, et vos données à l’abri sur le téléphone.</p>${body}
    <button class="btn ghost w" style="margin-top:14px" onclick="igDone('${next || ''}')">Continuer sans installer</button></div>`;
  igNext = next;
}
let igNext = null;
function igCopy() { copyTxt(location.origin + location.pathname, '📋 Lien copié : collez-le dans ' + (IOS ? 'Safari' : 'Chrome')); }
async function igInstall() {
  if (!INSTALL_EVT) return installGate(igNext); INSTALL_EVT.prompt(); const r = await INSTALL_EVT.userChoice.catch(() => ({})); INSTALL_EVT = null;
  if (r.outcome === 'accepted') { const el = $('#igate'); if (el) el.querySelector('.ig').innerHTML = `<div style="text-align:center;font-size:54px">✅</div><h1>C’est installé !</h1><p>Ouvrez <b>Bogatyr</b> depuis l’icône de votre écran d’accueil pour créer votre profil.</p><button class="btn ghost w" onclick="igDone('${igNext || ''}')">Continuer ici</button>`; S.installAsked = 1; save(); }
}
function igDone(next) { const el = $('#igate'); if (el) el.remove(); S.installAsked = 1; save(); if (next === 'onboard') onboardStart(); else render(); }
// premier lancement sur téléphone, hors appli installée : on propose l’installation avant tout
const needInstall = () => !STANDALONE() && (IOS || ANDROID) && !S.installAsked;
function installCard() {
  if (STANDALONE() || S.installHide) return '';
  return `<div class="card row" style="gap:12px;border-color:rgba(var(--acR),.45)"><span style="font-size:28px">📲</span><div style="flex:1"><b>Installez l’appli</b><div class="mu small">Plein écran, hors ligne, icône sur votre écran d’accueil${ANDROID ? ' (Android)' : IOS ? ' (iPhone)' : ''}.</div></div><div style="display:flex;flex-direction:column;gap:4px"><button class="btn sm pri" onclick="installApp()">Installer</button><button class="btn sm ghost" onclick="S.installHide=1;save();render()">Plus tard</button></div></div>`;
}
// ---------- bouton retour (Android) ----------
const OVERLAY = '.rankup, #guide, #sheetBg, #live';
const NAVB = { ign: 0, open: false };
function overlayTop() { for (const sel of ['.rankup', '#sheetBg', '#guide', '#live']) { const e = document.querySelector(sel); if (e) return [sel, e]; } return null; }
function navSync() {
  const open = !!document.querySelector(OVERLAY);
  if (open && !NAVB.open) { if (!(history.state && history.state.m)) history.pushState({ m: 1 }, ''); }
  else if (!open && NAVB.open && history.state && history.state.m) { NAVB.ign++; history.back(); }
  NAVB.open = open;
}
if (typeof MutationObserver !== 'undefined' && document.body) new MutationObserver(navSync).observe(document.body, { childList: true });
window.addEventListener('popstate', () => {
  if (NAVB.ign) { NAVB.ign--; return; }
  const t = overlayTop();
  if (t) {
    const [sel, e] = t;
    if (sel === '.rankup') e.remove();
    else if (sel === '#sheetBg') closeSheet();
    else if (sel === '#guide') { if (confirm('Arrêter la séance guidée ?')) guideEnd(); }
    else if (sel === '#live') { if (TS) { if (confirm('Quitter le test ?')) endTest(); } else quitLive(); }
    NAVB.open = false; if (document.querySelector(OVERLAY)) { history.pushState({ m: 1 }, ''); NAVB.open = true; }
    return;
  }
  if (route.v !== 'home') { go(route.v === 'sport' ? 'sports' : 'home'); if (route.v !== 'home') history.pushState({ r: 1 }, ''); }
});
// une entrée d’historique par page hors accueil : « retour » revient à l’accueil avant de quitter
function navPage() { if (route.v !== 'home' && !(history.state && (history.state.r || history.state.m))) history.pushState({ r: 1 }, ''); }
