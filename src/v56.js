// =====================================================================
// Bogatyr v5.6 : programme sur mesure périodisé, objectifs datés avec prévision, échauffement / retour au calme,
// alerte de surcharge, sommeil, records et pourcentages, vidéos de technique, cardio guidé à la voix,
// transfert par QR code, lien Mon Garde-Manger, courbes de progression des charges, version visible
// =====================================================================
const APP_VERSION = '12.3', APP_DATE = '2026-12-05';
const CHANGELOG = [
  ['12.3', '11/12/2026', 'Fin de chrono visible : pendant les 5 dernières secondes, les bords de l’écran pulsent en rouge en fin d’effort (vert en fin de récup) avec un grand compte à rebours et une vibration. Une pulsation douce par seconde, sous le seuil de sécurité des 3 flashs/s (épilepsie). Partout : rameur, abdos 8 min, cardio guidé, WOD (EMOM, Tabata, AMRAP), gainages chronométrés, repos, fractionné GPS. Désactivable dans Profil › Affichage.'],
  ['12.2', '11/12/2026', 'Plus simple partout : gros bouton « Lancer ma séance » en haut de l’accueil avec alerte de récupération ; « Je m’entraîne maintenant » en 3 questions ; ⭐ favoris (WOD, programmes, séances) ; « Refaire comme la dernière fois » ; séance déjà faite en 2 appuis ; le mois résumé en une phrase dans Progrès ; comparer 2 séances en les cochant dans l’historique ; profil en 3 blocs avec rappels (poids, test) et réglage « Mon matériel » ; chrono des séances guidées repris après une fermeture ; recherche d’exercices en anglais (push up, bench press, deadlift…).'],
  ['12.1', '11/12/2026', 'Nouveaux exercices : pompes sur les genoux (demi-pompes), demi-pompes à mi-amplitude et pompes une et demie. Ils s’insèrent dans la progression des pompes (mur → inclinées → genoux → mi-amplitude → complètes → une et demie → serrées…) pour avancer par plus petites marches.'],
  ['12.0', '11/12/2026', 'Fonctions premium, gratuites : 🔋 Récupération par muscle (silhouette colorée en temps réel, aussi en 6e diapo de l’accueil), 🔥 Carte de chaleur de toutes vos sorties GPS (filtres sport et période) et ⚖️ Comparateur de séances (durée, allure, volume, meilleure série par exercice, kilomètre par kilomètre).'],
  ['11.12', '11/12/2026', 'Séance du jour : « Proposer autre chose » propose enfin une autre séance à chaque appui (autres exercices, autre accent musculaire, même hors programme), avec un bouton pour revenir à la première proposition. Plus d’étirements glissés dans une séance de renfo.'],
  ['11.11', '11/12/2026', 'Accueil : le carrousel retrouve une hauteur fixe, identique pour chaque diapo, avec un calendrier plus compact et des diapos resserrées (tendances, progrès) pour que tout tienne sans espace perdu.'],
  ['11.10', '11/12/2026', 'Accueil : le carrousel ne fait plus sauter la page quand on glisse (la hauteur s’ajuste une fois le geste terminé, plus de défilement vertical piégé dedans) et la barre du bas reste bien fixée sur iPhone.'],
  ['11.9', '10/12/2026', 'WOD : nouvelle catégorie « 🪖 Préparation opérationnelle » (style CrossOps) — WOD de référence, 1er RCP, 3e RPIMa, 21e RIMa, 53e RT, BSPP, hommage Matthieu Toinette, 3 séances par niveau et 5 séances sac à dos / sans matériel.'],
  ['11.8', '10/12/2026', 'Kettlebell : nouveau choix de matériel « Kettlebell » séparé des haltères, 3 programmes 100 % kettlebell (Fondations, Force & cardio, Double kettlebell) et créateur de programme compatible. WOD : 40 Hero WODs ajoutés (Kalsu, Hidalgo, Holleyman, Bull, Glen, Arnie, Lumberjack 20, Chad…), soit 92 WOD au total dont 55 Heroes, chacun en 3 versions, et un filtre par niveau.'],
  ['11.7', '10/12/2026', 'Finitions : images pour les 17 exercices de rééducation, muscles ciblés ajoutés (haltérophilie, box jump, rameur…), plus de doublons dans la bibliothèque, boutons et petits textes agrandis pour le doigt et la lecture.'],
  ['11.6', '10/12/2026', 'Audit : correction de plantages rares (profil avec blessure, anciens tests incomplets, programme introuvable), créateur de programme au vouvoiement comme le reste, distances avec virgule (8,0 km), flèches du calendrier lisibles par les lecteurs d’écran.'],
  ['11.5', '10/12/2026', 'Blessures précises : 47 blessures du sport au choix dans le profil santé (LCA, ménisque, tendinite rotulienne ou d’Achille, entorse, fasciite, périostite, fracture de fatigue, ischios, pubalgie, prothèses, lombalgie, hernie discale, sciatique, coiffe des rotateurs, luxation d’épaule, tennis elbow, canal carpien, diastasis…). Pour chacune : exercices déconseillés retirés et remplacés, course remplacée par vélo ou natation tant que l’impact est déconseillé, 1 à 2 exercices de soin ajoutés aux séances, conseil clé et programme de rééducation conseillé. Le créateur de programme en tient compte.'],
  ['11.4', '10/12/2026', 'Rameur : cadence d’effort et cadence de récupération séparées (bip et voix pour chacune), aussi dans les séances guidées rameur, SkiErg et vélo. Rappel clair avant de commencer (effort, récup, nombre de répétitions, durée totale, déroulé, conseil technique), puis « C’est parti ». Accueil : le carrousel prend la hauteur de chaque diapo (plus d’espace vide), courbe du temps d’entraînement sur 12 semaines dans Tendances, mini-courbes de progression par exercice dans Mes progrès.'],
  ['11.3', '10/12/2026', 'Installation dès le premier lancement : après « Commencer », un écran guide l’ajout à l’écran d’accueil avant de créer le profil (iPhone : étapes illustrées et avertissement sur les données séparées de Safari ; Android : installation en un toucher ; ouverture depuis Instagram ou Facebook : comment passer dans le navigateur). Bouton « Installer sur mon téléphone » sur la page d’accueil de présentation, et rappel d’installation visible aussi pour les nouveaux.'],
  ['11.2', '10/12/2026', 'Durées faciles à régler : sélecteur ±1, 5, 10, 20 min (et ±15 s), durées toutes prêtes ou saisie libre (25, 12:30, 90s) pour le minuteur rameur et les séries chronométrées longues ; « Rameur, vélo… : je choisis ma durée » dans Cardio guidé. Courbes : déroulé effort / récupération affiché avant et pendant la séance (avec votre position), puis dans le détail de la séance avec le rythme de chaque répétition et la charge de chaque série. Tempo : animation qui explique les 4 chiffres, et métronome plein écran pendant la série (charge qui descend et remonte, couleur et son différents par phase, tic chaque seconde, voix qui compte). Bouton « Valider et démarrer » dès que la durée est choisie, et « Démarrer la séance maintenant » après la création d’un programme.'],
  ['11.1', '10/12/2026', 'Navigation simplifiée : « S’entraîner » en 3 onglets (Démarrer, Programmes, Outils) avec une barre de recherche ; dans Progrès, « Historique » remplace « Sports » (toutes les séances par mois, filtre par sport, recherche, ajout d’une séance faite) ; bouton ＋ avec recherche intégrée et tous les départs de séance ; carte « Où trouver quoi ? » ; liens « Toutes mes séances » et « Mes progrès » sous le calendrier ; recherche mise à jour avec les nouveautés.'],
  ['11.0', '10/12/2026', 'Nouveau : « Créer mon programme » en 10 questions (objectif, matériel, niveau et maxis connus, jours, temps par séance, organisation, muscles prioritaires, exercices à garder ou éviter, gênes, autre sport, durée et style de progression). Programme périodisé (volume → force → intensification, semaine allégée, test final), volume par muscle calculé sur les repères des études, jambes placées loin de l’autre sport, aperçu modifiable (remplacer, retirer, ajouter un exercice). Temps par séance dans le profil : les programmes existants s’y ajustent ; une série de plus sur les mouvements de base pour les confirmés ; remplacement d’exercice gardé pour tout le programme ; durée estimée réaliste (échauffement compris).'],
  ['10.5', '05/12/2026', 'Progression des charges revue : hausses réalistes selon le matériel (haltères de 1 en 1 puis 2 en 2, barre +2,5 kg, +5 kg sur les gros mouvements lourds, kettlebell +4 kg) ; double progression sur les petits exercices et les séries longues (répétitions d’abord, puis la charge) ; charge recalculée sur le 1RM estimé quand le nombre de répétitions change ; reprise après une pause (−10 à −30 %) puis remontée rapide vers le niveau d’avant. Nouveau rappel « Vous pouvez augmenter » quand la charge ne bouge plus alors que tout est réussi. Nouvel écran « Mes progrès » (4 ou 12 semaines, avec et sans charge) dans le carrousel de l’accueil et dans Progrès.'],
  ['10.4', '05/12/2026', 'Accueil : l’affiche Bogatyr revient tout en haut ; le calendrier devient un carrousel à faire glisser : calendrier et suivi du mois, puis répartition par sport, semaine par semaine, et tendances sur 6 mois (évolution, effort moyen, records, plus longue séance et distance).'],
  ['10.3', '05/12/2026', 'Accueil : le calendrier du mois s’affiche tout en haut avec le suivi (jours actifs sur l’objectif, séances, temps total, km, avance ou retard, comparaison avec le mois dernier). Les « dernières séances » sont retirées de l’accueil (toujours dans l’historique).'],
  ['10.2', '05/12/2026', 'Modifier une séance déjà faite : ajout en un geste des « Abdos en 8 minutes » (les 8 exercices × 30 reps) ou d’une de vos séances types, ajout d’exercices quel que soit le sport, saisie après coup des coups / cadence / mètres (rameur, SkiErg, vélo…) et du rythme par minute des séances cardio. Les noms d’exercices personnalisés s’affichent partout.'],
  ['10.1', '05/12/2026', 'Rameur, SkiErg, BikeErg et corde : nombre de coups (ou sauts), rythme par minute et mètres sous chaque série, avec un bip au rythme visé pendant le chrono. Séances rameur, vélo, course, marche et natation : minuteur inversé réglable (répétitions × durée, récupération, cadence visée) guidé à la voix. Nouveau : « Abdos en 8 minutes » guidé (8 exercices × 30 répétitions comptées au rythme, pauses de 30 s), dans Cardio guidé et la recherche.'],
  ['10.0', '05/12/2026', 'Tendons & temps sous tension : tempo chiffré (ex. 3-1-1-0) sur les exercices clés, qui évolue selon la phase ; métronome sonore et vocal pendant les séries, temps sous tension calculé et affiché dans le bilan ; isométrie lourde (45 s) ajoutée aux programmes de force et aux préparations par sport, ciblée sur leurs tendons à risque (Achille, rotulien, coude, épaule, adducteurs) ; nouveau programme « Tendons solides » de 12 semaines (isométrie → charges lourdes lentes → pliométrie). 7 nouveaux exercices.'],
  ['9.9', '04/12/2026', 'WOD : les règles du format (EMOM, Death by, AMRAP, pour le temps, Tabata, max) s’affichent avant le chrono. EMOM : boutons « ✅ Minute réussie / ❌ Ratée » pendant la séance et grille des minutes pré-remplie à la fin (plus de question inutile quand tout est fait). Death by : bouton « Pas fini » qui arrête et donne le score. Tabata et max : compteur « +1 répétition ».'],
  ['9.8', '04/12/2026', 'Fiabilité et sérénité : tests automatiques avant chaque mise en ligne (appli, serveur et parcours dans un navigateur), appli plus légère (−10 %), conditions d’utilisation, pseudos injurieux refusés et bouton ⚑ pour signaler un pseudo, « Signaler un problème », adresse de surveillance du serveur, test cardio vélo / natation / rameur sans la photo de course.'],
  ['9.7', '04/12/2026', 'Confidentialité (RGPD) : politique de confidentialité et mentions légales, information et âge minimum (15 ans) dès le premier écran, accord explicite pour Strava et le coach IA, écran « Vos données » avec retrait de chaque accord, « Supprimer toutes mes données » (téléphone + serveur), effacement automatique sur le serveur après 13 mois sans utilisation, seul le prénom Strava est conservé.'],
  ['9.6', '04/12/2026', '« J’ai déjà mes chiffres » : les sportifs entrent directement leurs valeurs connues (FC max et repos, VO₂max, VMA ou un chrono 5 km → marathon, FTP, 400 m nage, 2 000 m rameur, 1RM squat / couché / terre / militaire, tractions et pompes max). Zones, allures, charges de départ, niveau et programmes s’adaptent sans refaire de test.'],
  ['9.5', '04/12/2026', 'Test de départ adapté à votre sport : choisissez votre sport d’endurance principal (course, vélo, natation, rameur, triathlon) et le test cardio s’adapte — vélo 20 min en watts (FTP calculée), 400 m nage, 2 000 m rameur ou course. Notes calculées avec les repères de votre âge et de votre sexe.'],
  ['9.4', '04/12/2026', 'Vélo pour cyclistes confirmés : créateur de séances (modèles ou texte « 3x12min 95% r4min », réglage aux boutons ±), mode guidé en watts avec bips, export Zwift (.zwo), puissance des sorties (fichiers .fit, Strava, saisie), courbe de puissance, TSS et courbe forme / fatigue / fraîcheur. 8 programmes vélo × 4 niveaux (jusqu’à élite avec séances « Défi ») et préparation triathlon (Sprint à Ironman) calculée d’après vos temps, avec courbe de charge, affûtage et plan de course. Programmes fondés sur les études (polarisé, 30/15 de Rønnestad, affûtage de Bosquet…).'],
  ['9.3', '04/12/2026', 'Accueil : les séances faites aujourd’hui s’affichent avec leurs chiffres (durée, volume, séries, distance, calories, effort). Touchez-en une pour voir toutes ses statistiques.'],
  ['9.2', '04/12/2026', 'Coach IA : vraie conversation (il se souvient de vos échanges), bilan automatique après chaque séance, récap de la semaine le dimanche soir, charges proposées exercice par exercice d’après vos dernières performances (bornées pour rester prudentes), bouton « Tester ma clé » et modèles Gemini toujours à jour.'],
  ['9.1', '04/12/2026', '33 exercices ajoutés (pull-over à la poulie, curl marteau un bras à la poulie, curl bayésien, rowing Pendlay / Kroc / Meadows / seal row, Z press, Lu raise, belt squat, hip thrust machine…). Recherche plus tolérante (tirets, pluriels, noms anglais : « cable », « hammer »…). Créez vos propres exercices : ils sont gardés dans la bibliothèque, modifiables et inclus dans les sauvegardes.'],
  ['9.0', '04/12/2026', 'Sauvegarde fichier chiffrée par mot de passe (AES-256) : rangez-la dans iCloud Drive ou Google Drive sans risque, photos et tracés GPS compris. La sauvegarde en ligne chiffrée inclut maintenant les tracés GPS.'],
  ['8.9', '03/12/2026', 'Calories corrigées : une séance de musculation enregistrée rapidement (chrono court ou notée après coup) était très sous-estimée ; le calcul se base maintenant aussi sur le travail réel (séries + repos), et le poids du corps intense compte davantage. Créer sa séance : nom dès le départ, réglage de tout (séries, répétitions, charge, durée) et repos identique ou différent série par série. Séances types modifiables (✏️). Noms de séances revus dans tous les programmes.'],
  ['8.8', '03/12/2026', 'Installation sur l’écran d’accueil proposée dès la création du profil (sur iPhone : avant de remplir, car l’icône a sa propre mémoire). Taille, poids et mensurations contrôlés : valeurs impossibles refusées, gros écart de poids à confirmer.'],
  ['8.7.1', '03/12/2026', 'Les liens partagés (appli, séances, parcours) utilisent l’adresse réellement ouverte : ils marchent pour vos amis.'],
  ['8.7', '03/12/2026', 'Mode clair (Profil › Affichage), rappel de sauvegarde mensuel, « Partager ma semaine » en image, effort de fin de séance en 10 boutons, 6 badges des héros bogatyrs, couleurs de l’appli appliquées partout.'],
  ['8.6', '03/12/2026', 'Choisissez la couleur de l’appli : vert, rouge, bleu, violet, orange, or, rose ou turquoise (Profil › Affichage et séance, ou recherche « couleur »). Boutons, logo, graphiques et bannières suivent.'],
  ['8.5', '03/12/2026', 'Retour au thème vert. Logo, icône, bannières et écran « Au combat ! » passent au vert Bogatyr.'],
  ['8.4', '03/12/2026', 'Fini le manga : bannières Bogatyr (proverbes russes, mot du jour, légendes des bogatyrs) et écran « Au combat ! » au départ de séance et sur les records. Nouvelle icône forcée (casque).'],
  ['8.3.1', '03/12/2026', 'iPhone (iOS 26) : la barre du bas ne remonte plus au milieu de l’écran en défilant ; elle se cache quand le clavier est ouvert.'],
  ['8.3', '03/12/2026', 'Nouveau logo Bogatyr : le casque du bogatyr remplace le O. Nouvelle icône d’appli (le casque), logo dans l’en-tête et sur l’accueil. Fichiers d’impression dans le dossier marque/.'],
  ['8.2', '03/12/2026', 'L’appli s’appelle désormais Bogatyr (богатырь, le héros-guerrier des légendes russes). Nouvelle adresse : sport-suivi.bogatyr.workers.dev. Vos données et vos sauvegardes restent compatibles.'],
  ['8.1.1', '03/12/2026', 'Bouton « 💾 Tout sauvegarder (un seul fichier) » en tête de Sauvegarde et données : toutes les séances depuis le début, photos, tracés GPS (désormais inclus) et réglages ; restauration complète.'],
  ['8.1', '02/12/2026', 'Pénalités : bouton « 💪 Faire ma pénalité » (accueil et Progrès), lancement direct (burpees, pompes, gainage, course, séance bonus ou la vôtre), pénalité marquée « Faite » et non comptée dans l’objectif de la semaine ; pénalités toutes prêtes et objectifs modifiables. Jusqu’à 7 séances par semaine partout (programme sur mesure en PPL × 2, + récup active le 7ᵉ jour).'],
  ['8.0', '02/12/2026', 'Vrais cycles semaine par semaine (5/3/1, powerbuilding, PPL avec décharges), dictée améliorée (listes « 10, 8, 8, 6 », bench, yoga/tennis/foot, cardio + muscu dans la même phrase), colonne kg masquée au poids du corps (bouton « + Lest »), bannière masquable, textes plus lisibles et boutons plus faciles à toucher, saisie rapide contrôlée, PDF semaine du lundi, photos préchargées seulement en Wi-Fi.'],
  ['7.9.3', '02/12/2026', 'Bouton « ✏️ Modifier » sur chaque séance (date, durée, effort, distance, séries, charges, exercices), nom de la séance en direct sur sa propre ligne, dénivelé et allure calculés pareil partout, « Élite » cohérent, messages en haut de l’écran et regroupés.'],
  ['7.9.2', '02/12/2026', 'Audit : faille des liens partagés corrigée, saisies de séries contrôlées (virgule acceptée, charges improbables à confirmer, records faussés nettoyés), antécédent santé jamais perdu à l’inscription, profil santé appliqué partout (programmes conseillés, échauffements, WOD du jour, exercices remplacés au lieu d’être retirés)'],
  ['7.9.1', '02/12/2026', 'Dictée de séance corrigée : nombres en toutes lettres, phrases sans virgules, « 3 séries de 10 squats », minutes et secondes, rameur · bouton micro qui écoute jusqu’à ce qu’on le touche · si le micro de l’appli est bloqué sur iPhone, bascule sur la dictée du clavier · aperçu en direct pendant la frappe'],
  ['7.9', '02/12/2026', 'Menus réorganisés : chaque onglet a un rôle clair et chaque fonction une seule place · recherche 🔍 dans toute l’appli · 2 séances par jour (proposition de la 2e séance, muscles déjà travaillés, charge du jour) · « kg par haltère » affiché en séance'],
  ['7.8', '01/12/2026', 'GPS haute précision : calibrage avant le départ, filtre de Kalman (position + vitesse Doppler) qui écarte les sauts, lissage du tracé à l’enregistrement, tracés détaillés jusqu’à 4 000 points en gardant les virages, précision affichée en mètres'],
  ['7.7', '01/12/2026', 'GPS : suivre un parcours (sortie passée, lien d’ami ou fichier GPX) avec alerte hors parcours, course contre son fantôme, annonces vocales au choix (fréquence + contenu), cartes hors ligne · bilan mensuel en PDF · défi du mois entre amis (séances, km, jours actifs, D+, heures)'],
  ['7.6', '01/12/2026', 'GPS : vitesse en km/h (course et vélo), vitesse max, D−, montée m/h · indicateurs en direct au choix (jusqu’à 9) · relief et courbes de niveau sur la carte · altitude lue sur le modèle de terrain (pente et dénivelé bien plus précis que le GPS du téléphone) + bouton pour corriger les anciennes sorties'],
  ['7.5', '30/11/2026', 'Tests complémentaires facultatifs (force en salle, cardio course/rameur/vélo/natation, mobilité & équilibre, saut) et profil par qualité · charges de départ calculées sur le 1RM · bilan du mois avec check-list (pesée, mensurations, photo, pouls au repos, tests) et alerte claire en cas de retard'],
  ['7.4', '30/11/2026', 'Rameur & SkiErg : nouveau sport (allure /500 m, records 500 m à 10 km), 6 programmes (débuter, progresser, performer), SkiErg dans la bibliothèque, 2 cardios guidés et 5 WOD'],
  ['7.3', '30/11/2026', 'Carte GPS gratuite sans clé (OpenFreeMap) · 6 programmes confirmés (5/3/1, PPL 6 jours, powerbuilding, calisthénie avancée, HYROX, course 10 km/semi) avec % du 1RM et RIR/RPE · fractionné GPS guidé à la voix · nouveaux sports : combat, collectifs, raquette, escalade, ski'],
  ['7.2.1', '30/11/2026', 'Bouton « Partager Bogatyr à mes proches » dans Profil : lien (WhatsApp, Messages…) ou QR code à scanner'],
  ['7.2', '30/11/2026', 'Partager à un ami : image de la séance (stats, parcours, WOD), défi WOD avec score à battre, envoi du parcours sur la carte, « Refais ma séance »'],
  ['7.1', '30/11/2026', 'Sortie GPS en direct (carte, allure, temps au km annoncés, pente, D+), tracé coloré des séances importées, bouton « Connecter Strava » (import automatique), 45 WOD célèbres en 3 versions avec chrono For Time / AMRAP / EMOM / Tabata'],
  ['7.0', '28/11/2026', '« Le coach qui s’adapte à ton corps » : page de présentation, exercices au style visuel unique et animés (ralenti, pause), classements entre amis et général (régularité), mode coach chiffré de bout en bout'],
  ['6.9.1', '27/11/2026', 'Sécurité : serveur durci (services de notification officiels uniquement, limites anti-abus, contrôles des données), en-têtes de sécurité, code de sauvegarde exclu des exports'],
  ['6.9', '27/11/2026', 'Confidentialité : page « Vos données », accord demandé avant tout envoi au serveur, plus aucun nom envoyé pour les rappels, santé envoyée à l’IA seulement si vous l’autorisez'],
  ['6.8', '27/11/2026', 'Serveur facultatif (Cloudflare gratuit) : vraies notifications (séances, pesée du mois) et sauvegarde en ligne chiffrée sur le téléphone avec un code secret'],
  ['6.7', '27/11/2026', 'Âge calculé depuis la date de naissance (mis à jour tout seul, anniversaire). Pesée et mensurations proposées chaque mois au même jour, rappel calendrier, guide de mesure, évolution mois par mois'],
  ['6.6', '27/11/2026', 'Nouvelle organisation : Accueil (aujourd’hui), S’entraîner (programmes rangés par familles + outils), Progrès (aperçu, sports, corps, succès), Profil (moi, santé, réglages repliés). Guide « Vos premiers pas » pour les nouveaux'],
  ['6.5', '27/11/2026', 'Création du profil à la première ouverture, profil santé (antécédents datés, conditions médicales) : test, programmes, séances et exercices adaptés pour éviter les blessures'],
  ['6.4', '27/11/2026', 'Nouvelle planche anatomique (vrais muscles : pectoraux, obliques, deltoïdes, vastes, ischios, soléaires…) pour la carte des muscles et la bibliothèque'],
  ['6.3', '27/11/2026', 'Android : installation en un geste, bouton retour géré, raccourcis sur l’icône, police Android'],
  ['6.2', '27/11/2026', 'Bouton « Vérifier la mise à jour » en bas de chaque page, vérification automatique à l’ouverture'],
  ['6.1', '27/11/2026', 'Silhouette des muscles redessinée (bien calibrée) et muscles des grands exercices corrigés'],
  ['6.0', '27/11/2026', 'Difficulté réglable sur 5 crans pour chaque programme, coach qui conseille de monter ou baisser (et avis IA si activée), programmes vérifiés'],
  ['5.9', '27/11/2026', 'Rééducation : 10 programmes (ligament croisé, genou, cheville, Achille, épaule, dos, césarienne, coude, fractures) avec phases, accord du kiné et suivi de la douleur'],
  ['5.8', '27/11/2026', '10 rangs à débloquer (XP), 70 succès en 6 familles, mode débutant, programmes Premiers pas, Je cours 30 min, Remise en forme au féminin, Reprise après bébé, suivi du cycle'],
  ['5.7', '27/11/2026', 'Course et vélo : zones, prédictions de temps, plans sur mesure (5 km → marathon, FTP), volume hebdo ; niveau Élite pour les athlètes très forts'],
  ['5.6', '27/11/2026', 'Programme sur mesure, objectifs datés, échauffement auto, alerte surcharge, sommeil, records %, vidéos, cardio guidé, transfert QR, Garde-Manger, courbes des charges, version visible'],
  ['5.5', '27/11/2026', 'Sauvegarde automatique à chaque série et à chaque saisie'],
  ['5.4', '27/11/2026', 'Sauvegarde fiable : copie de secours, reprise de séance et de test'],
  ['5.3', '27/11/2026', 'Séance du jour, remplacer un exercice, charge au ressenti, bilans, stagnations, raccourcis, pouls montre, photo du mois, partenaire'],
  ['5.2', '27/11/2026', 'L’écran ne se verrouille plus pendant les séances'],
  ['5.1', '27/11/2026', 'Test plus juste, charges et repos personnalisés, analyse du repos, choix d’exercices rapide'],
  ['5.0', '24/11/2026', '997 exercices (silhouette + dossiers), supersets, coach vocal, défis, hors ligne, disques, nutrition'],
  ['4.1', '22/11/2026', 'La page derrière une fenêtre ne bouge plus'],
  ['4.0', '22/11/2026', 'Plus d’exercices, repos avant la séance, statistiques de fin de séance, programmes pompes / tractions / course'],
  ['3.9', '20/11/2026', 'Programmes sans matériel inspirés de Lafay, calories brûlées']
];
function versionFooter() { return `<div class="vfoot"><button class="btn sm" id="updBtn" onclick="checkUpdate(1)">🔄 Vérifier la mise à jour</button><p onclick="changelogSheet()">Bogatyr v${APP_VERSION} · mise à jour du ${fmtDate(APP_DATE, { day: 'numeric', month: 'long', year: 'numeric' })} · nouveautés ›</p></div>`; }
// mise à jour sans geste de rechargement (appli installée sur l’écran d’accueil)
async function checkUpdate(manual) {
  if (!manual && (L || TS)) return; // pas d’interruption pendant une séance ou un test
  const b = $('#updBtn'); if (manual && b) { b.disabled = true; b.textContent = '⏳ Vérification…'; }
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) reg.update().catch(() => {});
    const txt = await (await fetch('index.html?v=' + Date.now(), { cache: 'no-store' })).text(), m = txt.match(/APP_VERSION = '([\d.]+)'/), v = m ? m[1] : null;
    if (v && v !== APP_VERSION) {
      sheet(`<h2>🆕 Nouvelle version ${v} disponible</h2><p class="mu small">Vous avez la ${APP_VERSION}. Vos données restent sur le téléphone : la mise à jour ne change que l’appli.</p><button class="btn pri w" onclick="applyUpdate()">⬇️ Installer maintenant</button>`);
    } else if (manual) toast(navigator.onLine === false ? '📶 Pas de connexion : réessayez avec Internet' : `✅ Vous avez la dernière version (${APP_VERSION})`);
  } catch (e) { if (manual) toast('📶 Impossible de vérifier : pas de connexion ?'); }
  if (manual && b) { b.disabled = false; b.textContent = '🔄 Vérifier la mise à jour'; }
}
async function applyUpdate() {
  try { flushAll(); } catch (e) {}
  toast('⬇️ Installation…');
  try { const ks = await caches.keys(); await Promise.all(ks.filter(k => !/img/.test(k)).map(k => caches.delete(k))); } catch (e) {} // on garde les photos hors ligne
  try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) { await reg.update(); if (reg.waiting) reg.waiting.postMessage('skip'); } } catch (e) {}
  setTimeout(() => location.replace(location.pathname + '?maj=' + Date.now()), 600);
}
function changelogSheet() { sheet(`<h2>🆕 Historique des versions</h2>${CHANGELOG.map(([v, d, t], i) => `<div class="li" style="cursor:default"><span class="em" style="font-size:13px;font-weight:800;color:${i ? 'var(--mu)' : 'var(--ac2)'}">v${v}</span><span class="t"><b>${d}</b><small>${esc(t)}</small></span></div>`).join('')}`); }

