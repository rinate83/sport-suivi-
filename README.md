# ApexFit — le coach qui s’adapte à ton corps, blessures comprises

**Pour qui ?** Toute personne qui veut s’entraîner sans se blesser : débutants, sportifs confirmés, personnes qui reprennent après une blessure, une opération ou une grossesse. Programmes, test de capacités et rééducation adaptés aux antécédents de santé. Gratuit, sans compte, sans pub.

**Nouveautés 7.0** : page de présentation, exercices animés au style unique, classements entre amis (régularité), mode coach chiffré de bout en bout.

Application web installable (iPhone : Safari › Partager › Sur l'écran d'accueil). Données sur le téléphone ; serveur facultatif (notifications, sauvegarde chiffrée de bout en bout), voir [serveur/LISEZMOI.md](serveur/LISEZMOI.md).

- **Accueil** : récap de la semaine, prochaine séance du programme, calendrier mensuel par sport
- **Pages par sport** (course, muscu, vélo, natation, HIIT, yoga/mobilité, marche, autre) : suivi, records, évolution, historique
- **Bibliothèque de mouvements** : exécution, erreurs fréquentes, conseils, dose
- **Séances types** : sauvegarder une séance et la refaire en un geste
- **Séance en direct** : chrono, séries, charges de la dernière fois, minuteur de repos, séries chronométrées
- **Test de capacités** : échauffement + 5 tests (pompes, squats, gainage, tractions, souplesse, Cooper ou Ruffier) → niveau, allures, programmes adaptés
- **Programmes** prêts à suivre (remise en forme, prise de muscle, force, perte de poids, 5 km, 10 km, mobilité, natation, vélo)

## Développement
Le code est dans `src/` ; `./build.sh` assemble `index.html`.

## Développement

- Le code est dans `src/` ; `./build.sh` assemble `index.html` et génère `sw.js` (cache hors connexion de toutes les images).
- Tests des calculs (sans navigateur) : `node tests/unit.mjs`.
- Aucune donnée n’est envoyée à un serveur : chaque personne garde ses données sur son téléphone (sauvegarde par fichier dans Profil).
- Partager une séance : bouton 🔗 sur une séance type ou une séance de préparation → le lien contient la séance.
