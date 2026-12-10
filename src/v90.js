/* v11.5 — Blessures précises : catalogue des blessures du sport (genou, cheville, pied, cuisse, hanche, dos, cou, épaule,
   coude, poignet, ventre…), chacune avec ses exercices à éviter, ses soins (exercices de rééducation légers ajoutés aux
   séances), le remplacement de la course par un cardio sans impact, et le programme de rééducation conseillé.
   Les niveaux (strict → prudence → vigilance) restent calculés sur le type, la date et l’état, comme avant. */
const IMPACT = 'saut|jump|bond|corde|sprint|box|plyo|burpee|pogo|fente sautée|skipping|squat sauté';
// [id, nom, zone, type, à éviter (regex), soins (exercices), cardio de remplacement si la course est déconseillée ('' = course permise), programme de rééducation, conseil]
const INJ_RAW = [
  // genou
  ['lca', 'Rupture du ligament croisé (LCA) / ligamentoplastie', 'genou', 'ligament', IMPACT + '|pivot|leg extension|extension des jambes|cosaque|fente latérale', ['squatesp', 'ponthold', 'equilibre'], 'velo', 'reh_lca', 'Pas de pivot ni de saut avant le feu vert du kiné (souvent 6 à 9 mois).'],
  ['menisque', 'Ménisque (lésion ou opération)', 'genou', 'dechirure', IMPACT + '|squat profond|squat complet|pistol|fente|cosaque|pivot|bulgare|accroupi', ['squatesp', 'ponthold'], 'velo', 'reh_genou', 'Pas de flexion profonde du genou sous charge, ni de rotation.'],
  ['rotulien', 'Tendinopathie rotulienne (genou du sauteur)', 'genou', 'tendinite', IMPACT + '|squat profond|pistol|leg extension|extension des jambes', ['squatesp'], '', 'reh_genou', 'Squat isométrique 5 × 45 s : calme la douleur (Rio 2015). Douleur ≤ 3/10 tolérée.'],
  ['femoropat', 'Syndrome fémoro-patellaire (douleur devant le genou)', 'genou', 'tendinite', 'squat profond|pistol|fente|bulgare|leg extension|extension des jambes|accroupi|' + IMPACT, ['squatesp', 'ponthold', 'clam'], '', 'reh_genou', 'Renforcez fessiers et quadriceps en amplitude réduite, sans douleur.'],
  ['essuieglace', 'Syndrome de l’essuie-glace (bandelette ilio-tibiale)', 'genou', 'tendinite', 'course|descente|' + IMPACT, ['clam', 'gainlat', 'pont'], 'velo', 'reh_genou', 'Coupez la course quelques semaines, renforcez le moyen fessier.'],
  ['lli', 'Entorse du genou (ligament latéral)', 'genou', 'entorse', 'pivot|cosaque|fente latérale|adducteur|' + IMPACT, ['squatesp', 'equilibre'], 'velo', 'reh_genou', 'Pas de mouvement latéral ni de pivot pendant la cicatrisation.'],
  ['arthrose_genou', 'Arthrose du genou', 'genou', 'arthrose', IMPACT + '|squat profond|pistol|à genoux', ['squatesp', 'pont'], 'velo', 'reh_genou', 'Bouger aide le cartilage : vélo, natation, renforcement sans impact.'],
  ['prothese_genou', 'Prothèse de genou', 'genou', 'operation', IMPACT + '|course|squat profond|pistol|à genoux|genoux au sol', ['squatchaise', 'pont'], 'velo', 'reh_genou', 'Pas d’impact ni d’appui sur le genou au sol.'],
  ['osgood', 'Osgood-Schlatter (adolescent)', 'genou', 'tendinite', IMPACT + '|squat profond|pistol|leg extension', ['squatesp'], '', 'reh_genou', 'Activité adaptée à la douleur ; les sauts reviennent progressivement.'],
  // cheville et pied
  ['entorse_cheville', 'Entorse de la cheville', 'cheville', 'entorse', IMPACT + '|pas chassés|latéral|agilité', ['equilibre', 'molletiso'], 'velo', 'reh_cheville', 'Équilibre sur une jambe chaque jour : divise le risque de récidive.'],
  ['achille', 'Tendinopathie d’Achille', 'cheville', 'tendinite', IMPACT + '|côte|mollets sautés', ['molletexc', 'molletisoL'], 'velo', 'reh_achille', 'Mollet lent et lourd 3 ×/sem. ; douleur ≤ 3/10 le lendemain.'],
  ['rupture_achille', 'Rupture du tendon d’Achille', 'cheville', 'operation', IMPACT + '|côte|course|mollet', ['molletiso'], 'velo', 'reh_achille', 'Reprise par paliers avec le kiné ; pas de saut avant 6 mois.'],
  ['fasciite', 'Fasciite plantaire (douleur sous le talon)', 'cheville', 'tendinite', IMPACT + '|course', ['molletexc', 'molletiso'], 'velo', 'reh_cheville', 'Chaussures amorties, étirements du mollet, mollets lents sur marche.'],
  ['periostite', 'Périostite tibiale', 'cheville', 'tendinite', IMPACT + '|course', ['molletexc'], 'velo', 'reh_cheville', 'Repos de course 2 à 4 semaines, reprise très progressive.'],
  ['fracture_fatigue', 'Fracture de fatigue (pied, tibia)', 'cheville', 'fracture', IMPACT + '|course|marche rapide', [], 'natation', 'reh_fracjambe', 'Zéro impact jusqu’à l’avis médical ; natation ou vélo léger.'],
  ['fracture_cheville', 'Fracture de la cheville', 'cheville', 'fracture', IMPACT + '|course', ['equilibre'], 'velo', 'reh_fracjambe', 'Reprise d’appui et d’équilibre selon le chirurgien.'],
  ['mollet', 'Claquage du mollet', 'cheville', 'dechirure', IMPACT + '|côte', ['molletiso', 'molletexc'], 'velo', 'reh_achille', 'Isométrique d’abord, puis mollet lent, puis course.'],
  // cuisse et hanche
  ['ischio', 'Claquage / déchirure des ischio-jambiers', 'hanche', 'dechirure', 'sprint|nordic|soulevé de terre|good morning|jambes tendues|roumain|swing|grand écart|' + IMPACT, ['ponthold', 'pont'], 'velo', 'reh_genou', 'Pont isométrique tôt, puis Nordic plus tard : la meilleure prévention des récidives.'],
  ['quadri', 'Claquage du quadriceps', 'genou', 'dechirure', 'sprint|leg extension|extension des jambes|kick|' + IMPACT, ['squatesp'], 'velo', 'reh_genou', 'Isométrique sans douleur, puis charge progressive.'],
  ['pubalgie', 'Pubalgie / adducteurs', 'hanche', 'tendinite', 'sprint|cosaque|fente latérale|grand écart|adducteur|kick|pivot|sit-up|crunch|relevé de jambes|' + IMPACT, ['copenhague', 'pont'], 'velo', null, 'Gainage Copenhague progressif : réduit nettement les blessures des adducteurs.'],
  ['fessier', 'Tendinopathie fessière / bursite de hanche', 'hanche', 'tendinite', 'fente|bulgare|pistol|step|' + IMPACT, ['pont', 'clam'], 'velo', null, 'Évitez de croiser les jambes et de dormir sur le côté douloureux.'],
  ['conflit_hanche', 'Conflit de hanche (fémoro-acétabulaire)', 'hanche', 'autre', 'squat profond|pistol|grand écart|pigeon|cosaque|genoux poitrine|fente profonde', ['pont', 'clam'], '', null, 'Gardez la flexion de hanche sous 90° tant que ça pince.'],
  ['arthrose_hanche', 'Arthrose de hanche', 'hanche', 'arthrose', IMPACT + '|squat profond|grand écart|pigeon', ['pont', 'clam'], 'velo', null, 'Vélo, natation et renforcement : ils protègent l’articulation.'],
  ['prothese_hanche', 'Prothèse de hanche', 'hanche', 'operation', IMPACT + '|course|squat profond|pistol|grand écart|pigeon|croisé|rotation interne|cosaque|genoux poitrine|fente profonde', ['pont', 'clam'], 'velo', null, 'Pas de flexion au-delà de 90°, pas de jambes croisées (risque de luxation).'],
  // dos et cou
  ['lombalgie', 'Lombalgie (mal de dos)', 'dos', 'lombalgie', 'soulevé de terre|good morning|swing|rowing barre|sit-up|torsion|russian|hyperextension|squat barre|zercher|arraché|épaulé|jeté', ['birddog', 'curlup', 'gainlat'], '', 'reh_dos', 'Bouger aide : marche, gainage McGill (curl-up, bird dog, gainage latéral).'],
  ['hernie', 'Hernie discale', 'dos', 'hernie', 'soulevé de terre|good morning|swing|rowing barre|sit-up|crunch|torsion|russian|squat barre|zercher|arraché|épaulé|jeté|presse à cuisses|relevé de jambes|' + IMPACT, ['birddog', 'curlup', 'gainlat'], 'natation', 'reh_dos', 'Évitez flexion + rotation sous charge. Marche et natation conseillées.'],
  ['sciatique', 'Sciatique / cruralgie', 'dos', 'hernie', 'soulevé de terre|good morning|swing|sit-up|crunch|torsion|squat barre|jambes tendues|roumain|' + IMPACT, ['birddog', 'curlup'], 'natation', 'reh_dos', 'Si la douleur descend sous le genou ou en cas de faiblesse : avis médical.'],
  ['spondylo', 'Spondylolyse / spondylolisthésis', 'dos', 'lombalgie', 'hyperextension|superman|cobra|arraché|épaulé|jeté|soulevé de terre|squat barre|développé militaire debout|pont de lutte|cambr', ['curlup', 'deadbug', 'gainlat'], '', 'reh_dos', 'Évitez de cambrer le dos sous charge.'],
  ['cervicalgie', 'Douleur au cou (cervicalgie)', 'cou', 'lombalgie', 'nuque|shrug|tirage menton|pont de lutte|équilibre sur la tête|développé militaire', ['cou'], '', null, 'Isométriques du cou doux, épaules basses pendant les exercices.'],
  ['hernie_cervicale', 'Hernie cervicale', 'cou', 'hernie', 'nuque|shrug|tirage menton|pont de lutte|équilibre sur la tête|développé militaire|' + IMPACT, ['cou'], '', null, 'Douleur ou fourmillements dans le bras : avis médical.'],
  ['commotion', 'Commotion cérébrale', 'cou', 'autre', IMPACT + '|arraché|épaulé|équilibre sur les mains|handstand|roulade|tête en bas|tabata', [], 'velo', null, 'Reprise par étapes, sans contact ni effort maximal, avec l’accord du médecin.'],
  // épaule
  ['coiffe', 'Tendinopathie de la coiffe des rotateurs', 'epaule', 'tendinite', 'développé militaire|derrière la nuque|rowing menton|tirage menton|dips|push press|arraché|épaulé|jeté|kipping|muscle-up|pull-over|handstand|équilibre sur les mains', ['isorotext', 'rotext', 'facepull'], '', 'reh_epaule', 'Rotation externe et face pull : à faire toute l’année.'],
  ['conflit_epaule', 'Conflit sous-acromial (épaule qui pince)', 'epaule', 'tendinite', 'développé militaire|derrière la nuque|rowing menton|tirage menton|élévation latérale lourde|dips|push press|kipping|handstand', ['rotext', 'facepull', 'ytw'], '', 'reh_epaule', 'Bras sous l’horizontale tant que ça pince ; travaillez les omoplates.'],
  ['luxation_epaule', 'Luxation / instabilité de l’épaule', 'epaule', 'luxation', 'derrière la nuque|dips|pull-over|écarté|butterfly|traction large|arraché|kipping|muscle-up|handstand|développé militaire', ['isorotext', 'rotext'], '', 'reh_epaule', 'Évitez bras levé + tourné vers l’arrière (position de luxation).'],
  ['rupture_coiffe', 'Rupture / opération de la coiffe', 'epaule', 'operation', 'développé|traction|dips|pompe|rowing|tirage|arraché|épaulé|kettlebell', ['isoepaule'], '', 'reh_epaule', 'Selon le protocole du chirurgien : souvent 3 à 6 mois avant de recharger.'],
  ['capsulite', 'Capsulite rétractile (épaule gelée)', 'epaule', 'autre', 'développé militaire|derrière la nuque|traction|dips|handstand|arraché|pull-over', ['isoepaule'], '', 'reh_epaule', 'Mobilité douce et quotidienne, sans forcer la douleur.'],
  ['acromio', 'Entorse acromio-claviculaire', 'epaule', 'entorse', 'dips|développé couché|écarté|shrug|développé militaire|pompe', ['isoepaule'], '', 'reh_epaule', 'Pas d’appui lourd sur l’épaule pendant 4 à 8 semaines.'],
  ['pectoral', 'Déchirure du grand pectoral', 'epaule', 'dechirure', 'développé couché|développé incliné|écarté|dips|butterfly|pec deck|pull-over|pompe', ['isoepaule'], '', 'reh_epaule', 'Reprise du développé très progressive, prise serrée d’abord.'],
  ['biceps_long', 'Tendinite du long biceps', 'epaule', 'tendinite', 'curl barre|traction supination|chin|pull-over|dips|développé couché', ['rotext', 'facepull'], '', 'reh_epaule', 'Charges légères en curl marteau, pas de prise supination lourde.'],
  // coude, poignet, main
  ['epicondylite', 'Épicondylite (tennis elbow)', 'coude', 'tendinite', 'curl inversé|reverse curl|traction pronation|rowing barre|barre au front|extension des poignets', ['isowrist', 'wristecc'], '', 'reh_coude', 'Poignet isométrique puis excentrique : le traitement le plus efficace.'],
  ['epitrochleite', 'Épitrochléite (golf elbow)', 'coude', 'tendinite', 'curl barre|traction supination|chin|flexion des poignets|pull-over', ['isowrist'], '', 'reh_coude', 'Prises neutres (marteau), charges légères au début.'],
  ['canal_carpien', 'Canal carpien', 'poignet', 'autre', 'pompe|planche|appui sur les mains|burpee|ours|mountain|front squat|flexion des poignets|extension des poignets', ['isowrist'], '', 'reh_poignet', 'Pompes sur poignées ou poings, poignets bien droits.'],
  ['entorse_poignet', 'Entorse / douleur du poignet (TFCC)', 'poignet', 'entorse', 'pompe|front squat|épaulé|clean|curl barre|dips|burpee|ours|mountain|handstand', ['isowrist'], '', 'reh_poignet', 'Poignet neutre ; haltères plutôt que barre droite.'],
  ['fracture_poignet', 'Fracture du poignet', 'poignet', 'fracture', 'pompe|front squat|épaulé|dips|burpee|planche|appui sur les mains|traction', ['isowrist'], '', 'reh_poignet', 'Charge progressive après consolidation, avec le kiné.'],
  ['doigt', 'Poulie du doigt / entorse du pouce', 'poignet', 'entorse', 'traction|suspension|dead hang|escalade|kettlebell|soulevé de terre', [], '', 'reh_poignet', 'Sangles de tirage ; pas de suspension avant guérison.'],
  // ventre et tronc
  ['diastasis', 'Diastasis des abdominaux', 'ventre', 'autre', 'crunch|sit-up|relevé|v-up|roue|jackknife|portefeuille|burpee|soulevé de terre lourd', ['deadbug'], '', 'reh_cesar', 'Respiration et transverse d’abord ; pas de crunch tant que le ventre fait une bosse.'],
  ['hernie_abdo', 'Hernie inguinale / ombilicale', 'ventre', 'autre', 'crunch|sit-up|relevé|v-up|roue|soulevé de terre|squat barre|presse à cuisses', ['deadbug'], '', null, 'Soufflez à l’effort, pas d’apnée sous charge lourde ; avis médical.'],
  ['cotes', 'Côtes fêlées ou cassées', 'ventre', 'fracture', 'torsion|rotation|russian|crunch|sit-up|burpee|pompe|développé|tirage lourd|' + IMPACT, [], 'velo', null, 'Repos relatif 4 à 6 semaines ; marche et vélo doux.']
];
const INJ = Object.fromEntries(INJ_RAW.map(([id, n, z, t, av, pre, run, reh, tip]) => [id, { id, n, z, t, av: new RegExp(av, 'i'), pre, run, reh, tip }]));
const injOf = h => h && h.inj && INJ[h.inj];
// blessures actives (niveau ≥ 1) avec leur fiche
const injActive = () => ((S.health || {}).items || []).map(h => ({ h, i: injOf(h), l: hLevel(h) })).filter(x => x.i && x.l >= 1);
// exercice déconseillé par une blessure précise (en prudence ou strict)
function injRisk(txt) { const x = injActive().find(x => x.l >= 2 && x.i.av.test(txt)); return x ? { lvl: 2, z: x.i.z, why: `déconseillé avec votre ${x.i.n.toLowerCase()}` } : null; }
// course : remplacée par un cardio sans impact quand la blessure l’exige
function injNoRun() { const x = injActive().find(x => x.i.run && x.l >= 2); return x ? { sp: x.i.run, n: x.i.n } : null; }
function injAdapt(s) {
  if (!s || !S.health || !S.health.done) return s; const A = injActive(); if (!A.length) return s;
  const notes = s.healthSwap || [];
  // cardio à impact → vélo ou natation, même durée, même intensité
  const nr = injNoRun();
  if (nr && ['course', 'marche'].includes(s.sport) && (s.sport === 'course' || nr.sp === 'natation')) {
    const to = SPORTS[nr.sp] ? nr.sp : 'velo'; notes.push(`${SPORTS[s.sport].nom} → ${SPORTS[to].nom.toLowerCase()} (même durée, même intensité) : ${nr.n.toLowerCase()}`);
    s = { ...s, sport: to, nom: `${s.nom} · ${SPORTS[to].ic} ${SPORTS[to].nom.toLowerCase()} à la place`, blocks: (s.blocks || []).map(b => ({ ...b, d: String(b.d || '').replace(/course|courir|footing|foulée/gi, to === 'natation' ? 'nage' : 'pédalage') })) };
  }
  // soins : 1 à 2 exercices de rééducation légers après l’échauffement des séances de renforcement
  if (Array.isArray(s.items) && s.items.length && !s.items.some(it => Array.isArray(it.sets)) && ['muscu', 'hiit', 'mobilite'].includes(s.sport || 'muscu')) {
    const have = new Set(s.items.map(it => it.mv)), add = [];
    A.sort((a, b) => b.l - a.l).forEach(x => x.i.pre.forEach(mv => { const m = mvById(mv); if (add.length < 2 && m && matOk(m) && !have.has(mv) && !add.some(a => a.mv === mv)) add.push(m.t ? { ...T(mv, 2, Math.min(45, +m.t || 30), 30), soin: x.i.n } : { ...I(mv, 2, 12, 45), soin: x.i.n }); }));
    if (add.length) { let at = 0; while (at < s.items.length && isWarm(s.items[at])) at++; s.items = [...s.items.slice(0, at), ...add, ...s.items.slice(at)]; notes.push(`🩹 Soins ajoutés : ${add.map(a => mvName(a)).join(', ')}`); }
  }
  if (notes.length) s.healthSwap = notes;
  return s;
}
// fiche « ce que l’appli adapte » pour une blessure
function injCard(x) {
  const i = x.i, p = i.reh && PROGRAMS.find(q => q.id === i.reh);
  return `<div class="card" style="margin-top:8px;border-color:rgba(56,189,248,.45)"><b>🩹 ${esc(i.n)}</b><div class="mu tiny">${['', 'vigilance', 'prudence', 'zone protégée'][x.l]} · ${H_STATUS[x.h.status] || ''}</div>
    <div class="small" style="margin-top:6px;line-height:1.5">💡 ${esc(i.tip)}${i.run && x.l >= 2 ? `<br>🔁 Course remplacée par ${i.run === 'natation' ? 'la natation' : 'le vélo'} dans vos programmes.` : ''}${i.pre.length ? `<br>➕ Soins ajoutés à vos séances : ${i.pre.filter(mvById).map(mv => esc(mvName({ mv }))).join(', ')}.` : ''}</div>
    ${p ? `<button class="btn sm w" style="margin-top:8px" onclick="openProg('${p.id}')">${p.ic} Programme conseillé : ${esc(p.nom)}</button>` : ''}</div>`;
}
// sélecteur de blessure précise (formulaire santé)
function injSelect() {
  const Z = H_ZONES(), byZ = {}; INJ_RAW.forEach(r => (byZ[r[2]] = byZ[r[2]] || []).push(r));
  return `<label class="f">Blessure ou problème précis (facultatif)<select class="in" id="hI" onchange="injPick(this.value)"><option value="">— Je ne sais pas / autre —</option>${Object.entries(byZ).map(([z, L]) => `<optgroup label="${esc(Z[z] || z)}">${L.map(r => `<option value="${r[0]}">${esc(r[1])}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
}
function injPick(id) { const i = INJ[id]; if (i) { if ($('#hZ')) $('#hZ').value = i.z; if ($('#hT')) $('#hT').value = i.t; } obHD(); if (OB && OB.hd) OB.hd.i = id; }