// ---------- graphique multi-courbes (canvas) ----------
const PAL = ['#818cf8', '#22c55e', '#f59e0b', '#f43f5e', '#38bdf8', '#a78bfa', '#facc15', '#2dd4bf'];
function multiLine(c, series, opt = {}) {
  if (!c) return; const W = c.width = c.clientWidth * 2, H = c.height = opt.h || 440, x = c.getContext('2d'), P = 70; x.clearRect(0, 0, W, H);
  const all = series.flatMap(s => s.pts); if (!all.length) { x.fillStyle = '#64708a'; x.font = '26px system-ui'; x.textAlign = 'center'; x.fillText('Pas encore assez de données', W / 2, H / 2); return; }
  const t0 = Math.min(...all.map(p => p[0])), t1 = Math.max(...all.map(p => p[0])), lo0 = Math.min(...all.map(p => p[1])), hi0 = Math.max(...all.map(p => p[1])), pad = (hi0 - lo0) * .12 || 2, lo = Math.max(0, lo0 - pad), hi = hi0 + pad;
  const X = t => P + (t1 === t0 ? (W - P - 20) / 2 : (t - t0) / (t1 - t0) * (W - P - 30)), Y = v => H - 46 - (v - lo) / (hi - lo) * (H - 80);
  x.strokeStyle = 'rgba(255,255,255,.07)'; x.fillStyle = '#64708a'; x.font = '20px system-ui'; x.textAlign = 'right';
  for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; x.beginPath(); x.moveTo(P, Y(v)); x.lineTo(W - 10, Y(v)); x.stroke(); x.fillText(v >= 100 ? Math.round(v) : (Math.round(v * 10) / 10).toString().replace('.', ','), P - 8, Y(v) + 7); }
  x.textAlign = 'center'; for (let k = 0; k <= 4; k++) { const t = t0 + (t1 - t0) * k / 4; x.fillText(opt.tlab ? opt.tlab(t) : new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), X(t), H - 12); }
  series.forEach((s, i) => { const col = s.col || PAL[i % PAL.length], pts = [...s.pts].sort((a, b) => a[0] - b[0]); if (!pts.length) return;
    if (s.dash) x.setLineDash([12, 10]); x.beginPath(); pts.forEach((p, k) => k ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))); x.strokeStyle = col; x.lineWidth = s.w || 5; x.lineJoin = 'round'; x.stroke(); x.setLineDash([]);
    if (!s.nodots) pts.forEach(p => { x.beginPath(); x.arc(X(p[0]), Y(p[1]), 6, 0, 7); x.fillStyle = col; x.fill(); }); });
}
const legend = series => `<div class="legend" style="justify-content:flex-start">${series.map((s, i) => `<span><i style="background:${s.col || PAL[i % PAL.length]}"></i>${esc(s.n)}</span>`).join('')}</div>`;

