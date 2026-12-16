/* v16.0 — Analyse vidéo du mouvement : écrans (entrée, choix, chargement, caméra, cadrage, calibration, direct, bilan, revoir la vidéo).
   Le moteur de pose (MediaPipe 0.10.35, Apache 2.0) est auto-hébergé dans /mp/ et téléchargé seulement à la première utilisation.
   La vidéo de la série est enregistrée SUR LE TÉLÉPHONE (IndexedDB) pour la revoir avec le squelette ; jamais envoyée. */

const VA_MP = 'mp/0.10.35/', VA_MODEL = 'mp/pose_landmarker_lite.task';
const VA_FILES = [[VA_MP + 'vision_wasm_internal.wasm', 11153617], [VA_MODEL, 5777746], [VA_MP + 'vision_wasm_internal.js', 322044], [VA_MP + 'vision_bundle.mjs', 136993]];
const VA_KEEP = 12; // vidéos d'analyse gardées sur le téléphone (les plus anciennes s'effacent)
let VA = null, VA_PL = null, VA_LIB = null;

// ---------- entrée ----------
function vaOpen(fk) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return sheet(`<h2>Analyse vidéo</h2><p class="mu">Ce navigateur ne donne pas accès à la caméra. Ouvre Bogatyr dans Safari (iPhone) ou Chrome (Android), en https.</p><button class="btn w" onclick="closeSheet()">Retour</button>`);
  closeSheet(); VA = { step: S.vaInfo ? 'choix' : 'intro', fk: fk || null, series: [], t0: Date.now() }; vaShell(); vaRender();
}
function vaShell() {
  let d = $('#vid'); if (!d) { d = document.createElement('div'); d.id = 'vid'; d.className = 'vid'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.appendChild(d); }
  document.body.style.overflow = 'hidden';
}
function vaClose() { vaStopAll(); const d = $('#vid'); if (d) d.remove(); document.body.style.overflow = ''; VA = null; render(); }
function vaRender() {
  const d = $('#vid'); if (!d || !VA) return; const s = VA.step;
  const head = (t, back) => `<div class="vid-h"><button class="btn sm ghost" onclick="${back || 'vaClose()'}" aria-label="${back ? 'Retour' : 'Fermer'}">${ic(back ? 'left' : 'x')}</button><b>${t}</b><span style="width:40px"></span></div>`;
  if (s === 'intro') {
    d.innerHTML = `${head('Analyse vidéo du mouvement')}<div class="vid-b">
      <p style="font-size:17px;line-height:1.45">Pose ton téléphone, fais ta série : Bogatyr <b>compte tes répétitions</b>, regarde ton amplitude et ton rythme, et te donne <b>un conseil à la fois</b>.</p>
      <div class="card"><b>Tout reste sur ton téléphone</b><ul class="small" style="margin:6px 0 0 18px;line-height:1.55;padding:0">
        <li>L’analyse se fait sur le téléphone : aucune image, aucune vidéo, aucun point du corps n’est envoyé.</li>
        <li>La vidéo de ta série est gardée <b>sur ton téléphone</b> pour que tu puisses la revoir avec le squelette (les ${VA_KEEP} dernières). Tu peux la supprimer, ou couper l’enregistrement dans Profil.</li>
        <li>La première fois, Bogatyr télécharge le moteur d’analyse (environ 17 Mo). Ensuite, ça marche hors ligne.</li></ul></div>
      <div class="card"><b>À savoir</b><p class="mu small" style="margin:6px 0 0;line-height:1.5">C’est une aide au mouvement, pas un avis médical : les angles mesurés par la caméra sont approximatifs. Si tu as mal, arrête la série. Fonction en <b>bêta</b> : le comptage est encore en cours de validation.</p></div>
      <button class="btn pri w big" onclick="S.vaInfo=1;save();VA.step='choix';vaRender()">J’ai compris</button></div>`;
    return;
  }
  if (s === 'choix') {
    const Z = typeof healthZones === 'function' ? healthZones() : {}, deb = (S.profile || {}).start === 'debut', recoSq = Z.genou >= 2 || deb ? 'squatchaise' : 'squat', recoPo = Z.poignet >= 2 || Z.epaule >= 2 || deb ? 'pompegenoux' : 'pompe';
    const card = k => { const F = VA_FICHES[k], cal = (S.vaCal || {})[k], strict = Object.keys(F.zones || {}).some(z => Z[z] >= 3 && F.zones[z].variante);
      return `<button class="li vid-ex" onclick="vaPick('${k}')" ${strict ? 'aria-describedby="vz"' : ''}><span class="t"><b>${F.nom}${k === recoSq || k === recoPo ? ' <span class="pill">Conseillé pour toi</span>' : ''}</b><small>${F.place}${cal ? ' · calibré' : ''}${strict ? ' · ⚠️ zone à protéger' : ''}</small></span>${ic('right')}</button>`; };
    const cats = ['Jambes', 'Haut du corps', 'Abdos', 'Cardio'];
    d.innerHTML = `${head('Choisis ton exercice')}<div class="vid-b">${cats.map(c => { const K = Object.keys(VA_FICHES).filter(k => VA_FICHES[k].cat === c); return K.length ? `<h3 class="sec" style="margin:14px 2px 8px">${c}</h3>${K.map(card).join('')}` : ''; }).join('')}
      ${Object.keys(Z).length ? `<p class="mu small" id="vz" style="line-height:1.5">Tu as indiqué une zone sensible : choisis la variante la plus douce, et arrête au moindre doute. En rééducation, demande d’abord l’accord de ton kiné.</p>` : ''}
      <button class="btn ghost w" onclick="vaVideos()">Revoir mes séries filmées</button></div>`;
    return;
  }
  if (s === 'charge') {
    d.innerHTML = `${head('Préparation', "VA.step='choix';vaRender()")}<div class="vid-b" style="text-align:center"><p style="font-size:17px">${VA.loadMsg || 'Téléchargement du moteur d’analyse…'}</p><div class="vid-prog"><b id="vaProg" style="width:${Math.round((VA.prog || 0) * 100)}%"></b></div><p class="mu small" id="vaProgT">${Math.round((VA.prog || 0) * 100)} %</p><p class="mu small">Une seule fois : ensuite, il est gardé sur le téléphone.</p></div>`;
    return;
  }
  if (s === 'erreur') {
    d.innerHTML = `${head('Analyse vidéo', "VA.step='choix';vaRender()")}<div class="vid-b"><div class="card"><b>${esc(VA.err.t)}</b><p class="mu small" style="margin:6px 0 0;line-height:1.5">${esc(VA.err.d)}</p></div>
      ${VA.err.retry ? `<button class="btn pri w" onclick="${VA.err.retry}">Réessayer</button>` : ''}<button class="btn w" style="margin-top:8px" onclick="vaManual()">Noter ma série à la main</button><button class="btn ghost w" style="margin-top:8px" onclick="VA.step='choix';vaRender()">Retour</button></div>`;
    return;
  }
  if (s === 'bilan') return vaBilanHtml();
  // écrans caméra : cadrage, calibration, direct
  if (!$('#vaStage')) {
    d.innerHTML = `<div class="vid-stage" id="vaStage"><video id="vaV" playsinline muted autoplay></video><canvas id="vaC"></canvas></div>
      <div class="vid-top"><button class="btn sm vid-op" onclick="vaAskQuit()" aria-label="Abandonner">${ic('x')}</button><div class="vid-msg" id="vaMsg" role="status" aria-live="polite"></div></div>
      <div class="vid-gauge" id="vaGauge" aria-hidden="true"><b></b><i></i></div>
      <div class="vid-count" id="vaCount" aria-live="polite"></div>
      <div class="vid-cue" id="vaCue" role="status" aria-live="assertive"></div>
      <div class="vid-bar" id="vaBar"></div>`;
  }
  vaBar();
}
function vaBar() {
  const b = $('#vaBar'); if (!b || !VA) return; const s = VA.step;
  if (s === 'cadrage') b.innerHTML = `<button class="btn vid-op" onclick="VA.step='choix';vaStopAll();vaRender()">Retour</button><button class="btn pri" id="vaGo" ${VA.frameOk ? '' : 'disabled aria-disabled="true"'} onclick="vaStartSet()">Démarrer</button>${VA.force ? `<button class="btn ghost vid-op w" style="grid-column:1/-1" onclick="vaStartSet(true)">Démarrer quand même</button>` : ''}`;
  else if (s === 'calib') b.innerHTML = `<button class="btn vid-op" onclick="vaCalSkip()">Passer la calibration</button><span></span>`;
  else if (s === 'direct') b.innerHTML = `<button class="btn vid-op" onclick="vaPause()">${VA.paused ? '▶ Reprendre' : '⏸ Pause'}</button><button class="btn pri" onclick="vaEndSet()">Terminer la série</button>`;
}

