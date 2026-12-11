// =====================================================================
// Bogatyr v7.1 : WOD (entraînements du jour) — les grands classiques : « Girls », « Heroes », compétitions, sans matériel
// Chaque WOD a 3 versions (Rx = officielle, Allégée, Débutant), un chrono adapté (For Time, AMRAP, EMOM, Tabata),
// l’historique et le record, et une alerte selon le profil santé.
// Charges : homme / femme.
// =====================================================================
const WOD_CAT = { girl: ['👩', 'Girls', 'Les références de base'], hero: ['🎖️', 'Heroes', 'Longs et exigeants, en hommage à des militaires et pompiers'], classic: ['🏆', 'Classiques & compétitions', 'Formats célèbres'], maison: ['🏠', 'Sans matériel', 'À la maison ou au parc'] };
const WOD_TYPE = { time: ['⏱', 'Pour le temps'], amrap: ['🔁', 'AMRAP'], emom: ['⏰', 'EMOM'], tabata: ['🔔', 'Tabata'], max: ['💯', 'Maximum de répétitions'] };
const WD = (id, n, cat, type, o) => Object.assign({ id, n, cat, type }, o);
const WODS = [
  // ---------- Girls ----------
  WD('fran', 'Fran', 'girl', 'time', { cap: 10, mat: ['barre', 'traction'], niv: 3, rx: ['21-15-9 répétitions de :', 'Thrusters 43 / 29 kg', 'Tractions'], sc: ['21-15-9 :', 'Thrusters 30 / 20 kg', 'Tractions avec élastique ou sautées'], deb: ['15-12-9 :', 'Thrusters avec 2 haltères (2×8 / 2×5 kg)', 'Tirages australiens (rowing sous une barre)'], bench: ['< 3 min', '< 5 min', '< 8 min'], tip: 'Le plus célèbre : court et violent. Coupez les séries tôt (ex. 11+10) plutôt que d’aller à l’échec.' }),
  WD('grace', 'Grace', 'girl', 'time', { cap: 10, mat: ['barre'], niv: 3, rx: ['30 épaulés-jetés (clean & jerk) 61 / 43 kg'], sc: ['30 épaulés-jetés 40 / 30 kg'], deb: ['30 épaulés-poussés avec 2 haltères (2×10 / 2×6 kg)'], bench: ['< 2 min', '< 4 min', '< 6 min'], tip: 'Une répétition = une montée au-dessus de la tête, bras tendus. Lâchez la barre à chaque fois si besoin, mais repartez vite.' }),
  WD('isabel', 'Isabel', 'girl', 'time', { cap: 10, mat: ['barre'], niv: 4, rx: ['30 arrachés (snatch) 61 / 43 kg'], sc: ['30 arrachés en puissance 35 / 25 kg'], deb: ['30 arrachés à un bras avec haltère (alterné, 12 / 8 kg)'], bench: ['< 2 min', '< 4 min', '< 7 min'], tip: 'Technique avant tout : si le mouvement se dégrade, allégez.' }),
  WD('helen', 'Helen', 'girl', 'time', { cap: 15, mat: ['kb', 'traction'], niv: 2, rx: ['3 tours :', 'Course 400 m', 'Kettlebell swings 24 / 16 kg × 21', 'Tractions × 12'], sc: ['3 tours :', 'Course 400 m', 'Swings 16 / 12 kg × 21', 'Tractions élastique × 12'], deb: ['3 tours :', 'Course ou marche rapide 300 m', 'Swings 12 / 8 kg × 15', 'Tirages australiens × 10'], bench: ['< 8 min', '< 11 min', '< 14 min'], tip: 'La course est votre récupération : partez vite sur les swings, respirez en courant.' }),
  WD('diane', 'Diane', 'girl', 'time', { cap: 12, mat: ['barre'], niv: 4, rx: ['21-15-9 :', 'Soulevés de terre 102 / 70 kg', 'Pompes en équilibre (HSPU)'], sc: ['21-15-9 :', 'Soulevés de terre 70 / 50 kg', 'Pompes pieds surélevés (pike)'], deb: ['15-12-9 :', 'Soulevés de terre roumains haltères 2×12 / 2×8 kg', 'Pompes sur les genoux'], bench: ['< 4 min', '< 7 min', '< 10 min'], tip: 'Dos neutre sur chaque soulevé de terre, même fatigué.' }),
  WD('elizabeth', 'Elizabeth', 'girl', 'time', { cap: 12, mat: ['barre', 'anneaux'], niv: 4, rx: ['21-15-9 :', 'Épaulés (squat clean) 61 / 43 kg', 'Dips aux anneaux'], sc: ['21-15-9 :', 'Épaulés 40 / 30 kg', 'Dips sur banc'], deb: ['15-12-9 :', 'Épaulés avec haltères 2×8 / 2×5 kg', 'Dips sur chaise, pieds au sol'], bench: ['< 5 min', '< 9 min', '< 13 min'] }),
  WD('karen', 'Karen', 'girl', 'time', { cap: 15, mat: ['wallball'], niv: 2, rx: ['150 wall balls 9 / 6 kg (cible 3 m / 2,70 m)'], sc: ['150 wall balls 6 / 4 kg'], deb: ['100 wall balls 4 kg (ou 100 squats + lancer de ballon)'], bench: ['< 7 min', '< 10 min', '< 14 min'], tip: 'Découpez dès le début : 10 séries de 15, 10 s de pause.' }),
  WD('annie', 'Annie', 'girl', 'time', { cap: 15, mat: ['corde'], niv: 2, rx: ['50-40-30-20-10 :', 'Double-unders (corde, 2 passages par saut)', 'Abdos (sit-ups)'], sc: ['50-40-30-20-10 :', 'Sauts simples à la corde × 2', 'Abdos'], deb: ['30-25-20-15-10 :', 'Sauts simples à la corde (ou jumping jacks)', 'Crunchs'], bench: ['< 7 min', '< 10 min', '< 14 min'] }),
  WD('jackie', 'Jackie', 'girl', 'time', { cap: 15, mat: ['rameur', 'barre', 'traction'], niv: 2, rx: ['Rameur 1 000 m', '50 thrusters barre 20 / 15 kg', '30 tractions'], sc: ['Rameur 1 000 m', '50 thrusters 15 / 10 kg', '30 tractions élastique'], deb: ['Rameur 600 m', '30 thrusters haltères légers', '20 tirages australiens'], bench: ['< 7 min', '< 10 min', '< 13 min'] }),
  WD('cindy', 'Cindy', 'girl', 'amrap', { dur: 20, mat: ['traction'], niv: 2, rx: ['Un maximum de tours en 20 min :', '5 tractions', '10 pompes', '15 squats'], sc: ['AMRAP 20 min :', '5 tractions élastique', '10 pompes sur les genoux', '15 squats'], deb: ['AMRAP 15 min :', '5 tirages australiens', '8 pompes mains surélevées', '12 squats sur chaise'], bench: ['25 tours et +', '18 tours et +', '12 tours et +'], tip: 'Gardez un rythme régulier : un tour toutes les 50 s environ.' }),
  WD('mary', 'Mary', 'girl', 'amrap', { dur: 20, mat: ['traction'], niv: 4, rx: ['AMRAP 20 min :', '5 pompes en équilibre (HSPU)', '10 pistol squats (alternés)', '15 tractions'], sc: ['AMRAP 20 min :', '5 pompes pike', '10 fentes', '15 tractions élastique'], deb: ['AMRAP 15 min :', '5 pompes mains surélevées', '10 fentes', '10 tirages australiens'], bench: ['20 tours et +', '12 tours et +', '7 tours et +'] }),
  WD('chelsea', 'Chelsea', 'girl', 'emom', { dur: 30, mat: ['traction'], niv: 3, rx: ['Chaque minute pendant 30 min :', '5 tractions', '10 pompes', '15 squats'], sc: ['EMOM 20 min :', '3 tractions élastique', '8 pompes', '12 squats'], deb: ['EMOM 15 min :', '3 tirages australiens', '5 pompes mains surélevées', '10 squats'], bench: ['30 minutes complètes', '25 minutes', '15 minutes'], tip: 'Le reste de chaque minute est votre repos. Si vous ratez une minute, passez à la version allégée.' }),
  WD('angie', 'Angie', 'girl', 'time', { cap: 35, mat: ['traction'], niv: 3, rx: ['Pour le temps, dans l’ordre :', '100 tractions', '100 pompes', '100 abdos', '100 squats'], sc: ['50 tractions élastique', '100 pompes (genoux si besoin)', '100 abdos', '100 squats'], deb: ['30 tirages australiens', '50 pompes mains surélevées', '50 crunchs', '50 squats'], bench: ['< 15 min', '< 22 min', '< 30 min'] }),
  WD('barbara', 'Barbara', 'girl', 'time', { cap: 45, mat: ['traction'], niv: 3, rx: ['5 tours, 3 min de repos entre chaque :', '20 tractions', '30 pompes', '40 abdos', '50 squats'], sc: ['5 tours (repos 3 min) :', '10 tractions élastique', '20 pompes', '30 abdos', '40 squats'], deb: ['3 tours (repos 3 min) :', '8 tirages australiens', '10 pompes genoux', '20 crunchs', '25 squats'], bench: ['< 30 min', '< 38 min', '< 45 min'] }),
  WD('kelly', 'Kelly', 'girl', 'time', { cap: 40, mat: ['box', 'wallball'], niv: 3, rx: ['5 tours :', 'Course 400 m', '30 box jumps 60 / 50 cm', '30 wall balls 9 / 6 kg'], sc: ['5 tours :', 'Course 400 m', '30 step-ups sur box', '30 wall balls 6 / 4 kg'], deb: ['3 tours :', 'Course ou marche rapide 300 m', '20 step-ups', '20 squats + lancer ballon léger'], bench: ['< 30 min', '< 37 min', '< 40 min'] }),
  WD('nancy', 'Nancy', 'girl', 'time', { cap: 25, mat: ['barre'], niv: 3, rx: ['5 tours :', 'Course 400 m', '15 squats barre au-dessus de la tête (OHS) 43 / 29 kg'], sc: ['5 tours :', 'Course 400 m', '15 OHS 20 / 15 kg'], deb: ['4 tours :', 'Course 300 m', '15 squats goblet haltère'], bench: ['< 13 min', '< 18 min', '< 24 min'] }),
  WD('eva', 'Eva', 'girl', 'time', { cap: 60, mat: ['kb', 'traction'], niv: 4, rx: ['5 tours :', 'Course 800 m', '30 kettlebell swings 32 / 24 kg', '30 tractions'], sc: ['5 tours :', 'Course 800 m', '30 swings 24 / 16 kg', '20 tractions élastique'], deb: ['3 tours :', 'Course 600 m', '20 swings 12 / 8 kg', '15 tirages australiens'], bench: ['< 40 min', '< 50 min', '< 60 min'] }),
  WD('nicole', 'Nicole', 'girl', 'amrap', { dur: 20, mat: ['traction'], niv: 3, score: 'tractions', rx: ['AMRAP 20 min :', 'Course 400 m', 'Maximum de tractions (une seule série)', 'Score : total des tractions'], sc: ['AMRAP 20 min :', 'Course 400 m', 'Max tractions élastique'], deb: ['AMRAP 15 min :', 'Course 300 m', 'Max tirages australiens'], bench: ['100 tractions et +', '60 et +', '30 et +'] }),
  WD('amanda', 'Amanda', 'girl', 'time', { cap: 15, mat: ['barre', 'anneaux'], niv: 4, rx: ['9-7-5 :', 'Muscle-ups aux anneaux', 'Arrachés (squat snatch) 61 / 43 kg'], sc: ['9-7-5 :', 'Tractions + dips (3 de chaque par muscle-up)', 'Arrachés 35 / 25 kg'], deb: ['9-7-5 :', 'Tractions élastique + dips sur banc', 'Arrachés haltère alternés'], bench: ['< 5 min', '< 9 min', '< 14 min'] }),
  WD('linda', 'Linda', 'girl', 'time', { cap: 35, mat: ['barre', 'banc'], niv: 4, rx: ['10-9-8-7-6-5-4-3-2-1 de :', 'Soulevé de terre 1,5 × poids du corps', 'Développé couché 1 × poids du corps', 'Épaulé 0,75 × poids du corps'], sc: ['Même schéma à 60 % des charges'], deb: ['5-4-3-2-1 à charges légères, technique parfaite'], bench: ['< 20 min', '< 28 min', '< 35 min'], tip: 'Surnommé « les 3 barres de la mort ».' }),
  WD('lynne', 'Lynne', 'girl', 'max', { mat: ['barre', 'banc', 'traction'], niv: 3, score: 'répétitions', rx: ['5 tours, repos libre :', 'Max développé couché au poids du corps', 'Max tractions', 'Score : total des répétitions'], sc: ['5 tours :', 'Max développé couché à 60 % du poids du corps', 'Max tractions élastique'], deb: ['3 tours :', 'Max pompes', 'Max tirages australiens'], bench: ['150 et +', '90 et +', '50 et +'] }),
  // ---------- Heroes ----------
  WD('murph', 'Murph', 'hero', 'time', { cap: 75, mat: ['traction', 'gilet'], niv: 4, rx: ['Pour le temps, avec gilet lesté 9 / 6 kg :', 'Course 1,6 km', '100 tractions', '200 pompes', '300 squats', 'Course 1,6 km', '(tractions, pompes, squats découpables : ex. 20 tours de 5-10-15)'], sc: ['Sans gilet :', 'Course 1,6 km', '100 tractions élastique', '200 pompes (genoux si besoin)', '300 squats', 'Course 1,6 km'], deb: ['« Demi-Murph » sans gilet :', 'Course 800 m', '50 tirages australiens', '100 pompes mains surélevées', '150 squats', 'Course 800 m'], bench: ['< 40 min', '< 55 min', '< 70 min'], tip: 'En hommage au lieutenant Michael Murphy (US Navy). Tradition : chaque année le dernier lundi de mai. Buvez avant, partez lentement.' }),
  WD('dt', 'DT', 'hero', 'time', { cap: 15, mat: ['barre'], niv: 4, rx: ['5 tours, barre 70 / 47 kg :', '12 soulevés de terre', '9 épaulés suspendus (hang power clean)', '6 jetés poussés (push jerk)'], sc: ['5 tours, barre 50 / 35 kg'], deb: ['3 tours, 2 haltères (2×10 / 2×6 kg)'], bench: ['< 6 min', '< 9 min', '< 13 min'], tip: 'Sans lâcher la barre si possible. Dos neutre sur les soulevés de terre.' }),
  WD('jt', 'JT', 'hero', 'time', { cap: 15, mat: ['anneaux'], niv: 4, rx: ['21-15-9 :', 'Pompes en équilibre (HSPU)', 'Dips aux anneaux', 'Pompes'], sc: ['21-15-9 :', 'Pompes pike', 'Dips sur banc', 'Pompes'], deb: ['15-12-9 :', 'Développé haltères debout', 'Dips sur chaise', 'Pompes genoux'], bench: ['< 8 min', '< 12 min', '< 15 min'] }),
  WD('michael', 'Michael', 'hero', 'time', { cap: 40, mat: ['aucun'], niv: 3, rx: ['3 tours :', 'Course 800 m', '50 extensions lombaires', '50 abdos'], sc: ['3 tours :', 'Course 800 m', '30 superman', '30 abdos'], deb: ['2 tours :', 'Course 600 m', '20 superman', '20 crunchs'], bench: ['< 25 min', '< 32 min', '< 40 min'] }),
  WD('nate', 'Nate', 'hero', 'amrap', { dur: 20, mat: ['anneaux', 'kb'], niv: 4, rx: ['AMRAP 20 min :', '2 muscle-ups', '4 pompes en équilibre (HSPU)', '8 kettlebell swings 32 / 24 kg'], sc: ['AMRAP 20 min :', '4 tractions + 4 dips', '4 pompes pike', '8 swings 24 / 16 kg'], deb: ['AMRAP 15 min :', '4 tirages australiens', '4 pompes', '8 swings 12 / 8 kg'], bench: ['15 tours et +', '9 tours et +', '5 tours et +'] }),
  WD('randy', 'Randy', 'hero', 'time', { cap: 15, mat: ['barre'], niv: 3, rx: ['75 arrachés en puissance (power snatch) 34 / 25 kg'], sc: ['75 arrachés 25 / 15 kg'], deb: ['50 arrachés haltère alternés 10 / 6 kg'], bench: ['< 5 min', '< 8 min', '< 12 min'] }),
  WD('josh', 'Josh', 'hero', 'time', { cap: 20, mat: ['barre', 'traction'], niv: 4, rx: ['21 OHS 43 / 29 kg', '42 tractions', '15 OHS', '30 tractions', '9 OHS', '18 tractions'], sc: ['OHS 20 / 15 kg, tractions élastique'], deb: ['Squats goblet et tirages australiens, moitié des répétitions'], bench: ['< 12 min', '< 17 min', '< 20 min'] }),
  WD('badger', 'Badger', 'hero', 'time', { cap: 45, mat: ['barre', 'traction'], niv: 4, rx: ['3 tours :', '30 épaulés (squat clean) 43 / 29 kg', '30 tractions', 'Course 800 m'], sc: ['3 tours :', '30 épaulés 30 / 20 kg', '20 tractions élastique', 'Course 800 m'], deb: ['2 tours :', '20 épaulés haltères légers', '15 tirages australiens', 'Course 600 m'], bench: ['< 25 min', '< 33 min', '< 42 min'] }),
  WD('jerry', 'Jerry', 'hero', 'time', { cap: 45, mat: ['rameur'], niv: 2, rx: ['Course 1,6 km', 'Rameur 2 000 m', 'Course 1,6 km'], sc: ['Course 1,2 km', 'Rameur 1 500 m', 'Course 1,2 km'], deb: ['Marche rapide ou course 800 m', 'Rameur 1 000 m', 'Marche rapide ou course 800 m'], bench: ['< 22 min', '< 28 min', '< 35 min'] }),
  WD('danny', 'Danny', 'hero', 'amrap', { dur: 20, mat: ['box', 'barre', 'traction'], niv: 3, rx: ['AMRAP 20 min :', '30 box jumps 60 cm', '20 développés poussés (push press) 52 / 34 kg', '30 tractions'], sc: ['AMRAP 20 min :', '30 step-ups', '20 push press 30 / 20 kg', '20 tractions élastique'], deb: ['AMRAP 15 min :', '20 step-ups', '15 développés haltères', '15 tirages australiens'], bench: ['7 tours et +', '5 tours et +', '3 tours et +'] }),
  WD('seven', 'The Seven', 'hero', 'time', { cap: 50, mat: ['barre', 'kb', 'traction'], niv: 4, rx: ['7 tours de 7 répétitions :', 'Pompes en équilibre (HSPU)', 'Thrusters 61 / 43 kg', 'Genoux aux coudes', 'Soulevés de terre 111 / 75 kg', 'Burpees', 'Kettlebell swings 32 / 24 kg', 'Tractions'], sc: ['7 tours, charges ~60 %, pompes pike, relevés de genoux'], deb: ['4 tours, charges légères, versions de base'], bench: ['< 30 min', '< 40 min', '< 50 min'] }),
  WD('griff', 'Griff', 'hero', 'time', { cap: 20, mat: ['aucun'], niv: 2, rx: ['Course 800 m', 'Course 400 m à reculons', 'Course 800 m', 'Course 400 m à reculons'], sc: ['Même parcours, allure confortable'], deb: ['Moitié des distances, marche autorisée'], bench: ['< 12 min', '< 15 min', '< 19 min'] }),
  // ---------- Classiques & compétitions ----------
  WD('fgb', 'Fight Gone Bad', 'classic', 'max', { mat: ['wallball', 'barre', 'box', 'rameur'], niv: 3, score: 'répétitions', rx: ['3 tours, 1 min par atelier (on compte les répétitions) :', 'Wall balls 9 / 6 kg', 'Sumo deadlift high pull 34 / 25 kg', 'Box jumps 50 cm', 'Push press 34 / 25 kg', 'Rameur (calories)', '1 min de repos'], sc: ['Mêmes ateliers, charges 20 / 15 kg, step-ups'], deb: ['2 tours, charges légères'], bench: ['350 et +', '250 et +', '150 et +'], tip: '17 minutes au total. Score = total des répétitions et calories.' }),
  WD('filthy', 'Filthy Fifty', 'classic', 'time', { cap: 40, mat: ['box', 'traction', 'kb', 'barre', 'wallball', 'corde'], niv: 3, rx: ['50 de chaque, dans l’ordre :', 'Box jumps 60 cm', 'Tractions sautées', 'Kettlebell swings 16 / 12 kg', 'Fentes marchées (pas)', 'Genoux aux coudes', 'Push press 20 / 15 kg', 'Extensions lombaires', 'Wall balls 9 / 6 kg', 'Burpees', 'Double-unders'], sc: ['50 de chaque, versions allégées (step-ups, relevés de genoux, sauts simples ×2)'], deb: ['« Filthy 30 » : 30 de chaque, versions de base'], bench: ['< 20 min', '< 28 min', '< 38 min'] }),
  WD('chief', 'The Chief', 'classic', 'amrap', { dur: 19, mat: ['barre'], niv: 3, rx: ['5 × AMRAP 3 min, 1 min de repos entre :', '3 épaulés en puissance 61 / 43 kg', '6 pompes', '9 squats', 'Score : total des tours'], sc: ['Épaulés 40 / 30 kg'], deb: ['Épaulés haltères, pompes genoux'], bench: ['25 tours et +', '18 tours et +', '12 tours et +'] }),
  WD('o165', 'Open 16.5', 'classic', 'time', { cap: 25, mat: ['barre'], niv: 4, rx: ['21-18-15-12-9-6-3 :', 'Thrusters 43 / 29 kg', 'Burpees en sautant par-dessus la barre'], sc: ['Thrusters 30 / 20 kg'], deb: ['15-12-9-6-3, thrusters haltères légers, burpees sans saut'], bench: ['< 12 min', '< 18 min', '< 24 min'], tip: 'Épreuve des CrossFit Games Open (également 14.5).' }),
  WD('deathbur', 'Death by burpees', 'classic', 'emom', { dur: 20, mat: ['aucun'], niv: 2, ladder: 1, rx: ['Minute 1 : 1 burpee, minute 2 : 2 burpees… +1 chaque minute', 'Jusqu’à ne plus réussir dans la minute', 'Score : dernière minute complète'], sc: ['Même principe, burpees sans saut ni pompe'], deb: ['Squats au lieu de burpees'], bench: ['15 min et +', '11 min et +', '7 min et +'] }),
  WD('tse', 'Tabata Something Else', 'classic', 'tabata', { rounds: 32, mat: ['traction'], niv: 3, score: 'répétitions', rx: ['32 intervalles 20 s d’effort / 10 s de repos (16 min) :', '8 × tractions', '8 × pompes', '8 × abdos', '8 × squats', 'Score : total des répétitions'], sc: ['Tractions élastique, pompes genoux'], deb: ['Tirages australiens, pompes mains surélevées, crunchs'], bench: ['450 et +', '330 et +', '220 et +'] }),
  // ---------- Sans matériel ----------
  WD('b100', 'Burpees 100', 'maison', 'time', { cap: 15, mat: ['aucun'], niv: 2, rx: ['100 burpees pour le temps'], sc: ['75 burpees'], deb: ['50 burpees sans saut (ou 100 squats)'], bench: ['< 6 min', '< 9 min', '< 13 min'] }),
  WD('hamrap', 'Maison 20', 'maison', 'amrap', { dur: 20, mat: ['aucun'], niv: 2, rx: ['AMRAP 20 min :', '10 burpees', '15 squats sautés', '20 mountain climbers (par jambe)', '10 pompes'], sc: ['AMRAP 20 min :', '8 burpees', '15 squats', '20 mountain climbers', '8 pompes genoux'], deb: ['AMRAP 12 min :', '5 burpees sans saut', '10 squats', '10 mountain climbers lents', '5 pompes mains surélevées'], bench: ['10 tours et +', '7 tours et +', '4 tours et +'] }),
  WD('hchelsea', 'Chelsea maison', 'maison', 'emom', { dur: 20, mat: ['aucun'], niv: 2, rx: ['EMOM 20 min :', '10 pompes', '15 squats'], sc: ['EMOM 15 min :', '8 pompes', '12 squats'], deb: ['EMOM 10 min :', '5 pompes mains surélevées', '10 squats sur chaise'], bench: ['20 minutes', '15 minutes', '10 minutes'] }),
  WD('htabata', 'Tabata maison', 'maison', 'tabata', { rounds: 32, mat: ['aucun'], niv: 2, score: 'répétitions', rx: ['32 intervalles 20 s / 10 s (16 min) :', '8 × squats', '8 × pompes', '8 × crunchs', '8 × mountain climbers'], sc: ['Pompes genoux'], deb: ['16 intervalles (8 min), versions de base'], bench: ['400 et +', '300 et +', '200 et +'] }),
  WD('hsquat', 'Death by squats', 'maison', 'emom', { dur: 25, mat: ['aucun'], niv: 1, ladder: 1, rx: ['Minute 1 : 2 squats, puis +2 chaque minute', 'Jusqu’à ne plus réussir dans la minute'], sc: ['+1 squat par minute'], deb: ['Squats sur chaise, +1 par minute'], bench: ['17 min et +', '13 min et +', '9 min et +'] }),
  WD('hcindy', 'Cindy sans barre', 'maison', 'amrap', { dur: 20, mat: ['aucun'], niv: 2, rx: ['AMRAP 20 min :', '5 tirages sous une table (ou rowing serviette)', '10 pompes', '15 squats'], sc: ['AMRAP 20 min, pompes genoux'], deb: ['AMRAP 12 min, pompes mains surélevées'], bench: ['20 tours et +', '14 tours et +', '8 tours et +'] }),
];
const WLV = { rx: 'Rx (officielle)', sc: 'Allégée', deb: 'Débutant' };
const WMAT = { barre: 'barre', traction: 'barre de traction', kb: 'kettlebell', rameur: 'rameur', skierg: 'SkiErg', corde: 'corde à sauter', box: 'box', wallball: 'médecine-ball', anneaux: 'anneaux', gilet: 'gilet lesté', banc: 'banc', aucun: 'aucun' };
const wodMatOk = w => { const M = S.profile.mat || [], sal = M.includes('salle'); return w.mat.every(m => m === 'aucun' || m === 'gilet' || m === 'sac' || sal || (m === 'kb' && (M.includes('kb') || M.includes('halteres'))) || (m === 'halteres' && M.includes('halteres')) || (m === 'piscine' && M.includes('piscine')) || (m === 'traction' && M.includes('barre'))); };
// alerte santé : on cherche dans le texte de la version choisie les mouvements à risque pour les zones protégées
function wodRisk(w, lv) {
  if (!S.health || !S.health.done) return null; const txt = (w[lv] || []).join(' ').toLowerCase(), Z = healthZones();
  const rx = { genou: /saut|jump|box|course|burpee|pistol|fente|squat|thruster|wall ball|double/, cheville: /saut|jump|box|course|burpee|corde|double/, dos: /soulevé|deadlift|épaulé|clean|arraché|snatch|swing|extension|abdos|sit-up|thruster/, epaule: /équilibre|hspu|jeté|jerk|push press|arraché|snatch|ohs|dips|muscle|traction|développé|wall ball|thruster/, coude: /dips|traction|muscle|pompe/, poignet: /pompe|burpee|épaulé|clean|front|hspu/, hanche: /squat|fente|pistol|saut|swing/, ventre: /abdos|sit-up|crunch|genoux aux coudes|burpee/ };
  const hit = Object.keys(rx).filter(z => (Z[z] || 0) >= 2 && rx[z].test(txt)); if (hit.length) return { lvl: Math.max(...hit.map(z => Z[z])), z: hit };
  if (medHigh() && w.niv >= 2 && lv !== 'deb') return { lvl: 2, z: ['coeur'] }; return null;
}
const wodBest = id => { const L = (S.wods || {})[id] || []; if (!L.length) return null; const w = WODS.find(x => x.id === id); const sc = r => r.lv === 'rx' ? 2 : r.lv === 'sc' ? 1 : 0;
  return L.slice().sort((a, b) => sc(b) - sc(a) || (w.type === 'time' ? (a.sec || 1e9) - (b.sec || 1e9) : (b.v || 0) - (a.v || 0)))[0]; };
