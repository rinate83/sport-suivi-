// cache des calculs lourds (voir fonctions/progres.js) — déclaré en premier car save() le vide
const MEMO = { k: null };
// ===================== SPORTS =====================
const SPORTS = {
  course:   { nom: 'Course à pied', ic: '🏃', c: '#22c55e', kind: 'cardio', dist: 'km', deniv: true },
  muscu:    { nom: 'Musculation', ic: '🏋️', c: '#818cf8', kind: 'force' },
  velo:     { nom: 'Vélo', ic: '🚴', c: '#f59e0b', kind: 'cardio', dist: 'km', deniv: true },
  natation: { nom: 'Natation', ic: '🏊', c: '#38bdf8', kind: 'cardio', dist: 'm' },
  hiit:     { nom: 'HIIT / Cross-training', ic: '🔥', c: '#f43f5e', kind: 'force' },
  mobilite: { nom: 'Yoga / Mobilité', ic: '🧘', c: '#c084fc', kind: 'force' },
  marche:   { nom: 'Marche / Rando', ic: '🥾', c: '#a3e635', kind: 'cardio', dist: 'km', deniv: true },
  ergo:     { nom: 'Rameur / SkiErg', ic: '🚣', c: '#2dd4bf', kind: 'cardio', dist: 'm', sub: ['Rameur', 'SkiErg', 'BikeErg'] },
  combat:   { nom: 'Sports de combat', ic: '🥊', c: '#ef4444', kind: 'libre', sub: ['Boxe anglaise', 'Boxe thaï / kick', 'MMA', 'Judo', 'Jiu-jitsu brésilien', 'Karaté', 'Lutte', 'Taekwondo'] },
  collectif:{ nom: 'Sports collectifs', ic: '⚽', c: '#10b981', kind: 'libre', sub: ['Football', 'Basket', 'Rugby', 'Handball', 'Volley', 'Hockey'] },
  raquette: { nom: 'Sports de raquette', ic: '🎾', c: '#eab308', kind: 'libre', sub: ['Tennis', 'Padel', 'Badminton', 'Squash', 'Tennis de table'] },
  escalade: { nom: 'Escalade', ic: '🧗', c: '#fb923c', kind: 'libre', sub: ['Bloc', 'Voie en salle', 'Falaise', 'Via ferrata'] },
  ski:      { nom: 'Ski / Glisse', ic: '⛷️', c: '#7dd3fc', kind: 'cardio', dist: 'km', deniv: true, sub: ['Ski alpin', 'Ski de fond', 'Ski de randonnée', 'Snowboard', 'Surf / Kite'] },
  autre:    { nom: 'Autre sport', ic: '🏅', c: '#94a3b8', kind: 'libre' }
};

// ===================== BIBLIOTHÈQUE DE MOUVEMENTS =====================
// M(sport, id, nom, groupe, matériel, niveau 1-3, muscles, [étapes], [erreurs], conseil, dose conseillée)
const LIB = [];
const M = (s, id, n, g, mat, niv, mu, how, err, tip, dose) => LIB.push({ s, id, n, g, mat, niv, mu, how, err, tip, dose });

// ---- Musculation
M('muscu', 'dc', 'Développé couché', 'Pectoraux', 'Barre + banc', 2, 'Pectoraux, triceps, épaules avant',
  ['Allongé, yeux sous la barre, omoplates serrées et pieds bien à plat.', 'Descendez la barre contrôlée jusqu’au bas des pectoraux, coudes à ~45° du buste.', 'Poussez en expirant jusqu’aux bras tendus, sans décoller les fesses.'],
  ['Coudes ouverts à 90° (épaules en danger)', 'Rebond de la barre sur la poitrine'], 'Gardez les omoplates « rangées dans les poches » tout le long.', '4 × 6–10, repos 2 min');
M('muscu', 'dih', 'Développé incliné haltères', 'Pectoraux', 'Haltères + banc incliné', 2, 'Haut des pectoraux, épaules',
  ['Banc à 30°, haltères au-dessus des épaules.', 'Descendez lentement jusqu’à sentir l’étirement des pectoraux.', 'Remontez en rapprochant les haltères sans les cogner.'],
  ['Banc trop incliné (travail d’épaules)', 'Descente trop rapide'], 'Contrôlez 2–3 s à la descente.', '3 × 8–12, repos 90 s');
M('muscu', 'pompe', 'Pompes', 'Pectoraux', 'Aucun', 1, 'Pectoraux, triceps, gainage',
  ['Mains un peu plus larges que les épaules, corps aligné de la tête aux talons.', 'Descendez la poitrine à 2–3 cm du sol, coudes à ~45°.', 'Repoussez le sol en gardant le ventre serré.'],
  ['Bassin qui s’affaisse', 'Amplitude réduite'], 'Trop dur ? Faites-les sur les genoux ou les mains sur un banc.', '3 × max − 2 reps');
M('muscu', 'dips', 'Dips', 'Pectoraux', 'Barres parallèles', 3, 'Triceps, bas des pectoraux',
  ['En appui bras tendus, buste légèrement penché.', 'Descendez jusqu’aux coudes à 90°.', 'Remontez sans verrouiller brutalement.'],
  ['Descendre trop bas (épaules)', 'Balancer les jambes'], 'Débutant : faites-les sur un banc, pieds au sol.', '3 × 6–12');
M('muscu', 'ecarte', 'Écarté à la poulie', 'Pectoraux', 'Poulie ou haltères', 1, 'Pectoraux',
  ['Bras légèrement fléchis, ouvrez en arc de cercle.', 'Ramenez les mains devant la poitrine comme pour serrer un arbre.', 'Gardez le même angle de coude tout le mouvement.'],
  ['Transformer le mouvement en développé', 'Charge trop lourde'], 'Mouvement d’isolation : la sensation prime sur la charge.', '3 × 12–15');
M('muscu', 'tractions', 'Tractions pronation', 'Dos', 'Barre fixe', 3, 'Grand dorsal, biceps',
  ['Suspendu, mains en pronation un peu plus larges que les épaules.', 'Tirez les coudes vers les hanches jusqu’au menton au-dessus de la barre.', 'Redescendez lentement bras tendus.'],
  ['Demi-amplitude', 'Élan avec les jambes'], 'Pas encore de traction ? Tractions négatives (5 s de descente) ou avec élastique.', '4 × max − 1');
M('muscu', 'rowb', 'Rowing barre', 'Dos', 'Barre', 2, 'Dos, arrière d’épaule, biceps',
  ['Buste penché à ~45°, dos plat, genoux légèrement fléchis.', 'Tirez la barre vers le nombril en serrant les omoplates.', 'Redescendez contrôlé sans arrondir le dos.'],
  ['Dos rond', 'Se redresser pour tricher'], 'Imaginez tenir un crayon entre les omoplates en haut.', '4 × 8–10');
M('muscu', 'rowh', 'Rowing haltère un bras', 'Dos', 'Haltère + banc', 1, 'Grand dorsal, rhomboïdes',
  ['Un genou et une main sur le banc, dos plat.', 'Tirez l’haltère vers la hanche, coude près du corps.', 'Descendez en laissant l’épaule s’étirer.'],
  ['Rotation du buste', 'Tirer avec le biceps'], 'Pensez « coude vers la poche arrière ».', '3 × 10–12 par bras');
M('muscu', 'tirage', 'Tirage vertical', 'Dos', 'Poulie haute', 1, 'Grand dorsal',
  ['Assis, cuisses calées, prise un peu plus large que les épaules.', 'Tirez la barre vers le haut de la poitrine, buste légèrement en arrière.', 'Remontez en contrôlant jusqu’aux bras tendus.'],
  ['Tirer derrière la nuque', 'Se balancer'], 'Excellente préparation aux tractions.', '3 × 10–12');
M('muscu', 'sdt', 'Soulevé de terre', 'Chaîne postérieure', 'Barre', 3, 'Fessiers, ischios, dos, trapèzes',
  ['Pieds largeur de hanches, barre au-dessus du milieu du pied.', 'Dos plat, poitrine sortie, poussez le sol avec les jambes.', 'Verrouillez hanches et genoux en haut, redescendez la barre le long des jambes.'],
  ['Dos rond', 'Barre loin du corps'], 'Gainez fort (inspiration bloquée) avant chaque répétition.', '3–5 × 3–6, repos 3 min');
M('muscu', 'sdtr', 'Soulevé de terre roumain', 'Chaîne postérieure', 'Barre ou haltères', 2, 'Ischios, fessiers',
  ['Debout, genoux légèrement fléchis et fixes.', 'Reculez les hanches en descendant la barre le long des cuisses, dos plat.', 'Remontez en poussant les hanches vers l’avant.'],
  ['Plier les genoux comme un squat', 'Dos rond en bas'], 'Descendez jusqu’à la tension des ischios, pas plus bas.', '3 × 8–10');
M('muscu', 'squat', 'Squat barre', 'Jambes', 'Barre + rack', 2, 'Quadriceps, fessiers, gainage',
  ['Barre sur les trapèzes, pieds largeur d’épaules, pointes légèrement ouvertes.', 'Descendez hanches en arrière et genoux vers l’extérieur, au moins cuisses parallèles.', 'Remontez en poussant le sol, poitrine haute.'],
  ['Genoux qui rentrent', 'Talons qui décollent'], 'Gainez avant chaque descente, regard droit devant.', '4 × 5–8, repos 2–3 min');
M('muscu', 'goblet', 'Goblet squat', 'Jambes', 'Haltère ou kettlebell', 1, 'Quadriceps, fessiers',
  ['Tenez la charge contre la poitrine, coudes vers le bas.', 'Descendez entre les jambes, buste droit.', 'Remontez en poussant dans les talons.'],
  ['Buste qui plonge vers l’avant', 'Amplitude partielle'], 'Idéal pour apprendre le squat.', '3 × 10–15');
M('muscu', 'fentes', 'Fentes', 'Jambes', 'Aucun ou haltères', 1, 'Quadriceps, fessiers',
  ['Grand pas en avant, buste droit.', 'Descendez le genou arrière près du sol, genou avant au-dessus de la cheville.', 'Repoussez pour revenir ou avancer (fentes marchées).'],
  ['Genou avant qui rentre', 'Pas trop court'], 'Variante : fentes bulgares, pied arrière sur un banc.', '3 × 10 par jambe');
M('muscu', 'presse', 'Presse à cuisses', 'Jambes', 'Machine', 1, 'Quadriceps, fessiers',
  ['Pieds largeur d’épaules au milieu du plateau.', 'Descendez jusqu’à ~90° de flexion sans décoller le bassin.', 'Poussez sans verrouiller les genoux en haut.'],
  ['Bassin qui s’enroule en bas', 'Genoux verrouillés'], 'Pieds hauts = plus de fessiers, pieds bas = plus de quadriceps.', '3 × 10–15');
M('muscu', 'hipthrust', 'Hip thrust', 'Jambes', 'Banc + barre ou haltère', 2, 'Fessiers',
  ['Haut du dos sur un banc, charge sur les hanches.', 'Poussez les hanches jusqu’à l’alignement épaules-genoux.', 'Serrez les fessiers 1 s en haut puis redescendez.'],
  ['Cambrer le bas du dos', 'Pousser avec les pointes'], 'Menton rentré, regard vers les genoux.', '3 × 10–12');
M('muscu', 'legcurl', 'Leg curl', 'Jambes', 'Machine', 1, 'Ischios',
  ['Réglez le boudin au-dessus des chevilles.', 'Fléchissez les genoux au maximum.', 'Revenez lentement.'],
  ['Décoller les hanches', 'Mouvement saccadé'], 'Lent à la descente (3 s).', '3 × 12');
M('muscu', 'mollets', 'Mollets debout', 'Jambes', 'Marche ou machine', 1, 'Mollets',
  ['Avant des pieds sur une marche, talons dans le vide.', 'Montez sur la pointe des pieds au maximum.', 'Descendez lentement sous le niveau de la marche.'],
  ['Rebondir', 'Amplitude réduite'], 'Pause d’1 s en haut et en bas.', '4 × 12–20');
M('muscu', 'dm', 'Développé militaire', 'Épaules', 'Barre ou haltères', 2, 'Épaules, triceps',
  ['Debout, barre au niveau des clavicules, fessiers et abdos serrés.', 'Poussez la barre au-dessus de la tête en passant la tête sous la barre.', 'Redescendez contrôlé aux clavicules.'],
  ['Cambrer le dos', 'Pousser la barre loin devant'], 'Le gainage fait tout : serrez les fessiers.', '4 × 6–10');
M('muscu', 'elev', 'Élévations latérales', 'Épaules', 'Haltères', 1, 'Épaules (faisceau moyen)',
  ['Debout, haltères le long du corps, coudes légèrement fléchis.', 'Montez les bras sur les côtés jusqu’à l’horizontale.', 'Redescendez lentement.'],
  ['Monter avec élan', 'Hausser les épaules'], 'Charges légères, sensation avant tout.', '3 × 12–20');
M('muscu', 'facepull', 'Face pull', 'Épaules', 'Poulie + corde', 1, 'Arrière d’épaule, coiffe des rotateurs',
  ['Poulie à hauteur du visage, corde en main.', 'Tirez vers le front en écartant les mains, coudes hauts.', 'Revenez doucement.'],
  ['Tirer trop bas', 'Charge trop lourde'], 'Excellent pour la santé des épaules : à faire souvent.', '3 × 15');
M('muscu', 'curl', 'Curl biceps', 'Bras', 'Haltères ou barre', 1, 'Biceps',
  ['Debout, coudes collés au corps.', 'Fléchissez en tournant la paume vers le haut.', 'Redescendez complètement.'],
  ['Balancer le buste', 'Coudes qui avancent'], 'Descente lente = plus efficace.', '3 × 10–12');
M('muscu', 'marteau', 'Curl marteau', 'Bras', 'Haltères', 1, 'Biceps, avant-bras',
  ['Prise neutre (pouces vers le haut).', 'Fléchissez sans bouger les coudes.', 'Redescendez lentement.'],
  ['Élan', 'Poignets cassés'], 'Renforce aussi la prise.', '3 × 10–12');
M('muscu', 'triceps', 'Extension triceps poulie', 'Bras', 'Poulie', 1, 'Triceps',
  ['Coudes collés au corps, avant-bras à l’horizontale.', 'Tendez complètement les bras vers le bas.', 'Remontez jusqu’à 90°.'],
  ['Coudes qui bougent', 'Se pencher sur la charge'], 'Écartez la corde en bas pour plus de contraction.', '3 × 12–15');
M('muscu', 'gainage', 'Gainage planche', 'Abdos / gainage', 'Aucun', 1, 'Abdominaux profonds, lombaires',
  ['Sur les avant-bras et les pointes de pied, coudes sous les épaules.', 'Corps aligné, ventre et fessiers serrés.', 'Respirez calmement en tenant la position.'],
  ['Fesses trop hautes', 'Bas du dos qui creuse'], 'Mieux vaut 30 s parfaites que 2 min avachies.', '3 × 30–60 s');
M('muscu', 'gainlat', 'Gainage latéral', 'Abdos / gainage', 'Aucun', 1, 'Obliques',
  ['Sur un avant-bras, pieds empilés.', 'Montez le bassin jusqu’à l’alignement.', 'Tenez sans laisser tomber la hanche.'],
  ['Hanche qui descend', 'Épaule écrasée'], 'Débutant : genoux au sol.', '3 × 20–45 s par côté');
M('muscu', 'releve', 'Relevés de jambes', 'Abdos / gainage', 'Sol ou barre', 2, 'Abdominaux (bas)',
  ['Allongé, mains sous les fesses (ou suspendu à une barre).', 'Montez les jambes tendues jusqu’à la verticale.', 'Redescendez sans toucher le sol, bas du dos plaqué.'],
  ['Dos qui se cambre', 'Élan'], 'Jambes fléchies pour faciliter.', '3 × 10–15');
M('muscu', 'swing', 'Kettlebell swing', 'Chaîne postérieure', 'Kettlebell', 2, 'Fessiers, ischios, cardio',
  ['Pieds un peu plus larges que les hanches, kettlebell devant.', 'Charnière de hanche : la kettlebell passe entre les jambes.', 'Projetez les hanches vers l’avant : la kettlebell monte à hauteur d’épaules.'],
  ['Squatter au lieu de basculer les hanches', 'Lever avec les bras'], 'Les bras ne font que guider, ce sont les hanches qui lancent.', '5 × 15');

// ---- Course à pied (gammes, séances, technique)
M('course', 'ef', 'Footing en endurance fondamentale', 'Séance', 'Aucun', 1, 'Système cardio-respiratoire',
  ['Courez à une allure où vous pouvez parler en phrases complètes (≈ 65–75 % de la VMA).', 'Gardez une foulée relâchée et une cadence régulière.', 'Finissez en marchant 2–3 min.'],
  ['Courir trop vite « pour que ça compte »', 'Partir sans échauffement'], 'C’est la base de 70–80 % de l’entraînement d’un coureur.', '30–60 min');
M('course', 'fc', 'Fractionné court 30/30', 'Séance', 'Aucun', 2, 'VMA, cardio',
  ['Échauffement 15–20 min de footing + quelques gammes.', 'Alternez 30 s rapide (≈ 100 % VMA) / 30 s trottinement, 2 × 8–10 répétitions.', 'Récupérez 3 min entre les blocs, retour au calme 10 min.'],
  ['Partir trop vite sur les premières', 'Marcher pendant les récupérations'], 'Les 30 s doivent toutes être courues à la même vitesse.', '2 × 10 × 30/30');
M('course', 'fl', 'Fractionné long (VMA longue)', 'Séance', 'Piste ou parcours mesuré', 3, 'VMA, endurance de vitesse',
  ['Échauffement 20 min + gammes + 2 accélérations.', '5–6 × 1000 m à ≈ 90–95 % VMA, récupération 2 min en trottinant.', 'Retour au calme 10 min.'],
  ['Allure irrégulière', 'Récupérations trop courtes'], 'Visez des répétitions toutes au même chrono.', '5 × 1000 m');
M('course', 'seuil', 'Séance au seuil', 'Séance', 'Aucun', 2, 'Seuil anaérobie',
  ['Échauffement 15 min.', '3 × 8–10 min à allure « confortablement difficile » (≈ 85 % VMA), 2 min de récup.', 'Retour au calme 10 min.'],
  ['Courir au seuil trop souvent', 'Allure trop rapide'], 'Vous devez pouvoir dire quelques mots, pas tenir une conversation.', '3 × 10 min');
M('course', 'sl', 'Sortie longue', 'Séance', 'Aucun', 2, 'Endurance, économie de course',
  ['Courez 1 h à 1 h 45 en endurance fondamentale.', 'Hydratez-vous toutes les 20–30 min si > 1 h.', 'Les 10 dernières minutes peuvent être un peu plus rapides si vous êtes bien.'],
  ['Allure trop rapide', 'Augmenter la durée de plus de 10 % par semaine'], 'Une fois par semaine maximum.', '60–105 min');
M('course', 'cotes', 'Côtes', 'Séance', 'Une côte de 5–8 %', 2, 'Puissance, foulée',
  ['Échauffement 20 min.', '8–10 montées de 30–45 s en accentuant le travail des bras et des genoux.', 'Redescendez en trottinant, puis retour au calme.'],
  ['Se pencher en avant à l’excès', 'Courtes foulées écrasées'], 'Excellent renforcement musculaire spécifique.', '8–10 × 30 s');
M('course', 'talons', 'Talons-fesses', 'Gammes', 'Aucun', 1, 'Ischios, coordination',
  ['En trottinant, ramenez les talons vers les fesses.', 'Restez sur l’avant du pied, buste droit.', 'Cadence rapide, petits pas.'],
  ['Se pencher en arrière', 'Pas trop longs'], 'À faire après 10 min d’échauffement.', '2 × 30 m');
M('course', 'skipping', 'Montées de genoux (skipping)', 'Gammes', 'Aucun', 1, 'Fléchisseurs de hanche, cadence',
  ['Montez les genoux à hauteur des hanches en avançant lentement.', 'Bras actifs, coudes à 90°.', 'Appuis brefs sur l’avant du pied.'],
  ['Buste en arrière', 'Talons au sol'], 'Pensez « sol brûlant ».', '2 × 30 m');
M('course', 'bondissantes', 'Foulées bondissantes', 'Gammes', 'Aucun', 2, 'Puissance, mollets, fessiers',
  ['Enchaînez de grandes foulées en restant longtemps en l’air.', 'Poussez fort avec la jambe d’appui, genou opposé haut.', 'Bras en opposition.'],
  ['Atterrir talon', 'Manquer de gainage'], 'Sur herbe pour limiter les chocs.', '3 × 30 m');
M('course', 'chasses', 'Pas chassés', 'Gammes', 'Aucun', 1, 'Adducteurs, abducteurs, appuis',
  ['De profil, déplacez-vous latéralement sans croiser les pieds.', 'Restez légèrement fléchi, sur l’avant du pied.', 'Alternez le côté.'],
  ['Croiser les jambes', 'Se redresser'], 'Bon pour la stabilité de la cheville.', '2 × 20 m par côté');
M('course', 'lignes', 'Accélérations progressives', 'Gammes', 'Aucun', 1, 'Vitesse, foulée',
  ['Sur 80 m, partez en trottinant et accélérez progressivement.', 'Atteignez ≈ 90 % de votre vitesse max sur les 20 derniers mètres.', 'Revenez en marchant.'],
  ['Démarrer trop fort', 'Crispation des épaules'], 'Restez relâché : mâchoire et mains détendues.', '3–5 × 80 m');
M('course', 'technique', 'Posture et cadence', 'Technique', 'Aucun', 1, 'Économie de course',
  ['Buste grand, légère inclinaison vers l’avant depuis les chevilles.', 'Pied qui se pose sous le centre de gravité, pas loin devant.', 'Cadence autour de 165–180 pas/min.'],
  ['Attaque talon loin devant', 'Épaules crispées'], 'Augmenter la cadence de 5 % réduit souvent les chocs.', 'À chaque sortie');

// ---- Vélo
M('velo', 'z2', 'Sortie endurance (zone 2)', 'Séance', 'Vélo', 1, 'Endurance', ['Roulez à une intensité où la respiration reste facile.', 'Cadence 85–95 tr/min, braquet souple.', 'Mangez toutes les 45 min si > 1 h 30.'], ['Rouler trop fort en montée', 'Braquet trop dur'], 'Base de toute progression à vélo.', '1–3 h');
M('velo', 'sweet', 'Intervalles au seuil (2 × 20)', 'Séance', 'Vélo ou home-trainer', 3, 'Seuil, puissance', ['Échauffement 15 min progressif.', '2 × 20 min à effort « difficile mais tenable », 5 min récup.', 'Retour au calme 10 min.'], ['Partir trop fort', 'Cadence trop basse'], 'Gardez une cadence > 85 tr/min.', '2 × 20 min');
M('velo', 'sprints', 'Sprints', 'Séance', 'Vélo', 2, 'Puissance', ['Après 20 min d’échauffement, sprintez 10–15 s à fond.', 'Récupérez 3–5 min en roulant souple.', 'Faites 6 à 8 sprints.'], ['Récup trop courte', 'Rester assis sur braquet trop dur'], 'Qualité > quantité.', '6–8 × 12 s');
M('velo', 'velocite', 'Vélocité (cadence haute)', 'Technique', 'Vélo', 1, 'Coordination', ['Braquet léger, montez progressivement la cadence à 110–120 tr/min.', 'Gardez le bassin immobile sur la selle.', '5 × 1 min, récup 2 min.'], ['Sautiller sur la selle', 'Crisper le haut du corps'], 'Améliore l’efficacité du coup de pédale.', '5 × 1 min');
M('velo', 'danseuse', 'Montée en danseuse', 'Technique', 'Vélo', 2, 'Puissance, gainage', ['Montez d’une ou deux dents, levez-vous de la selle.', 'Balancez légèrement le vélo de gauche à droite, pas le corps.', 'Alternez assis/danseuse pour gérer l’effort.'], ['Se pencher trop en avant', 'Braquet trop léger'], 'Utile pour relancer et changer de muscles.', 'Sur les bosses');
M('velo', 'reglage', 'Réglage de la position', 'Technique', 'Vélo', 1, 'Confort, prévention', ['Hauteur de selle : jambe presque tendue, talon sur la pédale en bas.', 'Recul : genou à l’aplomb de l’axe de pédale à l’horizontale.', 'Guidon : buste à ~45°, bras légèrement fléchis.'], ['Selle trop basse (genoux)', 'Selle trop haute (bassin qui bascule)'], 'Une douleur au genou vient souvent de la hauteur de selle.', 'Une fois');

// ---- Natation
M('natation', 'crawl', 'Crawl', 'Nages', 'Piscine', 2, 'Dos, épaules, gainage', ['Corps allongé, tête dans l’axe, regard vers le fond.', 'Main qui entre devant l’épaule, tirez jusqu’à la hanche.', 'Respirez sur le côté tous les 2 ou 3 temps.'], ['Tête trop haute (jambes qui coulent)', 'Mains qui croisent l’axe'], 'Expirez dans l’eau en continu.', '4 × 50 m');
M('natation', 'brasse', 'Brasse', 'Nages', 'Piscine', 1, 'Pectoraux, cuisses', ['Tirez les bras en cœur, respirez quand la tête sort.', 'Ramenez les talons vers les fesses, pieds en « canard ».', 'Fouettez puis glissez bras tendus.'], ['Ne pas glisser', 'Genoux trop écartés'], 'Le temps de glisse fait la vitesse.', '4 × 50 m');
M('natation', 'dos', 'Dos crawlé', 'Nages', 'Piscine', 2, 'Dos, épaules', ['Sur le dos, oreilles dans l’eau, hanches hautes.', 'Bras tendu qui entre auriculaire en premier.', 'Battements de jambes réguliers depuis la hanche.'], ['Assis dans l’eau', 'Genoux qui sortent'], 'Regardez le plafond, pas vos pieds.', '4 × 50 m');
M('natation', 'papillon', 'Papillon', 'Nages', 'Piscine', 3, 'Épaules, gainage', ['Ondulation du corps depuis la poitrine.', 'Deux battements de jambes par cycle de bras.', 'Respiration devant, menton qui glisse sur l’eau.'], ['Ondulation trop ample', 'Bras qui sortent fléchis'], 'Commencez par l’ondulation seule.', '4 × 25 m');
M('natation', 'rattrape', 'Éducatif : crawl rattrapé', 'Éducatifs', 'Piscine', 1, 'Technique', ['Un bras attend devant que l’autre bras le rejoigne.', 'Allongez au maximum chaque mouvement.', 'Respirez du côté du bras qui tire.'], ['Bras qui tombent', 'Pas de rotation'], 'Améliore la glisse et la longueur de coulée.', '4 × 25 m');
M('natation', 'planche', 'Battements avec planche', 'Éducatifs', 'Planche', 1, 'Jambes', ['Bras tendus sur la planche, visage dans l’eau si possible.', 'Battements depuis la hanche, pieds en extension.', 'Petite amplitude rapide.'], ['Pédaler', 'Plier les genoux'], 'Chevilles souples, comme des palmes.', '4 × 25 m');
M('natation', 'pull', 'Pull-buoy', 'Éducatifs', 'Pull-buoy', 1, 'Bras, dos', ['Pull-buoy entre les cuisses, nagez en crawl bras seuls.', 'Concentrez-vous sur la traction.', 'Gardez le corps aligné.'], ['Bassin qui balance', 'Traction courte'], 'Idéal pour travailler le haut du corps.', '4 × 50 m');
M('natation', 'resp3', 'Respiration 3 temps', 'Éducatifs', 'Piscine', 2, 'Respiration, symétrie', ['Respirez tous les 3 mouvements de bras, alternativement à gauche et à droite.', 'Expirez lentement dans l’eau.', 'Tournez la tête, ne la levez pas.'], ['Bloquer la respiration', 'Lever la tête'], 'Rend la nage plus symétrique.', '4 × 50 m');

// ---- HIIT / Cross-training
M('hiit', 'burpee', 'Burpees', 'Corps entier', 'Aucun', 2, 'Corps entier, cardio', ['Debout, posez les mains au sol et lancez les pieds en arrière.', 'Pompe (optionnelle), ramenez les pieds sous vous.', 'Sautez bras en l’air.'], ['Dos qui s’affaisse', 'Atterrir jambes tendues'], 'Version douce : sans pompe ni saut.', '40 s / 20 s');
M('hiit', 'jj', 'Jumping jacks', 'Cardio', 'Aucun', 1, 'Cardio', ['Sautez en écartant pieds et bras.', 'Revenez pieds joints, bras le long du corps.', 'Rythme régulier.'], ['Atterrir talons', 'Bras mous'], 'Parfait pour s’échauffer.', '45 s');
M('hiit', 'mc', 'Mountain climbers', 'Cardio', 'Aucun', 1, 'Gainage, cardio', ['Position de pompe, mains sous les épaules.', 'Ramenez les genoux vers la poitrine en alternance rapide.', 'Bassin bas et stable.'], ['Fesses en l’air', 'Mains trop avancées'], 'Plus vite = plus cardio, plus lent = plus gainage.', '30–40 s');
M('hiit', 'squatjump', 'Squat sauté', 'Jambes', 'Aucun', 2, 'Jambes, explosivité', ['Descendez en squat.', 'Sautez le plus haut possible.', 'Réceptionnez souplement en squat.'], ['Genoux qui rentrent à la réception', 'Atterrir jambes tendues'], 'Atterrissez silencieusement.', '30 s');
M('hiit', 'thruster', 'Thrusters', 'Corps entier', 'Haltères ou barre', 2, 'Jambes, épaules', ['Charge aux épaules, descendez en squat.', 'Remontez explosif et poussez la charge au-dessus de la tête.', 'Enchaînez sans pause.'], ['Pousser avec les bras seulement', 'Squat partiel'], 'Utilisez l’élan des jambes.', '3 × 12');
M('hiit', 'boxjump', 'Box jump', 'Jambes', 'Box', 2, 'Explosivité', ['Face à la box, bras en arrière.', 'Sautez et atterrissez en squat sur la box.', 'Redescendez en marchant.'], ['Box trop haute', 'Redescendre en sautant (tendons)'], 'Hauteur modérée, qualité du saut.', '5 × 5');
M('hiit', 'corde', 'Corde à sauter', 'Cardio', 'Corde', 1, 'Mollets, cardio, coordination', ['Coudes près du corps, rotation par les poignets.', 'Petits sauts sur l’avant du pied.', 'Regard droit devant.'], ['Sauter trop haut', 'Bras qui tournent'], 'Excellente pour la cheville du coureur.', '3 × 1 min');
M('hiit', 'fentesaut', 'Fentes sautées', 'Jambes', 'Aucun', 3, 'Jambes, cardio', ['Position de fente.', 'Sautez et changez de jambe en l’air.', 'Réceptionnez en fente contrôlée.'], ['Genou arrière qui tape', 'Buste penché'], 'Remplacez par des fentes alternées si trop dur.', '30 s');
M('hiit', 'commando', 'Planche commando', 'Gainage', 'Aucun', 2, 'Gainage, triceps', ['Planche sur les avant-bras.', 'Montez main par main en planche haute, puis redescendez.', 'Alternez le bras de départ.'], ['Bassin qui tourne', 'Fesses hautes'], 'Pieds écartés = plus stable.', '30 s');
M('hiit', 'wallball', 'Wall ball', 'Corps entier', 'Medecine-ball + mur', 2, 'Jambes, épaules', ['Ballon contre la poitrine, squat.', 'Remontez et lancez le ballon sur une cible haute.', 'Rattrapez et enchaînez le squat.'], ['Squat partiel', 'Lancer avec les bras'], 'Le lancer part des jambes.', '3 × 15');
M('hiit', 'rameur', 'Rameur', 'Cardio', 'Rameur', 1, 'Corps entier', ['Poussez avec les jambes, puis basculez le buste, puis tirez les bras.', 'Retour dans l’ordre inverse : bras, buste, jambes.', 'Cadence 24–30 coups/min.'], ['Tirer avec les bras d’abord', 'Dos rond'], '60 % jambes, 20 % buste, 20 % bras.', '500 m');
M('hiit', 'skierg', 'SkiErg', 'Cardio', 'SkiErg', 1, 'Dorsaux, triceps, abdos, jambes', ['Debout face à la machine, bras tendus en haut, poignées en main.', 'Tirez vers le bas en pliant les hanches (charnière) et un peu les genoux : les abdos « écrasent » le mouvement.', 'Mains qui finissent près des cuisses, puis remontez en vous grandissant, bras tendus.'], ['Tirer seulement avec les bras', 'Squatter au lieu de plier les hanches', 'Dos rond en bas'], 'La force vient du poids du corps qui tombe et des abdos, pas des bras. Cadence 35–45 coups/min.', '500 m');

