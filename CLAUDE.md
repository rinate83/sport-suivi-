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
- **Coach IA retiré** (v18.1) : les conseils sont calculés dans l’appli. **Aucune IA générative dans l’appli.** L’analyse d’une photo d’assiette (v21.6) a été **retirée à la demande de Nat (v22.0.1)** : ne pas la remettre sans qu’il le demande (ancien code : commit 19180d4 ; modèle possible : Mistral Small 3.1, jamais Llama Vision). Le lien « Mon Garde-Manger » a été retiré du plan nutrition.
- **Vitesse de barre (VBT) rejetée** : le tempo freine volontairement la barre. L’analyse vidéo reste un bonus ponctuel, pas le cœur du premium.
- **Premium** (gratuit pendant la bêta ; v22.3 : une seule carte `premOffer()`, aucune liste de promesses, `PREM_TAG` vide tant que `PAY_OPEN` est `false`) : programme réécrit chaque semaine, projections/stagnations, objectifs datés et concours, saison sportive, retour de blessure par étapes (`src/fonctions/premium.js`). Pas encore de paiement.
- **Amis** : profil obligatoire, demandes d’ami acceptées librement, recherche par pseudo désactivée par défaut. Défis officiels du mois + défis entre amis.
- **Strava** : connexion liée à l’appareil (cookie) sinon code à 6 chiffres à recopier (`/strava/claim`).
- **Montre** : Garmin Fenix 6 → passe par Strava pour l’instant ; branchement Garmin direct envisagé (demande au programme développeur).
- **Détente** (v19.7, `fonctions/detente.js`, demandée par l’utilisateur) : respiration et méditation guidées ; minutes gardées dans `S.zen`, hors charge d’entraînement et hors séances.
- **Statistiques anonymes** (v18.9, `fonctions/stats-anonymes.js`, route `/stats`) : sur accord, désactivées par défaut, totaux 30 j sans données perso ; tableau de bord admin protégé par le secret Cloudflare `ADMIN_KEY` (6 appuis rapides sur « Vérifier la mise à jour » dans Moi › Aide, ou 5 sur le numéro de version dans Moi › Données ; clé retenue sur le téléphone).
- **Plan de correction v19.9 (audit expert)** en 3 vagues, dans l’ordre, rapport court + vérifs iPhone après chaque vague. Vague 1 faite en v20.0, vague 2 en v20.1, vague 3 en v20.2. Vague 2 : chiffres marketing, accords et textes, recommandations par blessure, page Premium (v21.4 : **aucun prix affiché, l’appli est gratuite** — demandé par Nat), textes légaux datés et versionnés, **simulation de course** (marquée « simulation », hors records et badges). Vague 3 : images, nouveautés, objectif du mois, installation iPhone, thèmes et accessibilité. Thème : garder sombre et vert.
- **Sécurité jamais payante** (alertes, signaux d’alerte, orientation médecin/kiné, suppression des données) ; pas de donnée de santé (douleurs, blessures, rééducation) dans les statistiques anonymes.
- **Correctifs de l’audit (v22.0, serveur 5.0, validés par Nat le 22/12/2026)** : rééducation et programmes au rythme annoncé ; aucun calcul de calories pendant la grossesse ou avant 18 ans, jamais de déficit si IMC < 18,5 (`nutGuard()`) ; jamais de licence acceptée automatiquement ; contrôle de passage en rééducation toujours gratuit.
- Priorité actuelle : **stabiliser et corriger à partir de vrais retours**, plutôt qu’ajouter des fonctions.

## Architecture
- `src/` → assemblé par `sh build.sh` (ordre dans `src/ORDRE.txt`) en `index.html` + `sw.js`. Lint eslint au build (globales dans `eslint.config.mjs`). `NOMIN=1 sh build.sh` = sans minification.
- État global `S` (sauvegardé avec `save()`, qui met à jour `S._ts`) ; `render()`, `sheet()`, `closeSheet()`, `toast()`, `ask()`, `esc()` (toujours échapper le texte saisi).
- Fichiers clés : `fonctions/seance.js` (séance en cours, fin de séance), `sauvegarde.js` (enregistrement, `loadStats`, `migrate`), `programmes.js` (programmes, `progPlan`, planning), `articulations.js` (budget articulaire), `progres.js`, `accueil.js` + `accueil-plus.js`, `amis-partage.js` + `defis-amis.js`, `gps.js` (GPS, Strava), `premium.js`, `video/` (analyse vidéo MediaPipe, modèles dans `mp/`).
- Serveur : `serveur/worker.js` (Cloudflare Worker, stockage KV `env.DB`, tâche toutes les 15 min). Version serveur dans `VERSION`.
- Version de l’appli : `APP_VERSION` + historique des versions dans `src/base/06-programmes-sur-mesure.js` → **ajouter une entrée à chaque mise à jour**.

