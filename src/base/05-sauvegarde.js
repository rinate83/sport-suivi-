// =====================================================================
// Bogatyr v5.4 : sauvegarde fiable de la progression
// - double enregistrement : stockage principal + copie de secours (IndexedDB) + 10 copies datées
// - restauration automatique si le stockage principal est vide, abîmé ou plus ancien
// - séance et test en cours sauvegardés en continu, reprise après fermeture ou appel
// - enregistrement à la mise en arrière-plan, stockage « protégé » demandé au navigateur
// =====================================================================
const SV = { db: null, t: null, last: 0, mirror: 0, err: '', persisted: null, corrupt: false };
const svCount = o => o ? (o.sessions || []).length + (o.tests || []).length + (o.body || []).length : 0;

// ---------- séance en cours : sauvegarde continue et reprise ----------
const LIVEKEY = 'apexfit_live', TESTKEY = 'apexfit_test';
// toute saisie dans la séance (répétitions, charge, durée, nom) est sauvegardée aussitôt
document.addEventListener('change', e => { if (L && e.target.closest && e.target.closest('#live')) liveSaved(); }); // phase de remontée : après la mise à jour de la valeur
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAll(); });
window.addEventListener('pagehide', flushAll);
// plusieurs onglets ouverts : on suit les changements faits ailleurs pour ne jamais écraser une version plus récente
window.addEventListener('storage', e => {
  if (e.key !== 'apexfit_v3' || !e.newValue) return;
  try { const o = JSON.parse(e.newValue); if (o && o.v === 3 && (o._ts || 0) > (S._ts || 0)) { S = migrate(Object.assign(blank(), o)); if (!L && !TS) render(); } } catch (x) {}
});