// ---- Yoga / Mobilité
M('mobilite', 'chien', 'Chien tête en bas', 'Postures', 'Tapis', 1, 'Ischios, mollets, épaules', ['À quatre pattes, montez les hanches vers le ciel.', 'Allongez le dos, talons vers le sol (genoux fléchis si besoin).', 'Respirez lentement 5 fois.'], ['Dos rond', 'Épaules qui remontent aux oreilles'], 'Priorité au dos long, pas aux jambes tendues.', '5 respirations');
M('mobilite', 'cobra', 'Cobra', 'Postures', 'Tapis', 1, 'Abdos (étirement), dos', ['Allongé sur le ventre, mains sous les épaules.', 'Décollez la poitrine en gardant le pubis au sol.', 'Épaules basses, coudes légèrement fléchis.'], ['Écraser les lombaires', 'Hausser les épaules'], 'Montez seulement jusqu’où c’est confortable.', '5 respirations');
M('mobilite', 'enfant', 'Posture de l’enfant', 'Postures', 'Tapis', 1, 'Dos, hanches', ['À genoux, asseyez-vous sur les talons.', 'Allongez les bras devant, front au sol.', 'Respirez dans le dos.'], ['Forcer sur les genoux'], 'Posture de récupération à tout moment.', '1 min');
M('mobilite', 'guerrier1', 'Guerrier I', 'Postures', 'Tapis', 1, 'Jambes, psoas', ['Fente avant, pied arrière tourné à 45°.', 'Bassin face à l’avant, bras au-dessus de la tête.', 'Genou avant au-dessus de la cheville.'], ['Genou qui dépasse', 'Dos cambré'], 'Rentrez légèrement le ventre.', '5 respirations par côté');
M('mobilite', 'guerrier2', 'Guerrier II', 'Postures', 'Tapis', 1, 'Jambes, hanches', ['Grand écart des pieds, pied avant ouvert à 90°.', 'Fléchissez le genou avant, bras à l’horizontale.', 'Regard au-dessus de la main avant.'], ['Buste penché vers l’avant', 'Genou qui rentre'], 'Pensez à grandir le buste.', '5 respirations par côté');
M('mobilite', 'pigeon', 'Pigeon', 'Hanches', 'Tapis', 2, 'Fessiers, rotateurs de hanche', ['Depuis le chien, amenez un genou derrière le poignet.', 'Allongez la jambe arrière, bassin à plat.', 'Penchez-vous vers l’avant.'], ['Bassin qui bascule sur le côté', 'Douleur au genou (arrêtez)'], 'Coussin sous la fesse si besoin.', '1 min par côté');
M('mobilite', 'chatvache', 'Chat-vache', 'Dos', 'Tapis', 1, 'Colonne vertébrale', ['À quatre pattes.', 'Inspirez en creusant le dos, regard devant.', 'Expirez en arrondissant le dos, menton vers la poitrine.'], ['Mouvement trop rapide', 'Bras pliés'], 'Synchronisez avec la respiration.', '10 cycles');
M('mobilite', 'fentebasse', 'Fente basse (psoas)', 'Hanches', 'Tapis', 1, 'Fléchisseurs de hanche', ['Genou arrière au sol, pied avant devant.', 'Avancez le bassin en serrant le fessier arrière.', 'Restez grand.'], ['Cambrer le bas du dos'], 'Indispensable si vous êtes assis longtemps.', '45 s par côté');
M('mobilite', 'ischios', 'Étirement des ischios', 'Jambes', 'Tapis ou sangle', 1, 'Ischios', ['Allongé, une jambe tendue vers le ciel avec une sangle.', 'Gardez l’autre jambe au sol.', 'Rapprochez doucement sans arrondir le bassin.'], ['Tirer brutalement', 'Décoller le bassin'], 'Respirez, ne forcez pas.', '45 s par jambe');
M('mobilite', 'thoracique', 'Ouverture thoracique', 'Dos', 'Tapis', 1, 'Haut du dos', ['Couché sur le côté, genoux à 90°, bras tendus devant.', 'Ouvrez le bras du dessus vers l’arrière en suivant la main du regard.', 'Revenez lentement.'], ['Genoux qui se séparent'], 'Excellent pour la posture.', '8 par côté');
M('mobilite', '9090', 'Rotation de hanches 90/90', 'Hanches', 'Tapis', 2, 'Mobilité de hanche', ['Assis, une jambe devant à 90°, l’autre sur le côté à 90°.', 'Basculez les genoux de l’autre côté sans les mains.', 'Gardez le buste droit.'], ['S’aider des mains trop tôt'], 'Mains au sol derrière au début.', '10 rotations');
M('mobilite', 'pont', 'Pont fessier', 'Hanches', 'Tapis', 1, 'Fessiers, lombaires', ['Allongé, pieds au sol près des fesses.', 'Montez le bassin en serrant les fessiers.', 'Redescendez vertèbre par vertèbre.'], ['Cambrer'], 'Pause 2 s en haut.', '3 × 12');

// ---- Marche / Rando
M('marche', 'active', 'Marche active', 'Séance', 'Aucun', 1, 'Cardio', ['Marchez à un rythme où vous êtes légèrement essoufflé.', 'Bras qui balancent, pas déroulés du talon à la pointe.', 'Ajoutez 5 min chaque semaine.'], ['Pas trop longs', 'Regarder ses pieds'], 'Idéal pour reprendre.', '30–45 min');
M('marche', 'nordique', 'Marche nordique', 'Séance', 'Bâtons', 2, 'Corps entier', ['Bâtons plantés en arrière, poussée active des bras.', 'Coordination bras-jambes opposés.', 'Déroulez bien le pied.'], ['Planter les bâtons devant', 'Bras raides'], 'Sollicite 80 % des muscles.', '45–60 min');
M('marche', 'montee', 'Montée et descente en rando', 'Technique', 'Chaussures de rando', 2, 'Jambes', ['Montée : petits pas réguliers, respiration calée sur le pas.', 'Descente : genoux fléchis, pas courts, bâtons devant.', 'Faites une pause courte toutes les heures.'], ['Partir trop vite', 'Descente jambes tendues'], 'Rythme régulier = on va plus loin.', 'Selon le dénivelé');

// ===================== SESSIONS / PROGRAMMES =====================
// élément de séance : { mv, sets, reps | sec, kg, rest }  ;  bloc cardio : { t, d }
const I = (mv, sets, reps, rest = 90, extra = {}) => Object.assign({ mv, sets, reps, rest }, extra);
const T = (mv, sets, sec, rest = 30) => ({ mv, sets, sec, rest });
const B = (t, d) => ({ t, d });

const PROGRAMS = [
  { id: 'remise', nom: 'Remise en forme', obj: 'forme', niv: 1, sem: 6, freq: 3, mat: 'aucun', ic: '🌱',
    desc: 'Pour reprendre en douceur : renforcement au poids du corps et cardio progressif.',
    prog: 'Ajoutez 1 répétition par série chaque semaine, et 5 min de marche/course.',
    seances: [
      { nom: 'Corps entier A · squat & pompes', sport: 'muscu', items: [T('jj', 2, 45, 30), I('goblet', 3, 12, 60), I('pompe', 3, 8, 60), I('pont', 3, 12, 45), T('gainage', 3, 25, 30)] },
      { nom: 'Cardio doux', sport: 'marche', blocks: [B('Échauffement', '5 min de marche tranquille'), B('Corps', '25 min de marche active (légèrement essoufflé)'), B('Retour au calme', '5 min lent + étirements')] },
      { nom: 'Corps entier B · fentes & tirage', sport: 'muscu', items: [T('jj', 2, 45, 30), I('fentes', 3, 8, 60), I('rowh', 3, 10, 60), I('pont', 3, 15, 45), T('gainlat', 2, 20, 30)] }
    ] },
  { id: 'fb', nom: 'Prise de muscle — Full body', obj: 'muscle', niv: 2, sem: 8, freq: 3, mat: 'salle', ic: '💪',
    desc: 'Tout le corps 3 fois par semaine : idéal pour progresser vite en hypertrophie.',
    prog: 'Double progression : quand toutes les séries atteignent le haut de la fourchette, +2,5 kg.',
    seances: [
      { nom: 'Full body A · squat & développé couché', sport: 'muscu', items: [I('squat', 4, 8, 150), I('dc', 4, 8, 120), I('rowb', 3, 10, 90), I('elev', 3, 15, 60), I('curl', 2, 12, 60), T('gainage', 3, 45, 45)] },
      { nom: 'Full body B · soulevé de terre & militaire', sport: 'muscu', items: [I('sdtr', 3, 10, 120), I('dm', 4, 8, 120), I('tirage', 3, 10, 90), I('fentes', 3, 10, 90), I('triceps', 2, 12, 60), I('releve', 3, 12, 60)] },
      { nom: 'Full body C · presse & tractions', sport: 'muscu', items: [I('presse', 3, 12, 120), I('dih', 3, 10, 90), I('tractions', 3, 6, 120), I('hipthrust', 3, 10, 90), I('facepull', 3, 15, 60), I('marteau', 2, 12, 60)] }
    ] },
  { id: 'hb', nom: 'Prise de muscle — Haut / Bas', obj: 'muscle', niv: 3, sem: 8, freq: 4, mat: 'salle', ic: '🏆',
    desc: '4 séances par semaine, plus de volume par muscle pour les pratiquants réguliers.',
    prog: 'Double progression + 1 série supplémentaire sur les exercices principaux à partir de la semaine 5.',
    seances: [
      { nom: 'Haut A (force)', sport: 'muscu', items: [I('dc', 4, 6, 150), I('rowb', 4, 6, 150), I('dm', 3, 8, 120), I('tractions', 3, 8, 120), I('triceps', 3, 12, 60)] },
      { nom: 'Bas A (force)', sport: 'muscu', items: [I('squat', 4, 6, 180), I('sdtr', 3, 8, 150), I('legcurl', 3, 12, 60), I('mollets', 4, 15, 60), T('gainage', 3, 60, 45)] },
      { nom: 'Haut B (volume)', sport: 'muscu', items: [I('dih', 4, 10, 90), I('tirage', 4, 10, 90), I('elev', 4, 15, 60), I('ecarte', 3, 15, 60), I('curl', 3, 12, 60), I('facepull', 3, 15, 60)] },
      { nom: 'Bas B (volume)', sport: 'muscu', items: [I('presse', 4, 12, 120), I('hipthrust', 4, 10, 90), I('fentes', 3, 10, 90), I('legcurl', 3, 15, 60), I('releve', 3, 15, 60)] }
    ] },
  { id: 'force', nom: 'Force 5 × 5', obj: 'force', niv: 2, sem: 8, freq: 3, mat: 'salle', ic: '🏋️',
    desc: 'Les grands mouvements, peu de répétitions, charges lourdes. Simple et redoutable.',
    prog: '+2,5 kg à chaque séance réussie (5 kg au soulevé de terre). Échec 3 fois : −10 %.',
    seances: [
      { nom: '5 × 5 A · squat, développé couché, rowing', sport: 'muscu', items: [I('squat', 5, 5, 180), I('dc', 5, 5, 180), I('rowb', 5, 5, 150)] },
      { nom: '5 × 5 B · squat, militaire, soulevé de terre', sport: 'muscu', items: [I('squat', 5, 5, 180), I('dm', 5, 5, 180), I('sdt', 1, 5, 180)] }
    ] },
  { id: 'perte', nom: 'Perte de poids — HIIT + cardio', obj: 'poids', niv: 1, sem: 6, freq: 4, mat: 'aucun', ic: '🔥',
    desc: 'Dépense énergétique élevée, maintien du muscle, sans matériel.',
    prog: 'Ajoutez 1 tour de circuit toutes les 2 semaines ; marche/footing +5 min par semaine.',
    seances: [
      { nom: 'Circuit HIIT', sport: 'hiit', items: [T('jj', 3, 40, 20), T('squatjump', 3, 30, 30), T('mc', 3, 30, 30), T('burpee', 3, 30, 30), T('gainage', 3, 30, 30)] },
      { nom: 'Footing d’endurance', sport: 'course', blocks: [B('Échauffement', '5 min de marche rapide'), B('Corps', '30 min en endurance fondamentale (course lente ou alternance course/marche)'), B('Retour au calme', '5 min de marche')] },
      { nom: 'Renfo + gainage', sport: 'muscu', items: [I('goblet', 3, 15, 60), I('pompe', 3, 10, 60), I('fentes', 3, 12, 60), I('swing', 3, 15, 60), T('gainlat', 3, 30, 30)] },
      { nom: 'Marche longue', sport: 'marche', blocks: [B('Corps', '45–60 min de marche active ou marche nordique')] }
    ] },
  { id: '5k', nom: 'Premier 5 km', obj: 'endurance', niv: 1, sem: 8, freq: 3, mat: 'aucun', ic: '🎯',
    desc: 'De la marche à 30 min de course continue en 8 semaines.', gen: 'c5k',
    prog: 'Chaque semaine, plus de course et moins de marche. Répétez une semaine si elle était trop dure.', seances: [] },
  { id: '10k', nom: '10 km — progresser', obj: 'endurance', niv: 2, sem: 8, freq: 3, mat: 'aucun', ic: '🏃',
    desc: 'Une séance de qualité, une séance d’endurance, une sortie longue.',
    prog: 'Sortie longue +5 min par semaine (max 75 min), fractionné +1 répétition toutes les 2 semaines.',
    seances: [
      { nom: 'Fractionné', sport: 'course', ref: 'fc', blocks: [B('Échauffement', '20 min footing + gammes (talons-fesses, skipping) + 3 accélérations'), B('Corps', '2 × 8 × 30/30 à VMA, 3 min de récup entre les blocs'), B('Retour au calme', '10 min footing lent')] },
      { nom: 'Endurance + renfo', sport: 'course', ref: 'ef', blocks: [B('Corps', '40 min en endurance fondamentale'), B('Renfo', '3 × (15 squats, 10 fentes par jambe, 40 s de gainage)')] },
      { nom: 'Sortie longue', sport: 'course', ref: 'sl', blocks: [B('Corps', '60 min en endurance fondamentale, les 10 dernières minutes à allure 10 km')] }
    ] },
  { id: 'maison', nom: 'À la maison sans matériel', obj: 'muscle', niv: 2, sem: 6, freq: 3, mat: 'aucun', ic: '🏠',
    desc: 'Renforcement complet au poids du corps, en 30 minutes.',
    prog: 'Ajoutez des répétitions jusqu’au haut de la fourchette, puis l’appli vous propose la variante plus dure (échelle de progression).',
    seances: [
      { nom: 'Poussée + jambes', sport: 'muscu', items: [T('jj', 1, 60, 30), I('pompe', 4, 12, 90), I('bulgare', 3, 10, 90), I('dipschaise', 3, 12, 90), I('pont', 3, 15, 45), T('gainage', 3, 45, 30), T('diaphragme', 1, 120, 0)] },
      { nom: 'Tirage + gainage', sport: 'muscu', items: [T('jj', 1, 60, 30), I('rowinv', 4, 10, 90), I('squatchaise', 4, 15, 75), I('pikepush', 3, 8, 90), T('gainlat', 3, 30, 30), I('superman', 3, 12, 45), T('diaphragme', 1, 120, 0)] },
      { nom: 'Circuit métabolique', sport: 'hiit', items: [T('burpee', 4, 30, 30), T('squatjump', 4, 30, 30), T('commando', 4, 30, 30), T('jj', 4, 40, 20)] }
    ] },
  // ---- Poids du corps : 3 étapes + express (principes généraux : échauffement progressif, repos fixes, progression sur le total de répétitions, variante plus dure quand le haut de la fourchette est atteint)
  { id: 'pdc1', nom: 'Poids du corps — Fondations', obj: 'forme', niv: 1, sem: 6, freq: 3, mat: 'aucun', ic: '🪑', pdc: 1,
    desc: 'Débuter sans aucun matériel : un mur, une chaise et une table suffisent. 30–35 min.',
    prog: 'Visez le haut de la fourchette sur toutes les séries, puis passez à la variante suivante proposée. Arrêtez chaque série 1–2 répétitions avant l’échec.',
    seances: [
      { nom: 'Fondations A · poussée & squat', sport: 'muscu', items: [T('jj', 2, 45, 30), T('hipcircles', 1, 40, 15), I('pompemur', 3, 12, 75, { tempo: 'lent' }), I('squatchaise', 3, 12, 75, { tempo: 'lent' }), I('rowinv', 3, 8, 90), I('pont', 3, 15, 45), T('gainage', 3, 25, 30), T('diaphragme', 1, 120, 0)] },
      { nom: 'Fondations B · fentes & dips', sport: 'muscu', items: [T('jj', 2, 45, 30), T('worlds', 1, 40, 15), I('pompeincl', 3, 10, 75), I('fentes', 3, 8, 75), I('dipschaise', 3, 8, 90), I('superman', 3, 10, 45), T('gainlat', 2, 20, 30), T('diaphragme', 1, 120, 0)] }
    ] },
  { id: 'pdc2', nom: 'Poids du corps — Progression', obj: 'muscle', niv: 2, sem: 8, freq: 3, mat: 'aucun', ic: '📈', pdc: 2,
    desc: 'Plus de volume et des variantes plus dures. Une table solide ou une barre de porte aide pour le tirage.',
    prog: 'Notez le total de répétitions de chaque exercice : il doit monter d’une séance à l’autre. Au sommet de la fourchette, l’appli propose la variante suivante.',
    seances: [
      { nom: 'Poussée & jambes', sport: 'muscu', items: [T('jj', 2, 45, 30), T('hipcircles', 1, 40, 15), I('pompe', 4, 10, 120, { tempo: 'lent' }), I('bulgare', 4, 10, 90), I('dipschaise', 3, 12, 90), I('pikepush', 3, 8, 90), T('hollow', 3, 25, 30), T('diaphragme', 1, 120, 0)] },
      { nom: 'Tirage & chaîne arrière', sport: 'muscu', items: [T('jj', 2, 45, 30), T('worlds', 1, 40, 15), I('rowinv', 4, 10, 120, { tempo: 'pause' }), I('negtraction', 3, 4, 120), I('glutepont1', 3, 12, 60), I('superman', 3, 12, 45), T('gainlat', 3, 30, 30), T('diaphragme', 1, 120, 0)] },
      { nom: 'Puissance & souffle', sport: 'hiit', items: [T('jj', 2, 45, 30), I('squatjump', 4, 8, 90, { tempo: 'explosif' }), I('pompediam', 3, 10, 90), I('fentesaut', 3, 10, 90), T('mc', 3, 30, 45), T('diaphragme', 1, 120, 0)] }
    ] },
  { id: 'pdc3', nom: 'Poids du corps — Avancé', obj: 'force', niv: 3, sem: 8, freq: 3, mat: 'aucun', ic: '🦾', pdc: 3,
    desc: 'Variantes unilatérales et excentriques, repos longs pour la qualité. Barre de traction conseillée.',
    prog: 'Séries de 4 à 8 répétitions propres, repos 2–3 min. Quand toutes les séries sont au sommet, passez à la variante suivante.',
    seances: [
      { nom: 'Force · haut du corps', sport: 'muscu', items: [T('jj', 2, 45, 30), T('worlds', 1, 40, 15), I('pompearch', 4, 6, 150), I('tractions', 4, 6, 150, { tempo: 'lent' }), I('hspu', 3, 5, 150), I('dips', 3, 8, 120), T('lsit', 3, 15, 60), T('diaphragme', 1, 120, 0)] },
      { nom: 'Force · bas du corps', sport: 'muscu', items: [T('jj', 2, 45, 30), T('hipcircles', 1, 40, 15), I('pistol', 4, 5, 150), I('nordic', 3, 5, 150), I('bulgare', 3, 10, 90, { tempo: 'lent' }), I('molletexc', 3, 12, 60), T('hollow', 3, 30, 45), T('diaphragme', 1, 120, 0)] }
    ] },
  { id: 'pdcx', nom: 'Express 20 min — sans matériel', obj: 'forme', niv: 1, sem: 4, freq: 4, mat: 'aucun', ic: '⏱', pdc: 1,
    desc: 'Pas le temps ? Deux mini-séances de 20 min (haut / bas) en alternance, 4 fois par semaine : chaque séance revient 2 fois.',
    prog: 'Même logique de progression ; deux courtes séances valent une longue si la régularité est là.',
    seances: [
      { nom: 'Express 20 min · haut du corps', sport: 'muscu', items: [T('jj', 1, 60, 20), I('pompe', 3, 10, 75), I('rowinv', 3, 10, 75), I('pikepush', 2, 8, 75), T('gainage', 2, 30, 30), T('diaphragme', 1, 90, 0)] },
      { nom: 'Express 20 min · bas du corps', sport: 'muscu', items: [T('jj', 1, 60, 20), I('squatchaise', 3, 15, 60), I('fentes', 3, 10, 60), I('pont', 3, 15, 45), I('molletexc', 2, 12, 45), T('diaphragme', 1, 90, 0)] }
    ] },
  { id: 'mob', nom: 'Mobilité & souplesse', obj: 'mobilite', niv: 1, sem: 4, freq: 4, mat: 'aucun', ic: '🧘',
    desc: '15 à 20 minutes pour bouger mieux, moins de raideurs et un dos plus libre.',
    prog: 'Tenez chaque posture 5 s de plus chaque semaine.',
    seances: [
      { nom: 'Dos & hanches', sport: 'mobilite', items: [T('chatvache', 1, 60, 10), T('chien', 2, 40, 15), T('fentebasse', 2, 45, 10), T('pigeon', 2, 60, 10), T('enfant', 1, 60, 0)] },
      { nom: 'Jambes & épaules', sport: 'mobilite', items: [T('ischios', 2, 45, 10), T('9090', 2, 60, 15), T('thoracique', 2, 45, 10), T('guerrier2', 2, 40, 10), T('cobra', 2, 30, 10)] }
    ] },
  { id: 'nage', nom: 'Natation — endurance', obj: 'endurance', niv: 2, sem: 6, freq: 2, mat: 'piscine', ic: '🏊',
    desc: 'Améliorer technique et endurance en crawl.',
    prog: '+100 m sur le corps de séance chaque semaine.',
    seances: [
      { nom: 'Natation · technique', sport: 'natation', blocks: [B('Échauffement', '200 m nage libre + 4 × 25 m battements planche'), B('Éducatifs', '4 × 50 m crawl rattrapé, 4 × 50 m respiration 3 temps'), B('Corps', '6 × 100 m crawl, 20 s de récup'), B('Retour au calme', '100 m dos souple')] },
      { nom: 'Natation · endurance', sport: 'natation', blocks: [B('Échauffement', '300 m varié'), B('Corps', '3 × 400 m crawl (dont 1 avec pull-buoy), 45 s de récup'), B('Retour au calme', '100 m brasse')] }
    ] },
  { id: 'veloP', nom: 'Vélo — foncier', obj: 'endurance', niv: 2, sem: 6, freq: 3, mat: 'velo', ic: '🚴',
    desc: 'Construire une base d’endurance et de puissance à vélo.',
    prog: 'Sortie longue +15 min par semaine ; seuil 2 × 15 → 2 × 25 min.',
    seances: [
      { nom: 'Vélo · seuil', sport: 'velo', ref: 'sweet', blocks: [B('Échauffement', '15 min progressif'), B('Corps', '2 × 20 min effort difficile mais tenable, 5 min récup'), B('Retour au calme', '10 min souple')] },
      { nom: 'Vélo · vélocité', sport: 'velo', ref: 'velocite', blocks: [B('Corps', '60 min zone 2 avec 5 × 1 min à 110–120 tr/min')] },
      { nom: 'Vélo · sortie longue', sport: 'velo', ref: 'z2', blocks: [B('Corps', '2 h en endurance, cadence 85–95 tr/min, mangez toutes les 45 min')] }
    ] }
];
// « Premier 5 km » : séances générées semaine par semaine (course / marche)
const C5K = [[1, 2, 8], [2, 2, 6], [3, 2, 5], [5, 2, 4], [8, 2, 3], [10, 1.5, 3], [15, 2, 2], [30, 0, 1]];
PROGRAMS.find(p => p.id === '5k').weeks = C5K.map(([run, walk, rep], w) => [0, 1, 2].map(k => ({
  nom: `Sem. ${w + 1} · ` + (walk ? `${rep} × (${String(run).replace('.', ',')} min course + ${String(walk).replace('.', ',')} min marche)` : `${run} min de course continue`), sport: 'course', ref: 'ef',
  blocks: [B('Échauffement', '5 min de marche rapide'), B('Corps', walk ? `${rep} × (${run} min de course lente + ${walk} min de marche)` : `${run} min de course continue, très lentement`), B('Retour au calme', '5 min de marche + étirements doux')]
})));
// objectif non encore choisi (profil neuf) : « Objectif à définir » au lieu d’un objectif inventé ou de « undefined »
const OBJ = new Proxy({ forme: 'Remise en forme', muscle: 'Prise de muscle', force: 'Force', poids: 'Perte de poids', endurance: 'Endurance', mobilite: 'Mobilité' }, { get: (t, k) => k in t || typeof k !== 'string' ? t[k] : 'Objectif à définir' });

// ===================== TEST DE CAPACITÉS =====================
// barèmes indicatifs (adulte 20-29 ans), ajustés avec l'âge ; score 1 (faible) à 5 (excellent)
const TESTS = [
  { id: 'pompes', nom: 'Pompes maximum', q: 'force_haut', unit: 'répétitions', mv: 'pompe', how: 'Pompes complètes (sur les genoux si besoin : cochez-le ci-dessous), sans pause, corps aligné. Arrêtez à la première pompe mal faite.', h: [17, 22, 29, 36], f: [10, 15, 21, 30], f_note: 'Femmes : pompes sur les genoux acceptées.' },
  { id: 'squats', nom: 'Squats en 1 minute', q: 'force_bas', unit: 'répétitions', mv: 'goblet', img: 'test_squat', how: 'Squats au poids du corps, cuisses parallèles au sol, le plus possible en 60 s.', h: [27, 35, 43, 50], f: [20, 28, 35, 43], timer: 60 },
  { id: 'gainage', nom: 'Gainage planche', q: 'gainage', unit: 'secondes', mv: 'gainage', how: 'Planche sur les avant-bras, corps aligné. Arrêtez dès que le bassin tombe ou monte.', h: [40, 75, 105, 150], f: [35, 65, 95, 135], stopwatch: true },
  { id: 'tractions', nom: 'Tractions (si barre)', q: 'force_haut2', unit: 'répétitions', mv: 'tractions', how: 'Tractions complètes, menton au-dessus de la barre, bras tendus en bas. Sans barre : laissez vide.', h: [1, 4, 8, 12], f: [1, 1, 3, 5], optional: true },
  { id: 'souplesse', nom: 'Souplesse (flexion avant)', q: 'souplesse', unit: 'niveau', mv: 'ischios', img: 'test_souplesse', how: 'Debout jambes tendues, penchez-vous lentement vers l’avant. Jusqu’où vont vos mains ?', choices: ['Genoux', 'Tibias', 'Chevilles', 'Bout des doigts au sol', 'Paumes au sol'] },
  { id: 'cardio', nom: 'Cardio', q: 'cardio', mv: 'ef', how: 'Choisissez UN test, de préférence celui de votre sport (⭐) : vélo 20 min en watts, 400 m nage, 2 000 m rameur ou course (Cooper 12 min). Ruffier-Dickson : si vous ne pouvez pas faire d’effort dans votre sport, 30 squats en 45 s chez vous et 3 prises de pouls ; il mesure la récupération du cœur.', cardio: true }
];
const COOPER = { h: [1600, 2200, 2400, 2800], f: [1500, 1800, 2200, 2700] };
const QUAL = { force_haut: 'Force haut du corps', force_bas: 'Force jambes', gainage: 'Gainage', souplesse: 'Souplesse', cardio: 'Cardio' };

// ===================== IMAGES DES MOUVEMENTS =====================
// [format, nombre d'images] : photos départ/arrivée (free-exercise-db, domaine public) ou dessins sur mesure
// ---- Sans matériel (maison : mur, chaise, table) — v3.9
M('muscu', 'pompemur', 'Pompes au mur', 'Poids du corps', 'Mur', 1, 'Pectoraux, triceps, gainage',
  ['Face au mur, mains à hauteur d’épaules, pieds reculés d’un grand pas.', 'Corps gainé, approchez la poitrine du mur en pliant les coudes (~45°).', 'Repoussez le mur jusqu’aux bras tendus.'],
  ['Bassin cassé', 'Pieds trop près du mur (trop facile)'], 'Reculez les pieds pour durcir ; à 15 répétitions faciles, passez aux pompes inclinées.', '3 × 10–15');
M('muscu', 'dipschaise', 'Dips sur chaise', 'Poids du corps', 'Chaise stable (contre un mur)', 1, 'Triceps, pectoraux, épaules',
  ['Mains au bord d’une chaise calée contre un mur, doigts vers l’avant.', 'Descendez jusqu’aux coudes à ~90°, dos près de la chaise.', 'Poussez jusqu’aux bras tendus sans hausser les épaules.'],
  ['Descendre trop bas (épaules)', 'Coudes qui s’ouvrent'], 'Jambes pliées = plus facile ; jambes tendues ou pieds sur une 2e chaise = plus dur.', '3 × 8–15');
M('muscu', 'squatchaise', 'Squat assis-debout (chaise)', 'Poids du corps', 'Chaise', 1, 'Quadriceps, fessiers',
  ['Debout devant une chaise, pieds largeur d’épaules.', 'Descendez fesses en arrière jusqu’à effleurer l’assise, sans vous asseoir.', 'Remontez en poussant dans les talons.'],
  ['Genoux qui rentrent', 'Se laisser tomber sur la chaise'], 'Descente en 3 s pour plus d’effet ; ensuite fentes puis fente bulgare.', '3 × 12–20');
M('muscu', 'bulgare', 'Fente bulgare (pied sur chaise)', 'Poids du corps', 'Chaise', 2, 'Quadriceps, fessiers, équilibre',
  ['Dos à une chaise, posez le dessus du pied arrière sur l’assise.', 'Descendez le genou arrière vers le sol, buste droit.', 'Remontez en poussant dans le talon avant. Changez de jambe.'],
  ['Pied avant trop près', 'Genou avant qui rentre'], 'Toutes les répétitions d’une jambe puis l’autre ; prochaine étape : squat pistol.', '3 × 8–12 par jambe');
M('muscu', 'pikepush', 'Pompes piquées (épaules)', 'Poids du corps', 'Aucun', 2, 'Épaules, triceps',
  ['En V inversé, fesses hautes, mains un peu plus larges que les épaules.', 'Pliez les bras pour amener le haut de la tête vers le sol, entre les mains.', 'Repoussez jusqu’aux bras tendus.'],
  ['Coudes qui s’ouvrent à 90°', 'Dos rond'], 'Pieds sur une chaise pour durcir, puis pompes en équilibre contre un mur.', '3 × 6–12');
M('muscu', 'pompearch', 'Pompes archer', 'Poids du corps', 'Aucun', 3, 'Pectoraux, triceps (unilatéral)',
  ['Mains très écartées, corps gainé.', 'Descendez vers une main en gardant l’autre bras presque tendu.', 'Remontez et alternez les côtés.'],
  ['Bassin qui tourne', 'Bras « tendu » qui plie trop'], 'Étape vers la pompe sur un bras.', '4 × 4–8 par côté');
M('mobilite', 'diaphragme', 'Respiration diaphragmatique', 'Retour au calme', 'Tapis', 1, 'Diaphragme, relâchement',
  ['Allongé, genoux pliés, une main sur le ventre, l’autre sur la poitrine.', 'Inspirez par le nez 4 s en gonflant le ventre (la poitrine bouge peu).', 'Expirez lentement 6 s par la bouche en rentrant le ventre.'],
  ['Hausser les épaules', 'Forcer l’inspiration'], 'Idéal en fin de séance pour faire redescendre le cœur et le stress.', '2–5 min');
const IMG = {"dc":["webp",2],"dih":["webp",2],"pompe":["webp",2],"dips":["webp",2],"ecarte":["webp",2],"tractions":["webp",2],"rowb":["webp",2],"rowh":["webp",2],"tirage":["webp",2],"sdt":["webp",2],"sdtr":["webp",2],"squat":["webp",2],"goblet":["webp",2],"fentes":["webp",2],"presse":["webp",2],"hipthrust":["webp",2],"legcurl":["webp",2],"mollets":["webp",2],"dm":["webp",2],"elev":["webp",2],"facepull":["webp",2],"curl":["webp",2],"marteau":["webp",2],"triceps":["webp",2],"gainage":["svg",1,"","commando"],"gainlat":["webp",2],"releve":["webp",2],"swing":["webp",2],"ef":["webp",2],"fc":["webp",2],"fl":["webp",2],"seuil":["webp",2],"sl":["webp",2],"cotes":["svg",2],"talons":["webp",2],"skipping":["webp",2],"bondissantes":["webp",2],"chasses":["svg",2],"lignes":["svg",2],"technique":["webp",2],"z2":["svg",2],"sweet":["webp",2],"sprints":["svg",2],"velocite":["webp",2],"danseuse":["svg",2],"reglage":["svg",1],"crawl":["svg",2],"brasse":["svg",2],"dos":["svg",2],"papillon":["svg",2],"papillonmob":["webp",2],"rattrape":["svg",2],"planche":["svg",2],"pull":["svg",2],"resp3":["svg",2],"burpee":["svg",2],"jj":["webp",2],"mc":["webp",2],"squatjump":["webp",2],"thruster":["webp",2],"boxjump":["webp",2],"corde":["webp",2],"fentesaut":["webp",2],"commando":["svg",2],"wallball":["svg",2],"rameur":["webp",2],"skierg":["svg",2],"chien":["svg",1],"cobra":["svg",1],"enfant":["webp",2],"guerrier1":["svg",1],"guerrier2":["svg",1],"pigeon":["svg",1],"chatvache":["webp",2],"fentebasse":["webp",2],"ischios":["webp",2],"thoracique":["webp",2],"9090":["svg",1],"pont":["webp",2],"active":["svg",2],"nordique":["svg",2],"montee":["svg",2],"test_squat":["webp",2],"test_souplesse":["webp",2],"bandpa":["webp",2],"rotext":["webp",2],"oiseauel":["webp",2],"pallof":["webp",2],"kickback":["webp",2],"deadbug":["webp",2],"superman":["webp",2],"russian":["webp",2],"nordic":["webp",2],"molletexc":["webp",2],"medrot":["webp",2],"cou":["webp",2],"poignet":["webp",2],"glutepont1":["webp",2],"worlds":["webp",2],"hipcircles":["webp",2],"chevilles":["webp",2],"quadetir":["webp",2],"pecsetir":["webp",2],"molletsetir":["webp",2],"couetir":["webp",2],"epaulesmob":["webp",2],"torsion":["webp",2],"monster":["svg",2],"clam":["svg",2],"ytw":["svg",2],"birddog":["svg",2],"hollow":["svg",2],"shtaps":["svg",2],"copenhague":["svg",2],"equilibre":["svg",2],"stepdown":["svg",2],"chaise":["svg",1],"extdoigts":["svg",2],"tenue":["svg",1],"cossack":["svg",2],"squatprof":["svg",1],"sleeper":["svg",2],"etirpoignet":["svg",1]};
Object.assign(IMG, { pompemur: ['svg', 2], dipschaise: ['svg', 2], squatchaise: ['svg', 2], bulgare: ['svg', 2], pikepush: ['svg', 2], pompearch: ['svg', 2], diaphragme: ['svg', 2] });
// ---- Bibliothèque étendue (v4.0) : photos free-exercise-db (domaine public)
M('muscu', 'tracsup', 'Tractions supination', 'Dos', 'Barre fixe', 2, 'Grand dorsal, biceps',
  ['Suspendu, paumes vers vous, mains largeur d’épaules.', 'Tirez les coudes vers les côtes jusqu’au menton au-dessus de la barre.', 'Redescendez lentement jusqu’aux bras tendus.'],
  ['Demi-amplitude', 'Balancer les jambes'], 'La version la plus accessible : les biceps aident beaucoup.', '4 × max − 1');
