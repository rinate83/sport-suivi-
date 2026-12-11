// ===================== v11.7 — finitions de la bibliothèque =====================
// Images : exercices de rééducation illustrés par le mouvement le plus proche
Object.entries({ quadset: 'legext1', slr: 'releve', heelslide: 'talons', tke: 'legext1', minisquat: 'squatchaise', alphabet: 'xanklecircles', ankleband: 'chevilles',
  molletiso: 'molletisoL', pendule: 'rowh', isoepaule: 'isorotext', rotint: 'xcableinternalrotation', curlup: 'crunch', charniere: 'goodmorning',
  transverse: 'xstomachvacuum', pompegenoux: 'pompe', demipompe: 'pompe', pompe1demi: 'pompe', grip: 'poignet', poignetmob: 'etirpoignet', wristecc: 'poignetpro' })
  .forEach(([id, src]) => { const m = IMG[src]; if (m && !IMG[id]) IMG[id] = [m[0], m[1], m[2] || '', m[3] || src]; });
// Muscles ciblés des exercices de force / puissance qui n’en avaient pas
Object.entries({ jj: ['quadris', 'mollets'], boxjump: ['quadris', 'fessiers', 'mollets'], rameur: ['dorsaux', 'quadris', 'ischios'], '9090': ['fessiers', 'adducteurs'],
  hangclean: ['quadris', 'fessiers', 'trapezes', 'ischios'], epauljete: ['quadris', 'fessiers', 'epaules', 'triceps'], arrache: ['quadris', 'fessiers', 'trapezes', 'epaules'],
  pneu: ['ischios', 'fessiers', 'lombaires', 'quadris'], hipcircles: ['fessiers', 'abducteurs'], sac: ['epaules', 'abdos'], medslam: ['dorsaux', 'abdos', 'epaules'] })
  .forEach(([id, z]) => { const m = LIB.find(x => x.id === id); if (m && !(m.pk || []).length) { m.pk = [z[0]]; m.sk = z.slice(1); if (!m.mu) m.mu = z.map(k => ZN[k]).join(', '); } });
// Doublons de nom : la variante reste utilisable (programmes, historique) mais n’apparaît plus dans les listes
['climber', 'suspjambes', 'xhamstringstretch', 'xdeadbug', 'xquadstretch', 'xpushupswithfeetelevate', 'xmedicineballchestpass', 'xstandinglongjump', 'xlateralbound', 'xsmithmachinedeclinepre']
  .forEach(id => { const m = LIB.find(x => x.id === id); if (m) m.dup = 1; });