// ---------- courbes de progression des charges ----------
var CH = { mode: 'max', per: 180, sel: null };
function liftSeries(mv, mode) {
  const out = []; S.sessions.forEach(s => (s.items || []).forEach(it => { if (it.mv !== mv) return; const d = it.sets.filter(z => z.done && +z.kg && +z.reps && z.w !== 'E'); if (!d.length) return;
    const v = mode === 'rm' ? Math.max(...d.map(z => e1rm(+z.kg, +z.reps))) : mode === 'vol' ? d.reduce((a, z) => a + z.kg * z.reps, 0) : Math.max(...d.map(z => +z.kg)); out.push([parseD(s.date).getTime(), Math.round(v * 10) / 10]); }));
  return out.sort((a, b) => a[0] - b[0]);
}
function liftedMvs() { const c = {}; S.sessions.forEach(s => (s.items || []).forEach(it => { if (it.sets.some(z => z.done && +z.kg)) c[it.mv] = (c[it.mv] || 0) + 1; })); return Object.entries(c).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
function vCharges() {
  const M = liftedMvs(); if (!CH.sel) CH.sel = M.slice(0, 3);
  CH.sel = CH.sel.filter(m => M.includes(m));
  let h = `<h1 class="vt">Progression des charges</h1>`;
  if (!M.length) { $('#view').innerHTML = h + `<div class="card empty"><div class="e">📈</div>Validez des séries avec une charge (kg) : vos courbes apparaîtront ici.</div>` + versionFooter(); return; }
  h += `<div class="seg" style="margin:4px 0 8px">${[['max', 'Charge max'], ['rm', '1RM estimé'], ['vol', 'Volume']].map(([k, l]) => `<button class="${CH.mode === k ? 'on' : ''}" onclick="CH.mode='${k}';render()">${l}</button>`).join('')}</div>
    <div class="chips hs">${[[90, '3 mois'], [180, '6 mois'], [365, '1 an'], [9999, 'Tout']].map(([k, l]) => `<button class="chip ${CH.per === k ? 'on' : ''}" onclick="CH.per=${k};render()">${l}</button>`).join('')}</div>
    <div class="card" style="margin-top:10px"><canvas class="ch" id="liftChart" height="440"></canvas><div id="liftLeg"></div><p class="mu tiny" style="margin:6px 0 0">${{ max: 'Charge la plus lourde de chaque séance (kg)', rm: '1RM estimé (Epley) : comparable même si les répétitions changent', vol: 'Volume de la séance : répétitions × kg' }[CH.mode]}</p></div>
    <h3 class="sec">Exercices affichés (jusqu’à 5)</h3><div class="chips" style="flex-wrap:wrap">${M.map(m => `<button class="chip ${CH.sel.includes(m) ? 'on' : ''}" onclick="chTog('${m}')">${esc(mvName({ mv: m }))}</button>`).join('')}</div>`;
  h += `<h3 class="sec">Résumé</h3>${CH.sel.map((m, i) => { const S0 = liftSeries(m, CH.mode); if (!S0.length) return ''; const a = S0[0][1], b = S0.at(-1)[1], p = a ? Math.round((b - a) / a * 100) : 0;
    return `<button class="li" onclick="openMv('${m}')"><span class="em" style="color:${PAL[i]}">●</span><span class="t"><b>${esc(mvName({ mv: m }))}</b><small>${String(a).replace('.', ',')} → ${String(b).replace('.', ',')} ${CH.mode === 'vol' ? 'kg de volume' : 'kg'} · ${S0.length} séances</small></span><b style="color:${p >= 0 ? 'var(--ac2)' : '#fb7185'}">${p >= 0 ? '+' : ''}${p} %</b></button>`; }).join('')}`;
  $('#view').innerHTML = h + versionFooter();
  const lim = Date.now() - CH.per * 864e5, ser = CH.sel.map((m, i) => ({ n: mvName({ mv: m }), pts: liftSeries(m, CH.mode).filter(p => p[0] >= lim), col: PAL[i] }));
  setTimeout(() => { multiLine($('#liftChart'), ser); const l = $('#liftLeg'); if (l) l.innerHTML = legend(ser); }, 30);
}
function chTog(m) { const i = CH.sel.indexOf(m); if (i >= 0) CH.sel.splice(i, 1); else { if (CH.sel.length >= 5) CH.sel.shift(); CH.sel.push(m); } render(); }

// ---------- records par exercice et pourcentages ----------
function recordsHtml(mv) {
  const sets = S.sessions.flatMap(s => (s.items || []).filter(it => it.mv === mv).flatMap(it => it.sets.filter(z => z.done && z.w !== 'E').map(z => ({ ...z, date: s.date }))));
  if (!sets.length) return ''; const kg = sets.filter(z => +z.kg && +z.reps);
  if (!kg.length) { const r = Math.max(0, ...sets.map(z => +z.reps || 0)), sc = Math.max(0, ...sets.map(z => +z.sec || 0)); return `<h3 class="sec">🏆 Records</h3><div class="card"><div class="grid2"><div class="kpi"><div class="l">Max répétitions</div><div class="v">${r || '—'}</div></div><div class="kpi"><div class="l">Max durée</div><div class="v">${sc ? sc + ' s' : '—'}</div></div></div></div>`; }
  const best = n => { const c = kg.filter(z => +z.reps >= n).sort((a, b) => b.kg - a.kg)[0]; return c ? `${String(c.kg).replace('.', ',')} kg` : '—'; }, rm = Math.max(...kg.map(z => e1rm(+z.kg, +z.reps)));
  window.__rm = rm;
  return `<h3 class="sec">🏆 Records</h3><div class="card"><div class="grid3">${[1, 3, 5, 8, 10, 12].map(n => `<div class="kpi"><div class="l">${n} rép.</div><div class="v" style="font-size:17px">${best(n)}</div></div>`).join('')}</div>
    <div class="mu small" style="margin-top:8px">1RM estimé : <b style="color:var(--tx)">${Math.round(rm)} kg</b></div>
    <div class="chips" style="margin-top:8px;flex-wrap:wrap">${[50, 60, 70, 75, 80, 85, 90, 95].map(p => `<button class="chip" onclick="toast('${p} % = ${String(Math.round(rm * p / 100 / 2.5) * 2.5).replace('.', ',')} kg (≈ ${Math.max(1, Math.round((100 / p - 1) * 30))} répétitions max)')">${p} %</button>`).join('')}</div>
    <p class="mu tiny" style="margin:6px 0 0">Touchez un pourcentage pour la charge correspondante (arrondie à 2,5 kg).</p></div>`;
}

// ---------- 1. programme sur mesure, périodisé ----------
const SLOTS = { squat: ['squat', 'goblet', 'squath', 'bulgare', 'squatchaise'], hinge: ['sdt', 'sdtr', 'sdtrh', 'hipthrust', 'swing', 'pont'], push: ['dc', 'dch', 'dih', 'pompe', 'pompemur'], pushv: ['dm', 'dmh', 'pikepush', 'pompe'],
  pull: ['tractions', 'tracassist', 'tirage', 'rowb', 'rowh', 'row2h'], row: ['rowb', 'rowh', 'tirhoriz', 'row2h', 'superman'], legs2: ['fentes', 'bulgare', 'presse', 'stepup', 'fentesarr'], ham: ['legcurl', 'sdtr', 'nordic', 'pont'],
  arms: ['curl', 'marteau', 'curlbarre'], tri: ['triceps', 'barrefront', 'dips', 'dipschaise'], core: ['gainage', 'deadbug', 'releve', 'gainlat'], shoulder: ['elev', 'facepull', 'oiseau', 'bandpa'], calf: ['mollets', 'molletexc'] };
function slot(k, used) { const c = (SLOTS[k] || []).map(mvById).filter(m => m && matOk(m) && !used.includes(m.id)); return c[0] ? c[0].id : null; }
function buildCustomProg() {
  const P = S.profile, t = S.tests.at(-1), lvl = t ? t.level : 1, days = clamp(+P.jours || 3, 1, 7), O = RX_OBJ[P.obj] || RX_OBJ.forme;
  const sem = lvl === 1 ? 8 : lvl === 2 ? 10 : 12;
  const splits = days <= 3 ? [['Corps entier A', ['squat', 'push', 'row', 'ham', 'core']], ['Corps entier B', ['hinge', 'pushv', 'pull', 'legs2', 'core']], ['Corps entier C', ['legs2', 'push', 'pull', 'shoulder', 'arms']]].slice(0, days)
    : days === 4 ? [['Haut du corps A', ['push', 'row', 'pushv', 'arms', 'tri']], ['Bas du corps A', ['squat', 'ham', 'legs2', 'calf', 'core']], ['Haut du corps B', ['pull', 'push', 'shoulder', 'tri', 'arms']], ['Bas du corps B', ['hinge', 'legs2', 'squat', 'calf', 'core']]]
    : days === 5 ? [['Pousser (pecs, épaules, triceps)', ['push', 'pushv', 'tri', 'shoulder']], ['Tirer (dos, biceps)', ['pull', 'row', 'arms', 'shoulder']], ['Jambes', ['squat', 'ham', 'legs2', 'calf']], ['Haut du corps', ['push', 'pull', 'pushv', 'core']], ['Bas du corps', ['hinge', 'legs2', 'squat', 'core']]]
    : [['Pousser A', ['push', 'pushv', 'tri', 'shoulder']], ['Tirer A', ['pull', 'row', 'arms', 'shoulder']], ['Jambes A', ['squat', 'ham', 'legs2', 'calf']], ['Pousser B', ['pushv', 'push', 'tri', 'core']], ['Tirer B', ['row', 'pull', 'arms', 'shoulder']], ['Jambes B', ['hinge', 'legs2', 'squat', 'core']]].concat(days === 7 ? [['Récup active · mobilité', 'MOB']] : []); /* 6-7 j : PPL × 2 (+ 1 récup active) */
  // phases : volume → décharge → force → décharge… (bloc de 4 semaines)
  const phase = w => (w + 1) % 4 === 0 ? 'D' : Math.floor(w / 4) % 2 === 0 ? 'V' : 'F';
  const weeks = Array.from({ length: sem }, (_, w) => splits.map(([nom, slots], i) => {
    if (slots === 'MOB') return { nom: `Sem. ${w + 1} · ${nom}`, sport: 'mobilite', items: [['chatvache', 60], ['chien', 45], ['fentebasse', 45], ['pigeon', 60], ['enfant', 60]].filter(([id]) => mvById(id)).map(([mv, sec]) => ({ mv, sets: 2, sec, rest: 10 })), key: `${w}-${i}`, week: w + 1, ph: 'R' };
    const ph = phase(w), used = [], items = slots.map(k => { const id = slot(k, used); if (!id) return null; used.push(id); const m = mvById(id), poly = isPoly(m), timed = m.t || /gainage|deadbug|gainlat/.test(id);
      if (timed) return { mv: id, sets: ph === 'D' ? 2 : 3, sec: 30 + Math.min(30, w * 3), rest: 30 };
      const base = poly ? O.r[0] : O.r[1], reps = ph === 'V' ? base + 2 : ph === 'F' ? Math.max(3, base - 2) : base, sets = ph === 'D' ? 2 : (lvl >= 4 ? 5 : lvl >= 2 ? 4 : 3);
      return { mv: id, sets, reps, rest: ph === 'F' && poly ? Math.max(O.rest, 150) : poly ? O.rest : Math.max(45, Math.round(O.rest * .6 / 15) * 15) }; }).filter(Boolean);
    return { nom: `Sem. ${w + 1} · ${nom} · ${ph === 'D' ? 'allégée' : ph === 'F' ? 'force' : 'volume'}`, sport: 'muscu', items, key: `${w}-${i}`, week: w + 1, ph };
  }));
  return { id: 'custom', nom: 'Mon programme sur mesure', obj: P.obj, niv: lvl, sem, freq: days, mat: 'perso', ic: '🧬',
    desc: `${sem} semaines, ${days} séances par semaine, construit pour vous : objectif ${O.n}, niveau ${NIV[lvl].toLowerCase()}, avec votre matériel. Alterne des blocs volume (plus de répétitions) et force (plus lourd), avec une semaine allégée toutes les 4 semaines.`,
    prog: 'Les charges montent automatiquement quand vous réussissez toutes les séries ; le programme se recalcule si vous changez d’objectif, de jours ou de matériel.', weeks };
}
function customProgInstall() { const i = PROGRAMS.findIndex(p => p.id === 'custom'); const p = buildCustomProg(); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.unshift(p); return p; }
function customProgSheet() {
  const p = customProgInstall(), W = p.weeks;
  sheet(`<div style="font-size:40px">🧬</div><h2>Programme sur mesure</h2><p class="small">${esc(p.desc)}</p>
    <div class="phases">${W.map((w, i) => `<span class="ph ${w[0].ph}" title="Semaine ${i + 1}">${i + 1}</span>`).join('')}</div><div class="legend" style="justify-content:flex-start"><span><i style="background:#818cf8"></i>Volume</span><span><i style="background:#f59e0b"></i>Force</span><span><i style="background:#64748b"></i>Allégée</span></div>
    <h3 class="sec">Semaine 1</h3>${W[0].map(s => `<div class="kpi" style="margin-top:8px"><b>${esc(s.nom.replace(/^Sem\. 1 · /, ''))}</b><div class="mu small" style="margin-top:4px">${s.items.map(it => `${esc(mvName(it))} ${esc(itPlan(it))}`).join(' · ')}</div></div>`).join('')}
    <p class="mu tiny" style="margin-top:8px">Basé sur : ${S.tests.length ? 'votre dernier test' : 'niveau débutant (faites le test pour l’ajuster)'}, objectif « ${OBJ[S.profile.obj]} », ${p.freq} jours/semaine, matériel du profil.</p>
    <button class="btn pri w" style="margin-top:12px" onclick="S.prog={id:'custom',start:today(),done:[]};S.customProg=1;save();closeSheet();go('home');toast('🧬 Programme sur mesure lancé !')">${ic('play')}Lancer ce programme</button>`);
}

// ---------- 2. objectifs datés avec prévision ----------
function goalVal(g) { const pts = g.kind === 'kg' ? liftSeries(g.mv, 'rm') : S.sessions.flatMap(s => (s.items || []).filter(it => it.mv === g.mv).map(it => [parseD(s.date).getTime(), Math.max(0, ...it.sets.filter(z => z.done).map(z => g.kind === 'sec' ? +z.sec || 0 : +z.reps || 0))])).filter(p => p[1] > 0).sort((a, b) => a[0] - b[0]); return pts; }
function goalForecast(g) {
  const pts = goalVal(g), cur = pts.length ? Math.max(...pts.slice(-3).map(p => p[1])) : 0, dl = parseD(g.date).getTime();
  if (cur >= g.target) return { cur, done: true, pts };
  const rec = pts.filter(p => p[0] >= Date.now() - 70 * 864e5); let slope = 0;
  if (rec.length >= 3) { const n = rec.length, mx = rec.reduce((a, p) => a + p[0], 0) / n, my = rec.reduce((a, p) => a + p[1], 0) / n; const num = rec.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0), den = rec.reduce((a, p) => a + (p[0] - mx) ** 2, 0); slope = den ? num / den : 0; }
  const eta = slope > 0 ? Date.now() + (g.target - cur) / slope : null, need = (g.target - cur) / Math.max(1, (dl - Date.now()) / (7 * 864e5));
  return { cur, pts, slope, eta, need, ok: eta && eta <= dl, late: eta && eta > dl };
}
const GK = { kg: ['kg (1RM estimé)', 'kg'], reps: ['répétitions en une série', 'rép.'], sec: ['secondes', 's'] };
function goalsCard() {
  const G = S.objectifs || []; if (!G.length) return `<div class="card row" style="cursor:pointer;gap:10px" onclick="goalNew()"><span style="font-size:24px">🎯</span><div style="flex:1"><b>Fixez-vous un objectif daté</b><div class="mu small">Ex. 15 tractions le 1er mars : l’appli prévoit la date où vous l’atteindrez.</div></div>${ic('right')}</div>`;
  return `<h3 class="sec">🎯 Mes objectifs <a onclick="goalNew()">+ Objectif</a></h3>${G.map(g => { const F = goalForecast(g), u = GK[g.kind][1], pc = clamp(Math.round(F.cur / g.target * 100), 0, 100);
    const st = F.done ? '✅ Atteint !' : F.ok ? `🟢 En avance : prévu le ${fmtDate(ymd(new Date(F.eta)), { day: 'numeric', month: 'short' })}` : F.late ? `🟠 En retard : prévu le ${fmtDate(ymd(new Date(F.eta)), { day: 'numeric', month: 'short', year: 'numeric' })}` : F.pts.length < 3 ? '⏳ Prévision après 3 séances' : '🔴 Pas de progrès récent : il faut changer quelque chose';
    return `<div class="card" style="cursor:pointer" onclick="goalOpen('${g.id}')"><div class="row" style="justify-content:space-between"><b>${esc(mvName({ mv: g.mv }))} : ${String(g.target).replace('.', ',')} ${u}</b><span class="mu tiny">avant le ${fmtDate(g.date, { day: 'numeric', month: 'short' })}</span></div>
      <div class="pbar" style="margin:8px 0 4px"><i style="width:${pc}%"></i></div><div class="mu small">${String(Math.round(F.cur * 10) / 10).replace('.', ',')} / ${String(g.target).replace('.', ',')} ${u} · ${st}</div></div>`; }).join('')}`;
}
function goalNew() {
  const M = [...new Set([...liftedMvs(), ...recentMv(), 'tractions', 'pompe', 'dc', 'squat', 'sdt', 'gainage'])].filter(mvById);
  const d = new Date(); d.setDate(d.getDate() + 84);
  sheet(`<h2>🎯 Nouvel objectif</h2><label class="f">Exercice<select class="in" id="gM">${M.map(m => `<option value="${m}">${esc(mvName({ mv: m }))}</option>`).join('')}</select></label>
    <label class="f">Mesure<select class="in" id="gK"><option value="reps">Répétitions en une série</option><option value="kg">Charge (1RM estimé, kg)</option><option value="sec">Durée (secondes)</option></select></label>
    <div class="grid2"><label class="f">Cible<input class="in" type="number" inputmode="decimal" id="gT" placeholder="15"></label><label class="f">Date limite<input class="in" type="date" id="gD" value="${ymd(d)}"></label></div>
    <button class="btn pri w" style="margin-top:10px" onclick="goalSave()">${ic('check')}Enregistrer</button>`);
}
function goalSave() { const t = +String($('#gT').value).replace(',', '.'); if (!t) return toast('Indiquez une cible'); S.objectifs = S.objectifs || []; S.objectifs.push({ id: uid(), mv: $('#gM').value, kind: $('#gK').value, target: t, date: $('#gD').value || today(), created: today() }); save(); closeSheet(); render(); toast('🎯 Objectif enregistré'); }
function goalOpen(id) {
  const g = (S.objectifs || []).find(x => x.id === id); if (!g) return; const F = goalForecast(g), u = GK[g.kind][1];
  sheet(`<h2>🎯 ${esc(mvName({ mv: g.mv }))} : ${String(g.target).replace('.', ',')} ${u}</h2><p class="mu small">Avant le ${fmtDate(g.date, { day: 'numeric', month: 'long', year: 'numeric' })} · actuel ${String(Math.round(F.cur * 10) / 10).replace('.', ',')} ${u}</p>
    <div class="card"><canvas class="ch" id="goalChart" height="380"></canvas>${legend([{ n: 'Vos séances' }, { n: 'Tendance', col: '#22c55e' }, { n: 'Cible', col: '#f59e0b' }])}</div>
    <div class="tip">${F.done ? '✅ Objectif atteint, bravo ! Fixez-en un nouveau.' : F.slope > 0 ? `Au rythme actuel (+${String(Math.round(F.slope * 7 * 864e5 * 10) / 10).replace('.', ',')} ${u} par semaine), vous l’atteindrez vers le <b>${fmtDate(ymd(new Date(F.eta)), { day: 'numeric', month: 'long', year: 'numeric' })}</b>. ${F.ok ? 'Vous êtes en avance 💪' : `Pour tenir la date, il faudrait +${String(Math.round(F.need * 10) / 10).replace('.', ',')} ${u} par semaine : ajoutez une séance ciblée ou voyez les solutions de stagnation.`}` : 'Pas encore assez de séances récentes ou pas de progrès : faites l’exercice au moins 3 fois et suivez les conseils de progression.'}</div>
    <button class="btn ghost w" style="margin-top:8px" onclick="S.objectifs=S.objectifs.filter(x=>x.id!=='${g.id}');save();closeSheet();render()">${ic('trash')}Supprimer l’objectif</button>`);
  setTimeout(() => { const dl = parseD(g.date).getTime(), last = F.pts.at(-1), ser = [{ n: 'Séances', pts: F.pts }, { n: 'Cible', pts: [[F.pts.length ? F.pts[0][0] : Date.now(), g.target], [dl, g.target]], col: '#f59e0b', dash: 1, nodots: 1, w: 3 }];
    if (F.slope > 0 && last) ser.push({ n: 'Tendance', pts: [[last[0], F.cur], [Math.min(F.eta, dl + 60 * 864e5), F.cur + F.slope * (Math.min(F.eta, dl + 60 * 864e5) - last[0])]], col: '#22c55e', dash: 1, nodots: 1, w: 3 });
    multiLine($('#goalChart'), ser, { h: 380 }); }, 60);
}