M('muscu', 'tracneutre', 'Tractions prise neutre', 'Dos', 'Barre fixe + poignée V ou barre parallèle', 2, 'Grand dorsal, brachial, biceps',
  ['Paumes face à face (poignée en V ou barres parallèles).', 'Tirez la poitrine vers les poignées, coudes près du corps.', 'Contrôlez la descente 2 s.'],
  ['Épaules qui montent aux oreilles', 'Cou tendu vers l’avant'], 'La prise la plus douce pour les épaules et les coudes.', '4 × 6–10');
M('muscu', 'traclarge', 'Tractions prise large', 'Dos', 'Barre fixe', 3, 'Grand dorsal (largeur), grand rond',
  ['Mains 1,5 fois la largeur des épaules, paumes vers l’avant.', 'Tirez la poitrine vers la barre en ouvrant les coudes.', 'Redescendez sans relâcher brutalement les épaules.'],
  ['Tirer derrière la nuque', 'Amplitude écourtée'], 'Gardez la tête devant la barre : jamais derrière la nuque.', '4 × 5–8');
M('muscu', 'tracscap', 'Tractions scapulaires', 'Dos', 'Barre fixe', 1, 'Trapèzes inférieurs, dentelés, grand dorsal',
  ['Suspendu bras tendus.', 'Sans plier les coudes, abaissez les épaules pour monter de quelques centimètres.', 'Relâchez lentement.'],
  ['Plier les coudes', 'Mouvement saccadé'], 'Excellent pour apprendre les tractions et protéger les épaules.', '3 × 8–12');
M('muscu', 'tracassist', 'Tractions assistées (élastique)', 'Dos', 'Barre fixe + élastique', 1, 'Grand dorsal, biceps',
  ['Accrochez l’élastique à la barre et placez un pied ou un genou dedans.', 'Tirez jusqu’au menton au-dessus de la barre.', 'Redescendez lentement ; changez pour un élastique plus fin quand c’est facile.'],
  ['Rebondir sur l’élastique en bas', 'Élastique trop épais trop longtemps'], 'Passez à un élastique plus fin dès que vous faites 3 × 10.', '4 × 6–10');
M('muscu', 'muscleup', 'Muscle-up', 'Dos', 'Barre fixe ou anneaux', 3, 'Grand dorsal, pectoraux, triceps',
  ['Traction explosive en tirant la barre vers les hanches.', 'Basculez la poitrine au-dessus de la barre en avançant les coudes.', 'Poussez jusqu’aux bras tendus comme un dips.'],
  ['Bras tordu (un côté passe avant l’autre)', 'Kipping incontrôlé'], 'Prérequis : 10 tractions strictes et 10 dips propres.', '5 × 1–3');
M('muscu', 'cordeclimb', 'Montée de corde', 'Dos', 'Corde lisse', 3, 'Grand dorsal, biceps, avant-bras',
  ['Agrippez la corde, pieds en pince autour.', 'Tirez avec les bras puis poussez avec les pieds.', 'Redescendez main par main, jamais en glissant.'],
  ['Descendre en glissant (brûlures)', 'Grimper uniquement avec les bras'], 'Commencez assis, en vous relevant avec les bras.', '4 × 1 montée');
M('muscu', 'tirageserre', 'Tirage vertical prise serrée', 'Dos', 'Poulie haute', 1, 'Grand dorsal, biceps',
  ['Mains à 20–30 cm, prise en pronation.', 'Tirez la barre au haut de la poitrine, buste légèrement incliné.', 'Remontez lentement bras tendus.'],
  ['Se balancer en arrière', 'Tirer avec les avant-bras'], 'Pensez à ramener les coudes dans les poches.', '3 × 10–12');
M('muscu', 'tiragesup', 'Tirage vertical supination', 'Dos', 'Poulie haute', 1, 'Grand dorsal bas, biceps',
  ['Paumes vers vous, mains largeur d’épaules.', 'Tirez la barre sous le menton, coudes vers les hanches.', 'Contrôlez la remontée.'],
  ['Pencher le buste à 45°', 'Hausser les épaules'], 'Bonne alternative aux tractions supination.', '3 × 10–12');
M('muscu', 'tirageV', 'Tirage vertical prise neutre', 'Dos', 'Poulie haute + poignée V', 1, 'Grand dorsal, brachial',
  ['Poignée en V, paumes face à face.', 'Tirez la poignée vers le sternum.', 'Remontez en laissant les épaules s’étirer.'],
  ['Mouvement trop court', 'Charge trop lourde qui fait tricher'], 'Idéal pour sentir le bas du dos-latéral.', '3 × 10–12');
M('muscu', 'tirage1bras', 'Tirage vertical un bras', 'Dos', 'Poulie haute + poignée', 2, 'Grand dorsal',
  ['Assis, une poignée au-dessus de la tête.', 'Tirez le coude vers la hanche en tournant légèrement la paume.', 'Remontez jusqu’à l’étirement complet.'],
  ['Tourner le buste', 'Tirer avec le biceps'], 'Corrige les déséquilibres gauche/droite.', '3 × 10–12 par bras');
M('muscu', 'pulldownbt', 'Tirage bras tendus (pull-down)', 'Dos', 'Poulie haute + barre ou corde', 1, 'Grand dorsal, grand rond',
  ['Debout, buste légèrement penché, bras tendus devant.', 'Descendez la barre jusqu’aux cuisses en gardant les bras tendus.', 'Remontez lentement à hauteur des yeux.'],
  ['Plier les coudes', 'Creuser le dos'], 'Parfait pour « sentir » le dos avant les tirages.', '3 × 12–15');
M('muscu', 'pullover', 'Pull-over haltère', 'Dos', 'Haltère + banc', 2, 'Grand dorsal, pectoraux, dentelés',
  ['Allongé en travers ou le long du banc, haltère tenu à deux mains au-dessus de la poitrine.', 'Descendez l’haltère derrière la tête, bras légèrement fléchis.', 'Ramenez au-dessus de la poitrine en serrant le dos.'],
  ['Descendre trop bas (épaules)', 'Plier les bras pendant le mouvement'], 'Respirez profondément pendant la descente.', '3 × 10–12');
M('muscu', 'tirhoriz', 'Tirage horizontal à la poulie', 'Dos', 'Poulie basse + poignée', 1, 'Milieu du dos, grand dorsal, biceps',
  ['Assis, pieds calés, dos droit, bras tendus.', 'Tirez la poignée vers le nombril en sortant la poitrine.', 'Serrez les omoplates 1 s puis revenez lentement.'],
  ['Se balancer d’avant en arrière', 'Arrondir le dos en revenant'], 'Gardez le buste immobile : seuls les bras et les omoplates bougent.', '4 × 10–12');
M('muscu', 'tirhoriz1', 'Tirage horizontal un bras', 'Dos', 'Poulie basse + poignée', 1, 'Grand dorsal, rhomboïdes',
  ['Assis, une poignée en main, bras tendu.', 'Tirez le coude vers l’arrière en tournant légèrement le buste.', 'Revenez en laissant l’épaule avancer.'],
  ['Tirer avec le biceps', 'Buste qui se couche'], 'Laissez l’omoplate glisser vers l’avant pour plus d’amplitude.', '3 × 10–12 par bras');
M('muscu', 'rowT', 'Rowing T-bar', 'Dos', 'Barre T ou landmine', 2, 'Épaisseur du dos, trapèzes, grand dorsal',
  ['Pieds de chaque côté de la barre, buste penché à 45°, dos plat.', 'Tirez la poignée vers le bas de la poitrine.', 'Redescendez sans arrondir le dos.'],
  ['Dos rond', 'Se redresser à chaque répétition'], 'Une prise neutre serrée cible le milieu du dos.', '4 × 8–10');
M('muscu', 'rowTcouche', 'Rowing T-bar poitrine appuyée', 'Dos', 'Machine T-bar', 1, 'Milieu du dos, arrière d’épaule',
  ['Poitrine contre le support, bras tendus.', 'Tirez les poignées en serrant les omoplates.', 'Revenez lentement.'],
  ['Décoller la poitrine du support', 'Mouvement trop rapide'], 'Le support protège le bas du dos : idéal en fin de séance.', '3 × 10–12');
M('muscu', 'row2h', 'Rowing deux haltères', 'Dos', 'Haltères', 2, 'Grand dorsal, rhomboïdes, arrière d’épaule',
  ['Buste penché à 45°, dos plat, haltères bras tendus.', 'Tirez les haltères vers les hanches.', 'Redescendez en contrôlant.'],
  ['Dos rond', 'Coudes trop écartés'], 'Les haltères laissent une trajectoire plus libre que la barre.', '4 × 8–12');
M('muscu', 'rowsup', 'Rowing barre supination (Yates)', 'Dos', 'Barre', 2, 'Grand dorsal bas, biceps',
  ['Prise paumes vers le haut, buste penché à 30–45°.', 'Tirez la barre vers le bas du ventre.', 'Redescendez sans relâcher le gainage.'],
  ['Trop se redresser', 'Coudes qui s’écartent'], 'Gardez les coudes près du corps.', '4 × 8–10');
M('muscu', 'rowincl', 'Rowing haltères sur banc incliné', 'Dos', 'Haltères + banc incliné', 1, 'Milieu du dos, arrière d’épaule',
  ['Allongé face au banc incliné à 30–45°.', 'Tirez les haltères en serrant les omoplates.', 'Redescendez bras tendus.'],
  ['Décoller la poitrine', 'Hausser les épaules'], 'Zéro contrainte sur le bas du dos.', '3 × 10–12');
M('muscu', 'rowmachine', 'Rowing machine assis', 'Dos', 'Machine à rowing', 1, 'Milieu du dos, grand dorsal',
  ['Poitrine contre l’appui, mains sur les poignées.', 'Tirez en serrant les omoplates, coudes près du corps.', 'Revenez jusqu’à l’étirement.'],
  ['Tirer avec le dos en arrière', 'Amplitude réduite'], 'Testez prise neutre et prise pronation : elles ne ciblent pas tout à fait la même zone.', '3 × 10–12');
M('muscu', 'shrugb', 'Shrugs barre', 'Dos', 'Barre', 1, 'Trapèzes supérieurs',
  ['Debout, barre tenue bras tendus devant les cuisses.', 'Montez les épaules vers les oreilles.', 'Tenez 1 s en haut puis redescendez lentement.'],
  ['Rouler les épaules', 'Plier les coudes'], 'Pas de rotation : un mouvement vertical simple.', '3 × 12–15');
M('muscu', 'shrugh', 'Shrugs haltères', 'Dos', 'Haltères', 1, 'Trapèzes supérieurs',
  ['Debout, un haltère dans chaque main, bras le long du corps.', 'Haussez les épaules le plus haut possible.', 'Redescendez lentement.'],
  ['Mouvement trop rapide', 'Pencher la tête'], 'Les haltères permettent une meilleure amplitude que la barre.', '3 × 12–15');
M('muscu', 'hyperext', 'Extensions lombaires (banc à 45°)', 'Chaîne postérieure', 'Banc à lombaires', 1, 'Lombaires, fessiers, ischios',
  ['Hanches calées sur l’appui, buste dans le vide.', 'Descendez le buste en gardant le dos plat.', 'Remontez jusqu’à l’alignement, sans cambrer.'],
  ['Hyper-cambrer en haut', 'Mouvement brusque'], 'Serrez les fessiers en remontant pour protéger le bas du dos.', '3 × 12–15');
M('muscu', 'goodmorning', 'Good morning', 'Chaîne postérieure', 'Barre', 3, 'Ischios, lombaires, fessiers',
  ['Barre sur les trapèzes, genoux légèrement fléchis.', 'Basculez le buste vers l’avant en reculant les hanches, dos plat.', 'Remontez en poussant les hanches vers l’avant.'],
  ['Dos rond', 'Charge trop lourde'], 'Commencez très léger : c’est un exercice technique.', '3 × 8–10');
M('muscu', 'sdtsumo', 'Soulevé de terre sumo', 'Chaîne postérieure', 'Barre', 2, 'Fessiers, adducteurs, quadriceps, dos',
  ['Pieds très écartés, pointes vers l’extérieur, mains entre les jambes.', 'Poitrine sortie, poussez le sol en écartant les genoux.', 'Verrouillez hanches et genoux en haut.'],
  ['Genoux qui rentrent', 'Hanches qui montent avant les épaules'], 'Moins de contrainte sur le bas du dos que le soulevé classique.', '4 × 4–6');
M('muscu', 'sdtjt', 'Soulevé de terre jambes tendues', 'Chaîne postérieure', 'Barre', 2, 'Ischios, fessiers, lombaires',
  ['Jambes presque tendues, barre devant les cuisses.', 'Descendez la barre en reculant les hanches, dos plat.', 'Remontez en contractant ischios et fessiers.'],
  ['Dos rond en bas', 'Barre trop loin des jambes'], 'Arrêtez la descente dès que le dos veut s’arrondir.', '3 × 8–10');
M('muscu', 'sdtrh', 'Soulevé de terre roumain haltères', 'Chaîne postérieure', 'Haltères', 1, 'Ischios, fessiers',
  ['Debout, haltères devant les cuisses, genoux souples.', 'Reculez les hanches en glissant les haltères le long des jambes.', 'Remontez en poussant les hanches vers l’avant.'],
  ['Plier les genoux comme un squat', 'Regarder en l’air'], 'Sentez l’étirement des ischios : c’est le signal pour remonter.', '3 × 10–12');
M('muscu', 'sdt1j', 'Soulevé de terre une jambe', 'Chaîne postérieure', 'Kettlebell ou haltère', 2, 'Ischios, fessiers, équilibre',
  ['Debout sur une jambe, charge dans la main opposée.', 'Penchez le buste en levant la jambe arrière, bassin à plat.', 'Revenez debout sans poser le pied.'],
  ['Bassin qui s’ouvre', 'Dos rond'], 'Fixez un point au sol pour l’équilibre.', '3 × 8–10 par jambe');
M('muscu', 'sdthex', 'Soulevé de terre trap bar', 'Chaîne postérieure', 'Barre hexagonale', 1, 'Quadriceps, fessiers, dos',
  ['Debout au centre de la barre, mains sur les poignées latérales.', 'Hanches basses, poussez le sol pour vous redresser.', 'Redescendez en contrôlant.'],
  ['Dos rond', 'Genoux bloqués'], 'La version la plus sûre du soulevé de terre pour débuter.', '4 × 5–8');
M('muscu', 'rackpull', 'Rack pull (soulevé partiel)', 'Chaîne postérieure', 'Barre + rack', 2, 'Dos, trapèzes, fessiers',
  ['Barre posée sur les sécurités à hauteur des genoux.', 'Dos plat, poussez les hanches pour verrouiller.', 'Reposez la barre sans la lâcher.'],
  ['Hyper-cambrer en haut', 'Hausser les épaules'], 'Utile pour renforcer le haut du soulevé de terre.', '4 × 4–6');
M('muscu', 'pullthrough', 'Pull-through à la poulie', 'Chaîne postérieure', 'Poulie basse + corde', 1, 'Fessiers, ischios',
  ['Dos à la poulie, corde entre les jambes.', 'Reculez les hanches en laissant passer la corde.', 'Poussez les hanches vers l’avant en serrant les fessiers.'],
  ['Tirer avec les bras', 'Plier les genoux comme un squat'], 'Super exercice pour apprendre la charnière de hanche.', '3 × 12–15');
M('muscu', 'revhyper', 'Reverse hyperextension', 'Chaîne postérieure', 'Banc ou machine', 2, 'Fessiers, lombaires, ischios',
  ['Buste allongé sur le banc, jambes dans le vide.', 'Montez les jambes tendues jusqu’à l’horizontale.', 'Redescendez lentement.'],
  ['Élan', 'Cambrer excessivement'], 'Soulage le bas du dos après les soulevés.', '3 × 12–15');
M('muscu', 'dcincl', 'Développé incliné barre', 'Pectoraux', 'Barre + banc incliné', 2, 'Haut des pectoraux, épaules, triceps',
  ['Banc à 30°, omoplates serrées.', 'Descendez la barre sous les clavicules.', 'Poussez en expirant jusqu’aux bras tendus.'],
  ['Banc trop incliné', 'Fesses qui décollent'], '30° suffisent : au-delà, les épaules prennent le relais.', '4 × 6–10');
M('muscu', 'dcdecl', 'Développé décliné barre', 'Pectoraux', 'Barre + banc décliné', 2, 'Bas des pectoraux, triceps',
  ['Jambes calées, banc décliné de 15–30°.', 'Descendez la barre vers le bas des pectoraux.', 'Poussez jusqu’aux bras tendus.'],
  ['Rebond sur la poitrine', 'Sans pareur sur charge lourde'], 'Toujours avec un partenaire ou des sécurités.', '3 × 8–10');
M('muscu', 'dch', 'Développé couché haltères', 'Pectoraux', 'Haltères + banc', 1, 'Pectoraux, triceps, épaules avant',
  ['Allongé, haltères au-dessus de la poitrine.', 'Descendez jusqu’à ce que les coudes passent sous le banc.', 'Remontez en rapprochant les haltères.'],
  ['Coudes à 90° du buste', 'Haltères qui s’entrechoquent'], 'Plus d’amplitude qu’à la barre : descendez bien.', '4 × 8–12');
M('muscu', 'dcserre', 'Développé couché prise serrée', 'Bras', 'Barre + banc', 2, 'Triceps, pectoraux',
  ['Mains largeur d’épaules sur la barre.', 'Descendez la barre au bas des pectoraux, coudes près du corps.', 'Poussez jusqu’au verrouillage.'],
  ['Mains trop serrées (poignets)', 'Coudes qui s’écartent'], 'Le meilleur exercice de masse pour les triceps.', '4 × 6–10');
M('muscu', 'dcneutre', 'Développé haltères prise neutre', 'Pectoraux', 'Haltères + banc', 1, 'Pectoraux, triceps',
  ['Haltères parallèles, paumes face à face.', 'Descendez le long du buste.', 'Poussez en serrant les pectoraux.'],
  ['Descente trop rapide', 'Cambrer fortement'], 'Version douce pour les épaules sensibles.', '3 × 10–12');
M('muscu', 'dcsol', 'Développé au sol haltères', 'Pectoraux', 'Haltères', 1, 'Pectoraux, triceps',
  ['Allongé au sol, genoux pliés.', 'Descendez jusqu’à poser les coudes au sol.', 'Poussez en expirant.'],
  ['Rebondir avec les coudes', 'Écarter les coudes à 90°'], 'Parfait à la maison sans banc.', '3 × 10–12');
M('muscu', 'ecarteh', 'Écarté couché haltères', 'Pectoraux', 'Haltères + banc', 1, 'Pectoraux',
  ['Allongé, haltères au-dessus de la poitrine, coudes légèrement fléchis.', 'Ouvrez les bras en arc de cercle jusqu’à l’étirement.', 'Refermez comme pour serrer un arbre.'],
  ['Bras tendus (coudes)', 'Descendre trop bas'], 'Charge légère, mouvement lent.', '3 × 12–15');
M('muscu', 'ecarteincl', 'Écarté incliné haltères', 'Pectoraux', 'Haltères + banc incliné', 1, 'Haut des pectoraux',
  ['Banc à 30°, haltères au-dessus du haut des pectoraux.', 'Ouvrez les bras lentement.', 'Refermez en contractant.'],
  ['Charge trop lourde', 'Plier fortement les coudes'], 'Pensez « étirer » puis « serrer ».', '3 × 12–15');
M('muscu', 'pecdeck', 'Pec deck (butterfly)', 'Pectoraux', 'Machine', 1, 'Pectoraux',
  ['Assis, dos plaqué, avant-bras ou mains sur les poignées.', 'Rapprochez les bras devant la poitrine.', 'Revenez lentement jusqu’à l’étirement.'],
  ['Avancer les épaules', 'Mouvement saccadé'], 'Tenez 1 s bras fermés pour plus d’effet.', '3 × 12–15');
M('muscu', 'crossbas', 'Écarté poulie basse (vers le haut)', 'Pectoraux', 'Poulies', 1, 'Haut des pectoraux',
  ['Poignées en poulie basse, buste droit.', 'Montez les mains en arc vers le haut des pectoraux.', 'Redescendez lentement.'],
  ['Tirer avec les bras', 'Cambrer'], 'Cible le haut des pectoraux sans banc.', '3 × 12–15');
M('muscu', 'dcmachine', 'Développé assis machine', 'Pectoraux', 'Machine', 1, 'Pectoraux, triceps',
  ['Assis, poignées à hauteur de poitrine.', 'Poussez jusqu’aux bras presque tendus.', 'Revenez sans laisser la charge toucher.'],
  ['Décoller le dos', 'Verrouiller brutalement'], 'Idéal pour débuter ou finir une séance en sécurité.', '3 × 10–12');
M('muscu', 'dcsmith', 'Développé couché Smith machine', 'Pectoraux', 'Smith machine + banc', 1, 'Pectoraux, triceps',
  ['Banc placé pour que la barre descende sur le bas des pectoraux.', 'Déverrouillez et descendez contrôlé.', 'Poussez puis reverrouillez.'],
  ['Banc mal placé', 'Oublier de verrouiller'], 'Permet de pousser lourd sans pareur.', '4 × 8–10');
M('muscu', 'dipsmachine', 'Dips machine', 'Bras', 'Machine', 1, 'Triceps, pectoraux',
  ['Assis, mains sur les poignées à côté du corps.', 'Poussez vers le bas jusqu’aux bras tendus.', 'Remontez lentement.'],
  ['Hausser les épaules', 'Amplitude trop courte'], 'Étape avant les dips aux barres.', '3 × 10–12');
M('muscu', 'svend', 'Svend press', 'Pectoraux', 'Disque', 1, 'Pectoraux (intérieur)',
  ['Disque serré entre les paumes devant la poitrine.', 'Poussez les bras devant en serrant fort le disque.', 'Revenez lentement.'],
  ['Ne pas serrer le disque', 'Bras trop hauts'], 'Finisher léger pour la contraction.', '3 × 15');
M('muscu', 'dcspot', 'Développé couché machine guidée', 'Pectoraux', 'Machine', 1, 'Pectoraux, triceps',
  ['Allongé sous les poignées.', 'Poussez jusqu’aux bras tendus.', 'Revenez contrôlé.'],
  ['Rebond en bas', 'Fesses qui décollent'], 'Bonne transition avant la barre libre.', '3 × 10–12');
M('muscu', 'arnold', 'Développé Arnold', 'Épaules', 'Haltères + banc', 2, 'Épaules (avant et milieu), triceps',
  ['Assis, haltères devant le visage, paumes vers vous.', 'Poussez en tournant les paumes vers l’avant.', 'Redescendez en inversant la rotation.'],
  ['Cambrer le bas du dos', 'Rotation trop rapide'], 'Rotation fluide sur toute la montée.', '3 × 8–12');
M('muscu', 'dmh', 'Développé épaules haltères assis', 'Épaules', 'Haltères + banc', 1, 'Épaules, triceps',
  ['Assis dos calé, haltères à hauteur d’oreilles.', 'Poussez au-dessus de la tête sans cogner les haltères.', 'Redescendez à hauteur d’oreilles.'],
  ['Dos qui décolle', 'Descendre trop bas'], 'Gardez les avant-bras verticaux.', '4 × 8–10');
M('muscu', 'dmassis', 'Développé militaire assis barre', 'Épaules', 'Barre + banc', 2, 'Épaules, triceps',
  ['Assis, barre au niveau des clavicules.', 'Poussez verticalement en passant la tête sous la barre.', 'Redescendez aux clavicules.'],
  ['Cambrer', 'Barre trop en avant'], 'Gainez les abdos tout le long.', '4 × 6–10');
M('muscu', 'dmmachine', 'Développé épaules machine', 'Épaules', 'Machine', 1, 'Épaules, triceps',
  ['Assis, poignées à hauteur d’épaules.', 'Poussez jusqu’aux bras presque tendus.', 'Revenez lentement.'],
  ['Hausser les épaules', 'Décoller le dos'], 'Sûr pour pousser jusqu’à l’effort.', '3 × 10–12');
M('muscu', 'pushpress', 'Push press', 'Épaules', 'Barre', 3, 'Épaules, triceps, jambes',
  ['Barre sur les clavicules, pieds largeur de hanches.', 'Petite flexion des genoux puis impulsion des jambes.', 'Finissez la poussée avec les bras, barre au-dessus de la tête.'],
  ['Flexion trop profonde', 'Cambrer en fin de poussée'], 'Permet de manier plus lourd que le développé strict.', '5 × 3–5');
M('muscu', 'elevfront', 'Élévations frontales', 'Épaules', 'Haltères', 1, 'Épaules avant',
  ['Debout, haltères devant les cuisses.', 'Montez un bras tendu jusqu’à hauteur des yeux.', 'Redescendez lentement, alternez.'],
  ['Se balancer', 'Monter au-dessus de la tête'], 'Souvent inutile si vous faites déjà des développés.', '3 × 12');
M('muscu', 'elevpoulie', 'Élévations latérales à la poulie', 'Épaules', 'Poulie basse', 1, 'Épaules (milieu)',
  ['De profil à la poulie, poignée dans la main opposée.', 'Montez le bras sur le côté jusqu’à l’horizontale.', 'Redescendez lentement.'],
  ['Hausser l’épaule', 'Plier fortement le coude'], 'La poulie garde une tension constante, même en bas.', '3 × 12–15 par bras');
M('muscu', 'elev1bras', 'Élévation latérale un bras', 'Épaules', 'Haltère', 1, 'Épaules (milieu)',
  ['Une main sur un support, buste légèrement penché.', 'Montez l’haltère sur le côté, coude souple.', 'Redescendez en 2–3 s.'],
  ['Élan du buste', 'Petit doigt plus haut que le pouce'], 'Un bras à la fois = plus de concentration.', '3 × 12–15');
M('muscu', 'oiseau', 'Oiseau (arrière d’épaule) haltères', 'Épaules', 'Haltères + banc', 1, 'Arrière d’épaule, rhomboïdes',
  ['Buste penché, front posé sur un banc incliné.', 'Ouvrez les bras sur les côtés, coudes légèrement fléchis.', 'Redescendez lentement.'],
  ['Serrer les omoplates à fond', 'Charge trop lourde'], 'Pensez « écarter les mains », pas « serrer le dos ».', '3 × 15');
M('muscu', 'oiseaumachine', 'Oiseau machine (reverse pec deck)', 'Épaules', 'Machine', 1, 'Arrière d’épaule',
  ['Face à la machine, bras tendus devant.', 'Ouvrez les bras vers l’arrière.', 'Revenez lentement.'],
  ['Mouvement trop ample derrière', 'Hausser les épaules'], 'Indispensable pour l’équilibre des épaules.', '3 × 12–15');
M('muscu', 'oiseaupoulie', 'Oiseau à la poulie (croisé)', 'Épaules', 'Poulies', 2, 'Arrière d’épaule',
  ['Câbles croisés, bras tendus devant à hauteur d’épaule.', 'Écartez les bras vers l’arrière.', 'Revenez en croisant.'],
  ['Tirer avec le dos', 'Plier les coudes'], 'Tension constante sur l’arrière d’épaule.', '3 × 15');
M('muscu', 'rowmenton', 'Tirage menton (prise large)', 'Épaules', 'Barre', 2, 'Épaules (milieu), trapèzes',
  ['Prise plus large que les épaules.', 'Montez la barre jusqu’au bas de la poitrine, coudes en premier.', 'Redescendez lentement.'],
  ['Prise serrée et barre trop haute (épaules)', 'Élan'], 'Arrêtez à la poitrine pour protéger les épaules.', '3 × 10–12');
M('muscu', 'landmine', 'Développé landmine', 'Épaules', 'Barre + landmine', 1, 'Épaules, haut des pectoraux, gainage',
  ['Extrémité de la barre tenue à hauteur d’épaule.', 'Poussez en diagonale vers l’avant et le haut.', 'Redescendez contrôlé.'],
  ['Cambrer', 'Tourner le buste'], 'Excellent quand le développé au-dessus de la tête fait mal.', '3 × 8–10 par bras');
M('muscu', 'curlbarre', 'Curl barre', 'Bras', 'Barre', 1, 'Biceps',
  ['Debout, barre en supination, bras tendus.', 'Montez la barre en gardant les coudes fixes.', 'Redescendez lentement.'],
  ['Balancer le buste', 'Coudes qui avancent'], 'Contrôlez la descente : c’est là que ça travaille.', '3 × 8–12');
M('muscu', 'curlez', 'Curl barre EZ', 'Bras', 'Barre EZ', 1, 'Biceps, brachial',
  ['Prise sur les parties inclinées de la barre.', 'Montez jusqu’aux épaules sans bouger les coudes.', 'Redescendez en 2–3 s.'],
  ['Élan', 'Demi-amplitude'], 'Plus confortable pour les poignets que la barre droite.', '3 × 10–12');
M('muscu', 'curlpupitre', 'Curl pupitre', 'Bras', 'Pupitre + barre EZ', 1, 'Biceps (bas)',
  ['Bras posés sur le pupitre, aisselles au bord.', 'Montez la barre jusqu’à la contraction.', 'Redescendez sans tendre brutalement les bras.'],
  ['Laisser tomber la barre en bas', 'Décoller les coudes'], 'Ne verrouillez pas en bas : tendon du biceps fragile.', '3 × 10–12');
M('muscu', 'curlconc', 'Curl concentré', 'Bras', 'Haltère', 1, 'Biceps',
  ['Assis, coude calé à l’intérieur de la cuisse.', 'Montez l’haltère en tournant la paume vers vous.', 'Redescendez lentement.'],
  ['Bouger l’épaule', 'Charge trop lourde'], 'Serrez fort 1 s en haut.', '3 × 10–12 par bras');
M('muscu', 'curlincl', 'Curl incliné haltères', 'Bras', 'Haltères + banc incliné', 2, 'Biceps (longue portion)',
  ['Allongé sur un banc à 45°, bras pendants.', 'Montez les haltères sans avancer les coudes.', 'Redescendez jusqu’à l’étirement complet.'],
  ['Avancer les épaules', 'Charge trop lourde'], 'L’étirement maximal stimule beaucoup le biceps.', '3 × 8–12');
M('muscu', 'curlpoulie', 'Curl à la poulie', 'Bras', 'Poulie basse + barre', 1, 'Biceps',
  ['Face à la poulie, barre en supination.', 'Montez en gardant les coudes collés au corps.', 'Redescendez lentement.'],
  ['Se pencher en arrière', 'Coudes qui reculent'], 'Tension constante, idéal en fin de séance.', '3 × 12–15');
M('muscu', 'marteaucorde', 'Curl marteau à la corde', 'Bras', 'Poulie basse + corde', 1, 'Brachial, avant-bras',
  ['Corde en prise neutre, bras tendus.', 'Montez en gardant les pouces vers le haut.', 'Redescendez contrôlé.'],
  ['Élan', 'Coudes qui s’écartent'], 'Donne de l’épaisseur au bras.', '3 × 12');
M('muscu', 'curlinv', 'Curl inversé (pronation)', 'Bras', 'Barre ou barre EZ', 1, 'Avant-bras, brachial',
  ['Barre tenue paumes vers le bas.', 'Montez la barre en gardant les poignets droits.', 'Redescendez lentement.'],
  ['Poignets cassés', 'Charge trop lourde'], 'Renforce les avant-bras pour les tractions et la prise.', '3 × 12');
M('muscu', 'curlspider', 'Spider curl', 'Bras', 'Barre EZ ou haltères + banc incliné', 2, 'Biceps (contraction)',
  ['Allongé face contre un banc incliné, bras pendants.', 'Montez la charge jusqu’à la contraction maximale.', 'Redescendez lentement.'],
  ['Balancer', 'Amplitude écourtée'], 'Impossible de tricher : sensations garanties.', '3 × 10–12');
M('muscu', 'zottman', 'Curl Zottman', 'Bras', 'Haltères', 2, 'Biceps, avant-bras',
  ['Montez en supination comme un curl classique.', 'En haut, tournez les paumes vers le bas.', 'Redescendez lentement en pronation.'],
  ['Descente trop rapide', 'Coudes qui bougent'], 'Deux exercices en un : biceps à la montée, avant-bras à la descente.', '3 × 10');
M('muscu', 'curlmachine', 'Curl machine', 'Bras', 'Machine', 1, 'Biceps',
  ['Bras sur le pupitre, poignées en main.', 'Montez jusqu’à la contraction.', 'Redescendez sans relâcher.'],
  ['Décoller les coudes', 'Mouvement saccadé'], 'Pratique pour des séries dégressives.', '3 × 12');
M('muscu', 'barrefront', 'Barre au front (skull crusher)', 'Bras', 'Barre EZ + banc', 2, 'Triceps',
  ['Allongé, barre au-dessus du visage, bras tendus.', 'Pliez les coudes pour amener la barre vers le front.', 'Tendez les bras sans écarter les coudes.'],
  ['Coudes qui s’ouvrent', 'Charge trop lourde (coudes)'], 'Descendez la barre derrière la tête pour plus d’étirement.', '3 × 8–12');