const wodRes = (w, r) => !r ? '' : (w.type === 'time' ? (r.cap ? `limite atteinte (${r.v || 0} rép.)` : fmtClock(r.sec)) : w.type === 'amrap' ? `${r.rounds || 0} tours${r.reps ? ' + ' + r.reps : ''}` : w.type === 'emom' ? `${r.v || 0} min` : `${r.v || 0} ${w.score || 'rép.'}`) + ` · ${r.lv === 'rx' ? 'Rx' : r.lv === 'sc' ? 'allégée' : 'débutant'}`;

let WF = 'all', WQ = '', WN = 0;
function vWods() {
  const F = [['all', 'Tous'], ['ok', '✅ Mon matériel'], ...Object.entries(WOD_CAT).map(([k, v]) => [k, v[0] + ' ' + v[1]])];
  const L = WODS.filter(w => (!WN || w.niv === WN) && (WF === 'all' || (WF === 'ok' ? wodMatOk(w) : w.cat === WF)) && (!WQ || (w.n + ' ' + w.rx.join(' ')).toLowerCase().includes(WQ.toLowerCase())));
  const done = Object.keys(S.wods || {}).length;
  let h = `<h1 class="vt">🔥 WOD · Cross-training</h1><p class="mu small" style="margin:-4px 0 10px">${WODS.length} entraînements célèbres, chacun en 3 versions : officielle, allégée, débutant. ${done ? `${done} déjà réalisé${done > 1 ? 's' : ''}.` : ''}</p>
    <input class="in" placeholder="Rechercher (Fran, Murph, tractions…)" value="${esc(WQ)}" oninput="WQ=this.value;clearTimeout(window.__wq);window.__wq=setTimeout(()=>{render();const i=$('#view input');i&&(i.focus(),i.setSelectionRange(99,99))},250)">
    <div class="chips" style="flex-wrap:nowrap;overflow-x:auto;margin:10px 0">${F.map(([k, l]) => `<button class="chip ${WF === k ? 'on' : ''}" onclick="WF='${k}';render()">${l}</button>`).join('')}</div>
    <div class="chips" style="flex-wrap:nowrap;overflow-x:auto;margin:-2px 0 10px">${[[0, 'Tous niveaux'], [1, '● Débutant'], [2, '●● Intermédiaire'], [3, '●●● Confirmé'], [4, '●●●● Élite']].map(([k, l]) => `<button class="chip ${WN === k ? 'on' : ''}" onclick="WN=${k};render()">${l}</button>`).join('')}</div>`;
  const today_ = typeof wodOfDay === 'function' ? wodOfDay() : WODS[Math.floor(Date.now() / 864e5) % WODS.length];
  if (WF === 'all' && !WQ) h += `<div class="card" style="border-color:rgba(249,115,22,.55);cursor:pointer" onclick="wodSheet('${today_.id}')"><div class="mu tiny">WOD DU JOUR</div><b style="font-size:20px">${WOD_TYPE[today_.type][0]} ${today_.n}</b><div class="mu small">${esc(today_.rx.slice(0, 3).join(' · '))}</div></div>`;
  const cats = WF === 'all' || WF === 'ok' ? Object.keys(WOD_CAT) : [WF];
  cats.forEach(c => { const G = L.filter(w => w.cat === c); if (!G.length) return; h += `<h3 class="sec">${WOD_CAT[c][0]} ${WOD_CAT[c][1]}</h3>` + G.map(w => { const b = wodBest(w.id), r = wodRisk(w, 'rx');
    return `<button class="li" onclick="wodSheet('${w.id}')"><span class="em" style="font-size:22px">${WOD_TYPE[w.type][0]}</span><span class="t"><b>${w.n}${r ? ' ⚠️' : ''}</b><small>${WOD_TYPE[w.type][1]}${w.dur ? ' ' + w.dur + ' min' : w.cap ? ' · limite ' + w.cap + ' min' : ''} · ${'●'.repeat(w.niv)}${'○'.repeat(4 - w.niv)} · ${w.mat.map(m => WMAT[m]).join(', ')}${b ? ` · 🏅 ${wodRes(w, b)}` : ''}</small></span>${ic('right')}</button>`; }).join(''); });
  if (!L.length) h += '<div class="mu small" style="padding:20px;text-align:center">Aucun WOD ne correspond.</div>';
  h += `<p class="mu tiny" style="margin-top:14px;line-height:1.5">« Rx » = version officielle avec les charges de référence (homme / femme). Choisissez la version qui vous permet de garder une technique propre du début à la fin.</p>`;
  $('#view').innerHTML = h;
}
let WLVL = {};
function wodSheet(id, lv) {
  const w = WODS.find(x => x.id === id); if (!w) return; lv = lv || WLVL[id] || (S.easy ? 'deb' : 'sc'); WLVL[id] = lv;
  const r = wodRisk(w, lv), H = ((S.wods || {})[id] || []).slice().reverse(), b = wodBest(id);
  sheet(`<div class="mu tiny">${WOD_CAT[w.cat][0]} ${WOD_CAT[w.cat][1].toUpperCase()}</div><h2 style="margin-top:2px" class="fav-h">${w.n}${favBtn('wod', w.id)}</h2>
    <div class="mu small">${WOD_TYPE[w.type][0]} ${WOD_TYPE[w.type][1]}${w.dur ? ' · ' + w.dur + ' min' : ''}${w.cap ? ' · limite ' + w.cap + ' min' : ''} · difficulté ${'●'.repeat(w.niv)}${'○'.repeat(4 - w.niv)}</div>
    <div class="seg" style="margin:12px 0">${Object.entries(WLV).map(([k, l]) => `<button class="${lv === k ? 'on' : ''}" onclick="wodSheet('${id}','${k}')">${l}</button>`).join('')}</div>
    <div class="card" style="font-size:16px;line-height:1.7">${w[lv].map((x, i) => i === 0 && /:$/.test(x) ? `<b>${esc(x)}</b>` : `<div>• ${esc(x)}</div>`).join('')}</div>
    ${r ? `<div class="tip" style="border-color:rgba(244,63,94,.55)">🛡️ ${r.z.includes('coeur') ? 'Effort très intense : uniquement avec l’accord de votre médecin.' : `Attention à votre ${r.z.map(z => (H_ZONES()[z] || z).toLowerCase()).join(', ')} : ${r.lvl >= 3 ? 'cette version sollicite une zone protégée, choisissez la version Débutant ou un autre WOD.' : 'prenez la version Débutant et arrêtez à la moindre douleur.'}`}</div>` : ''}
    ${(S.wodDefis || {})[id] ? `<div class="card" style="border-color:rgba(249,115,22,.6)"><b>🔥 Défi de ${esc(S.wodDefis[id].f)}</b><div class="small">Son score : <b>${wodRes(w, S.wodDefis[id].r)}</b>. À vous de le battre !</div></div>` : ''}
    ${w.tip ? `<p class="small mu" style="line-height:1.5">💡 ${esc(w.tip)}</p>` : ''}
    <div class="card small"><b>Repères (version Rx)</b><div class="grid3" style="margin-top:6px;text-align:center"><div>🥇<br>${w.bench[0]}</div><div>🥈<br>${w.bench[1]}</div><div>🥉<br>${w.bench[2]}</div></div></div>
    <div class="mu tiny" style="margin:4px 0 10px">Matériel : ${w.mat.map(m => WMAT[m]).join(', ')}. Échauffez-vous 10 min avant (cardio léger + mouvements du WOD à vide).</div>
    <button class="btn pri w" style="font-size:17px;padding:15px" onclick="wodStart('${id}','${lv}')">▶ Lancer le chrono</button>
    <div class="grid2" style="margin-top:8px"><button class="btn" onclick="wodLog('${id}','${lv}')">✍️ Noter un score</button><button class="btn" onclick="wodChallenge(null,'${id}')">🔥 Défier un ami</button></div>
    ${H.length ? `<h3 class="sec">Mes résultats</h3>${H.slice(0, 8).map(x => `<div class="row small" style="justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--line)"><span>${fmtDate(x.date, { day: 'numeric', month: 'short', year: '2-digit' })}</span><b>${wodRes(w, x)}${x === b ? ' 🏅' : ''}</b></div>`).join('')}` : ''}`);
}
// ---------- chrono ----------
let WT = null;
function wodStart(id, lv, go) {
  const w = WODS.find(x => x.id === id); closeSheet();
  if (!go && !(S.wodSkip || {})[w.ladder ? 'ladder' : w.type]) return wodRules(w, lv);
  awakeOn();
  const tot = w.type === 'amrap' ? w.dur * 60 : w.type === 'emom' ? w.dur * 60 : w.type === 'tabata' ? (w.rounds || 32) * 30 : w.type === 'time' ? (w.cap || 30) * 60 : 0;
  WT = { w, lv, tot, t0: 0, cd: 10, rounds: 0, run: true, okM: {}, reps: 0, repI: {} };
  let el = $('#wodT'); if (!el) { el = document.createElement('div'); el.id = 'wodT'; document.body.appendChild(el); } document.body.style.overflow = 'hidden';
  el.innerHTML = `<div class="wod-top"><b>${w.n}</b><span>${WLV[lv]}</span><button class="btn sm ghost" onclick="wodQuit()">${ic('x')}</button></div>
    <div class="wod-phase" id="wPh">Prêt ?</div><div class="wod-clock" id="wCl">10</div><div class="wod-sub" id="wSub"></div>
    <div class="wod-moves">${w[lv].map(x => `<div>${esc(x)}</div>`).join('')}</div>
    <div class="wod-btns">${w.type === 'emom' ? (w.ladder ? `<button class="btn pri" id="wOk" onclick="wodMin(1)">✅ Minute réussie</button><button class="btn dan" onclick="wodMin(0)">❌ Pas fini : j’arrête</button>` : `<button class="btn pri" id="wOk" onclick="wodMin(1)">✅ Minute réussie</button><button class="btn" id="wKo" onclick="wodMin(0)">❌ Ratée</button>`)
      : w.type === 'tabata' || w.type === 'max' ? `<button class="btn pri wod-plus" onclick="wodRep(1)">+1 répétition</button><button class="btn" onclick="wodRep(-1)">−1</button>`
      : `<button class="btn" onclick="WT.rounds++;haptic(15);wodUi()">+1 tour</button>`}</div>
    <div class="wod-btns" style="margin-top:8px"><span></span><button class="btn ${w.type === 'time' ? 'pri' : 'ghost'}" id="wEnd" onclick="wodFinish()">${w.type === 'time' ? '🏁 Terminé' : '■ Arrêter'}</button></div>`;
  if (S.voice !== false) say(`${w.n}. Départ dans 10 secondes.`);
  WT.iv = setInterval(wodTick, 250); wodUi();
}
function wodTick() {
  if (!WT) return; const now = Date.now();
  if (WT.cd > 0) { if (!WT.cdT) WT.cdT = now; const left = 10 - Math.floor((now - WT.cdT) / 1000); if (left !== WT.cd) { WT.cd = left; if (left <= 3 && left > 0) beep(660, 120); if (left <= 0) { WT.t0 = now; beep(990, 400); if (S.voice !== false) say('Go !'); } } return wodUi(); }
  const el = (now - WT.t0) / 1000, w = WT.w, s = Math.floor(el);
  if (s !== WT.last) { WT.last = s;
    if (w.type === 'emom' && s % 60 === 0 && s > 0 && s < WT.tot) { beep(880, 250); if (S.voice !== false) say(`Minute ${s / 60 + 1}`); }
    if (w.type === 'emom' && s % 60 >= 57) beep(660, 80);
    if (w.type === 'tabata') { const ph = s % 30; if (ph === 0) beep(990, 300); if (ph === 20) beep(500, 300); }
    if ((w.type === 'amrap' || w.type === 'emom' || w.type === 'tabata') && WT.tot - s === 60 && S.voice !== false) say('Dernière minute');
    if (WT.tot && s >= WT.tot) { beep(990, 700); if (S.voice !== false) say(w.type === 'time' ? 'Temps limite atteint' : 'Terminé !'); WT.done = true; return wodFinish(); } }
  wodUi();
}
function wodUi() {
  if (!WT || !$('#wodT')) return; const w = WT.w, set = (id, v) => { const e = $('#' + id); if (e) e.innerHTML = v; };
  if (WT.cd > 0) { set('wCl', WT.cd); set('wPh', 'Départ dans'); return; }
  const el = (Date.now() - WT.t0) / 1000;
  if (w.type === 'time') { set('wPh', 'Pour le temps'); set('wCl', fmtClock(el)); set('wSub', `Limite ${w.cap} min${WT.rounds ? ' · ' + WT.rounds + ' tour(s)' : ''}`); }
  else if (w.type === 'amrap') { set('wPh', 'AMRAP · temps restant'); set('wCl', fmtClock(WT.tot - el)); set('wSub', `${WT.rounds} tour(s) terminés`); }
  else if (w.type === 'emom') { const m = Math.floor(el / 60) + 1, st = WT.okM[m], nOk = Object.values(WT.okM).filter(x => x === 1).length; set('wPh', `Minute ${m} / ${w.dur}${w.ladder ? ` · ${w.id === 'hsquat' ? 2 * m : m} répétitions` : ''}`); set('wCl', fmtClock(60 - el % 60));
    set('wSub', `${st === 1 ? '✅ Réussie : repos jusqu’au top' : st === 0 ? '❌ Ratée : repartez au prochain top' : 'Faites vos répétitions puis touchez ✅'} · ${nOk} réussie${nOk > 1 ? 's' : ''}`);
    const ok = $('#wOk'), ko = $('#wKo'); if (ok) ok.disabled = st !== undefined; if (ko) ko.disabled = st !== undefined; $('#wodT').classList.toggle('rest', st === 1); }
  else if (w.type === 'tabata') { const i = Math.floor(el / 30), ph = el % 30, work = ph < 20; WT.curI = i; set('wPh', `${work ? '💥 EFFORT' : '😮‍💨 REPOS'} · intervalle ${i + 1} / ${w.rounds || 32} · ${WT.repI[i] || 0} rép. · total ${WT.reps}`); set('wCl', Math.ceil(work ? 20 - ph : 30 - ph)); const mv = (w[WT.lv] || []).filter(x => /^\d+ ×|^8 ×/.test(x)); set('wSub', mv.length ? esc(mv[Math.floor(i / 8) % mv.length]) : ''); $('#wodT').classList.toggle('rest', !work); }
  else { set('wPh', 'Chrono'); set('wCl', fmtClock(el)); set('wSub', `${WT.reps} répétition${WT.reps > 1 ? 's' : ''} comptée${WT.reps > 1 ? 's' : ''}`); }
}
function wodQuit() { if (WT && WT.t0 && !confirm('Quitter sans enregistrer ?')) return; wodClose(); }
function wodClose() { if (WT) clearInterval(WT.iv); const e = $('#wodT'); if (e) e.remove(); document.body.style.overflow = ''; if (!S.awakeAll) awakeOff(); WT = null; }
function wodFinish() {
  if (!WT) return; const w = WT.w, lv = WT.lv, sec = WT.t0 ? Math.round((Date.now() - WT.t0) / 1000) : 0, capHit = w.type === 'time' && WT.done, rounds = WT.rounds, okM = WT.okM, reps = WT.reps, fail = WT.fail, done = !!WT.done; wodClose(); wodLog(w.id, lv, { sec, capHit, rounds, okM, reps, fail, done, timed: true });
}
function wodLog(id, lv, o = {}) {
  const w = WODS.find(x => x.id === id), sec = o.sec || 0;
  const inp = w.type === 'time' ? (o.capHit ? `<p class="small">Temps limite atteint : combien de répétitions avez-vous faites au total ?</p><input class="in" type="number" inputmode="numeric" id="wV" placeholder="Répétitions">` : `<label class="f">Temps (min : s)<div class="row" style="gap:6px"><input class="in" type="number" inputmode="numeric" id="wM" value="${sec ? Math.floor(sec / 60) : ''}" placeholder="min"><b>:</b><input class="in" type="number" inputmode="numeric" id="wS" value="${sec ? sec % 60 : ''}" placeholder="s"></div></label>`)
    : w.type === 'amrap' ? `<div class="grid2"><label class="f">Tours complets<input class="in" type="number" inputmode="numeric" id="wR" value="${o.rounds || ''}"></label><label class="f">+ répétitions<input class="in" type="number" inputmode="numeric" id="wP" placeholder="0"></label></div>`
    : w.type === 'emom' && o.timed ? wodEmomRes(w, o)
    : `<label class="f">${w.type === 'emom' ? 'Minutes réussies' : 'Total (' + (w.score || 'répétitions') + ')'}<input class="in" type="number" inputmode="numeric" id="wV" value="${o.reps || ''}"></label>${o.reps ? '<p class="mu tiny">Compté pendant le chrono, corrigez si besoin.</p>' : ''}`;
  sheet(`<h2>📝 ${w.n} · ${WLV[lv]}</h2>${inp}
    <label class="f">Effort ressenti<input type="range" min="1" max="10" value="8" id="wE" oninput="$('#wEv').textContent=this.value" style="width:100%"><b id="wEv">8</b>/10</label>
    <label class="f">Note (charges, adaptations…)<input class="in" id="wNo" maxlength="120"></label>
    <button class="btn pri w" style="margin-top:10px" onclick="wodSave('${id}','${lv}',${sec},${o.capHit ? 1 : 0})">Enregistrer</button>`);
}
function wodSave(id, lv, sec, cap) {
  const w = WODS.find(x => x.id === id), g = s => +(($('#' + s) || {}).value || 0), r = { date: today(), lv };
  if (w.type === 'time') { if (cap) { r.cap = 1; r.v = g('wV'); r.sec = w.cap * 60; } else { r.sec = g('wM') * 60 + g('wS'); if (!r.sec) return toast('Indiquez votre temps'); } }
  else if (w.type === 'amrap') { r.rounds = g('wR'); r.reps = g('wP'); r.v = r.rounds * 1000 + r.reps; }
  else { r.v = g('wV'); if (!r.v) return toast('Indiquez votre score'); }
  const prev = wodBest(id); S.wods = S.wods || {}; (S.wods[id] = S.wods[id] || []).push(r);
  const pr = !prev || wodBest(id) === r; const note = ($('#wNo') || {}).value || '';
  closeSheet(); addSession({ id: uid(), date: today(), sport: 'hiit', nom: `WOD ${w.n} · ${lv === 'rx' ? 'Rx' : lv === 'sc' ? 'allégé' : 'débutant'}`, dur: Math.max(5, Math.round((sec || (w.dur || w.cap || 15) * 60) / 60)), rpe: g('wE') || 8, notes: `${wodRes(w, r)}${note ? ' · ' + note : ''}`, wod: id });
  if (pr && prev) setTimeout(() => toast(`🏅 Nouveau record sur ${w.n} !`, 4000), 800);
  const dF = (S.wodDefis || {})[id]; if (dF) { const won = w.type === 'time' ? (!r.cap && (dF.r.cap || r.sec < dF.r.sec)) : (r.v || 0) > (dF.r.v || 0); setTimeout(() => toast(won ? `🏆 Vous avez battu ${dF.f} sur ${w.n} !` : `${dF.f} garde l’avantage… la revanche ?`, 4500), 1600); }
}

