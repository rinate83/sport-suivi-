// ===================== v22.1 : EN TEMPO OU SANS, DEUX TRAVAUX DIFFÉRENTS =====================
// it.tempo = tempo prévu ; it.tpo === 0 = exercice fait sans tempo aujourd’hui ; z.tp = série faite en tempo (1) ou sans (0), absent = comme prévu (anciennes séances).
// Une série « lente » (4 s par répétition ou plus) n’est comparée qu’à d’autres séries lentes : charges conseillées, records, courbes, stagnation.
// Repère : développé couché, 1RM −6 % avec 4 s de descente et −9 % avec 6 s, par rapport à 2 s (Wilk et al. 2020, 21 femmes entraînées). Sur une série, l’écart grandit avec les répétitions :
// à 70 % du 1RM, 7 répétitions en 2-0-2-0 contre 4 en 5-0-3-0 ou 6-0-4-0 (Wilk et al. 2018, 42 hommes). v36.5 : la baisse dépend donc de la durée d’une répétition et de leur nombre
// (4 répétitions lentes valent 7 rapides : 10 répétitions à 8 s par répétition se font à environ 83 % de la charge habituelle, à 6 s environ 87 %, à 4 s environ 93 %).
const TP_SLOW = 4;
const tpOn = it => !!it.tempo && it.tpo !== 0;
const setSlow = (it, z) => z.tp !== 0 && z.sec == null && tempoCycle(it.tempo) >= TP_SLOW;
const planSlow = it => tpOn(it) && tempoCycle(it.tempo) >= TP_SLOW;
const tpFac = (t, r = 8) => { const c = tempoCycle(t); if (c < TP_SLOW) return 1; const [a, b] = c >= 8 ? [.9, .83] : c >= 6 ? [.91, .87] : [.95, .93]; return a + (b - a) * clamp((r - 1) / 9, 0, 1); };
const tpW = z => z.done && z.w !== 'E';
function itSlow(it) { const W = (it.sets || []).filter(tpW); return W.length > 0 && W.filter(z => setSlow(it, z)).length * 2 > W.length; }
// mode de la dernière séance sur cet exercice : sert de référence aux courbes et aux projections
function mvSlow(mv) { const h = mvHistory(mv, 1)[0]; return !!h && itSlow(h.it); }
function mvMixed(mv) { let a = 0, b = 0; S.sessions.forEach(s => (s.items || []).forEach(it => { if (it.mv === mv) it.sets.forEach(z => { if (tpW(z)) setSlow(it, z) ? a++ : b++; }); })); return a > 0 && b > 0; }
const tpKeep = (it, slow) => it.sets.filter(z => setSlow(it, z) === slow);
// séance réduite aux séries d’un mode ; null si aucune série de travail dans ce mode
function tpHist(h, slow) { const sets = h.it.sets.filter(z => !z.done || setSlow(h.it, z) === slow); return sets.some(tpW) ? { s: h.s, it: { ...h.it, sets } } : null; }
// première charge quand on change de mode : on repart de la dernière séance, corrigée du tempo
function tpSwitch(mv, h, tg, slow, tempo) {
  const done = workSets(h.it.sets), kg = Math.max(0, ...done.map(z => +z.kg || 0)), tr = slow ? tempo : h.it.tempo, f = tpFac(tr, tg || Math.max(1, ...done.map(z => +z.reps || 0))), gap = daysSince(h.s.date), g = pauseF(mv, gap), late = g < 1 ? ` Et −${pausePc(g)} % de reprise après ${Math.round(gap / 7)} semaines.` : '';
  if (!kg) { const r = Math.max(1, ...done.map(z => +z.reps || 0)); return slow ? { reps: Math.max(1, Math.round(r * (tempoCycle(tr) >= 8 ? .6 : tempoCycle(tr) >= 6 ? .7 : .85) * g)), why: `🎵 En tempo cette fois : moins de répétitions que sans tempo (${r}), c’est normal. Ta progression en tempo part d’ici.${late}`, tpn: 1 } : { reps: Math.max(1, Math.round(r * g)), why: `Sans tempo cette fois : ta progression « sans tempo » est suivie à part.${late}`, tpn: 1 }; }
  const st = loadStep(mv, kg);
  if (slow) { let n = roundStep(mv, kg * f * g); if (n >= kg) n = Math.max(st, kg - st); return { kg: n, reps: tg || undefined, why: `🎵 En tempo cette fois : ${kgTxt(n)} kg au lieu de ${kgTxt(kg)} kg sans tempo. À charge égale c’est plus dur ; ta progression en tempo part d’ici.${late}`, tpn: 1 }; }
  const n = success(h) ? Math.max(kg * g >= kg ? kg : 0, roundStep(mv, Math.min(kg / f, kg + 2 * st) * g)) : roundStep(mv, kg * g);
  return { kg: n, reps: tg || undefined, why: `Sans tempo cette fois : ${kgTxt(n)} kg (${kgTxt(kg)} kg en tempo la dernière fois). Ta progression « sans tempo » est suivie à part.${late}`, tpn: 1 };
}
function setTx(it, z) { return (z.sec ? secTxt(z.sec) : z.reps + (+z.kg ? '×' + String(z.kg).replace('.', ',') : '')); }
// « Dernière fois » comparable : même mode d’abord, sinon l’autre, clairement nommé
function lastTxt(it) {
  const H = mvHistory(it.mv, 30); if (!H.length) return ''; const timed = it.sets.some(z => z.sec != null), slow = planSlow(it), d = h => fmtDate(h.s.date, { day: 'numeric', month: 'short' }), l = h => h.it.sets.filter(z => z.done).map(z => setTx(h.it, z)).join(' · ');
  if (timed) return `Dernière fois (${d(H[0])}) : ${l(H[0])}`;
  const same = H.map(h => tpHist(h, slow)).find(Boolean), any = mvMixed(it.mv) || it.tempo;
  if (same) return `Dernière fois${any ? (slow ? ' en tempo' : ' sans tempo') : ''} (${d(same)}) : ${l(same)}`;
  return `Jamais fait ${slow ? 'en tempo' : 'sans tempo'}. ${slow ? 'Sans tempo' : 'En tempo'} (${d(H[0])}) : ${l(H[0])}`;
}
// ---------- bandeau tempo dans la séance ----------
function tempoPhases(it) {
  const p = tempoParse(it.tempo), K = tempoKind(it.mv), w = { 0: K.say[0], 1: K === TKS.push || K === TKS.hinge ? 'Tiens en bas' : 'Pause', 2: K.say[2], 3: K.first === 2 ? 'Serre' : 'En haut' }, o = K.first === 2 ? [2, 3, 0, 1] : [0, 1, 2, 3];
  return `<div class="tpb-p">${o.filter(k => p[k] > 0).map(k => `<span style="--c:${TPH[k][2]}"><b>${p[k] === .6 ? 'vite' : p[k] + ' s'}</b><small>${w[k]}</small></span>`).join('<i aria-hidden="true">›</i>')}</div>`;
}
function tempoAdd(i) {
  const it = L.items[i]; if (!it || !it.sets || it.mv === 'alphabet' || it.sets.every(z => z.sec != null) || (it.tempo && tempoParse(it.tempo))) return '';
  return `<button class="cb" onclick="tempoSet(${i})">${ic('note')}Ajouter un tempo</button>`;
}
function tempoRow(i) {
  const it = L.items[i]; if (!it || !it.sets || it.mv === 'alphabet' || it.sets.every(z => z.sec != null)) return '';
  if (!it.tempo || !tempoParse(it.tempo)) return ''; // v23.0 : le bouton « Ajouter un tempo » est à côté du mode de repos (tempoAdd)
  const on = tpOn(it), c = tempoCode(it.tempo), left = it.sets.some(z => !z.done);
  if (L.tplMode) return `<div class="tpb on"><div class="tpb-h"><b>🎵 À faire en tempo</b><button class="btn sm ghost" onclick="tempoSet(${i})">${c} · changer</button></div>${tempoPhases(it)}</div>`;
  return `<div class="tpb ${on ? 'on' : ''}"><div class="tpb-h"><b>${on ? '🎵 À faire en tempo' : 'Sans tempo aujourd’hui'}</b><button class="btn sm ghost" onclick="tempoSet(${i})" aria-label="Changer le tempo, ${c}">${c}</button><button class="btn sm ghost" onclick="tempoHelp('${c}',${i})" aria-label="Comprendre le tempo">❓</button></div>
    ${on ? tempoPhases(it) : '<div class="mu tiny" style="margin:2px 0 0">Rythme libre. Compté à part : tes progrès en tempo ne bougent pas.</div>'}
    <div class="tpb-a"><div class="seg" role="group" aria-label="Cet exercice, en tempo ou sans"><button class="${on ? 'on' : ''}" aria-pressed="${on}" onclick="tempoMode(${i},1)">En tempo</button><button class="${on ? '' : 'on'}" aria-pressed="${!on}" onclick="tempoMode(${i},0)">Sans</button></div>${on && left ? `<button class="btn pri" onclick="tempoGo(${i})">${ic('play')}Métronome</button>` : ''}</div></div>`;
}
// passer l’exercice en tempo / sans : la charge conseillée suit, tant qu’aucune série n’est faite
function tempoMode(i, on) {
  const it = L.items[i]; if (tpOn(it) === !!on) return; const slow0 = planSlow(it), old = it.sug && it.sug.kg; if (on) delete it.tpo; else it.tpo = 0; haptic(8); let msg = on ? '🎵 En tempo' : 'Sans tempo';
  if (planSlow(it) !== slow0 && !it.sets.some(z => z.done)) {
    const t = { ...it, sug: undefined, sets: it.sets.map(z => ({ ...z })) }; liveTune([t], L.src);
    if (t.sug) { it.sug = t.sug; let n = 0; it.sets.forEach((z, k) => { const q = t.sets[k]; if (!q || z.w === 'E') return; if (z.kg === '' || z.kg == null || old == null || +z.kg === +old) { if (q.kg !== z.kg) n++; z.kg = q.kg; } }); const k0 = it.sets.find(z => z.w !== 'E'); if (n && k0 && +k0.kg) msg += ` : ${kgTxt(+k0.kg)} kg conseillés`; }
  }
  renderLive(); liveSaved(); toast(msg, 2200);
}
// sous chaque série faite : en tempo ou sans, corrigeable d’une touche
function tempoTag(i, j) {
  const it = L.items[i], z = it.sets[j]; if (L.tplMode || !it.tempo || z.sec != null || !tempoParse(it.tempo)) return ''; const on = z.tp !== 0;
  // rappel collé à la série à faire (affiché seulement sous celle-ci) : le bandeau peut être sorti de l’écran
  if (!z.done) { if (!tpOn(it)) return '<div class="tpn off">Sans tempo, rythme libre</div>'; const p = tempoParse(it.tempo), K = tempoKind(it.mv), n = [K.say[0], 'pause', K.say[2], 'pause'], o = K.first === 2 ? [2, 3, 0, 1] : [0, 1, 2, 3]; return `<button class="tpn" onclick="tempoGo(${i})" aria-label="Série en tempo. Lancer le métronome"><b>🎵 En tempo</b><span>${o.filter(k => p[k] > 0).map(k => `${n[k].toLowerCase()} ${p[k] === .6 ? 'vite' : p[k] + ' s'}`).join(' · ')}</span>${ic('play')}</button>`; }
  return `<button class="tpz ${on ? 'on' : ''}" onclick="tempoFlip(${i},${j})" aria-label="Série ${j + 1} faite ${on ? 'en tempo' : 'sans tempo'}. Corriger">${on ? '🎵 Faite en tempo' : 'Faite sans tempo'}<u>corriger</u></button>`;
}
function tempoFlip(i, j) { const z = L.items[i].sets[j]; z.tp = z.tp === 0 ? 1 : 0; delete z.pr; haptic(8); renderLive(); liveSaved(); toast(z.tp ? `🎵 Série ${j + 1} : comptée en tempo` : `Série ${j + 1} : comptée sans tempo`, 1800); }
// ---------- enchaînement : l’écran se place tout seul sur la prochaine série ----------
function liveCur() {
  if (!L || !L.items || L.tplMode) return null; const c = L.cur, ok = c && L.items[c[0]] && L.items[c[0]].sets[c[1]]; if (ok && !ok.done) return c;
  for (let i = 0; i < L.items.length; i++) { const j = L.items[i].sets.findIndex(z => !z.done); if (j >= 0) return L.cur = [i, j]; } return L.cur = null;
}
function liveMark() { $$('#live .set.now').forEach(e => e.classList.remove('now')); const c = liveCur(); if (!c) return; const r = liveRowEl(c[0], c[1]); if (r) r.classList.add('now'); }
function liveRowEl(i, j) { const ex = $$('#live .ex')[i]; return ex ? [...ex.querySelectorAll('.set')].filter(r => r.querySelector('.n.tp'))[j] : null; }
// déplacement à faire (px) pour voir la carte entière, ou à défaut la série à faire, entre l’en-tête et la barre de repos
function liveShift(top, bot, ex, row) {
  const y = ex.top - top - 10; if (ex.bottom - y <= bot - 8 || row.bottom - y <= bot - 64) return y;
  return row.top - Math.max(top + 8, Math.min(top + (bot - top) * .45, bot - (row.bottom - row.top) - 13)); // v23.0 : la série en cours est haute, elle doit tenir entière
}
function liveScroll(i, j) {
  const el = $('#live'), ex = $$('#live .ex')[i], row = liveRowEl(i, j); if (!el || !ex || !row) return; const lh = el.querySelector('.lh'), rb = $('#restbar'), vv = window.visualViewport;
  const bot = Math.min(rb ? rb.getBoundingClientRect().top : innerHeight, vv ? vv.offsetTop + vv.height : innerHeight), y = liveShift(lh ? lh.getBoundingClientRect().bottom : 0, bot, ex.getBoundingClientRect(), row.getBoundingClientRect());
  if (Math.abs(y) > 6) el.scrollBy({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function liveGo(i, j) {
  if (!L || !L.items) return; L.cur = [i, j]; liveMark(); const t = Date.now(); L.goT = t;
  requestAnimationFrame(() => requestAnimationFrame(() => liveScroll(i, j)));
  // le clavier qui se ferme change la hauteur visible : on recale une fois, sauf si tu as repris la main
  setTimeout(() => { if (L && L.goT === t && !(liveGo.touch > t)) liveScroll(i, j); }, 650);
}
document.addEventListener('touchmove', () => { liveGo.touch = Date.now(); }, { passive: true });
// à deux : on reste sur la série tant que le partenaire n’a pas fait la sienne
function liveNext(i, j) {
  const it = L.items[i], q = L.duo && it.sets2 && it.sets2[j]; if (q && !q.done) { liveMark(); return; }
  const n = nextSet(i, j); if (n) liveGo(n[0], n[1]); else liveMark();
}
function duoOk(i, j) { const q = L.items[i].sets2[j]; q.done = !q.done; renderLive(); haptic(10); if (q.done && L.items[i].sets[j] && L.items[i].sets[j].done) liveNext(i, j); }
// ---------- retirer une série ----------
async function setDel(i, j) {
  const it = L.items[i], z = it.sets[j]; if (!z) return; if (it.sets.length < 2) return toast('C’est la seule série : touche 🗑️ en haut pour retirer l’exercice');
  if (z.done && !await ask('Cette série est déjà validée. La retirer quand même ?')) return;
  it.sets.splice(j, 1); if (it.sets2) it.sets2.splice(j, 1); L.cur = null; closeSheet(); haptic(10); renderLive(); liveSaved(); toast('Série retirée', 1500);
}
function setDelLast(i) { const S0 = L.items[i].sets; let j = S0.length - 1; while (j >= 0 && S0[j].done) j--; setDel(i, j < 0 ? S0.length - 1 : j); }