M('muscu', 'extcorde', 'Extension triceps corde au-dessus de la tête', 'Bras', 'Poulie + corde', 1, 'Triceps (longue portion)',
  ['Dos à la poulie, corde derrière la tête.', 'Tendez les bras vers l’avant et le haut.', 'Revenez lentement jusqu’à l’étirement.'],
  ['Coudes qui s’écartent', 'Cambrer'], 'La position bras au-dessus de la tête étire le triceps : très efficace.', '3 × 10–15');
M('muscu', 'exth', 'Extension triceps haltère (nuque)', 'Bras', 'Haltère', 1, 'Triceps',
  ['Haltère tenu à deux mains au-dessus de la tête.', 'Descendez l’haltère derrière la nuque.', 'Tendez les bras en gardant les coudes serrés.'],
  ['Cambrer le dos', 'Coudes très écartés'], 'Assis avec dossier, c’est plus stable.', '3 × 10–12');
M('muscu', 'kickbackh', 'Kickback haltère', 'Bras', 'Haltère + banc', 1, 'Triceps',
  ['Buste penché, coude collé au corps à 90°.', 'Tendez le bras vers l’arrière.', 'Revenez lentement à 90°.'],
  ['Coude qui descend', 'Balancer l’haltère'], 'Charge légère, contraction de 1 s bras tendu.', '3 × 12–15');
M('muscu', 'pushdownbarre', 'Extension triceps poulie barre', 'Bras', 'Poulie haute + barre', 1, 'Triceps',
  ['Face à la poulie, coudes collés au corps.', 'Poussez la barre jusqu’aux bras tendus.', 'Remontez jusqu’aux avant-bras à l’horizontale.'],
  ['Coudes qui avancent', 'Pencher le buste sur la barre'], 'Seuls les avant-bras bougent.', '3 × 10–15');
M('muscu', 'pushdownv', 'Extension triceps poulie poignée V', 'Bras', 'Poulie haute + poignée V', 1, 'Triceps',
  ['Poignée en V, coudes au corps.', 'Poussez jusqu’à l’extension complète.', 'Remontez contrôlé.'],
  ['Épaules qui roulent vers l’avant', 'Élan'], 'Variez les poignées pour solliciter tout le triceps.', '3 × 12');
M('muscu', 'pushdowninv', 'Extension triceps poulie supination', 'Bras', 'Poulie haute + barre', 2, 'Triceps (portion interne)',
  ['Barre tenue paumes vers le haut.', 'Poussez vers le bas, coudes fixes.', 'Remontez lentement.'],
  ['Poignets cassés', 'Charge trop lourde'], 'Charge plus légère que la prise classique.', '3 × 12');
M('muscu', 'dipsbanc', 'Dips sur banc', 'Bras', 'Banc', 1, 'Triceps',
  ['Mains sur le bord d’un banc, jambes devant.', 'Descendez jusqu’aux coudes à 90°.', 'Remontez en poussant.'],
  ['Descendre trop bas', 'Hausser les épaules'], 'Pieds sur un 2e banc pour durcir.', '3 × 10–15');
M('muscu', 'dipstri', 'Dips buste droit (triceps)', 'Bras', 'Barres parallèles', 3, 'Triceps',
  ['Corps vertical, coudes près du corps.', 'Descendez jusqu’aux coudes à 90°.', 'Remontez en verrouillant les bras.'],
  ['Pencher le buste (pectoraux)', 'Descendre trop bas'], 'Gardez le corps droit pour cibler les triceps.', '3 × 8–12');
M('muscu', 'extmachine', 'Extension triceps machine', 'Bras', 'Machine', 1, 'Triceps',
  ['Assis, coudes posés sur l’appui.', 'Tendez les bras.', 'Revenez lentement.'],
  ['Décoller les coudes', 'Mouvement court'], 'Pratique pour finir les triceps en sécurité.', '3 × 12');
M('muscu', 'poignetsup', 'Flexion des poignets', 'Bras', 'Barre ou haltères', 1, 'Fléchisseurs de l’avant-bras',
  ['Avant-bras posés sur les cuisses, paumes vers le haut.', 'Enroulez la barre en pliant les poignets.', 'Redescendez en laissant rouler la barre dans les doigts.'],
  ['Soulever les avant-bras', 'Charge trop lourde'], 'Renforce la prise pour les tirages et le soulevé.', '3 × 15–20');
M('muscu', 'poignetpro', 'Extension des poignets', 'Bras', 'Barre ou haltères', 1, 'Extenseurs de l’avant-bras',
  ['Avant-bras sur les cuisses, paumes vers le bas.', 'Relevez le dos des mains.', 'Redescendez lentement.'],
  ['Charge trop lourde', 'Mouvement saccadé'], 'Prévient les douleurs au coude (épicondylite).', '3 × 15–20');
M('muscu', 'squatfront', 'Squat avant (front squat)', 'Jambes', 'Barre + rack', 3, 'Quadriceps, fessiers, gainage',
  ['Barre sur l’avant des épaules, coudes hauts.', 'Descendez buste droit, genoux vers l’avant.', 'Remontez en gardant les coudes hauts.'],
  ['Coudes qui tombent', 'Talons qui décollent'], 'Buste plus droit qu’au squat classique : moins de contrainte au dos.', '4 × 5–8');
M('muscu', 'hacksquat', 'Hack squat', 'Jambes', 'Machine', 1, 'Quadriceps, fessiers',
  ['Dos contre le dossier, pieds largeur d’épaules.', 'Descendez jusqu’aux cuisses parallèles.', 'Poussez sans verrouiller les genoux.'],
  ['Talons qui décollent', 'Amplitude courte'], 'Pieds bas = plus de quadriceps ; pieds hauts = plus de fessiers.', '4 × 8–12');
M('muscu', 'squatsmith', 'Squat Smith machine', 'Jambes', 'Smith machine', 1, 'Quadriceps, fessiers',
  ['Barre sur les trapèzes, pieds légèrement devant.', 'Descendez en contrôlant.', 'Poussez dans les talons.'],
  ['Pieds trop en arrière (genoux)', 'Oublier les sécurités'], 'Utile pour apprendre la descente sans peur de chuter.', '4 × 8–10');
M('muscu', 'squatbox', 'Box squat', 'Jambes', 'Barre + box', 2, 'Fessiers, ischios, quadriceps',
  ['Box derrière vous, à hauteur de genoux.', 'Asseyez-vous sur la box en reculant les hanches.', 'Repoussez sans rebondir.'],
  ['Se laisser tomber sur la box', 'Relâcher le gainage assis'], 'Apprend à pousser avec les hanches.', '4 × 5');
M('muscu', 'squath', 'Squat haltères', 'Jambes', 'Haltères', 1, 'Quadriceps, fessiers',
  ['Haltères le long du corps, pieds largeur d’épaules.', 'Descendez dos droit.', 'Remontez en poussant le sol.'],
  ['Dos rond', 'Genoux qui rentrent'], 'Facile à installer à la maison.', '3 × 10–12');
M('muscu', 'fentesmarchees', 'Fentes marchées', 'Jambes', 'Barre ou haltères', 2, 'Quadriceps, fessiers',
  ['Faites un grand pas, genou arrière près du sol.', 'Poussez sur la jambe avant pour avancer l’autre jambe.', 'Enchaînez en marchant.'],
  ['Pas trop court', 'Buste qui penche'], 'Excellent pour les fessiers et l’équilibre.', '3 × 10 pas par jambe');
M('muscu', 'fentesarr', 'Fentes arrière', 'Jambes', 'Haltères', 1, 'Fessiers, quadriceps',
  ['Debout, haltères en main.', 'Reculez une jambe et descendez le genou vers le sol.', 'Revenez en poussant sur le talon avant.'],
  ['Genou avant qui dépasse beaucoup', 'Perte d’équilibre'], 'Plus douce pour les genoux que les fentes avant.', '3 × 10 par jambe');
M('muscu', 'splitsquat', 'Split squat haltères', 'Jambes', 'Haltères', 1, 'Quadriceps, fessiers',
  ['Position fente fixe, haltères en main.', 'Descendez verticalement.', 'Remontez sans bouger les pieds.'],
  ['Pieds alignés (instable)', 'Buste penché'], 'Étape avant la fente bulgare.', '3 × 10 par jambe');
M('muscu', 'legext', 'Leg extension', 'Jambes', 'Machine', 1, 'Quadriceps',
  ['Assis, genoux alignés avec l’axe de la machine.', 'Tendez les jambes.', 'Redescendez en 2–3 s.'],
  ['Élan', 'Décoller les fesses'], 'Tenez 1 s jambes tendues.', '3 × 12–15');
M('muscu', 'legext1', 'Leg extension une jambe', 'Jambes', 'Machine', 1, 'Quadriceps',
  ['Une seule jambe sous le boudin.', 'Tendez la jambe.', 'Redescendez lentement.'],
  ['Charge trop lourde', 'Mouvement rapide'], 'Rééquilibre une jambe plus faible.', '3 × 12 par jambe');
M('muscu', 'legcurlassis', 'Leg curl assis', 'Jambes', 'Machine', 1, 'Ischios',
  ['Assis, boudin au-dessus des chevilles.', 'Pliez les genoux en ramenant les talons sous le siège.', 'Revenez lentement.'],
  ['Décoller les cuisses', 'Amplitude courte'], 'Version assise = plus d’étirement des ischios.', '3 × 10–12');
M('muscu', 'molletsassis', 'Mollets assis', 'Jambes', 'Machine', 1, 'Soléaire (mollet profond)',
  ['Assis, genoux sous l’appui, avant des pieds sur la marche.', 'Montez sur la pointe des pieds.', 'Descendez jusqu’à l’étirement.'],
  ['Rebond en bas', 'Amplitude courte'], 'Pause de 2 s en bas pour vraiment travailler.', '4 × 12–15');
M('muscu', 'molletspresse', 'Mollets à la presse', 'Jambes', 'Presse à cuisses', 1, 'Mollets',
  ['Avant des pieds sur le bas du plateau, jambes tendues.', 'Poussez avec les orteils.', 'Revenez jusqu’à l’étirement.'],
  ['Plier les genoux', 'Pieds qui glissent'], 'Gardez les sécurités à portée de main.', '4 × 12–15');
M('muscu', 'adducteurs', 'Adducteurs machine', 'Jambes', 'Machine', 1, 'Adducteurs (intérieur des cuisses)',
  ['Assis, jambes écartées contre les appuis.', 'Resserrez les jambes.', 'Revenez lentement.'],
  ['Mouvement brusque', 'Charge trop lourde'], 'Prévient les blessures à l’aine (football, sports de combat).', '3 × 15');
M('muscu', 'abducteurs', 'Abducteurs machine', 'Jambes', 'Machine', 1, 'Moyen fessier',
  ['Assis, jambes serrées contre les appuis.', 'Écartez les jambes.', 'Revenez lentement.'],
  ['Se pencher en arrière', 'Élan'], 'Buste penché en avant = plus de fessiers.', '3 × 15');
M('muscu', 'stepup', 'Montées sur banc (step-up)', 'Jambes', 'Banc + haltères', 1, 'Quadriceps, fessiers',
  ['Pied entier posé sur le banc.', 'Montez en poussant sur la jambe du haut.', 'Redescendez lentement.'],
  ['Pousser avec le pied du bas', 'Banc trop haut'], 'Fonctionnel : comme monter des escaliers.', '3 × 10 par jambe');
M('muscu', 'pontbarre', 'Pont fessier barre', 'Chaîne postérieure', 'Barre', 1, 'Fessiers',
  ['Allongé au sol, barre sur les hanches (avec mousse).', 'Poussez les hanches vers le haut.', 'Tenez 1 s en serrant les fessiers.'],
  ['Cambrer', 'Pousser avec les lombaires'], 'Plus simple à installer que le hip thrust.', '3 × 10–15');
M('muscu', 'kickbackfess', 'Kickback fessier', 'Chaîne postérieure', 'Poulie ou poids du corps', 1, 'Fessiers',
  ['À quatre pattes ou debout à la poulie.', 'Poussez la jambe vers l’arrière.', 'Revenez sans cambrer.'],
  ['Cambrer le dos', 'Tourner le bassin'], 'Le mouvement part de la hanche, pas du dos.', '3 × 15 par jambe');
M('muscu', 'presseserree', 'Presse pieds serrés', 'Jambes', 'Presse à cuisses', 1, 'Quadriceps',
  ['Pieds rapprochés au milieu du plateau.', 'Descendez jusqu’à 90°.', 'Poussez sans verrouiller.'],
  ['Bas du dos qui décolle', 'Genoux verrouillés'], 'Cible davantage les quadriceps.', '3 × 10–12');
M('muscu', 'machinesquat', 'Pendulum / squat machine', 'Jambes', 'Machine', 1, 'Quadriceps, fessiers',
  ['Épaules sous les appuis, pieds largeur d’épaules.', 'Descendez profondément.', 'Remontez en poussant le sol.'],
  ['Amplitude courte', 'Talons qui décollent'], 'Permet d’aller à l’échec en sécurité.', '3 × 10–12');
M('muscu', 'crunch', 'Crunch', 'Abdos / gainage', 'Aucun', 1, 'Grand droit de l’abdomen',
  ['Allongé, genoux pliés, mains près des tempes.', 'Enroulez le haut du dos en rapprochant côtes et bassin.', 'Redescendez lentement.'],
  ['Tirer sur la nuque', 'Monter trop haut (élan)'], 'Expirez en montant.', '3 × 15–20');
M('muscu', 'crunchpoulie', 'Crunch à la poulie', 'Abdos / gainage', 'Poulie haute + corde', 2, 'Grand droit de l’abdomen',
  ['À genoux, corde près des tempes.', 'Enroulez le buste vers le bas, coudes vers les genoux.', 'Revenez lentement.'],
  ['Tirer avec les bras', 'S’asseoir sur les talons'], 'Les abdos se travaillent aussi avec de la charge.', '3 × 12–15');
M('muscu', 'crunchdecl', 'Crunch décliné', 'Abdos / gainage', 'Banc décliné', 2, 'Grand droit de l’abdomen',
  ['Pieds calés sur un banc décliné.', 'Enroulez le buste vers les genoux.', 'Redescendez contrôlé.'],
  ['Élan', 'Dos qui claque sur le banc'], 'Ajoutez un disque contre la poitrine pour progresser.', '3 × 12–15');
M('muscu', 'crunchmachine', 'Crunch machine', 'Abdos / gainage', 'Machine', 1, 'Grand droit de l’abdomen',
  ['Assis, poignées en main.', 'Enroulez le buste vers l’avant.', 'Revenez lentement.'],
  ['Tirer avec les bras', 'Charge trop lourde'], 'Facile pour mesurer sa progression.', '3 × 15');
M('muscu', 'relevesusp', 'Relevés de jambes suspendu', 'Abdos / gainage', 'Barre fixe', 3, 'Abdominaux bas, fléchisseurs de hanche',
  ['Suspendu à la barre, corps immobile.', 'Montez les jambes tendues jusqu’à l’horizontale (ou plus).', 'Redescendez sans balancer.'],
  ['Balancer', 'Cambrer en bas'], 'Genoux pliés pour débuter.', '3 × 8–12');
M('muscu', 'relevegenoux', 'Relevés de genoux (chaise romaine)', 'Abdos / gainage', 'Chaise romaine', 1, 'Abdominaux bas',
  ['Avant-bras sur les appuis, dos contre le dossier.', 'Montez les genoux vers la poitrine en enroulant le bassin.', 'Redescendez lentement.'],
  ['Balancer les jambes', 'Ne pas enrouler le bassin'], 'Pensez « bassin vers le nombril ».', '3 × 12–15');
M('muscu', 'roue', 'Roue abdominale', 'Abdos / gainage', 'Roue abdominale', 2, 'Abdominaux, gainage profond',
  ['À genoux, mains sur la roue.', 'Roulez vers l’avant en gardant le dos plat.', 'Revenez en contractant les abdos.'],
  ['Creuser le bas du dos', 'Aller trop loin trop tôt'], 'Allez seulement jusqu’où le dos reste plat.', '3 × 8–12');
M('muscu', 'velocrunch', 'Crunch vélo', 'Abdos / gainage', 'Aucun', 1, 'Obliques, grand droit',
  ['Allongé, mains près des tempes, jambes levées.', 'Amenez un coude vers le genou opposé en tendant l’autre jambe.', 'Alternez lentement.'],
  ['Tirer sur la nuque', 'Aller trop vite'], 'Lenteur = efficacité.', '3 × 20');
M('muscu', 'woodchop', 'Bûcheron à la poulie', 'Abdos / gainage', 'Poulie', 1, 'Obliques, gainage rotatif',
  ['De profil, poignée en haut à deux mains.', 'Tirez en diagonale vers la hanche opposée en pivotant sur les pieds.', 'Revenez lentement.'],
  ['Tirer avec les bras', 'Arrondir le dos'], 'Utile pour tous les sports de lancer et de frappe.', '3 × 12 par côté');
M('muscu', 'legpullin', 'Rentrés de genoux assis', 'Abdos / gainage', 'Aucun', 1, 'Abdominaux bas',
  ['Assis, mains derrière vous, jambes tendues décollées.', 'Ramenez les genoux vers la poitrine.', 'Retendez les jambes sans les poser.'],
  ['Dos rond', 'Poser les pieds'], 'Simple et efficace à la maison.', '3 × 15');
M('muscu', 'obliquecrunch', 'Crunch poulie avec rotation', 'Abdos / gainage', 'Poulie haute + corde', 2, 'Obliques, grand droit',
  ['À genoux face à la poulie, corde près des tempes.', 'Enroulez en amenant un coude vers le genou opposé.', 'Revenez et alternez.'],
  ['Tirer avec les bras', 'Mouvement brusque'], 'Rotation contrôlée.', '3 × 10 par côté');
M('muscu', 'powerclean', 'Épaulé (power clean)', 'Puissance', 'Barre', 3, 'Corps entier, fessiers, trapèzes',
  ['Barre au sol, position de soulevé de terre.', 'Tirez puis extension explosive des hanches.', 'Réceptionnez la barre sur les épaules en demi-squat, coudes hauts.'],
  ['Tirer avec les bras trop tôt', 'Réception bras tendus'], 'Apprenez avec un coach ou une barre vide.', '5 × 2–3');
M('muscu', 'hangclean', 'Épaulé depuis les cuisses (hang clean)', 'Puissance', 'Barre', 3, 'Corps entier',
  ['Barre au niveau des cuisses, dos plat.', 'Extension explosive des hanches et haussement d’épaules.', 'Réceptionnez sur les épaules.'],
  ['Pas d’extension complète', 'Barre loin du corps'], 'Plus simple à apprendre que depuis le sol.', '5 × 3');
M('muscu', 'epauljete', 'Épaulé-jeté', 'Puissance', 'Barre', 3, 'Corps entier',
  ['Épaulez la barre sur les épaules.', 'Petite flexion puis impulsion des jambes.', 'Réceptionnez bras tendus en fente avant.'],
  ['Pousser avec les bras uniquement', 'Fente trop courte'], 'Discipline olympique : à apprendre progressivement.', '5 × 1–2');
M('muscu', 'arrache', 'Arraché', 'Puissance', 'Barre', 3, 'Corps entier',
  ['Prise très large, barre au sol.', 'Extension explosive des hanches.', 'Passez sous la barre et réceptionnez bras tendus en squat.'],
  ['Barre qui s’éloigne', 'Bras pliés en réception'], 'Le mouvement le plus technique : commencez au bâton.', '5 × 1–2');
M('muscu', 'kbclean', 'Épaulé kettlebell', 'Puissance', 'Kettlebell', 2, 'Fessiers, dos, épaules',
  ['Kettlebell entre les pieds.', 'Extension des hanches et tirage proche du corps.', 'Réceptionnez en position rack, coudes près du corps.'],
  ['La kettlebell tape l’avant-bras', 'Tirer avec les bras'], 'Laissez la kettlebell tourner autour de la main.', '4 × 6–8');
M('muscu', 'kbwindmill', 'Moulin kettlebell', 'Puissance', 'Kettlebell', 2, 'Obliques, épaules, ischios',
  ['Kettlebell au-dessus de la tête, bras tendu.', 'Penchez-vous sur le côté en regardant la kettlebell.', 'Revenez en gardant le bras vertical.'],
  ['Bras qui penche', 'Plier la jambe arrière'], 'Excellent pour la mobilité et la stabilité de l’épaule.', '3 × 5 par côté');
M('muscu', 'traineau', 'Poussée de traîneau', 'Puissance', 'Traîneau', 1, 'Quadriceps, fessiers, cardio',
  ['Mains sur les poignées, corps incliné.', 'Poussez avec des pas courts et puissants.', 'Gardez le dos plat.'],
  ['Dos rond', 'Pas trop longs'], 'Très peu traumatisant pour les articulations.', '6 × 20 m');
M('muscu', 'pneu', 'Retournement de pneu', 'Puissance', 'Pneu', 3, 'Corps entier',
  ['Mains sous le pneu, hanches basses.', 'Poussez avec les jambes en soulevant le pneu.', 'Basculez-le en poussant avec les bras.'],
  ['Tirer avec le dos rond', 'Bras tendus sous le pneu (biceps)'], 'Comme un soulevé de terre : ce sont les jambes qui poussent.', '5 × 3');
M('muscu', 'pompeiso', 'Pompe isométrique (tenue basse)', 'Pectoraux', 'Aucun', 2, 'Pectoraux, triceps, gainage',
  ['Position de pompe, descendez à 3–5 cm du sol.', 'Tenez la position immobile, corps gainé, coudes à 45°.', 'Remontez seulement à la fin du temps.'],
  ['Bassin qui s’affaisse', 'Bloquer la respiration'], 'Renforce le point le plus dur de la pompe (le bas).', '4 × 10–30 s');
M('muscu', 'pompeneg', 'Pompes négatives (descente 5 s)', 'Pectoraux', 'Aucun', 1, 'Pectoraux, triceps',
  ['Partez bras tendus, corps gainé.', 'Descendez en 5 secondes jusqu’au sol.', 'Reposez les genoux pour remonter, puis recommencez.'],
  ['Descente trop rapide', 'Coudes à 90°'], 'La phase de descente construit la force même si vous ne pouvez pas encore remonter.', '4 × 4–6');
M('muscu', 'pompeleste', 'Pompes lestées', 'Pectoraux', 'Sac à dos chargé ou disque', 3, 'Pectoraux, triceps, épaules avant',
  ['Sac à dos chargé bien serré (ou disque sur le haut du dos tenu par un partenaire).', 'Pompes complètes, corps gainé.', 'Notez la charge ajoutée dans la colonne kg.'],
  ['Dos creusé par la charge', 'Amplitude réduite'], 'À partir de 25–30 pompes propres : ajoutez 5 à 10 % de votre poids.', '4 × 6–12');
M('muscu', 'traciso', 'Tenue menton au-dessus de la barre', 'Dos', 'Barre fixe', 1, 'Grand dorsal, biceps, avant-bras',
  ['Montez au-dessus de la barre (avec un saut ou une chaise).', 'Tenez le menton au-dessus de la barre, coudes serrés.', 'Descendez lentement à la fin du temps.'],
  ['Laisser tomber les épaules', 'Jambes qui gigotent'], 'Isométrie au point haut : idéal tant que vous faites moins de 3 tractions.', '4 × 10–30 s');
M('muscu', 'tracleste', 'Tractions lestées', 'Dos', 'Barre fixe + ceinture de lest ou sac', 3, 'Grand dorsal, biceps',
  ['Ajoutez la charge (ceinture, sac à dos, haltère entre les pieds).', 'Tractions strictes, menton au-dessus de la barre.', 'Notez la charge dans la colonne kg.'],
  ['Kipping', 'Demi-amplitude'], 'À partir de 10–12 tractions strictes : commencez avec 5 % de votre poids.', '5 × 3–6');
M('muscu', 'tracdemi', 'Tractions partielles hautes', 'Dos', 'Barre fixe', 1, 'Grand dorsal, biceps',
  ['Partez bras à moitié pliés, menton à hauteur des mains.', 'Montez jusqu’au menton au-dessus de la barre.', 'Redescendez à mi-hauteur seulement.'],
  ['Rebondir', 'Élan des jambes'], 'Construit la force du haut du mouvement, étape vers la traction complète.', '4 × 5–8');
Object.assign(IMG, {"tracsup": ["webp", 2], "tracneutre": ["webp", 2], "traclarge": ["webp", 2], "tracscap": ["webp", 2], "tracassist": ["webp", 2], "muscleup": ["webp", 2], "cordeclimb": ["webp", 2], "tirageserre": ["webp", 2], "tiragesup": ["webp", 2], "tirageV": ["webp", 2], "tirage1bras": ["webp", 2], "pulldownbt": ["webp", 2], "pullover": ["webp", 2], "tirhoriz": ["webp", 2], "tirhoriz1": ["webp", 2], "rowT": ["webp", 2], "rowTcouche": ["webp", 2], "row2h": ["webp", 2], "rowsup": ["webp", 2], "rowincl": ["webp", 2], "rowmachine": ["webp", 2], "shrugb": ["webp", 2], "shrugh": ["webp", 2], "hyperext": ["webp", 2], "goodmorning": ["webp", 2], "sdtsumo": ["webp", 2], "sdtjt": ["webp", 2], "sdtrh": ["webp", 2], "sdt1j": ["webp", 2], "sdthex": ["webp", 2], "rackpull": ["webp", 2], "pullthrough": ["webp", 2], "revhyper": ["webp", 2], "dcincl": ["webp", 2], "dcdecl": ["webp", 2], "dch": ["webp", 2], "dcserre": ["webp", 2], "dcneutre": ["webp", 2], "dcsol": ["webp", 2], "ecarteh": ["webp", 2], "ecarteincl": ["webp", 2], "pecdeck": ["webp", 2], "crossbas": ["webp", 2], "dcmachine": ["webp", 2], "dcsmith": ["webp", 2], "dipsmachine": ["webp", 2], "svend": ["webp", 2], "dcspot": ["webp", 2], "arnold": ["webp", 2], "dmh": ["webp", 2], "dmassis": ["webp", 2], "dmmachine": ["webp", 2], "pushpress": ["webp", 2], "elevfront": ["webp", 2], "elevpoulie": ["webp", 2], "elev1bras": ["webp", 2], "oiseau": ["webp", 2], "oiseaumachine": ["webp", 2], "oiseaupoulie": ["webp", 2], "rowmenton": ["webp", 2], "landmine": ["webp", 2], "curlbarre": ["webp", 2], "curlez": ["webp", 2], "curlpupitre": ["webp", 2], "curlconc": ["webp", 2], "curlincl": ["webp", 2], "curlpoulie": ["webp", 2], "marteaucorde": ["webp", 2], "curlinv": ["webp", 2], "curlspider": ["webp", 2], "zottman": ["webp", 2], "curlmachine": ["webp", 2], "barrefront": ["webp", 2], "extcorde": ["webp", 2], "exth": ["webp", 2], "kickbackh": ["webp", 2], "pushdownbarre": ["webp", 2], "pushdownv": ["webp", 2], "pushdowninv": ["webp", 2], "dipsbanc": ["webp", 2], "dipstri": ["webp", 2], "extmachine": ["webp", 2], "poignetsup": ["webp", 2], "poignetpro": ["webp", 2], "squatfront": ["webp", 2], "hacksquat": ["webp", 2], "squatsmith": ["webp", 2], "squatbox": ["webp", 2], "squath": ["webp", 2], "fentesmarchees": ["webp", 2], "fentesarr": ["webp", 2], "splitsquat": ["webp", 2], "legext": ["webp", 2], "legext1": ["webp", 2], "legcurlassis": ["webp", 2], "molletsassis": ["webp", 2], "molletspresse": ["webp", 2], "adducteurs": ["webp", 2], "abducteurs": ["webp", 2], "stepup": ["webp", 2], "pontbarre": ["webp", 2], "kickbackfess": ["webp", 2], "presseserree": ["webp", 2], "machinesquat": ["webp", 2], "crunch": ["webp", 2], "crunchpoulie": ["webp", 2], "crunchdecl": ["webp", 2], "crunchmachine": ["webp", 2], "relevesusp": ["webp", 2], "relevegenoux": ["webp", 2], "roue": ["webp", 2], "velocrunch": ["webp", 2], "woodchop": ["webp", 2], "legpullin": ["webp", 2], "obliquecrunch": ["webp", 2], "powerclean": ["webp", 2], "hangclean": ["webp", 2], "epauljete": ["webp", 2], "arrache": ["webp", 2], "kbclean": ["webp", 2], "kbwindmill": ["webp", 2], "traineau": ["webp", 2], "pneu": ["webp", 2], "pompeiso": ["webp", 2], "pompeneg": ["webp", 2], "pompeleste": ["webp", 2], "traciso": ["webp", 2], "tracleste": ["webp", 2], "tracdemi": ["webp", 2]});

// ===================== RENFORCEMENT : ÉLASTIQUES, GAINAGE, PRÉVENTION =====================
M('muscu', 'bandpa', 'Écartés à l’élastique (pull-apart)', 'Élastiques', 'Élastique', 1, 'Arrière d’épaule, haut du dos',
  ['Bras tendus devant à hauteur d’épaules, élastique en main.', 'Écartez les bras jusqu’à toucher la poitrine avec l’élastique, omoplates serrées.', 'Revenez lentement sans laisser claquer l’élastique.'],
  ['Hausser les épaules', 'Cambrer le dos'], 'Le meilleur exercice pour compenser les épaules qui s’enroulent.', '3 × 15–20');
M('muscu', 'rotext', 'Rotation externe d’épaule à l’élastique', 'Élastiques', 'Élastique', 1, 'Coiffe des rotateurs (infra-épineux)',
  ['Élastique attaché à hauteur du coude, coude collé au corps à 90°.', 'Tournez l’avant-bras vers l’extérieur sans décoller le coude.', 'Revenez lentement en 2–3 s.'],
  ['Coude qui s’écarte', 'Élastique trop dur'], 'Charge légère, sensation de brûlure mais jamais de douleur. Idéal après la pratique (tennis, padel, hand, volley).', '3 × 12–15 par bras');
M('muscu', 'ytw', 'Y-T-W à l’élastique', 'Élastiques', 'Élastique', 1, 'Trapèzes moyens et inférieurs, omoplates',
  ['Bras tendus au-dessus de la tête en Y, élastique tendu.', 'Ouvrez en T à hauteur d’épaules, puis ramenez les coudes en W.', 'Serrez les omoplates vers le bas à chaque position.'],
  ['Cambrer le bas du dos', 'Monter les épaules aux oreilles'], 'Parfait en échauffement d’épaules.', '3 × 8 cycles');
M('muscu', 'oiseauel', 'Oiseau à l’élastique', 'Élastiques', 'Élastique', 1, 'Arrière d’épaule, rhomboïdes',
  ['Buste penché, élastique sous les pieds.', 'Ouvrez les bras sur les côtés, coudes légèrement fléchis.', 'Revenez lentement.'],
  ['Dos rond', 'Élan'], 'Gardez la nuque dans l’alignement.', '3 × 15');
M('muscu', 'monster', 'Marche latérale avec élastique', 'Élastiques', 'Mini-bande', 1, 'Moyen fessier, stabilité du genou',
  ['Mini-bande au-dessus des genoux ou aux chevilles, demi-squat.', 'Faites des pas latéraux en gardant l’élastique tendu.', 'Genoux poussés vers l’extérieur tout le long.'],
  ['Genoux qui rentrent', 'Se redresser'], 'Protège les genoux des sports d’appuis (foot, ski, basket).', '3 × 10 pas de chaque côté');
M('muscu', 'clam', 'Ouverture de hanche (clamshell)', 'Élastiques', 'Mini-bande', 1, 'Moyen fessier, rotateurs de hanche',
  ['Allongé sur le côté, genoux fléchis, mini-bande au-dessus des genoux.', 'Ouvrez le genou du dessus sans bouger le bassin.', 'Revenez lentement.'],
  ['Bassin qui bascule en arrière', 'Mouvement trop rapide'], 'Main sur la hanche pour vérifier qu’elle ne bouge pas.', '3 × 15 par côté');
M('muscu', 'pallof', 'Pallof press (anti-rotation)', 'Élastiques', 'Élastique ou poulie', 2, 'Gainage, obliques',
  ['De profil par rapport à l’ancrage, élastique tenu contre la poitrine.', 'Poussez les bras tendus devant vous sans laisser le buste tourner.', 'Tenez 2 s puis ramenez.'],
  ['Laisser le buste pivoter', 'Pieds trop serrés'], 'Gainage « anti-rotation » : essentiel pour les sports de rotation (golf, tennis, boxe).', '3 × 10 par côté');
M('muscu', 'kickback', 'Extension de hanche (kickback)', 'Élastiques', 'Élastique ou poulie', 1, 'Grand fessier',
  ['À quatre pattes ou debout, élastique autour du pied.', 'Poussez la jambe vers l’arrière en serrant le fessier.', 'Revenez sans cambrer.'],
  ['Cambrer le bas du dos', 'Balancer la jambe'], 'Ventre rentré pendant tout le mouvement.', '3 × 15 par jambe');
M('muscu', 'deadbug', 'Dead bug', 'Abdos / gainage', 'Tapis', 1, 'Abdominaux profonds',
  ['Sur le dos, bras vers le plafond, genoux à 90° au-dessus des hanches.', 'Allongez bras et jambe opposés en gardant le bas du dos plaqué.', 'Revenez et changez de côté.'],
  ['Dos qui se décolle', 'Aller trop vite'], 'Expirez longuement en allongeant les membres.', '3 × 8 par côté');
M('muscu', 'birddog', 'Bird dog', 'Abdos / gainage', 'Tapis', 1, 'Lombaires, fessiers, gainage',
  ['À quatre pattes, dos plat.', 'Tendez le bras et la jambe opposés à l’horizontale.', 'Tenez 2 s sans bouger le bassin, puis changez.'],
  ['Bassin qui tourne', 'Lever la jambe trop haut'], 'Imaginez un verre d’eau posé sur le bas du dos.', '3 × 8 par côté');
