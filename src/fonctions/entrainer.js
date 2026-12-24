// ===================== Onglet S’entraîner (démarrage, favoris, séance du jour) =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// v19.3 : la séance du jour passe par le garde-fou unique (blessures, douleur, niveau, matériel) dès l’aperçu
function dayPlan(min) {
  const o = dayPlan0(min); if (!o.s) return o; o.s.gen = 1;
  o.s = guardSession(o.s, o.prog && S.prog ? { src: { type: 'prog' } } : {});
  // v22.2 : la durée choisie est tenue, échauffement, repos et soins compris
  const T = min || (DAY.set ? DAY.min : dayMinDefault()), reh = !!(o.prog && S.prog && /^reh_/.test(S.prog.id)), opt = o.prog ? { src: { type: 'prog' } } : {};
  if (Array.isArray(o.s.items) && !reh) fitDur(o.s, T, { prog: o.prog, live: opt });
  o.min = durOf(o.s, opt); if (!o.prog && o.min) o.s.nom = o.s.nom.replace(/ · \d+ min$/, ` · ${o.min} min`); /* le titre et la durée ne se contredisent jamais */ const comp = (o.s.items || []).filter(it => it.comp);
  if (comp.length && o.prog) o.why.push(`Complété pour tenir ${T} min : ${comp.map(it => mvName(it)).join(', ')}.`);
  const cool = (o.s.items || []).filter(it => it.cool); if (cool.length) o.why.push(`Mobilité en fin de séance : ${cool.map(it => mvName(it)).join(', ')}.`);
  if (reh) o.why.push(`Rééducation : la séance garde sa durée (≈ ${o.min} min), sans rien retirer.`);
  else if (o.min && Math.abs(o.min - T) > 2) o.why.push(soinTxt(o.s) && o.min > T ? `⏱️ ${o.min} min au lieu de ${T} : les soins de ta zone passent avant.` : `⏱️ ${o.min} min au lieu de ${T} ${o.min > T ? '.' : careOn() ? ' : peu d’exercices sont possibles avec ta zone à ménager et ton matériel.' : o.prog ? ' : c’est la durée prévue par ton programme.' : '.'}`);
  if (careOn()) o.why.push(`🛡️ ${careWhy()[0].toUpperCase() + careWhy().slice(1)}.`); if (soinTxt(o.s)) o.why.push(soinTxt(o.s) + '.');
  if (o.s.painRemoved && o.s.painRemoved.length) o.why.push(o.s.painRemoved.slice(0, 3).map(x => /^\p{Extended_Pictographic}/u.test(x) ? x : '🩹 ' + x).join(' · '));
  if (o.s.healthSwap && o.s.healthSwap.length) o.why.push('🛡️ ' + o.s.healthSwap.slice(0, 3).join(' · '));
  return o;
}
function dayPlan0(min) {
  const P = S.profile, R = readiness(), nx = nextProgSession(), Z = weekZones(), O = RX_OBJ[P.obj] || RX_OBJ.forme;
  const T = min || (DAY.set ? DAY.min : dayMinDefault()), out = { why: [] }, mc = typeof matchCtx === 'function' ? matchCtx() : null;
  if (mc === 'match' || mc === 'veille') { const m = PROGRAMS.find(p => p.id === 'mobfull'); if (m) { out.s = JSON.parse(JSON.stringify(m.seances[0])); out.why.push(`${MC_TXT[mc][0]} ${MC_TXT[mc][1]} : ${MC_TXT[mc][2]}`); return out; } }
  const A = DAY.alt || 0, hot = dayHot(), hotN = hot.filter(x => x.k !== 'douleur' || painLvl(x.z) < 4), hotTxt = hotN.map(x => `${JB_NOM[x.z]} ${x.k === 'douleur' ? '(douleur signalée)' : x.k === 'depasse' ? '(budget dépassé)' : '(presque au budget)'}`).join(', ');
  if (R.score < 45 && !A) {
    out.s = { sport: 'mobilite', nom: 'Récupération active', items: ['chatvache', 'worlds', 'papillonmob', 'ischios'].filter(mvById).slice(0, T >= 40 ? 4 : 3).map(id => ({ mv: id, rest: 15, sets: [{ sec: 45 }, { sec: 45 }] })) };
    out.why.push(`Forme du jour ${R.score}/100 : on récupère aujourd’hui (mobilité douce) pour revenir plus fort demain.`); return out;
  }
  if (nx && !A) {
    let s = JSON.parse(JSON.stringify(nx.s)); // v22.2 : la durée est ajustée une seule fois, par fitDur()
    const ch = []; hot.forEach(x => { const r = jbUnload(s, x.z); if (r.ch.length) { s = r.s; ch.push(...r.ch); } });
    out.s = s; out.prog = 1;
    out.why.push(`Suite de ton programme « ${nx.p.nom} » (${nx.done + 1}/${nx.total}), ajustée à ${T} min.`);
    if (ch.length) out.why.push(`${hotTxt ? hotTxt + ' : j’ai remplacé ' : 'Remplacé pour ménager ta zone : '}${ch.join(', ')}.`); else if (hotN.length) out.why.push(`${hotTxt} : vas-y plus léger sur les exercices qui les sollicitent.`);
    if (R.score < 60) out.why.push(`Forme ${R.score}/100 : garde de la marge, enlève une série si c’est dur.`);
    return out;
  }
  // séance générée : muscles les moins travaillés cette semaine, avec ton matériel
  const groups = [['quadris', 'fessiers'], ['pecs', 'triceps'], ['dorsaux', 'milieudos', 'biceps'], ['ischios', 'fessiers'], ['epaules'], ['abdos']];
  const need0 = groups.map(g => [g, g.reduce((a, k) => a + (Z[k] || 0), 0) / g.length]).sort((a, b) => a[1] - b[1]), need = need0.slice(A % need0.length).concat(need0.slice(0, A % need0.length));
  const LVL0 = userLvl(), nEx = T <= 15 ? 3 : T <= 20 ? (LVL0 <= 1 ? 4 : 3) : T <= 40 ? 5 : 7, used = new Set(), items = [], cool = id => !hot.some(x => ((jbFiche(id) || { z: {} }).z[x.z] || 0) >= 2) && !((mc === 'j2' || mc === 'lendemain') && ['quadris', 'fessiers', 'ischios'].includes(((mvById(id) || {}).pk || [])[0]));
  const cand = k => ESSENTIELS.concat(LIB.filter(m => !m.ext).map(m => m.id)).map(mvById).filter(m => m && m.cat === 'force' && (LVL0 > 1 || (m.niv || 1) <= 1) && !m.reh && !isRehab(m.id) && m.s !== 'mobilite' && (m.pk || []).includes(k) && matOk(m) && !used.has(m.id) && !(typeof mvZones === 'function' && mvZones(m.id).some(z => activePain().includes(z))) && !(S.health && S.health.done && mvRisk(m.id)));
  for (const [g] of need.concat(need)) { if (items.length >= nEx) break; const pk = L0 => { const L = L0.filter(m => cool(m.id)); return L.length ? L[(A * 2 + (A ? items.length : 0)) % Math.min(L.length, 6)] : null; }, m = pk(cand(g[0])) || pk(cand(g[1] || g[0])); if (!m) continue; used.add(m.id); items.push(m.id); }
  // gros exercices d’abord
  items.sort((a, b) => isPoly(mvById(b)) - isPoly(mvById(a)));
  const legs = items.some(id => ['quadris', 'fessiers', 'ischios'].some(k => (mvById(id).pk || [])[0] === k));
  out.s = { sport: 'muscu', nom: `Séance du jour${hot.length && !legs ? ' · haut du corps' : ''} · ${T} min`, items: items.map(id => { const it = newItem0(id); if (T <= 20) it.sets = it.sets.slice(0, 2); if (R.score < 60) it.sets = it.sets.slice(0, Math.max(2, it.sets.length - 1)); return it; }) };
  if (A) out.why.push(`Proposition n° ${A + 1}${nx ? ` (hors programme « ${nx.p.nom} »)` : ''} : autres exercices, accent sur ${need.slice(0, 3).map(([g]) => ZN[g[0]]).join(', ')}.`);
  else out.why.push(`Muscles les moins travaillés cette semaine : ${need.slice(0, 3).map(([g]) => ZN[g[0]]).join(', ')}.`);
  out.why.push(`Objectif ${O.n} · ${T} min · matériel : ${(P.mat || ['aucun']).join(', ').replace('aucun', 'sans matériel').replace('halteres', 'haltères').replace(/\bkb\b/, 'kettlebell').replace('barre', 'barre de traction')}.`);
  if (hotN.length) out.why.push(`${hotTxt} : j’ai écarté les exercices qui les chargent.`);
  if (R.score < 60) out.why.push(`Forme ${R.score}/100 : séance modérée, garde de la marge à chaque série.`);
  return out;
}
// zones articulaires à ménager aujourd'hui (budget presque plein, dépassé, ou douleur signalée)
function dayHot() { return typeof jbOn === 'function' && jbOn() ? JB_Z.map(z => jbState(z)).filter(x => ['presque', 'depasse', 'douleur'].includes(x.k)) : []; }
// v20.0 : durée par défaut toujours visible parmi les boutons ; 20 min pour débuter ou reprendre, sinon ta durée habituelle
const DAY_MINS = [15, 20, 30, 45, 60];
function dayMinDefault() { const P = S.profile || {}; if (userLvl() <= 1 || ['debut', 'peu'].includes(P.start)) return 20; const m = +P.min || 30; return DAY_MINS.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); }
function dayPlanSheet(min, alt) {
  if (alt === undefined && !min) DAY.alt = 0; if (alt) DAY.alt = (DAY.alt || 0) + 1; if (min) DAY.min = min; else if (!DAY.set) DAY.min = dayMinDefault(); if (min) DAY.set = 1; const D = dayPlan(), s = D.s;
  window.__day = D;
  sheet(`<h2>⚡ Séance du jour</h2><p class="mu small">Combien de temps as-tu ?</p><div class="seg" style="margin:8px 0 12px">${DAY_MINS.map(m => `<button class="${DAY.min === m ? 'on' : ''}" aria-pressed="${DAY.min === m}" onclick="dayPlanSheet(${m})">${m} min</button>`).join('')}</div>
    <div class="card"><b>${SPORTS[s.sport].ic} ${esc(s.nom)}</b>${D.min ? `<div class="small" style="margin-top:4px">⏱️ <b>≈ ${D.min} min</b> <span class="mu">échauffement${soinTxt(s) ? ', soins' : ''} et repos compris</span><br><span class="mu tiny">${durParts(s, D.prog ? { src: { type: 'prog' } } : {})}</span></div>` : ''}<div class="mu small" style="margin-top:6px;line-height:1.5">${D.why.map(esc).join('<br>')}</div></div>
    ${(s.items || []).map(it => { const m = mvById(it.mv); return `<div class="li" style="cursor:default">${mvImg(it.mv, 'thumb') || '<span class="em">🏋️</span>'}<span class="t"><b>${esc(m ? m.n : mvName(it))}</b><small>${esc(itPlan(it))}${it.rest ? ' · repos ' + restTxt(it.rest) : ''}${it.soin ? `<br>🩹 Soin : ${esc(String(it.soin).toLowerCase())}` : ''}</small></span></div>`; }).join('')}
    <button class="btn pri w" style="margin-top:12px" onclick="dayGo()">${ic('play')}C’est parti</button>
    <button class="btn ghost w" style="margin-top:6px" onclick="dayPlanSheet(0, 1)">🔄 Proposer autre chose</button>${DAY.alt ? `<button class="btn ghost w sm" style="margin-top:6px" onclick="DAY.alt=0;dayPlanSheet(0, 0)">↩︎ Revenir à la première proposition</button>` : ''}`);
}
function startGrid() {
  const A = [['⚡', 'Séance du jour', '15 à 60 min, adaptée à ta forme et tes articulations', 'dayPlanSheet()'], // la séance du programme a sa carte « En cours » juste en dessous
    ['🛰️', 'Sortie GPS', 'course, vélo, marche', 'gpsSheet()'], ['▶️', 'Séance libre', 'chrono, séries, repos', 'startPicker()'], ['🔥', 'WOD', catCount().wod + ' classiques', "go('wods')"]];
  // liste sobre (une ligne par action) plutôt que 4 grosses tuiles
  return `<div class="list-min">${A.map(([e, n, d, a]) => `<button class="li" onclick="${a}"><span class="em">${e}</span><span class="t"><b>${n}</b><small>${d}</small></span>${ic('right')}</button>`).join('')}</div>`;
}
function trainTools() {
  const T = [['📚', 'Exercices', nFr(catCount().ex) + ' exercices', "go('lib')"], ['✍️', 'Créer', 'ma séance', 'createSession()'], ['📹', 'Analyse vidéo', 'compte tes rép. · bêta', 'vaOpen()'], ['🎧', 'Cardio guidé', 'à la voix', 'guideSheet()'], ['⚡', 'Fractionné', 'guidé au GPS', 'ivSheet()'],
    ['⏱️', 'Chrono', 'de repos', 'quickTimer()'], ['🧮', 'Disques', 'calculateur', 'plateCalc()'], ['🩹', 'Rééducation', 'genou, dos, épaule…', 'rehSheet()']];
  return `<div class="tools">${T.filter(t => typeof window[t[3].replace(/\(.*$/, '')] === 'function' || /^go\(/.test(t[3])).map(([e, n, s, a]) => `<button onclick="${a}"><span>${e}</span><b>${n}</b><small>${esc(s)}</small></button>`).join('')}</div>`;
}
function vProgrammes() {
  const parts = progRaw().split(/<!--§(\w+)-->/), P = {}; for (let i = 1; i < parts.length; i += 2) P[parts[i]] = parts[i + 1];
  if (route.t) { trT = route.t; delete route.t; } if (trT === 'go' || !['prog', 'ex', 'sports', 'tools'].includes(trT)) trT = 'prog'; // v21.0 : catalogue seulement (démarrer = Aujourd’hui ou Démarrer)
  const T = [['prog', 'Programmes'], ['ex', 'Exercices'], ['sports', 'Sports'], ['tools', 'Outils']];
  let h = `<h1 class="vt">S’entraîner</h1><div class="seg">${T.map(([k, l]) => `<button class="${trT === k ? 'on' : ''}" aria-pressed="${trT === k}" onclick="trT='${k}';render();window.scrollTo(0,0)">${l}</button>`).join('')}</div>`;
  // mode débutant : « Pour toi » en tête, ouvert, 3 choix ; mode complet : après la création, replié, 6 choix
  if (OPEN.pourtoi === undefined) OPEN.pourtoi = true; const recB = (P.rec || '').replace(/<h3 class="sec">Recommandés pour toi<\/h3>/, '');
  const rec = !P.rec ? '' : S.easy ? fold('pourtoi', '⭐ Pour toi', 'Commence par là : 3 choix selon ton niveau, ton objectif et ta santé · touche pour replier', recB) : fold('pourtoi2', '⭐ Recommandés selon ton profil', 'Touche pour déplier', recB);
  if (trT === 'prog') h += (S.prog ? P.encours : '') + (S.easy ? rec : '') + P.custom + (P.test || '') + (S.easy ? '' : rec) + `<h3 class="sec">Programmes tout prêts <span class="mu tiny">· ${catCount().prog} en ${catCount().fam} familles</span></h3><p class="mu small" style="margin:-4px 2px 8px">Touche une famille pour la déplier.</p>` + progFamilies();
  else if (trT === 'ex') h += `<p class="mu small" style="margin:2px 4px 10px">${nFr(catCount().ex)} exercices différents, classés par muscle et par type. Photos et consignes pour chacun.</p><p class="mu tiny" style="margin:-4px 4px 10px;line-height:1.45">ℹ️ Un exercice qui travaille plusieurs muscles est rangé dans chacun (ex. pompes : pectoraux et triceps), et les séances de course, vélo ou natation ne sont dans aucun muscle : additionner les dossiers ne donne donc pas le total.</p>${libExplorer('view')}`;
  else if (trT === 'sports') h += sportsTab();
  else h += toolsTab();
  $('#view').innerHTML = h; if (trT === 'ex' && typeof loadThumbs === 'function') loadThumbs();
}
function secondSession(done, nx) {
  const per = +S.profile.perDay || 1, load = dayLoad(done), worked = dayMuscles(done.flatMap(s => s.items || [])), heavy = load >= 480 || done.length >= 2;
  const nxM = nx ? dayMuscles(nx.s.items) : new Set(), same = [...nxM].filter(k => worked.has(k)), overlap = nxM.size ? same.length / nxM.size : 0;
  const cardioDone = done.some(s => SPORTS[s.sport] && SPORTS[s.sport].kind === 'cardio');
  if (per < 2 && !heavy) return `<button class="btn ghost w" style="margin-top:10px" onclick="S.profile.perDay=2;save();render()">➕ Je fais parfois 2 séances par jour</button>`;
  if (done.length >= 2) return `<div class="tip" style="margin-top:10px">💤 ${done.length} séances aujourd’hui : place à la récupération (repas, hydratation, sommeil).</div>`;
  const warn = heavy ? '⚠️ Journée déjà chargée : choisis une séance <b>légère</b>.' : same.length ? `⚠️ Ce matin : ${[...new Set(same.map(k => MUSC_N[k] || k))].slice(0, 3).join(', ')}. Évite de les retravailler lourdement.` : '✅ Les muscles du programme sont différents de ceux de ce matin.';
  const opts = [];
  if (nx && !heavy && overlap < .5) opts.push(`<button class="btn pri" style="grid-column:1/-1" onclick="startProgSession()">📋 ${esc(nx.s.nom)}</button>`);
  opts.push(cardioDone ? `<button class="btn" onclick="secondMob()">🧘 Mobilité 15 min</button>` : `<button class="btn" onclick="gpsSheet()">🛰️ Cardio facile 20-30 min</button>`);
  opts.push(cardioDone ? `<button class="btn" onclick="startPicker()">▶️ Séance libre</button>` : `<button class="btn" onclick="secondMob()">🧘 Mobilité 15 min</button>`);
  return `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><b>2e séance du jour ?</b><div class="mu small" style="margin:4px 0 8px;line-height:1.45">${warn}</div><div class="grid2">${opts.join('')}</div></div>`;
}
function secondMob() { const p = PROGRAMS.find(x => x.id === 'mob') || PROGRAMS.find(x => x.obj === 'mobilite'); if (!p) return startPicker('mobilite'); startLive(JSON.parse(JSON.stringify(p.seances[0])), {}); }
/* v11.1 — Navigation plus simple : historique complet, « S’entraîner » en 3 onglets, menu ＋ avec recherche,
   carte « Où trouver quoi ? », recherche visible et à jour */

