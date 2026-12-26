/* ===================== TYPES DE SÉRIE (v14.3) =====================
   Normale · Échauffement · Dégressive · Échec. Visibles (puce « ▾ » devant chaque série, boutons rapides sous les séries,
   « 💀 Échec » dans « Comment c'était ? ») et pris en compte partout :
   - Échauffement : hors volume, hors records, hors séries dures, hors fatigue musculaire, hors réussite / progression.
   - Dégressive : volume compté, ½ série dure par muscle, fatigue un peu moindre, mais jamais utilisée pour décider
     de la charge suivante (sinon la charge baisserait) ; elle revient à sa place à la séance suivante.
   - Échec : série dure comptée, +40 % de fatigue sur les muscles, séance un peu plus « chargée » (charge de travail),
     et la progression reste prudente. */
const ST_INFO = {
  '': ['1', 'Série normale', 'La série de travail classique.', 'Comptée partout : volume, records, progression.'],
  E: ['É', 'Échauffement', 'Plus léger, pour préparer les muscles et les articulations avant les vraies séries.', 'Pas comptée : ni volume, ni records, ni fatigue, ni progression.'],
  D: ['D', 'Dégressive', 'Juste après une série, on baisse la charge (−20 à −30 %) et on repart sans repos.', 'Volume compté, ½ série dure par muscle. N’influence pas la charge proposée la prochaine fois.'],
  F: ['✕', 'Jusqu’à l’échec', 'On va jusqu’à ne plus pouvoir faire une seule répétition propre.', 'Série dure comptée, +40 % de fatigue sur les muscles, séance plus chargée. Progression prudente.'],
};
function workSets(sets) { const W = (sets || []).filter(z => z.done && z.w !== 'E' && z.w !== 'D'); return W.length ? W : (sets || []).filter(z => z.done && z.w !== 'E'); }
function setCount(z) { return !z.done || z.w === 'E' ? 0 : z.w === 'D' ? .5 : 1; } // séries dures par muscle
function setFatigue(z) { return !z.done || z.w === 'E' ? 0 : z.w === 'D' ? .6 : z.w === 'F' ? 1.4 : 1; }
function intensF(x) {
  if (!x || !x.items) return 1; let f = 0, d = 0;
  x.items.forEach(it => (it.sets || []).forEach(z => { if (z.done && z.w === 'F') f++; if (z.done && z.w === 'D') d++; }));
  return Math.min(1.25, 1 + f * .04 + d * .02);
}
// numéro affiché : les séries de travail gardent leur numéro (1, 2, 3…), l'échauffement et les dégressives ont leur lettre
function setNum(it, j) { const z = it.sets[j]; if (z.w === 'E' || z.w === 'D') return SET_TYPES[z.w][0]; return it.sets.slice(0, j + 1).filter(q => !q.w || q.w === 'F').length; }
function setTypeSheet(i, j) {
  const it = L.items[i], z = it.sets[j], cur = z.w || '';
  sheet(`<h2>Type de cette série</h2><p class="mu small" style="margin-top:-4px">${esc(mvName(it))} · ${z.reps != null ? (z.reps || '—') + ' répétitions' : ''}${+z.kg ? ' à ' + kgFmt(+z.kg) + ' kg' : ''}</p>
    <div class="st-list">${Object.entries(ST_INFO).map(([k, [ic0, t, d, c]]) => `<button class="st-opt st-${k || 'N'}${k === cur ? ' on' : ''}" onclick="setTypeSet(${i},${j},'${k}')" aria-pressed="${k === cur}">
      <span class="st-ic">${k ? ic0 : (z.w === 'E' || z.w === 'D' ? '1' : setNum(it, j))}</span><span class="st-t"><b>${t}</b><small>${d}</small><em>${c}</em></span>${k === cur ? '<span class="st-ok">✓</span>' : ''}</button>`).join('')}</div><button class="btn w ghost" style="margin-top:12px;color:var(--dan)" onclick="setDel(${i},${j})">${ic('trash')}Retirer cette série</button>`);
}
function setTypeSet(i, j, k) {
  const it = L.items[i], z = it.sets[j]; z.w = k; haptic(10); liveSaved(); closeSheet(); renderLive();
  toast(k === 'E' ? '🔥 Échauffement : pas compté dans tes stats' : k === 'D' ? '↘️ Dégressive : volume compté, sans changer la progression' : k === 'F' ? '✕ Échec : compté comme une série très dure' : 'Série normale', 2200);
}
function setTypeHelp() {
  sheet(`<h2>Les types de série</h2><p class="mu small" style="margin-top:-4px">Touche la puce devant une série pour changer son type. Chaque type est compté à sa juste valeur dans tes progrès et ta fatigue.</p>
    <div class="st-list">${Object.entries(ST_INFO).map(([k, [ic0, t, d, c]]) => `<div class="st-opt st-${k || 'N'}"><span class="st-ic">${ic0}</span><span class="st-t"><b>${t}</b><small>${d}</small><em>${c}</em></span></div>`).join('')}</div>
    <button class="btn pri w" style="margin-top:12px" onclick="closeSheet()">Compris</button>`);
}
// boutons rapides sous les séries : rendent les types visibles sans avoir à deviner
function typeQuick(i, timed, hasKg) {
  if (timed) return '';
  const it = L.items[i], hasE = it.sets.some(z => z.w === 'E'), work = it.sets.filter(z => !z.w || z.w === 'F'), top = Math.max(0, ...work.map(z => +z.kg || 0));
  const b = [];
  if (hasKg && !hasE && top >= 20 && !it.sets.some(z => z.done)) b.push(`<button class="tq tq-E" onclick="addWarmups(${i})">${ic('flame')}Échauffement</button>`);
  if (hasKg && work.length) b.push(`<button class="tq tq-D" onclick="addDrop(${i})">${ic('downs')}Dégressive</button>`);
  b.push(`<button class="tq tq-H" onclick="setTypeHelp()" aria-label="Expliquer les types de série">${ic('help')}</button>`);
  return `<div class="tq-row">${b.join('')}</div>`;
}
function addWarmups(i) {
  const it = L.items[i], work = it.sets.filter(z => !z.w || z.w === 'F'), top = Math.max(0, ...work.map(z => +z.kg || 0)); if (!top) return;
  let bar = 0; try { bar = loadEq(it.mv, top) === 'bar' ? 20 : 0; } catch (e) {}
  const plan = (top >= 60 ? [[.4, 8], [.6, 5], [.8, 3]] : [[.5, 8], [.75, 4]]).map(([p, r]) => ({ reps: r, kg: Math.max(bar, roundStep(it.mv, top * p)), w: 'E' })).filter((z, k, A) => z.kg < top && (!k || z.kg !== A[k - 1].kg));
  if (!plan.length) { toast('Charge trop légère pour un échauffement utile'); return; }
  it.sets.unshift(...plan); haptic(10); liveSaved(); renderLive();
  toast(`🔥 ${plan.length} série${plan.length > 1 ? 's' : ''} d’échauffement ajoutée${plan.length > 1 ? 's' : ''} (${plan.map(z => z.reps + '×' + kgFmt(z.kg)).join(', ')} kg) : pas comptées dans tes stats`, 4000);
}
function addDrop(i) {
  const it = L.items[i], idx = it.sets.reduce((a, z, k) => (!z.w || z.w === 'F' || z.w === 'D') ? k : a, it.sets.length - 1), ref = it.sets[idx], kg = +ref.kg || 0;
  const nk = kg ? Math.max(0, roundStep(it.mv, kg * .75)) : '', z = { reps: ref.reps, kg: nk === kg ? Math.max(0, kg - loadStep(it.mv, kg)) : nk, w: 'D' };
  it.sets.splice(idx + 1, 0, z); haptic(10); liveSaved(); renderLive();
  toast(`↘️ Dégressive ajoutée${kg ? ` à ${kgFmt(z.kg)} kg (−25 %)` : ''} : à enchaîner sans repos`, 3000);
}