// ---------- 3. échauffement automatique et retour au calme ----------
const WARM = { quadris: '10 squats lents + 10 fentes', fessiers: '10 ponts fessiers', ischios: '10 balancés de jambe + 8 good mornings à vide', pecs: '10 pompes faciles + cercles de bras', dorsaux: '10 tirages à l’élastique ou 20 s de suspension', milieudos: '10 écartés d’élastique', epaules: 'cercles de bras + 10 Y-T-W', biceps: 'rotations des coudes et poignets', triceps: 'rotations des coudes + 10 pompes au mur', abdos: '10 dead bugs', lombaires: '10 chat-vache', mollets: '20 montées sur pointes', trapezes: '10 haussements d’épaules' };
const COOL = { quadris: 'Quadriceps debout, talon-fesse : 30 s par jambe', ischios: 'Ischios assis jambe tendue : 30 s par jambe', fessiers: 'Fessiers allongé, cheville sur le genou : 30 s par côté', pecs: 'Pectoraux contre un mur, bras à 90° : 30 s par côté', dorsaux: 'Grand dorsal bras en l’air penché sur le côté : 30 s par côté', epaules: 'Épaule bras croisé devant la poitrine : 30 s par côté', triceps: 'Triceps main derrière la tête : 30 s par bras', biceps: 'Biceps bras tendu contre un mur : 30 s par bras', abdos: 'Cobra allongé sur le ventre : 30 s', lombaires: 'Genoux contre la poitrine : 30 s', mollets: 'Mollet contre un mur : 30 s par jambe', milieudos: 'Dos rond, bras tendus devant : 30 s', adducteurs: 'Papillon assis : 30 s' };
function sessZones() { const z = {}; (L && L.items || []).forEach(it => { const m = mvById(it.mv); if (m) (m.pk || []).forEach(k => z[k] = (z[k] || 0) + 1); }); return Object.keys(z).sort((a, b) => z[b] - z[a]); }
function warmCard() {
  if (!L || L.tplMode || !L.items || !L.items.length || L.warmDone || L.sport === 'mobilite') return '';
  const Z = sessZones().filter(k => WARM[k]).slice(0, 4);
  return `<div class="card warm"><div class="row" style="justify-content:space-between"><b>🔥 Échauffement ciblé · 5 min</b><button class="btn sm ghost" onclick="L.warmDone=1;renderLive()">Passer</button></div>
    <ol class="how" style="margin:6px 0"><li>${typeof warmCardioTxt === 'function' ? warmCardioTxt() : '1 min 30 de cardio léger'}</li>${Z.map(k => `<li>${WARM[k]} <span class="mu tiny">(${ZN[k]})</span></li>`).join('')}<li>Puis les séries d’approche indiquées sur le 1er gros exercice</li></ol>
    <div class="grid2"><button class="btn sm" onclick="countdown(300,'Échauffement',()=>{L.warmDone=1;renderLive()})">${ic('play')}Minuteur 5 min</button><button class="btn sm pri" onclick="L.warmDone=1;renderLive();toast('🔥 Échauffé, c’est parti !')">${ic('check')}C’est fait</button></div></div>`;
}
function coolHtml(items) {
  const z = {}; (items || []).forEach(it => { const m = mvById(it.mv); if (m && it.sets.some(s => s.done)) (m.pk || []).forEach(k => z[k] = 1); }); const Z = Object.keys(z).filter(k => COOL[k]).slice(0, 5); if (!Z.length) return '';
  return `<details class="card" style="margin-top:10px"><summary><b>🧊 Retour au calme · 4 min</b> <span class="mu tiny">pour les muscles travaillés</span></summary><ol class="how" style="margin:8px 0 0">${Z.map(k => `<li>${COOL[k]}</li>`).join('')}<li>Respirez lentement 1 minute, allongé.</li></ol></details>`;
}

