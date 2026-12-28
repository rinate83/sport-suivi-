/* v16.0 — Analyse vidéo du mouvement : moteur (sans écran, testable seul : tests/video.mjs).
   Le modèle de pose (MediaPipe, sur le téléphone) donne 33 points du corps à chaque image. Tout le reste est à Bogatyr :
   lissage, angles, fiches d'exercices, machine à états (comptage), calibration, score, fautes et conseils.
   Rien ne quitte le téléphone : ni image, ni vidéo, ni point de pose, ni score. */

// ---------- points utiles (numéros MediaPipe Pose) ----------
const VP = { nez: 0, epG: 11, epD: 12, coG: 13, coD: 14, poG: 15, poD: 16, haG: 23, haD: 24, geG: 25, geD: 26, chG: 27, chD: 28, taG: 29, taD: 30, piG: 31, piD: 32 };
const VA_SIDES = { G: { ep: 11, co: 13, po: 15, ha: 23, ge: 25, ch: 27, pi: 31 }, D: { ep: 12, co: 14, po: 16, ha: 24, ge: 26, ch: 28, pi: 32 } };
const VA_BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [27, 29], [28, 30]];
const vaClamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- géométrie ----------
// angle au point b (degrés), en 2D ou en 3D (coordonnées « monde » en mètres quand on les a)
function vaAng(a, b, c) {
  if (!a || !b || !c) return NaN; const ux = a.x - b.x, uy = a.y - b.y, uz = (a.z || 0) - (b.z || 0), vx = c.x - b.x, vy = c.y - b.y, vz = (c.z || 0) - (b.z || 0);
  const d = Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz); return d ? Math.acos(vaClamp((ux * vx + uy * vy + uz * vz) / d, -1, 1)) * 180 / Math.PI : NaN;
}
const vaMid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: ((a.z || 0) + (b.z || 0)) / 2 });
const vaDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// inclinaison d'un segment par rapport à la verticale de l'image (0° = debout), téléphone tenu droit
function vaTilt(bas, haut) { const dx = haut.x - bas.x, dy = bas.y - haut.y; return Math.atan2(Math.abs(dx), dy) * 180 / Math.PI; }
// écart signé du point p à la droite a–b, rapporté à la longueur a–b (positif = sous la droite, l'axe y de l'image descend)
function vaSag(a, p, b) { const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy); if (!L) return 0; const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (L * L), qy = a.y + t * dy; return (p.y - qy) / L; }

// ---------- lissage « One Euro » (Casiez 2012) : enlève le tremblement sans retarder les vrais mouvements ----------
function vaOneEuro(minC = 1.4, beta = 0.04, dC = 1.0) {
  let xp = null, dxp = 0, tp = null; const al = (c, dt) => { const r = 2 * Math.PI * c * dt; return r / (r + 1); };
  return (x, t) => { if (xp === null || !isFinite(xp)) { xp = x; tp = t; return x; } const dt = Math.max(1e-3, (t - tp) / 1000); tp = t;
    const dx = (x - xp) / dt; dxp = dxp + al(dC, dt) * (dx - dxp); const c = minC + beta * Math.abs(dxp); xp = xp + al(c, dt) * (x - xp); return xp; };
}
function vaSmoother() { const F = {}; return (pts, t, key) => pts.map((p, i) => { if (!p) return p; const k = key + i; F[k] = F[k] || [vaOneEuro(), vaOneEuro(), vaOneEuro()]; return { x: F[k][0](p.x, t), y: F[k][1](p.y, t), z: F[k][2](p.z || 0, t), v: p.v }; }); }

