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
