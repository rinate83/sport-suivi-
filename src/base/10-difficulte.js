// =====================================================================
// Bogatyr v6.0 : difficulté réglable pour chaque programme (5 crans) + coach qui analyse vos séances
// (séries réussies, ressenti, « facile / à fond », douleur) et conseille de monter, garder ou baisser.
// Avis de l’IA en plus si elle est activée (clé personnelle, Profil › Montre, Strava et zones cardio).
// =====================================================================
const DIFF = { '-2': ['🐢', 'Très allégé', 'Variantes plus faciles, une série de moins, 30 % de répétitions en moins, repos +30 s'], '-1': ['🌿', 'Allégé', '15 % de répétitions en moins, repos +15 s'],
  '0': ['⚖️', 'Normal', 'Le programme tel qu’il a été conçu pour votre niveau'], '1': ['🔥', 'Renforcé', '15 % de répétitions en plus (ou une série), repos -15 s'], '2': ['🚀', 'Très renforcé', 'Variantes plus difficiles, une série de plus, 20 % de répétitions en plus'] };
const diffOf = id => clamp(+((S.diff || {})[id] || 0), -2, 2);
