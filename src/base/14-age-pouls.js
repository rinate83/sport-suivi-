// champ date de naissance (remplace le champ âge)
const BIRTH_MAX = () => { const d = new Date(); d.setFullYear(d.getFullYear() - 10); return ymd(d); };

// ---------- pesée & mensurations du mois ----------
const mesDay = () => clamp(+S.mesDay || (() => { const B = (S.body || []).filter(b => b.poids).map(b => b.date).sort(); return B.length ? +B[0].slice(8, 10) : new Date().getDate(); })(), 1, 28);
// guide de mesure : comment prendre chaque mensuration au même endroit
const MES_HOW = { mg: 'même balance, même heure, pieds nus et secs', taille_t: 'au niveau du nombril, ventre relâché, en fin d’expiration', hanches: 'à l’endroit le plus large des fesses, pieds joints', poitrine: 'sous les aisselles, au niveau des mamelons, bras le long du corps',
  bras: 'au milieu entre épaule et coude, bras relâché', cuisse: 'à mi-hauteur entre l’aine et le genou, jambe relâchée', mollet: 'à l’endroit le plus large, debout', cou: 'juste sous la pomme d’Adam' };