// ---------- choix de l'exercice → chargement → caméra ----------
async function vaPick(fk) {
  VA.fk = fk; VA.F = VA_FICHES[fk]; VA.cal = (S.vaCal || {})[fk] || null;
  const F = VA.F, Z = typeof healthZones === 'function' ? healthZones() : {}, z = Object.keys(F.zones).find(k => Z[k] >= 2);
  if (z && F.zones[z].variante && F.zones[z].variante !== fk && Z[z] >= 3 && !(await ask(`${ZONES[z] || z} : zone à protéger\n\nLa variante « ${VA_FICHES[F.zones[z].variante].nom} » est plus douce. Continuer quand même avec « ${F.nom} » ?`, { ok: 'Continuer', no: 'Choisir la variante' }))) return vaPick(F.zones[z].variante);
  if (!VA) return; VA.step = 'charge'; VA.prog = 0; vaRender();
  try { await vaLoad(p => { if (!VA) return; VA.prog = p; const e = $('#vaProg'), t = $('#vaProgT'); if (e) e.style.width = Math.round(p * 100) + '%'; if (t) t.textContent = Math.round(p * 100) + ' %'; }); }
  catch (e) { if (!VA) return; VA.err = navigator.onLine === false ? { t: 'Pas de connexion', d: 'La première fois, il faut Internet pour télécharger le moteur d’analyse (environ 17 Mo). Ensuite, ça marche hors ligne.', retry: `vaPick('${fk}')` } : { t: 'Le moteur d’analyse n’a pas pu démarrer', d: 'Ton téléphone n’a pas réussi à le charger (' + String(e && e.message || e).slice(0, 80) + '). Réessaie, ou note ta série à la main.', retry: `vaPick('${fk}')` }; VA.step = 'erreur'; return vaRender(); }
  if (!VA) return; VA.step = 'cadrage'; vaRender(); vaCamera();
}
// téléchargement avec progression (remplit le cache hors ligne), puis démarrage du modèle sur le téléphone
async function vaLoad(prog) {
  if (VA_PL) return VA_PL;
  const tot = VA_FILES.reduce((a, f) => a + f[1], 0); let got = 0;
  for (const [u, sz] of VA_FILES) {
    const r = await fetch(u, { cache: 'force-cache' }); if (!r.ok) throw new Error('fichier ' + u.split('/').pop() + ' introuvable');
    if (r.body && r.body.getReader) { const rd = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; prog(Math.min(.97, (got + n) / tot)); } got += sz; } else { await r.arrayBuffer(); got += sz; prog(got / tot); }
  }
  VA_LIB = VA_LIB || await import(new URL(VA_MP + 'vision_bundle.mjs', location.href).href);
  const fs = await VA_LIB.FilesetResolver.forVisionTasks(new URL(VA_MP.replace(/\/$/, ''), location.href).href);
  const mk = del => VA_LIB.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: new URL(VA_MODEL, location.href).href, delegate: del }, runningMode: 'VIDEO', numPoses: 2, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5 });
  try { VA_PL = await mk('GPU'); } catch (e) { VA_PL = await mk('CPU'); }
  prog(1); return VA_PL;
}
async function vaCamera() {
  const v = $('#vaV'); if (!v || !VA) return;
  try {
    VA.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 } } });
  } catch (e) {
    const n = e && e.name; VA.err = n === 'NotAllowedError' || n === 'SecurityError' ? { t: 'Accès à la caméra refusé', d: 'Pour l’autoriser : Réglages du téléphone › Safari (ou ton navigateur) › Caméra › Autoriser, puis reviens ici. Tu peux aussi noter ta série à la main.', retry: `VA.step='cadrage';vaRender();vaCamera()` }
      : n === 'NotFoundError' || n === 'OverconstrainedError' ? { t: 'Aucune caméra trouvée', d: 'Cet appareil n’a pas de caméra utilisable.' } : n === 'NotReadableError' ? { t: 'Caméra déjà utilisée', d: 'Une autre appli utilise la caméra (appel vidéo, appareil photo…). Ferme-la, puis réessaie.', retry: `VA.step='cadrage';vaRender();vaCamera()` } : { t: 'La caméra n’a pas démarré', d: String(e && e.message || e).slice(0, 120) };
    VA.step = 'erreur'; return vaRender();
  }
  if (!VA) return vaStopStream();
  v.srcObject = VA.stream; try { await v.play(); } catch (e) {}
  VA.sm = vaSmoother(); VA.frameOkSince = 0; VA.firstOk = 0; VA.run = true; VA.every = 1; VA.n = 0; VA.dms = 0; VA.cnv = $('#vaC'); VA.cx = VA.cnv.getContext('2d');
  clearInterval(VA.lt); VA.lt = setInterval(() => { if (VA && VA.run) vaLight(); }, 1000);
  if (typeof awakeOn === 'function') awakeOn(); setTimeout(() => { if (VA && VA.step === 'cadrage') { VA.force = true; vaBar(); } }, 7000);
  document.addEventListener('visibilitychange', vaVis); window.addEventListener('resize', vaRot);
  vaLoop();
}
function vaVis() { if (document.hidden && VA && VA.step === 'direct' && !VA.paused) vaPause(true); }
function vaRot() { if (!VA || !VA.run) return; const land = innerWidth > innerHeight * 1.15 && matchMedia('(pointer:coarse)').matches; VA.land = land; if (land && VA.step === 'direct' && !VA.paused) vaPause(true); }
function vaStopStream() { if (VA && VA.stream) VA.stream.getTracks().forEach(t => t.stop()); if (VA) VA.stream = null; }
function vaStopAll() {
  if (!VA) return; VA.run = false; clearInterval(VA.lt); cancelAnimationFrame(VA.raf); try { if (VA.rec && VA.rec.state !== 'inactive') VA.rec.stop(); } catch (e) {} vaStopStream();
  document.removeEventListener('visibilitychange', vaVis); window.removeEventListener('resize', vaRot); if (typeof awakeOff === 'function') awakeOff(); try { speechSynthesis.cancel(); } catch (e) {}
}

