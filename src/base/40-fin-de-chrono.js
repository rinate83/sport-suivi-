// ===================== v12.3 — les 5 dernières secondes se voient =====================
// Pour tous les chronos : fin d’effort = pulsation ROUGE sur les bords de l’écran + gros compte à rebours,
// fin de récupération = pulsation VERTE (« ça repart »).
// Règle de sécurité (WCAG 2.3.1, épilepsie photosensible) : pas plus de 3 flashs par seconde, le rouge étant le plus à risque.
// → ici 1 seule pulsation douce par seconde, limitée aux bords (vignette), jamais un écran plein qui clignote ;
// si le téléphone demande « réduire les animations », le cadre reste fixe sans pulser. Désactivable dans Moi › Réglages de séance.
let FFX = { n: 0, k: '' };
const FF_IV = setInterval(ffPoll, 100); if (FF_IV && FF_IV.unref) FF_IV.unref();
