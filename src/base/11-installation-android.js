// =====================================================================
// Bogatyr v6.3 : Android (Chrome, Samsung Internet…) aussi bien que l’iPhone
// - bouton « Installer l’appli » (invite d’installation Android) + mode d’emploi iPhone
// - bouton retour d’Android : ferme la fenêtre ouverte / revient à l’accueil au lieu de quitter l’appli
// - raccourcis sur l’icône (appui long sur Android), vibrations, écran allumé natifs
// =====================================================================
const ANDROID = /Android/i.test(navigator.userAgent), STANDALONE = () => matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
let INSTALL_EVT = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); INSTALL_EVT = e; if (typeof render === 'function' && route && ['home', 'profil'].includes(route.v)) render(); });
window.addEventListener('appinstalled', () => { INSTALL_EVT = null; toast('✅ Bogatyr est installée : retrouve-la sur ton écran d’accueil'); });
// ---------- installation dès le premier lancement (avant de créer le profil) ----------
// iPhone : l’appli installée a ses propres données, séparées de Safari → on installe d’abord.
const INAPP = /FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|musical_ly|LinkedInApp|Twitter|; wv\)|GSA\//i.test(navigator.userAgent);
const SHARE_SVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-5px"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>`;
const ADD_SVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:-5px"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`;
let igNext = null;
// premier lancement sur téléphone, hors appli installée : on propose l’installation avant tout
const needInstall = () => !STANDALONE() && (IOS || ANDROID) && !S.installAsked;
// ---------- bouton retour (Android) ----------
const OVERLAY = '.rankup, #guide, #sheetBg, #live, #ced, #anp';
const NAVB = { ign: 0, open: false };
if (typeof MutationObserver !== 'undefined' && document.body) new MutationObserver(navSync).observe(document.body, { childList: true });
window.addEventListener('popstate', e => {
  MV.skip = e.hasUAVisualTransition ? 1 : 0; // le téléphone a déjà animé le retour (glissé depuis le bord) : pas une deuxième fois
  if (NAVB.ign) { NAVB.ign--; return; }
  const t = overlayTop();
  if (t) {
    const [sel, o] = t;
    if (sel === '.rankup') o.remove();
    else if (sel === '#sheetBg') closeSheet();
    else if (sel === '#ced') ceClose();
    else if (sel === '#anp') anClose();
    else if (sel === '#guide') { ask('Arrêter la séance guidée ?', { ok: 'Arrêter' }).then(o => { if (o) guideEnd(); }); }
    else if (sel === '#live') { if (TS) { ask('Quitter le test ?', { ok: 'Quitter' }).then(o => { if (o) endTest(); }); } else quitLive(); }
    NAVB.open = false; if (document.querySelector(OVERLAY)) { history.pushState({ m: 1 }, ''); NAVB.open = true; }
    return;
  }
  if (RSTACK.length) { const r = RSTACK.pop(); go(r.v, Object.assign({}, r, { _back: 1 })); }
  else if (route.v !== 'home') go('home', { _back: 1 });
});
// Échap : ferme la feuille ouverte (au lieu de seulement vider la recherche)
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || document.getElementById('askBg')) return; if (document.getElementById('sheetBg')) { e.preventDefault(); e.stopPropagation(); closeSheet(); } else if (document.getElementById('anp')) { e.preventDefault(); anClose(); } else if (document.getElementById('ced')) { e.preventDefault(); if (DG) dgStop(); else ceClose(); } }, true);