// ---------- 4. alerte de surcharge ----------
function zonesBetween(a, b) { const Z = {}; Object.keys(ZN).forEach(k => Z[k] = 0); S.sessions.filter(s => s.date >= a && s.date < b).forEach(s => (s.items || []).forEach(it => { const m = mvById(it.mv); if (!m) return; const n = it.sets.filter(z => z.done && z.w !== 'E').length; (m.pk || []).forEach(k => Z[k] += n); (m.sk || []).forEach(k => Z[k] += n / 2); })); return Z; }
function overload() {
  const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return ymd(x); }, now = zonesBetween(d(6), d(-1)), prev = [zonesBetween(d(13), d(6)), zonesBetween(d(20), d(13)), zonesBetween(d(27), d(20))];
  return Object.keys(ZN).map(k => { const avg = prev.reduce((a, z) => a + z[k], 0) / 3; return [k, now[k], avg]; }).filter(([, v, a]) => a >= 3 && v >= 8 && v > a * 1.3).map(([k, v, a]) => ({ k, v: Math.round(v), a: Math.round(a), pc: Math.round((v / a - 1) * 100) }));
}
function overloadCard() {
  const O = overload(); if (!O.length) return '';
  return `<div class="card" style="border-color:rgba(244,63,94,.5)"><b>⚠️ Attention à la surcharge</b><div class="mu small" style="margin-top:4px;line-height:1.5">${O.map(o => `<b>${ZN[o.k]}</b> : ${o.v} séries cette semaine contre ${o.a} en moyenne (+${o.pc} %)`).join('<br>')}<br>Augmenter de plus de 30 % d’un coup expose aux tendinites et aux douleurs. Gardez ce volume ou allégez la prochaine séance pour ce muscle.</div></div>`;
}