M('muscu', 'hollow', 'Hollow body (position creuse)', 'Abdos / gainage', 'Tapis', 2, 'Abdominaux',
  ['Sur le dos, bas du dos plaqué au sol.', 'Décollez épaules et jambes tendues, bras au-dessus de la tête.', 'Tenez la position en respirant.'],
  ['Dos qui se cambre', 'Jambes trop basses'], 'Trop dur ? Pliez les genoux ou gardez les bras le long du corps.', '3 × 20–40 s');
M('muscu', 'shtaps', 'Planche avec toucher d’épaule', 'Abdos / gainage', 'Tapis', 2, 'Gainage, dentelé, épaules',
  ['Position de pompe bras tendus, pieds écartés.', 'Touchez l’épaule opposée avec une main sans que le bassin bouge.', 'Alternez lentement.'],
  ['Bassin qui se balance', 'Fesses hautes'], 'Plus les pieds sont serrés, plus c’est difficile.', '3 × 20 touches');
M('muscu', 'superman', 'Superman', 'Abdos / gainage', 'Tapis', 1, 'Lombaires, fessiers',
  ['Allongé sur le ventre, bras devant.', 'Décollez bras et jambes quelques centimètres.', 'Tenez 3 s, redescendez.'],
  ['Relever la tête', 'Monter trop haut'], 'Regard vers le sol, nuque longue.', '3 × 10');
M('muscu', 'russian', 'Russian twist', 'Abdos / gainage', 'Poids léger (facultatif)', 2, 'Obliques',
  ['Assis, buste incliné en arrière, pieds au sol ou décollés.', 'Tournez les épaules d’un côté à l’autre.', 'Gardez le dos droit.'],
  ['Dos rond', 'Bouger seulement les bras'], 'C’est la poitrine qui tourne, pas seulement les mains.', '3 × 20');
M('muscu', 'copenhague', 'Gainage Copenhague (adducteurs)', 'Prévention', 'Banc', 3, 'Adducteurs, obliques',
  ['Gainage latéral, jambe du dessus posée sur un banc (genou pour débuter, cheville pour progresser).', 'Montez le bassin jusqu’à l’alignement.', 'Redescendez lentement.'],
  ['Bassin qui tombe', 'Douleur à l’aine (arrêtez)'], 'Ajouté au FIFA 11+, il renforce nettement les adducteurs des footballeurs.', '3 × 5–10 par côté');
M('muscu', 'nordic', 'Nordic hamstring', 'Prévention', 'Partenaire ou cale-pieds', 3, 'Ischio-jambiers (excentrique)',
  ['À genoux sur un coussin, chevilles tenues par un partenaire.', 'Descendez le buste vers l’avant le plus lentement possible, corps droit.', 'Rattrapez-vous avec les mains, remontez en poussant.'],
  ['Plier les hanches', 'Descente trop rapide'], 'L’exercice le plus étudié contre les blessures aux ischios. Commencez à 3–5 répétitions.', '2–3 × 3–8');
M('muscu', 'equilibre', 'Équilibre sur une jambe', 'Prévention', 'Aucun (coussin pour progresser)', 1, 'Chevilles, proprioception',
  ['Debout sur une jambe, genou légèrement fléchi.', 'Tenez 30 s sans poser l’autre pied.', 'Progression : yeux fermés, sur coussin, en lançant une balle.'],
  ['Genou verrouillé', 'Regarder ses pieds'], '5 à 15 minutes, 2 à 3 fois par semaine, réduit les entorses de cheville.', '3 × 30 s par jambe');
M('muscu', 'stepdown', 'Descente de marche (excentrique)', 'Prévention', 'Marche ou box', 2, 'Quadriceps (excentrique), stabilité du genou',
  ['Debout sur une marche, sur une jambe.', 'Descendez l’autre talon vers le sol en 3–4 s, genou dans l’axe du pied.', 'Effleurez le sol et remontez.'],
  ['Genou qui rentre', 'Descente trop rapide'], 'Prépare les cuisses aux descentes (trail, rando, ski).', '3 × 8 par jambe');
M('muscu', 'chaise', 'Chaise au mur', 'Prévention', 'Mur', 1, 'Quadriceps (isométrie)',
  ['Dos contre le mur, cuisses parallèles au sol, genoux au-dessus des chevilles.', 'Tenez la position en respirant.', 'Relevez-vous en glissant le long du mur.'],
  ['Genoux devant les orteils', 'Mains sur les cuisses'], 'Progressez jusqu’à 90–120 s, la durée d’une descente à ski.', '3 × 45–120 s');
M('muscu', 'molletexc', 'Mollet excentrique unipodal', 'Prévention', 'Marche', 2, 'Mollets, tendon d’Achille',
  ['Montez sur la pointe avec les deux pieds.', 'Retirez un pied et descendez sur une jambe en 3 s, talon sous la marche.', 'Remontez à deux pieds.'],
  ['Descendre trop vite', 'Genou verrouillé'], 'Protège le tendon d’Achille des coureurs.', '3 × 12 par jambe');
M('muscu', 'medrot', 'Lancer rotatif de médecine-ball', 'Puissance', 'Médecine-ball + mur', 2, 'Obliques, hanches, puissance',
  ['De profil face à un mur, ballon à hauteur de hanche.', 'Pivotez en poussant avec la jambe arrière et lancez fort contre le mur.', 'Rattrapez et recommencez.'],
  ['Lancer avec les bras', 'Pieds immobiles'], 'Le mouvement part des jambes et des hanches : idéal pour la frappe (boxe, tennis, golf).', '4 × 6 par côté');
M('muscu', 'cou', 'Renforcement isométrique du cou', 'Prévention', 'Mains', 1, 'Muscles du cou',
  ['Assis, tête droite, main sur le front.', 'Poussez la tête contre la main sans bouger, 5–8 s.', 'Répétez à l’arrière et sur les deux côtés.'],
  ['Pousser trop fort d’un coup', 'Bloquer la respiration'], 'Montez progressivement la force. Utile en rugby et sports de combat.', '3 × 4 directions × 8 s');
M('muscu', 'poignet', 'Renforcement des avant-bras', 'Prévention', 'Haltère léger', 1, 'Fléchisseurs et extenseurs du poignet',
  ['Avant-bras posé sur la cuisse, poignet dans le vide.', 'Montez et descendez le poignet lentement, paume vers le bas puis vers le haut.', 'Charge légère, mouvement complet.'],
  ['Charge trop lourde', 'Bouger l’avant-bras'], 'Prévient le « tennis elbow » et renforce la tenue (raquette, escalade, tir).', '3 × 15 par sens');
M('muscu', 'extdoigts', 'Extension des doigts à l’élastique', 'Prévention', 'Élastique', 1, 'Extenseurs des doigts',
  ['Placez un élastique autour du bout des doigts.', 'Écartez les doigts au maximum.', 'Revenez lentement.'],
  ['Mouvement saccadé'], 'Antagoniste indispensable pour les grimpeurs.', '3 × 25');
M('muscu', 'tenue', 'Tenue de bras (isométrie)', 'Prévention', 'Haltère léger ou bouteille', 1, 'Épaule, endurance de tenue',
  ['Debout, bras tendu à l’horizontale, petite charge en main (1–2 kg).', 'Tenez immobile en respirant calmement.', 'Reposez 30 s, changez de bras.'],
  ['Hausser l’épaule', 'Bloquer la respiration'], 'Spécifique au tir : améliore l’endurance de la tenue de l’arme.', '4 × 30–45 s');
M('muscu', 'glutepont1', 'Pont fessier sur une jambe', 'Prévention', 'Tapis', 2, 'Fessiers, ischios',
  ['Sur le dos, un pied au sol, l’autre jambe tendue.', 'Montez le bassin sans le laisser pencher.', 'Redescendez lentement.'],
  ['Bassin qui bascule', 'Pousser avec les lombaires'], 'Bon test de symétrie gauche/droite.', '3 × 10 par jambe');
// ---- Mobilité & souplesse
M('mobilite', 'worlds', 'Le meilleur étirement du monde', 'Corps entier', 'Tapis', 1, 'Hanches, ischios, haut du dos',
  ['Fente avant, main du même côté au sol à l’intérieur du pied.', 'Tournez le buste et tendez le bras vers le plafond.', 'Revenez, puis tendez la jambe avant (étirement des ischios).'],
  ['Genou arrière qui s’effondre'], 'Échauffement complet en une minute.', '5 par côté');
M('mobilite', 'hipcircles', 'Cercles de hanches', 'Hanches', 'Aucun', 1, 'Mobilité de hanche',
  ['Debout, mains sur les hanches ou sur un mur.', 'Décrivez de grands cercles avec le genou levé.', '10 dans un sens, 10 dans l’autre.'],
  ['Bouger le buste'], 'Lent et contrôlé : allez au bout de l’amplitude.', '2 × 10 par sens');
M('mobilite', 'chevilles', 'Mobilité des chevilles', 'Jambes', 'Aucun', 1, 'Chevilles',
  ['Assis ou debout sur une jambe.', 'Faites des cercles complets avec la cheville.', 'Puis genou vers le mur pied à plat (flexion de cheville).'],
  ['Talon qui décolle'], 'Une bonne flexion de cheville améliore squat et course.', '2 × 10 par sens');
M('mobilite', 'quadetir', 'Étirement des quadriceps', 'Jambes', 'Aucun', 1, 'Quadriceps, psoas',
  ['Debout, attrapez la cheville derrière vous.', 'Genoux serrés, bassin légèrement en avant.', 'Tenez en respirant.'],
  ['Cambrer le dos', 'Genou qui part sur le côté'], 'Tenez-vous à un mur pour l’équilibre.', '2 × 30 s par jambe');
M('mobilite', 'pecsetir', 'Étirement pectoraux et épaules', 'Épaules', 'Mur ou cadre de porte', 1, 'Pectoraux, avant d’épaule',
  ['Avant-bras contre un mur ou un cadre de porte, coude à hauteur d’épaule.', 'Tournez doucement le buste à l’opposé.', 'Tenez sans forcer.'],
  ['Hausser l’épaule'], 'Contre la posture « épaules en avant » du bureau.', '2 × 30 s par côté');
M('mobilite', 'molletsetir', 'Étirement des mollets', 'Jambes', 'Mur', 1, 'Mollets',
  ['Mains au mur, une jambe tendue derrière, talon au sol.', 'Avancez le bassin jusqu’à sentir l’étirement.', 'Fléchissez ensuite le genou arrière pour le soléaire.'],
  ['Talon qui décolle'], 'Indispensable pour les coureurs.', '2 × 30 s par jambe');
M('mobilite', 'papillonmob', 'Papillon (adducteurs)', 'Hanches', 'Tapis', 1, 'Adducteurs',
  ['Assis, plantes de pieds collées, talons vers le bassin.', 'Dos droit, laissez les genoux descendre.', 'Penchez-vous légèrement en avant.'],
  ['Arrondir le dos', 'Appuyer fort sur les genoux'], 'Respirez et laissez la gravité faire.', '2 × 45 s');
M('mobilite', 'couetir', 'Étirement du cou', 'Épaules', 'Aucun', 1, 'Trapèzes, cou',
  ['Assis droit, inclinez l’oreille vers l’épaule.', 'Main sur la tête sans tirer, épaule opposée basse.', 'Tenez puis changez.'],
  ['Tirer sur la tête'], 'Idéal après le travail sur écran.', '2 × 30 s par côté');
M('mobilite', 'epaulesmob', 'Rotations d’épaules (mobilité)', 'Épaules', 'Bâton ou élastique', 1, 'Épaules',
  ['Bâton ou élastique tenu bras tendus, prise large.', 'Passez les bras au-dessus de la tête jusqu’aux fesses.', 'Revenez devant, sans plier les coudes.'],
  ['Prise trop serrée', 'Forcer'], 'Élargissez la prise si ça coince.', '2 × 10');
M('mobilite', 'torsion', 'Torsion allongée', 'Dos', 'Tapis', 1, 'Lombaires, fessiers',
  ['Allongé sur le dos, amenez un genou fléchi de l’autre côté.', 'Bras ouverts, épaules au sol.', 'Respirez et relâchez.'],
  ['Épaule qui décolle'], 'Parfait en fin de séance.', '2 × 45 s par côté');
M('mobilite', 'cossack', 'Squat cosaque', 'Hanches', 'Aucun', 2, 'Adducteurs, hanches',
  ['Pieds très écartés.', 'Descendez sur une jambe en gardant l’autre tendue, pointe vers le haut.', 'Passez de l’autre côté sans vous relever complètement.'],
  ['Talon qui décolle', 'Dos rond'], 'Tenez-vous à un support au début.', '2 × 8 par côté');
M('mobilite', 'squatprof', 'Squat profond tenu', 'Hanches', 'Aucun', 1, 'Hanches, chevilles',
  ['Descendez en squat le plus bas possible, talons au sol.', 'Coudes à l’intérieur des genoux, poussez-les vers l’extérieur.', 'Respirez dans la position.'],
  ['Talons qui décollent'], 'Tenez une barre ou un cadre de porte pour commencer.', '3 × 45 s');
M('mobilite', 'sleeper', 'Sleeper stretch (épaule)', 'Épaules', 'Tapis', 1, 'Rotation interne d’épaule',
  ['Allongé sur le côté, bras du dessous à 90° devant vous, coude plié.', 'Avec l’autre main, poussez doucement l’avant-bras vers le sol.', 'Tenez sans douleur.'],
  ['Forcer', 'Rouler sur le dos'], 'Recommandé pour l’épaule des joueurs de tennis et de padel.', '3 × 30 s');
M('mobilite', 'etirpoignet', 'Étirement des poignets', 'Épaules', 'Aucun', 1, 'Avant-bras',
  ['Bras tendu devant, paume vers l’avant.', 'Tirez doucement les doigts vers vous avec l’autre main.', 'Puis paume vers le bas, doigts vers le sol.'],
  ['Tirer trop fort'], 'Pour les grimpeurs, les tireurs et le travail sur clavier.', '2 × 20 s par sens');

// ---- nouveaux programmes
PROGRAMS.push(
  { id: 'gainel', nom: 'Gainage & élastiques', obj: 'muscle', niv: 1, sem: 6, freq: 3, mat: 'aucun', ic: '🟢',
    desc: 'Renforcement profond, épaules et hanches solides, avec un simple élastique et un tapis. 25 minutes.',
    prog: '+2 répétitions ou +5 s par semaine ; élastique plus dur quand c’est facile.',
    seances: [
      { nom: 'Tronc & épaules', sport: 'muscu', items: [T('deadbug', 3, 40, 30), I('pallof', 3, 10, 45), I('bandpa', 3, 15, 45), I('rotext', 3, 12, 45), I('birddog', 3, 8, 30), T('gainlat', 2, 30, 30)] },
      { nom: 'Hanches & dos', sport: 'muscu', items: [I('monster', 3, 10, 45), I('clam', 3, 15, 30), I('kickback', 3, 15, 30), I('superman', 3, 10, 30), T('hollow', 3, 25, 30), I('shtaps', 3, 20, 45)] }
    ] },
  { id: 'mobfull', nom: 'Mobilité complète', obj: 'mobilite', niv: 1, sem: 4, freq: 5, mat: 'aucun', ic: '🌀',
    desc: 'Une routine de 15 minutes pour toutes les articulations : à faire le matin ou en échauffement.',
    prog: 'Cherchez un peu plus d’amplitude chaque semaine, sans douleur.',
    seances: [
      { nom: 'Routine articulaire', sport: 'mobilite', items: [T('chevilles', 1, 40, 5), T('hipcircles', 1, 40, 5), T('worlds', 2, 45, 10), T('9090', 2, 45, 10), T('epaulesmob', 1, 40, 10), T('thoracique', 2, 40, 10), T('squatprof', 2, 40, 15)] },
      { nom: 'Bas du corps', sport: 'mobilite', items: [T('cossack', 2, 45, 15), T('fentebasse', 2, 40, 10), T('pigeon', 2, 45, 10), T('papillonmob', 1, 60, 10), T('molletsetir', 2, 30, 10)] }
    ] },
  { id: 'souple', nom: 'Souplesse — étirements profonds', obj: 'mobilite', niv: 1, sem: 6, freq: 3, mat: 'aucun', ic: '🤸',
    desc: 'Étirements tenus pour gagner en souplesse, à faire après l’entraînement ou le soir.',
    prog: 'Tenez chaque étirement 10 s de plus toutes les 2 semaines.',
    seances: [
      { nom: 'Souplesse jambes', sport: 'mobilite', items: [T('ischios', 2, 45, 10), T('quadetir', 2, 40, 10), T('papillonmob', 2, 45, 10), T('pigeon', 2, 60, 10), T('molletsetir', 2, 40, 10)] },
      { nom: 'Souplesse haut du corps', sport: 'mobilite', items: [T('pecsetir', 2, 40, 10), T('sleeper', 2, 30, 10), T('couetir', 2, 30, 10), T('etirpoignet', 2, 20, 10), T('chien', 2, 40, 10), T('enfant', 1, 60, 0)] }
    ] },
  { id: 'dos', nom: 'Dos solide', obj: 'forme', niv: 1, sem: 6, freq: 3, mat: 'aucun', ic: '🛡️',
    desc: 'Renforcement et mobilité du dos, contre les raideurs de la position assise.',
    prog: 'Tenez 2 s de plus chaque position chaque semaine.',
    seances: [
      { nom: 'Dos & gainage', sport: 'muscu', items: [T('chatvache', 1, 60, 10), I('birddog', 3, 8, 30), T('deadbug', 3, 40, 30), I('pont', 3, 12, 30), I('superman', 3, 10, 30), T('gainlat', 2, 25, 30), T('torsion', 1, 60, 0)] }
    ] }
);

// ===================== PRÉPARATION PHYSIQUE PAR SPORT PRATIQUÉ =====================
// Contenus construits à partir de programmes de prévention publiés (FIFA 11+, prévention de l'épaule des sports de lancer,
// entraînement des antagonistes en escalade, préparation au ski, mobilité du golfeur, tir sportif…)
const SPEC_OLD = {
  foot: { nom: 'Football', ic: '⚽', qual: 'Endurance intermittente, vitesse, changements de direction, frappe', risques: 'Ischio-jambiers, adducteurs, chevilles, genoux (LCA)',
    tips: ['Faites le programme d’échauffement FIFA 11+ avant chaque entraînement : il réduit nettement les blessures.', 'Le Nordic hamstring est l’exercice le plus étudié contre les déchirures des ischios.', 'Ajoutez le gainage Copenhague pour les adducteurs.'],
    src: [['FIFA 11+ : méta-analyse (BJSM)', 'https://bjsm.bmj.com/content/51/7/562'], ['Prévention en football (Aspetar)', 'https://www.aspetar.com/Journal/viewarticle.aspx?id=568']],
    seances: [{ nom: 'Prévention (type FIFA 11+)', sport: 'muscu', items: [I('nordic', 3, 5, 90), I('copenhague', 3, 6, 60), T('equilibre', 3, 30, 20), T('gainage', 3, 40, 30), T('gainlat', 2, 30, 30), I('monster', 2, 10, 30)] },
      { nom: 'Force & explosivité', sport: 'muscu', items: [I('squat', 4, 5, 150), I('fentes', 3, 8, 90), I('hipthrust', 3, 8, 90), I('boxjump', 4, 4, 90), I('mollets', 3, 15, 60), I('pallof', 3, 10, 45)] }] },
  rugby: { nom: 'Rugby', ic: '🏉', qual: 'Force, puissance, résistance aux contacts', risques: 'Cou et commotions, épaules, genoux',
    tips: ['Un programme régulier de renforcement du cou est associé à moins de blessures cervicales.', 'Montez la force du cou très progressivement, en isométrie.', 'Le travail de force maximale protège dans les impacts.'],
    src: [['Renforcement du cou en rugby (JSSM)', 'https://pubmed.ncbi.nlm.nih.gov/?term=neck+strengthening+rugby+injury']],
    seances: [{ nom: 'Force & cou', sport: 'muscu', items: [I('squat', 5, 5, 150), I('dc', 4, 6, 120), I('rowb', 4, 8, 90), I('cou', 3, 4, 45), T('gainage', 3, 45, 30)] },
      { nom: 'Puissance & épaules', sport: 'muscu', items: [I('medrot', 4, 6, 90), I('boxjump', 4, 4, 90), I('tractions', 4, 6, 120), I('dm', 3, 8, 90), I('nordic', 3, 5, 90), I('rotext', 2, 15, 45)] }] },
  basket: { nom: 'Basket', ic: '🏀', qual: 'Détente, appuis, changements de direction', risques: 'Chevilles (entorses), genoux, tendon rotulien',
    tips: ['Un entraînement d’équilibre spécifique, 5 à 10 min 3 fois par semaine, a réduit les entorses de cheville chez des basketteurs.', 'Travaillez la réception de saut genoux dans l’axe.'],
    src: [['Équilibre et entorses en basket (JSSM)', 'https://pubmed.ncbi.nlm.nih.gov/?term=balance+training+ankle+sprain+basketball']],
    seances: [{ nom: 'Appuis & réceptions', sport: 'muscu', items: [T('equilibre', 3, 30, 20), I('squatjump', 4, 6, 60), I('stepdown', 3, 8, 45), I('molletexc', 3, 12, 45), I('monster', 3, 10, 30), T('gainlat', 2, 30, 30)] },
      { nom: 'Force jambes & tronc', sport: 'muscu', items: [I('goblet', 4, 10, 90), I('fentes', 3, 10, 60), I('glutepont1', 3, 10, 45), I('pallof', 3, 10, 45), T('gainage', 3, 45, 30)] }] },
  volley: { nom: 'Volley', ic: '🏐', qual: 'Détente, épaule du smash, réceptions', risques: 'Chevilles, épaules, genoux',
    tips: ['Un programme de plateau d’équilibre a réduit les entorses de cheville chez des volleyeurs.', 'Renforcez la coiffe des rotateurs de l’épaule de frappe.'],
    src: [['Plateau d’équilibre et entorses en volley (AJSM)', 'https://pubmed.ncbi.nlm.nih.gov/?term=balance+board+ankle+sprain+volleyball']],
    seances: [{ nom: 'Chevilles & sauts', sport: 'muscu', items: [T('equilibre', 3, 30, 20), I('squatjump', 4, 6, 60), I('molletexc', 3, 12, 45), I('stepdown', 3, 8, 45), T('gainage', 3, 40, 30)] },
      { nom: 'Épaules & force', sport: 'muscu', items: [I('rotext', 3, 15, 45), I('ytw', 3, 8, 45), I('bandpa', 3, 15, 45), I('goblet', 4, 10, 90), I('pallof', 3, 10, 45)] }] },
  hand: { nom: 'Handball', ic: '🤾', qual: 'Lancer, contacts, appuis', risques: 'Genoux, chevilles, épaule du lanceur',
    tips: ['Les programmes d’échauffement spécifiques au handball peuvent réduire le risque de blessure jusqu’à 50 %.', 'Renforcez les rotateurs externes de l’épaule et les omoplates.'],
    src: [['Prévention en handball (Fit to Play)', 'https://fittoplay.org/sports/handball/handball']],
    seances: [{ nom: 'Épaule du lanceur', sport: 'muscu', items: [I('rotext', 3, 15, 45), I('ytw', 3, 8, 45), I('oiseauel', 3, 15, 45), I('pompe', 3, 12, 60), I('pallof', 3, 10, 45)] },
      { nom: 'Genoux & appuis', sport: 'muscu', items: [T('equilibre', 3, 30, 20), I('nordic', 3, 5, 90), I('stepdown', 3, 8, 45), I('squatjump', 3, 6, 60), I('monster', 3, 10, 30)] }] },
  tennis: { nom: 'Tennis', ic: '🎾', qual: 'Rotation, appuis, épaule et coude', risques: 'Épaule (coiffe), coude, dos, chevilles',
    tips: ['La force des rotateurs externes de l’épaule est essentielle au service.', 'Faites le renforcement de l’épaule après avoir joué, pas avant, pour ne pas la fatiguer.', 'Étirements conseillés : bras croisé et « sleeper stretch ».'],
    src: [['Blessures de l’épaule au tennis (Human Kinetics)', 'https://us.humankinetics.com/blogs/excerpt/shoulder-injuries-in-tennis']],
    seances: [{ nom: 'Épaule & coude (après le tennis)', sport: 'muscu', items: [I('rotext', 3, 15, 45), I('bandpa', 3, 15, 45), I('oiseauel', 3, 15, 45), I('poignet', 3, 15, 45), T('sleeper', 2, 30, 15)] },
      { nom: 'Rotation & appuis', sport: 'muscu', items: [I('medrot', 4, 6, 60), I('pallof', 3, 10, 45), I('russian', 3, 20, 45), I('fentes', 3, 10, 60), T('equilibre', 3, 30, 20)] }] },
  padel: { nom: 'Padel / badminton', ic: '🏸', qual: 'Appuis rapides, épaule, poignet', risques: 'Coude (épicondylite), épaule, chevilles, genoux',
    tips: ['Renforcez la coiffe des rotateurs pour les smashs et les frappes au-dessus de la tête.', 'Gainage anti-rotation (Pallof press), dead bug et planche protègent le dos.', 'Équilibre unipodal, yeux fermés pour progresser, contre les entorses.'],
    src: [['Blessures fréquentes au padel', 'https://padel-rules.pages.dev/player-guidelines/padel-injuries-prevention']],
    seances: [{ nom: 'Épaule, coude & poignet', sport: 'muscu', items: [I('rotext', 3, 15, 45), I('ytw', 3, 8, 45), I('poignet', 3, 15, 45), I('bandpa', 3, 15, 45), T('etirpoignet', 2, 20, 10)] },
      { nom: 'Tronc & appuis', sport: 'muscu', items: [I('pallof', 3, 10, 45), T('deadbug', 3, 40, 30), T('equilibre', 3, 30, 20), I('fentes', 3, 10, 60), I('glutepont1', 3, 10, 45)] }] },
  combat: { nom: 'Boxe / sports de combat', ic: '🥊', qual: 'Puissance de rotation, cardio, gainage, cou', risques: 'Poignets et mains, épaules, cou',
    tips: ['Avant la vitesse, construisez la force et la stabilité en rotation, avec du gainage « anti-rotation ».', 'Les lancers rotatifs de médecine-ball ressemblent au geste du coup de poing.'],
    src: [['Puissance de rotation en boxe (Boxing Science)', 'https://boxingscience.co.uk/rotational-power-exercises/']],
    seances: [{ nom: 'Puissance & rotation', sport: 'muscu', items: [I('medrot', 4, 6, 90), I('pallof', 3, 10, 45), I('pompe', 4, 12, 60), I('tractions', 4, 6, 90), I('cou', 3, 4, 45), I('poignet', 2, 15, 45)] },
      { nom: 'Cardio de combat', sport: 'hiit', items: [T('corde', 3, 120, 60), T('burpee', 4, 30, 30), T('mc', 4, 30, 30), T('squatjump', 3, 30, 30), T('commando', 3, 30, 30)] }] },
  escalade: { nom: 'Escalade', ic: '🧗', qual: 'Force de traction, doigts, gainage', risques: 'Doigts (poulies), épaules, coudes',
    tips: ['L’escalade est un sport de traction : compensez avec les muscles antagonistes (extenseurs des doigts et du poignet, triceps, pectoraux, épaules).', 'Pompes, dips, développé et rotations d’épaule maintiennent l’épaule stable.', 'Débutant : n’abusez pas de la poutre (hangboard).'],
    src: [['Entraîner les antagonistes (Gripped)', 'https://gripped.com/?p=29410'], ['Antagonistes et épaule (Nicros)', 'https://nicros.com/training/training-articles/physical/antagonist-muscle-training-to-prevent-injury/']],
    seances: [{ nom: 'Antagonistes', sport: 'muscu', items: [I('pompe', 3, 12, 60), I('dm', 3, 10, 90), I('rotext', 3, 15, 45), I('extdoigts', 3, 25, 30), I('poignet', 3, 15, 45), I('shtaps', 3, 20, 45)] },
      { nom: 'Traction & gainage', sport: 'muscu', items: [I('tractions', 4, 6, 120), T('hollow', 3, 30, 30), I('releve', 3, 10, 60), I('birddog', 3, 8, 30), I('facepull', 3, 15, 45)] }] },
  ski: { nom: 'Ski', ic: '⛷️', qual: 'Force des cuisses en position fléchie, équilibre, gainage', risques: 'Genoux (entorses, LCA), poignets, épaules',
    tips: ['Commencez la préparation 1 à 2 mois avant le séjour, 2 à 3 fois par semaine.', 'La chaise au mur jusqu’à 90–120 s imite une descente.', 'Faites aussi régler vos fixations par un professionnel : une grande partie des entorses du genou vient d’un mauvais réglage.'],
    src: [['Préparation au ski (Suva)', 'https://www.suva.ch/fr-ch/prevention/loisirs/eviter-les-blessures-durant-les-sports-de-neige/programme-de-fitness-avec-loic?lang=fr-CH'], ['Préparer ses genoux au ski', 'https://lasante.net/fiches-conseil/bien-etre/vacances-et-bien-etre/preparer-ses-genoux-au-ski.htm']],
    seances: [{ nom: 'Cuisses & genoux', sport: 'muscu', items: [T('chaise', 3, 60, 60), I('goblet', 4, 12, 60), I('stepdown', 3, 8, 45), I('monster', 3, 10, 30), I('fentes', 3, 10, 60)] },
      { nom: 'Équilibre & explosivité', sport: 'muscu', items: [T('equilibre', 3, 30, 20), I('squatjump', 3, 8, 60), T('chasses', 3, 30, 30), T('gainlat', 3, 30, 30), T('gainage', 3, 45, 30)] }] },
  golf: { nom: 'Golf', ic: '⛳', qual: 'Rotation du haut du dos, mobilité des hanches, stabilité', risques: 'Bas du dos, coude, épaule',
    tips: ['Si le haut du dos et les hanches tournent mal, c’est le bas du dos qui compense : travaillez leur mobilité.', 'Le gainage anti-rotation stabilise le swing.'],
    src: [['Exercices pour le swing (ACE)', 'https://acefitness.org/resources/everyone/blog/5943/exercises-to-improve-your-golf-swing'], ['Prévenir les blessures au golf', 'https://gaylord.org/patients-families/about/news/news-list/nyt-to-prevent-golfing-injuries-loosen-up-your-spine']],
    seances: [{ nom: 'Mobilité du swing', sport: 'mobilite', items: [T('thoracique', 2, 45, 10), T('worlds', 2, 45, 10), T('9090', 2, 45, 10), T('hipcircles', 1, 40, 5), T('torsion', 1, 60, 0)] },
      { nom: 'Stabilité & rotation', sport: 'muscu', items: [I('pallof', 3, 10, 45), T('deadbug', 3, 40, 30), I('medrot', 3, 6, 60), I('glutepont1', 3, 10, 45), T('equilibre', 3, 30, 20)] }] },
  trail: { nom: 'Trail / rando sportive', ic: '🏔️', qual: 'Endurance, descentes, chevilles', risques: 'Quadriceps et genoux en descente, chevilles, tendon d’Achille',
    tips: ['En descente, les quadriceps travaillent en excentrique (en s’allongeant) : entraînez-les spécifiquement.', 'Mollets en excentrique et équilibre pour les terrains instables.'],
    src: [['Excentrique et descente (CTS)', 'https://trainright.com/eccentric-strength-training-for-improved-downhill-running-performance/']],
    seances: [{ nom: 'Descentes & chevilles', sport: 'muscu', items: [I('stepdown', 3, 8, 45), I('molletexc', 3, 12, 45), T('equilibre', 3, 30, 20), I('fentes', 3, 10, 60), I('nordic', 2, 5, 90)] },
      { nom: 'Tronc & hanches', sport: 'muscu', items: [T('deadbug', 3, 40, 30), I('birddog', 3, 8, 30), I('monster', 3, 10, 30), I('glutepont1', 3, 10, 45), T('gainlat', 2, 30, 30)] }] },
  tir: { nom: 'Tir sportif', ic: '🎯', qual: 'Stabilité, endurance de tenue, gainage, calme', risques: 'Épaule, poignet, cou, dos (positions statiques)',
    tips: ['La stabilité est la base de la précision : le gainage et l’équilibre réduisent les mouvements parasites.', 'Renforcez la tenue du poignet avec des exercices à l’élastique.', 'Une endurance cardio régulière aide à garder le calme et un rythme cardiaque bas.'],
    src: [['Stabilité au pistolet', 'https://tirsportifchabris.fr/blog/entrainement-tir-pistolet'], ['Stand de tir : renforcement du poignet', 'https://tirsportifchabris.fr/blog/stand-de-tir-stab']],
    seances: [{ nom: 'Stabilité & gainage', sport: 'muscu', items: [T('gainage', 3, 45, 30), T('gainlat', 2, 30, 30), T('deadbug', 3, 40, 30), I('birddog', 3, 8, 30), T('equilibre', 3, 30, 20), T('tenue', 4, 30, 30)] },
      { nom: 'Épaules & poignets', sport: 'muscu', items: [I('rotext', 3, 15, 45), I('bandpa', 3, 15, 45), I('oiseauel', 3, 15, 45), I('poignet', 3, 15, 45), T('couetir', 2, 30, 10), T('etirpoignet', 2, 20, 10)] }] }
};

// ===================== EXERCICES : SPORTS DE COMBAT, POIDS DU CORPS, PUISSANCE =====================
M('muscu', 'shadow', 'Shadow boxing', 'Sports de combat', 'Aucun', 1, 'Épaules, jambes, cardio',
  ['En garde, mains hautes, menton rentré.', 'Enchaînez directs, crochets et esquives en vous déplaçant.', 'Rythme régulier pendant tout le round, expirez à chaque frappe.'],
  ['Baisser la garde', 'Rester planté sur place', 'Bloquer la respiration'], 'Visualisez un adversaire : bougez la tête après chaque enchaînement.', '3 × 2–3 min, 1 min de repos');
