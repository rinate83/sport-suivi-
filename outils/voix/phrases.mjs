// Liste des clips de la voix enregistrée : node outils/voix/phrases.mjs > /tmp/tts/clips.json
// Un clip = [texte tel qu’il est écrit dans l’appli, texte à prononcer (facultatif), vitesse (facultatif)]
import fs from 'fs';
let t = fs.readFileSync(new URL('../../tests/unit.mjs', import.meta.url), 'utf8'); t = t.slice(0, t.indexOf('let ok = 0;')).replace(/import .*?;\s*/g, '').replace(/import\.meta\.url/g, JSON.stringify(new URL('../../tests/unit.mjs', import.meta.url).href));
const D = new Function('fs', 'assert', t + `return { noms: LIB.filter(m => !m.ext).map(m => m.n), abs: ABS8.map(a => a.n), zen: Object.values(ZEN_TXT).flat().map(x => x[0]), zph: Object.values(ZEN_PH).map(x => x[0]), zn: ZEN.map(z => z.n), verb: Object.values(TKS).flatMap(k => k.say), sports: Object.values(SPORTS).map(s => s.nom), wu: WU_SAY };`)(fs, null);
const B = [], add = (k, s, v) => B.push([k, s || k, v || 1]);
// nombres : 0 à 100 puis les centaines ; 250 = « 200 » + « 50 »
for (let n = 0; n <= 100; n++) add(String(n), n + '.', .88);
for (let n = 2; n <= 9; n++) add(String(n * 100), n * 100 + '.', .9); add('1000', 'mille', .9);
for (let n = 1; n <= 50; n++) add(`${n} répétition${n > 1 ? 's' : ''}`, n === 1 ? 'une répétition.' : `${n} répétitions.`, .95);
for (let n = 1; n <= 60; n++) { add(`${n} seconde${n > 1 ? 's' : ''}`, n === 1 ? 'une seconde.' : `${n} secondes.`, .95); add(`${n} minute${n > 1 ? 's' : ''}`, n === 1 ? 'une minute.' : `${n} minutes.`, .95); }
for (let n = 2; n <= 10; n++) for (let j = 1; j <= n; j++) add(`Série ${j} sur ${n}`, `Série ${j}, sur ${n}.`);
for (let n = 1; n <= 100; n++) add(`à ${n}`, `à ${n}`, .92);
for (const [k, s] of [['kilos'], ['virgule 5 kilos'], ['virgule 25 kilos', 'virgule vingt-cinq kilos'], ['virgule 75 kilos', 'virgule soixante-quinze kilos']]) add(k, s, .92);
`C’est parti|C’est reparti|Go|Prépare-toi|Pars|Prêt|Mets-toi en place|Repos|Repos terminé|Terminé|Terminé, bravo|Dix secondes|Moitié|Dernière minute|Temps limite atteint|Voix activée|Toutes les séries sont faites, bravo|Série terminée|Série terminée, bravo|Place-toi|Dernière|Dernière série|Dernière série, donne tout|Maximum de répétitions|Enchaîne|Exercice suivant|En tempo|Sans tempo|Accélère|Récupère|Dernier effort, donne tout|Échauffement|tranquille|Retour au calme|Bravo|Bravo, c’est terminé|Plus que 1|Plus que 2|Plus que 3|Plus que cinq|Dix|Vingt|Trente répétitions|Abdos en 8 minutes|Pause|Ensuite|Pause automatique|Reprise|Bonne allure|Ralentis un peu|Plus vite|Un peu moins vite|Trottine|Récupération|Fractionné terminé, bravo|Appuie sur Terminer pour enregistrer|De retour sur le parcours|Attention, tu quittes le parcours|Il est à|Parcours terminé|kilomètre|kilomètres|mètres|heure|heures|kilomètres heure|au kilomètre|au kilo|virgule|allure|cadence|rythme|sur|Répétition|Exercice|Temps|Total|Kilomètre|Allure moyenne|Allure actuelle|Vitesse moyenne|Vitesse|Dénivelé|Il reste|Dernier kilomètre|Derniers 500 mètres|en|sur les|dernières minutes|À égalité avec|d’avance sur|de retard sur|ton record|Nouveau rang|minutes réussies|Départ dans 10 secondes|Minute|watts|Intervalle|Allonge-toi, au calme|Compte ton pouls|Debout|30 squats en 45 secondes|Tout de suite|Allonge-toi|Compte|répétitions`.split('|').forEach(x => add(x, x + '.'));
for (const [k, v] of Object.entries({ 'En tempo': 'En tempo !', 'Sans tempo': 'Sans tempo !', 'Échauffement': 'Échauffement !', 'Go': 'Allez !', 'Pars': 'Partez !' })) { const x = B.find(y => y[0] === k); x[1] = v; }
add('3, 2, 1', 'Trois. Deux. Un.', 1.15); add('Trois, deux, un', 'Trois. Deux. Un.', 1.15);
[...new Set(D.verb)].forEach(x => add(x, x + '.', .92));
// conseils de l’analyse vidéo
`Buste fier|Calibration faite. À toi|Coudes collés|Fesses plus basses|Gaine, hanches alignées|Genoux vers l’extérieur|Les deux jambes pareil|Maintenant, une répétition lente|Ralentis la descente|Reviens complètement|Talons au sol|Un peu plus bas|Pas comptée|Place-toi devant la caméra. Je démarre dès que je te vois en entier`.split('|').forEach(x => add(x, x + '.'));
D.sports.forEach(x => add(x, x + '.'));
D.wu.forEach(x => add(x, x.replace(/\s*\(([^)]*)\)/g, ', $1').replace(/\+/g, 'et').replace(/(\d+) s\b/g, '$1 secondes').replace(/[«»]/g, '') + '.', .95));
const dit = n => n.replace(/\s*\([^)]*\)/g, '').replace(/×/g, 'fois').replace(/(\d+)\/(\d+)/g, '$1 $2').replace(/\s*[:–—]\s*/g, ', ').trim();
const N = [...new Set([...D.noms, ...D.abs])].map(n => [n, dit(n) + '.', 1]);
const Z = [...new Set([...D.zen, ...D.zph, ...D.zn, 'Relâche les épaules, la mâchoire. Tu fais ça très bien.', 'Continue à ton rythme. Si tu te perds, reviens simplement au cercle.', 'Encore quelques respirations.', 'Installe-toi confortablement. On commence.', 'Suis le cercle : il grandit quand tu inspires, il rétrécit quand tu expires.', 'C’est terminé. Prends un instant avant de te relever.'])].map(x => [x, x, 1.18]);
const uniq = A => { const s = new Set(); return A.filter(x => !s.has(x[0]) && s.add(x[0])); };
process.stdout.write(JSON.stringify({ base: uniq(B), noms: N, zen: Z }));