/* ---------- règles avant de lancer (le format change tout : on l’explique avant le chrono) ---------- */
const WOD_RULES = {
  emom: ['⏰ EMOM : « chaque minute, à la minute »', ['Au <b>top de chaque minute</b>, faites toutes les répétitions indiquées.', 'Le temps qui reste dans la minute, c’est <b>votre repos</b>.', 'Dès que vous avez fini, touchez <b>✅ Minute réussie</b>.', 'Pas fini avant le top suivant ? Touchez <b>❌ Ratée</b> (ou rien) et repartez au top.', 'Score : <b>nombre de minutes réussies</b>. Un bip retentit 3 s avant chaque minute.']],
  ladder: ['🪜 « Death by » : une répétition de plus chaque minute', ['Minute 1 : 1 répétition, minute 2 : 2, minute 3 : 3… (le nombre s’affiche).', 'Finissez dans la minute puis touchez <b>✅ Minute réussie</b> ; le reste de la minute est votre repos.', 'Le jour où vous ne finissez pas dans la minute, c’est terminé : touchez <b>❌ Pas fini</b>.', 'Score : <b>dernière minute réussie</b>.']],
  amrap: ['🔁 AMRAP : le maximum de tours', ['Enchaînez les mouvements dans l’ordre, en boucle, jusqu’à la fin du chrono.', 'Touchez <b>+1 tour</b> à chaque tour terminé.', 'À la fin, ajoutez les répétitions du tour en cours.', 'Score : <b>tours + répétitions</b>. Gérez votre allure : partir trop vite se paie.']],
  time: ['⏱ Pour le temps', ['Faites tout le travail, dans l’ordre, <b>le plus vite possible</b>.', 'Repos libre, mais le chrono tourne.', 'Touchez <b>🏁 Terminé</b> dès la dernière répétition.', 'Si la limite de temps est atteinte, l’appli vous demandera vos répétitions.']],
  tabata: ['🔔 Tabata', ['<b>20 s à fond, 10 s de repos</b>, 8 fois par mouvement (4 min).', 'Touchez <b>+1 répétition</b> à chaque répétition (ou comptez de tête et corrigez à la fin).', 'Score : <b>total des répétitions</b>.']],
  max: ['💯 Maximum de répétitions', ['Faites le plus de répétitions possible, en respectant les temps et repos indiqués.', 'Touchez <b>+1 répétition</b> pour compter, ou notez le total à la fin.', 'Score : <b>total des répétitions</b>.']] };