// ---------- recherche visible en haut de « S’entraîner » ----------
function trainSearch() {
  return `<button class="in" style="display:flex;align-items:center;gap:8px;text-align:left;color:var(--mu);margin:0 0 10px;cursor:pointer" onclick="SRCH='';searchSheet()">🔍 <span>Exercice, programme, fonction…</span></button>`;
}
// ---------- Refaire comme la dernière fois ----------
function lastOf(pred) { return [...S.sessions].filter(pred).sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)))[0]; }
function redoSess(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return toast('Séance introuvable');
  closeSheet();
  if (s.items && s.items.length) return startLive({ sport: s.sport, nom: s.nom, items: JSON.parse(JSON.stringify(s.items)).map(it => ({ ...it, sets: (it.sets || []).filter(z => z.w !== 'E').map(z => ({ reps: z.reps, kg: z.kg, sec: z.sec })) })) });
  if (s.blocks && s.blocks.length) return startLive({ sport: s.sport, nom: s.nom, items: null, blocks: JSON.parse(JSON.stringify(s.blocks)) });
  if (s.trk && typeof gpsSheet === 'function') return gpsSheet();
  logForm(s.sport);
}
function favToggle(k, id, ev) {
  if (ev) ev.stopPropagation(); const L = favList(), i = L.findIndex(f => f.k === k && f.id === id);
  if (i >= 0) { L.splice(i, 1); toast('Retiré des favoris'); } else { if (L.length >= 8) return toast('8 favoris au maximum : retires-en un d’abord'); L.push({ k, id }); toast('⭐ Ajouté aux favoris (Démarrer › Plus)'); }
  save(); haptic(8); const b = $('#favB'); if (b) b.outerHTML = favBtn(k, id);
}
function favInfo(f) {
  if (f.k === 'wod') { const w = (typeof WODS !== 'undefined' ? WODS : []).find(x => x.id === f.id); return w && { e: '🔥', n: w.n, d: 'WOD', a: `wodSheet('${w.id}')` }; }
  if (f.k === 'prog') { const p = PROGRAMS.find(x => x.id === f.id); return p && { e: p.ic || '📋', n: p.nom, d: 'Programme', a: `openProg('${p.id}')` }; }
  if (f.k === 'sess') { const s = S.sessions.find(x => x.id === f.id); return s && { e: (SPORTS[s.sport] || SPORTS.autre).ic, n: s.nom || SPORTS[s.sport].nom, d: 'Séance à refaire', a: `redoSess('${s.id}')` }; }
  if (f.k === 'tpl') { const t = (S.templates || []).find(x => x.id === f.id); return t && { e: (SPORTS[t.sport] || SPORTS.autre).ic, n: t.nom, d: 'Séance type', a: `startLive(JSON.parse(JSON.stringify(S.templates.find(x=>x.id==='${t.id}'))))` }; }
  return null;
}
function favHtml() {
  const F = favList().map(f => [f, favInfo(f)]).filter(x => x[1]);
  if (!F.length) return '';
  return `<h3 class="sec">⭐ Mes favoris</h3><div class="fav-g">${F.map(([f, x]) => `<button onclick="${x.a}"><span>${x.e}</span><b>${esc(x.n)}</b><small>${x.d}</small></button>`).join('')}</div>`;
}
function qsSheet() {
  const C = (A, key) => A.map(([k, l]) => `<button class="chip ${QS[key] === k ? 'on' : ''}" onclick="QS.${key}=${typeof k === 'number' ? k : `'${k}'`};qsSheet()">${l}</button>`).join('');
  sheet(`<h2>▶️ Je m’entraîne maintenant</h2>
    <h3 class="sec">1. Combien de temps ?</h3><div class="chips" style="flex-wrap:wrap">${C([[15, '15 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 h']], 'min')}</div>
    <h3 class="sec">2. Avec quoi ?</h3><div class="chips" style="flex-wrap:wrap">${C(QS_MAT, 'mat')}</div>
    <h3 class="sec">3. Pour quoi ?</h3><div class="chips" style="flex-wrap:wrap">${C(QS_OBJ, 'obj')}</div>
    <div id="qsOut" style="margin-top:14px">${qsPlan()}</div>`);
}
// matériel choisi le temps du calcul seulement
function qsWithMat(fn) { const M0 = S.profile.mat; if (QS.mat !== 'mine') S.profile.mat = QS.mat === 'salle' ? ['salle'] : [QS.mat]; try { return fn(); } finally { S.profile.mat = M0; } }
function qsPlan() {
  const lvl = isNewbie() ? 1 : userLvl();
  if (QS.obj === 'renfo') {
    const D = qsWithMat(() => { const a = DAY.alt, pg = S.prog; DAY.alt = 0; delete S.prog; try { return dayPlan(QS.min); } finally { DAY.alt = a; if (pg) S.prog = pg; } }); QS_S = D.s;
    return `<div class="card"><b>${esc(D.s.nom)}</b><div class="mu small" style="margin:4px 0 8px">${D.s.items.length} exercices · ≈ ${D.min} min, échauffement et repos compris</div>${careNotes(D.s)}${D.s.items.map(it => `<div class="small" style="padding:3px 0">• ${esc(mvName(it))} <span class="mu">${esc(itPlan(it))}</span></div>`).join('')}</div>
      <button class="btn pri w" style="margin-top:10px" onclick="qsGo()">${ic('play')}C’est parti</button>`;
  }
  if (QS.obj === 'mobi') {
    const P = PROGRAMS.filter(p => p.obj === 'mobilite' || /mobil|souplesse|étir/i.test(p.nom)).flatMap(p => (p.weeks ? p.weeks.flat() : p.seances).map(s => ({ p, s }))).filter(x => x.s.items && x.s.items.length);
    const pick = P.sort((a, b) => Math.abs(estDur(a.s.items) - QS.min) - Math.abs(estDur(b.s.items) - QS.min))[0];
    if (!pick) return '<div class="mu small">Aucune séance de mobilité trouvée.</div>';
    QS_S = fitDur(guardSession(JSON.parse(JSON.stringify(pick.s))), QS.min);
    return `<div class="card"><b>${esc(pick.s.nom)}</b><div class="mu small" style="margin:4px 0 8px">${esc(pick.p.nom)} · ≈ ${durOf(QS_S)} min</div>${QS_S.items.slice(0, 12).map(it => `<div class="small" style="padding:3px 0">• ${esc(mvName(it))}</div>`).join('')}</div>
      <button class="btn pri w" style="margin-top:10px" onclick="qsGo()">${ic('play')}C’est parti</button>`;
  }
  // cardio / mixte : WOD adaptés au temps, au matériel et au niveau
  const M = QS.mat === 'mine' ? S.profile.mat || [] : QS.mat === 'salle' ? ['salle'] : [QS.mat];
  const okMat = w => w.mat.every(m => m === 'aucun' || m === 'gilet' || m === 'sac' || (m === 'kb' && (M.includes('kb') || M.includes('halteres'))) || (m === 'halteres' && M.includes('halteres')) || M.includes('salle'));
  const len = w => w.dur || w.cap || 20, L = WODS.filter(w => okMat(w) && len(w) <= QS.min && !(careOn() && (wodRisk(w, 'sc') || wodRisk(w, 'deb') || wodNo(w))) && w.niv <= Math.max(2, lvl + 1) && (QS.obj === 'mix' ? ['amrap', 'emom', 'time'].includes(w.type) : true))
    .sort((a, b) => Math.abs(len(a) - QS.min) - Math.abs(len(b) - QS.min) || a.niv - b.niv).slice(0, 4);
  QS_S = null;
  return (L.length ? L.map(w => `<button class="li" onclick="wodSheet('${w.id}')"><span class="em">${WOD_CAT[w.cat][0]}</span><span class="t"><b>${esc(w.n)}</b><small>${WOD_TYPE[w.type][1]} · ${len(w)} min · ${'●'.repeat(w.niv)}</small></span>${ic('right')}</button>`).join('') : `<div class="mu small">Aucun WOD ne correspond${careOn() ? ' à ta zone à ménager' : ''} : essaie « Renfo », plus de temps ou un autre matériel.</div>`)
    + `<button class="btn ghost w" style="margin-top:8px" onclick="closeSheet();guideSheet()">🎧 Ou un cardio guidé à la voix (course, vélo, rameur)</button>`;
}
function qsGo() { if (!QS_S) return; const s = JSON.parse(JSON.stringify(QS_S)); closeSheet(); startLive(s); }