// ---------- boucle : image → pose → mesures → machine à états ----------
function vaLoop() {
  if (!VA || !VA.run) return; VA.raf = requestAnimationFrame(vaLoop);
  const v = VA.video || (VA.video = $('#vaV')); if (!v || v.readyState < 2 || VA.paused || v.currentTime === VA.lastVT) return; VA.lastVT = v.currentTime;
  if (++VA.n % VA.every) return; // appareil lent : on analyse une image sur deux, l'affichage reste fluide
  const t = performance.now(); let r; try { r = VA_PL.detectForVideo(v, t); } catch (e) { return; }
  const ms = performance.now() - t; VA.dms = VA.dms * .9 + ms * .1; VA.every = VA.dms > 55 ? 3 : VA.dms > 34 ? 2 : 1;
  if (VA.dms > 180 && !VA.slowWarn && VA.n > 60) { VA.slowWarn = 1; toast('Ton téléphone analyse lentement : fais tes répétitions calmement, le comptage sera plus fiable', 4500); }
  vaOnPose(r, t, v.videoWidth, v.videoHeight);
}
function vaPick1(r, W, H) { // plusieurs personnes : on suit la plus grande, et on prévient
  const L = r.landmarks || []; if (!L.length) return { i: -1 }; if (L.length === 1) return { i: 0 };
  const size = P => { const ys = P.map(p => p.y), xs = P.map(p => p.x); return (Math.max(...ys) - Math.min(...ys)) * (Math.max(...xs) - Math.min(...xs)); };
  const s = L.map(size), i = s[0] >= s[1] ? 0 : 1; return { i, multi: Math.min(...s) > Math.max(...s) * .35 };
}
function vaOnPose(r, t, W, H) {
  const pk = vaPick1(r, W, H), F = VA.F; let lm2 = null, lm3 = null;
  if (pk.i >= 0) { lm2 = VA.sm(r.landmarks[pk.i].map(p => ({ x: p.x * W, y: p.y * H, z: 0, v: p.visibility ?? 1 })), t, 'a'); const w = r.worldLandmarks && r.worldLandmarks[pk.i]; if (w) lm3 = VA.sm(w.map(p => ({ x: p.x, y: p.y, z: p.z, v: p.visibility ?? 1 })), t, 'w'); }
  const chk = vaChecks(lm2, W, H, pk.multi), mz = lm2 && chk.ok ? vaMeasure(F, lm2, lm3) : { ok: false };
  vaDraw(lm2, W, H, chk.ok);
  if (VA.rec && VA.recT0 && lm2) vaKeep(t - VA.recT0, lm2, W, H);
  if (VA.step === 'cadrage') { const ok = chk.ok && mz.ok; if (ok && !VA.frameOkSince) VA.frameOkSince = t; if (!ok) VA.frameOkSince = 0; const was = VA.frameOk; VA.frameOk = ok && t - VA.frameOkSince > 900; vaMsg(chk.ok ? (mz.ok ? (VA.frameOk ? '✓ Cadrage bon : touche Démarrer' : 'Ne bouge plus…') : VA.F.consigne) : chk.msg, VA.frameOk ? 'ok' : ''); if (was !== VA.frameOk) vaBar(); vaGauge(mz); return; }
  if (VA.step === 'calib') return vaCalStep(mz, t, chk);
  if (VA.step !== 'direct') return;
  const ev = VA.E.step(chk.ok ? mz : { ok: false }, t); vaGauge(mz);
  ev.forEach(e => {
    if (e.k === 'perdu') { vaMsg('⏸ ' + (chk.msg || 'On ne te voit plus'), 'warn'); haptic(20); }
    else if (e.k === 'position') vaMsg('Mets-toi en position de pompe, de profil', 'warn');
    else if (e.k === 'pret') vaMsg('');
    else if (e.k === 'rep') { vaCountUi(); const c = VA.C.onRep(e.r); if (c) vaCue(c); haptic(e.r.valid ? 12 : [10, 60, 10]); }
  });
  if (VA.E.phase === 'perdu' && chk.msg) vaMsg('⏸ ' + chk.msg, 'warn');
}
// contrôles de cadrage : corps entier, distance, lumière, une seule personne, profil (pompes), portrait
function vaChecks(lm2, W, H, multi) {
  if (VA.land) return { ok: false, msg: 'Remets le téléphone debout (portrait)' };
  if (!lm2) return { ok: false, msg: 'On ne te voit pas : place-toi devant la caméra' };
  if (multi) return { ok: false, msg: 'Une seule personne dans le cadre' };
  const F = VA.F, sides = ['G', 'D'].filter(s => F.pts.every(k => lm2[VA_SIDES[s][k]].v >= .5));
  if (!sides.length) { const feet = [27, 28].every(i => lm2[i].v < .5), head = lm2[0].v < .5; return { ok: false, msg: F.vue === 'profil' ? 'Mets-toi de profil : on doit voir ' + (F.metric === 'coude' ? 'tes bras et ton corps' : 'tes épaules, hanches et genoux') : feet && F.metric === 'genou' ? 'On ne voit pas tes pieds : recule d’un pas' : head ? 'On ne voit pas ta tête : recule un peu' : F.metric === 'genou' ? 'Tout ton corps doit être visible' : 'On doit voir tes épaules, coudes et mains' }; }
  const S0 = VA_SIDES[sides[0]], pts = [lm2[0], ...F.pts.map(k => lm2[S0[k]])].filter(p => p && p.v >= .5);
  const ys = pts.map(p => p.y), xs = pts.map(p => p.x), span = Math.max((Math.max(...xs) - Math.min(...xs)) / W, (Math.max(...ys) - Math.min(...ys)) / H);
  if (pts.some(p => p.x < W * .02 || p.x > W * .98 || p.y < H * .015 || p.y > H * .99)) return { ok: false, msg: 'Tu sors du cadre : recule d’un pas' };
  if (span > .95) return { ok: false, msg: 'Trop près : recule d’un pas' };
  if (span < (F.metric === 'genou' || F.couche ? .32 : .2)) return { ok: false, msg: 'Trop loin : rapproche-toi un peu' };
  if (VA.dark) return { ok: false, msg: 'Trop sombre : allume la lumière ou tourne-toi vers elle' };
  return { ok: true };
}
// lumière : moyenne de luminosité d'une petite image, une fois par seconde
function vaLight() { const v = VA && VA.video; if (!v || !v.videoWidth) return; const c = VA.lc || (VA.lc = Object.assign(document.createElement('canvas'), { width: 24, height: 32 })), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(v, 0, 0, 24, 32); const d = x.getImageData(0, 0, 24, 32).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; VA.dark = s / (d.length / 4) < 42; }