// ---------- 5. sommeil ----------
function sleepToday() { return (S.sleep || {})[today()] || null; }
function sleepSet(h) { S.sleep = S.sleep || {}; S.sleep[today()] = h; save(); readinessSheet(); render(); }
function sleepScore(h) { return h >= 8 ? 100 : h >= 7 ? 85 : h >= 6 ? 65 : h >= 5 ? 40 : 20; }
function sleepRow() { const h = sleepToday(); return `<label class="f" style="margin-top:10px">😴 Heures de sommeil cette nuit</label><div class="chips" style="flex-wrap:wrap">${[4, 5, 6, 6.5, 7, 7.5, 8, 9].map(v => `<button class="chip ${h === v ? 'on' : ''}" onclick="sleepSet(${v})">${String(v).replace('.', ',')} h</button>`).join('')}</div>`; }

// ---------- 7. vidéos de technique ----------
function vidPick(mv) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*'; i.setAttribute('capture', 'environment'); i.onchange = () => vidSave(mv, i.files[0]); i.click(); }
async function vidSave(mv, f) {
  if (!f) return; if (f.size > 150e6) return toast('Vidéo trop lourde (plus de 150 Mo) : filmez seulement la série');
  const v = { id: uid(), mv, date: today(), key: 'vid_' + uid(), mb: Math.round(f.size / 1e5) / 10 };
  try { await idbPut(v.key, f); } catch (e) { return toast('Mémoire insuffisante pour enregistrer la vidéo'); }
  S.videos = S.videos || []; S.videos.push(v); const mine = S.videos.filter(x => x.mv === mv); if (mine.length > 8) { const old = mine[0]; delPhoto(old.key); S.videos = S.videos.filter(x => x !== old); }
  save(); toast(`🎥 Vidéo enregistrée (${String(v.mb).replace('.', ',')} Mo) : retrouvez-la dans la fiche de l’exercice`); if (L) renderLive();
}
function videosHtml(mv) {
  const V = (S.videos || []).filter(x => x.mv === mv); return `<h3 class="sec">🎥 Mes vidéos <a onclick="vidPick('${mv}')">+ Filmer</a></h3>${V.length ? `${V.slice().reverse().map(v => `<button class="li" onclick="vidPlay('${v.id}')"><span class="em">🎬</span><span class="t"><b>${fmtDate(v.date, { day: 'numeric', month: 'long', year: 'numeric' })}</b><small>${String(v.mb).replace('.', ',')} Mo</small></span>${ic('play')}</button>`).join('')}${V.length >= 2 ? `<button class="btn sm w" onclick="vidCompare('${mv}')">↔️ Comparer la première et la dernière</button>` : ''}` : '<p class="mu small">Filmez une série (téléphone posé de côté) pour vérifier votre technique et la comparer dans le temps. Les vidéos restent sur le téléphone (non incluses dans le fichier de sauvegarde).</p>'}`;
}
async function vidUrl(v) { const b = await idbGet(v.key); return b ? URL.createObjectURL(b) : ''; }
async function vidPlay(id) { const v = S.videos.find(x => x.id === id); const u = await vidUrl(v); sheet(`<h2>🎬 ${esc(mvName({ mv: v.mv }))}</h2><p class="mu small">${fmtDate(v.date, { day: 'numeric', month: 'long', year: 'numeric' })}</p>${u ? `<video src="${u}" controls playsinline style="width:100%;border-radius:14px;background:#000"></video>` : '<div class="empty">Vidéo introuvable</div>'}<div class="grid2" style="margin-top:10px"><button class="btn" onclick="const e=document.querySelector('.sheet video');if(e)e.playbackRate=e.playbackRate===1?.5:1">🐢 Ralenti ×0,5</button><button class="btn dan" onclick="if(confirm('Supprimer cette vidéo ?')){delPhoto('${v.key}');S.videos=S.videos.filter(x=>x.id!=='${v.id}');save();closeSheet()}">${ic('trash')}Supprimer</button></div>`); }
async function vidCompare(mv) {
  const V = (S.videos || []).filter(x => x.mv === mv), a = V[0], b = V.at(-1), ua = await vidUrl(a), ub = await vidUrl(b);
  sheet(`<h2>↔️ Avant / maintenant</h2><div class="grid2"><div><div class="mu tiny">${fmtDate(a.date, { day: 'numeric', month: 'short', year: '2-digit' })}</div><video id="vA" src="${ua}" playsinline muted style="width:100%;border-radius:12px;background:#000"></video></div><div><div class="mu tiny">${fmtDate(b.date, { day: 'numeric', month: 'short', year: '2-digit' })}</div><video id="vB" src="${ub}" playsinline muted style="width:100%;border-radius:12px;background:#000"></video></div></div>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="['vA','vB'].forEach(i=>{const e=$('#'+i);e.currentTime=0;e.play()})">${ic('play')}Lire ensemble</button><button class="btn" onclick="['vA','vB'].forEach(i=>{const e=$('#'+i);e.playbackRate=e.playbackRate===1?.5:1})">🐢 Ralenti</button></div>`);
}

