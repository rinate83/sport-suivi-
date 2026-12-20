// =====================================================================
// Bogatyr v6.5 : création du profil à la première ouverture (identité, niveau, objectif, matériel, sports)
// + profil santé : antécédents (blessures, opérations) datés et conditions médicales.
// Chaque antécédent devient un niveau de protection par zone, recalculé selon le temps écoulé :
//  strict (exercices de la zone retirés) → prudence (pas d’impact, pas de charge maximale) → vigilance (échauffement ciblé).
// Le test de capacités, les programmes, la séance du jour, les alternatives et la bibliothèque en tiennent compte.
// =====================================================================
const H_TYPES = { operation: ['🔪', 'Opération'], ligament: ['🦵', 'Rupture de ligament'], entorse: ['🦶', 'Entorse'], fracture: ['🦴', 'Fracture'], tendinite: ['🔥', 'Tendinite'], luxation: ['💥', 'Luxation'],
  hernie: ['🧍', 'Hernie discale / sciatique'], lombalgie: ['🪑', 'Lombalgie (mal de dos)'], dechirure: ['⚡', 'Déchirure / claquage musculaire'], surmenage: ['🦴', 'Surmenage (périostite, fracture de fatigue)'], cesarienne: ['🤱', 'Césarienne'], arthrose: ['🦿', 'Arthrose'], autre: ['📝', 'Autre'] };
const H_STATUS = { reeduc: 'En rééducation / pas encore guéri', gene: 'Guéri mais encore gêné parfois', gueri: 'Guéri, plus aucune gêne' };
const H_CONDS = { cardiaque: ['❤️', 'Problème cardiaque'], hypertension: ['🩸', 'Hypertension'], asthme: ['🫁', 'Asthme'], diabete: ['🍬', 'Diabète'], enceinte: ['🤰', 'Enceinte'], osteoporose: ['🦴', 'Ostéoporose'], vertiges: ['💫', 'Vertiges / malaises'], surpoids: ['⚖️', 'Surpoids important (articulations à ménager)'] };
// exercices à risque quand une zone est « en prudence » (impact, charge maximale, amplitude extrême)
const PRUD_RE = { jambe: /saut|jump|bond|corde|skipping|sprint|box|burpee|course|footing|pogo|plyo|montée de genoux|climber|grimpeur/, genou: /saut|jump|bond|pistol|box|burpee|sprint|skipping|plyo|fente sautée|cosaque|squat profond|chaise au mur unipodale|course|corde/, cheville: /saut|jump|bond|corde|skipping|sprint|box|burpee|course|pas chassés|plyo/,
  hanche: /saut|grand écart|cosaque|pigeon|kick|sprint|fente sautée/, dos: /soulevé de terre(?! roumain haltères)|good morning|swing|rowing barre|sit-up|crunch|relevés|torsion|rotation|russian|hyperextension|squat barre|jefferson|zercher|arraché|épaulé|jeté/,
  epaule: /développé militaire|derrière la nuque|push press|arraché|épaulé|jeté|dips|lestée|muscle-up|kipping|équilibre sur les mains|handstand|pompes en équilibre|pull-over|lancer|slam/, coude: /barre au front|dips|skull|extension triceps allongé|lestée|muscle-up/,
  poignet: /pompes sur les poings|planche commando|burpee|équilibre sur les mains|handstand|ours|mountain|arraché|épaulé|front squat|clean/, cou: /pont de lutte|nuque|shrug|tirage menton/, ventre: /crunch|sit-up|relevé|roue|v-up|jackknife|portefeuille|dragon|hollow|saut|jump|burpee|soulevé/ };
const MS = 30.44 * 864e5, monthsSince = ym => ym ? Math.max(0, (Date.now() - new Date(ym + '-15').getTime()) / MS) : 999;
const H_ZONES = () => Object.assign({}, ZONES, { ventre: 'Ventre / abdominaux' });
const strictZones = () => Object.entries(healthZones()).filter(([, l]) => l >= 3).map(([z]) => z);
const prudZones = () => Object.entries(healthZones()).filter(([, l]) => l === 2).map(([z]) => z);
const medHigh = () => { const C = (S.health || {}).conds || {}; return !!(C.cardiaque || C.hypertension || C.vertiges || C.enceinte); };
// filtre des séances : retire les exercices à risque et les remplace par une alternative sûre de la même zone musculaire
let H_SKIP = false;

// ---------- assistant de création du profil (première ouverture) ----------
let OB = null;
if (typeof MutationObserver !== 'undefined') new MutationObserver(() => { document.body.style.overflow = document.getElementById('onb') ? 'hidden' : ''; }).observe(document.body, { childList: true });
