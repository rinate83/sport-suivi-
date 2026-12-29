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
  ['social', '🏆 Amis, groupes et classement', () => socOn()],
  ['coach', '🎓 Mon coach', () => !!S.myCoach],
  ['coachpro', '📋 Mon espace coach', () => !!(S.coach && S.coach.space)],
  ['strava', '🟧 Strava', () => !!(S.strava && S.strava.k)],
  ['montre', '⌚ Ma montre Garmin', () => !!(S.watch && S.watch.c)],
  ['stats', '📊 Aider à améliorer Bogatyr', () => !!(S.consent || {}).stats]];

/* ===================== Rapport de problème (sans traceur) =====================
   Les erreurs sont notées seulement sur le téléphone (20 dernières). Rien n’est envoyé automatiquement :
   l’utilisateur choisit de les joindre à un signalement. */
const ERRK = 'apexfit_err';
window.addEventListener('error', e => errLog(e.message, (e.filename || '') + ':' + (e.lineno || '')));
window.addEventListener('unhandledrejection', e => errLog('promesse : ' + ((e.reason && e.reason.message) || e.reason), ''));