// ---------- 8. cardio guidé à la voix ----------
const GUIDES = [
  { id: 'hiit', n: 'HIIT 30/30', ic: '🔥', sp: 'hiit', w: 30, r: 30, k: 10, wu: 180, cd: 120, d: 'Effort intense 30 s, récupération 30 s, 10 tours.' },
  { id: 'tabata', n: 'Tabata', ic: '⚡', sp: 'hiit', w: 20, r: 10, k: 8, wu: 180, cd: 120, d: '20 s à fond, 10 s de pause, 8 tours (4 min de feu).' },
  { id: 'frac', n: 'Fractionné course 1/1', ic: '🏃', sp: 'course', w: 60, r: 60, k: 8, wu: 600, cd: 300, d: '1 min rapide, 1 min lente, 8 fois. Échauffement 10 min.', run: .95 },
  { id: 'vma', n: '30/30 à VMA', ic: '🚀', sp: 'course', w: 30, r: 30, k: 12, wu: 900, cd: 300, d: '30 s à VMA, 30 s de trot, 12 fois.', run: 1 },
  { id: 'emom', n: 'EMOM 12 min', ic: '⏱', sp: 'hiit', w: 40, r: 20, k: 12, wu: 120, cd: 60, d: 'Chaque minute : 40 s de travail (burpees, squats…), 20 s de repos.' },
  { id: 'rame', n: 'Rameur 1/1', ic: '🚣', sp: 'ergo', w: 60, r: 60, k: 8, wu: 300, cd: 180, cad: [27, 20, 'coups/min'], d: '1 min soutenu (cadence 26–28), 1 min facile (cadence 18–20), 8 fois.' },
  { id: 'skig', n: 'SkiErg 30/30', ic: '⛷️', sp: 'ergo', w: 30, r: 30, k: 10, wu: 300, cd: 180, cad: [36, 24, 'coups/min'], d: '30 s fort, 30 s facile, 10 fois. Hanches et abdos, pas que les bras.' },
  { id: 'velo', n: 'Vélo / rameur 2/1', ic: '🚴', sp: 'velo', w: 120, r: 60, k: 6, wu: 300, cd: 180, cad: [95, 85, 'tr/min (vélo)'], d: '2 min soutenu, 1 min facile, 6 fois.' }
];
let GD = null;
function guideSheet() {
  const vma = (S.tests.findLast ? S.tests.findLast(t => t.info && t.info.vma) : null) || null, V = vma ? vma.info.vma : null;
  sheet(`<h2>🎧 Cardio guidé à la voix</h2><p class="mu small">Téléphone dans la poche : la voix annonce chaque changement (« Accélère ! », « Récupère », tours restants). L’écran reste allumé.</p>
    <button class="li" onclick="closeSheet();abdosSheet()"><span class="em">🔥</span><span class="t"><b>Abdos en 8 minutes</b><small>8 exercices × 30 reps comptés au rythme · ≈ 8 min</small></span>${ic('play')}</button>
    <button class="li" onclick="closeSheet();startLive({sport:'ergo',nom:'Rameur',items:null,blocks:[]})"><span class="em">⏳</span><span class="t"><b>Rameur, vélo… : je choisis ma durée</b><small>Compte à rebours de 1 à 240 min, répétitions, récup, cadence</small></span>${ic('right')}</button>
    ${GUIDES.map(g => `<button class="li" onclick="guideStart('${g.id}')"><span class="em">${g.ic}</span><span class="t"><b>${g.n}</b><small>${g.d}${g.run && V ? ` · rapide à ${pace(60 / (V * g.run))}/km` : ''} · ${Math.round((g.wu + g.cd + g.k * (g.w + g.r)) / 60)} min</small></span>${ic('play')}</button>`).join('')}
    <details class="card"><summary><b>✍️ Personnalisé</b></summary><div class="grid3" style="margin-top:8px"><label class="f">Effort (s)<input class="in" type="number" id="gw" value="40"></label><label class="f">Repos (s)<input class="in" type="number" id="gr" value="20"></label><label class="f">Tours<input class="in" type="number" id="gk" value="8"></label></div><button class="btn pri w" onclick="guideStart('perso')">${ic('play')}Lancer</button></details>`);
}
function guideStart(id) {
  let g = GUIDES.find(x => x.id === id); if (id === 'perso') g = { id, n: 'Intervalles perso', ic: '✍️', sp: 'hiit', w: +$('#gw').value || 40, r: +$('#gr').value || 20, k: +$('#gk').value || 8, wu: 120, cd: 60 };
  const gr = guideRisk(g); if (gr && !confirm('⚠️ ' + gr + '\n\nLancer quand même ?')) return;
  const V = (S.tests.findLast ? S.tests.findLast(x => x.info && x.info.vma) : null), pc = g.run && V ? ` · allure <b>${pace(60 / (V.info.vma * g.run))}</b> au km` : '', cd = (v) => g.cad ? ` · cadence <b>${v}</b> ${g.cad[2]}` : '';
  const tot = g.wu + g.k * g.w + (g.k - 1) * (g.r || 0) + g.cd, phs = [['wu', g.wu], ...Array.from({ length: g.k }, (_, i) => [['w', g.w], ...(g.r && i < g.k - 1 ? [['r', g.r]] : [])]).flat(), ['cd', g.cd]];
  briefSheet(`${g.ic} ${g.n} · ≈ ${Math.round(tot / 60)} min`, [['🚶', `<b>Échauffement : ${restTxt(g.wu)}</b> tranquille`], ['🔥', `<b>Effort : ${restTxt(g.w)}</b>${g.sp === 'hiit' ? ' à fond' : ' soutenu'}${pc}${cd(g.cad && g.cad[0])}`], ...(g.r ? [['😮‍💨', `<b>Récup : ${restTxt(g.r)}</b> facile${cd(g.cad && g.cad[1])}`]] : []), ['🔁', `<b>${g.k} fois</b>, puis ${restTxt(g.cd)} de retour au calme`]], profSvg(phs), () => guideRun(g));
}
function guideRun(g) {
  const ph = [['Échauffement', g.wu, 'wu']]; for (let i = 0; i < g.k; i++) { ph.push([`Effort ${i + 1}/${g.k}`, g.w, 'w', i]); if (g.r && i < g.k - 1) ph.push(['Récupération', g.r, 'r', i]); } ph.push(['Retour au calme', g.cd, 'cd']);
  GD = { g, ph, i: -1, t0: Date.now(), pause: false }; awakeOn();
  const el = document.createElement('div'); el.id = 'guide'; el.className = 'guide'; document.body.appendChild(el); guideNext();
  GD.iv = setInterval(guideTick, 250);
}
function guideNext() {
  GD.i++; if (GD.i >= GD.ph.length) return guideEnd(true); const [n, d, t, k] = GD.ph[GD.i]; GD.end = Date.now() + d * 1000; GD.half = false; GD.c3 = 4;
  const g = GD.g, V = (S.tests.findLast ? S.tests.findLast(x => x.info && x.info.vma) : null), pc = t === 'w' && g.run && V ? ` à ${pace(60 / (V.info.vma * g.run))} au kilo` : '';
  const left = g.k - (k || 0), cz = g.cad ? (t === 'w' ? `, cadence ${g.cad[0]}` : t === 'r' ? `, cadence ${g.cad[1]}` : '') : ''; cadOff(); if (g.cad && (t === 'w' || t === 'r')) cadOn(t === 'w' ? g.cad[0] : g.cad[1], '#guide');
  say(t === 'w' ? `${k === 0 ? 'C’est parti' : 'Accélère'} ! ${sayDur(d)}${pc}${cz}.${left === 1 ? ' Dernier effort, donne tout !' : left <= 3 ? ` Plus que ${left}.` : ''}` : t === 'r' ? `Récupère. ${sayDur(d)}${cz}.` : t === 'wu' ? `Échauffement, ${sayDur(d)}, tranquille.` : 'Retour au calme. Bravo !');
  beep(t === 'w' ? 990 : 660, 300); haptic(t === 'w' ? [30, 40, 30] : 20); guideDraw();
}
function guideTick() {
  if (!GD || GD.pause) return; const r = (GD.end - Date.now()) / 1000, d = GD.ph[GD.i][1];
  if (!GD.half && d >= 40 && r <= d / 2) { GD.half = true; say('Moitié'); }
  if (r <= 3 && r > 0 && Math.ceil(r) < GD.c3) { GD.c3 = Math.ceil(r); beep(700, 90); if (GD.c3 === 3) say('3, 2, 1'); }
  if (r <= 0) return guideNext(); guideDraw();
}
function guideDraw() {
  const el = $('#guide'); if (!el || !GD) return; const [n, d, t] = GD.ph[GD.i], r = Math.max(0, (GD.end - Date.now()) / 1000), nx = GD.ph[GD.i + 1];
  el.className = 'guide ' + t; el.innerHTML = `<div class="gtop"><button class="btn sm ghost" onclick="if(confirm('Arrêter la séance ?'))guideEnd()">${ic('x')}</button><b>${GD.g.ic} ${esc(GD.g.n)}</b><span class="mu tiny">${mmss((Date.now() - GD.t0) / 1000)}</span></div>
    <div class="gph">${esc(n)}${GD.g.cad && (t === 'w' || t === 'r') ? `<div style="font-size:16px;opacity:.85;margin-top:4px">🎵 ${t === 'w' ? GD.g.cad[0] : GD.g.cad[1]} ${GD.g.cad[2]}</div>` : ''}</div><div class="gclock">${mmss(Math.ceil(r))}</div><div class="pbar" style="margin:0 24px"><i style="width:${100 - r / d * 100}%"></i></div>
    <div style="padding:0 24px">${profSvg(GD.ph.map(p => [p[2], p[1]]), GD.ph.slice(0, GD.i).reduce((a, p) => a + p[1], 0) + (d - r), { legend: false, h: 56 })}</div>
    <div class="gnext">${nx ? 'Ensuite : ' + esc(nx[0]) + ' · ' + restTxt(nx[1]) : 'Dernière étape'}</div>
    <div class="grid2" style="padding:0 24px"><button class="btn" onclick="guidePause()">${GD.pause ? ic('play') + 'Reprendre' : '⏸ Pause'}</button><button class="btn" onclick="guideNext()">⏭ Passer</button></div>`;
}
function guidePause() { if (!GD) return; if (GD.pause) { GD.end = Date.now() + GD.left; GD.pause = false; } else { GD.left = GD.end - Date.now(); GD.pause = true; } guideDraw(); }
function guideEnd(done) {
  if (!GD) return; clearInterval(GD.iv); const g = GD.g, prof = GD.ph.map(p => [p[2], p[1]]), min = Math.max(1, Math.round((Date.now() - GD.t0) / 60000)); GD = null; awakeOff(); const el = $('#guide'); if (el) el.remove();
  if (min >= 3) { addSession({ id: uid(), date: today(), ts: Date.now(), sport: SPORTS[g.sp] ? g.sp : 'hiit', nom: `${g.n} (guidé)`, dur: min, rpe: done ? 8 : 6, notes: done ? '' : 'Arrêtée avant la fin', prof, blocks: [{ t: g.n, d: `${g.k} × ${g.w} s / ${g.r} s`, done: !!done }] }); if (done) confetti(120); }
}

