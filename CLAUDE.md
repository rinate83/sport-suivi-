# Bogatyr — repères pour travailler sur l’appli

Appli web installable (PWA) de suivi sportif, en JavaScript sans framework. Propriétaire : rinate83 (GitHub). En ligne : https://sport-suivi.bogatyr.workers.dev (Cloudflare Workers, déployé automatiquement à chaque push sur `main`).

## Règles permanentes (ne jamais enfreindre)
- **Français, tutoiement partout** dans l’appli. Réponses à l’utilisateur courtes, lisibles sur mobile.
- **Les données restent sur le téléphone** par défaut. Tout envoi au serveur est facultatif, avec accord explicite (écran Confidentialité). Pas de données de santé en clair sur le serveur (sauvegarde et coach chiffrés).
- **Strava n’est jamais montré aux autres** : rien de calculé à partir d’activités `ext.src === 'strava'` ne part vers amis, fil, défis, classement ou stats publiques.
- **Pas de nom de famille** de l’utilisateur dans les adresses (sous-domaine `bogatyr`).
- **Ne jamais demander ni accepter de secret dans la discussion** (clés Strava, etc.) : l’utilisateur les saisit lui-même dans Cloudflare (`STRAVA_ID`, `STRAVA_SECRET`).
- **Pas de contournement** de la liste réseau autorisée de l’environnement de travail.
- **Montrer des captures d’écran** avec tout changement visuel.
- **Ne pas pousser pendant une séance** si l’utilisateur demande d’attendre.
- Thème **sombre** et vert (préféré par l’utilisateur).

## Décisions déjà prises (ne pas revenir dessus sans qu’il le demande)
- **Coach IA retiré** (v18.1) : les conseils sont calculés dans l’appli, rien n’est envoyé à une IA.
- **Vitesse de barre (VBT) rejetée** : le tempo freine volontairement la barre. L’analyse vidéo reste un bonus ponctuel, pas le cœur du premium.
- **Premium** (offert pendant la bêta, badge ⭐) : programme réécrit chaque semaine, projections/stagnations, objectifs datés et concours, saison sportive, retour de blessure par étapes (`src/fonctions/premium.js`). Pas encore de paiement.
- **Amis** : profil obligatoire, demandes d’ami acceptées librement, recherche par pseudo désactivée par défaut. Défis officiels du mois + défis entre amis.
- **Strava** : connexion liée à l’appareil (cookie) sinon code à 6 chiffres à recopier (`/strava/claim`).
- **Montre** : Garmin Fenix 6 → passe par Strava pour l’instant ; branchement Garmin direct envisagé (demande au programme développeur).
- **Détente** (v19.7, `fonctions/detente.js`, demandée par l’utilisateur) : respiration et méditation guidées ; minutes gardées dans `S.zen`, hors charge d’entraînement et hors séances.
- **Statistiques anonymes** (v18.9, `fonctions/stats-anonymes.js`, route `/stats`) : sur accord, désactivées par défaut, totaux 30 j sans données perso ; tableau de bord admin protégé par le secret Cloudflare `ADMIN_KEY` (6 appuis rapides sur « Vérifier la mise à jour », ou 5 sur le numéro de version dans Profil ; clé retenue sur le téléphone).
- Priorité actuelle : **stabiliser et corriger à partir de vrais retours**, plutôt qu’ajouter des fonctions.

## Architecture
- `src/` → assemblé par `sh build.sh` (ordre dans `src/ORDRE.txt`) en `index.html` + `sw.js`. Lint eslint au build (globales dans `eslint.config.mjs`). `NOMIN=1 sh build.sh` = sans minification.
- État global `S` (sauvegardé avec `save()`, qui met à jour `S._ts`) ; `render()`, `sheet()`, `closeSheet()`, `toast()`, `ask()`, `esc()` (toujours échapper le texte saisi).
- Fichiers clés : `fonctions/seance.js` (séance en cours, fin de séance), `sauvegarde.js` (enregistrement, `loadStats`, `migrate`), `programmes.js` (programmes, `progPlan`, planning), `articulations.js` (budget articulaire), `progres.js`, `accueil.js` + `accueil-plus.js`, `amis-partage.js` + `defis-amis.js`, `gps.js` (GPS, Strava), `premium.js`, `video/` (analyse vidéo MediaPipe, modèles dans `mp/`).
- Serveur : `serveur/worker.js` (Cloudflare Worker, stockage KV `env.DB`, tâche toutes les 15 min). Version serveur dans `VERSION`.
- Version de l’appli : `APP_VERSION` + historique des versions dans `src/base/06-programmes-sur-mesure.js` → **ajouter une entrée à chaque mise à jour**.

## Pièges connus
- **Blessures** : toute séance démarre via `startLive`, qui passe par `guardSession` (sante.js) : douleur du jour, antécédents, niveau, matériel. Ne jamais lancer une séance générée sans ce passage. Les séances types de l’utilisateur ne sont pas modifiées, seulement signalées. Rééducation (`reh_*`) : le programme est le soin, ne pas le filtrer (sauf douleur ≥ 7/10).
- Zones : `ZONES` / `ZRE` / `PRUD_RE` / `ZSOIN` incluent `jambe` (tibia, mollet, Achille) ; une nouvelle zone doit être ajoutée dans les quatre.
- Libellés de niveau : passer par `fem()` (ou `NIV`, `WLV`, `LV`, `PLV`) pour l’accord au féminin.
- Pas de commentaire `//` au milieu d’une ligne de code : il coupe la suite de la ligne.
- Charge d’entraînement : moyenne chronique divisée par les semaines **réellement couvertes** par l’historique ; jauge seulement après 21 jours ; seuils 0,8–1,3 partout ; effort par défaut `rpeOf()` = 6.
- Dates : `daysSince` en jours calendaires (changement d’heure) ; `ymd()` en heure locale.
- Une seule FC max (`hrMax()`) et une seule VMA (`perf().vma`) pour toute l’appli.
- Records en séance : comparer aussi aux séries déjà faites de la séance en cours.
- Les programmes construits à partir des données (sur mesure, vélo, tri) se reconstruisent après restauration : `progReinstall()`.
- Les réponses `/api/*` ne doivent jamais être mises en cache par le service worker.

## Avant chaque mise en ligne
1. `sh build.sh`
2. `node tests/unit.mjs` · `node tests/worker.mjs` · `node tests/video.mjs` · `python3 tests/e2e_smoke.py` (tout doit passer ; Cloudflare relance unit + worker et bloque le déploiement en cas d’échec)
3. Captures d’écran si le visuel change
4. Commit en français, terminé par :
   ```
   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   Claude-Session: https://claude.ai/code/session_01DS8AgVMDNfbFQaVtZ1yiFo
   ```
5. `git -c push.negotiate=true push -q`