// ---------- dessin : squelette sarcelle et doré, lisible sans cacher le corps ----------
function vaDraw(lm2, W, H, ok) {
  const c = VA.cnv, x = VA.cx; if (!c) return; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  x.clearRect(0, 0, W, H); if (!lm2 || S.vaSkel === false) return;
  const lw = Math.max(3, W / 120); x.lineCap = 'round'; x.lineWidth = lw; x.strokeStyle = ok ? 'rgba(45,212,191,.9)' : 'rgba(248,113,113,.85)';
  VA_BONES.forEach(([a, b]) => { const p = lm2[a], q = lm2[b]; if (p.v < .4 || q.v < .4) return; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); });
  x.fillStyle = '#f5c451'; [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach(i => { const p = lm2[i]; if (p.v < .4) return; x.beginPath(); x.arc(p.x, p.y, lw * 1.1, 0, 7); x.fill(); });
}
function vaMsg(t, k) { const e = $('#vaMsg'); if (!e) return; if (e.textContent !== t) e.textContent = t; e.className = 'vid-msg' + (t ? ' on' : '') + (k ? ' ' + k : ''); }
function vaGauge(mz) { const g = $('#vaGauge'); if (!g || !VA.F) return; const T = VA.E ? VA.E.T : { haut: (VA.cal || VA.F.seuils).haut || VA.F.seuils.haut, basCible: (VA.cal || {}).basCible || VA.F.seuils.basCible, basValide: (VA.cal || {}).basValide || VA.F.seuils.basValide };
  const p = mz && mz.ok ? vaClamp((T.haut - mz.m) / (T.haut - T.basCible), 0, 1.1) : 0, v = vaClamp((T.haut - T.basValide) / (T.haut - T.basCible), 0, 1);
  g.firstChild.style.height = Math.round(Math.min(1, p) * 100) + '%'; g.firstChild.className = p >= v ? 'ok' : ''; g.lastChild.style.bottom = Math.round(v * 100) + '%'; }