## Pièges connus
- **Matériel** : tout passe par `matOk` ; `matPass(s, keep)` / `matSwap` / `MAT_ALT` remplacent ou notent « Matériel optionnel » (`matNote`) — soins et rééducation compris. Nouvel exercice avec matériel → ajouter son alternative dans `MAT_ALT`.
- **Course** : `runBlock()` (douleur ≥ 4 genou/cheville/jambe, blessure sans course, zone en rééducation) → GPS en marche par défaut, test cardio sans impact, échauffement adapté (`warmTxt`).
- **Durées** : enregistrer `exactDur(sec)` + `secR` ; `hmin` affiche les secondes sous 2 min ; `miniTag` marque `mini` (moins de 2 min sans rien de validé) → exclu de la série, des badges et des compteurs (`countable`).
- **Chiffres** : tout compteur affiché passe par `catCount()` (programmes = familles du catalogue `progFamRows()`, préparations = `SPEC`, rééducation, exercices, WOD). Totaux de séances : `sessTot(L)` partout (accueil, progrès, profil, historique, bilan).
- **Paiements** : `PAY_OPEN` (premium.js) reste `false` tant que Nat n’a pas validé statut, CGV, remboursement, support ; un test bloque si un texte dit encore « non professionnel » ou « offert (bêta) ». Offre : `premOffer()`.
- **Textes légaux** : versions dans `LEGAL_DOCS` (confidentialite.js) = « Version AAAA-MM-JJ » en tête de chaque page (test) + historique en bas.
- **Simulation** (`fonctions/simulation.js`) : `G.sim`, aucune position lue, rien enregistré (`simEnd`). Ne jamais la faire passer par `gpsSave`.
- **Accords** : `fem()` / `NIV` / `lvTxt(test)` ; sinon tournure neutre (pas de « tu es prêt / échauffé / sportif »). `secTxt(sec)` pour toute durée en secondes.
- **Contrastes (AA 4,5:1)** : texte en couleur d’accent = `var(--acT)` / `--acT2` / `--acT3` (jamais `color:var(--ac)` : trop clair en thème clair) ; couleur d’état en ligne = `class="hc" style="--hc:…"`. Vérif : axe-core (règle color-contrast) sur sombre, clair, verre et plusieurs couleurs.
- **Accessibilité** : tout bouton sans texte a un `aria-label` ; champs de série nommés ; croix des feuilles en `position:sticky` (toujours visible) ; zoom non bloqué.
- **Images** : `IMG_BR` (généré depuis la luminosité réelle, `base/44-images-luminosite.js`) éclaircit les photos sombres ; une image ne doit jamais montrer un autre exercice (demi-pompes ≠ pompes).
- **Navigation (v21.0, demandée par Nat)** : barre basse Aujourd’hui · S’entraîner · Démarrer (centre, `plusMenu()`, v22.3 : `START4` = 4 actions, `STARTP` = le reste sous « Plus ») · Santé (`vSante`) · Suivi (`vProgres`) ; avatar « Moi » dans l’en-tête → `vProfil`. v21.1 (Nat trouvait trop chargé) : Moi, Santé et Suivi › Aperçu = résumé + lignes `subRow(v,k,…)` qui ouvrent une sous-page `go(v,{s:k})` (`subHead` pour revenir) ; Aujourd’hui allégé (rappels sur une ligne, 4 raccourcis) ; v21.3 : Aujourd’hui affiche le calendrier du mois `homeCal` (le même que Suivi › Historique) à la demande de Nat ; « Ma semaine » (`homeGlance`) reste dans Suivi › Aperçu › En un coup d’œil. S’entraîner = catalogue (`trT` prog/ex/sports/tools, atterrit sur Programmes) ; `go('lib')` redirige vers Exercices. Calendrier (`homeCal`) inchangé, dans Suivi › Historique et sur Aujourd’hui. Version/mise à jour/signalement seulement dans Moi › Aide. Code : `fonctions/onglets.js`. Ne pas restyler ; demander avant de toucher un écran non cité.
- **Répétitions par côté** : `repHint(mv)` (onglets.js) ajoute « par jambe / par bras / par côté » et, pour les haltères du haut du corps, « 2 haltères en même temps » ou « un bras après l’autre » ; les chiffres des programmes sont déjà par côté. Passe par `itPlan` et `apSets`.
- **Création du profil** : `S.obDone[étape]` à chaque « Continuer » ; reprise par `obFirstTodo()` ; accord `S.consent` daté (+ `log`).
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
- **Cerveau blessure (v22.2, `fonctions/blessure.js`, audit validé par Nat, vague 1)** : une seule source, `careZones()` = douleur du jour (≥ 4 → 3) + `healthZones()` + mode reprise (`S.reprise`, ≥ 2). `strictZones`, `prudZones`, `activePain`, `runBlock`, `lowerRisk`, `impactWhy`, `sportRisk`, `specRisk`, `wodRisk`, tests, planning (`careGap`) la lisent : ne jamais relire `S.pain` ou `healthZones()` pour décider d’une adaptation. Raison affichée : `careWhy()` / `careTip()`. Soins : une seule liste `careSoins()`, ajoutée par `soinAdd()`, annoncée par `soinTxt(s)` (tiré de la séance, jamais d’un texte stocké). Isométrie de prévention = `it.prev`, retirée si sans rapport. Déconseiller = `careAsk()` (toujours possible de continuer). `nextProgSession()` passe déjà par `guardSession` : aperçu = lancement.
- **Durées (v22.2, `fonctions/durees.js`)** : un seul calcul, `sessMin(s)` ; à l’écran `durOf(s, opt)` ; `fitDur(s, T)` tient la durée choisie à ± 2 min (soins compris). Échauffement = `warmMin(s)` (5 min, 3 si ≤ 20 min), affiché par `warmPlan()`. Séance vide = 0, rien à afficher. `s.tgt` = durée promise par le nom de la séance. Moins de 2 min = jamais compté (`isMini`).
- **Plan de l’audit v22.1 (3 vagues, validé par Nat le 23/12/2026)** : vague 1 faite en v22.2, vague 2 en v22.3 ; vague 3 (finitions) à lancer **seulement quand Nat le dit**.
- **Clarté (v22.3)** : une porte par fonction. Accueil = forme et douleur (`homeState()`), séance, semaine, calendrier seul `homeCal(1)` (**Nat veut le garder sur Aujourd’hui**) ; aucune carte d’analyse sur l’accueil (carrousel complet `homeCal()` dans Suivi › Historique, `homeKpis()` dans Suivi › En un coup d’œil). Santé = Douleur, `ant`, `reh`, `test`, `recup` + mode reprise (anciennes adresses `zones`, `rep` redirigées). Moi : rappels et `pushSection()` dans Notifications, `syncSection()` dans Données, installation dans Connexions, adresse du serveur seulement dans le tableau de bord (`srvForm()`). Chrono : porte unique Démarrer › Plus. Coach : toujours « Mon coach me suit » / « Je suis coach ».
- **Mode débutant (v22.3)** : `S.easy`, basculé par `easyTog()`. Il change Démarrer (4 lignes, Plus toujours fermé), Outils (`L’essentiel` + « Tous les outils »), Programmes (« Pour toi » ouvert en tête) et Suivi (« Tout le suivi » replié). `socHid()` masque amis, défis et badges jusqu’à la première séance comptée ou la fin de la première semaine, jamais si un profil d’amis ou un coach existe.
- **Effort ressenti** : un seul contrôle, `rpeField(id, titre, valeur, aide)` + `rpeGet(id)` ; ne pas utiliser `rpeBtns` seul (la valeur n’est pas enregistrée).
- **WOD du jour** : `wodOfDay()` ne tire jamais un WOD à risque en version débutante ; testé sur 160 jours (les tests dépendant de la date échouent un jour ou l’autre et bloquent le déploiement).
- **Son (v22.1)** : jamais de `speechSynthesis` hors de `voixTel()` (sur iPhone il prend l’exclusivité du son et coupe la musique, aucun réglage ne l’évite ; testé). Tout passe par `voix(t, {now, packs})` / `say()` (`fonctions/voix.js`) : clips MP3 de `voix/*.bin` joués par Web Audio en session « ambient ». Texte inconnu = portion sautée. Nouvelle phrase ou nouvel exercice → l’ajouter dans `outils/voix/phrases.mjs` et relancer `outils/voix/generer.py` (Piper « siwis », crédit CC BY dans les mentions légales). `now` seulement pour décompte et tempo ; sinon file d’attente. Aucun `<audio>` : même effet que la voix système.
- **Tempo (v22.1, demandé par Nat)** : `it.tempo` = prévu, `it.tpo === 0` = fait sans aujourd’hui, `z.tp` = série faite en tempo (1) ou sans (0). `setSlow(it, z)` (≥ 4 s par répétition) sépare les deux travaux : `suggest(mv, reps, timed, tempo)`, records, stagnation, courbes, bilans. Ne jamais comparer `e1rm` entre séries sans filtrer par `setSlow` / `tpKeep`.
- **Enchaînement (v22.1)** : après une série, `liveNext` → `liveGo` place l’écran (à deux : attend le partenaire). Ne pas ajouter d’autre `scrollIntoView` dans la séance.
- **Rythme des programmes (v22.0)** : `progSessions(p)` donne `freq` séances par semaine en faisant tourner les séances types (`p.seances`) ; `rehProg` fait pareil. Ne jamais compter une séance type pour une semaine. Anciennes progressions : `progFix()` (une fois, `S.prog.v22`). Début différé : `progPlan().wait`. Rééducation : pas de saut de semaine, pas de semaine renforcée.
- **Boutons** : dans un `onclick` d’un gabarit, écrire `\\n` (jamais `\n` : le bouton devient muet ; testé). Nom d’une zone : `zNom(z)` (le ventre n’est pas dans `ZONES`).
- **Textes venus d’un lien ou du serveur** : nettoyer à l’entrée (`wodClean`, `cSan`) et échapper à l’affichage.
- **Suppressions** : ne jamais annoncer un effacement si le serveur n’a pas répondu.
- **KV Cloudflare** : lectures en retard jusqu’à 60 s → une clé = un seul auteur. Coach : `cm` + `cmh` écrits par le coach, `cms` (statuts) et `cd` par le client. Offre gratuite : 1 000 écritures par jour, donc n’écrire que ce qui a changé.
- **Parcours coach** : `python3 tests/e2e_coach.py` (deux navigateurs, serveur local `tests/dev-server.mjs`).
- **Espace coach (v21.7, serveur 4.2 ; statuts séparés en 5.0)** : un seul envoi en cours par client (`cm:{id}:{uid}`, chiffré) ; statuts en métadonnées (`rc` reçu, `r` lu, `st` applique/refuse/plus_tard, `sa`) + historique sans contenu `cmh:{id}:{uid}` (20 derniers, lu par le coach seul via `/msg/hist`, effacé au départ du client). Client : `coachMsgCheck` (ouverture, retour, 30 s, Amis, « Partager maintenant ») → `coachAck(statut)` ; carte `coachMsgCard()` en haut d’Aujourd’hui et `coachInbox()` en haut de Suivi › Amis ; point `.dot` sur Suivi (`coachBadge`). Coach : `coachSend` relit le dépôt avant « Envoyé » ; `coachHist`/`coachWithdraw` dans la fiche client. v21.8 : seuils `CPAIN` (4/10) et `CDROP` (7 j) affichés ; payload `sh` (catégories partagées) et `prof` (niveau, objectif, matériel, avec « programme » ; anciens clients : accord `M.prof`) ; choix du programme `cGroups()` (familles `progFamRows` · `spec` · `reh`), `CPK` filtres, `cPreview`, modification = nouvel envoi `edit:1`. v21.9 (serveur 4.3) : `/coach/{id}/info` (nom seul, sans compte) dans `coachJoinForm` ; `coachRegen` = nouvel espace + suppression de l’ancien → client `M.gone` ; notes `S.coach.notes` (téléphone du coach) ; `coachExport` ; `coachToggle` (récap). Écran en cours gardé au rechargement : `rtKeep()` (sessionStorage `bgRt`).

## Avant chaque mise en ligne
1. `sh build.sh`
2. `node tests/unit.mjs` · `node tests/worker.mjs` · `node tests/video.mjs` · `python3 tests/e2e_smoke.py` · `python3 tests/e2e_coach.py` (tout doit passer ; Cloudflare relance unit + worker et bloque le déploiement en cas d’échec)
3. Captures d’écran si le visuel change
4. Commit en français, terminé par :
   ```
   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   Claude-Session: https://claude.ai/code/session_01DS8AgVMDNfbFQaVtZ1yiFo
   ```
5. `git -c push.negotiate=true push -q`
