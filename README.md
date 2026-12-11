# Bogatyr — le coach qui s’adapte à ton corps, blessures comprises

**Pour qui ?** Toute personne qui veut s’entraîner sans se blesser : débutants, sportifs confirmés, personnes qui reprennent après une blessure, une opération ou une grossesse. Programmes, tests de capacités et rééducation adaptés aux antécédents de santé. Gratuit, sans compte, sans pub.

Application web installable (iPhone : Safari › Partager › Sur l’écran d’accueil).

**Vos données restent sur votre téléphone.** Rien n’est envoyé sans votre accord. Les options en ligne (sauvegarde chiffrée de bout en bout, groupes d’amis, coach, notifications) sont facultatives et demandent un consentement explicite ; voir [serveur/LISEZMOI.md](serveur/LISEZMOI.md).

- **Accueil** : prochaine séance, récap de la semaine, 2ᵉ séance du jour si souhaitée, recherche globale 🔍
- **Séance en direct** : chrono, séries, charges de la dernière fois, RPE/RIR, minuteur de repos, séries chronométrées ; saisie à la voix
- **GPS** : tracé lissé (filtre de Kalman), vitesse/allure, dénivelé, relief, parcours à suivre, course contre son fantôme, annonces vocales, cartes hors ligne
- **Sports** : course, muscu, vélo, natation, rameur/SkiErg, HIIT, yoga/mobilité, marche, autres
- **Tests de capacités** : test initial + modules force, cardio, mobilité, saut → niveau, allures, charges
- **Programmes** : remise en forme, prise de muscle, force (5/3/1, powerbuilding, PPL), Hyrox, course, ergo, mobilité, rééducation
- **Suivi** : records, pesée mensuelle et check-list, bilan PDF mensuel, défi du mois entre amis
- **Modifier une séance** enregistrée : date, durée, séries, charges, exercices

## Marque

Le dossier `marque/` contient le logo en vectoriel (SVG, PDF) et en PNG : version couleur, sur fond clair, 1 couleur blanc ou noir (casque évidé, prêt pour la sérigraphie ou la broderie), version empilée et casque seul.

## Développement

- Le code est dans `src/`, rangé par thème :
  - `src/fonctions/` : toutes les fonctions, un fichier par thème (`accueil.js`, `entrainer.js`, `progres.js`, `profil.js`, `seance.js`, `chronos.js`, `programmes.js`, `gps.js`, `wod.js`, `sante.js`…) ;
  - `src/base/` : les données et déclarations (tableaux d’exercices, programmes, WOD, réglages), dans leur ordre de chargement ;
  - `src/ORDRE.txt` : l’ordre d’assemblage, lu par `build.sh` et par les tests.
- `./build.sh` assemble `index.html`, vérifie la syntaxe, les doublons de noms et (si ESLint est installé) les fonctions inexistantes, puis génère `sw.js` (cache hors connexion).
- Avant/après un ménage du code : `python3 tests/snapshot.py save` puis `check` compare chaque écran (texte + structure) ; `python3 tests/perf.py` mesure la vitesse.
- Tests des calculs (sans navigateur) : `node tests/unit.mjs`.
- Partager une séance ou un parcours : le lien contient les données, aucun serveur n’est nécessaire.

## Confidentialité (RGPD)

- [Politique de confidentialité](confidentialite.html) · [Mentions légales](mentions-legales.html)
- Registre des traitements : [docs/registre-rgpd.md](docs/registre-rgpd.md)
- Données sur l’appareil par défaut ; fonctions en ligne facultatives avec accord explicite, retrait et effacement (appareil + serveur) depuis l’appli ; conservation serveur limitée à 13 mois sans utilisation.

## Qualité et surveillance

- **Tests automatiques** : `node tests/unit.mjs` (appli), `node tests/worker.mjs` (serveur), `python3 tests/e2e_smoke.py` (parcours dans un navigateur). GitHub les lance à chaque envoi (onglet *Actions*) et **Cloudflare refuse de publier si un test échoue** (`build` dans `wrangler.jsonc`).
- **Santé du serveur** : `https://sport-suivi.bogatyr.workers.dev/api/health` répond `{"ok":true}`. Pour être prévenu d’une panne, créer une sonde gratuite (ex. UptimeRobot, toutes les 5 min) sur cette adresse.
- **Signalement de bug** : Profil › Données › « Signaler un problème » (erreurs notées seulement sur le téléphone, envoyées seulement si l’utilisateur le choisit).