function vaCountUi() { const e = $('#vaCount'); if (!e || !VA.E) return; const R = VA.E.reps, v = R.filter(r => r.valid).length; e.innerHTML = `<b>${R.length}</b><small>${v} validée${v > 1 ? 's' : ''}${R.length - v ? ` · ${R.length - v} à revoir` : ''}</small>`; }
function vaCue(c) {
  const e = $('#vaCue'); if (!e) return; e.textContent = c.txt; e.className = 'vid-cue on' + (c.k === 'bien' ? ' good' : ''); clearTimeout(VA.cueT); VA.cueT = setTimeout(() => { if (e) e.className = 'vid-cue'; }, 2600);
  if (S.vaVoice !== false && c.voix && window.speechSynthesis) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(c.voix); u.lang = 'fr-FR'; u.rate = 1.05; speechSynthesis.speak(u); } catch (er) {} }
}

// ---------- calibration : position de départ 2 s, puis une répétition lente ----------
function vaStartSet(force) {
  if (!VA) return; if (!VA.frameOk && !force) return;
  if (!VA.cal && !VA.calSkipped) { VA.step = 'calib'; VA.ck = { ph: 'top', s: [], t0: 0, min: Infinity }; vaMsg(VA.F.calTop || 'Calibration : debout, immobile 2 secondes', ''); vaBar(); return; }
  vaGo();
}
function vaCalStep(mz, t, chk) {
  const k = VA.ck; if (!mz.ok) { vaMsg(chk.msg || 'On ne te voit plus', 'warn'); k.s = []; k.t0 = 0; return; }
  if (k.ph === 'top') {
    if (!k.t0) k.t0 = t; k.s.push(mz.m); const a = k.s.slice(-40); if (Math.max(...a) - Math.min(...a) > 12) { k.s = []; k.t0 = t; vaMsg('Ne bouge plus…', ''); return; }
    const left = Math.max(0, 2 - (t - k.t0) / 1000); vaMsg(`Calibration : ne bouge plus… ${left.toFixed(1)} s`, ''); if (left > 0) return;
    k.top = k.s.slice(); k.ph = 'rep'; vaMsg(VA.F.calRep || 'Maintenant : une répétition lente, aussi loin que tu peux sans douleur', ''); vaCue({ k: 'cal', txt: 'Une répétition lente', voix: 'Maintenant, une répétition lente.' }); return;
  }
  const topM = k.top[k.top.length >> 1]; k.min = Math.min(k.min, mz.m);
  const amp = Math.min(30, VA.F.seuils.haut - VA.F.seuils.basValide); if (k.min < topM - amp && mz.m > topM - Math.min(12, amp * .6)) { // descendu puis remonté : calibration finie
    VA.cal = vaCalib(VA.F, k.top, k.min); S.vaCal = S.vaCal || {}; S.vaCal[VA.fk] = Object.assign({ date: today() }, VA.cal); save();
    vaCue({ k: 'cal', txt: '✓ Calibré à ta mobilité', voix: 'Calibration faite. À toi.' }); setTimeout(() => VA && vaGo(), 900);
  }
}
function vaCalSkip() { if (!VA) return; VA.calSkipped = true; VA.cal = null; vaGo(); }

// ---------- direct : série en cours ----------
function vaGo() {
  if (!VA) return; VA.step = 'direct'; VA.E = vaEngine(VA.F, VA.cal); VA.C = vaCoach(VA.F); VA.paused = false; VA.tl = []; VA.setT0 = Date.now();
  vaMsg(VA.F.depart || 'Debout, prêt : c’est parti', ''); vaCountUi(); vaBar();
  if (S.vaRec !== false && window.MediaRecorder && VA.stream) {
    const mt = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m));
    try { VA.chunks = []; VA.rec = new MediaRecorder(VA.stream, Object.assign({ videoBitsPerSecond: 1200000 }, mt ? { mimeType: mt } : {})); VA.rec.ondataavailable = e => { if (e.data && e.data.size) VA.chunks.push(e.data); }; VA.rec.onstart = () => { VA.recT0 = performance.now(); }; VA.rec.start(1000); } catch (e) { VA.rec = null; }
  }
  if (S.vaVoice !== false) vaCue({ k: 'go', txt: 'C’est parti', voix: 'C’est parti.' });
}
// points gardés pour revoir la vidéo avec le squelette (12 points, ~12 images/s, arrondis) — restent sur le téléphone
function vaKeep(tr, lm2, W, H) { if (!VA.tl || (VA.tl.length && tr - VA.tl[VA.tl.length - 1][0] < 80)) return; VA.tl.push([Math.round(tr), ...[11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].flatMap(i => lm2[i].v < .4 ? [-1, -1] : [Math.round(lm2[i].x / W * 1000), Math.round(lm2[i].y / H * 1000)])]); }
function vaPause(auto) {
  if (!VA || VA.step !== 'direct') return; VA.paused = !VA.paused || auto === true;
  try { if (VA.rec) VA.paused ? VA.rec.pause() : VA.rec.resume(); } catch (e) {}
  if (VA.paused) { VA.E.cur = null; VA.E.phase = 'attente'; vaMsg(VA.land ? 'Remets le téléphone debout, puis touche Reprendre' : '⏸ En pause', 'warn'); } else vaMsg('');
  vaBar();
}
async function vaAskQuit() {
  if (!VA) return; if (VA.step !== 'direct' || !VA.E.reps.length) return vaClose();
  if (await ask('Abandonner cette série ?\n\nLes répétitions comptées ne seront pas enregistrées.', { ok: 'Abandonner', no: 'Continuer' })) vaClose();
}
async function vaEndSet() {
  if (!VA || VA.step !== 'direct') return; const reps = VA.E.reps.slice(), F = VA.F, sum = vaSummary(F, reps, VA.cal);
  VA.run = false; cancelAnimationFrame(VA.raf);
  const blob = await new Promise(res => { if (!VA.rec || VA.rec.state === 'inactive') return res(null); VA.rec.onstop = () => res(VA.chunks.length ? new Blob(VA.chunks, { type: VA.rec.mimeType || 'video/mp4' }) : null); try { VA.rec.stop(); } catch (e) { res(null); } });
  vaStopStream(); if (typeof awakeOff === 'function') awakeOff();
  const ser = { fk: VA.fk, reps: reps.map(r => ({ t0: Math.round(r.t0 - (VA.recT0 || r.t0)), t1: Math.round(r.t1 - (VA.recT0 || r.t0)), valid: r.valid, f: r.f, score: r.score, min: r.min })), sum, n: sum.valid, dur: Math.round((Date.now() - VA.setT0) / 1000) };
  if (blob && reps.length) ser.vid = await vaSaveVideo(blob, ser, VA.tl);
  VA.series.push(ser); VA.step = 'bilan'; VA.rec = null; VA.recT0 = 0; vaRender();
}