M('muscu', 'sac', 'Rounds au sac de frappe', 'Sports de combat', 'Sac de frappe + gants', 2, 'Corps entier, puissance, cardio',
  ['Gants et bandes, à distance de bras du sac.', 'Enchaînez combinaisons et déplacements autour du sac.', 'Alternez 20 s en rapidité et 10 s en puissance.'],
  ['Frapper avec les bras seulement', 'Poignet cassé à l’impact', 'Rester collé au sac'], 'La puissance part des pieds et passe par la rotation des hanches.', '3–6 × 3 min, 1 min de repos');
M('muscu', 'sprawl', 'Sprawl', 'Sports de combat', 'Aucun', 2, 'Hanches, gainage, cardio',
  ['Debout en garde.', 'Projetez les jambes en arrière et plaquez les hanches au sol, poitrine haute.', 'Revenez debout en garde le plus vite possible.'],
  ['Atterrir à genoux', 'Dos creusé sans gainage'], 'C’est le réflexe de défense contre une amenée au sol.', '4 × 20–40 s');
M('muscu', 'crevette', 'Échappement de hanche (crevette)', 'Sports de combat', 'Tapis', 1, 'Hanches, gainage latéral',
  ['Sur le dos, pieds au sol.', 'Poussez sur un pied pour chasser les hanches vers l’arrière en pivotant sur l’épaule.', 'Enchaînez d’un côté puis de l’autre en avançant sur le tapis.'],
  ['Pousser avec les mains', 'Rester à plat'], 'Mouvement de base au sol en jiu-jitsu, lutte et MMA.', '4 × longueur de tapis');
M('muscu', 'pontlutte', 'Pont de lutte (progressif)', 'Sports de combat', 'Tapis', 3, 'Nuque, extenseurs du dos, fessiers',
  ['Commencez par un pont fessier, puis un pont sur les mains (pont arrière).', 'Pour les pratiquants confirmés seulement : appui sur le sommet du crâne, avec les mains pour protéger.', 'Petits roulements avant-arrière, très lents.'],
  ['Brûler les étapes', 'Mouvements brusques de la nuque', 'Le faire sans encadrement si débutant'], 'À progresser très lentement ; en cas de douleur au cou, arrêtez.', '3 × 20–30 s');
M('muscu', 'serviette', 'Suspension à la serviette', 'Sports de combat', 'Barre + 2 serviettes', 2, 'Grip, avant-bras, dos',
  ['Passez deux serviettes sur une barre de traction.', 'Agrippez-les et suspendez-vous, épaules engagées.', 'Progression : tractions avec les serviettes.'],
  ['Épaules relâchées aux oreilles'], 'Reproduit la saisie du kimono (judo, jiu-jitsu).', '4 × 20–45 s');
M('muscu', 'uchikomi', 'Uchi-komi à l’élastique', 'Sports de combat', 'Élastique + point d’ancrage', 2, 'Dos, hanches, coordination',
  ['Élastique attaché à hauteur de poitrine, une extrémité dans chaque main.', 'Répétez l’entrée de votre projection (rotation, placement des hanches) contre la tension.', 'Revenez en garde en contrôlant.'],
  ['Tirer avec les bras sans tourner les hanches'], 'Rapidité d’entrée : vitesse maximale, technique propre.', '4 × 15 entrées');
M('muscu', 'genoux', 'Frappes de genou', 'Sports de combat', 'Aucun (sac facultatif)', 1, 'Fléchisseurs de hanche, gainage',
  ['Mains devant comme pour saisir la nuque.', 'Montez le genou vers l’avant en avançant la hanche, buste légèrement en arrière.', 'Alternez droite-gauche.'],
  ['Pencher le buste en avant', 'Genou qui part sur le côté'], 'Base du clinch en boxe thaïe.', '3 × 30–60 s');
M('muscu', 'kickel', 'Kick latéral contrôlé', 'Sports de combat', 'Aucun', 2, 'Moyen fessier, équilibre, ischios',
  ['Armez le genou à hauteur de hanche.', 'Tendez la jambe sur le côté en pivotant le pied d’appui.', 'Tenez 1 s, réarmez et reposez sans perdre l’équilibre.'],
  ['Buste qui tombe', 'Kick lancé sans contrôle'], 'Lent et contrôlé = force et souplesse ; rapide = puissance.', '3 × 8 par jambe');
M('muscu', 'cavalier', 'Position du cavalier', 'Sports de combat', 'Aucun', 1, 'Quadriceps, adducteurs',
  ['Pieds deux fois plus écartés que les épaules.', 'Descendez cuisses presque parallèles au sol, dos droit.', 'Genoux poussés vers l’extérieur, respirez calmement.'],
  ['Genoux qui rentrent', 'Dos penché'], 'Posture de base du karaté et du kung-fu.', '3 × 30–90 s');
M('muscu', 'fenteesc', 'Fente d’escrime', 'Sports de combat', 'Aucun', 2, 'Quadriceps, fessiers, ischios',
  ['En garde : pieds à 90°, genoux fléchis.', 'Bras armé tendu, poussez fort sur la jambe arrière et allongez la jambe avant.', 'Revenez en garde par une poussée de la jambe avant.'],
  ['Genou avant qui dépasse le pied', 'Buste penché en avant'], 'La jambe arrière propulse, la jambe avant freine : travaillez les deux.', '4 × 8 par côté');
M('muscu', 'bearcrawl', 'Marche de l’ours', 'Poids du corps', 'Aucun', 1, 'Épaules, gainage, coordination',
  ['À quatre pattes, genoux décollés de 5 cm.', 'Avancez bras et jambe opposés en même temps.', 'Dos plat, bassin stable.'],
  ['Fesses trop hautes', 'Genoux qui touchent le sol'], 'Excellent échauffement pour les sports de combat.', '4 × 20 m');
M('muscu', 'farmer', 'Marche du fermier', 'Poids du corps', 'Haltères, kettlebells ou sacs', 1, 'Grip, trapèzes, gainage',
  ['Une charge lourde dans chaque main.', 'Marchez droit, épaules basses, petits pas rapides.', 'Posez les charges sans arrondir le dos.'],
  ['Épaules qui tombent en avant', 'Pencher d’un côté'], 'Le meilleur exercice simple pour la poigne.', '4 × 30–40 m');
M('muscu', 'getup', 'Turkish get-up', 'Poids du corps', 'Kettlebell ou haltère', 3, 'Épaules, gainage, mobilité',
  ['Allongé, charge tenue bras tendu vers le plafond.', 'Relevez-vous étape par étape (coude, main, genou, debout) sans quitter la charge des yeux.', 'Redescendez dans l’ordre inverse.'],
  ['Bras qui plie', 'Aller trop vite'], 'Commencez sans charge ou avec une chaussure posée sur le poing.', '3 × 2 par côté');
M('muscu', 'pistol', 'Squat pistol', 'Poids du corps', 'Aucun', 3, 'Quadriceps, fessiers, équilibre',
  ['Sur une jambe, l’autre tendue devant.', 'Descendez le plus bas possible, talon au sol.', 'Remontez sans poser l’autre pied.'],
  ['Talon qui décolle', 'Genou qui rentre'], 'Progression : descendre sur une chaise, puis sur un banc plus bas.', '3 × 3–6 par jambe');
M('muscu', 'pompeincl', 'Pompes inclinées', 'Poids du corps', 'Banc ou table', 1, 'Pectoraux, triceps',
  ['Mains sur un support surélevé.', 'Corps gainé, descendez la poitrine vers le support.', 'Poussez jusqu’à bras tendus.'],
  ['Fesses en l’air', 'Coudes trop écartés'], 'Plus le support est haut, plus c’est facile.', '3 × 8–15');
M('muscu', 'pompedecl', 'Pompes pieds surélevés', 'Poids du corps', 'Banc', 2, 'Haut des pectoraux, épaules',
  ['Pieds sur un banc, mains au sol.', 'Corps aligné, descendez jusqu’à frôler le sol.', 'Remontez sans casser le dos.'],
  ['Dos creusé'], 'Progression vers les pompes en équilibre.', '4 × 8–15');
M('muscu', 'pompediam', 'Pompes mains serrées', 'Poids du corps', 'Aucun', 2, 'Triceps, pectoraux',
  ['Mains rapprochées sous la poitrine.', 'Coudes le long du corps, descendez lentement.', 'Poussez jusqu’à bras tendus.'],
  ['Coudes qui s’écartent'], 'Utile pour la puissance des directs.', '3 × 8–15');
M('muscu', 'pompegenoux', 'Pompes sur les genoux (demi-pompes)', 'Poids du corps', 'Aucun', 1, 'Pectoraux, triceps, épaules',
  ['Genoux au sol (sur un tapis), mains un peu plus larges que les épaules.', 'Corps droit des genoux à la tête, fessiers et abdos serrés.', 'Descendez la poitrine jusqu’à frôler le sol, coudes à 45°.', 'Poussez jusqu’à bras tendus.'],
  ['Fesses en l’air (on doit voir une ligne genoux-épaules)', 'Tête qui plonge vers le sol'], 'Pompe complète mais allégée : idéale pour apprendre ou finir une série quand les pompes classiques ne passent plus.', '3 × 8–20');
M('muscu', 'demipompe', 'Demi-pompes (mi-amplitude)', 'Poids du corps', 'Aucun', 1, 'Pectoraux, triceps, épaules',
  ['Position de pompe classique, sur les pieds, corps gainé.', 'Descendez seulement à mi-hauteur : coudes à 90°.', 'Marquez un court arrêt, puis poussez jusqu’à bras tendus.'],
  ['Corps qui se casse au niveau des hanches', 'Descendre de plus en plus haut avec la fatigue'], 'Étape classique entre pompes inclinées et pompes complètes (« half push-ups ») : quand 2 × 25 passent, descendez plus bas. Aussi utile en fin de série pour finir le muscle.', '3 × 10–25');
M('muscu', 'pompe1demi', 'Pompes une et demie', 'Poids du corps', 'Aucun', 2, 'Pectoraux, triceps',
  ['Descendez en bas de la pompe.', 'Remontez à mi-hauteur seulement, puis redescendez en bas.', 'Poussez enfin jusqu’à bras tendus : cela compte pour 1 répétition.'],
  ['Remonter trop haut sur la demi-répétition', 'Aller trop vite'], 'Double le temps passé dans la partie la plus dure : progresse sans matériel quand les pompes deviennent faciles.', '3 × 6–12');
M('muscu', 'pompeexp', 'Pompes explosives', 'Puissance', 'Aucun', 3, 'Pectoraux, triceps, puissance',
  ['Position de pompe.', 'Descendez puis poussez si fort que les mains décollent.', 'Réceptionnez-vous bras légèrement fléchis.'],
  ['Atterrir bras tendus', 'Dos creusé'], 'Peu de répétitions, qualité maximale.', '4 × 4–6');
M('muscu', 'rowinv', 'Rowing inversé', 'Poids du corps', 'Barre basse ou table solide', 1, 'Dos, biceps',
  ['Sous une barre, corps droit, talons au sol.', 'Tirez la poitrine vers la barre en serrant les omoplates.', 'Redescendez lentement.'],
  ['Bassin qui tombe'], 'Plus le corps est horizontal, plus c’est dur.', '3 × 8–15');
M('muscu', 'tracelast', 'Tractions assistées à l’élastique', 'Poids du corps', 'Barre + élastique', 1, 'Dos, biceps',
  ['Élastique accroché à la barre, un pied ou genou dedans.', 'Tirez jusqu’au menton au-dessus de la barre.', 'Redescendez bras tendus.'],
  ['Balancer les jambes'], 'Élastique de moins en moins fort au fil des semaines.', '4 × 5–10');
M('muscu', 'negtraction', 'Tractions négatives', 'Poids du corps', 'Barre', 2, 'Dos, biceps (excentrique)',
  ['Montez menton au-dessus de la barre (saut ou chaise).', 'Descendez le plus lentement possible (4–6 s).', 'Remontez sans tirer et recommencez.'],
  ['Se laisser tomber à la fin'], 'Le moyen le plus sûr d’obtenir sa première traction.', '4 × 3–5');
M('muscu', 'lsit', 'L-sit', 'Poids du corps', 'Barres parallèles ou chaises', 3, 'Abdominaux, triceps, fléchisseurs de hanche',
  ['Appui bras tendus, épaules basses.', 'Levez les jambes tendues à l’horizontale.', 'Tenez la position.'],
  ['Épaules qui remontent', 'Jambes pliées (sauf en progression)'], 'Progression : genoux pliés (tuck), puis une jambe, puis deux.', '4 × 10–20 s');
M('muscu', 'atr', 'Équilibre sur les mains au mur', 'Poids du corps', 'Mur', 3, 'Épaules, gainage',
  ['Mains à 20 cm du mur, montez les pieds en marchant au mur.', 'Corps aligné, regard entre les mains.', 'Tenez, puis redescendez en marchant.'],
  ['Dos très creusé', 'Bras pliés'], 'Commencez en pike (pieds sur une chaise) si l’épaule manque de force.', '4 × 15–45 s');
M('muscu', 'hspu', 'Pompes en équilibre', 'Poids du corps', 'Mur', 3, 'Épaules, triceps',
  ['En équilibre face au mur ou dos au mur.', 'Descendez la tête vers le sol en contrôlant.', 'Poussez jusqu’à bras tendus.'],
  ['Tête qui tape le sol', 'Coudes ouverts'], 'Exercice avancé : maîtrisez d’abord l’équilibre.', '4 × 3–6');
M('muscu', 'suspjambes', 'Relevés de jambes suspendu', 'Poids du corps', 'Barre', 3, 'Abdominaux, grip',
  ['Suspendu à une barre, épaules engagées.', 'Montez les jambes tendues jusqu’à la barre (ou à l’horizontale).', 'Redescendez sans balancer.'],
  ['Balancier', 'Dos qui se cambre'], 'Version facile : genoux pliés vers la poitrine.', '3 × 6–12');
M('muscu', 'medpasse', 'Passe poitrine au médecine-ball', 'Puissance', 'Médecine-ball + mur', 1, 'Pectoraux, triceps, puissance',
  ['Face à un mur, ballon contre la poitrine.', 'Lancez le ballon le plus fort possible en poussant des jambes et des bras.', 'Rattrapez et enchaînez.'],
  ['Lancer seulement avec les bras'], 'Puissance de poussée pour les directs, le pop-up et les contacts.', '4 × 8');
M('muscu', 'medslam', 'Slam au médecine-ball', 'Puissance', 'Médecine-ball (sans rebond)', 1, 'Corps entier, puissance',
  ['Ballon au-dessus de la tête, sur la pointe des pieds.', 'Frappez-le au sol de toutes vos forces en fléchissant hanches et genoux.', 'Ramassez dos droit et recommencez.'],
  ['Dos rond pour ramasser'], 'Défoulant et très efficace en fin de séance.', '4 × 8–10');
M('muscu', 'broadjump', 'Saut en longueur sans élan', 'Puissance', 'Aucun', 2, 'Fessiers, quadriceps, puissance',
  ['Pieds largeur de hanches, balancez les bras.', 'Sautez le plus loin possible en poussant fort.', 'Réception amortie, genoux dans l’axe, tenez 2 s.'],
  ['Réception jambes tendues', 'Genoux qui rentrent'], 'Qualité avant quantité : récupérez bien entre les sauts.', '4 × 4');
M('muscu', 'tuckjump', 'Sauts genoux-poitrine', 'Puissance', 'Aucun', 2, 'Jambes, gainage, explosivité',
  ['Debout, sautez en ramenant les genoux vers la poitrine.', 'Réception souple sur l’avant du pied.', 'Enchaînez sans pause.'],
  ['Atterrir talons en premier'], 'Développe la détente et la vitesse de jambes.', '3 × 8–12');
M('muscu', 'bondlat', 'Bonds latéraux', 'Puissance', 'Aucun', 2, 'Fessiers, adducteurs, appuis',
  ['Sur une jambe, sautez latéralement sur l’autre jambe.', 'Réception stable 1 s, genou dans l’axe.', 'Repartez de l’autre côté.'],
  ['Genou qui rentre à la réception'], 'Appuis de côté : ski, tennis, sports de combat, basket.', '3 × 8 par côté');
M('muscu', 'climber', 'Mountain climbers', 'Poids du corps', 'Aucun', 1, 'Gainage, cardio',
  ['Position de pompe bras tendus.', 'Ramenez alternativement les genoux vers la poitrine en courant.', 'Bassin bas et stable.'],
  ['Fesses en l’air'], 'Variante lente et contrôlée pour débuter.', '4 × 30 s');
M('muscu', 'battle', 'Cordes ondulatoires', 'Puissance', 'Cordes', 2, 'Épaules, cardio, gainage',
  ['Demi-squat, une corde dans chaque main.', 'Faites des vagues rapides en alternant les bras.', 'Gainez, respirez.'],
  ['Dos rond', 'Jambes tendues'], 'Simule l’effort des échanges en combat.', '5 × 20–30 s');
M('muscu', 'adductel', 'Adduction de hanche à l’élastique', 'Prévention', 'Élastique', 1, 'Adducteurs',
  ['Élastique attaché bas à la cheville, de profil.', 'Ramenez la jambe vers l’intérieur devant l’autre.', 'Revenez lentement.'],
  ['Pencher le buste'], 'Protège l’aine ; utile en cavalier, football et arts martiaux.', '3 × 15 par jambe');
M('muscu', 'departs', 'Départs et accélérations', 'Puissance', 'Aucun', 2, 'Jambes, vitesse',
  ['Départ accroupi ou en fente.', 'Accélérez à fond sur 10 à 30 m, buste penché vers l’avant au début.', 'Récupérez complètement en marchant.'],
  ['Se redresser trop tôt', 'Récupération trop courte'], 'La vitesse se travaille frais, en début de séance.', '6–8 × 20 m');
M('muscu', 'popup', 'Pop-up de surf', 'Puissance', 'Aucun (planche facultative)', 2, 'Pectoraux, gainage, mobilité de hanche',
  ['Allongé sur le ventre, mains sous les épaules.', 'Poussez et ramenez les pieds sous vous en un seul mouvement.', 'Arrivez en position de surf, genoux fléchis, regard devant.'],
  ['Passer par les genoux', 'Regarder ses pieds'], 'Rapidité et fluidité avant tout.', '4 × 6–10');
M('muscu', 'ramesurf', 'Rame allongée (paddle)', 'Prévention', 'Banc ou ballon (facultatif)', 1, 'Dorsaux, épaules, lombaires',
  ['Allongé sur le ventre, poitrine légèrement décollée.', 'Ramez en alternant les bras comme sur la planche.', 'Gardez la nuque longue.'],
  ['Trop cambrer', 'Relever la tête'], 'Le pagayage représente une grande partie de l’effort en surf.', '4 × 45–60 s');
M('mobilite', 'ecart', 'Écart latéral assis', 'Hanches', 'Tapis', 2, 'Adducteurs, ischios',
  ['Assis, jambes écartées le plus possible, pointes vers le haut.', 'Dos droit, penchez-vous vers l’avant depuis les hanches.', 'Respirez et relâchez à chaque expiration.'],
  ['Arrondir le dos', 'Forcer en à-coups'], 'Indispensable pour les coups de pied hauts.', '3 × 45 s');
Object.assign(IMG, { shadow: ['svg', 2], sac: ['svg', 2], sprawl: ['svg', 2], crevette: ['svg', 2], pontlutte: ['svg', 2], serviette: ['svg', 2], uchikomi: ['svg', 2],
  genoux: ['svg', 2], kickel: ['svg', 2], cavalier: ['svg', 1], fenteesc: ['svg', 2], bearcrawl: ['svg', 2], farmer: ['webp', 2], getup: ['webp', 2], pistol: ['svg', 2],
  pompeincl: ['webp', 2], pompedecl: ['webp', 2], pompediam: ['webp', 2], pompeexp: ['webp', 2], rowinv: ['webp', 2], tracelast: ['webp', 2], negtraction: ['svg', 2], lsit: ['svg', 2],
  atr: ['svg', 2], hspu: ['webp', 2], suspjambes: ['webp', 2], medpasse: ['webp', 2], medslam: ['webp', 2], broadjump: ['webp', 2], tuckjump: ['webp', 2], bondlat: ['webp', 2],
  climber: ['webp', 2], battle: ['webp', 2], adductel: ['svg', 2], departs: ['svg', 2], popup: ['svg', 2], ramesurf: ['svg', 2], ecart: ['svg', 2] });