// ---------- base de mouvements Bogatyr (fiches) ----------
// Les seuils sont des VALEURS DE DÉPART, à calibrer sur des vidéos réelles. La calibration personnelle les ajuste dans des bornes sûres.
const VA_FICHES = {
  squat: {
    id: 'squat-poids-du-corps', nom: 'Squat', mv: 'xbodyweightsquat', mvAlt: 'squat', metric: 'genou', vue: 'diagonale',
    consigne: 'Pose ton téléphone debout, à 2–3 m, un peu en diagonale devant toi. Tout ton corps doit être visible, des pieds à la tête.',
    pts: ['ha', 'ge', 'ch'], tronc: true, buste: 58, sym: true, rapide: .55, cat: 'Jambes', place: 'Téléphone debout, tous les angles',
    seuils: { haut: 160, basCible: 95, basValide: 118, hyst: 8, phaseMin: 170, basValideMax: 128 },
    scoring: { amplitude: .4, tempo: .2, symetrie: .2, stabilite: .2 },
    zones: { genou: { variante: 'squatchaise', conseil: 'Descends seulement dans une amplitude sans douleur.' }, dos: { conseil: 'Garde le buste fier, arrête si le dos tire.' } },
    securite: ['Arrête la série si une douleur apparaît.', 'Garde les talons au sol pendant tout le mouvement.'],
    validation: { statut: 'à valider', precision: null, notes: 'Seuils de départ réglés sur séquences simulées ; à calibrer sur vidéos réelles.' }
  },
  squatchaise: {
    id: 'squat-chaise', nom: 'Squat sur chaise (amplitude réduite)', mv: 'squatchaise', metric: 'genou', vue: 'diagonale',
    consigne: 'Place une chaise derrière toi. Téléphone debout à 2–3 m, en diagonale devant toi, corps entier visible.',
    pts: ['ha', 'ge', 'ch'], tronc: true, buste: 58, sym: true, rapide: .55, cat: 'Jambes', place: 'Téléphone debout, tous les angles',
    seuils: { haut: 160, basCible: 105, basValide: 125, hyst: 8, phaseMin: 170, basValideMax: 135 },
    scoring: { amplitude: .35, tempo: .25, symetrie: .2, stabilite: .2 },
    zones: {}, securite: ['Arrête la série si une douleur apparaît.', 'Touche la chaise sans t’y laisser tomber.'],
    validation: { statut: 'à valider', precision: null, notes: 'Variante débutant / genou sensible.' }
  },
  pompe: {
    id: 'pompes', nom: 'Pompes', mv: 'pompe', metric: 'coude', vue: 'profil', horiz: true, ligne: 'ch',
    consigne: 'Pose ton téléphone au sol, à 2 m, sur le côté ou en biais : on doit te voir des mains aux pieds.',
    pts: ['ep', 'co', 'po', 'ha', 'ch'], gainage: true, rapide: .45, cat: 'Haut du corps', place: 'Téléphone au sol, de biais ou de profil', couche: true,
    calTop: 'Calibration : en haut, bras tendus, ne bouge plus 2 secondes', calRep: 'Maintenant : une pompe lente, aussi bas que tu peux sans douleur', depart: 'Mets-toi en position, bras tendus : c’est parti',
    seuils: { haut: 150, basCible: 85, basValide: 108, hyst: 8, phaseMin: 150, basValideMax: 118 },
    scoring: { amplitude: .45, tempo: .2, symetrie: 0, stabilite: .35 },
    zones: { poignet: { variante: 'pompegenoux', conseil: 'Mains un peu plus larges, et arrête si le poignet fait mal.' }, epaule: { variante: 'pompegenoux', conseil: 'Coudes à 45° du corps, sans forcer en bas.' } },
    securite: ['Arrête la série si une douleur apparaît.', 'Garde le corps gainé, de la tête aux pieds.'],
    validation: { statut: 'à valider', precision: null, notes: 'Vue de profil obligatoire pour l’alignement du corps.' }
  },
  pompegenoux: {
    id: 'pompes-genoux', nom: 'Pompes sur les genoux', mv: 'pompegenoux', metric: 'coude', vue: 'profil', horiz: true, ligne: 'ge',
    consigne: 'Pose ton téléphone au sol, à 2 m, sur le côté ou en biais : on doit te voir des mains aux genoux.',
    pts: ['ep', 'co', 'po', 'ha', 'ge'], gainage: true, rapide: .45, cat: 'Haut du corps', place: 'Téléphone au sol, de biais ou de profil', couche: true,
    calTop: 'Calibration : en haut, bras tendus, ne bouge plus 2 secondes', calRep: 'Maintenant : une pompe lente, aussi bas que tu peux sans douleur', depart: 'Mets-toi en position, bras tendus : c’est parti',
    seuils: { haut: 150, basCible: 90, basValide: 112, hyst: 8, phaseMin: 150, basValideMax: 122 },
    scoring: { amplitude: .45, tempo: .2, symetrie: 0, stabilite: .35 },
    zones: {}, securite: ['Arrête la série si une douleur apparaît.', 'Pose les genoux sur un tapis ou une serviette.'],
    validation: { statut: 'à valider', precision: null, notes: 'Variante débutant / poignet ou épaule sensible.' }
  },
  // ---- v16.1 : nouveaux exercices. inv = le mouvement OUVRE l'angle (mesure m = 360 − angle, pour garder « repos haut → cible basse »)
  fentes: {
    id: 'fentes', nom: 'Fentes', mv: 'fentes', metric: 'genou', cote: 'min', vue: 'diagonale', cat: 'Jambes', place: 'Téléphone debout, tous les angles',
    consigne: 'Pose ton téléphone debout, à 2–3 m, un peu en diagonale. Tout ton corps doit être visible. Alterne les jambes : chaque fente compte.',
    pts: ['ha', 'ge', 'ch'], tronc: true, buste: 45, rapide: .5,
    seuils: { haut: 150, basCible: 95, basValide: 120, hyst: 8, phaseMin: 170, basValideMax: 130 },
    scoring: { amplitude: .45, tempo: .2, symetrie: 0, stabilite: .35 },
    conseils: { amplitude: 'Descends plus bas : le genou arrière frôle le sol.', buste: 'Garde le buste droit, au-dessus des hanches.' }, voix: { amplitude: 'Genou arrière plus bas.' },
    zones: { genou: { variante: 'squatchaise', conseil: 'Fais des petites fentes, sans douleur.' } }, securite: ['Arrête la série si une douleur apparaît.', 'Le genou avant reste au-dessus du pied.'],
    validation: { statut: 'à valider', precision: null, notes: 'Jambe la plus fléchie mesurée (fentes alternées).' }
  },
  pont: {
    id: 'pont-fessier', nom: 'Pont fessier', mv: 'pont', metric: 'hanche', inv: true, vue: 'profil', cat: 'Jambes', place: 'Téléphone au sol, de profil', couche: true,
    consigne: 'Allonge-toi sur le dos, genoux pliés. Téléphone au sol à 2 m, sur le côté : on doit te voir de profil, des épaules aux genoux.',
    pts: ['ep', 'ha', 'ge'], rapide: .35,
    calTop: 'Calibration : allongé, fesses au sol, ne bouge plus 2 secondes', calRep: 'Maintenant : monte lentement les hanches le plus haut possible', depart: 'Allongé, genoux pliés : c’est parti',
    seuils: { haut: 213, basCible: 188, basValide: 198, hyst: 6, phaseMin: 150, basValideMax: 205 },
    scoring: { amplitude: .6, tempo: .4, symetrie: 0, stabilite: 0 },
    conseils: { amplitude: 'Monte les hanches plus haut : épaules, hanches et genoux alignés.', rapide: 'Monte et descends plus lentement, serre les fessiers en haut.' }, voix: { amplitude: 'Hanches plus hautes.', rapide: 'Plus lentement.' },
    zones: { dos: { conseil: 'Ne cambre pas : ce sont les fessiers qui poussent.' } }, securite: ['Arrête la série si le bas du dos fait mal.'],
    validation: { statut: 'à valider', precision: null, notes: 'Angle épaule-hanche-genou, ouverture.' }
  },
  sdtr: {
    id: 'souleve-roumain', nom: 'Soulevé de terre roumain', mv: 'sdtrh', metric: 'hanche', vue: 'profil', cat: 'Jambes', place: 'Téléphone debout, de profil',
    consigne: 'Pose ton téléphone debout, à 2–3 m, sur le côté : on doit te voir de profil, de la tête aux pieds. Sans charge ou avec des haltères légers.',
    pts: ['ep', 'ha', 'ge'], rapide: .6,
    seuils: { haut: 160, basCible: 95, basValide: 120, hyst: 8, phaseMin: 200, basValideMax: 130 },
    scoring: { amplitude: .55, tempo: .45, symetrie: 0, stabilite: 0 },
    conseils: { amplitude: 'Pousse les fesses plus loin en arrière, dos plat, jusqu’à sentir l’arrière des cuisses.', rapide: 'Descends lentement, dos plat : 2 secondes.' }, voix: { amplitude: 'Fesses en arrière.', rapide: 'Plus lentement.' },
    zones: { dos: { conseil: 'Descends seulement tant que ton dos reste plat.' } }, securite: ['Dos plat tout le temps : arrête si le dos s’arrondit ou tire.'],
    validation: { statut: 'à valider', precision: null, notes: 'Charnière de hanche, angle épaule-hanche-genou.' }
  },
  situp: {
    id: 'releves-buste', nom: 'Relevés de buste (sit-up)', mv: 'x34situp', metric: 'hanche', vue: 'profil', cat: 'Abdos', place: 'Téléphone au sol, de profil', couche: true,
    consigne: 'Allonge-toi sur le dos, genoux pliés. Téléphone au sol à 2 m, sur le côté : on doit te voir de profil, de la tête aux genoux.',
    pts: ['ep', 'ha', 'ge'], rapide: .35,
    calTop: 'Calibration : allongé, ne bouge plus 2 secondes', calRep: 'Maintenant : remonte lentement le buste', depart: 'Allongé, genoux pliés : c’est parti',
    seuils: { haut: 112, basCible: 65, basValide: 82, hyst: 6, phaseMin: 150, basValideMax: 92 },
    scoring: { amplitude: .6, tempo: .4, symetrie: 0, stabilite: 0 },
    conseils: { amplitude: 'Remonte le buste plus haut, vers les genoux.', rapide: 'Redescends lentement, sans te laisser tomber.' }, voix: { amplitude: 'Plus haut.', rapide: 'Doucement.' },
    zones: { dos: { conseil: 'Préfère de petits relevés sans douleur, sans tirer sur la nuque.' }, cou: { conseil: 'Mains sur la poitrine, ne tire pas sur la nuque.' } }, securite: ['Ne tire pas sur ta nuque avec les mains.'],
    validation: { statut: 'à valider', precision: null, notes: 'Angle épaule-hanche-genou, fermeture.' }
  },
  curl: {
    id: 'curl-biceps', nom: 'Curl biceps', mv: 'curl', metric: 'coude', cote: 'min', vue: 'profil', cat: 'Haut du corps', place: 'Téléphone debout, tous les angles',
    consigne: 'Pose ton téléphone debout à 2 m, de face ou de biais : on doit te voir de la tête aux hanches, les deux bras visibles. Haltères, bouteilles ou élastique.',
    pts: ['ep', 'co', 'po'], tronc: true, buste: 22, rapide: .4,
    calTop: 'Calibration : bras tendus le long du corps, ne bouge plus 2 secondes', calRep: 'Maintenant : un curl lent, jusqu’en haut', depart: 'Bras tendus : c’est parti',
    seuils: { haut: 150, basCible: 55, basValide: 80, hyst: 8, phaseMin: 150, basValideMax: 90 },
    scoring: { amplitude: .45, tempo: .25, symetrie: 0, stabilite: .3 },
    conseils: { amplitude: 'Monte jusqu’en haut, puis redescends bras presque tendus.', buste: 'Ne balance pas le buste : coudes collés au corps.', rapide: 'Redescends en 2 secondes, sans lâcher.' }, voix: { amplitude: 'Plus haut.', buste: 'Sans balancer.', rapide: 'Doucement.' },
    zones: { coude: { conseil: 'Charge légère, et arrête si le coude fait mal.' } }, securite: ['Arrête la série si une douleur apparaît.'],
    validation: { statut: 'à valider', precision: null, notes: 'Bras le plus fléchi (curl alterné possible).' }
  },
  devepaules: {
    id: 'developpe-epaules', nom: 'Développé épaules', mv: 'dmh', metric: 'coude', inv: true, vue: 'face', cat: 'Haut du corps', place: 'Téléphone debout, de face',
    consigne: 'Pose ton téléphone debout à 2 m, face à toi, de la tête aux hanches, bras levés compris. Haltères ou bouteilles.',
    pts: ['ep', 'co', 'po'], sym: true, rapide: .4,
    calTop: 'Calibration : haltères à hauteur des épaules, ne bouge plus 2 secondes', calRep: 'Maintenant : pousse lentement au-dessus de la tête', depart: 'Haltères aux épaules : c’est parti',
    seuils: { haut: 250, basCible: 195, basValide: 210, hyst: 8, phaseMin: 150, basValideMax: 218 },
    scoring: { amplitude: .45, tempo: .25, symetrie: .3, stabilite: 0 },
    conseils: { amplitude: 'Tends complètement les bras au-dessus de la tête.', asym: 'Pousse les deux bras à la même hauteur.', rapide: 'Redescends lentement jusqu’aux épaules.' }, voix: { amplitude: 'Bras tendus en haut.', asym: 'Les deux bras pareil.', rapide: 'Doucement.' },
    zones: { epaule: { conseil: 'Charge légère et amplitude sans douleur.' }, dos: { conseil: 'Ne cambre pas : serre le ventre.' } }, securite: ['Arrête la série si l’épaule fait mal.'],
    validation: { statut: 'à valider', precision: null, notes: 'Extension du coude depuis les épaules.' }
  },
  elev: {
    id: 'elevations-laterales', nom: 'Élévations latérales', mv: 'elev', metric: 'epaule', inv: true, vue: 'face', cat: 'Haut du corps', place: 'Téléphone debout, de face',
    consigne: 'Pose ton téléphone debout à 2 m, face à toi, de la tête aux hanches, bras écartés compris. Haltères légers ou bouteilles.',
    pts: ['ha', 'ep', 'co'], sym: true, rapide: .4,
    calTop: 'Calibration : bras le long du corps, ne bouge plus 2 secondes', calRep: 'Maintenant : monte lentement les bras sur les côtés', depart: 'Bras le long du corps : c’est parti',
    seuils: { haut: 320, basCible: 280, basValide: 292, hyst: 6, phaseMin: 150, basValideMax: 300 },
    scoring: { amplitude: .4, tempo: .3, symetrie: .3, stabilite: 0 },
    conseils: { amplitude: 'Monte les bras jusqu’à l’horizontale, pas plus.', asym: 'Monte les deux bras à la même hauteur.', rapide: 'Redescends lentement, sans laisser tomber.' }, voix: { amplitude: 'Jusqu’à l’horizontale.', asym: 'Les deux bras pareil.', rapide: 'Doucement.' },
    zones: { epaule: { conseil: 'Monte moins haut, sans douleur.' } }, securite: ['Charge légère : c’est l’épaule qui travaille, pas l’élan.'],
    validation: { statut: 'à valider', precision: null, notes: 'Angle hanche-épaule-coude.' }
  },
  dips: {
    id: 'dips-chaise', nom: 'Dips sur chaise', mv: 'dipschaise', metric: 'coude', vue: 'profil', cat: 'Haut du corps', place: 'Téléphone debout, de profil',
    consigne: 'Mains sur une chaise stable derrière toi. Téléphone à 2 m sur le côté : on doit te voir de profil, des épaules aux pieds.',
    pts: ['ep', 'co', 'po'], rapide: .45,
    calTop: 'Calibration : bras tendus, ne bouge plus 2 secondes', calRep: 'Maintenant : descends lentement, sans douleur', depart: 'Bras tendus : c’est parti',
    seuils: { haut: 152, basCible: 92, basValide: 112, hyst: 8, phaseMin: 150, basValideMax: 120 },
    scoring: { amplitude: .55, tempo: .45, symetrie: 0, stabilite: 0 },
    conseils: { amplitude: 'Descends jusqu’à avoir les coudes à angle droit.' }, voix: { amplitude: 'Coudes à angle droit.' },
    zones: { epaule: { variante: 'pompegenoux', conseil: 'Descends moins bas : l’épaule ne doit pas tirer.' }, poignet: { conseil: 'Arrête si le poignet fait mal.' } }, securite: ['Chaise calée contre un mur.', 'Arrête si l’avant de l’épaule fait mal.'],
    validation: { statut: 'à valider', precision: null, notes: 'Angle du coude, vue de profil.' }
  },
  tractions: {
    id: 'tractions', nom: 'Tractions', mv: 'tractions', metric: 'coude', vue: 'face', cat: 'Haut du corps', place: 'Téléphone au sol, face à toi',
    consigne: 'Pose ton téléphone à 2–3 m, face à la barre, incliné vers le haut : on doit voir tes mains, tes bras et ton buste.',
    pts: ['ep', 'co', 'po'], sym: true, rapide: .35, debout: true,
    calTop: 'Calibration : suspendu, bras tendus, ne bouge plus 2 secondes', calRep: 'Maintenant : une traction lente', depart: 'Suspendu, bras tendus : c’est parti',
    seuils: { haut: 150, basCible: 65, basValide: 90, hyst: 8, phaseMin: 150, basValideMax: 100 },
    scoring: { amplitude: .5, tempo: .2, symetrie: .3, stabilite: 0 },
    conseils: { amplitude: 'Monte le menton au-dessus de la barre, puis redescends bras tendus.', asym: 'Tire autant avec les deux bras.', rapide: 'Redescends en contrôlant, sans te laisser tomber.' }, voix: { amplitude: 'Menton au-dessus.', asym: 'Les deux bras pareil.', rapide: 'Contrôle la descente.' },
    zones: { epaule: { conseil: 'Tractions assistées (élastique) et amplitude sans douleur.' }, coude: { conseil: 'Arrête si le coude fait mal.' } }, securite: ['Barre bien fixée.', 'Arrête si l’épaule fait mal.'],
    validation: { statut: 'à valider', precision: null, notes: 'Angle du coude ; jambes pas obligatoires dans le cadre.' }
  },
  // ---- v29.0 : exercices de salle
  sdt: {
    id: 'souleve-de-terre', nom: 'Soulevé de terre', mv: 'sdt', metric: 'hanche', inv: true, vue: 'profil', cat: 'Jambes', place: 'Téléphone debout, de profil ou en biais',
    consigne: 'Pose ton téléphone debout, à 2–3 m, sur le côté ou un peu en biais, hors de l’axe des disques. On doit te voir de la tête aux pieds.',
    pts: ['ep', 'ha', 'ge'], rapide: 0, conc: 'descente', vp: 'ep',
    calTop: 'Calibration : en bas, mains sur la barre, ne bouge plus 2 secondes', calRep: 'Maintenant : une répétition lente, jusqu’à être bien droit', depart: 'En place, mains sur la barre : c’est parti',
    seuils: { haut: 270, basCible: 192, basValide: 208, hyst: 8, phaseMin: 200, basValideMax: 213 },
    scoring: { amplitude: 1, tempo: 0, symetrie: 0, stabilite: 0 },
    conseils: { amplitude: 'Termine bien droit : hanches et genoux tendus, fessiers serrés, sans te pencher en arrière.' }, voix: { amplitude: 'Finis bien droit.' },
    zones: { dos: { conseil: 'Charge légère, dos plat ; arrête si le bas du dos tire.' } }, securite: ['Dos plat du début à la fin : la caméra ne sait pas juger la courbure de ton dos.'],
    validation: { statut: 'bêta', precision: null, notes: 'Peu de vidéos de contrôle.' }
  },
  couche: {
    id: 'developpe-couche', nom: 'Développé couché', mv: 'dc', metric: 'coude', vue: 'face', haute: true, plan: 'L', cat: 'Haut du corps', place: 'Téléphone en hauteur, en biais', couche: true, essai: true,
    consigne: 'Pose ton téléphone à hauteur du banc ou plus haut, en biais côté tête ou pieds. Tes deux épaules, coudes et mains doivent rester visibles, sans disque devant toi.',
    pts: ['ep', 'co', 'po'], rapide: .5, conc: 'montee', vp: 'po',
    calTop: 'Calibration : bras tendus, ne bouge plus 2 secondes', calRep: 'Maintenant : une répétition lente, jusqu’à la poitrine', depart: 'Bras tendus : c’est parti',
    seuils: { haut: 150, basCible: 80, basValide: 98, hyst: 8, phaseMin: 180, basValideMax: 106 },
    scoring: { amplitude: .6, tempo: .4, symetrie: 0, stabilite: 0 },
    conseils: { amplitude: 'Descends la barre jusqu’à la poitrine, si tes épaules le permettent.', rapide: 'Contrôle la descente : 2 secondes.' }, voix: { amplitude: 'Jusqu’à la poitrine.', rapide: 'Plus lentement.' },
    zones: { epaule: { variante: 'pompegenoux', conseil: 'Descends moins bas, coudes à 45° du corps.' } }, securite: ['Ne t’entraîne pas lourd sans pareur ou sans sécurités.'],
    validation: { statut: 'essai', precision: null, notes: 'La barre, les disques et le banc cachent souvent le corps.' }
  },
  rowing: {
    id: 'rowing-penche', nom: 'Rowing penché', mv: 'rowb', metric: 'coude', cote: 'min', plan: 'S', vue: 'profil', cat: 'Haut du corps', place: 'Téléphone debout, de profil', essai: true,
    consigne: 'Pose ton téléphone debout, à 2–3 m, sur le côté : on doit te voir de profil, de la tête aux genoux, barre ou haltères visibles.',
    pts: ['ep', 'co', 'po'], rapide: .3, conc: 'descente', vp: 'co',
    calTop: 'Calibration : penché, bras tendus, ne bouge plus 2 secondes', calRep: 'Maintenant : un tirage lent, coudes vers l’arrière', depart: 'Penché, bras tendus : c’est parti',
    seuils: { haut: 150, basCible: 85, basValide: 103, hyst: 8, phaseMin: 150, basValideMax: 110 },
    scoring: { amplitude: .7, tempo: .3, symetrie: 0, stabilite: 0 },
    conseils: { amplitude: 'Tire les coudes plus loin vers l’arrière, jusqu’au ventre.', rapide: 'Tire sans à-coup, et contrôle le retour.' }, voix: { amplitude: 'Coudes plus loin.', rapide: 'Sans à-coup.' },
    zones: { dos: { conseil: 'Préfère un rowing buste appuyé si le bas du dos tire.' } }, securite: ['Dos plat : arrête si le bas du dos tire.'],
    validation: { statut: 'essai', precision: null, notes: 'Pas encore de vidéo de contrôle.' }
  },
  jj: {
    id: 'jumping-jacks', nom: 'Jumping jacks', mv: 'jj', metric: 'epaule', inv: true, vue: 'face', cat: 'Cardio', place: 'Téléphone debout, de face',
    consigne: 'Pose ton téléphone debout à 2–3 m, face à toi. Tout ton corps doit être visible, bras levés compris.',
    pts: ['ha', 'ep', 'co'], sym: true, rapide: 0,
    calTop: 'Calibration : bras le long du corps, ne bouge plus 2 secondes', calRep: 'Maintenant : un jumping jack lent, bras au-dessus de la tête', depart: 'Bras le long du corps : c’est parti',
    seuils: { haut: 310, basCible: 215, basValide: 245, hyst: 8, phaseMin: 90, basValideMax: 255 },
    scoring: { amplitude: .7, tempo: 0, symetrie: .3, stabilite: 0 },
    conseils: { amplitude: 'Monte les bras jusqu’au-dessus de la tête.', asym: 'Monte les deux bras ensemble.' }, voix: { amplitude: 'Bras plus hauts.', asym: 'Les deux bras ensemble.' },
    zones: { genou: { conseil: 'Fais-les sans sauter : un pied après l’autre.' }, cheville: { conseil: 'Fais-les sans sauter : un pied après l’autre.' } }, securite: ['Atterris en douceur, genoux souples.'],
    validation: { statut: 'à valider', precision: null, notes: 'Angle hanche-épaule-coude ; rythme rapide accepté.' }
  }
};
// v29.0 : plan du mouvement (S = de côté, F = de face, L = entre les deux), mains au-dessus du coude (haute), corps au sol (sol : profil nécessaire)
['pompe', 'pompegenoux', 'dips'].forEach(k => VA_FICHES[k].plan = 'L'); ['elev', 'jj', 'tractions', 'devepaules'].forEach(k => VA_FICHES[k].plan = 'F');
['tractions', 'devepaules'].forEach(k => VA_FICHES[k].haute = true); ['pont', 'situp'].forEach(k => VA_FICHES[k].sol = true);
// phase de poussée (concentrique) et point du corps suivi pour la vitesse en m/s
VA_FICHES.squat.conc = 'montee'; VA_FICHES.squat.vp = 'ha';
VA_FICHES.squatchaise.conc = 'montee'; VA_FICHES.squatchaise.vp = 'ha';
VA_FICHES.pompe.conc = 'montee'; VA_FICHES.pompe.vp = 'ep';
VA_FICHES.pompegenoux.conc = 'montee'; VA_FICHES.pompegenoux.vp = 'ep';
VA_FICHES.fentes.conc = 'montee'; VA_FICHES.fentes.vp = 'ha';
VA_FICHES.pont.conc = 'descente'; VA_FICHES.pont.vp = 'ha';
VA_FICHES.sdtr.conc = 'montee'; VA_FICHES.sdtr.vp = 'ep';
VA_FICHES.situp.conc = 'descente'; VA_FICHES.situp.vp = 'ep';
VA_FICHES.curl.conc = 'descente'; VA_FICHES.curl.vp = 'po';
VA_FICHES.devepaules.conc = 'descente'; VA_FICHES.devepaules.vp = 'po';
VA_FICHES.elev.conc = 'descente'; VA_FICHES.elev.vp = 'co';
VA_FICHES.dips.conc = 'montee'; VA_FICHES.dips.vp = 'ep';
VA_FICHES.tractions.conc = 'descente'; VA_FICHES.tractions.vp = 'ep';
VA_FICHES.jj.conc = 'descente'; VA_FICHES.jj.vp = 'po';
// v17.5 : amplitude validée plus proche de la cible (une demi-répétition ne passe plus)
Object.values(VA_FICHES).forEach(F => { const s0 = F.seuils; s0.basValide = Math.round(s0.basCible + (s0.basValide - s0.basCible) * .65); s0.basValideMax = Math.round(s0.basCible + (s0.basValideMax - s0.basCible) * .75); });
VA_FICHES.curl.balance = 16; VA_FICHES.curl.coudes = true; VA_FICHES.curl.deux = true;
// fautes détectées (seulement celles mesurables de façon répétable) et conseils, au tutoiement
const VA_FAUTES = {
  amplitude: { court: 'PLUS BAS', sev: 2, txt: 'Descends un peu plus bas', squat: 'Descends un peu plus bas, hanches vers l’arrière.', pompe: 'Descends la poitrine plus près du sol.', voix: 'Un peu plus bas.' },
  buste: { court: 'BUSTE DROIT', sev: 2, txt: 'Redresse le buste', squat: 'Redresse le buste, regard devant toi.', voix: 'Buste fier.' },
  rapide: { court: 'PLUS LENT', sev: 1, txt: 'Ralentis la descente', squat: 'Ralentis la descente : compte 2 secondes en descendant.', pompe: 'Ralentis la descente : 2 secondes jusqu’en bas.', voix: 'Ralentis la descente.' },
  asym: { court: 'ÉQUILIBRE', sev: 1, txt: 'Répartis le poids sur les deux jambes', squat: 'Répartis le poids sur les deux jambes, genoux dans l’axe des pieds.', voix: 'Les deux jambes pareil.' },
  hanches: { court: 'GAINE !', sev: 3, txt: 'Gaine-toi, hanches dans l’alignement', pompe: 'Serre les fessiers et le ventre : les hanches ne doivent pas tomber.', voix: 'Gaine, hanches alignées.' },
  talons: { court: 'TALONS AU SOL', sev: 1, txt: 'Garde les talons au sol', squat: 'Garde les talons au sol : pousse le poids vers l’arrière du pied.', voix: 'Talons au sol.' },
  verrou: { sev: 2, txt: 'Reviens complètement à la position de départ', squat: 'Relève-toi complètement entre les répétitions.', pompe: 'Tends complètement les bras en haut.', voix: 'Reviens complètement.', court: 'JUSQU’AU BOUT' },
  genoux: { sev: 2, txt: 'Genoux qui rentrent', squat: 'Genoux qui rentrent : pousse-les vers l’extérieur, dans l’axe des pieds.', voix: 'Genoux vers l’extérieur.', court: 'GENOUX DEHORS' },
  pieds: { sev: 1, txt: 'Pieds trop serrés', squat: 'Écarte un peu les pieds : à la largeur de tes épaules.', voix: 'Pieds plus écartés.', court: 'PIEDS ÉCARTÉS' },
  coudes: { sev: 2, txt: 'Coudes qui avancent', txt2: '', voix: 'Coudes collés.', court: 'COUDES COLLÉS' },
  fesses: { court: 'FESSES BASSES', sev: 2, txt: 'Descends un peu les fesses', pompe: 'Descends les fesses : le corps forme une planche bien droite.', voix: 'Fesses plus basses.' }
};
const VA_PTS = (F) => F.gainage ? 'pompe' : F.metric === 'genou' ? 'squat' : 'autre';
// angle mesuré pour chaque type : [point, sommet, point]
const VA_METRIC = { genou: ['ha', 'ge', 'ch'], coude: ['ep', 'co', 'po'], hanche: ['ep', 'ha', 'ge'], epaule: ['ha', 'ep', 'co'] };
// texte et voix d'une faute, adaptés à l'exercice
const vaFauteTxt = (F, k) => (F.conseils && F.conseils[k]) || VA_FAUTES[k][VA_PTS(F)] || VA_FAUTES[k].txt;
const vaFauteVoix = (F, k) => (F.voix && F.voix[k]) || VA_FAUTES[k].voix;
// mot court, en capitales, lisible à 3 m
const vaCourt = (F, k) => (F.court && F.court[k]) || VA_FAUTES[k].court || 'CORRIGE';