function wodRules(w, lv) {
  const k = w.ladder ? 'ladder' : w.type, R0 = WOD_RULES[k] || WOD_RULES.time;
  sheet(`<h2>${R0[0]}</h2><p class="mu small" style="margin-top:-4px">${esc(w.n)} · ${WLV[lv]}</p>
    <ol class="wod-rules">${R0[1].map(x => `<li>${x}</li>`).join('')}</ol>
    <div class="card small"><b>Au programme</b>${w[lv].map(x => `<div>${esc(x)}</div>`).join('')}</div>
    <label class="row" style="gap:10px;margin:10px 0"><input type="checkbox" id="wRs"><span class="small">Je connais ce format, ne plus afficher</span></label>
    <button class="btn pri w" style="font-size:17px;padding:15px" onclick="if($('#wRs').checked){S.wodSkip=S.wodSkip||{};S.wodSkip['${k}']=1;save()}wodStart('${w.id}','${lv}',1)">▶ C’est parti (départ dans 10 s)</button>`);
}
/* EMOM : valider ou rater la minute en cours */
function wodMin(ok) {
  if (!WT || WT.cd > 0 || !WT.t0) return; const m = Math.floor((Date.now() - WT.t0) / 60000) + 1; if (WT.okM[m] !== undefined) return;
  WT.okM[m] = ok ? 1 : 0; haptic(ok ? 20 : [40, 30, 40]);
  if (!ok && WT.w.ladder) { WT.fail = m; if (S.voice !== false) say(`Terminé. ${m - 1} minutes réussies.`); return wodFinish(); }
  wodUi();
}
function wodRep(d) { if (!WT || WT.cd > 0) return; const i = WT.curI || 0; WT.repI[i] = Math.max(0, (WT.repI[i] || 0) + d); WT.reps = Math.max(0, WT.reps + d); haptic(8); wodUi(); }
/* fin d’EMOM : grille des minutes déjà remplie (✅ / ❌), modifiable d’un toucher, pas de question inutile */
function wodEmomRes(w, o) {
  const played = Math.min(w.dur, Math.max(1, Math.round(o.sec / 60))), used = Object.keys(o.okM || {}).length > 0;
  if (w.ladder) { const v = o.fail ? o.fail - 1 : Object.values(o.okM).filter(x => x === 1).length || played; return `<div class="card" style="text-align:center"><div class="mu small">Dernière minute réussie</div><div style="font-size:42px;font-weight:900">${v}</div></div><label class="f">Corriger si besoin<input class="in" type="number" inputmode="numeric" id="wV" value="${v}"></label>`; }
  window.__wm = Array.from({ length: played }, (_, i) => { const x = (o.okM || {})[i + 1]; return x === 0 ? 0 : x === 1 || !used || o.done ? 1 : 1; });
  const n = window.__wm.filter(Boolean).length;
  return `<div class="card" style="text-align:center"><div class="mu small">Minutes réussies</div><div style="font-size:42px;font-weight:900"><span id="wmN">${n}</span><small style="font-size:20px"> / ${w.dur}</small></div>${n === w.dur ? '<div>Toutes réussies 💪</div>' : ''}</div>
    <p class="mu tiny">Touchez une minute pour la corriger (✅ réussie / ❌ ratée).</p>
    <div class="wod-grid">${window.__wm.map((x, i) => `<button class="wm ${x ? 'ok' : 'ko'}" onclick="wodWm(${i},this)">${i + 1}<br>${x ? '✅' : '❌'}</button>`).join('')}</div>
    <input type="hidden" id="wV" value="${n}">`;
}
function wodWm(i, b) { window.__wm[i] = window.__wm[i] ? 0 : 1; b.className = 'wm ' + (window.__wm[i] ? 'ok' : 'ko'); b.innerHTML = `${i + 1}<br>${window.__wm[i] ? '✅' : '❌'}`; const n = window.__wm.filter(Boolean).length; $('#wV').value = n; $('#wmN').textContent = n; haptic(6); }