// ---------- 9. transfert vers un autre téléphone par QR codes (sans serveur) ----------
function loadVendor(src) { return new Promise((r, j) => { if (document.querySelector(`script[data-v="${src}"]`)) return r(); const s = document.createElement('script'); s.src = src; s.dataset.v = src; s.onload = r; s.onerror = () => j(new Error('chargement')); document.head.appendChild(s); }); }
async function packAll() { const txt = JSON.stringify({ ...S, syncCode: undefined, pushId: undefined, pushOn: 0, videos: [], _qr: 1 }); const cs = new Blob([txt]).stream().pipeThrough(new CompressionStream('deflate-raw')); const b = new Uint8Array(await new Response(cs).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }
async function unpackAll(b64) { const b = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const ds = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return JSON.parse(await new Response(ds).text()); }
let QX = null;
async function qrSendSheet() {
  try { await loadVendor('vendor/qrgen.min.js'); } catch (e) { return toast('Module QR indisponible hors ligne : ouvrez l’appli une fois avec Internet'); }
  const data = await packAll(), size = 900, id = Math.random().toString(36).slice(2, 6), parts = [];
  for (let i = 0; i < data.length; i += size) parts.push(data.slice(i, i + size)); const n = parts.length;
  QX = { parts: parts.map((p, i) => `AFX|${id}|${i}|${n}|${p}`), k: 0 };
  sheet(`<h2>📤 Envoyer vers un autre téléphone</h2><p class="mu small" style="line-height:1.5">Sur le nouveau téléphone : Bogatyr › Profil › « Recevoir ». Visez cet écran : les ${n} codes défilent en boucle, le transfert se termine tout seul. Photos et vidéos non incluses (utilisez la sauvegarde fichier pour elles).</p>
    <div id="qrBox" style="background:#fff;border-radius:16px;padding:14px;margin:10px auto;max-width:320px"></div><div class="mu small" style="text-align:center" id="qrN"></div>`);
  clearInterval(QX.iv); const draw = () => { const b = $('#qrBox'); if (!b) return clearInterval(QX.iv); const q = qrcode(0, 'L'); q.addData(QX.parts[QX.k]); q.make(); b.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); $('#qrN').textContent = `Code ${QX.k + 1} / ${n}`; QX.k = (QX.k + 1) % n; };
  draw(); QX.iv = setInterval(draw, 450);
}
async function qrRecvSheet() {
  try { await loadVendor('vendor/jsqr.min.js'); } catch (e) { return toast('Module de lecture indisponible hors ligne : ouvrez l’appli une fois avec Internet'); }
  sheet(`<h2>📥 Recevoir depuis un autre téléphone</h2><p class="mu small">Sur l’ancien téléphone : Profil › « Envoyer ». Visez ses codes avec la caméra.</p><video id="qrV" playsinline muted style="width:100%;border-radius:14px;background:#000"></video><div class="pbar" style="margin-top:10px"><i id="qrP" style="width:0%"></i></div><div class="mu small" style="text-align:center;margin-top:6px" id="qrT">Ouverture de la caméra…</div>`);
  let st; try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch (e) { return $('#qrT').textContent = 'Caméra refusée : autorisez-la dans Réglages › Safari › Caméra.'; }
  const v = $('#qrV'); v.srcObject = st; await v.play(); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), got = {}; let n = 0, id = null;
  const stop = () => st.getTracks().forEach(t => t.stop());
  const loop = async () => {
    if (!$('#qrV')) return stop(); if (v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; x.drawImage(v, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), r = jsQR(d.data, c.width, c.height, { inversionAttempts: 'dontInvert' });
      if (r && /^AFX\|/.test(r.data)) { const [, i0, k, tot, p] = r.data.split('|'); if (!id) id = i0; if (i0 === id && !got[k]) { got[k] = p; n = +tot; haptic(8); } const have = Object.keys(got).length; $('#qrP').style.width = Math.round(have / n * 100) + '%'; $('#qrT').textContent = `${have} / ${n} codes reçus`;
        if (have === n) { stop(); try { const o = await unpackAll(Array.from({ length: n }, (_, i) => got[i]).join('')); if (!o || o.v !== 3) throw 0; const cur = svCount(S);
          if (cur && !confirm(`Remplacer les données de ce téléphone (${S.sessions.length} séances) par celles reçues (${o.sessions.length} séances) ?`)) return closeSheet();
          await svPut('avant-transfert', JSON.stringify(S)); delete o._qr; S = migrate(Object.assign(blank(), o)); saveNow(); closeSheet(); render(); confetti(100); toast(`✅ ${o.sessions.length} séances transférées`); } catch (e) { $('#qrT').textContent = 'Transfert illisible : recommencez.'; } return; } } }
    requestAnimationFrame(loop);
  }; loop();
}

// ---------- 10. lien avec Mon Garde-Manger ----------
function gardeMangerUrl() { const N = nutPlan(); return 'https://rinate83.github.io/planificateur-repas/' + (N ? `?apexfit=${N.kcal},${N.prot},${N.carb},${N.fat},${encodeURIComponent(S.profile.obj || 'forme')}` : ''); }
