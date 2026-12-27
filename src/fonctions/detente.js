// ---------- v19.7 : Détente — respiration et méditation guidées (voix + cercle qui respire) ----------
// Rien ne part au serveur. Les minutes de détente sont gardées à part (S.zen) : elles ne comptent ni dans la charge d’entraînement ni dans les séances.
const ZEN = [
  { id: 'calme', e: '🌿', n: 'Retour au calme après séance', d: 'Allongé sur le dos ou debout. Respiration lente puis relâchement des muscles un à un. Idéal juste après l’entraînement.', dur: [3, 5, 10], g: 'calme' },
  { id: 'coherence', e: '💓', n: 'Cohérence cardiaque', d: 'Inspire 5 s, expire 5 s. Fait redescendre le cœur et le stress en quelques minutes.', dur: [3, 5, 10], pat: [['in', 5], ['out', 5]] },
  { id: 'soupir', e: '😮‍💨', n: 'Soupir de récupération', d: 'Deux inspirations par le nez, une longue expiration par la bouche : le plus rapide pour souffler après un gros effort.', dur: [2, 3, 5], pat: [['in', 2.5], ['in2', 1], ['out', 6]] },
  { id: 'carre', e: '🟩', n: 'Respiration carrée', d: '4 s pour inspirer, bloquer, expirer, bloquer. Recentre l’esprit avant une épreuve ou un examen.', dur: [3, 5, 10], pat: [['in', 4], ['hold', 4], ['out', 4], ['hold0', 4]] },
  { id: '478', e: '🌙', n: 'Respiration 4-7-8', d: 'Inspire 4 s, bloque 7 s, expire 8 s. Pour couper avec la journée ou t’endormir.', dur: [3, 5, 8], pat: [['in', 4], ['hold', 7], ['out', 8]] },
  { id: 'scan', e: '🫧', n: 'Scan corporel', d: 'Méditation guidée : tu parcours ton corps des pieds à la tête en relâchant chaque zone.', dur: [5, 10, 15], g: 'scan' },
  { id: 'pleine', e: '🧠', n: 'Pleine conscience', d: 'Ancrer l’attention sur le souffle et laisser passer les pensées, sans les juger.', dur: [5, 10, 15], g: 'pleine' },
];
// textes guidés : [phrase, poids relatif du temps qui suit]
const ZEN_TXT = {
  calme: [['Allonge-toi sur le dos, bras le long du corps, ou reste debout bien droit. Ferme les yeux si tu veux.', 1], ['Inspire par le nez, et laisse l’air ressortir lentement par la bouche.', 2], ['Ton cœur ralentit. Laisse-le faire, sans forcer.', 2],
    ['Serre fort les poings… et relâche complètement.', 1.4], ['Monte les épaules vers les oreilles… tiens… et laisse-les tomber.', 1.4], ['Contracte le ventre… puis relâche.', 1.2], ['Contracte les cuisses et les fessiers… puis relâche.', 1.4], ['Tire les pointes de pieds vers toi… puis relâche.', 1.2],
    ['Sens la chaleur dans les muscles que tu viens de travailler.', 2], ['À chaque expiration, la tension descend un peu plus.', 2.4], ['Tu as fait le travail. Maintenant, ton corps récupère.', 2], ['Reviens doucement : bouge les doigts, les pieds, puis ouvre les yeux.', 1]],
  scan: [['Allonge-toi ou assieds-toi confortablement. Ferme les yeux.', 1], ['Respire naturellement. Tu n’as rien à réussir, juste à observer.', 1.5], ['Porte ton attention sur tes pieds. Les orteils, la plante, les talons. Laisse-les devenir lourds.', 2], ['Remonte vers les mollets et les tibias. Relâche.', 1.6],
    ['Les genoux, puis les cuisses. Sens leur poids sur le sol ou la chaise.', 1.8], ['Le bassin et le bas du dos. Laisse-les s’enfoncer.', 1.8], ['Le ventre, qui monte et descend avec le souffle.', 2], ['La poitrine, le haut du dos. Les épaules descendent.', 1.8], ['Les bras, les avant-bras, les mains. Les doigts se détendent.', 1.8],
    ['Le cou, la nuque. Puis la mâchoire : desserre les dents.', 1.8], ['Le visage : le front, les yeux, les joues. Tout se lisse.', 1.8], ['Maintenant, sens ton corps en entier, d’un seul bloc, calme et lourd.', 2.5], ['Si une zone est encore tendue, envoie-lui ta respiration.', 2], ['Reviens doucement. Bouge un peu, étire-toi, puis ouvre les yeux.', 1]],
  pleine: [['Assieds-toi, le dos droit sans être raide. Ferme les yeux ou baisse le regard.', 1], ['Pose ton attention sur ton souffle, là où tu le sens le mieux : le nez, la poitrine ou le ventre.', 2], ['Compte tes expirations, de un à dix. Puis recommence à un.', 2.5],
    ['Si une pensée arrive, c’est normal. Note-la, comme un nuage qui passe, et reviens au souffle.', 2.5], ['Tu n’as rien à faire. Juste être là, maintenant.', 2], ['Écoute les sons autour de toi, sans les nommer. Puis reviens au souffle.', 2], ['Sens le poids de ton corps, les points de contact avec le sol.', 2],
    ['Chaque fois que tu te perds et que tu reviens, c’est ça, l’entraînement de l’esprit.', 2.5], ['Pense à une chose qui t’a fait du bien aujourd’hui.', 2], ['Prends une grande inspiration… et relâche. Ouvre les yeux quand tu le sens.', 1]],
};
const ZEN_PH = { in: ['Inspire', 'par le nez', 1], in2: ['Encore un peu', 'remplis le haut des poumons', 1], hold: ['Bloque', 'poumons pleins, sans forcer', 1], out: ['Expire', 'lentement, par la bouche', 0], hold0: ['Bloque', 'poumons vides', 0] };
let ZS = null;
function zenSay(t, rate = .92) { if (S.zenVoice !== false && t) voix(t, { now: 1, packs: ['zen'], rate }); }
function zenWeek() { const d0 = ymd(new Date(Date.now() - 6 * 864e5)); return (S.zen || []).filter(z => z.date >= d0).reduce((a, z) => a + (+z.min || 0), 0); }
function zenSheet() {
  const w = zenWeek();
  sheet(`<h2>🧘 Détente & respiration</h2><p class="mu small">Guidé à la voix, avec un cercle qui respire. Mets des écouteurs si tu veux, ta musique peut continuer.${w ? ` <b style="color:var(--acT)">${w} min de détente ces 7 jours.</b>` : ''}</p>
    ${ZEN.map(z => `<div class="card zen-c"><div class="row" style="gap:10px;align-items:flex-start"><span class="em" style="font-size:26px">${z.e}</span><div style="flex:1"><b>${z.n}</b><div class="mu small">${z.d}</div>
      <div class="chips" style="margin-top:8px">${z.dur.map(m => `<button class="chip" onclick="zenGo('${z.id}',${m})">▶ ${m} min</button>`).join('')}</div></div></div></div>`).join('')}
    <label class="row small" style="gap:8px;margin-top:6px"><input type="checkbox" ${S.zenVoice === false ? '' : 'checked'} onchange="S.zenVoice=this.checked;save()" style="accent-color:var(--ac)"> Voix qui guide</label>
    <label class="row small" style="gap:8px;margin-top:6px"><input type="checkbox" ${S.zenHaptic === false ? '' : 'checked'} onchange="S.zenHaptic=this.checked;save()" style="accent-color:var(--ac)"> Vibration qui suit le souffle</label>
    <p class="mu tiny" style="margin-top:8px">Si tu as la tête qui tourne, reprends une respiration normale. Les pauses poumons pleins sont déconseillées en cas de problème cardiaque ou de grossesse : préfère la cohérence cardiaque.</p>`);
}
// plan : liste de segments [début s, fin s, texte] pour les séances guidées ; rythme de fond 5 s / 5 s
function zenPlan(z, sec) {
  if (!z.g) return [];
  const T = ZEN_TXT[z.g], tot = T.reduce((a, x) => a + x[1], 0); let t = 0;
  return T.map(([txt, w], k) => { const seg = [Math.round(t), txt, k]; t += w / tot * sec; return seg; });
}
function zenGo(id, min) {
  const z = ZEN.find(x => x.id === id); if (!z) return; closeSheet(); zenStop(true);
  const sec = min * 60, pat = z.pat || [['in', 5], ['out', 5]];
  ZS = { z, min, sec, pat, cyc: pat.reduce((a, p) => a + p[1], 0), plan: zenPlan(z, sec), t0: Date.now() + 4000, pz: 0, lastPh: -1, lastTxt: -1, nCyc: -1 };
  const d = document.createElement('div'); d.id = 'zen'; d.className = 'guide zen'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', z.n);
  d.innerHTML = `<div class="gtop"><button class="btn sm ghost" onclick="zenStop()" aria-label="Arrêter">${ic('x')}</button><b>${z.e} ${esc(z.n)}</b><span class="mu tiny" id="znT">${min}:00</span></div>
    <div class="zen-stage"><div class="zen-ring"><div class="zen-ball" id="znB"></div></div><div class="zen-ph" id="znP">Installe-toi</div><div class="zen-sub" id="znS">On commence dans quelques secondes</div></div>
    <div class="zen-txt" id="znX"></div>
    <div class="zen-bar"><div class="pbar"><i id="znG" style="width:0%"></i></div></div>
    <div class="row" style="gap:10px;justify-content:center"><button class="btn" id="znPz" onclick="zenPause()">⏸ Pause</button><button class="btn" onclick="S.zenVoice=S.zenVoice===false;save();this.textContent=S.zenVoice===false?'🔇 Voix':'🔊 Voix'">${S.zenVoice === false ? '🔇 Voix' : '🔊 Voix'}</button></div>`;
  document.body.appendChild(d); document.body.style.overflow = 'hidden'; if (typeof awakeOn === 'function') awakeOn();
  zenSay(z.id === 'calme' ? 'Allonge-toi sur le dos, ou reste debout bien droit. On commence.' : z.g ? 'Installe-toi confortablement. On commence.' : `${z.n}. Suis le cercle : il grandit quand tu inspires, il rétrécit quand tu expires.`);
  ZS.iv = setInterval(zenTick, 100);
}
function zenPause() { if (!ZS) return; const b = $('#znPz'); if (ZS.pz) { ZS.t0 += Date.now() - ZS.pz; ZS.pz = 0; if (b) b.textContent = '⏸ Pause'; } else { ZS.pz = Date.now(); voixStop(); if (b) b.textContent = '▶ Reprendre'; const p = $('#znP'); if (p) p.textContent = 'Pause'; } }
function zenTick() {
  if (!ZS || ZS.pz) return; const now = Date.now();
  if (now < ZS.t0) { const s = $('#znS'); if (s) s.textContent = `Début dans ${Math.ceil((ZS.t0 - now) / 1000)} s`; return; }
  const el = (now - ZS.t0) / 1000;
  if (el >= ZS.sec) return zenEnd();
  const T = $('#znT'); if (T) T.textContent = mmss(ZS.sec - el); const G = $('#znG'); if (G) G.style.width = (el / ZS.sec * 100).toFixed(1) + '%';
  // phase de respiration
  let t = el % ZS.cyc, k = 0; while (k < ZS.pat.length - 1 && t >= ZS.pat[k][1]) { t -= ZS.pat[k][1]; k++; }
  const [key, d] = ZS.pat[k], P = ZN_PH(key), f = Math.min(1, t / d), cyc = Math.floor(el / ZS.cyc);
  const e = (1 - Math.cos(Math.PI * f)) / 2, top = ZS.pat.some(p => p[0] === 'in2') ? .8 : 1;
  const lv = key === 'in' ? top * e : key === 'in2' ? .8 + .2 * e : key === 'hold' ? 1 : key === 'hold0' ? 0 : 1 - e;
  const b = $('#znB'); if (b) b.style.transform = `scale(${(.42 + .58 * lv).toFixed(3)})`;
  if (k !== ZS.lastPh || cyc !== ZS.nCyc) {
    ZS.lastPh = k; ZS.nCyc = cyc;
    const p = $('#znP'), s = $('#znS'); if (p) p.textContent = P[0]; if (s) s.textContent = `${P[1]} · ${fr(d, d % 1 ? 1 : 0)} s`;
    // voix : sur les respirations seules, chaque phase pendant les 6 premiers cycles puis un rappel tous les 5 cycles ; en séance guidée, le texte prime
    if (!ZS.z.g && (cyc < 6 || cyc % 5 === 0)) zenSay(P[0], 1);
    zenBuzz(key);
  }
  // textes guidés et encouragements
  const plan = ZS.plan.length ? ZS.plan : [[Math.round(ZS.sec / 3), 'Relâche les épaules, la mâchoire. Tu fais ça très bien.', 0], [Math.round(ZS.sec * 2 / 3), 'Continue à ton rythme. Si tu te perds, reviens simplement au cercle.', 1], [Math.max(0, ZS.sec - 20), 'Encore quelques respirations.', 2]];
  const cur = plan.filter(x => el >= x[0]).at(-1);
  if (cur && cur[2] !== ZS.lastTxt) { ZS.lastTxt = cur[2]; const x = $('#znX'); if (x) { x.textContent = cur[1]; x.classList.remove('on'); void x.offsetWidth; x.classList.add('on'); } zenSay(cur[1]); }
}
// Vibration au rythme de la bulle : un coup long quand elle gonfle, deux courts quand elle se dégonfle (Android ; iPhone : pas de vibration dans le navigateur)
function zenBuzz(key) { if (S.zenHaptic === false) return; if (key === 'in' || key === 'in2') haptic([90]); else if (key === 'out') haptic([35, 70, 35]); }
function ZN_PH(k) { return ZEN_PH[k] || ZEN_PH.in; }
function zenEnd() {
  if (!ZS) return; const { z, min } = ZS; zenStop(true);
  S.zen = (S.zen || []).concat({ date: today(), id: z.id, min }).slice(-400); save();
  zenSay('C’est terminé. Prends un instant avant de te relever.');
  sheet(`<h2>${z.e} Bravo</h2><p class="small">${min} min de ${esc(z.n.toLowerCase())}. Prends quelques secondes avant de te relever.</p><div class="card small">🧘 <b>${zenWeek()} min</b> de détente ces 7 jours.</div><button class="btn pri w" style="margin-top:12px" onclick="closeSheet()">Terminer</button><button class="btn ghost w" style="margin-top:8px" onclick="zenSheet()">Une autre séance</button>`);
}
function zenStop(silent) {
  if (!ZS && !$('#zen')) return; if (ZS) clearInterval(ZS.iv); const el = ZS ? (Date.now() - ZS.t0) / 1000 : 0, part = ZS && !silent && el > 60 ? ZS : null; ZS = null;
  const d = $('#zen'); if (d) d.remove(); document.body.style.overflow = ''; voixStop();
  if (typeof awakeOff === 'function') awakeOff();
  if (part) { S.zen = (S.zen || []).concat({ date: today(), id: part.z.id, min: Math.max(1, Math.round(el / 60)) }).slice(-400); save(); toast(`🧘 ${Math.round(el / 60)} min notées`); }
}