// ===================== PRÉPARATION PAR SPORT : 3 NIVEAUX =====================
// X(qualité testée, version débutant, intermédiaire, confirmé) — « mouvement séries×répétitions/repos » ou « séries×secondes s/repos »
const QK = { fh: 'force_haut', fb: 'force_bas', g: 'gainage', s: 'souplesse', c: 'cardio' };
const X = (q, ...v) => ({ q: QK[q] || null, v: v.map(s => { const m = s.match(/^(\S+) (\d+)x(\d+)(s?)\/(\d+)$/); if (!m) throw new Error('dose ' + s); return m[4] ? T(m[1], +m[2], +m[3], +m[5]) : I(m[1], +m[2], +m[3], +m[5]); }) });
const SS = (nom, sport, ...slots) => ({ nom, sport, slots });
const LV = ['', 'Débutant', 'Intermédiaire', 'Confirmé'];
const SPCAT = { combat: '🥋 Sports de combat', collectif: '⚽ Sports collectifs', raquette: '🎾 Raquette', nature: '🏔️ Nature & glisse', precision: '🎯 Précision', endurance: '🚣 Endurance', art: '🤸 Gym, danse & athlé' };
const O = k => { const s = SPEC_OLD[k]; return { nom: s.nom, ic: s.ic, qual: s.qual, risques: s.risques, tips: s.tips, src: s.src }; };
const SPEC = {
  boxe: { ...O('combat'), nom: 'Boxe anglaise', ic: '🥊', cat: 'combat', key: ['cardio', 'force_haut', 'gainage'], qual: 'Puissance de frappe, vitesse, cardio par rounds, gainage', risques: 'Poignets et mains, épaules, cou',
    tips: ['Avant la vitesse, construisez la force et la stabilité en rotation, avec du gainage « anti-rotation ».', 'Les lancers rotatifs de médecine-ball ressemblent au geste du coup de poing.', 'Travaillez en rounds de 3 minutes avec 1 minute de repos, comme en combat.'],
    seances: [SS('Puissance & vitesse de frappe', 'muscu', X('c', 'shadow 3x120s/60', 'shadow 4x180s/60', 'shadow 5x180s/45'), X('fh', 'pompeincl 3x10/60', 'pompe 4x12/60', 'pompeexp 4x6/90'), X(null, 'medpasse 3x8/60', 'medrot 4x6/60', 'medrot 5x6/60'), X('g', 'pallof 3x10/45', 'pallof 3x12/45', 'pallof 4x12/45'), X('fb', 'squatjump 3x8/60', 'squatjump 4x8/60', 'broadjump 4x4/90'), X(null, 'cou 2x4/30', 'cou 3x4/30', 'cou 3x4/30')),
      SS('Cardio de ring', 'hiit', X('c', 'corde 3x120s/60', 'corde 4x180s/60', 'corde 5x180s/45'), X('c', 'sac 3x120s/60', 'sac 4x180s/60', 'sac 6x180s/60'), X('c', 'climber 3x20s/40', 'climber 4x30s/30', 'battle 5x30s/30'), X('g', 'gainage 3x30s/30', 'shtaps 3x20/45', 'commando 4x30s/30'), X('fh', 'rowinv 3x10/60', 'rowh 4x10/60', 'tractions 4x6/90'), X(null, 'rotext 2x15/30', 'rotext 3x15/30', 'ytw 3x8/30'))] },
  muaythai: { nom: 'Boxe thaïe / kickboxing', ic: '🦵', cat: 'combat', key: ['cardio', 'souplesse', 'force_bas'], qual: 'Clinch, coups de pied, cardio par rounds, cou solide', risques: 'Tibias, cou, genoux, hanches',
    tips: ['Un cou solide résiste mieux aux frappes et permet de tenir la posture dans le clinch.', 'Durcissez les tibias progressivement : augmentez le volume de coups de pied d’environ 10 à 15 % par semaine.', 'Rounds de 3 minutes au sac, en alternant vitesse et puissance.'],
    src: [['Renforcer le cou pour le clinch (Evolve MMA)', 'https://evolve-mma.com/blog/10-neck-strengthening-exercises-for-a-stronger-muay-thai-clinch-game/'], ['Erreurs fréquentes en muay-thaï (Fairtex)', 'https://www.fairtex.com/blogs/news/what-is-muay-thai']],
    seances: [SS('Clinch & cou', 'muscu', X(null, 'cou 2x4/30', 'cou 3x4/30', 'cou 4x4/30'), X('fh', 'rowinv 3x10/60', 'tractions 4x5/90', 'serviette 4x30s/90'), X('c', 'genoux 3x30s/45', 'genoux 4x45s/45', 'genoux 5x60s/45'), X('fb', 'goblet 3x10/60', 'squat 4x6/120', 'squat 5x5/150'), X('g', 'gainage 3x30s/30', 'pallof 3x10/45', 'hollow 4x30s/30'), X(null, 'farmer 3x30s/60', 'farmer 4x40s/60', 'farmer 5x40s/60')),
      SS('Kicks & cardio', 'hiit', X('c', 'corde 3x120s/60', 'corde 4x180s/45', 'corde 5x180s/45'), X('fb', 'fentes 3x10/60', 'bondlat 3x8/60', 'fentesaut 4x10/60'), X('s', 'kickel 2x6/30', 'kickel 3x8/30', 'kickel 4x10/30'), X('c', 'sac 3x120s/60', 'sac 4x180s/60', 'sac 5x180s/60'), X(null, 'molletexc 2x12/45', 'molletexc 3x12/45', 'molletexc 3x15/45'), X('s', 'ecart 2x30s/15', 'ecart 3x45s/15', 'ecart 3x60s/15'))] },
  mma: { nom: 'MMA', ic: '🤼', cat: 'combat', key: ['cardio', 'force_haut', 'force_bas', 'gainage'], qual: 'Force, explosivité, poigne, cou, cardio sur 3 à 5 rounds', risques: 'Épaules, genoux, cou, mains',
    tips: ['Un combat dure 3 rounds de 5 minutes (5 pour les combats principaux) : entraînez le cardio en conséquence.', 'Préférez des exercices proches du combat : sprawls plutôt que burpees, cordes ondulatoires plutôt que tapis de course.', 'Cou solide, poigne et endurance aérobie sont prioritaires.'],
    src: [['Guide d’entraînement MMA (TRX)', 'https://www.trxtraining.com/blogs/news/mma-workout-guide'], ['Programme MMA de 12 semaines (Fighters Only)', 'https://fightersonly.com/article/ext/90211'], ['Organiser l’entraînement d’un combattant (SimpliFaster)', 'https://simplifaster.com/?p=34882']],
    seances: [SS('Force de combat', 'muscu', X('fb', 'goblet 3x10/90', 'squat 4x6/120', 'squat 5x4/150'), X('fh', 'rowinv 3x10/60', 'tractions 4x6/90', 'serviette 4x30s/90'), X('fh', 'pompe 3x10/60', 'dc 4x6/120', 'pompeexp 4x6/90'), X(null, 'farmer 3x30s/60', 'farmer 4x40s/60', 'farmer 5x40s/60'), X('g', 'pallof 3x10/45', 'pallof 4x10/45', 'getup 3x2/60'), X(null, 'cou 2x4/30', 'cou 3x4/30', 'cou 4x4/30')),
      SS('Rounds mixtes', 'hiit', X('c', 'shadow 3x120s/60', 'shadow 3x180s/60', 'shadow 4x180s/45'), X('c', 'sprawl 3x20s/40', 'sprawl 4x30s/30', 'sprawl 5x40s/30'), X('c', 'bearcrawl 3x20s/40', 'bearcrawl 4x30s/30', 'battle 5x30s/30'), X('g', 'crevette 3x30s/30', 'crevette 4x40s/30', 'crevette 5x45s/30'), X('c', 'corde 3x120s/60', 'corde 4x180s/60', 'sac 5x180s/60'), X('s', '9090 2x45s/10', '9090 2x60s/10', 'pigeon 2x60s/10'))] },
  judo: { nom: 'Judo', ic: '🥋', cat: 'combat', key: ['force_haut', 'force_bas', 'gainage'], qual: 'Tirage, poigne, explosivité des projections, gainage', risques: 'Épaules (luxations), coudes, genoux, doigts',
    tips: ['La poigne est décisive : marche du fermier, suspensions et tractions à la serviette reproduisent la saisie du kimono.', 'La force maximale et la puissance rendent les entrées en projection plus rapides.', 'Sur une carrière, le judo a un taux de blessure élevé, surtout aux membres supérieurs : renforcez les épaules.'],
    src: [['Musculation pour le judo (StrengthLog)', 'https://www.strengthlog.com/strength-training-for-judo'], ['Préparation physique du judoka', 'https://judodoha2023.com/blog/strength-conditioning-program-competitive-judoka']],
    seances: [SS('Tirage & poigne', 'muscu', X('fh', 'rowinv 3x10/60', 'tractions 4x6/90', 'tractions 5x8/120'), X(null, 'serviette 3x20s/90', 'serviette 4x30s/90', 'serviette 5x40s/90'), X('fh', 'rowh 3x10/60', 'rowb 4x8/90', 'rowb 5x5/120'), X(null, 'farmer 3x30s/60', 'farmer 4x40s/60', 'farmer 4x45s/60'), X(null, 'poignet 2x15/45', 'poignet 3x15/45', 'extdoigts 3x25/30'), X('g', 'birddog 3x8/30', 'pallof 3x10/45', 'getup 3x2/60')),
      SS('Projections & jambes', 'muscu', X('fb', 'goblet 3x10/90', 'squat 4x6/120', 'squat 5x4/150'), X('fb', 'sdtr 3x10/90', 'sdtr 4x8/120', 'sdt 5x4/150'), X('c', 'uchikomi 3x10/45', 'uchikomi 4x15/45', 'uchikomi 5x20/45'), X('fb', 'squatjump 3x6/60', 'boxjump 4x5/90', 'broadjump 5x4/90'), X(null, 'glutepont1 3x10/45', 'pontlutte 3x20s/45', 'pontlutte 3x30s/45'), X(null, 'rotext 2x15/30', 'rotext 3x15/30', 'rotext 3x15/30'))] },
  grappling: { nom: 'Jiu-jitsu brésilien / lutte', ic: '🤼', cat: 'combat', key: ['force_haut', 'gainage', 'cardio'], qual: 'Poigne, tirage, force statique, endurance au sol', risques: 'Coudes, genoux, cou, doigts',
    tips: ['Poigne, tirage et force « statique » pour résister aux avancées de position sont les qualités clés.', 'En compétition, le coude est l’articulation la plus souvent blessée : renforcez bras et épaules, et tapez tôt.', 'Les échappements de hanche et le pont sont vos meilleurs exercices spécifiques.'],
    src: [['Force, puissance et endurance en JJB (NSCA)', 'https://www.nsca.com/contentassets/246f9b22016841e68ad57b43efe15f32/coach-10.2.6-developing-strength-power-and-endurance-in-the-brazilian-jiu-jitsu-athlete.pdf']],
    seances: [SS('Force au sol', 'muscu', X('fb', 'glutepont1 3x10/45', 'hipthrust 4x8/90', 'hipthrust 5x6/120'), X('fh', 'rowinv 3x10/60', 'tractions 4x6/90', 'serviette 5x40s/90'), X(null, 'farmer 3x30s/60', 'farmer 4x40s/60', 'farmer 5x40s/60'), X('g', 'deadbug 3x40s/30', 'hollow 3x30s/30', 'lsit 4x15s/60'), X(null, 'cou 2x4/30', 'pontlutte 3x20s/45', 'pontlutte 3x30s/45'), X('g', 'crevette 3x30s/30', 'crevette 4x40s/30', 'getup 3x2/60')),
      SS('Endurance de combat', 'hiit', X('c', 'bearcrawl 3x20s/40', 'bearcrawl 4x30s/30', 'bearcrawl 5x40s/30'), X('c', 'sprawl 3x20s/40', 'sprawl 4x30s/30', 'sprawl 5x40s/30'), X('fb', 'goblet 3x12/60', 'fentes 4x10/60', 'pistol 4x4/90'), X('fh', 'pompe 3x10/60', 'dips 4x8/90', 'pompeexp 4x6/90'), X('c', 'climber 3x30s/30', 'burpee 4x30s/30', 'battle 5x30s/30'), X('s', '9090 2x45s/10', 'pigeon 2x60s/10', 'squatprof 3x60s/10'))] },
  karate: { nom: 'Karaté / taekwondo', ic: '🥋', cat: 'combat', key: ['souplesse', 'force_bas', 'gainage'], qual: 'Souplesse de hanche, explosivité des jambes, équilibre, gainage', risques: 'Ischios, hanches (adducteurs), chevilles, genoux',
    tips: ['Le soulevé de terre jambes tendues renforce les ischios tout en travaillant leur souplesse : idéal pour les coups de pied hauts.', 'La puissance des coups de pied vient beaucoup des fléchisseurs de hanche : renforcez-les.', 'Équilibre sur une jambe et gainage dans tous les plans pour frapper sans perdre l’appui.'],
    src: [['Exercices pour débuter le taekwondo (Sweet Science of Fighting)', 'https://sweetscienceoffighting.com/taekwondo/exercises-for-beginners'], ['Musculation et taekwondo', 'https://taekwondonation.com/strength-training']],
    seances: [SS('Coups de pied', 'muscu', X('s', 'fentebasse 2x40s/10', 'ecart 3x45s/15', 'ecart 3x60s/15'), X('fb', 'sdtr 3x10/90', 'sdtr 4x8/90', 'pistol 4x5/90'), X('s', 'kickel 2x6/30', 'kickel 3x8/30', 'kickel 4x10/30'), X(null, 'monster 2x10/30', 'monster 3x12/30', 'clam 3x20/30'), X('fb', 'squatjump 3x6/60', 'tuckjump 3x8/60', 'bondlat 4x8/60'), X('g', 'releve 3x8/60', 'releve 3x12/60', 'suspjambes 3x8/60')),
      SS('Explosivité & posture', 'muscu', X('fb', 'cavalier 3x30s/45', 'cavalier 3x60s/45', 'cavalier 4x90s/45'), X('c', 'shadow 3x90s/45', 'shadow 4x120s/45', 'shadow 5x120s/30'), X('fh', 'pompeincl 3x10/60', 'pompe 4x12/60', 'pompeexp 4x6/90'), X('g', 'pallof 3x10/45', 'pallof 4x10/45', 'russian 4x20/45'), X('c', 'jj 3x30s/30', 'tuckjump 4x20s/40', 'fentesaut 5x20s/40'), X('s', 'pigeon 2x45s/10', 'papillon 2x60s/10', 'ecart 3x60s/10'))] },
  escrime: { nom: 'Escrime', ic: '🤺', cat: 'combat', key: ['force_bas', 'cardio'], qual: 'Fente explosive, vitesse de déplacement, équilibre', risques: 'Ischios, genoux, déséquilibre gauche/droite',
    tips: ['L’escrime est surtout anaérobie : la fente et la vitesse de changement de direction reposent sur la force et la puissance.', 'Les ischios sont à renforcer en priorité, et la garde asymétrique crée des déséquilibres à compenser.', 'Travaillez aussi la jambe « faible » et le côté opposé à votre garde.'],
    src: [['Déterminants de la performance en escrime (JSCR, Turner et al.)', 'https://pure.cardiffmet.ac.uk/en/publications/determinants-of-olympic-fencing-performance-and-implications-for-/']],
    seances: [SS('Fente & jambes', 'muscu', X('fb', 'fenteesc 3x6/60', 'fenteesc 4x8/60', 'fenteesc 5x10/60'), X('fb', 'fentes 3x8/60', 'stepdown 3x8/45', 'pistol 4x4/90'), X(null, 'nordic 2x3/90', 'nordic 3x5/90', 'nordic 3x8/90'), X('fb', 'squatjump 3x6/60', 'bondlat 3x8/60', 'broadjump 4x4/90'), X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'), X('s', 'fentebasse 2x40s/10', 'fentebasse 2x60s/10', 'pigeon 2x60s/10')),
      SS('Équilibre & vitesse', 'muscu', X(null, 'glutepont1 3x10/45', 'glutepont1 3x12/45', 'glutepont1 4x12/45'), X('c', 'departs 4x5s/60', 'departs 6x5s/60', 'departs 8x5s/60'), X('g', 'pallof 3x10/45', 'gainlat 3x30s/30', 'getup 3x2/60'), X(null, 'rotext 2x15/30', 'facepull 3x15/45', 'ytw 3x8/30'), X(null, 'poignet 2x15/45', 'poignet 3x15/45', 'poignet 3x20/45'), X('c', 'corde 3x60s/30', 'corde 4x90s/30', 'corde 5x120s/30'))] },
  foot: { ...O('foot'), cat: 'collectif', key: ['force_bas', 'cardio', 'gainage'],
    seances: [SS('Prévention (type FIFA 11+)', 'muscu', X(null, 'nordic 2x3/90', 'nordic 3x5/90', 'nordic 3x8/90'), X(null, 'copenhague 2x4/60', 'copenhague 3x6/60', 'copenhague 3x10/60'), X(null, 'equilibre 3x30s/20', 'equilibre 3x30s/20', 'equilibre 3x45s/20'), X('g', 'gainage 3x30s/30', 'gainage 3x45s/30', 'shtaps 3x20/45'), X('g', 'gainlat 2x20s/30', 'gainlat 3x30s/30', 'gainlat 3x45s/30'), X(null, 'monster 2x10/30', 'monster 3x10/30', 'monster 3x15/30')),
      SS('Force & vitesse', 'muscu', X('fb', 'goblet 3x10/90', 'squat 4x6/120', 'squat 5x4/150'), X('fb', 'fentes 3x8/60', 'fentes 3x10/60', 'bondlat 4x8/60'), X('fb', 'glutepont1 3x10/45', 'hipthrust 4x8/90', 'hipthrust 5x6/120'), X('c', 'departs 4x5s/60', 'departs 6x5s/60', 'departs 8x5s/60'), X('fb', 'squatjump 3x6/60', 'boxjump 4x5/90', 'broadjump 4x4/90'), X(null, 'molletexc 2x12/45', 'molletexc 3x12/45', 'molletexc 3x15/45'))] },
  rugby: { ...O('rugby'), cat: 'collectif', key: ['force_haut', 'force_bas', 'gainage'],
    seances: [SS('Force & cou', 'muscu', X('fb', 'goblet 3x10/90', 'squat 4x6/120', 'squat 5x4/180'), X('fh', 'pompe 3x10/60', 'dc 4x6/120', 'dc 5x4/150'), X('fh', 'rowinv 3x10/60', 'rowb 4x8/90', 'tractions 5x5/120'), X(null, 'cou 2x4/30', 'cou 3x4/30', 'cou 4x4/30'), X('g', 'gainage 3x30s/30', 'gainage 3x45s/30', 'getup 3x2/60')),
      SS('Puissance & contacts', 'muscu', X('fb', 'squatjump 3x6/60', 'boxjump 4x5/90', 'broadjump 5x4/90'), X('fh', 'medpasse 3x8/60', 'medpasse 4x8/60', 'pompeexp 5x5/90'), X(null, 'medslam 3x8/60', 'medrot 4x6/60', 'medrot 5x6/60'), X(null, 'nordic 2x3/90', 'nordic 3x5/90', 'nordic 3x6/90'), X(null, 'farmer 3x30s/60', 'farmer 4x40s/60', 'farmer 5x40s/60'), X(null, 'rotext 2x15/45', 'rotext 3x15/45', 'ytw 3x8/30'))] },
  basket: { ...O('basket'), cat: 'collectif', key: ['force_bas', 'cardio'],
    seances: [SS('Appuis & réceptions', 'muscu', X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'), X('fb', 'squatjump 3x6/60', 'tuckjump 4x8/60', 'boxjump 5x5/90'), X('fb', 'stepdown 3x8/45', 'stepdown 3x10/45', 'pistol 4x4/90'), X(null, 'molletexc 2x12/45', 'molletexc 3x12/45', 'molletexc 3x15/45'), X(null, 'monster 2x10/30', 'monster 3x12/30', 'bondlat 4x8/60'), X('g', 'gainlat 2x20s/30', 'gainlat 3x30s/30', 'pallof 4x10/45')),
      SS('Force & détente', 'muscu', X('fb', 'goblet 3x10/90', 'squat 4x6/120', 'squat 5x5/150'), X('fb', 'fentes 3x8/60', 'fentes 4x10/60', 'fentesaut 4x10/60'), X('fb', 'glutepont1 3x10/45', 'hipthrust 4x8/90', 'hipthrust 5x6/120'), X('c', 'departs 4x5s/60', 'departs 6x5s/60', 'departs 8x5s/45'), X('g', 'gainage 3x30s/30', 'gainage 3x45s/30', 'hollow 4x30s/30'))] },
  volley: { ...O('volley'), cat: 'collectif', key: ['force_bas', 'force_haut'],
    seances: [SS('Chevilles & sauts', 'muscu', X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'), X('fb', 'squatjump 3x6/60', 'boxjump 4x5/90', 'tuckjump 5x6/60'), X(null, 'molletexc 2x12/45', 'molletexc 3x12/45', 'molletexc 3x15/45'), X('fb', 'stepdown 3x8/45', 'stepdown 3x10/45', 'pistol 4x4/90'), X('g', 'gainage 3x30s/30', 'gainage 3x45s/30', 'shtaps 3x20/45')),
      SS('Épaule de frappe', 'muscu', X(null, 'rotext 2x15/45', 'rotext 3x15/45', 'rotext 3x15/45'), X(null, 'ytw 2x8/30', 'ytw 3x8/30', 'ytw 3x10/30'), X('fh', 'rowinv 3x10/60', 'rowh 4x10/60', 'tractions 4x6/90'), X('fh', 'pompeincl 3x10/60', 'pompe 4x10/60', 'medpasse 4x8/60'), X(null, 'medslam 3x8/60', 'medslam 4x8/60', 'medrot 4x6/60'), X('s', 'sleeper 2x30s/10', 'sleeper 3x30s/10', 'pecsetir 3x30s/10'))] },
  hand: { ...O('hand'), cat: 'collectif', key: ['force_haut', 'force_bas'],
    seances: [SS('Épaule du lanceur', 'muscu', X(null, 'rotext 2x15/45', 'rotext 3x15/45', 'rotext 3x15/45'), X(null, 'ytw 2x8/30', 'ytw 3x8/30', 'oiseauel 3x15/45'), X('fh', 'pompeincl 3x10/60', 'pompe 4x12/60', 'pompeexp 4x6/90'), X('fh', 'rowinv 3x10/60', 'rowh 4x10/60', 'tractions 4x6/90'), X(null, 'medslam 3x8/60', 'medrot 4x6/60', 'medrot 5x6/60'), X('g', 'pallof 3x10/45', 'pallof 4x10/45', 'getup 3x2/60')),
      SS('Genoux & appuis', 'muscu', X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'), X(null, 'nordic 2x3/90', 'nordic 3x5/90', 'nordic 3x8/90'), X('fb', 'stepdown 3x8/45', 'stepdown 3x10/45', 'pistol 4x4/90'), X('fb', 'squatjump 3x6/60', 'bondlat 3x8/60', 'boxjump 4x5/90'), X(null, 'monster 2x10/30', 'monster 3x12/30', 'copenhague 3x8/60'))] },
  tennis: { ...O('tennis'), cat: 'raquette', key: ['gainage', 'force_bas', 'souplesse'],
    seances: [SS('Épaule & coude (après le tennis)', 'muscu', X(null, 'rotext 2x15/45', 'rotext 3x15/45', 'rotext 3x15/45'), X(null, 'bandpa 2x15/45', 'bandpa 3x15/45', 'ytw 3x10/30'), X(null, 'oiseauel 2x15/45', 'oiseauel 3x15/45', 'facepull 3x15/45'), X(null, 'poignet 2x15/45', 'poignet 3x15/45', 'poignet 3x20/45'), X('s', 'sleeper 2x30s/10', 'sleeper 3x30s/10', 'sleeper 3x30s/10')),
      SS('Rotation & appuis', 'muscu', X(null, 'medrot 3x6/60', 'medrot 4x6/60', 'medrot 5x6/60'), X('g', 'pallof 3x10/45', 'pallof 3x12/45', 'russian 4x20/45'), X('fb', 'fentes 3x8/60', 'fentes 3x10/60', 'bondlat 4x8/60'), X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'), X('fb', 'goblet 3x10/90', 'goblet 4x10/90', 'squatjump 4x6/60'), X('c', 'departs 4x5s/60', 'departs 6x5s/45', 'departs 8x5s/45'))] },
  padel: { ...O('padel'), cat: 'raquette', key: ['gainage', 'force_bas'],
    seances: [SS('Épaule, coude & poignet', 'muscu', X(null, 'rotext 2x15/45', 'rotext 3x15/45', 'rotext 3x15/45'), X(null, 'ytw 2x8/30', 'ytw 3x8/30', 'ytw 3x10/30'), X(null, 'poignet 2x15/45', 'poignet 3x15/45', 'poignet 3x20/45'), X(null, 'bandpa 2x15/45', 'bandpa 3x15/45', 'facepull 3x15/45'), X('s', 'etirpoignet 2x20s/10', 'etirpoignet 2x20s/10', 'sleeper 3x30s/10')),
      SS('Tronc & appuis', 'muscu', X('g', 'pallof 3x10/45', 'pallof 3x12/45', 'pallof 4x12/45'), X('g', 'deadbug 3x30s/30', 'deadbug 3x40s/30', 'hollow 4x30s/30'), X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'), X('fb', 'fentes 3x8/60', 'fentes 3x10/60', 'bondlat 4x8/60'), X('fb', 'glutepont1 3x10/45', 'glutepont1 3x12/45', 'pistol 3x5/90'))] },
  escalade: { ...O('escalade'), cat: 'nature', key: ['force_haut', 'gainage'],
    seances: [SS('Antagonistes (poussée & épaules)', 'muscu', X('fh', 'pompeincl 3x10/60', 'pompe 4x12/60', 'pompediam 4x10/60'), X('fh', 'dm 3x10/90', 'dm 4x8/90', 'hspu 4x4/120'), X(null, 'rotext 2x15/45', 'rotext 3x15/45', 'rotext 3x15/45'), X(null, 'extdoigts 3x20/30', 'extdoigts 3x25/30', 'extdoigts 4x30/30'), X(null, 'poignet 2x15/45', 'poignet 3x15/45', 'poignet 3x20/45'), X('g', 'gainage 3x30s/30', 'shtaps 3x20/45', 'shtaps 4x24/45')),
      SS('Traction & gainage', 'muscu', X('fh', 'tracelast 3x6/90', 'tractions 4x5/120', 'tractions 5x8/150'), X('fh', 'rowinv 3x10/60', 'rowinv 4x12/60', 'serviette 4x30s/90'), X('g', 'hollow 3x20s/30', 'hollow 3x30s/30', 'lsit 4x15s/60'), X('g', 'releve 3x8/60', 'releve 3x12/60', 'suspjambes 4x8/60'), X('g', 'birddog 3x8/30', 'birddog 3x10/30', 'getup 3x2/60'), X(null, 'facepull 3x15/45', 'facepull 3x15/45', 'ytw 3x10/30'))] },
  ski: { ...O('ski'), cat: 'nature', key: ['force_bas', 'gainage'],
    seances: [SS('Cuisses & genoux', 'muscu', X('fb', 'chaise 3x45s/60', 'chaise 3x75s/60', 'chaise 4x120s/60'), X('fb', 'goblet 3x10/90', 'goblet 4x12/60', 'pistol 4x4/90'), X('fb', 'stepdown 3x8/45', 'stepdown 3x10/45', 'stepdown 4x12/45'), X(null, 'monster 2x10/30', 'monster 3x12/30', 'monster 3x15/30'), X('fb', 'fentes 3x8/60', 'fentes 4x10/60', 'fentesaut 4x10/60')),
      SS('Équilibre & explosivité', 'muscu', X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'), X('fb', 'squatjump 3x6/60', 'bondlat 3x8/60', 'bondlat 4x10/60'), X('c', 'chasses 3x30s/30', 'chasses 4x30s/30', 'tuckjump 4x20s/40'), X('g', 'gainlat 2x20s/30', 'gainlat 3x30s/30', 'gainlat 3x45s/30'), X('g', 'gainage 3x30s/30', 'gainage 3x45s/30', 'getup 3x2/60'))] },
  surf: { nom: 'Surf', ic: '🏄', cat: 'nature', key: ['force_haut', 'gainage', 'souplesse'], qual: 'Endurance à la rame, pop-up explosif, équilibre, mobilité de hanche', risques: 'Épaules (coiffe), lombaires, genoux',
    tips: ['La rame peut représenter jusqu’à 60 % de l’énergie dépensée : dorsaux, arrière d’épaule et coiffe des rotateurs sont prioritaires.', 'Faites 5 minutes de rotations d’épaule à l’élastique avant chaque session.', 'Pompes explosives et sauts pour un pop-up rapide, équilibre pour tenir sur la planche.'],
    src: [['Endurance à la rame (Rapture Camps)', 'https://www.rapturecamps.com/learn-to-surf/surf-fitness/paddle-strength-training'], ['Santé des épaules du surfeur (Rapture Camps)', 'https://www.rapturecamps.com/learn-to-surf/surf-fitness/shoulder-health'], ['Entraînement inspiré du surf (ACE)', 'https://www.acefitness.org/resources/everyone/blog/5493/surfing-inspired-workout/']],
    seances: [SS('Rame & épaules', 'muscu', X(null, 'ramesurf 3x30s/30', 'ramesurf 4x45s/30', 'ramesurf 5x60s/30'), X('fh', 'rowinv 3x10/60', 'tractions 4x5/90', 'tractions 5x8/120'), X(null, 'rotext 2x15/45', 'rotext 3x15/45', 'ytw 3x10/30'), X(null, 'bandpa 2x15/45', 'bandpa 3x15/45', 'facepull 3x15/45'), X('s', 'pecsetir 2x30s/10', 'pecsetir 2x40s/10', 'thoracique 2x45s/10')),
      SS('Pop-up & équilibre', 'muscu', X('fh', 'pompeincl 3x10/60', 'pompe 4x10/60', 'pompeexp 4x6/90'), X('c', 'popup 3x6/45', 'popup 4x8/45', 'popup 5x10/45'), X('fb', 'squatjump 3x6/60', 'squatjump 4x8/60', 'boxjump 4x5/90'), X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'), X('g', 'pallof 3x10/45', 'pallof 3x12/45', 'russian 4x20/45'), X('s', 'fentebasse 2x40s/10', 'fentebasse 2x60s/10', 'squatprof 3x60s/10'))] },
  trail: { ...O('trail'), cat: 'nature', key: ['force_bas', 'cardio', 'gainage'],
    seances: [SS('Descentes & chevilles', 'muscu', X('fb', 'stepdown 3x8/45', 'stepdown 3x10/45', 'stepdown 4x12/45'), X(null, 'molletexc 2x12/45', 'molletexc 3x12/45', 'molletexc 3x15/45'), X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'), X('fb', 'fentes 3x8/60', 'fentes 4x10/60', 'fentesaut 4x10/60'), X(null, 'nordic 2x3/90', 'nordic 2x5/90', 'nordic 3x6/90')),
      SS('Tronc & hanches', 'muscu', X('g', 'deadbug 3x30s/30', 'deadbug 3x40s/30', 'hollow 4x30s/30'), X('g', 'birddog 3x8/30', 'birddog 3x10/30', 'birddog 4x10/30'), X(null, 'monster 2x10/30', 'monster 3x10/30', 'monster 3x15/30'), X('fb', 'glutepont1 3x10/45', 'glutepont1 3x12/45', 'pistol 3x5/90'), X('g', 'gainlat 2x20s/30', 'gainlat 3x30s/30', 'gainlat 3x45s/30'))] },
  equitation: { nom: 'Équitation', ic: '🏇', cat: 'nature', key: ['gainage', 'souplesse', 'force_bas'], qual: 'Gainage, adducteurs, équilibre, posture du haut du dos', risques: 'Lombaires, chutes, hanches',
    tips: ['Gainage, stabilité et souplesse des hanches, équilibre et symétrie sont les priorités du cavalier.', 'Des adducteurs forts et souples stabilisent la jambe, notamment en cross.', 'L’équilibre réduit le risque de chute, première cause de blessure à cheval.'],
    src: [['Être un cavalier en forme (Penn State Extension)', 'https://extension.psu.edu/being-a-fit-rider-can-help-your-horse'], ['Musculation pour cavaliers (StrengthLog)', 'https://www.strengthlog.com/strength-training-for-equestrians/']],
    seances: [SS('Assiette & gainage', 'muscu', X('g', 'deadbug 3x30s/30', 'deadbug 3x40s/30', 'hollow 4x30s/30'), X('g', 'birddog 3x8/30', 'birddog 3x10/30', 'birddog 4x10/30'), X(null, 'adductel 2x12/30', 'adductel 3x15/30', 'copenhague 3x8/60'), X('fb', 'chaise 3x30s/45', 'chaise 3x60s/45', 'cavalier 4x60s/45'), X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20')),
      SS('Posture & mobilité', 'muscu', X('fh', 'rowinv 3x10/60', 'rowh 3x10/60', 'rowh 4x10/60'), X(null, 'bandpa 2x15/45', 'bandpa 3x15/45', 'facepull 3x15/45'), X('fb', 'glutepont1 3x10/45', 'glutepont1 3x12/45', 'hipthrust 4x8/90'), X('s', 'papillon 2x45s/10', 'papillon 2x60s/10', 'ecart 3x45s/15'), X('s', 'fentebasse 2x40s/10', 'pigeon 2x45s/10', 'pigeon 2x60s/10'))] },
  golf: { ...O('golf'), cat: 'precision', key: ['souplesse', 'gainage'],
    seances: [SS('Mobilité du swing', 'mobilite', X('s', 'thoracique 2x40s/10', 'thoracique 2x45s/10', 'thoracique 3x45s/10'), X('s', 'worlds 2x40s/10', 'worlds 2x45s/10', 'worlds 3x45s/10'), X('s', '9090 2x40s/10', '9090 2x45s/10', '9090 3x60s/10'), X('s', 'hipcircles 1x40s/5', 'hipcircles 2x40s/5', 'cossack 3x8/30'), X('s', 'torsion 1x60s/0', 'torsion 2x45s/10', 'torsion 2x60s/10')),
      SS('Stabilité & rotation', 'muscu', X('g', 'pallof 3x10/45', 'pallof 3x12/45', 'pallof 4x12/45'), X('g', 'deadbug 3x30s/30', 'deadbug 3x40s/30', 'birddog 4x10/30'), X(null, 'medrot 3x6/60', 'medrot 4x6/60', 'medrot 5x6/60'), X('fb', 'glutepont1 3x10/45', 'glutepont1 3x12/45', 'sdtr 4x8/90'), X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'))] },
  tir: { ...O('tir'), cat: 'precision', key: ['gainage'],
    seances: [SS('Stabilité & gainage', 'muscu', X('g', 'gainage 3x30s/30', 'gainage 3x45s/30', 'gainage 4x60s/30'), X('g', 'gainlat 2x20s/30', 'gainlat 2x30s/30', 'gainlat 3x40s/30'), X('g', 'deadbug 3x30s/30', 'deadbug 3x40s/30', 'birddog 4x10/30'), X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'), X(null, 'tenue 3x20s/30', 'tenue 4x30s/30', 'tenue 5x45s/30')),
      SS('Épaules & poignets', 'muscu', X(null, 'rotext 2x15/45', 'rotext 3x15/45', 'rotext 3x15/45'), X(null, 'bandpa 2x15/45', 'bandpa 3x15/45', 'ytw 3x8/30'), X(null, 'oiseauel 2x15/45', 'oiseauel 3x15/45', 'facepull 3x15/45'), X(null, 'poignet 2x15/45', 'poignet 3x15/45', 'poignet 3x20/45'), X('s', 'couetir 2x30s/10', 'couetir 2x30s/10', 'couetir 2x30s/10'), X('s', 'etirpoignet 2x20s/10', 'etirpoignet 2x20s/10', 'etirpoignet 2x20s/10'))] },
  aviron: { nom: 'Aviron', ic: '🚣', cat: 'endurance', key: ['force_bas', 'gainage', 'cardio'], qual: 'Puissance des jambes, chaîne postérieure, endurance, gainage', risques: 'Lombaires, côtes, poignets',
    tips: ['Les rameurs ont la plus forte fréquence de douleurs lombaires de tous les sportifs : gainage et dos en priorité.', 'Renforcer le haut du dos et le tronc, avec une bonne récupération, réduit le risque de blessure.', 'Augmentez progressivement le volume d’ergomètre, surtout l’hiver.'],
    src: [['Blessures de l’aviron (University of Rochester Medical Center)', 'https://www.urmc.rochester.edu/ortho/sports-medicine/rowing-injuries.shtml'], ['Prévenir les blessures en aviron (Boston Children’s Hospital)', 'https://bchcmg.tch.harvard.edu/sports-injury-prevention/rowing']],
    seances: [SS('Chaîne postérieure & dos', 'muscu', X('fb', 'sdtr 3x10/90', 'sdtr 4x8/90', 'sdt 5x5/150'), X('fb', 'goblet 3x10/90', 'squat 4x6/120', 'squat 5x5/150'), X('fh', 'rowinv 3x10/60', 'rowb 4x8/90', 'rowb 5x6/120'), X('g', 'birddog 3x8/30', 'deadbug 3x40s/30', 'hollow 4x30s/30'), X('g', 'superman 3x10/30', 'superman 3x12/30', 'superman 4x12/30'), X('s', 'ischios 2x40s/10', 'ischios 2x60s/10', 'ischios 3x60s/10')),
      SS('Ergomètre & gainage', 'hiit', X('c', 'rameur 4x60s/60', 'rameur 5x120s/60', 'rameur 6x180s/60'), X('g', 'gainage 3x30s/30', 'gainage 3x45s/30', 'gainage 4x60s/30'), X('g', 'gainlat 2x20s/30', 'gainlat 3x30s/30', 'gainlat 3x45s/30'), X(null, 'bandpa 2x15/45', 'facepull 3x15/45', 'ytw 3x10/30'), X('s', 'chatvache 1x60s/10', 'chatvache 2x60s/10', 'thoracique 2x45s/10'))] },
  triathlon: { nom: 'Triathlon', ic: '🏊', cat: 'endurance', key: ['cardio', 'force_bas', 'gainage'], qual: 'Endurance, économie de course, épaules de nageur, gainage', risques: 'Épaules, tendons d’Achille, genoux, lombaires',
    tips: ['Placez la musculation loin des séances clés de natation, vélo ou course.', 'Compensez le crawl par du renforcement de la coiffe et du haut du dos.', 'Mollets et chevilles solides limitent les blessures liées à la course.'],
    seances: [SS('Force pour l’endurance', 'muscu', X('fb', 'goblet 3x12/60', 'squat 4x8/90', 'squat 4x5/120'), X('fb', 'fentes 3x8/60', 'stepdown 3x10/45', 'pistol 3x5/90'), X('fh', 'rowinv 3x10/60', 'tractions 3x5/90', 'tractions 4x8/90'), X(null, 'molletexc 2x12/45', 'molletexc 3x12/45', 'molletexc 3x15/45'), X('g', 'gainage 3x30s/30', 'gainage 3x45s/30', 'gainage 4x60s/30')),
      SS('Épaules de nageur & tronc', 'muscu', X(null, 'rotext 2x15/45', 'rotext 3x15/45', 'ytw 3x10/30'), X(null, 'bandpa 2x15/45', 'bandpa 3x15/45', 'facepull 3x15/45'), X('g', 'deadbug 3x30s/30', 'deadbug 3x40s/30', 'hollow 4x30s/30'), X('fb', 'glutepont1 3x10/45', 'glutepont1 3x12/45', 'hipthrust 4x8/90'), X('s', 'pecsetir 2x30s/10', 'thoracique 2x45s/10', 'worlds 2x45s/10'))] },
  calisthenie: { nom: 'Street workout / calisthénie', ic: '🤸', cat: 'art', key: ['force_haut', 'gainage', 'force_bas'], qual: 'Force au poids du corps, gainage, équilibre sur les mains', risques: 'Épaules, coudes, poignets',
    tips: ['Progressez par variantes : pompes inclinées → pompes → pieds surélevés → en équilibre.', 'Pour obtenir sa première traction : élastique, puis tractions négatives lentes.', 'Échauffez bien poignets et épaules avant l’équilibre sur les mains.'],
    seances: [SS('Poussée & tirage', 'muscu', X('fh', 'pompeincl 3x10/60', 'pompe 4x12/60', 'pompedecl 4x12/60'), X('fh', 'tracelast 3x6/90', 'tractions 4x6/120', 'tractions 5x10/120'), X('fh', 'pompediam 3x6/60', 'dips 4x8/90', 'dips 5x12/90'), X('fh', 'rowinv 3x10/60', 'rowinv 4x12/60', 'negtraction 4x5/120'), X('g', 'gainage 3x30s/30', 'hollow 3x30s/30', 'lsit 4x15s/60')),
      SS('Figures & jambes', 'muscu', X('fh', 'pompedecl 3x8/60', 'atr 4x20s/60', 'hspu 4x4/120'), X('fb', 'goblet 3x12/60', 'fentes 4x10/60', 'pistol 4x5/90'), X('g', 'releve 3x8/60', 'suspjambes 3x8/60', 'suspjambes 4x12/60'), X('fb', 'squatjump 3x8/60', 'tuckjump 4x8/60', 'broadjump 4x4/90'), X('s', 'squatprof 2x45s/10', 'pigeon 2x60s/10', 'ecart 3x60s/10'))] },
  danse: { nom: 'Danse', ic: '💃', cat: 'art', key: ['souplesse', 'gainage', 'force_bas'], qual: 'Souplesse, équilibre, gainage, force des chevilles, sauts', risques: 'Chevilles, tendon d’Achille, hanches, lombaires',
    tips: ['Le renforcement des mollets et de l’équilibre protège les chevilles, très sollicitées.', 'Un bon gainage permet de tenir les lignes et de sauter sans cambrer.', 'La souplesse se travaille muscles chauds, sans à-coups.'],
    seances: [SS('Équilibre & pointes', 'muscu', X(null, 'equilibre 3x30s/20', 'equilibre 3x45s/20', 'equilibre 4x45s/20'), X(null, 'molletexc 2x12/45', 'molletexc 3x15/45', 'molletexc 4x15/45'), X('fb', 'glutepont1 3x10/45', 'pistol 3x3/90', 'pistol 4x5/90'), X('g', 'deadbug 3x30s/30', 'hollow 3x30s/30', 'lsit 4x10s/60'), X('s', 'kickel 2x6/30', 'kickel 3x8/30', 'kickel 4x10/30')),
      SS('Souplesse & sauts', 'mobilite', X('s', 'ecart 2x30s/15', 'ecart 3x45s/15', 'ecart 3x60s/15'), X('s', 'fentebasse 2x40s/10', 'pigeon 2x45s/10', 'pigeon 3x60s/10'), X('s', 'ischios 2x40s/10', 'ischios 2x60s/10', 'ischios 3x60s/10'), X('fb', 'squatjump 3x6/60', 'tuckjump 3x8/60', 'bondlat 4x8/60'), X('c', 'jj 3x30s/30', 'jj 4x45s/30', 'corde 4x60s/30'))] },
  sprint: { nom: 'Sprint / athlétisme', ic: '🏃', cat: 'art', key: ['force_bas', 'gainage'], qual: 'Vitesse, puissance, raideur des chevilles, ischios solides', risques: 'Ischios, tendon d’Achille, mollets',
    tips: ['La vitesse se travaille en début de séance, frais, avec une récupération complète entre les sprints.', 'Le Nordic hamstring protège les ischios, les muscles les plus souvent blessés en sprint.', 'La force maximale des jambes nourrit la puissance de départ.'],
    seances: [SS('Vitesse & départs', 'course', X('c', 'departs 4x5s/90', 'departs 6x5s/120', 'departs 8x5s/150'), X(null, 'skipping 2x20s/30', 'skipping 3x20s/30', 'bondissantes 4x20s/60'), X('fb', 'squatjump 3x6/60', 'boxjump 4x5/90', 'broadjump 5x4/90'), X(null, 'nordic 2x3/90', 'nordic 3x5/90', 'nordic 3x8/90'), X(null, 'molletexc 2x12/45', 'molletexc 3x12/45', 'molletexc 3x15/45')),
      SS('Force des jambes', 'muscu', X('fb', 'goblet 3x10/90', 'squat 4x5/150', 'squat 5x3/180'), X('fb', 'glutepont1 3x10/45', 'hipthrust 4x6/120', 'hipthrust 5x5/150'), X('fb', 'sdtr 3x10/90', 'sdtr 4x6/120', 'sdtr 4x5/150'), X('fb', 'fentes 3x8/60', 'fentes 4x8/90', 'bondlat 4x8/60'), X('g', 'gainage 3x30s/30', 'hollow 3x30s/30', 'pallof 4x10/45'))] }
};
// exercice ajouté quand le test montre un point faible (score ≤ 2/5) sur une qualité clé du sport
const QFIX = { force_haut: X('fh', 'pompeincl 2x8/60', 'pompe 3x10/60', 'pompe 3x15/60'), force_bas: X('fb', 'chaise 2x30s/45', 'goblet 3x12/60', 'fentes 3x10/60'), gainage: X('g', 'gainage 2x20s/30', 'gainage 3x30s/30', 'gainage 3x45s/30'),
  souplesse: X('s', 'worlds 2x40s/10', 'worlds 2x45s/10', 'worlds 3x45s/10'), cardio: X('c', 'jj 3x30s/30', 'corde 3x60s/30', 'corde 4x90s/30') };
OBJ.sport = 'Préparation sportive';
Object.entries(SPEC).forEach(([k, s]) => {
  const p = { id: 'sp_' + k, spec: k, nom: `Préparation ${s.nom}`, obj: 'sport', niv: 2, sem: 6, freq: 2, mat: 'aucun', ic: s.ic,
    desc: `Préparation physique spécifique : ${s.qual.toLowerCase()}. Prévention : ${s.risques.toLowerCase()}. 3 niveaux, ajustés à votre test.`,
    prog: 'À faire 2 fois par semaine en plus de votre pratique, à distance des matchs. Changez de niveau quand tout devient facile.' };
  Object.defineProperty(p, 'seances', { get: () => specSeances(k), enumerable: true });
  PROGRAMS.push(p);
});

// ===================== ÉCHELLES DE PROGRESSION (poids du corps) =====================
// Du plus facile au plus dur. Quand toutes les séries atteignent le plafond, l'appli propose la variante suivante.
const LADDERS = [
  ['pompemur', 'pompeincl', 'pompegenoux', 'demipompe', 'pompe', 'pompe1demi', 'pompediam', 'pompedecl', 'pompearch', 'pompeexp'],
  ['rowinv', 'negtraction', 'tractions'],
  ['squatchaise', 'fentes', 'bulgare', 'pistol'],
  ['dipschaise', 'dips'],
  ['pikepush', 'hspu'],
  ['gainage', 'hollow']
];
const LADDER_CAP = { pistol: 8, pompearch: 10, tractions: 12, negtraction: 6, hspu: 8, dips: 15, gainage: 60, hollow: 45 };
const TEMPO = { lent: ['⏬', 'Descente lente (3 s), remontée normale'], pause: ['⏸', 'Pause 1 s en position contractée'], explosif: ['⚡', 'Montée explosive, réception contrôlée'] };

// ===================== PROGRAMMES « OBJECTIF » (pompes, tractions, course) =====================
// Les répétitions sont exprimées en fraction de votre maximum actuel (test ou meilleure série récente) :
// le programme suit automatiquement vos progrès. ifMax = exercice réservé à une plage de niveau.
const P = (mv, pyr, rest = 45, extra = {}) => Object.assign({ mv, sets: pyr.length, reps: 0, pyr, rest }, extra);
const PCT = (mv, sets, pct, rest = 75, extra = {}) => Object.assign({ mv, sets, reps: 0, pct, rest }, extra);
const MAXT = (mv, extra = {}) => Object.assign({ mv, sets: 1, reps: 0, test: true, rest: 120 }, extra);
const wk = (n, fn) => Array.from({ length: n }, (_, w) => fn(w + 1));
const PYR = (top, f) => { const up = [.25, .4, .55, .7, .85].slice(0, top).map(x => +(x * f).toFixed(3)); return up.concat(up.slice(0, -1).reverse()); };
const DELOAD = w => w === 4 ? .7 : 1 + (w > 4 ? w - 2 : w - 1) * .04;
PROGRAMS.push(
  { id: 'objpompes', nom: 'Objectif pompes', obj: 'muscle', niv: 1, sem: 6, freq: 3, mat: 'aucun', ic: '💥', base: 'pompe',
    desc: 'Augmenter votre maximum de pompes : pyramides, isométrie, descentes lentes, puis pompes lestées. Les séries s’adaptent à votre maximum actuel.',
    prog: 'Chaque séance est calculée sur votre meilleur score récent : plus vous progressez, plus les pyramides montent. Semaine 4 allégée, tests de maximum en semaines 3 et 6. Lest à partir de 30 pompes.',
    weeks: wk(6, w => { const f = DELOAD(w), base = { of: 'pompe' }; return [
      { nom: `Sem. ${w} · Pyramide`, sport: 'muscu', week: w, key: `p${w}a`, items: [T('jj', 1, 60, 20), T('epaulesmob', 1, 45, 15),
        P('pompe', PYR(w >= 5 ? 5 : 4, f), 45, base), T('pompeiso', 3, 10 + 5 * Math.min(w, 4), 60), T('gainage', 2, 40, 30), T('diaphragme', 1, 90, 0)] },
      { nom: `Sem. ${w} · Force & technique`, sport: 'muscu', week: w, key: `p${w}b`, items: [T('jj', 1, 60, 20),
        I('pompeneg', 4, 5, 90, { of: 'pompe', ifMax: [0, 12] }), PCT('pompe', 5, .5 * f, 90, { of: 'pompe', ifMax: [6, 999], tempo: 'lent' }),
        PCT('pompediam', 3, .35 * f, 75, { of: 'pompe', ifMax: [15, 999] }), PCT('pompedecl', 3, .4 * f, 75, { of: 'pompe', ifMax: [22, 999] }),
        I('pompeleste', 4, 8, 120, { of: 'pompe', ifMax: [30, 999] }), I('dipschaise', 3, 10, 60), T('hollow', 3, 25, 30)] },
      w === 3 || w === 6
        ? { nom: `Sem. ${w} · Test du maximum`, sport: 'muscu', week: w, key: `p${w}c`, items: [T('jj', 2, 45, 30), I('pompe', 2, 5, 60), MAXT('pompe', { of: 'pompe' }), T('pecsetir', 1, 45, 0)] }
        : { nom: `Sem. ${w} · Volume en échelle`, sport: 'muscu', week: w, key: `p${w}c`, items: [T('jj', 1, 60, 20),
          P('pompe', [.2, .3, .4, .2, .3, .4, .2, .3, .4].map(x => +(x * f).toFixed(3)), 30, base), PCT('pikepush', 3, .3, 75, { of: 'pompe', ifMax: [10, 999] }), T('pompeiso', 2, 20, 45), T('pecsetir', 1, 45, 0)] }
    ]; }) },
  { id: 'objtractions', nom: 'Objectif tractions', obj: 'force', niv: 1, sem: 8, freq: 3, mat: 'aucun', ic: '🧗', base: 'tractions',
    desc: 'De zéro à vos premières tractions, ou de 5 à 15 et plus : tenues isométriques, négatives, pyramides, puis tractions lestées. Barre de traction nécessaire.',
    prog: 'Moins de 3 tractions : isométrie, négatives et tractions assistées. Dès 3 : pyramides et volume. À partir de 10 : lest. Tests en semaines 4 et 8.',
    weeks: wk(8, w => { const f = DELOAD(w), base = { of: 'tractions' }; return [
      { nom: `Sem. ${w} · Pyramide`, sport: 'muscu', week: w, key: `t${w}a`, items: [T('epaulesmob', 1, 45, 15), I('tracscap', 2, 8, 60),
        T('traciso', 4, 10 + 3 * Math.min(w, 5), 90, ), I('negtraction', 4, 3, 120, { of: 'tractions', ifMax: [0, 4], tempo: 'lent' }),
        P('tractions', PYR(w >= 5 ? 5 : 4, f), 75, { of: 'tractions', ifMax: [3, 999] }), I('rowinv', 3, 10, 75), T('suspjambes', 2, 20, 45)].map(it => it.mv === 'traciso' ? Object.assign(it, { of: 'tractions', ifMax: [0, 5] }) : it) },
      { nom: `Sem. ${w} · Force`, sport: 'muscu', week: w, key: `t${w}b`, items: [T('epaulesmob', 1, 45, 15),
        I('tracassist', 4, 6, 90, { of: 'tractions', ifMax: [0, 4] }), I('tracdemi', 4, 5, 90, { of: 'tractions', ifMax: [0, 6] }),
        PCT('tracneutre', 4, .55 * f, 120, { of: 'tractions', ifMax: [3, 999] }), I('tracleste', 5, 4, 150, { of: 'tractions', ifMax: [10, 999] }),
        I('tirhoriz', 3, 10, 75), I('marteau', 3, 10, 60), T('hollow', 3, 25, 30)] },
      w === 4 || w === 8
        ? { nom: `Sem. ${w} · Test du maximum`, sport: 'muscu', week: w, key: `t${w}c`, items: [T('epaulesmob', 1, 45, 15), I('tracscap', 2, 6, 60), MAXT('tractions', { of: 'tractions' }), T('pecsetir', 1, 45, 0)] }
        : { nom: `Sem. ${w} · Volume`, sport: 'muscu', week: w, key: `t${w}c`, items: [T('epaulesmob', 1, 45, 15),
          PCT('tracsup', 6, .4 * f, 90, { of: 'tractions', ifMax: [3, 999] }), I('negtraction', 3, 3, 120, { of: 'tractions', ifMax: [0, 8], tempo: 'lent' }),
          T('traciso', 3, 20, 90, ), I('rowinv', 3, 12, 60), I('tracscap', 2, 10, 45)].map(it => it.mv === 'traciso' ? Object.assign(it, { of: 'tractions', ifMax: [0, 7] }) : it) }
    ]; }) },
  { id: 'objcourse', nom: 'Objectif course — plus vite, plus loin', obj: 'endurance', niv: 2, sem: 8, freq: 3, mat: 'aucun', ic: '⚡',
    desc: 'Pour courir déjà 30 min sans s’arrêter et vouloir progresser : fractionné court puis long, seuil, sortie longue, renforcement du coureur. Allures calculées à partir de votre VMA.',
    prog: 'Le fractionné passe des 30/30 aux 400 puis 800 m, le seuil s’allonge, la sortie longue gagne 5 min par semaine. Semaine 4 allégée, test 5 km en semaines 4 et 8.',
    weeks: wk(8, w => {
      const frac = [null, '2 × 6 × 30/30 à VMA, 3 min de récup entre les blocs', '2 × 8 × 30/30 à VMA, 3 min de récup entre les blocs', '2 × 10 × 30/30 à VMA, 3 min de récup entre les blocs', null, '6 × 400 m à VMA, récup 1 min 30 trottinée', '8 × 400 m à VMA, récup 1 min 30 trottinée', '5 × 800 m à 95 % VMA, récup 2 min'][w];
      const seuil = [null, '3 × 6 min à allure seuil, récup 2 min', '3 × 8 min à allure seuil, récup 2 min', '2 × 12 min à allure seuil, récup 3 min', '20 min en endurance + 4 lignes droites', '2 × 15 min à allure seuil, récup 3 min', '3 × 10 min à allure seuil, récup 2 min', '25 min continu à allure seuil'][w];
      const long = [null, 45, 50, 55, 40, 60, 65, 70, 45][w];
      return [
        w === 4 || w === 8
          ? { nom: `Sem. ${w} · Test 5 km`, sport: 'course', ref: 'fc', week: w, key: `c${w}a`, blocks: [B('Échauffement', '15 min footing + gammes + 3 accélérations progressives'), B('Test', '5 km chrono à fond mais régulier : partez à votre allure 10 km et accélérez sur le dernier km'), B('Retour au calme', '10 min footing lent')] }
          : { nom: `Sem. ${w} · Fractionné`, sport: 'course', ref: 'fc', week: w, key: `c${w}a`, blocks: [B('Échauffement', '20 min footing + gammes (talons-fesses, skipping, montées de genoux) + 3 accélérations'), B('Corps', frac), B('Retour au calme', '10 min footing lent')] },
        { nom: `Sem. ${w} · Seuil + renfo`, sport: 'course', ref: 'seuil', week: w, key: `c${w}b`, blocks: [B('Échauffement', '15 min en endurance fondamentale'), B('Corps', seuil), B('Renfo coureur', '2 tours : 12 fentes par jambe, 15 montées sur la pointe des pieds par jambe, 30 s de gainage, 10 sauts sur place')] },
        { nom: `Sem. ${w} · Sortie longue`, sport: 'course', ref: 'sl', week: w, key: `c${w}c`, blocks: [B('Corps', `${long} min en endurance fondamentale${w >= 5 && w !== 8 ? ', les 10 dernières minutes à allure 10 km' : ''}`)] }
      ]; }) }
);

// ---- Ajouts v9.1 : exercices courants qui manquaient (poulie, unilatéral, machines, variantes connues)
// MX(id, nom, nom anglais / alias, groupe, matériel, niveau, muscles, [étapes], [erreurs], conseil, dose)
const MX = (id, n, en, g, mat, niv, mu, how, err, tip, dose) => { M('muscu', id, n, g, mat, niv, mu, how, err, tip, dose); LIB.at(-1).en = en; };
MX('pullopoulie', 'Pull-over à la poulie', 'Cable pullover, straight-arm pulldown', 'Dos', 'Poulie haute + barre ou corde', 1, 'Grand dorsal, grand rond, triceps (long chef)',
  ['Face à la poulie haute, un pas en arrière, buste légèrement penché, bras presque tendus.', 'Ramenez la barre (ou la corde) en arc de cercle jusqu’aux cuisses, en serrant les dorsaux.', 'Remontez lentement jusqu’à sentir l’étirement sous les aisselles.'],
  ['Plier les coudes (ça devient un pushdown triceps)', 'Se servir du buste pour lancer la charge'], 'Pensez à « pousser la barre vers les poches » : les bras restent des leviers, ce sont les dorsaux qui travaillent.', '3 × 12–15, repos 75 s');
MX('pullopouliebanc', 'Pull-over à la poulie allongé sur banc', 'Lying cable pullover', 'Dos', 'Poulie basse + banc', 2, 'Grand dorsal, pectoraux, triceps (long chef)',
  ['Allongé sur un banc, tête du côté de la poulie basse, barre ou corde bras tendus derrière la tête.', 'Ramenez la barre au-dessus de la poitrine en gardant les bras presque tendus.', 'Repartez lentement vers l’arrière jusqu’à l’étirement.'],
  ['Cambrer le bas du dos', 'Descendre trop loin (épaules)'], 'Tension constante grâce à la poulie, idéal en fin de séance dos.', '3 × 12–15, repos 75 s');
MX('marteaupoulie1', 'Curl marteau un bras à la poulie', 'Single-arm cable hammer curl', 'Bras', 'Poulie basse + corde ou poignée', 1, 'Brachial, brachio-radial, biceps',
  ['De profil ou face à la poulie basse, une poignée (ou un bout de corde) en prise neutre, pouce vers le haut.', 'Fléchissez le coude en le gardant collé au corps.', 'Redescendez lentement jusqu’au bras tendu.'],
  ['Avancer le coude', 'Tourner le poignet en supination'], 'Prise marteau = épaisseur du bras et avant-bras. Faites le bras faible en premier.', '3 × 10–12 par bras, repos 60 s');
MX('curlpoulie1', 'Curl un bras à la poulie', 'Single-arm cable curl', 'Bras', 'Poulie basse + poignée', 1, 'Biceps',
  ['Face à la poulie basse, poignée en supination, coude contre le flanc.', 'Montez jusqu’à la contraction complète du biceps.', 'Redescendez en 2–3 s.'],
  ['Balancer le buste', 'Remonter le coude vers l’avant'], 'La poulie garde la tension en bas, là où l’haltère « décroche ».', '3 × 10–12 par bras, repos 60 s');
MX('curlbayes', 'Curl bayésien (poulie derrière soi)', 'Bayesian cable curl', 'Bras', 'Poulie basse + poignée', 2, 'Biceps (long chef étiré)',
  ['Dos à la poulie basse, un pas en avant, bras tiré en arrière du corps.', 'Fléchissez le coude sans avancer l’épaule.', 'Revenez lentement jusqu’à l’étirement complet du biceps.'],
  ['Laisser l’épaule partir vers l’avant', 'Charge trop lourde'], 'Le biceps travaille étiré : excellent pour l’hypertrophie.', '3 × 10–12 par bras, repos 60 s');
MX('tricroise', 'Extension triceps croisée à la poulie', 'Cross-body cable triceps extension', 'Bras', 'Poulies hautes', 2, 'Triceps',
  ['Entre deux poulies hautes, poignées croisées (main droite tient la poulie gauche).', 'Tendez les bras vers l’extérieur et le bas en gardant les coudes fixes.', 'Revenez lentement.'],
  ['Bouger les coudes', 'Pencher le buste'], 'Sans poignée, tenez directement les boules d’arrêt des câbles.', '3 × 12–15, repos 60 s');
MX('kickpoulie', 'Kickback triceps à la poulie', 'Cable triceps kickback', 'Bras', 'Poulie basse', 1, 'Triceps',
  ['Buste penché, poignée de la poulie basse dans une main, coude collé au flanc.', 'Tendez le bras vers l’arrière jusqu’à l’alignement complet.', 'Revenez jusqu’à 90° de coude.'],
  ['Coude qui descend', 'Élan du bras'], 'Tension constante, contrairement au kickback haltère.', '3 × 12–15 par bras, repos 45 s');
MX('devpoulie1', 'Développé un bras à la poulie', 'Single-arm cable chest press', 'Pectoraux', 'Poulie à hauteur de poitrine', 1, 'Pectoraux, triceps, gainage',
  ['Dos à la poulie, une poignée à hauteur de poitrine, pieds décalés.', 'Poussez vers l’avant en gardant le buste face à l’avant (anti-rotation).', 'Revenez jusqu’à l’étirement du pectoral.'],
  ['Tourner le buste', 'Coude trop haut'], 'Travail du pec + gainage rotatif en même temps.', '3 × 10–12 par bras, repos 60 s');
MX('visavis', 'Vis-à-vis (écarté poulie haute)', 'Cable crossover, high-to-low cable fly', 'Pectoraux', 'Poulies hautes', 1, 'Bas et milieu des pectoraux',
  ['Entre deux poulies hautes, un pas en avant, coudes légèrement fléchis.', 'Ramenez les mains devant le bas de la poitrine en arc de cercle.', 'Revenez lentement jusqu’à l’étirement.'],
  ['Pousser au lieu d’écarter', 'Changer l’angle des coudes'], 'Croisez légèrement les mains en fin de mouvement pour une contraction maximale.', '3 × 12–15, repos 60 s');
MX('pendlay', 'Rowing Pendlay', 'Pendlay row', 'Dos', 'Barre', 3, 'Milieu du dos, grand dorsal, lombaires',
  ['Buste parallèle au sol, barre posée au sol sous les épaules.', 'Tirez explosivement la barre jusqu’au bas des pectoraux.', 'Reposez-la au sol à chaque répétition.'],
  ['Redresser le buste pour tirer', 'Dos rond'], 'Chaque répétition repart de l’arrêt : idéal pour la force.', '4 × 5–8, repos 2 min');
MX('sealrow', 'Rowing allongé sur banc (seal row)', 'Seal row, chest-supported barbell row', 'Dos', 'Banc haut + barre ou haltères', 2, 'Milieu du dos, grand dorsal, arrière d’épaule',
  ['Allongé à plat ventre sur un banc surélevé, bras tendus vers le sol.', 'Tirez la barre ou les haltères jusqu’au banc.', 'Redescendez bras tendus.'],
  ['Décoller la poitrine du banc', 'Amplitude réduite'], 'Aucune contrainte sur le bas du dos : parfait en cas de lombaires fragiles.', '3 × 8–12, repos 90 s');
MX('rowappui', 'Rowing haltères poitrine appuyée', 'Chest-supported dumbbell row, incline dumbbell row', 'Dos', 'Haltères + banc incliné', 1, 'Milieu du dos, grand dorsal, arrière d’épaule',
  ['Allongé sur le ventre sur un banc à 30–45°, un haltère dans chaque main.', 'Tirez les coudes vers l’arrière en serrant les omoplates.', 'Redescendez lentement.'],
  ['Hausser les épaules', 'Décoller la poitrine'], 'Variante simple et sans triche du rowing.', '3 × 10–12, repos 90 s');
MX('krocrow', 'Rowing Kroc', 'Kroc row, heavy one-arm dumbbell row', 'Dos', 'Haltère + banc', 3, 'Grand dorsal, trapèzes, avant-bras',
  ['Une main en appui sur un banc, haltère lourd dans l’autre main.', 'Tirez fort avec un léger mouvement du buste autorisé.', 'Enchaînez beaucoup de répétitions.'],
  ['Dos rond', 'Tourner tout le buste'], 'Haltère lourd, séries longues (15–25) : force et prise.', '2 × 15–25 par bras, repos 2 min');
MX('meadows', 'Rowing Meadows', 'Meadows row, landmine one-arm row', 'Dos', 'Barre + landmine', 3, 'Grand dorsal, arrière d’épaule, milieu du dos',
  ['De profil à une barre en landmine, prise sur le bout du manchon.', 'Buste penché, tirez le coude haut et vers l’arrière.', 'Redescendez jusqu’à l’étirement.'],
  ['Arrondir le dos', 'Tirer avec le biceps'], 'Grosse amplitude et étirement du grand dorsal.', '3 × 8–12 par bras, repos 90 s');
MX('tirage1genou', 'Tirage vertical un bras à genoux', 'Half-kneeling single-arm lat pulldown', 'Dos', 'Poulie haute + poignée', 1, 'Grand dorsal',
  ['À genoux sous une poulie haute, une poignée au-dessus de la tête.', 'Tirez le coude vers la hanche.', 'Remontez jusqu’à l’étirement complet.'],
  ['Tourner le buste', 'Tirer avec la main au lieu du coude'], 'Excellent pour corriger un déséquilibre gauche/droite.', '3 × 10–12 par bras, repos 60 s');
MX('tracmachine', 'Tractions à la machine assistée', 'Assisted pull-up machine', 'Dos', 'Machine', 1, 'Grand dorsal, biceps',
  ['Genoux sur la plateforme, poids d’assistance choisi.', 'Tirez jusqu’au menton au-dessus de la barre.', 'Redescendez bras tendus.'],
  ['Assistance trop forte', 'Demi-amplitude'], 'Notez l’assistance en kg négatif (ex. −20) : moins d’aide = progrès.', '3 × 8–12, repos 90 s');
MX('dipsmachine2', 'Dips à la machine assistée', 'Assisted dip machine', 'Pectoraux', 'Machine', 1, 'Triceps, bas des pectoraux',
  ['Genoux sur la plateforme, mains sur les poignées.', 'Descendez jusqu’aux coudes à 90°.', 'Remontez sans verrouiller.'],
  ['Descendre trop bas', 'Épaules qui montent'], 'Diminuez l’assistance au fil des semaines.', '3 × 8–12, repos 90 s');
MX('yraise', 'Élévation en Y (Y raise)', 'Y raise, incline Y raise', 'Épaules', 'Haltères légers + banc incliné', 1, 'Trapèzes inférieurs, arrière d’épaule, coiffe',
  ['Allongé sur le ventre sur un banc incliné, haltères légers, pouces vers le haut.', 'Montez les bras en Y dans le prolongement du corps.', 'Redescendez lentement.'],
  ['Charge trop lourde', 'Hausser les épaules'], 'Santé des épaules et posture : très léger, très contrôlé.', '3 × 12–15, repos 45 s');
MX('luraise', 'Lu raise', 'Lu raise, lateral-to-front raise', 'Épaules', 'Disques ou haltères légers', 2, 'Épaules (avant et milieu), trapèzes',
  ['Debout, poids légers, bras tendus pouces vers le haut.', 'Montez les bras sur les côtés jusqu’au-dessus de la tête.', 'Redescendez lentement.'],
  ['Charge trop lourde', 'Cambrer le dos'], 'Rendu célèbre par l’haltérophile Lu Xiaojun : mobilité + épaules solides.', '3 × 10–12, repos 60 s');
MX('zpress', 'Z press (développé assis au sol)', 'Z press', 'Épaules', 'Barre ou haltères', 3, 'Épaules, triceps, gainage',
  ['Assis au sol jambes tendues, dos droit sans appui.', 'Poussez la charge au-dessus de la tête.', 'Redescendez sous le menton.'],
  ['S’arrondir vers l’arrière', 'Charge trop lourde'], 'Impossible de tricher avec les jambes : gainage obligatoire.', '3 × 6–10, repos 2 min');
MX('vikingpress', 'Développé viking (landmine)', 'Viking press, landmine shoulder press', 'Épaules', 'Barre + landmine + poignée', 2, 'Épaules, triceps, trapèzes',
  ['Face au bout de la barre en landmine, poignée en prise neutre à hauteur d’épaules.', 'Poussez vers le haut jusqu’aux bras tendus.', 'Redescendez contrôlé.'],
  ['Cambrer', 'Demi-amplitude'], 'Trajectoire en arc, plus douce pour les épaules qu’un développé militaire.', '3 × 8–12, repos 90 s');
MX('elevpouliedos', 'Élévation latérale à la poulie derrière le dos', 'Behind-the-back cable lateral raise', 'Épaules', 'Poulie basse', 2, 'Épaules (milieu)',
  ['Dos à la poulie basse, câble qui passe derrière vous, poignée dans la main opposée.', 'Montez le bras sur le côté jusqu’à l’horizontale.', 'Redescendez lentement.'],
  ['Hausser l’épaule', 'Coude trop plié'], 'Le muscle travaille dès le bas du mouvement.', '3 × 12–15 par bras, repos 45 s');
MX('oiseaupoulie1', 'Oiseau un bras à la poulie', 'Single-arm cable reverse fly', 'Épaules', 'Poulie', 1, 'Arrière d’épaule',
  ['De profil à une poulie à hauteur d’épaules, poignée dans la main opposée.', 'Ouvrez le bras vers l’arrière, coude légèrement fléchi.', 'Revenez lentement.'],
  ['Tourner le buste', 'Tirer avec le dos'], 'Léger et contrôlé : l’arrière d’épaule est un petit muscle.', '3 × 12–15 par bras, repos 45 s');
MX('beltsquat', 'Belt squat', 'Belt squat', 'Cuisses', 'Machine belt squat ou ceinture de lest', 2, 'Quadriceps, fessiers',
  ['Ceinture autour des hanches, charge suspendue entre les jambes.', 'Descendez en squat, buste droit.', 'Remontez en poussant dans le sol.'],
  ['Genoux qui rentrent', 'Amplitude réduite'], 'Zéro charge sur la colonne : idéal si le dos est fragile.', '4 × 8–12, repos 2 min');
MX('presse1', 'Presse à cuisses une jambe', 'Single-leg leg press', 'Cuisses', 'Presse à cuisses', 2, 'Quadriceps, fessiers',
  ['Un pied au centre de la plateforme, l’autre au sol ou replié.', 'Descendez jusqu’à 90° de genou.', 'Poussez sans verrouiller le genou.'],
  ['Bassin qui décolle', 'Genou qui rentre'], 'Égalise les deux jambes.', '3 × 10–12 par jambe, repos 90 s');
MX('hipthrustm', 'Hip thrust à la machine', 'Hip thrust machine, glute drive', 'Fessiers', 'Machine', 1, 'Fessiers, ischios',
  ['Dos contre le dossier, ceinture ou coussin sur les hanches.', 'Poussez les hanches vers le haut et serrez les fessiers 1 s.', 'Redescendez contrôlé.'],
  ['Cambrer au lieu d’étendre la hanche', 'Pieds trop loin'], 'Menton rentré, regard vers l’avant.', '3 × 10–15, repos 90 s');
MX('hipthrust1', 'Hip thrust une jambe', 'Single-leg hip thrust', 'Fessiers', 'Banc', 2, 'Fessiers, ischios',
  ['Haut du dos sur un banc, un pied au sol, l’autre jambe levée.', 'Montez les hanches jusqu’à l’alignement épaules-genou.', 'Redescendez sans poser les fesses.'],
  ['Bassin qui bascule', 'Pousser avec le dos'], 'Ajoutez un haltère sur la hanche pour progresser.', '3 × 10–12 par jambe, repos 60 s');
MX('abdpoulie', 'Abduction de hanche à la poulie', 'Cable hip abduction', 'Fessiers', 'Poulie basse + sangle de cheville', 1, 'Moyen fessier (abducteurs)',
  ['De profil à la poulie basse, sangle sur la cheville éloignée.', 'Écartez la jambe sur le côté sans pencher le buste.', 'Revenez lentement.'],
  ['Pencher le buste', 'Tourner le pied vers le haut'], 'Stabilise le genou et le bassin, utile pour les coureurs.', '3 × 12–15 par jambe, repos 45 s');
MX('revnordic', 'Nordic inversé (reverse nordic)', 'Reverse Nordic', 'Cuisses', 'Aucun', 2, 'Quadriceps (droit fémoral)',
  ['À genoux, buste droit, pieds calés.', 'Penchez-vous en arrière en gardant hanches et buste alignés.', 'Revenez en contractant les quadriceps.'],
  ['Casser au niveau des hanches', 'Descendre trop bas trop tôt'], 'Protège les genoux et les tendons. Commencez par une petite amplitude.', '3 × 6–10, repos 90 s');
MX('bulgareh', 'Fente bulgare aux haltères', 'Bulgarian split squat with dumbbells', 'Cuisses', 'Haltères + banc', 2, 'Quadriceps, fessiers, adducteurs',
  ['Pied arrière sur un banc, un haltère dans chaque main.', 'Descendez le genou arrière vers le sol.', 'Remontez en poussant dans le talon avant.'],
  ['Pied avant trop près', 'Genou qui rentre'], 'Buste penché = plus de fessiers ; buste droit = plus de quadriceps.', '3 × 8–12 par jambe, repos 90 s');
MX('valise', 'Marche valise (suitcase carry)', 'Suitcase carry', 'Abdos / gainage', 'Haltère ou kettlebell', 1, 'Obliques, gainage, avant-bras',
  ['Une charge lourde dans une seule main, comme une valise.', 'Marchez en restant parfaitement droit.', 'Changez de main à mi-parcours.'],
  ['Se pencher du côté de la charge', 'Hausser l’épaule'], 'Gainage latéral « de la vraie vie ».', '3 × 30–40 m par côté');
MX('rotlandmine', 'Rotation landmine (essuie-glace debout)', 'Landmine rotation, landmine 180', 'Abdos / gainage', 'Barre + landmine', 2, 'Obliques, gainage rotatif, épaules',
  ['Debout face à la barre en landmine, bout de la barre tenu bras tendus.', 'Amenez la barre vers une hanche en pivotant sur les pieds.', 'Repassez par le centre et allez de l’autre côté.'],
  ['Plier les bras', 'Tourner avec le bas du dos seulement'], 'Le mouvement part des hanches et des pieds.', '3 × 8–10 par côté, repos 60 s');
/* alias de recherche sur des exercices existants (noms courants en salle) */
const LIB_AL = { hyperext: 'hyperextension back extension', pulldownbt: 'pull over poulie pullover cable', pullopoulie: 'pullover pull down cable', marteaupoulie1: 'unilateral marteau poulie', curlbayes: 'curl poulie dos a la poulie', curlpoulie: 'curl cable', ecarte: 'cable fly poulie vis a vis', triceps: 'pushdown cable corde', tirhoriz: 'seated cable row rowing assis poulie', presse: 'leg press', abdmachine: 'abduction', sdt: 'deadlift', dc: 'bench press' };
Object.entries(LIB_AL).forEach(([id, a]) => { const m = LIB.find(x => x.id === id); if (m) m.al = a; });

// ---- Ajouts v10.0 : isométrie lourde et pliométrie pour des tendons solides (Rio 2015 ; Bohm, Mersmann & Arampatzis 2015)
MX('squatesp', 'Squat espagnol isométrique', 'Spanish squat isometric hold', 'Cuisses', 'Sangle ou gros élastique fixé', 2, 'Quadriceps, tendon rotulien',
  ['Sangle fixée à un poteau, passée derrière les genoux, pieds écartés largeur de hanches.', 'Reculez les fesses, tibias verticaux, et descendez à 60-90° de genou en vous laissant tenir par la sangle.', 'Tenez la position, quadriceps contractés fort, buste droit.'],
  ['Genoux qui passent devant les orteils', 'Tenir sans effort (trop facile = descendez plus bas ou ajoutez une charge)'], 'Le classique des tendinites rotuliennes : très forte charge sur le tendon, sans douleur au genou.', '5 × 45 s, repos 2 min');
LIB.at(-1).t = 45;
MX('molletisoL', 'Mollet isométrique lesté', 'Weighted isometric calf hold', 'Mollets', 'Smith machine, haltère ou sac lesté', 2, 'Mollets, tendon d’Achille',
  ['Debout, genoux tendus, charge lourde (Smith, haltère ou sac).', 'Montez sur l’avant des pieds à mi-hauteur.', 'Tenez immobile, sans redescendre.'],
  ['Talon qui redescend', 'Genoux pliés (soléaire) si vous visez le gastrocnémien'], 'Tendon d’Achille plus raide et plus solide : indispensable pour la course et les sauts.', '5 × 45 s, repos 2 min');
LIB.at(-1).t = 45;
MX('isomtp', 'Tirage isométrique mi-cuisse', 'Isometric mid-thigh pull', 'Chaîne postérieure', 'Barre bloquée dans un rack ou sangle', 3, 'Fessiers, ischios, quadriceps, dos, trapèzes',
  ['Barre bloquée à mi-cuisse (position de seconde traction), dos plat, épaules au-dessus de la barre.', 'Tirez le plus fort possible vers le haut, comme pour arracher la barre, sans qu’elle bouge.', 'Montée en force en 1 s, puis maximum 3 à 5 s.'],
  ['Dos rond', 'Tirer avec les bras'], 'Test et entraînement de la force maximale sans charge sur les articulations.', '5 × 5 s à fond, repos 2 min');
LIB.at(-1).t = 5;
MX('ponthold', 'Pont isométrique ischios (talons sur banc)', 'Isometric hamstring bridge hold', 'Ischios', 'Banc ou chaise', 1, 'Ischios, fessiers',
  ['Allongé, talons sur un banc, genoux légèrement fléchis.', 'Montez les hanches et tenez, en poussant les talons vers le bas.', 'Progression : une jambe, puis genou plus tendu.'],
  ['Crampes : rapprochez les fesses du banc', 'Cambrer le dos'], 'Ischios et tendons proximaux solides : prévention des déchirures en sprint.', '4 × 30 s, repos 60 s');
LIB.at(-1).t = 30;
MX('isowrist', 'Extension du poignet isométrique', 'Isometric wrist extension', 'Avant-bras', 'Haltère léger ou élastique', 1, 'Extenseurs du poignet, tendons du coude',
  ['Avant-bras posé sur la cuisse, paume vers le bas, poignet dépassant du genou.', 'Tenez un haltère poignet à plat (ou relevé), sans bouger.', 'Effort fort mais sans douleur au coude (> 3/10 : allégez).'],
  ['Serrer trop fort la poignée', 'Laisser tomber le poignet'], 'Référence pour le « tennis elbow » et les grimpeurs.', '5 × 45 s, repos 60 s');
LIB.at(-1).t = 45;
MX('isorotext', 'Rotation externe isométrique', 'Isometric shoulder external rotation', 'Épaules', 'Élastique ou mur', 1, 'Coiffe des rotateurs (infra-épineux)',
  ['Coude collé au corps, plié à 90°, élastique tiré vers l’extérieur.', 'Tenez l’avant-bras ouvert, sans bouger le coude.', 'Variante sans matériel : dos de la main contre un mur, poussez.'],
  ['Coude qui s’écarte', 'Hausser l’épaule'], 'Coiffe des rotateurs solide : épaules de nageurs, lanceurs, grimpeurs, combattants.', '4 × 30 s par bras, repos 45 s');
LIB.at(-1).t = 30;
MX('pogo', 'Pogo jumps (sauts chevilles raides)', 'Pogo hops', 'Mollets', 'Aucun', 2, 'Mollets, tendon d’Achille (raideur, réactivité)',
  ['Debout, genoux presque tendus.', 'Rebondissez sur l’avant des pieds, le plus vite et le plus haut possible, temps de contact très court.', 'Bras souples, réception silencieuse.'],
  ['Talons qui touchent le sol', 'Genoux qui plient beaucoup'], 'Le tendon devient un ressort : plus de vitesse pour la même énergie.', '4 × 20 sauts, repos 60 s');