// ---------- bilan de série ----------
function vaBilanHtml() {
  const d = $('#vid'), ser = VA.series[VA.series.length - 1], B = ser.sum, F = VA.F;
  const why = Object.keys(B.fautes || {}).filter(k => k !== 'amplitude');
  d.innerHTML = `<div class="vid-h"><span style="width:40px"></span><b>Bilan de la série ${VA.series.length}</b><span style="width:40px"></span></div><div class="vid-b">
    ${B.n ? `<div class="vid-sum"><div><b>${B.n}</b><small>répétition${B.n > 1 ? 's' : ''} comptée${B.n > 1 ? 's' : ''}</small></div><div><b>${B.valid}</b><small>validée${B.valid > 1 ? 's' : ''}</small></div><div><b>${B.score}</b><small>score /100</small></div></div>
    ${B.nonValid ? `<p class="small" style="margin:8px 2px">${B.nonValid} non validée${B.nonValid > 1 ? 's' : ''} : amplitude insuffisante.</p>` : ''}
    <div class="card"><div class="small" style="line-height:1.6">Amplitude moyenne : <b>${B.ampl} %</b> de la cible<br>Rythme : <b>${String(B.d1).replace('.', ',')} s</b> en descente, <b>${String(B.d2).replace('.', ',')} s</b> en montée${why.length ? `<br>À surveiller : ${why.map(k => vaFauteTxt(F, k).split(/[,:]/)[0].toLowerCase()).join(', ')}` : ''}</div></div>
    ${B.fort ? `<div class="card"><b>✓ Point fort</b><p class="mu small" style="margin:4px 0 0">${B.fort}</p></div>` : ''}
    <div class="card"><b>➜ Pour la prochaine série</b><p class="mu small" style="margin:4px 0 0;line-height:1.5">${esc(B.prochaine)}</p></div>
    ${B.calibre ? '' : `<p class="mu tiny" style="margin:6px 2px">Sans calibration : seuils prudents par défaut.</p>`}`
    : `<div class="card"><b>Aucune répétition comptée</b><p class="mu small" style="margin:6px 0 0;line-height:1.5">Vérifie le placement : ${esc(F.consigne)}</p></div>`}
    <label class="f" style="margin-top:10px">Répétitions à enregistrer (corrige si besoin)<div class="row" style="gap:10px"><button class="btn" onclick="vaAdj(-1)" aria-label="Une répétition de moins">−</button><input class="in" id="vaN" inputmode="numeric" value="${ser.n}" style="text-align:center;font-size:22px;font-weight:800" onchange="vaAdj(0)"><button class="btn" onclick="vaAdj(1)" aria-label="Une répétition de plus">+</button></div></label>
    ${ser.vid ? `<button class="btn w" style="margin-top:4px" onclick="vaReplay('${ser.vid}')">▶ Revoir la vidéo de ma série</button>` : ''}
    <div class="grid2" style="margin-top:10px"><button class="btn" onclick="vaNext()">Série suivante</button><button class="btn pri" onclick="vaSave()">Terminer et enregistrer</button></div>
    <button class="btn ghost w" style="margin-top:8px" onclick="vaDrop()">Ne pas enregistrer</button></div>`;
}
function vaAdj(d) { const e = $('#vaN'), ser = VA.series[VA.series.length - 1]; let n = Math.round(+String(e.value).replace(',', '.') || 0) + d; n = vaClamp(n, 0, 200); e.value = n; ser.n = n; ser.edited = n !== ser.sum.valid; }
function vaNext() { if (!VA) return; VA.step = 'cadrage'; VA.frameOk = false; VA.force = false; VA.calSkipped = true; const d = $('#vid'); if (d) d.innerHTML = ''; vaRender(); vaCamera(); }
async function vaDrop() { if (await ask('Ne pas enregistrer ?\n\nLes séries de cette analyse ne seront pas ajoutées à ton historique. Les vidéos restent dans « Revoir mes séries filmées ».', { ok: 'Ne pas enregistrer', no: 'Retour' })) vaClose(); }
// enregistrement dans l'historique : une séance normale (même format que les autres), avec le résumé d'analyse
function vaSave() {
  if (!VA) return; const S0 = VA.series.filter(s => s.n > 0); if (!S0.length) { toast('Aucune répétition à enregistrer'); return; }
  const byMv = {}; S0.forEach(s => { const F = VA_FICHES[s.fk], mv = mvById(F.mv) ? F.mv : F.mvAlt; (byMv[mv] = byMv[mv] || []).push(s); });
  const sec = Math.max(1, Math.round((Date.now() - VA.t0) / 1000));
  const sess = { id: uid(), date: today(), sport: 'muscu', nom: 'Analyse vidéo · ' + [...new Set(S0.map(s => VA_FICHES[s.fk].nom))].join(', '), dur: Math.max(1, Math.round(sec / 60)), sec,
    items: Object.entries(byMv).map(([mv, L]) => ({ mv, rest: 90, sets: L.map(s => ({ reps: s.n, done: true, va: { valid: s.sum.valid, compt: s.sum.n, score: s.sum.score, ampl: s.sum.ampl, corr: !!s.edited } })) })),
    va: { series: S0.map(s => ({ fk: s.fk, n: s.sum.n, valid: s.sum.valid, score: s.sum.score, ampl: s.sum.ampl, vid: s.vid || null })) }, notes: 'Analysée avec la caméra' };
  S.sessions.push(sess); save(); vaClose(); toast(`✅ ${S0.reduce((a, s) => a + s.n, 0)} répétitions enregistrées dans ton historique`, 3200);
}
// saisie à la main (caméra refusée ou indisponible) : jamais de cul-de-sac
function vaManual() {
  const F = VA && VA.F || VA_FICHES.squat, mv = mvById(F.mv) ? F.mv : F.mvAlt; vaClose();
  sheet(`<h2>Noter ma série</h2><p class="mu small">${esc(F.nom)}</p><label class="f">Répétitions<input class="in" id="vmN" inputmode="numeric" value="10"></label>
    <div class="grid2"><button class="btn ghost" onclick="closeSheet()">Annuler</button><button class="btn pri" onclick="const n=Math.round(+$('#vmN').value||0);if(n<1)return toast('Indique au moins 1 répétition');S.sessions.push({id:uid(),date:today(),sport:'muscu',nom:'${esc(F.nom)}',dur:2,items:[{mv:'${mv}',rest:90,sets:[{reps:n,done:true}]}]});save();closeSheet();render();toast('✅ Série enregistrée')">Enregistrer</button></div>`);
}

