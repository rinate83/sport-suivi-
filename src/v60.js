// =====================================================================
// Bogatyr v6.0 : difficulté réglable pour chaque programme (5 crans) + coach qui analyse vos séances
// (séries réussies, ressenti, « facile / à fond », douleur) et conseille de monter, garder ou baisser.
// Avis de l’IA en plus si elle est activée (clé personnelle, Profil › Montre, Strava et zones cardio).
// =====================================================================
const DIFF = { '-2': ['🐢', 'Très allégé', 'Variantes plus faciles, une série de moins, 30 % de répétitions en moins, repos +30 s'], '-1': ['🌿', 'Allégé', '15 % de répétitions en moins, repos +15 s'],
  '0': ['⚖️', 'Normal', 'Le programme tel qu’il a été conçu pour votre niveau'], '1': ['🔥', 'Renforcé', '15 % de répétitions en plus (ou une série), repos -15 s'], '2': ['🚀', 'Très renforcé', 'Variantes plus difficiles, une série de plus, 20 % de répétitions en plus'] };
function harderOf(mv) { for (const L0 of LADDERS) { const i = L0.indexOf(mv); if (i >= 0 && i < L0.length - 1) return L0[i + 1]; } return null; }
const diffOf = id => clamp(+((S.diff || {})[id] || 0), -2, 2);
function applyDiff(s, d) {
  if (!d || !s) return s; const f = { '-2': .7, '-1': .85, '1': 1.15, '2': 1.2 }[d];
  if (s.items) s.items = s.items.map(it0 => {
    let it = { ...it0 }; const mv2 = d <= -2 ? easierOf(it.mv) : d >= 2 ? harderOf(it.mv) : null; if (mv2 && mvById(mv2)) it.mv = mv2;
    if (typeof it.sets === 'number') { if (d <= -2) it.sets = Math.max(1, it.sets - 1); if (d >= 2 || (d === 1 && it.sets < 3)) it.sets = Math.min(6, it.sets + 1); }
    if (it.reps && !it.pyrReps && !it.test) it.reps = Math.max(1, Math.round(it.reps * f));
    if (it.sec) it.sec = Math.max(10, Math.round(it.sec * f / 5) * 5);
    if (it.pyrReps) it.pyrReps = it.pyrReps.map(r => Math.max(1, Math.round(r * f)));
    if (it.rest != null) it.rest = clamp(it.rest + (d < 0 ? (d === -2 ? 30 : 15) : -15), 15, 300);
    return it;
  });
  if (s.blocks) s.blocks = s.blocks.map((b, i) => i === 0 ? { ...b, d: b.d + (d < 0 ? ` — ${DIFF[d][1].toLowerCase()} : faites environ ${Math.round(f * 100)} % (durée ou répétitions), plus lentement.` : ` — ${DIFF[d][1].toLowerCase()} : ajoutez environ ${Math.round((f - 1) * 100)} % (une répétition ou quelques minutes), allure inchangée.`) } : b);
  s.diff = d; return s;
}
// ---------- le coach : analyse des 3 dernières séances du programme ----------
function coachDiff(pid) {
  const L0 = S.sessions.filter(s => s.prog === pid && s.items).slice(-3), d = diffOf(pid), why = [];
  if (!L0.length) return { dir: 0, n: 0, why: ['Faites 2 ou 3 séances : le coach pourra alors juger si le niveau vous convient.'] };
  const plan = L0.reduce((a, s) => a + s.items.reduce((b, it) => b + it.sets.length, 0), 0), done = L0.reduce((a, s) => a + s.items.reduce((b, it) => b + it.sets.filter(z => z.done).length, 0), 0), comp = plan ? done / plan : 1;
  const rpe = L0.filter(s => s.rpe).map(s => +s.rpe), avgR = rpe.length ? rpe.reduce((a, b) => a + b, 0) / rpe.length : null;
  const feels = L0.flatMap(s => s.items.flatMap(it => it.sets.map(z => z.feel).filter(Boolean))), easy = feels.filter(x => x === 'f').length, hard = feels.filter(x => x === 'd').length;
  const pain = L0.filter(s => s.pain != null).map(s => s.pain), maxPain = pain.length ? Math.max(...pain) : null, R = readiness();
  let score = 0;
  if (comp < .75) { score -= 2; why.push(`Seulement ${Math.round(comp * 100)} % des séries réussies sur les ${L0.length} dernières séances.`); } else if (comp >= .95) { score += 1; why.push(`${Math.round(comp * 100)} % des séries réussies : vous terminez tout.`); }
  if (avgR != null) { if (avgR >= 9) { score -= 2; why.push(`Ressenti moyen ${avgR.toFixed(1).replace('.', ',')}/10 : c’est très dur à chaque fois.`); } else if (avgR <= 5.5) { score += 1; why.push(`Ressenti moyen ${avgR.toFixed(1).replace('.', ',')}/10 : il reste de la marge.`); } else why.push(`Ressenti moyen ${avgR.toFixed(1).replace('.', ',')}/10 : zone idéale (6 à 8).`); }
  if (feels.length >= 3) { if (easy / feels.length >= .5) { score += 1; why.push(`Séries notées « facile » ${easy} fois sur ${feels.length}.`); } if (hard / feels.length >= .4) { score -= 1; why.push(`Séries notées « à fond » ${hard} fois sur ${feels.length}.`); } }
  if (maxPain != null && maxPain > 5) { score -= 3; why.push(`Douleur jusqu’à ${maxPain}/10 : on protège la blessure.`); } else if (maxPain != null && maxPain <= 2 && pain.length >= 2) { score += 1; why.push('Aucune douleur notable : la zone tolère bien la charge.'); }
  if (R.score < 45) { score -= 1; why.push(`Forme du jour basse (${R.score}/100) : récupération à privilégier.`); }
  const dir = L0.length < 2 && Math.abs(score) < 3 ? 0 : score >= 3 ? 1 : score <= -2 ? -1 : 0;
  const ok = (dir > 0 && d >= 2) || (dir < 0 && d <= -2) ? 0 : dir;
  return { dir: ok, n: L0.length, comp, avgR, why, score };
}
function coachLine(pid) {
  const c = coachDiff(pid), d = diffOf(pid);
  return c.dir > 0 ? `🤖 Le coach conseille de <b>monter d’un cran</b> (vers « ${DIFF[d + 1][1]} ») : le programme semble trop facile.` : c.dir < 0 ? `🤖 Le coach conseille de <b>baisser d’un cran</b> (vers « ${DIFF[d - 1][1]} ») : le programme semble trop dur en ce moment.` : c.n < 2 ? '🤖 Le coach observe vos premières séances.' : '🤖 Le niveau vous convient : gardez ce réglage.';
}
function diffSheet() {
  if (!S.prog) return toast('Lancez d’abord un programme'); const p = PROGRAMS.find(x => x.id === S.prog.id); if (!p) return; const d = diffOf(p.id), c = coachDiff(p.id);
  sheet(`<h2>🎚️ Difficulté du programme</h2><p class="mu small">${p.ic} ${esc(p.nom)}</p>
    <div class="diffrow">${[-2, -1, 0, 1, 2].map(k => `<button class="${k === d ? 'on' : ''} ${c.dir && k === d + c.dir ? 'sug' : ''}" onclick="diffSet('${p.id}',${k})"><span>${DIFF[k][0]}</span><small>${DIFF[k][1]}</small></button>`).join('')}</div>
    <div class="mu small" style="margin:6px 2px 12px">${DIFF[d][2]}.</div>
    <div class="card"><div class="small" style="line-height:1.5">${coachLine(p.id)}</div>${c.why.length ? `<ul class="mu small" style="margin:6px 0 0;padding-left:18px;line-height:1.5">${c.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
    ${c.dir ? `<button class="btn pri w" style="margin-top:10px" onclick="diffSet('${p.id}',${d + c.dir})">${c.dir > 0 ? '⬆️ Monter' : '⬇️ Baisser'} d’un cran</button>` : ''}</div>
    <h3 class="sec">Repères</h3><div class="mu small" style="line-height:1.6">• Bon niveau : vous finissez toutes les séries avec 1 à 3 répétitions « en réserve », ressenti 6 à 8 sur 10.<br>• Trop facile : tout est réussi, ressenti ≤ 5, envie d’en faire plus → montez.<br>• Trop dur : séries ratées, ressenti 9-10, courbatures fortes plus de 3 jours ou douleur → baissez.${p.reh ? '<br>• Rééducation : la douleur décide. Au-dessus de 5/10, on baisse toujours.' : ''}</div>
    ${aiOn() ? `<button class="btn w" style="margin-top:12px" onclick="diffAI('${p.id}')">🤖 Demander l’avis détaillé de l’IA</button><div id="diffAI"></div>` : `<p class="mu tiny" style="margin-top:12px">Pour un avis rédigé par l’IA, activez-la dans Profil › Montre, Strava et zones cardio (facultatif). Le coach intégré fonctionne sans.</p>`}`);
}
function diffSet(pid, k) { S.diff = S.diff || {}; S.diff[pid] = clamp(k, -2, 2); save(); closeSheet(); render(); toast(`🎚️ Difficulté : ${DIFF[S.diff[pid]][0]} ${DIFF[S.diff[pid]][1]} (appliquée dès la prochaine séance)`, 3500); }
async function diffAI(pid) {
  const out = $('#diffAI'), p = PROGRAMS.find(x => x.id === pid), c = coachDiff(pid); if (!out) return; out.innerHTML = '<div class="aiload"><i></i><i></i><i></i> L’IA analyse…</div>';
  try { const txt = await aiCall(AI_SYS, `Données (JSON) :\n${aiContext()}\n\nProgramme suivi : ${p.nom} (niveau ${NIV[p.niv]}${p.reh ? ', rééducation ' + p.reh : ''}), réglage de difficulté actuel : ${DIFF[diffOf(pid)][1]}. Analyse du coach intégré : ${c.why.join(' ')}\n\nDemande : ce programme est-il adapté à mon niveau (trop facile, trop dur, bien) ? Dis s’il faut monter, garder ou baisser la difficulté, pourquoi, et donne 3 conseils concrets pour les prochaines séances.`);
    out.innerHTML = `<div class="aibox" style="margin-top:10px">${mdLite(txt)}</div>`; } catch (e) { out.innerHTML = `<div class="tip">⚠️ ${esc(e.message)}</div>`; }
}
function diffChip() { if (!S.prog) return ''; const p = PROGRAMS.find(x => x.id === S.prog.id); if (!p) return ''; const d = diffOf(p.id), c = coachDiff(p.id); return `<button class="chipb ${c.dir ? 'warn' : ''}" onclick="diffSheet()">🎚️ ${DIFF[d][1]}${c.dir ? (c.dir > 0 ? ' · ⬆️' : ' · ⬇️') : ''}</button>`; }
function diffAfterSave(s) {
  if (!s.prog) return; const c = coachDiff(s.prog); if (!c.dir || S.diffNote === s.prog + c.dir + c.n) return; S.diffNote = s.prog + c.dir + c.n; save();
  setTimeout(() => toast(c.dir > 0 ? '🤖 Coach : ce programme a l’air trop facile pour vous. Touchez « 🎚️ » sur l’accueil pour monter d’un cran.' : '🤖 Coach : ce programme semble trop dur en ce moment. Touchez « 🎚️ » sur l’accueil pour l’alléger.', 6000), 2200);
}