// ---------- le corps filmé (v29.0) : vraie orientation face à la caméra et vraies longueurs, apprises pendant la série ----------
// La profondeur estimée par une seule caméra est toujours trop courte ; la hauteur, elle, est juste sous tous les angles.
// On retient donc la vraie longueur de chaque segment, et on déduit son inclinaison de sa seule hauteur : le résultat ne dépend plus de l'angle de prise de vue.
const VA_SGS = [['ep', 'co'], ['co', 'po'], ['ep', 'ha'], ['ha', 'ge'], ['ge', 'ch']];
const vaLen3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
const vaRamp = (x, a, b) => { const t = vaClamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function vaBody() {
  const B = { S: {}, L: {}, rot: null, n: 0 };
  B.see = (P, vis = .5) => {
    if (!P) return; B.n++; const a = P[11], b = P[12], c = P[23], d = P[24];
    // orientation : 0 = de face ou de dos, 1 = de profil (ligne des épaules et des hanches)
    if ([a, b, c, d].every(p => p && p.v >= .3)) { const dx = Math.abs(a.x - b.x) + Math.abs(c.x - d.x), dz = Math.abs((a.z || 0) - (b.z || 0)) + Math.abs((c.z || 0) - (d.z || 0)), r = dx + dz > .05 ? dz / Math.hypot(dx, dz) : null; if (r != null) B.rot = B.rot == null ? r : B.rot + .08 * (r - B.rot); }
    VA_SGS.forEach(([u, w]) => { const k = u + w, Q = B.S[k] = B.S[k] || []; ['G', 'D'].forEach(s => { const p = P[VA_SIDES[s][u]], q = P[VA_SIDES[s][w]]; if (p && q && p.v >= vis && q.v >= vis) Q.push(vaLen3(p, q)); }); if (Q.length > 400) Q.splice(0, Q.length - 400);
      if (Q.length && (B.n < 20 || B.n % 10 === 0)) { const o = Q.slice().sort((x, y) => x - y); B.L[k] = o[Math.min(o.length - 1, Math.floor(o.length * .85))]; } });
  };
  // inclinaison d'un segment par rapport à la verticale (0° = vertical), dans le sens voulu : up = 1 si « b » doit être au-dessus de « a »
  B.inc = (k, a, b, up) => { const l = Math.max(B.L[k] || 0, vaLen3(a, b) * .97); return l ? Math.acos(vaClamp((a.y - b.y) * up / l, -1, 1)) * 180 / Math.PI : NaN; };
  return B;
}
const vaVue = r => r == null ? null : r < .42 ? 'face' : r < .86 ? 'biais' : 'profil';
const vaKey = (a, b) => VA_SGS.some(x => x[0] === a && x[1] === b) ? a + b : b + a;

// ---------- lecture d'une image : points lissés → mesures ----------
// lm2 : points image (x,y en pixels), lm3 : points « monde » (mètres) ; chacun avec v = visibilité 0–1 ; B = vaBody() de la série
function vaMeasure(F, lm2, lm3, vis = 0.5, B = null) {
  // pour compter, seuls les trois points de l'articulation comptent ; les autres critères sont jugés seulement si leurs points sont visibles
  const K = VA_METRIC[F.metric], ok = s => K.every(k => lm2[VA_SIDES[s][k]] && lm2[VA_SIDES[s][k]].v >= vis * .6), sides = ['G', 'D'].filter(ok);
  if (!sides.length) return { ok: false };
  const W = lm3 && B ? lm3 : null, rot = B ? B.rot : null, sg = F.haute ? -1 : 1;
  if (W) B.see(W);
  // le mouvement est-il dans le plan de l'image ? alors l'angle vu est l'angle réel ; sinon on le déduit des hauteurs
  const plan = rot == null ? 1 : F.plan === 'F' ? vaRamp(Math.sqrt(1 - rot * rot), .8, .97) : F.plan === 'L' ? 0 : vaRamp(rot, .8, .96);
  const ang = s => {
    const S = VA_SIDES[s], a2 = vaAng(lm2[S[K[0]]], lm2[S[K[1]]], lm2[S[K[2]]]); let a = a2;
    if (W && plan < 1) {
      const p = W[S[K[0]]], c = W[S[K[1]]], d = W[S[K[2]]], v3 = vaAng(p, c, d); let v;
      if (F.sol) v = v3;
      else if (F.metric === 'epaule') v = 180 - B.inc(vaKey(K[1], K[2]), c, d, 1);
      else v = 180 - B.inc(vaKey(K[0], K[1]), c, p, sg) - B.inc(vaKey(K[1], K[2]), c, d, -sg);
      // la 3D voit l'articulation trop ouverte, les hauteurs la voient trop fermée : leur moyenne est la plus proche du vrai (vérifié sur vidéos)
      if (isFinite(v)) a = plan * a2 + (1 - plan) * (Math.max(0, v) + v3) / 2;
    }
    return F.inv ? 360 - a : a;
  };
  const visOf = s => K.reduce((a, k) => a + lm2[VA_SIDES[s][k]].v, 0), prof = rot != null ? rot > .86 : F.vue === 'profil';
  const A = sides.map(ang).filter(isFinite); if (!A.length) return { ok: false };
  const best = sides.length === 2 ? (visOf('G') >= visOf('D') ? 'G' : 'D') : sides[0], out = { ok: true, side: best, sym: null, rot, vue: vaVue(rot) };
  if (F.deux && !prof && sides.length === 2) out.bras = A; // bras alternés : chacun est suivi séparément
  if (F.haute) { const w = W || lm2, S1 = VA_SIDES[best]; out.bas = w[S1.po].y > w[S1.co].y + (W ? .06 : 0); } // mains sous les coudes : pas encore en position
  if (F.cote === 'min' && !prof) { const j = A.indexOf(Math.min(...A)); out.m = A[j]; out.side = sides[j]; }
  else { out.m = !prof && A.length === 2 ? (A[0] + A[1]) / 2 : ang(best); if (A.length === 2) out.sym = Math.abs(A[0] - A[1]); }
  const S = VA_SIDES[out.side], ep = lm2[S.ep], ha = lm2[S.ha], seen = (...L0) => L0.every(k => lm2[S[k]] && lm2[S[k]].v >= vis);
  // buste : inclinaison réelle, même vu de face ou de biais
  if (F.tronc && ep && ha && seen('ep', 'ha')) out.tilt = W ? plan * vaTilt(ha, ep) + (1 - plan) * B.inc('epha', vaMid(W[23], W[24]), vaMid(W[11], W[12]), 1) : vaTilt(ha, ep);
  // genoux qui rentrent et écart des pieds : seulement de face ou de biais léger
  if (F.metric === 'genou' && F.cote !== 'min' && (rot == null ? !prof : rot < .62)) { const G = VA_SIDES.G, D = VA_SIDES.D, kg = lm2[G.ge], kd = lm2[D.ge], cg = lm2[G.ch], cd = lm2[D.ch], hg = lm2[G.ha], hd = lm2[D.ha];
    if ([kg, kd, cg, cd, hg, hd].every(p => p && p.v >= vis)) { const aw = Math.abs(cg.x - cd.x), hw = Math.abs(hg.x - hd.x), tl = vaDist(vaMid(lm2[G.ep], lm2[D.ep]), vaMid(hg, hd)), ew = Math.abs(lm2[G.ep].x - lm2[D.ep].x); if (aw > 8 && hw > tl * .22) out.valg = Math.abs(kg.x - kd.x) / aw; if (ew > tl * .3) out.pieds = aw / ew; } }
  // coudes qui avancent (curl) : inclinaison du bras
  if (F.coudes && ep && ha && seen('co')) out.sh = W && !prof ? B.inc('epco', W[S.co], W[S.ep], 1) : vaAng(ha, ep, lm2[S.co]);
  if (F.metric === 'genou' && (rot == null || rot > .35)) { const he = lm2[S.ch + 2], pi = lm2[S.pi]; if (he && pi && he.v >= vis && pi.v >= vis) { const L = vaDist(he, pi); if (L > 4) out.heel = (pi.y - he.y) / L; } }
  if (F.horiz) {
    const bout = lm2[S[F.ligne]];
    if (ep && ha && bout && bout.v >= vis * .8) {
      const w0 = W && W[S.ep], w1 = W && W[S[F.ligne]], ln = w0 ? vaLen3(w0, w1) : 0, lv = Math.max(ln, .92 * ((B && B.L.epha || 0) + (B && B.L.hage || 0) + (F.ligne === 'ch' ? B && B.L.gech || 0 : 0))); // corps couché : peu de hauteur entre épaules et pieds, sous tous les angles
      out.flat = ln ? Math.asin(vaClamp(Math.abs(w1.y - w0.y) / lv, 0, 1)) * 180 / Math.PI : Math.atan2(Math.abs(bout.y - ep.y), Math.abs(bout.x - ep.x)) * 180 / Math.PI;
      if (!ln || Math.hypot(w1.x - w0.x, w1.y - w0.y) / ln > .8) out.sag = vaSag(ep, ha, bout); // alignement : seulement si le corps est vu en longueur
    }
  }
  return out;
}

// ---------- comptage (v29.0) : chaque aller-retour est repéré sur TON amplitude, sans exiger un angle de départ précis ----------
function vaEngine(F, cal) { return F.deux ? vaDeux(F, cal) : vaUn(F, cal); }
// bras alternés (curl) : un compteur par bras ; si les deux bras finissent ensemble, c'est une seule répétition
function vaDeux(F, cal) {
  const G = vaUn(F, cal), D = vaUn(F, cal), U = vaUn(F, cal), E = { F, T: U.T, reps: [], phase: 'attente', cur: null, heels: U.heels }, own = { G, D };
  // une répétition qui recouvre la précédente, vue par l'autre bras, est la même
  const add = (r, src, ev) => {
    const l = E.reps[E.reps.length - 1]; r.src = src;
    if (l && l.src !== src && (Math.abs(l.tMin - r.tMin) < 400 || Math.min(l.t1, r.t1) - Math.max(l.t0, r.t0) > .5 * Math.min(l.t1 - l.t0, r.t1 - r.t0))) { if (r.min < l.min && r.valid && !l.valid) Object.assign(l, r); return; }
    E.reps.push(r); if (ev) ev.push({ k: 'rep', r });
  };
  E.step = (mz, t) => {
    const deux = mz && mz.ok && mz.bras, ev = [];
    U.step(mz, t).forEach(e => { if (e.k !== 'rep') ev.push(e); else if (!deux) add(e.r, 'U', ev); });
    if (deux) ['G', 'D'].forEach((k, i) => own[k].step({ ...mz, m: mz.bras[i], sym: null }, t).forEach(e => { if (e.k === 'rep') add(e.r, k, ev); }));
    else if (!mz || !mz.ok) { G.step(mz, t); D.step(mz, t); }
    const a = deux ? (G.cur ? G : D) : U; E.cur = a.cur; E.phase = a.phase; return ev;
  };
  E.stop = () => { [G, D, U].forEach(x => { x.cur = null; x.phase = 'attente'; }); E.cur = null; E.phase = 'attente'; };
  E.fin = t => { ['G', 'D'].forEach(k => own[k].fin(t).forEach(e => add(e.r, k))); U.fin(t).forEach(e => add(e.r, 'U')); return []; };
  return E;
}
function vaUn(F, cal) {
  const s0 = F.seuils, T = { haut: (cal && cal.haut) || s0.haut, basCible: (cal && cal.basCible) || s0.basCible, basValide: (cal && cal.basValide) || s0.basValide, H: s0.hyst, pm: s0.phaseMin };
  const E = { F, T, phase: 'attente', reps: [], cur: null, heels: [], lostAt: null, lastOk: 0, rots: [], amp: [], tops: [] }, A0 = T.haut - T.basValide;
  let top = null, tTop = 0, rest = [], bad = 0, Q = []; // point haut depuis la dernière répétition
  const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
  const typ = () => E.amp.length >= 2 ? med(E.amp.slice(-6)) : A0; // amplitude habituelle de la personne
  const reset = () => { E.cur = null; top = null; rest = []; Q = []; };
  E.step = (mz, t) => {
    const ev = [];
    if (!mz || !mz.ok || !isFinite(mz.m)) { // corps perdu : rien n'est inventé ; une coupure très courte est tolérée
      if (E.lostAt === null) E.lostAt = t;
      if (t - E.lostAt > 450 && E.phase !== 'perdu') { if (E.cur) ev.push({ k: 'annule' }); reset(); E.phase = 'perdu'; ev.push({ k: 'perdu' }); }
      return ev;
    }
    E.lostAt = null; E.lastOk = t; Q.push([t, mz.m]); while (Q.length > 7 || (Q.length > 3 && t - Q[0][0] > 210)) Q.shift(); const m = med(Q.map(q => q[1])); // un point isolé faux ne compte pas
    if (mz.rot != null) { E.rots.push(mz.rot); if (E.rots.length > 600) E.rots.shift(); }
    if (F.horiz && mz.flat != null) { // pompes : il faut être en position de planche
      bad = mz.flat > 45 ? bad || t : 0; if (bad && t - bad > 250) { if (E.cur) ev.push({ k: 'annule' }); reset(); if (E.phase !== 'attente') { E.phase = 'attente'; ev.push({ k: 'position' }); } return ev; }
    }
    if (F.haute && mz.bas != null) { bad = mz.bas ? bad || t : 0; if (bad && t - bad > 600) { if (E.cur) ev.push({ k: 'annule' }); reset(); E.phase = 'attente'; return ev; } }
    if (E.phase === 'attente' || E.phase === 'perdu') { E.phase = 'haut'; ev.push({ k: 'pret' }); top = null; }
    const H = vaClamp(typ() * .28, 9, 26);
    if (E.phase === 'haut') {
      if (top === null || m >= top) { top = m; tTop = t; } else if (m > top - Math.max(5, H * .45)) tTop = t; // encore en haut : le départ n'est pas donné
      if (mz.heel != null) { E.heels.push(mz.heel); if (E.heels.length > 60) E.heels.shift(); } if (mz.tilt != null) { rest.push(mz.tilt); if (rest.length > 40) rest.shift(); }
      if (m < top - H) { const ref = E.tops.length >= 3 ? med(E.tops.slice(1).slice(-8)) : null; E.tops.push(top); E.phase = 'descente'; E.cur = { t0: tTop, min: m, tMin: t, tilt: mz.tilt || 0, tilt0: med(rest), sagMax: -1, sagMin: 1, sym: [], top, ref, heel0: med(E.heels), heelMax: -1e9, pic: -1e9 }; rest = []; }
      return ev;
    }
    const c = E.cur; if (!c) { E.phase = 'haut'; return ev; }
    if (mz.tilt != null) { c.tilt = Math.max(c.tilt, mz.tilt); c.tn = (c.tn || 0) + 1; }
    if (mz.heel != null && m <= c.min + 18) (c.hl = c.hl || []).push(mz.heel);
    if (mz.pieds != null) (c.pieds = c.pieds || []).push(mz.pieds);
    if (mz.valg != null && m <= c.min + 15) (c.vg = c.vg || []).push(mz.valg);
    if (mz.sh != null) { c.shMin = Math.min(c.shMin ?? 999, mz.sh); c.shMax = Math.max(c.shMax ?? -1, mz.sh); }
    if (mz.sag != null) (c.sg = c.sg || []).push(mz.sag);
    if (m < c.min) { c.min = m; c.tMin = t; c.pic = -1e9; E.phase = 'descente'; if (mz.sym != null) c.sym.push(mz.sym); return ev; }
    const amp = c.top - c.min;
    if (E.phase === 'descente') { if (m > c.min + Math.max(8, amp * .22)) E.phase = 'montee'; else return ev; }
    if (m > c.pic) { c.pic = m; c.tPic = t; }
    // fin de la répétition : presque revenu, ou reparti dans l'autre sens après être bien remonté
    const fini = m >= c.top - Math.max(6, amp * .14), repart = c.pic >= c.min + amp * .58 && m < c.pic - Math.max(8, amp * .16), calme = c.pic >= c.min + amp * .58 && t - c.tPic > 450;
    if (!fini && !repart && !calme) return ev;
    return clore(c, t, fini, m, ev);
  };
  // fin de série ou de vidéo : la dernière répétition compte si elle est presque terminée
  E.fin = t => { const c = E.cur, ev = []; if (c && E.phase === 'montee' && c.pic >= c.min + (c.top - c.min) * .6) { c.tPic = c.tPic || t; clore(c, t, false, c.pic, ev); } return ev; };
  E.stop = () => { reset(); E.phase = 'attente'; };
  const clore = (c, t, fini, m, ev) => {
    const amp = c.top - c.min, t1 = fini ? t : c.tPic, d1 = c.tMin - c.t0, d2 = t1 - c.tMin; E.cur = null; E.phase = 'haut'; top = fini ? m : c.pic; tTop = t1;
    if (amp < Math.max(F.ampMin || 24, typ() * .39) || d1 < T.pm || d2 < T.pm * .8) return ev; // petit mouvement ou bruit : ni compté ni signalé
    const sgs = (c.sg || []).sort((x, y) => x - y); if (sgs.length > 3) { c.sagMax = sgs[Math.floor(sgs.length * .92)]; c.sagMin = sgs[Math.floor(sgs.length * .08)]; }
    if (c.vg && c.vg.length > 2) c.valg = med(c.vg);
    if (c.hl && c.hl.length > 3) c.heelMax = med(c.hl); if (c.pieds) c.pd = med(c.pieds);
    c.rot = E.rots.length ? med(E.rots.slice(-60)) : null; E.amp.push(amp);
    const r = vaRep(F, T, c, t1); E.reps.push(r); ev.push({ k: 'rep', r });
    return ev;
  };
  return E;
}
// bilan d'une répétition : validité, fautes, sous-scores
function vaRep(F, T, c, tEnd) {
  const f = [], nj = [], d1 = (c.tMin - c.t0) / 1000, d2 = (tEnd - c.tMin) / 1000, vue = vaVue(c.rot);
  const valid = c.min <= T.basValide;
  if (!valid) f.push('amplitude');
  // curl : c'est le balancement qui compte (écart avec la position de départ), pas l'inclinaison
  const pli = F.balance && c.tilt0 != null ? c.tilt - c.tilt0 : c.tilt, lim = F.balance && c.tilt0 != null ? F.balance : F.buste;
  if (F.buste) { if (c.tn === undefined && c.rot != null) nj.push('buste'); else if (pli > lim) f.push('buste'); }
  if (F.rapide && d1 < F.rapide) f.push('rapide');
  const sb = c.sym.slice(-3).sort((a, b) => a - b), face = vue ? vue === 'face' : F.vue === 'face', sym = sb.length && (F.vue !== 'face' || face) ? sb[sb.length >> 1] : null;
  if (F.sym && F.vue === 'face') { if (!face || sym == null) nj.push('asym'); else if (sym > 28) f.push('asym'); } // médiane près du bas : un point isolé ne suffit pas
  const heel = c.heel0 != null && c.heelMax > -1e8 ? c.heelMax - c.heel0 : null; if (heel != null && heel > .5) f.push('talons'); else if (heel == null && F.metric === 'genou' && c.rot != null) nj.push('talons');
  if (F.gainage) { if (c.sagMax <= -1 && c.rot != null) nj.push('hanches'); else if (c.sagMax > .13) f.push('hanches'); else if (c.sagMin < -.17) f.push('fesses'); }
  if (!F.inv && c.ref != null && c.ref > -1e8 && c.top < c.ref - 14) f.push('verrou');
  if (F.metric === 'genou' && F.cote !== 'min') { if (c.valg == null && c.rot != null) nj.push('genoux'); else if (c.valg != null && c.valg < .78) f.push('genoux'); if (c.pd != null && c.pd < .55) f.push('pieds'); }
  if (c.shMax != null && c.shMax - c.shMin > 32) f.push('coudes');
  const W = F.scoring, sc = {};
  sc.amplitude = vaClamp((T.haut - c.min) / Math.max(10, T.haut - T.basCible), 0, 1);
  sc.tempo = !F.rapide ? null : d1 >= 1 ? 1 : d1 <= .4 ? .35 : .35 + (d1 - .4) / .6 * .65;
  if (W.symetrie) sc.symetrie = sym == null || nj.includes('asym') ? null : vaClamp(1 - (sym - 8) / 25, 0, 1);
  sc.stabilite = F.buste && !nj.includes('buste') ? vaClamp(1 - (pli - (lim - 13)) / 25, 0, 1) : F.gainage && !nj.includes('hanches') ? vaClamp(1 - (Math.max(c.sagMax, -c.sagMin) - .08) / .2, 0, 1) : null;
  let tot = 0, w = 0; Object.keys(sc).forEach(k => { if (sc[k] != null && W[k]) { tot += W[k] * sc[k]; w += W[k]; } });
  // chaque défaut coûte des points : une répétition « moyenne » ne peut plus avoir une bonne note
  const pen = f.filter(k => k !== 'amplitude').reduce((a, k) => a + [0, 7, 14, 22][VA_FAUTES[k].sev], 0);
  const score = Math.max(0, Math.round((w ? tot / w * 100 : 0) - pen));
  const q = !valid || score < 60 || f.some(k => VA_FAUTES[k].sev >= 3) ? 'mauvais' : f.length || score < 85 || sc.amplitude < .9 ? 'moyen' : 'bien';
  return { t0: c.t0, tMin: c.tMin, t1: tEnd, min: Math.round(c.min), valid, f, nj, vue, sc, score, q, d1: +d1.toFixed(2), d2: +d2.toFixed(2), tilt: Math.round(pli), sym: sym == null ? null : Math.round(sym), top: Math.round(c.top), sag: c.sagMax > -1 ? +Math.max(c.sagMax, -c.sagMin).toFixed(2) : null, sagSens: c.sagMax >= -c.sagMin ? 'bas' : 'haut', heel: heel == null ? null : +heel.toFixed(2) };
}

// ---------- calibration personnelle : position de départ tenue 2 s, puis 1 répétition lente ----------
function vaCalib(F, topSamples, trialMin) {
  const s = F.seuils, srt = topSamples.slice().sort((a, b) => a - b), top = srt[srt.length >> 1];
  const haut = vaClamp(Math.min(s.haut, top - 12), s.haut - 25, s.haut);
  if (!isFinite(trialMin)) return { haut, basCible: s.basCible, basValide: s.basValide, partial: true };
  // la mobilité réelle assouplit le seuil, jamais au-delà de la borne de sécurité de la fiche
  const basValide = vaClamp(Math.max(s.basValide, trialMin + 12), s.basCible + 5, s.basValideMax), basCible = vaClamp(Math.max(s.basCible, trialMin), s.basCible, basValide - 5);
  return { haut: Math.round(haut), basCible: Math.round(basCible), basValide: Math.round(basValide) };
}

// ---------- conseils : un seul à la fois, le plus important, sans répéter ----------
function vaCoach(F) {
  const C = { said: {}, n: 0, good: 0 };
  C.onRep = (r) => {
    C.n++;
    if (r.q === 'bien') { C.good++; return { k: 'bien', q: 'bien', court: C.good % 3 === 0 ? 'PARFAIT' : 'BIEN', txt: 'Belle répétition', voix: C.good % 3 === 0 ? 'Parfait.' : null }; }
    C.good = 0; const top = r.f.slice().sort((a, b) => VA_FAUTES[b].sev - VA_FAUTES[a].sev)[0];
    if (!top) return { k: 'moyen', q: r.q, court: 'PLUS PROPRE', txt: 'Répétition correcte, mais pas encore propre', voix: null };
    const rep = C.said[top] != null && C.n - C.said[top] < 3 && VA_FAUTES[top].sev < 3; if (!rep) C.said[top] = C.n; // la voix ne répète le même conseil qu'une répétition sur trois ; l'écran, lui, l'affiche à chaque fois
    return { k: top, q: r.q, court: vaCourt(F, top), txt: vaFauteTxt(F, top), voix: rep ? null : vaFauteVoix(F, top) };
  };
  return C;
}

// ---------- bilan d'une série ----------
function vaSummary(F, reps, cal) {
  const v = reps.filter(r => r.valid), n = reps.length, qn = { bien: reps.filter(r => r.q === 'bien').length, moyen: reps.filter(r => r.q === 'moyen').length, mauvais: reps.filter(r => r.q === 'mauvais').length };
  if (!n) return { n: 0, valid: 0, nonValid: 0, reasons: {}, score: 0 };
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, reasons = {};
  reps.filter(r => !r.valid).forEach(r => reasons.amplitude = (reasons.amplitude || 0) + 1);
  const cnt = {}; reps.forEach(r => r.f.forEach(k => cnt[k] = (cnt[k] || 0) + 1));
  const subs = {}; ['amplitude', 'tempo', 'symetrie', 'stabilite'].forEach(k => { const a = reps.map(r => r.sc[k]).filter(x => x != null); if (a.length) subs[k] = avg(a); });
  const fortN = { amplitude: 'Amplitude régulière', tempo: 'Tempo contrôlé', symetrie: 'Bon équilibre gauche / droite', stabilite: F.gainage ? 'Corps bien gainé' : 'Buste stable' };
  const best = Object.entries(subs).sort((a, b) => b[1] - a[1])[0], worstF = Object.entries(cnt).sort((a, b) => VA_FAUTES[b[0]].sev * b[1] - VA_FAUTES[a[0]].sev * a[1])[0];
  const axe = worstF ? vaFauteTxt(F, worstF[0]) : null;
  return {
    n, qn, valid: v.length, nonValid: n - v.length, reasons, fautes: cnt, subs,
    ampl: Math.round(avg(reps.map(r => r.sc.amplitude)) * 100), d1: +avg(reps.map(r => r.d1)).toFixed(1), d2: +avg(reps.map(r => r.d2)).toFixed(1),
    score: Math.round(avg(reps.map(r => r.score))), fort: best && best[1] >= .7 ? fortN[best[0]] : null,
    axe, prochaine: axe ? axe : 'Garde ce rythme, et ajoute une ou deux répétitions à la prochaine série.', calibre: !!(cal && !cal.partial)
  };
}

// ---------- analyse détaillée d'une série : chaque critère chiffré, ce qui va, ce qui ne va pas, et pourquoi ----------
const VA_POURQUOI = {
  amplitude: 'Sur une amplitude incomplète, le muscle ne travaille que sur une partie du mouvement : tu progresses moins.',
  buste: 'Trop penché, c’est le bas du dos qui prend le travail à la place des muscles visés.',
  rapide: 'Une descente trop rapide, c’est moins de contrôle et plus de chocs pour les articulations ; la descente lente construit la force.',
  pieds: 'Pieds trop serrés : moins d’équilibre, et la descente est vite limitée.',
  genoux: 'Un genou qui rentre pendant l’effort fatigue l’articulation.',
  verrou: 'Sans revenir à la position de départ, tu raccourcis le mouvement.',
  coudes: 'Quand les coudes avancent, l’épaule prend une partie du travail du biceps.',
  asym: 'Un côté compense l’autre : avec le temps, le déséquilibre s’installe.',
  hanches: 'Hanches qui tombent = bas du dos cambré pendant l’effort.',
  fesses: 'Fesses trop hautes : la pompe est raccourcie, bras et abdos travaillent moins.',
  talons: 'Talons qui décollent = poids sur l’avant du pied : genoux plus sollicités, équilibre fragile.'
};
const VA_NJ = { genoux: ['Genoux qui rentrent, écart des pieds', 'filme de face'], talons: ['Talons au sol', 'filme de profil ou de biais, pieds visibles'], asym: ['Équilibre gauche / droite', 'filme bien en face'], hanches: ['Alignement du corps', 'filme de profil, de la tête aux pieds'], buste: ['Inclinaison du buste', 'garde les épaules et les hanches dans l’image'] };
const VA_VERROU = { squat: 'Tu ne te relèves pas complètement entre les répétitions.', squatchaise: 'Tu ne te relèves pas complètement entre les répétitions.', fentes: 'Tu ne te relèves pas complètement entre les fentes.', sdtr: 'Tu ne te redresses pas complètement en haut.', pompe: 'Bras pas complètement tendus en haut.', pompegenoux: 'Bras pas complètement tendus en haut.', dips: 'Bras pas complètement tendus en haut.', curl: 'Bras pas complètement tendus en bas.', tractions: 'Bras pas complètement tendus en bas.', situp: 'Tu ne redescends pas jusqu’au sol.' };
const VA_ART = { genou: 'genou', coude: 'coude', hanche: 'hanche', epaule: 'épaule' };
function vaDetail(F, reps, cal, fk) {
  const n = reps.length; if (!n) return null;
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, sd = a => { const m = avg(a); return Math.sqrt(avg(a.map(x => (x - m) * (x - m)))); };
  const deg = m => Math.round(F.inv ? 360 - m : m), T = { basCible: (cal && cal.basCible) || F.seuils.basCible }, art = VA_ART[F.metric] || 'articulation';
  const verbe = F.inv ? 'ouvert' : 'plié', fr = x => String(Math.round(x * 10) / 10).replace('.', ',');
  const crit = [], bien = [], mal = [], serie = [];
  // 1) amplitude
  const A = reps.map(r => r.sc.amplitude), pa = Math.round(avg(A) * 100), mins = reps.map(r => deg(r.min)), cible = deg(T.basCible), manque = Math.round(Math.abs(avg(mins) - cible));
  crit.push({ k: 'amplitude', nom: 'Amplitude', pct: pa, txt: pa >= 92 ? `Complète : ${art} ${verbe} à ${Math.round(avg(mins))}° en moyenne (cible ≈ ${cible}°).` : `Il manque environ ${manque}° : ${art} ${verbe} à ${Math.round(avg(mins))}° au lieu de ≈ ${cible}°.` });
  if (n >= 3 && sd(mins) > 7) serie.push(`Profondeur irrégulière : de ${Math.min(...mins)}° à ${Math.max(...mins)}° selon les répétitions. Vise le même point à chaque fois.`);
  // 2) rythme
  const d1 = avg(reps.map(r => r.d1)), d2 = avg(reps.map(r => r.d2));
  if (F.rapide) { const pt = Math.round(avg(reps.map(r => r.sc.tempo)) * 100); crit.push({ k: 'tempo', nom: 'Rythme', pct: pt, txt: `${F.inv ? 'Aller' : 'Descente'} ${fr(d1)} s, ${F.inv ? 'retour' : 'remontée'} ${fr(d2)} s. ${d1 < 1 ? 'Trop rapide : vise 2 s.' : d1 > 3.5 ? 'Très lent : c’est bien, garde-le si c’est voulu.' : 'Bien contrôlé.'}` }); }
  else { const tot = (reps[n - 1].t1 - reps[0].t0) / 1000, cad = tot > 0 ? Math.round((n - 1) / tot * 60) : 0; if (n >= 3) crit.push({ k: 'tempo', nom: 'Cadence', pct: null, txt: `${cad} répétitions par minute.` }); }
  // 3) symétrie
  const S = reps.map(r => r.sym).filter(x => x != null);
  if (F.sym && S.length) { const ms = avg(S), ps = Math.round(avg(reps.map(r => r.sc.symetrie).filter(x => x != null)) * 100); crit.push({ k: 'symetrie', nom: 'Gauche / droite', pct: ps, txt: ms < 15 ? `Équilibré : écart moyen ${Math.round(ms)}°.` : `Écart moyen ${Math.round(ms)}° entre tes deux côtés (au-delà de 15°, un côté compense).` }); }
  // 4) stabilité : buste ou gainage
  if (F.buste) { const tl = reps.map(r => r.tilt), mt = Math.round(avg(tl)), ps = Math.round(avg(reps.map(r => r.sc.stabilite).filter(x => x != null)) * 100); crit.push({ k: 'stabilite', nom: F.metric === 'coude' ? 'Buste immobile' : 'Buste', pct: ps, txt: mt <= (F.balance || F.buste) ? `Stable : ${F.balance ? 'il bouge' : 'penché'} de ${mt}° au plus en moyenne (limite ${F.balance || F.buste}°).` : `${F.balance ? 'Il bouge' : 'Penché'} jusqu’à ${mt}° en moyenne : au-delà de ${F.balance || F.buste}°, ${F.metric === 'coude' ? 'c’est l’élan qui travaille' : 'le dos prend le relais'}.` }); }
  if (F.gainage) { const sg = reps.map(r => r.sag).filter(x => x != null), ps = Math.round(avg(reps.map(r => r.sc.stabilite).filter(x => x != null)) * 100); if (sg.length) { const ms = avg(sg), sens = reps.filter(r => r.sagSens === 'bas').length >= n / 2 ? 'hanches trop basses' : 'fesses trop hautes'; crit.push({ k: 'stabilite', nom: 'Gainage', pct: ps, txt: ms < .1 ? 'Corps bien droit, de la tête aux pieds.' : `Corps pas tout à fait droit (${sens}) : écart d’environ ${Math.round(ms * 100)} % de ta longueur de buste.` }); } }
  // 5) retour complet à la position de départ (verrouillage)
  if (!F.inv && VA_VERROU[fk]) { const bad = reps.filter(r => r.f.includes('verrou')).length; if (bad > 1) mal.push({ k: 'verrou', titre: VA_VERROU[fk], mesure: `${bad} répétitions sur ${n}.`, pourquoi: 'Sans revenir à la position de départ, tu raccourcis le mouvement et tu ne relâches jamais la tension au bon endroit.', comment: 'Marque une courte pause, position de départ complète, avant de repartir.' }); }
  // 6) fautes, de la plus importante à la moins importante
  const cnt = {}; reps.forEach(r => r.f.forEach(k => cnt[k] = (cnt[k] || 0) + 1));
  const ex = { amplitude: `${art} ${verbe} à ${Math.round(avg(mins))}° en moyenne, cible ≈ ${cible}°.`, rapide: `descente en ${fr(d1)} s en moyenne.`, buste: F.buste ? `jusqu’à ${Math.round(Math.max(...reps.map(r => r.tilt)))}° (limite ${F.balance || F.buste}°).` : '', asym: S.length ? `écart jusqu’à ${Math.round(Math.max(...S))}°.` : '', talons: 'repéré sur le côté le mieux vu.', hanches: '', fesses: '' };
  Object.entries(cnt).sort((a, b) => VA_FAUTES[b[0]].sev * b[1] - VA_FAUTES[a[0]].sev * a[1]).filter(([k]) => k !== 'verrou').forEach(([k, c]) => mal.push({ k, titre: vaFauteTxt(F, k).split(/ ?[:—]/)[0], mesure: `${c} répétition${c > 1 ? 's' : ''} sur ${n}${ex[k] ? ' · ' + ex[k] : ''}`, pourquoi: (F.pourquoi && F.pourquoi[k]) || VA_POURQUOI[k], comment: vaFauteTxt(F, k) }));
  mal.sort((a, b) => (b.k === 'verrou' ? 1.5 : VA_FAUTES[b.k].sev) - (a.k === 'verrou' ? 1.5 : VA_FAUTES[a.k].sev));
  // 7) évolution pendant la série (fatigue)
  if (n >= 6) {
    const q = Math.max(2, Math.floor(n / 3)), a1 = avg(reps.slice(0, q).map(r => r.sc.amplitude)), a2 = avg(reps.slice(-q).map(r => r.sc.amplitude)), t1 = avg(reps.slice(0, q).map(r => r.d1)), t2 = avg(reps.slice(-q).map(r => r.d1));
    if (a1 - a2 > .12) serie.push(`Ton amplitude baisse en fin de série (${Math.round(a1 * 100)} % → ${Math.round(a2 * 100)} %) : c’est la fatigue. Arrête une ou deux répétitions plus tôt, ou allège.`);
    else if (a2 - a1 > .12) serie.push('Tu descends mieux en fin de série qu’au début : prends 1 ou 2 répétitions d’échauffement avant.');
    if (F.rapide && t1 > .5 && t2 < t1 * .7) serie.push(`Tu accélères en fin de série (descente ${fr(t1)} s → ${fr(t2)} s) : garde le même tempo jusqu’au bout.`);
    if (!serie.length) serie.push('Série régulière du début à la fin : pas de signe de fatigue.');
  }
  // ce que la caméra ne pouvait pas voir sous cet angle : dit clairement, jamais noté au hasard
  const nj = Object.keys(VA_NJ).filter(k => reps.filter(r => (r.nj || []).includes(k)).length > n / 2).map(k => VA_NJ[k]);
  const V = reps.map(r => r.vm).filter(x => x != null && x > 0);
  if (V.length >= 2) {
    const vx = Math.max(...reps.map(r => r.vx || 0)); crit.push({ k: 'vitesse', nom: 'Vitesse de poussée', pct: null, txt: `${fr(avg(V))} m/s en moyenne, pic à ${fr(vx)} m/s.` });
    if (V.length >= 4) { const v0 = Math.max(V[0], V[1]), vl = V[V.length - 1], loss = Math.round((1 - vl / v0) * 100);
      serie.push(loss >= 30 ? `Vitesse −${loss} % entre le début et la fin : tu étais proche de l’échec. Pour progresser sans t’épuiser, arrête la série vers −20 à −25 %.` : loss >= 15 ? `Vitesse −${loss} % entre le début et la fin : bonne fatigue, série efficace.` : `Vitesse presque stable (${loss > 0 ? '−' + loss : '+' + (-loss)} %) : tu avais encore de la marge, tu peux ajouter des répétitions ou de la charge.`); }
  }
  if (n >= 3) { const sc = reps.map(r => r.valid ? r.score : 0), b = sc.indexOf(Math.max(...sc)), w = sc.indexOf(Math.min(...sc)); if (sc[b] - sc[w] >= 8) serie.push(`Meilleure répétition : n° ${b + 1} (${sc[b]}/100). Moins bonne : n° ${w + 1} (${reps[w].valid ? sc[w] + '/100' : 'non validée'}). Revois-les dans la vidéo pour voir la différence.`); }
  crit.filter(c => c.pct != null && c.pct >= 85).forEach(c => bien.push(`${c.nom} : ${c.pct} %`));
  const R = reps.map((r, i) => ({ i: i + 1, pct: Math.round(r.sc.amplitude * 100), deg: deg(r.min), d1: r.d1, d2: r.d2, f: r.f, valid: r.valid, t0: r.t0, vm: r.vm ?? null }));
  return { crit, bien, mal, serie, nj, vue: reps[n - 1].vue || null, reps: R };
}