// ---------- vidéos de séries : enregistrées sur le téléphone, revues avec le squelette ----------
async function vaSaveVideo(blob, ser, tl) {
  const F = VA_FICHES[ser.fk], v = { id: uid(), mv: mvById(F.mv) ? F.mv : F.mvAlt, date: today(), key: 'vid_' + uid(), mb: Math.round(blob.size / 1e5) / 10, va: { fk: ser.fk, n: ser.sum.n, valid: ser.sum.valid, score: ser.sum.score, reps: ser.reps, dur: ser.dur } };
  try { await idbPut(v.key, blob); await idbPut(v.key + '_p', JSON.stringify(tl || [])); } catch (e) { toast('Mémoire pleine : la vidéo n’a pas été gardée'); return null; }
  S.videos = S.videos || []; S.videos.push(v);
  const mine = S.videos.filter(x => x.va); while (mine.length > VA_KEEP) { const o = mine.shift(); delPhoto(o.key); delPhoto(o.key + '_p'); S.videos = S.videos.filter(x => x !== o); }
  save(); return v.id;
}
function vaVideos() {
  const V = (S.videos || []).filter(x => x.va).slice().reverse();
  sheet(`<h2>Mes séries filmées</h2><p class="mu small">Gardées sur ton téléphone (les ${VA_KEEP} dernières).</p>${V.length ? V.map(v => `<button class="li" onclick="vaReplay('${v.id}')"><span class="t"><b>${esc(VA_FICHES[v.va.fk] ? VA_FICHES[v.va.fk].nom : mvName({ mv: v.mv }))} · ${v.va.n} rép.</b><small>${fmtDate(v.date, { day: 'numeric', month: 'long' })} · score ${v.va.score} · ${String(v.mb).replace('.', ',')} Mo</small></span>${ic('play')}</button>`).join('') : '<div class="empty">Aucune série filmée pour l’instant.</div>'}`);
}
async function vaReplay(id) {
  const v = (S.videos || []).find(x => x.id === id); if (!v) return toast('Vidéo introuvable');
  const b = await idbGet(v.key); if (!b) return toast('Vidéo introuvable sur ce téléphone'); let tl = []; try { tl = JSON.parse(await idbGet(v.key + '_p') || '[]'); } catch (e) {}
  const u = URL.createObjectURL(b), R = v.va.reps || [], FV = VA_FICHES[v.va.fk] || VA_FICHES.squat;
  let d = $('#vrp'); if (!d) { d = document.createElement('div'); d.id = 'vrp'; d.className = 'vid'; d.setAttribute('role', 'dialog'); document.body.appendChild(d); }
  d.innerHTML = `<div class="vid-h"><button class="btn sm ghost" onclick="vaReplayClose()" aria-label="Fermer">${ic('x')}</button><b>Revoir ma série</b><button class="btn sm ghost" id="vrSp" onclick="vaSpeed()">×1</button></div>
    <div class="vid-replay"><video id="vrV" src="${u}" playsinline controls preload="auto"></video><canvas id="vrC"></canvas></div>
    <div class="vid-b" style="padding-top:8px"><div class="mu small">${esc((VA_FICHES[v.va.fk] || {}).nom || '')} · ${v.va.n} répétition${v.va.n > 1 ? 's' : ''} comptée${v.va.n > 1 ? 's' : ''}, ${v.va.valid} validée${v.va.valid > 1 ? 's' : ''} · score ${v.va.score}</div>
    <div class="vid-reps">${R.map((r, i) => `<button class="chip ${r.valid && !r.f.length ? 'on' : ''}" onclick="vaSeek(${Math.max(0, r.t0 - 300)})" aria-label="Aller à la répétition ${i + 1}">${i + 1}${r.valid ? (r.f.length ? ' ⚠️' : ' ✓') : ' ✗'}</button>`).join('')}</div>
    ${R.some(r => r.f.length) ? `<div class="card small" style="line-height:1.55">${R.map((r, i) => r.f.length ? `<div><b>Rép. ${i + 1}</b> : ${r.f.map(k => vaFauteTxt(FV, k).split(/[,:]/)[0]).join(' · ')}</div>` : '').join('')}</div>` : ''}
    <div class="grid2" style="margin-top:8px"><button class="btn ghost" onclick="vaVidDel('${v.id}')">Supprimer la vidéo</button><button class="btn" onclick="vaReplayClose()">Fermer</button></div></div>`;
  const vid = $('#vrV'), c = $('#vrC'), x = c.getContext('2d'); VA_RP = { u, tl, vid };
  const draw = () => { if (!VA_RP) return; const W = vid.videoWidth, H = vid.videoHeight; if (W && (c.width !== W || c.height !== H)) { c.width = W; c.height = H; }
    x.clearRect(0, 0, c.width, c.height); const t = vid.currentTime * 1000; let lo = 0, hi = tl.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (tl[m][0] <= t) lo = m; else hi = m - 1; }
    const f = tl[lo]; if (f && Math.abs(f[0] - t) < 300 && S.vaSkel !== false) { const P = {}; [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach((k, i) => { const a = f[1 + i * 2], b2 = f[2 + i * 2]; if (a >= 0) P[k] = { x: a / 1000 * W, y: b2 / 1000 * H }; });
      const r = R.find(rr => t >= rr.t0 && t <= rr.t1), col = r ? (r.valid && !r.f.length ? 'rgba(45,212,191,.95)' : 'rgba(251,191,36,.95)') : 'rgba(45,212,191,.7)'; x.lineWidth = Math.max(3, W / 110); x.lineCap = 'round'; x.strokeStyle = col;
      VA_BONES.forEach(([a, b2]) => { if (P[a] && P[b2]) { x.beginPath(); x.moveTo(P[a].x, P[a].y); x.lineTo(P[b2].x, P[b2].y); x.stroke(); } }); x.fillStyle = '#f5c451'; Object.values(P).forEach(p => { x.beginPath(); x.arc(p.x, p.y, x.lineWidth * 1.1, 0, 7); x.fill(); }); }
    VA_RP.raf = requestAnimationFrame(draw); };
  draw();
}
let VA_RP = null;
function vaSeek(ms) { const v = $('#vrV'); if (v) { v.currentTime = ms / 1000; v.play().catch(() => {}); } }
function vaSpeed() { const v = $('#vrV'), b = $('#vrSp'); if (!v) return; v.playbackRate = v.playbackRate === 1 ? .5 : 1; b.textContent = '×' + String(v.playbackRate).replace('.', ','); }
function vaReplayClose() { if (VA_RP) { cancelAnimationFrame(VA_RP.raf); URL.revokeObjectURL(VA_RP.u); } VA_RP = null; const d = $('#vrp'); if (d) d.remove(); }
async function vaVidDel(id) { if (!(await ask('Supprimer cette vidéo ?\n\nElle sera effacée de ton téléphone. Le résumé reste dans ton historique.', { ok: 'Supprimer' }))) return; const v = (S.videos || []).find(x => x.id === id); if (v) { delPhoto(v.key); delPhoto(v.key + '_p'); S.videos = S.videos.filter(x => x !== v); save(); } vaReplayClose(); toast('Vidéo supprimée'); }

