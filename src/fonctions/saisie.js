// ===================== Enregistrer une séance (formulaire, dictée, saisie express) =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

function matchMv(f) {
  const t = norm(f); let best = null, sc = 0;
  Object.entries(ALIAS).forEach(([a, id]) => { if (t.includes(a) && a.length + 2 > sc && mvById(id)) { best = id; sc = a.length + 2; } });
  if (best) return best;
  LIB.forEach(m => { const w = [...new Set(norm(m.n).split(/[^a-z0-9]+/).filter(x => x.length > 3 && !MV_STOP.test(x)))]; if (!w.length) return; const k = w.filter(x => t.includes(x) || t.includes(x.replace(/s$/, ''))).length, v = k * 4 + k / w.length; if (k && v > sc) { best = m.id; sc = v; } });
  return best;
}
function parseLog(txt, depth = 0) {
  const t = frNum(norm(txt).replace(/['’]/g, ' ')), num = x => +String(x).replace(',', '.');
  const card = t.match(/\b(cour[su]?|couru|course|footing|jogging|run|trail|velo|vtt|roule|natation|nage|nager|marche|rando(?:nnee)?|rameur|skierg|ski erg|ergometre)\b/);
  const km = t.match(/(\d+(?:[.,]\d+)?)\s*(km|kilometres?)\b/), hh = t.match(/(\d+)\s*(?:h|heures?)\s*(\d+)?/), mn = t.match(/(\d+)\s*(?:min|minutes?)\b/);
  const H = mvMentions(t), withSets = H.some(h => SER.test(t.slice(h.i, (H[H.indexOf(h) + 1] || { i: t.length }).i)));
  const mm = t.match(/(\d+)\s*(?:m|metres?)\b/);
  if (card && withSets && !depth) { /* séance mixte : « footing 5 km en 30 min puis pompes 3 séries de 20 » → deux séances */
    const nx = H.find(h => h.i > card.index), end = nx ? nx.i : t.length, cut = t.slice(card.index, end).search(/\b(?:puis|ensuite|et apres)\b/), e2 = cut > 0 ? card.index + cut : end;
    const ca = parseLog(t.slice(card.index, e2), 1), rest = parseLog(t.slice(0, card.index) + ' ' + t.slice(e2), 1);
    if (ca && rest && ca.sport !== rest.sport) { rest.also = ca; rest.notes = ca.notes = txt.slice(0, 200); return rest; }
  }
  const frS = !withSets && FREE_SP.find(([re]) => re.test(t)), fdur = hh ? +hh[1] * 60 + (+hh[2] || 0) : mn ? +mn[1] : 0;
  if (frS && fdur && !(card && (km || mm))) { const w = t.match(frS[0])[1]; return { id: uid(), date: today(), sport: frS[1], nom: w.charAt(0).toUpperCase() + w.slice(1), dur: fdur, rpe: 6, notes: txt.slice(0, 200) }; }
  if (card && (km || hh || mn || (mm && /rameur|ski|ergo|nat|nag/.test(card[1]))) && !withSets) {
    const sp = /velo|vtt|roule/.test(card[1]) ? 'velo' : /nat|nag/.test(card[1]) ? 'natation' : /marche|rando/.test(card[1]) ? 'marche' : /rameur|ski|ergo/.test(card[1]) ? 'ergo' : 'course';
    const dur = hh ? +hh[1] * 60 + (+hh[2] || 0) : mn ? +mn[1] : 0;
    const s = { id: uid(), date: today(), sport: sp, nom: sp === 'ergo' ? (/ski/.test(card[1]) ? 'SkiErg' : 'Rameur') : SPORTS[sp].nom, dur: dur || Math.round(num(km[1]) * (sp === 'velo' ? 2.4 : 6)), rpe: 6, notes: txt.slice(0, 200) };
    if (km) s.dist = SPORTS[sp].dist === 'm' ? Math.round(num(km[1]) * 1000) : num(km[1]);
    if (SPORTS[sp].dist === 'm' && !km && mm) s.dist = +mm[1];
    if (sp === 'ergo' && s.dist && !dur) s.dur = Math.max(1, Math.round(s.dist / 250));
    const ms = t.match(/(\d+)\s*(?:min|minutes?)\s*(\d{1,2})\b/); if (sp === 'ergo' && ms) s.sec = +ms[1] * 60 + +ms[2];
    return s;
  }
  const dm = t.match(/(?:seance|entrainement|duree|pendant|en)\s*(?:de\s*)?(\d+)\s*(?:min|minutes?)\b/), dh = t.match(/(?:seance|entrainement|duree|pendant|en)\s*(?:de\s*)?(\d+)\s*(?:h|heures?)\s*(\d+)?/);
  const dur = dh ? +dh[1] * 60 + (+dh[2] || 0) : dm ? +dm[1] : 0, items = [];
  if (H.length) {
    const pre = t.slice(0, H[0].i), before = SER.test(pre) || /^\s*(?:j ai fait\s*)?\d/.test(pre.replace(/.*:/, '')); // « 3 séries de 10 squats » : chiffres AVANT l’exercice
    H.forEach((h, k) => {
      let f;
      if (!before) f = t.slice(h.i, k + 1 < H.length ? H[k + 1].i : t.length);
      else { const from = k ? H[k - 1].e : 0, head = t.slice(from, h.i), st = head.search(/\d+\s*(?:series?|sets?|x|×|fois)|\d+\s*$|\d+\s+\D{0,12}$/), tail = t.slice(h.e, k + 1 < H.length ? H[k + 1].i : t.length); f = (st >= 0 ? head.slice(st) : head) + ' ' + tail.split(/\d+\s*(?:series?|sets?|x|×|fois)/)[0]; }
      if (dm && f.includes(dm[0])) f = f.replace(dm[0], ' ');
      const sets = segSets(f), last = items.at(-1); if (last && last.mv === h.id) return; items.push({ mv: h.id, rest: 90, sets });
    });
  } else t.split(/,|;|\n|\bpuis\b|\bensuite\b|\bet apres\b|\.\s/).forEach(f => { const mv = matchMv(f); if (mv) items.push({ mv, rest: 90, sets: segSets(f) }); });
  if (!items.length) return null;
  return { id: uid(), date: today(), sport: items.some(it => SPORTS[(LIB.find(m => m.id === it.mv) || {}).s || 'muscu'].kind === 'force') ? 'muscu' : 'hiit', nom: autoNom(items), dur: dur || Math.max(10, items.reduce((a, it) => a + it.sets.length, 0) * 3), rpe: 7, notes: txt.slice(0, 200), items };
}
function quickLog() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  sheet(`<h2>🎙️ Raconter sa séance</h2><p class="mu small" style="line-height:1.5">Parle naturellement, par exemple :<br>« squat quatre séries de huit à 80 kilos, pompes trois fois quinze, gainage trois fois 45 secondes »<br>« j’ai couru huit kilomètres en quarante-cinq minutes »</p>
    ${SR ? `<button class="btn pri w" id="qlMic" style="margin-top:10px;font-size:17px;padding:14px" onclick="qlListen()">🎤 Appuyer et parler</button>` : ''}
    <div id="qlHint" class="mu small" style="margin:8px 2px;line-height:1.5">${SR ? '' : '🎤 Touche la zone de texte, puis la touche <b>micro du clavier</b> (en bas) et parle.'}</div>
    <textarea class="in" id="qlT" rows="4" placeholder="Ce que j’ai fait aujourd’hui…" oninput="clearTimeout(window.qlTo);window.qlTo=setTimeout(()=>qlParse(true),500)"></textarea>
    <button class="btn w" style="margin-top:8px" onclick="qlParse()">Analyser</button>
    <div id="qlOut" style="margin-top:12px"></div>`);
}
function qlKeyboard(msg) { const h = $('#qlHint'), t = $('#qlT'); if (h) h.innerHTML = `${msg ? msg + '<br>' : ''}🎤 Utilise plutôt la <b>dictée du clavier</b> : touche la zone de texte, puis la touche micro en bas du clavier.`; if (t) t.focus(); const b = $('#qlMic'); if (b) b.style.display = 'none'; }
function qlListen() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, b = $('#qlMic');
  if (QLR) { try { QLR.stop(); } catch (e) {} return; }
  if (!SR) return qlKeyboard();
  let r; try { r = new SR(); } catch (e) { return qlKeyboard('La dictée de l’appli n’est pas disponible ici.'); }
  QLR = r; r.lang = 'fr-FR'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
  const base = ($('#qlT').value || '').trim(); let heard = false;
  r.onresult = e => { const all = [...e.results].map(x => x[0].transcript.trim()).filter(Boolean).join(' '); heard = true; /* texte reconstruit à chaque fois : Safari renvoie parfois les mêmes résultats */ const t = $('#qlT'); if (t) t.value = ((base ? base + ' ' : '') + all).trim(); clearTimeout(window.qlTo); window.qlTo = setTimeout(() => qlParse(true), 400); };
  r.onerror = e => { const c = e && e.error; QLR = null; if (b) { b.textContent = '🎤 Appuyer et parler'; b.classList.remove('rec'); }
    if (c === 'no-speech') return toast('Je n’ai rien entendu : réessaie en parlant près du téléphone');
    if (c === 'aborted') return;
    qlKeyboard(c === 'not-allowed' ? 'Le micro est refusé pour l’appli (Réglages › Safari › Microphone).' : c === 'service-not-allowed' ? 'Sur iPhone, la dictée intégrée ne marche pas toujours depuis l’écran d’accueil.' : c === 'network' ? 'La dictée de l’appli a besoin d’Internet.' : 'La dictée de l’appli a échoué.'); };
  r.onend = () => { QLR = null; clearTimeout(window.qlStop); if (b) { b.textContent = '🎤 Appuyer et parler'; b.classList.remove('rec'); } if (heard && ($('#qlT').value || '').trim()) qlParse(); };
  try { r.start(); if (b) { b.textContent = '⏹ J’écoute… touche pour finir'; b.classList.add('rec'); } window.qlStop = setTimeout(() => { try { r.stop(); } catch (e) {} }, 90000); }
  catch (e) { QLR = null; qlKeyboard('La dictée de l’appli n’a pas pu démarrer.'); }
}
async function qlParse(quiet) {
  const txt = ($('#qlT').value || '').trim(), out = $('#qlOut'); if (!txt || !out) return;
  let s = parseLog(txt);
  if (!s && quiet) { out.innerHTML = ''; return; }
  if (!s && aiOn()) {
    out.innerHTML = '<div class="aiload"><i></i><i></i><i></i> L’IA interprète…</div>';
    try {
      const ids = LIB.map(m => m.id + ':' + m.n).join('; ');
      const j = JSON.parse((await aiCall('Tu convertis la description d’une séance de sport en JSON. Réponds uniquement en JSON.', `Texte : « ${txt} ». Format : {"sport":"muscu|course|velo|natation|hiit|mobilite|marche|autre","duree_min":45,"distance":0,"items":[{"id":"identifiant","series":3,"reps":10,"kg":0,"sec":0}]}. Identifiants : ${ids}`, true)).replace(/^```json|```$/g, ''));
      const items = (j.items || []).filter(x => LIB.some(m => m.id === x.id)).map(x => ({ mv: x.id, rest: 90, sets: Array.from({ length: clamp(+x.series || 3, 1, 15) }, () => +x.sec ? { sec: +x.sec, done: true } : { reps: clamp(+x.reps || 10, 1, 200), kg: +x.kg || '', done: true }) }));
      const sp = SPORTS[j.sport] ? j.sport : 'autre';
      s = { id: uid(), date: today(), sport: sp, nom: SPORTS[sp].nom, dur: clamp(+j.duree_min || 30, 1, 600), rpe: 7, notes: txt.slice(0, 200) }; if (items.length) s.items = items; if (+j.distance && SPORTS[sp].dist) s.dist = +j.distance;
    } catch (e) { s = null; }
  }
  if (!s) { out.innerHTML = '<div class="tip">🤔 Je n’ai pas reconnu d’exercice. Essaie « squat 3 séries de 10 » ou « course 5 km en 30 minutes ».</div>'; return; }
  window.QL = s;
  out.innerHTML = `<div class="kpi"><b>${SPORTS[s.sport].ic} ${esc(s.nom)}</b><div class="mu small">${s.dur} min${s.dist ? ' · ' + s.dist + ' ' + SPORTS[s.sport].dist : ''}</div>
    ${s.items ? `<div class="spl">${s.items.map(it => `<div class="spi">${mvImg(it.mv, 'thumb')}<span><b>${esc(mvName(it))}</b><small>${it.sets.length} × ${it.sets[0].sec ? secTxt(it.sets[0].sec) : it.sets[0].reps}${it.sets[0].kg ? ' à ' + String(it.sets[0].kg).replace('.', ',') + ' kg' : ''}</small></span></div>`).join('')}</div>` : ''}</div>
    <p class="mu tiny" style="margin:8px 2px 0">Une erreur ? Corrige le texte au-dessus : l’aperçu se met à jour. Tu pourras aussi modifier la séance après l’enregistrement.</p>
    ${s.also ? `<div class="kpi" style="margin-top:8px"><b>＋ ${SPORTS[s.also.sport].ic} ${esc(s.also.nom)}</b><div class="mu small">${s.also.dur} min${s.also.dist ? ' · ' + frDec(s.also.dist) + ' ' + SPORTS[s.also.sport].dist : ''}</div></div>` : ''}
    <button class="btn pri w" style="margin-top:10px" onclick="closeSheet();const a=QL.also;delete QL.also;if(a)addSession(a);addSession(QL)">${ic('check')}Enregistrer${s.also ? ' les 2 séances' : ''}</button>`;
}
// ---- formulaire d'enregistrement rapide
function logForm(k, date) {
  const sports = Object.keys(SPORTS), sp = k || safeSport([...practiced(), 'course']);
  sheet(`<h2>Enregistrer une séance</h2><label class="f">Sport<select class="in" id="lfS" onchange="lfFields()">${sports.map(s => `<option value="${s}" ${s === sp ? 'selected' : ''}>${SPORTS[s].ic} ${SPORTS[s].nom}${sportRisk(s) ? DOOR_BAD : ''}</option>`).join('')}</select></label><div id="lfC"></div>
    <div class="grid2"><label class="f">Date<input class="in" type="date" id="lfD" max="${today()}" value="${date || today()}"></label><label class="f">Durée (min)<input class="in" type="number" inputmode="numeric" id="lfT" placeholder="en minutes"></label></div>
    <div id="lfX"></div><label class="f">Nom (facultatif)<input class="in" id="lfN" placeholder="Ex. : Sortie du dimanche"></label>
    ${rpeField('lfR', 'Ressenti de l’effort')}
    <label class="f">Notes<textarea class="in" id="lfNo" placeholder="Météo, sensations, douleurs…"></textarea></label>
    <button class="btn pri w" style="margin-top:14px" onclick="lfSave()">${ic('check')}Enregistrer</button>
    <p class="mu tiny" style="text-align:center;margin-top:8px">Pour la musculation, utilise plutôt « Démarrer » : séries, charges et repos sont suivis.</p>`);
  lfFields();
}
function lfFields() {
  const sp = SPORTS[$('#lfS').value], rk = sportRisk($('#lfS').value); $('#lfC').innerHTML = rk ? `<div style="margin-top:10px">${careTip('Sport déconseillé pour l’instant. Si tu l’as fait, note-le, puis mets à jour ta douleur.')}</div>` : '';
  const subs = sp.sub ? `<div class="chips" style="margin:4px 0 6px">${sp.sub.map(n => `<button type="button" class="chip" onclick="$('#lfN').value='${esc(n)}';document.querySelectorAll('#lfX .chip').forEach(c=>c.classList.toggle('on',c===this))">${esc(n)}</button>`).join('')}</div>` : '';
  $('#lfX').innerHTML = subs + ($('#lfS').value === 'ergo' ? '<label class="f">Temps exact (min:s) — pour tes records<input class="in" id="lfSec" inputmode="decimal" placeholder="7:45"></label>' : '') + (sp.dist ? `<div class="grid2"><label class="f">Distance (${sp.dist})<input class="in" type="number" step="${sp.dist === 'm' ? 25 : 0.01}" inputmode="decimal" id="lfDi" placeholder="${sp.dist === 'm' ? 1500 : 10}"></label>${sp.deniv ? '<label class="f">Dénivelé + (m)<input class="in" type="number" inputmode="numeric" id="lfDe" placeholder="0"></label>' : '<span></span>'}</div>` : '');
}
function lfSave() {
  const n = v => +String(v || '').replace(',', '.') || 0, sport = $('#lfS').value, dur = Math.round(n($('#lfT').value)), dist = $('#lfDi') ? n($('#lfDi').value) : 0, dt = $('#lfD').value || today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dt) || dt > today() || dt < '2000-01-01') return toast('Date invalide (pas dans le futur)');
  if (dur < 0 || dur > 900) return toast('Durée entre 1 et 900 min');
  if (dist < 0 || dist > (SPORTS[sport].dist === 'm' ? 100000 : 1000)) return toast('Distance invalide');
  if (!dur && !dist && !($('#lfSec') && $('#lfSec').value)) return toast('Indique au moins une durée ou une distance');
  const s = { id: uid(), date: dt, sport, nom: $('#lfN').value.trim() || SPORTS[sport].nom, dur, rpe: rpeGet('lfR'), notes: $('#lfNo').value.trim() };
  if (dist) s.dist = dist; if ($('#lfDe') && +$('#lfDe').value) s.deniv = +$('#lfDe').value;
  const ex = $('#lfSec') && ivParse($('#lfSec').value, 'course'); if (ex) { s.sec = ex; if (!dur) s.dur = Math.max(1, Math.round(ex / 60)); }
  addSession(s); closeSheet();
}
// v22.2 : règle unique et affichée : moins de 2 min = « séance éclair », gardée dans l’historique mais jamais comptée (série de jours, objectif, badges, semaine)
const sessSecs = s => +s.secR > 0 ? +s.secR : (+s.dur || 0) * 60;
function isMini(s) { const t = sessSecs(s); return t > 0 ? t < 120 : !!s.mini; }
function miniTag(s) { const did = (s.items || []).some(it => (it.sets || []).some(z => z.done)) || (+s.dist || 0) >= 0.3; delete s.mini; if (sessSecs(s) ? isMini(s) : !did) s.mini = 1; return s; }
const countable = s => !isMini(s);
function addSession(s) {
  miniTag(s); penTag(s); S.sessions.push(s); if (typeof actShare === 'function') setTimeout(() => actShare(s, true), 500); if (!S.profile.sports.includes(s.sport)) S.profile.sports.push(s.sport);
  save(); syncSoon(true); socSoon(true); coachShare(); render(); aiDebriefSoon(s); toast(s.mini ? '✅ Enregistrée (séance éclair : hors série et badges)' : `✅ Séance enregistrée${streak() > 1 ? ` · série de ${streak()} jours 🔥` : ''}`); checkBadges(); checkRank();
}
function success(h) {
  const it = h.it, tg = it.target || Math.max(...it.sets.filter(z => z.w !== 'E' && z.w !== 'D').map(z => +z.reps || 0), 0) || Math.max(...it.sets.map(z => +z.reps || 0));
  if (it.sets.some(z => z.sec != null)) return it.sets.every(z => z.done);
  const W = it.sets.filter(z => z.w !== 'E' && z.w !== 'D'); // l'échauffement et les dégressives ne disent rien de la réussite
  return (W.length ? W : it.sets).every(z => z.done && (+z.reps || 0) >= tg) && !(h.s.rpe >= 10);
}
// séance : balayer vers la gauche pour supprimer (avec annulation)
function swipeDelete(el) {
  if (el.dataset.sw) return; el.dataset.sw = 1; let x0 = null, y0 = 0, dx = 0, moved = false;
  const id = (el.getAttribute('onclick').match(/openSession\('([^']+)'\)/) || [])[1]; if (!id) return;
  el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; moved = false; el.style.transition = 'none'; }, { passive: true });
  el.addEventListener('touchmove', e => { if (x0 == null) return; dx = Math.min(0, e.touches[0].clientX - x0); if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.touches[0].clientY - y0)) { moved = true; el.style.transform = `translateX(${dx}px)`; el.style.boxShadow = `inset ${-dx}px 0 0 rgba(244,63,94,${Math.min(.5, -dx / 300)})`; } }, { passive: true });
  el.addEventListener('touchend', () => { if (x0 == null) return; x0 = null; el.style.transition = 'transform .25s, box-shadow .25s';
    if (dx < -110) { el.style.transform = 'translateX(-110%)'; haptic(20); setTimeout(() => deleteWithUndo(id), 220); } else { el.style.transform = ''; el.style.boxShadow = ''; } });
  el.addEventListener('click', e => { if (moved) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
function deleteWithUndo(id) {
  const i = S.sessions.findIndex(x => x.id === id); if (i < 0) return; const [s] = S.sessions.splice(i, 1); save(); lastKey = ''; render();
  const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = `Séance supprimée <button class="btn sm" style="margin-left:10px;padding:6px 10px">Annuler</button>`; document.body.appendChild(d);
  d.querySelector('button').onclick = () => { S.sessions.splice(i, 0, s); save(); lastKey = ''; render(); d.remove(); haptic(10); };
  setTimeout(() => d.remove(), 5000);
}
