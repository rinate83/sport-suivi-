// =====================================================================
// Bogatyr v7.2 : partager à un ami
//  • une belle image de la séance (stats, parcours dessiné, résultat de WOD) à envoyer par Messages, WhatsApp, Instagram…
//  • un lien « Refais ma séance » (exercices), « Défi WOD » (mon score à battre) ou « Mon parcours » (carte à ouvrir dans Bogatyr)
// Rien ne passe par un serveur : tout est dans l’image ou dans le lien.
// =====================================================================
const SHARED_IN = typeof location !== 'undefined' && /^#[wrsd]=/.test(location.hash); // lien reçu d’un ami : on l’affiche avant l’accueil

// ---------- partager l’appli à ses proches (Profil) ----------
const APP_LINK = typeof location !== 'undefined' && /^https:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.origin + location.pathname.replace(/[^/]*$/, '') : APP_HOST + '/'; /* le lien partagé = l’adresse qu’on utilise vraiment (GitHub Pages ou Cloudflare) */
const APP_PITCH = 'Je m’entraîne avec Bogatyr 💪 Programmes, WOD, course GPS, test de capacités et rééducation adaptés à ta santé. Gratuit, sans compte, sans pub. Installe-la ici :';