// ---------- réglages (Profil) et licences ----------
function vaSettingsHtml() {
  return `<h3 class="sec">Analyse vidéo <span class="pill">bêta</span></h3><div class="card">
    <label class="row tgl"><span style="flex:1">Conseils à la voix</span><input type="checkbox" ${S.vaVoice !== false ? 'checked' : ''} onchange="S.vaVoice=this.checked;save()"></label>
    <label class="row tgl"><span style="flex:1">Afficher le squelette</span><input type="checkbox" ${S.vaSkel !== false ? 'checked' : ''} onchange="S.vaSkel=this.checked;save()"></label>
    <label class="row tgl"><span style="flex:1">Garder la vidéo de la série <small class="mu">(sur ton téléphone, pour la revoir)</small></span><input type="checkbox" ${S.vaRec !== false ? 'checked' : ''} onchange="S.vaRec=this.checked;save()"></label>
    <div class="grid2" style="margin-top:6px"><button class="btn sm" onclick="vaVideos()">Mes séries filmées</button><button class="btn sm" onclick="S.vaCal={};save();toast('Calibrations effacées : elles se referont à la prochaine série')">Refaire les calibrations</button></div>
    <button class="btn sm ghost w" style="margin-top:6px" onclick="vaLicences()">Licences</button></div>`;
}
function vaLicences() {
  sheet(`<h2>Licences</h2><p class="small" style="line-height:1.55"><b>MediaPipe Tasks Vision 0.10.35</b> et le modèle <b>Pose Landmarker (lite)</b> — © Google LLC, sous licence Apache 2.0. Utilisés sans modification, hébergés par Bogatyr ; l’analyse se fait sur ton téléphone.</p>
    <p class="small" style="line-height:1.55">Polices <b>Russo One</b>, <b>Oswald</b>, <b>Ruslan Display</b>, <b>Noto Emoji</b> : SIL Open Font License 1.1.</p>
    <p class="small" style="line-height:1.55">Les fiches d’exercices, le moteur de comptage, les conseils et l’interface sont créés par Bogatyr.</p>
    <a class="btn w" href="mp/LICENSE-mediapipe.txt" target="_blank" rel="noopener">Lire la licence Apache 2.0</a>`);
}
