/* v16.0 — Analyse vidéo du mouvement : écrans (entrée, choix, chargement, caméra, cadrage, calibration, direct, bilan, revoir la vidéo).
   Le moteur de pose (MediaPipe 0.10.35, Apache 2.0) est auto-hébergé dans /mp/ et téléchargé seulement à la première utilisation.
   La vidéo de la série est enregistrée SUR LE TÉLÉPHONE (IndexedDB) pour la revoir avec le squelette ; jamais envoyée. */

const VA_MP = 'mp/0.10.35/', VA_MODELS = { precis: ['mp/pose_landmarker_full.task', 9398198], rapide: ['mp/pose_landmarker_lite.task', 5777746] };
// v17.5 : modèle « précis » par défaut (suivi du corps plus juste), « rapide » pour les téléphones anciens
const vaModel = () => VA_MODELS[S.vaModel === 'rapide' ? 'rapide' : 'precis'];
const vaFiles = () => [[VA_MP + 'vision_wasm_internal.wasm', 11153617], vaModel(), [VA_MP + 'vision_wasm_internal.js', 322044], [VA_MP + 'vision_bundle.mjs', 136993]];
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
        <li>La première fois, Bogatyr télécharge le moteur d’analyse (environ 21 Mo). Ensuite, ça marche hors ligne.</li></ul></div>
      <div class="card"><b>À savoir</b><p class="mu small" style="margin:6px 0 0;line-height:1.5">C’est une aide au mouvement, pas un avis médical : les angles mesurés par la caméra sont approximatifs. Si tu as mal, arrête la série. Fonction en <b>bêta</b> : le comptage est encore en cours de validation.</p></div>
      <button class="btn pri w big" onclick="S.vaInfo=1;save();if(VA.after)vaPick(VA.after);else{VA.step='choix';vaRender()}">J’ai compris</button></div>`;
    return;
  }
  if (s === 'choix') {
    const Z = careZones(), deb = (S.profile || {}).start === 'debut', recoSq = Z.genou >= 2 || deb ? 'squatchaise' : 'squat', recoPo = Z.poignet >= 2 || Z.epaule >= 2 || deb ? 'pompegenoux' : 'pompe';
    const card = k => { const F = VA_FICHES[k], cal = vaCalOf(k), strict = Object.keys(F.zones || {}).some(z => Z[z] >= 3 && F.zones[z].variante);
      return `<button class="li vid-ex" onclick="vaPick('${k}')" ${strict ? 'aria-describedby="vz"' : ''}><span class="t"><b>${F.nom}${k === recoSq || k === recoPo ? ' <span class="pill">Conseillé pour toi</span>' : F.essai ? ' <span class="pill">à l’essai</span>' : ''}</b><small>${F.place}${cal ? ' · calibré' : ''}${strict ? ' · ⚠️ zone à protéger' : ''}</small></span>${ic('right')}</button>`; };
    const cats = ['Jambes', 'Haut du corps', 'Abdos', 'Cardio'];
    d.innerHTML = `${head('Choisis ton exercice')}<div class="vid-b">${cats.map(c => { const K = Object.keys(VA_FICHES).filter(k => VA_FICHES[k].cat === c); return K.length ? `<h3 class="sec" style="margin:14px 2px 8px">${c}</h3>${K.map(card).join('')}` : ''; }).join('')}
      ${Object.keys(Z).length ? `<p class="mu small" id="vz" style="line-height:1.5">Tu as indiqué une zone sensible : choisis la variante la plus douce, et arrête au moindre doute. En rééducation, demande d’abord l’accord de ton kiné.</p>` : ''}
      <button class="btn ghost w" onclick="vaVideos()">Revoir mes séries filmées</button></div>`;
    const vb = d.querySelector('.vid-b'); vb.insertAdjacentHTML('afterbegin', `<div class="seg" style="margin-bottom:6px"><button class="${VA.imp ? '' : 'on'}" aria-pressed="${!VA.imp}" onclick="VA.imp=0;vaRender()">Filmer</button><button class="${VA.imp ? 'on' : ''}" aria-pressed="${!!VA.imp}" onclick="VA.imp=1;vaRender()">Vidéo de ma galerie</button></div>${VA.imp ? `<p class="mu small" style="margin:6px 2px;line-height:1.5">Choisis l’exercice, puis ta vidéo : une seule série, ${VA_IMAX} s maximum. Elle reste sur ton téléphone.</p>` : ''}`);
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
  if (s === 'import') {
    d.innerHTML = `${head(VA.F.nom, "VA.impStop=1;VA.step='choix';vaRender()")}<div class="vid-b" style="text-align:center"><div id="vaImp"><p style="font-size:17px;line-height:1.45">Choisis la vidéo de ta série.</p><p class="mu small" style="line-height:1.5">Ton corps entier visible, téléphone posé et droit, à 2 m environ.${VA.F.sol ? ' Pour cet exercice : filmée de côté.' : ' De face, de biais ou de profil.'}</p><label class="btn pri w big" style="margin-top:10px">Choisir une vidéo<input type="file" accept="video/*" onchange="vaImport(this.files[0])" hidden></label></div></div>`;
    return;
  }
  if (s === 'bilan') return vaBilanHtml();
  // écrans caméra : cadrage, calibration, direct
  if (!$('#vaStage')) {
    d.innerHTML = `<div class="vid-stage" id="vaStage"><video id="vaV" playsinline muted autoplay></video><canvas id="vaC"></canvas></div>
      <div class="vid-top"><button class="btn sm vid-op" onclick="vaAskQuit()" aria-label="Abandonner">${ic('x')}</button><div class="vid-msg" id="vaMsg" role="status" aria-live="polite"></div></div>
      <div class="vid-hud" id="vaHud" aria-hidden="true"></div>
      <div class="vid-gauge" id="vaGauge" aria-hidden="true"><b></b><i></i></div>
      <div class="vid-halo" id="vaHalo" aria-hidden="true"></div>
      <div class="vid-count" id="vaCount" aria-live="polite"></div>
      <div class="vid-dots" id="vaDots" aria-hidden="true"></div>
      <div class="vid-cue" id="vaCue" role="status" aria-live="assertive"></div>
      <div class="vid-bar" id="vaBar"></div>`;
  }
  vaBar();
}
function vaBar() {
  const b = $('#vaBar'); if (!b || !VA) return; const s = VA.step;
  if (s === 'cadrage') b.innerHTML = `${vaCamHtml()}<button class="btn vid-op" onclick="VA.step='choix';vaStopAll();vaRender()">Retour</button><button class="btn pri" id="vaGo" onclick="vaArm()">${VA.armed ? '⏳ En attente…' : 'Démarrer'}</button>${VA.force && !VA.frameOk ? `<button class="btn ghost vid-op w" style="grid-column:1/-1" onclick="vaStartSet(true)">Démarrer sans attendre le cadrage</button>` : ''}`;
  else if (s === 'calib') b.innerHTML = `<button class="btn vid-op" onclick="vaCalSkip()">Passer la calibration</button><span></span>`;
  else if (s === 'direct') b.innerHTML = `<button class="btn vid-op" onclick="vaPause()">${VA.paused ? '▶ Reprendre' : '⏸ Pause'}</button><button class="btn pri" onclick="vaEndSet()">Terminer la série</button>`;
}

// v29.0 : les angles sont mesurés autrement, une calibration plus ancienne ne vaut plus
const vaCalOf = k => { const c = (S.vaCal || {})[k]; return c && c.v === 2 ? c : null; };
const vaVueTxt = v => ({ face: 'Vu de face', biais: 'Vu de biais', profil: 'Vu de profil' }[v] || 'Cadrage bon');

// ---------- choix de l'exercice → chargement → caméra ----------
async function vaPick(fk) {
  VA.fk = fk; VA.F = VA_FICHES[fk]; VA.cal = vaCalOf(fk);
  const F = VA.F, Z = careZones(), z = Object.keys(F.zones).find(k => Z[k] >= 2);
  if (z && F.zones[z].variante && F.zones[z].variante !== fk && Z[z] >= 3 && !(await ask(`${ZONES[z] || z} : zone à protéger\n\nLa variante « ${VA_FICHES[F.zones[z].variante].nom} » est plus douce. Continuer quand même avec « ${F.nom} » ?`, { ok: 'Continuer', no: 'Choisir la variante' }))) return vaPick(F.zones[z].variante);
  if (!VA) return; VA.step = 'charge'; VA.prog = 0; vaRender();
  try { await vaLoad(p => { if (!VA) return; VA.prog = p; const e = $('#vaProg'), t = $('#vaProgT'); if (e) e.style.width = Math.round(p * 100) + '%'; if (t) t.textContent = Math.round(p * 100) + ' %'; }); }
  catch (e) { if (!VA) return; VA.err = navigator.onLine === false ? { t: 'Pas de connexion', d: 'La première fois, il faut Internet pour télécharger le moteur d’analyse (environ 21 Mo). Ensuite, ça marche hors ligne.', retry: `vaPick('${fk}')` } : { t: 'Le moteur d’analyse n’a pas pu démarrer', d: 'Ton téléphone n’a pas réussi à le charger (' + String(e && e.message || e).slice(0, 80) + '). Réessaie, ou note ta série à la main.', retry: `vaPick('${fk}')` }; VA.step = 'erreur'; return vaRender(); }
  if (!VA) return; if (VA.imp) { VA.step = 'import'; return vaRender(); } VA.step = 'cadrage'; vaRender(); vaCamera();
}
// téléchargement avec progression (remplit le cache hors ligne), puis démarrage du modèle sur le téléphone
async function vaLoad(prog) {
  const M = vaModel()[0]; if (VA_PL && VA_PL.m === M) return VA_PL; if (VA_PL) { try { VA_PL.close(); } catch (e) {} VA_PL = null; }
  const FL = vaFiles(), tot = FL.reduce((a, f) => a + f[1], 0); let got = 0;
  for (const [u, sz] of FL) {
    const r = await fetch(u, { cache: 'force-cache' }); if (!r.ok) throw new Error('fichier ' + u.split('/').pop() + ' introuvable');
    if (r.body && r.body.getReader) { const rd = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; prog(Math.min(.97, (got + n) / tot)); } got += sz; } else { await r.arrayBuffer(); got += sz; prog(got / tot); }
  }
  VA_LIB = VA_LIB || await import(new URL(VA_MP + 'vision_bundle.mjs', location.href).href);
  const fs = await VA_LIB.FilesetResolver.forVisionTasks(new URL(VA_MP.replace(/\/$/, ''), location.href).href);
  const mk = del => VA_LIB.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: new URL(M, location.href).href, delegate: del }, runningMode: 'VIDEO', numPoses: 2, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5 });
  try { VA_PL = await mk('GPU'); } catch (e) { VA_PL = await mk('CPU'); }
  VA_PL.m = M; prog(1); return VA_PL;
}
// ---------- caméra avant ou arrière, et zoom ----------
// 0,5× = objectif très large (matériel) ; au-dessus de 1× = recadrage : l’analyse lit la partie agrandie, les points sont remis dans l’image entière
// S.vaCam = { d: 1 si caméra arrière, z }
const vaCam = () => { const c = S.vaCam || {}; return { d: c.d ? 1 : 0, z: [.5, 1, 1.5, 2].includes(c.z) ? c.z : 1 }; };
const vaZ = () => Math.max(1, vaCam().z);
function vaLens() { const c = vaCam(); return c.d && c.z < 1 && VA.ultra ? { deviceId: { exact: VA.ultra } } : { facingMode: c.d ? 'environment' : 'user' }; }
// ce que cet appareil sait faire : zoom réglable vers le large, ou objectif très large séparé (connu une fois la caméra autorisée)
async function vaLensOk(st) {
  const t = st.getVideoTracks()[0], c = vaCam(); VA.dos = !!c.d; let cap = {}; try { cap = t.getCapabilities ? t.getCapabilities() : {}; } catch (e) { /* navigateur ancien */ }
  const hz = cap.zoom && cap.zoom.min < 1 ? cap.zoom.min : 0; if (!VA.ultra && !hz) try { const u = (await navigator.mediaDevices.enumerateDevices()).find(x => x.kind === 'videoinput' && /ultra/i.test(x.label)); if (u) VA.ultra = u.deviceId; } catch (e) { /* liste refusée */ }
  if (!VA) return; VA.large = VA.ultra ? 2 : hz ? 1 : 0; if (hz) try { await t.applyConstraints({ advanced: [{ zoom: c.z < 1 ? Math.max(hz, .5) : 1 }] }); } catch (e) { /* zoom refusé : image normale */ }
  if (c.z < 1 && !VA.large) S.vaCam = { d: c.d, z: 1 };
}
function vaZoomCss() { const e = $('#vaStage'); if (!e) return; e.classList.toggle('dos', !!VA.dos); e.style.setProperty('--vz', vaZ()); }
function vaCamSet(d, z) {
  const c = vaCam(), n = { d: d ?? c.d, z: z ?? c.z }; if (n.z < 1 && VA.large === 2) n.d = d === 0 ? 0 : 1; if (n.z < 1 && !n.d && VA.large === 2) n.z = 1; if (n.d === c.d && n.z === c.z) return;
  S.vaCam = n; save(); haptic(8); VA.frameOk = false; VA.frameOkSince = 0; vaMsg('');
  if (n.d !== c.d || n.z < 1 || c.z < 1) { VA.run = false; cancelAnimationFrame(VA.raf); vaStopStream(); vaBar(); return vaCamera(); }
  VA.sm = vaSmoother(); VA.body = vaBody(); vaZoomCss(); vaBar();
}
const vaCamHtml = () => { const c = vaCam(); return `<div class="vid-cam" role="group" aria-label="Caméra et zoom"><button class="btn sm vid-op" onclick="vaCamSet(${c.d ? 0 : 1})" aria-label="Caméra ${c.d ? 'arrière' : 'avant'}, changer">${c.d ? 'Arrière' : 'Avant'} ⇄</button>${(VA.large ? [.5] : []).concat([1, 1.5, 2]).map(z => `<button class="btn sm vid-op ${c.z === z ? 'on' : ''}" aria-pressed="${c.z === z}" aria-label="Zoom ${fr(z, z % 1 ? 1 : 0)}" onclick="vaCamSet(null,${z})">${fr(z, z % 1 ? 1 : 0)}×</button>`).join('')}</div>`; };
async function vaCamera() {
  const v = $('#vaV'); if (!v || !VA) return;
  try {
    const st0 = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...vaLens(), width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 } } }); if (!VA) { st0.getTracks().forEach(t => t.stop()); return; } VA.stream = st0; await vaLensOk(st0);
  } catch (e) {
    const n = e && e.name; VA.err = n === 'NotAllowedError' || n === 'SecurityError' ? { t: 'Accès à la caméra refusé', d: 'Pour l’autoriser : Réglages du téléphone › Safari (ou ton navigateur) › Caméra › Autoriser, puis reviens ici. Tu peux aussi noter ta série à la main.', retry: `VA.step='cadrage';vaRender();vaCamera()` }
      : n === 'NotFoundError' || n === 'OverconstrainedError' ? { t: 'Aucune caméra trouvée', d: 'Cet appareil n’a pas de caméra utilisable.' } : n === 'NotReadableError' ? { t: 'Caméra déjà utilisée', d: 'Une autre appli utilise la caméra (appel vidéo, appareil photo…). Ferme-la, puis réessaie.', retry: `VA.step='cadrage';vaRender();vaCamera()` } : { t: 'La caméra n’a pas démarré', d: String(e && e.message || e).slice(0, 120) };
    VA.step = 'erreur'; return vaRender();
  }
  if (!VA || !$('#vaC') || !v.isConnected) { try { (VA && VA.stream || { getTracks: () => [] }).getTracks().forEach(t => t.stop()); } catch (e) {} return; } // fermé pendant l'ouverture de la caméra : on coupe le flux
  vaZoomCss(); vaBar(); VA.video = v; VA.lastVT = null; // nouvelle balise vidéo à chaque série
  v.srcObject = VA.stream; try { await v.play(); } catch (e) {}
  VA.sm = vaSmoother(); VA.body = vaBody(); VA.pc = null; VA.frameOkSince = 0; VA.firstOk = 0; VA.run = true; VA.every = 1; VA.n = 0; VA.dms = 0; VA.cnv = $('#vaC'); VA.cx = VA.cnv.getContext('2d');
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
  document.removeEventListener('visibilitychange', vaVis); window.removeEventListener('resize', vaRot); if (typeof awakeOff === 'function') awakeOff(); voixStop();
}

// ---------- boucle : image → pose → mesures → machine à états ----------
function vaLoop() {
  if (!VA || !VA.run) return; VA.raf = requestAnimationFrame(vaLoop);
  const v = VA.video || (VA.video = $('#vaV')); if (!v || v.readyState < 2 || VA.paused || v.currentTime === VA.lastVT) return; VA.lastVT = v.currentTime;
  if (++VA.n % VA.every) return; // appareil lent : on analyse une image sur deux, l'affichage reste fluide
  const t = performance.now(); let r; try { r = vaSee(v, t); } catch (e) { return; }
  const ms = performance.now() - t; VA.dms = VA.dms * .9 + ms * .1; VA.every = VA.dms > 55 ? 3 : VA.dms > 34 ? 2 : 1;
  if (VA.dms > (S.vaModel === 'rapide' ? 180 : 90) && !VA.slowWarn && VA.n > 60) { VA.slowWarn = 1; toast(S.vaModel === 'rapide' ? 'Ton téléphone analyse lentement : fais tes répétitions calmement, le comptage sera plus fiable' : 'Ton téléphone analyse lentement : passe en mode « rapide » dans les réglages de l’analyse', 5000); }
  vaOnPose(r, t, v.videoWidth, v.videoHeight);
}
// le modèle exige des temps toujours croissants, même après l'analyse d'une vidéo importée
let VA_TS = 0; function vaDetect(v, t) { VA_TS = Math.max(VA_TS + 1, Math.round(t)); return VA_PL.detectForVideo(v, VA_TS); }
function vaSee(v, t) {
  const z = vaZ(), W = v.videoWidth, H = v.videoHeight; if (z === 1) return vaDetect(v, t);
  const c = VA.crop || (VA.crop = document.createElement('canvas')), w = Math.round(W / z), h = Math.round(H / z), o = (1 - 1 / z) / 2; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  c.getContext('2d').drawImage(v, (W - w) / 2, (H - h) / 2, w, h, 0, 0, w, h); const r = vaDetect(c, t);
  return { worldLandmarks: r.worldLandmarks, landmarks: (r.landmarks || []).map(L => L.map(p => ({ ...p, x: p.x / z + o, y: p.y / z + o }))) };
}
function vaPick1(r, W, H) { // plusieurs personnes (salle de sport) : on suit toujours la même, la plus grande au départ
  const L = r.landmarks || [], ctr = P => [(P[11].x + P[12].x + P[23].x + P[24].x) / 4, (P[11].y + P[12].y + P[23].y + P[24].y) / 4], keep = i => { if (VA && i >= 0) VA.pc = ctr(L[i]); return i; }; if (!L.length) return { i: -1 }; if (L.length === 1) return { i: keep(0) };
  if (VA && VA.pc && VA.step !== 'cadrage') { const d = L.map(P => { const c = ctr(P); return Math.hypot((c[0] - VA.pc[0]) * W, (c[1] - VA.pc[1]) * H); }); return { i: keep(d[0] <= d[1] ? 0 : 1) }; }
  const size = P => { const ys = P.map(p => p.y), xs = P.map(p => p.x); return (Math.max(...ys) - Math.min(...ys)) * (Math.max(...xs) - Math.min(...xs)); };
  const s = L.map(size), i = s[0] >= s[1] ? 0 : 1; keep(i); return { i, multi: Math.min(...s) > Math.max(...s) * .35 };
}
function vaOnPose(r, t, W, H) {
  const pk = vaPick1(r, W, H), F = VA.F; let lm2 = null, lm3 = null;
  if (pk.i >= 0) { lm2 = VA.sm(r.landmarks[pk.i].map(p => ({ x: p.x * W, y: p.y * H, z: 0, v: p.visibility ?? 1 })), t, 'a'); const w = r.worldLandmarks && r.worldLandmarks[pk.i]; if (w) lm3 = VA.sm(w.map(p => ({ x: p.x, y: p.y, z: p.z, v: p.visibility ?? 1 })), t, 'w'); }
  const chk = vaChecks(lm2, W, H, pk.multi), mz = lm2 && chk.ok ? vaMeasure(F, lm2, lm3, .5, VA.body) : { ok: false };
  vaDraw(lm2, W, H, chk.ok);
  if (VA.rec && VA.recT0 && lm2) vaKeep(t - VA.recT0, lm2, W, H, mz);
  if (VA.step === 'cadrage') { const ok = chk.ok && mz.ok; if (ok && !VA.frameOkSince) VA.frameOkSince = t; if (!ok) VA.frameOkSince = 0; const was = VA.frameOk; VA.frameOk = ok && t - VA.frameOkSince > 900; vaMsg(chk.ok ? (mz.ok ? (VA.frameOk ? (S.vaAuto !== false ? `✓ ${vaVueTxt(mz.vue)} : ne bouge plus, départ automatique` : `✓ ${vaVueTxt(mz.vue)} : touche Démarrer`) : 'Ne bouge plus…') : VA.F.consigne) : chk.msg, VA.frameOk ? 'ok' : ''); if (was !== VA.frameOk) vaBar(); vaGauge(mz); if (S.vaAuto !== false || VA.armed) vaAutoCd(VA.frameOk, t); if (!VA.frameOk) vaHalo(VA.armed ? 'attente' : 'cadre'); return; }
  if (VA.step === 'calib') return vaCalStep(mz, t, chk);
  if (VA.step !== 'direct') return;
  if (chk.ok) vaTrack(lm2, t);
  const ev = VA.E.step(chk.ok ? mz : { ok: false }, t); vaGauge(mz); vaHud(mz, t);
  if (VA.E.phase === 'descente' || VA.E.phase === 'montee' || !VA.lastAct) { VA.lastAct = t; if (VA.endMsg) { VA.endMsg = 0; vaMsg(''); } }
  ev.forEach(e => {
    if (e.k === 'perdu') { vaMsg('⏸ ' + (chk.msg || 'On ne te voit plus'), 'warn'); vaHalo('perdu'); haptic(20); }
    else if (e.k === 'position') vaMsg('Mets-toi en position de pompe', 'warn');
    else if (e.k === 'pret') { vaMsg(''); vaHalo('suivi'); }
    else if (e.k === 'rep') {
      vaRepSpeed(e.r); vaCountUi(); const c = VA.C.onRep(e.r), nv = VA.E.reps.filter(r => r.valid).length; vaHalo(e.r.q || (e.r.valid ? 'bien' : 'mauvais'), 2200); if (c) vaCue(c, true); haptic(e.r.valid ? 12 : [10, 60, 10]);
      // la voix compte les répétitions validées, et ajoute le conseil s'il y en a un
      vaSay(S.vaCount !== false ? (e.r.valid ? String(nv) + (c && c.voix ? '. ' + c.voix : '') : (c && c.voix) || 'Pas comptée.') : c && c.voix);
    }
  });
  // fin automatique : plus de mouvement pendant 8 s après au moins une répétition
  if (S.vaAuto !== false && VA.E.reps.length && !VA.paused) { const idle = t - VA.lastAct; if (idle > 8000) { vaSay('Série terminée.'); vaEndSet(); return; } if (idle > 4000) { VA.endMsg = 1; vaMsg(`Fin de série dans ${Math.ceil((8000 - idle) / 1000)} s · bouge pour continuer`, 'ok'); } }
  if (VA.E.phase === 'perdu' && chk.msg) vaMsg('⏸ ' + chk.msg, 'warn');
}
// contrôles de cadrage : corps entier, distance, lumière, une seule personne, profil (pompes), portrait
function vaChecks(lm2, W, H, multi) {
  if (VA.land) return { ok: false, msg: 'Remets le téléphone debout (portrait)' };
  if (!lm2) return { ok: false, msg: 'On ne te voit pas : place-toi devant la caméra' };
  if (multi) return { ok: false, msg: 'Une seule personne dans le cadre' };
  const F = VA.F, enCours = VA.step === 'direct' || VA.step === 'calib', sides = ['G', 'D'].filter(s => (enCours ? VA_METRIC[F.metric] : F.pts).every(k => lm2[VA_SIDES[s][k]].v >= (enCours ? .3 : .5)));
  if (enCours && sides.length) return { ok: true }; // pendant la série, un pied ou une main au bord du cadre n'annule rien
  if (!sides.length) { const feet = [27, 28].every(i => lm2[i].v < .5), head = lm2[0].v < .5; return { ok: false, msg: F.vue === 'profil' ? 'On doit voir ' + (F.metric === 'coude' ? 'tes bras et ton corps' : 'tes épaules, hanches et genoux') : feet && F.metric === 'genou' ? 'On ne voit pas tes pieds : recule d’un pas' : head ? 'On ne voit pas ta tête : recule un peu' : F.metric === 'genou' ? 'Tout ton corps doit être visible' : 'On doit voir tes épaules, coudes et mains' }; }
  const S0 = VA_SIDES[sides[0]], pts = [lm2[0], ...F.pts.map(k => lm2[S0[k]])].filter(p => p && p.v >= .5);
  { const z = vaZ(); if (z > 1) pts.forEach((p, i) => { pts[i] = { ...p, x: (p.x - W / 2) * z + W / 2, y: (p.y - H / 2) * z + H / 2 }; }); }
  const ys = pts.map(p => p.y), xs = pts.map(p => p.x), span = Math.max((Math.max(...xs) - Math.min(...xs)) / W, (Math.max(...ys) - Math.min(...ys)) / H);
  if (pts.some(p => p.x < W * .02 || p.x > W * .98 || p.y < H * .015 || p.y > H * .99)) return { ok: false, msg: 'Tu sors du cadre : recule d’un pas' };
  if (span > .95) return { ok: false, msg: 'Trop près : recule d’un pas' };
  if (span < (F.metric === 'genou' || F.couche ? .32 : .2)) return { ok: false, msg: 'Trop loin : rapproche-toi un peu' };
  if (F.sol && VA.body && VA.body.n > 25 && VA.body.rot != null && VA.body.rot < .6) return { ok: false, msg: 'Pour cet exercice, filme de côté' };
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
  if (VA.step !== 'direct' || !VA.CK) return; // repères numérotés, comme dans « Revoir ma série » (le canvas est en miroir : on retourne le texte)
  const P = {}; [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach(i => { if (lm2[i].v >= .4) P[i] = lm2[i]; });
  const rad = Math.max(12, W / 34); x.font = `bold ${Math.round(rad * 1.2)}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle';
  VA.CK.filter(c => c.live).forEach((c, i) => { const q = c.at(P); if (!q) return; const sg = i % 2 ? 1 : -1, ox = q.x + sg * rad * 1.7, oy = q.y - rad * .5; x.strokeStyle = 'rgba(163,230,53,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(q.x, q.y); x.lineTo(ox, oy); x.stroke(); x.fillStyle = '#a3e635'; x.beginPath(); x.arc(ox, oy, rad, 0, 7); x.fill(); x.save(); x.translate(ox, oy); x.scale(VA.dos ? 1 : -1, 1); x.fillStyle = '#0b0f0e'; x.fillText(String(i + 1), 0, 1); x.restore(); });
}
// tableau de bord en direct : phase, valeurs des repères, vitesse (mis à jour ~6 fois par seconde)
function vaHud(mz, t) {
  const e = $('#vaHud'); if (!e || !VA.E || t - (VA.hudT || 0) < 160) return; VA.hudT = t;
  if (VA.E.heels.length >= 5) { const hb = VA.E.heels.slice().sort((a, b) => a - b); VA.CK.hb = hb[hb.length >> 1]; }
  const F = VA.F, E = VA.E, ph = F.inv ? ['Départ', 'Aller', 'Cible', 'Retour'] : ['Départ', 'Descente', 'En bas', 'Remontée'];
  const p = E.phase === 'descente' ? (mz.ok && mz.m <= E.T.basValide ? 2 : 1) : E.phase === 'montee' ? 3 : 0;
  const f = [0, ...new Array(24).fill(-1), mz.ok ? mz.m : null, mz.tilt ?? null, mz.sym ?? null, mz.sag ?? null, mz.heel ?? null], deg = m => F.inv ? 360 - m : m;
  const live = VA.CK.filter(c => c.live).map((c, i) => { const lv = c.live(f, deg); return `<div><span class="vd-n">${i + 1}</span><span>${c.nom}</span><b class="${lv && lv.bad ? 'ko' : ''}">${lv ? lv.t : '–'}</b></div>`; }).join('');
  e.innerHTML = `<div class="vd-ph">${ph.map((x, i) => `<span class="${i === p ? 'on' : ''}">${x}</span>`).join('')}</div><div class="vd-chk">${live}${VA.vNow != null ? `<div><span class="vd-n" style="background:#22d3ee">⚡</span><span>Vitesse</span><b>${String(VA.vNow.toFixed(2)).replace('.', ',')} m/s</b></div>` : ''}</div>`;
}
// échelle pixels → mètres d'après ta taille (segments du corps : proportions moyennes), point suivi et vitesse
const VA_SEG = [['ep', 'ha', .288], ['ha', 'ge', .245], ['ge', 'ch', .246], ['ep', 'co', .186], ['co', 'po', .146]];
function vaTrack(lm2, t) {
  const F = VA.F, Hm = (+(S.profile || {}).taille || 0) / 100; if (!lm2 || !F.vp || Hm < 1.2 || Hm > 2.3) { VA.vNow = null; return; }
  const sides = ['G', 'D'].map(k => VA_SIDES[k]); let px = 0, co = 0;
  VA_SEG.forEach(([a, b, c]) => { const L = sides.map(S0 => { const p = lm2[S0[a]], q = lm2[S0[b]]; return p.v >= .6 && q.v >= .6 ? vaDist(p, q) : 0; }); const m = Math.max(...L); if (m > 0) { px += m; co += c; } });
  if (co >= .4) { VA.scl.push(px / co / Hm); if (VA.scl.length > 240) VA.scl.shift(); }
  if (VA.scl.length < 10) { VA.vNow = null; return; }
  const sc = VA.scl.slice().sort((a, b) => a - b), pxm = sc[Math.floor(sc.length * .8)]; VA.pxm = pxm;
  const pts = sides.map(S0 => lm2[S0[F.vp]]).filter(p => p.v >= .5); if (!pts.length) return;
  const k = { x: pts.reduce((a, p) => a + p.x, 0) / pts.length, y: pts.reduce((a, p) => a + p.y, 0) / pts.length };
  VA.kp.push([t, k.x, k.y]); if (VA.kp.length > 900) VA.kp.shift();
  const old = VA.kp.find(q => t - q[0] <= 220); VA.vNow = old && t > old[0] ? Math.hypot(k.x - old[1], k.y - old[2]) / pxm / ((t - old[0]) / 1000) : 0;
}
// vitesse moyenne et pic pendant la phase de poussée d'une répétition (m/s)
function vaRepSpeed(r) {
  if (!VA.pxm || !VA.kp.length) return; const F = VA.F, [a, b] = F.conc === 'montee' ? [r.tMin, r.t1] : [r.t0, r.tMin];
  const K = VA.kp.filter(q => q[0] >= a - 40 && q[0] <= b + 40); if (K.length < 3 || b <= a) return;
  const d = Math.hypot(K[K.length - 1][1] - K[0][1], K[K.length - 1][2] - K[0][2]) / VA.pxm, dt = (K[K.length - 1][0] - K[0][0]) / 1000; if (dt <= 0) return;
  let mx = 0; for (let i = 2; i < K.length; i++) { const u = K[i], w = K[i - 2], s2 = (u[0] - w[0]) / 1000; if (s2 > 0) mx = Math.max(mx, Math.hypot(u[1] - w[1], u[2] - w[2]) / VA.pxm / s2); }
  r.vm = Math.round(d / dt * 100) / 100; r.vx = Math.round(Math.max(mx, r.vm) * 100) / 100;
}
// voix
function vaSay(t) { if (S.vaVoice !== false && t) voix(t, { now: 1, rate: 1.1 }); }
function vaBig(t) { const e = $('#vaCount'); if (!e) return; e.innerHTML = t === '' ? '' : `<b>${t}</b><small>prêt ?</small>`; if (t !== '') vaHalo('go'); }
// départ automatique : cadrage bon et immobile → 3, 2, 1
// « Démarrer » quand tu n'es pas encore devant la caméra : la série attend que tu sois en place, puis 3, 2, 1
function vaArm() { if (!VA) return; if (VA.frameOk) { VA.armed = false; return vaStartSet(); } VA.armed = true; vaSay('Place-toi devant la caméra. Je démarre dès que je te vois en entier.'); vaBar(); vaHalo('attente');
  const e = $('#vaCue'); if (e) { clearTimeout(VA.cueT); e.innerHTML = '<b>PLACE-TOI</b><small>Je démarre dès que je te vois en entier</small>'; e.className = 'vid-cue on attente'; e.style.setProperty('--hc', VA_HALO.attente); } }
function vaAutoCd(ok, t) {
  if (!ok) { if (VA.cd) { VA.cd = null; vaBig(''); } return; }
  if (!VA.cd) { VA.cd = { t0: t, said: 4 }; const e = $('#vaCue'); if (e && VA.armed) e.className = 'vid-cue'; }
  const left = 3 - Math.floor((t - VA.cd.t0) / 1000);
  if (left !== VA.cd.said) { VA.cd.said = left; if (left > 0) { vaBig(left); vaSay(String(left)); haptic(10); } else { VA.cd = null; VA.armed = false; vaBig(''); vaStartSet(true); } }
}
function vaMsg(t, k) { const e = $('#vaMsg'); if (!e) return; if (e.textContent !== t) e.textContent = t; e.className = 'vid-msg' + (t ? ' on' : '') + (k ? ' ' + k : ''); }
function vaGauge(mz) { const g = $('#vaGauge'); if (!g || !VA.F) return; const T = VA.E ? VA.E.T : { haut: (VA.cal || VA.F.seuils).haut || VA.F.seuils.haut, basCible: (VA.cal || {}).basCible || VA.F.seuils.basCible, basValide: (VA.cal || {}).basValide || VA.F.seuils.basValide };
  const p = mz && mz.ok ? vaClamp((T.haut - mz.m) / (T.haut - T.basCible), 0, 1.1) : 0, v = vaClamp((T.haut - T.basValide) / (T.haut - T.basCible), 0, 1);
  g.firstChild.style.height = Math.round(Math.min(1, p) * 100) + '%'; g.firstChild.className = p >= v ? 'ok' : ''; g.lastChild.style.bottom = Math.round(v * 100) + '%'; }
// couleur de tout l'écran : vert = bonne rép., orange = à améliorer, rouge = ratée ; bleu = en attente ; gris = hors cadre
const VA_HALO = { bien: '#22c55e', moyen: '#f59e0b', mauvais: '#ef4444', attente: '#38bdf8', go: '#38bdf8', cadre: '#94a3b8', perdu: '#ef4444', suivi: 'rgba(255,255,255,.25)' };
function vaHalo(k, ms) {
  const e = $('#vaHalo'); if (!e || !VA) return; clearTimeout(VA.haloT); e.style.setProperty('--hc', VA_HALO[k] || VA_HALO.suivi); e.className = 'vid-halo on ' + k;
  if (ms) VA.haloT = setTimeout(() => { if (e) e.className = 'vid-halo on suivi'; e.style.setProperty('--hc', VA_HALO.suivi); }, ms);
}
function vaDotsUi() { const e = $('#vaDots'); if (!e || !VA.E) return; e.innerHTML = VA.E.reps.slice(-15).map(r => `<i style="background:${VA_HALO[r.q || (r.valid ? 'bien' : 'mauvais')]}"></i>`).join(''); }
function vaCountUi() { const e = $('#vaCount'); if (!e || !VA.E) return; const R = VA.E.reps, v = R.filter(r => r.valid).length, b = R.filter(r => r.q === 'bien').length; e.innerHTML = `<b>${v}</b><small>${b} parfaite${b > 1 ? 's' : ''}${R.length - v ? ` · ${R.length - v} non comptée${R.length - v > 1 ? 's' : ''}` : ''}</small>`; vaDotsUi(); }
function vaCue(c, silent) {
  const e = $('#vaCue'); if (!e) return; const q = c.q || (c.k === 'bien' ? 'bien' : 'moyen');
  e.innerHTML = c.court ? `<b>${esc(c.court)}</b><small>${esc(c.txt)}</small>` : esc(c.txt); e.className = 'vid-cue on ' + q; e.style.setProperty('--hc', VA_HALO[q] || VA_HALO.moyen); clearTimeout(VA.cueT); VA.cueT = setTimeout(() => { if (e) e.className = 'vid-cue'; }, 2600);
  if (!silent) vaSay(c.voix);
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
    VA.cal = vaCalib(VA.F, k.top, k.min); S.vaCal = S.vaCal || {}; S.vaCal[VA.fk] = Object.assign({ date: today(), v: 2 }, VA.cal); save();
    vaCue({ k: 'cal', txt: '✓ Calibré à ta mobilité', voix: 'Calibration faite. À toi.' }); setTimeout(() => VA && vaGo(), 900);
  }
}
function vaCalSkip() { if (!VA) return; VA.calSkipped = true; VA.cal = null; vaGo(); }

// ---------- direct : série en cours ----------
function vaGo() {
  if (!VA) return; VA.step = 'direct'; VA.E = vaEngine(VA.F, VA.cal); VA.C = vaCoach(VA.F); VA.paused = false; VA.tl = []; VA.setT0 = Date.now(); VA.CK = vaChecks4(VA.F); VA.scl = []; VA.kp = []; VA.pxm = null; VA.vNow = null; VA.lastAct = 0; VA.endMsg = 0; VA.cd = null; VA.armed = false; setTimeout(() => vaHalo('suivi'), 50);
  vaMsg(VA.F.depart || 'Debout, prêt : c’est parti', ''); vaCountUi(); vaBar();
  if (S.vaRec !== false && window.MediaRecorder && VA.stream) {
    const mt = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m));
    try { VA.chunks = []; VA.rec = new MediaRecorder(VA.stream, Object.assign({ videoBitsPerSecond: 1200000 }, mt ? { mimeType: mt } : {})); VA.rec.ondataavailable = e => { if (e.data && e.data.size) VA.chunks.push(e.data); }; VA.rec.onstart = () => { VA.recT0 = performance.now(); }; VA.rec.start(1000); } catch (e) { VA.rec = null; }
  }
  if (S.vaVoice !== false) vaCue({ k: 'go', txt: 'C’est parti', voix: 'C’est parti.' });
}
// points gardés pour revoir la vidéo avec le squelette (12 points, ~12 images/s, arrondis) — restent sur le téléphone
function vaKeep(tr, lm2, W, H, mz) { if (!VA.tl || (VA.tl.length && tr - VA.tl[VA.tl.length - 1][0] < 70)) return; const r1 = x => x == null || !isFinite(x) ? null : Math.round(x * 10) / 10; VA.tl.push([Math.round(tr), ...[11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].flatMap(i => lm2[i].v < .4 ? [-1, -1] : [Math.round(lm2[i].x / W * 1000), Math.round(lm2[i].y / H * 1000)]), mz && mz.ok ? r1(mz.m) : null, mz && mz.tilt != null ? r1(mz.tilt) : null, mz && mz.sym != null ? r1(mz.sym) : null, mz && mz.sag != null ? Math.round(mz.sag * 100) / 100 : null, mz && mz.heel != null ? Math.round(mz.heel * 100) / 100 : null]); }
function vaPause(auto) {
  if (!VA || VA.step !== 'direct') return; VA.paused = !VA.paused || auto === true;
  try { if (VA.rec) VA.paused ? VA.rec.pause() : VA.rec.resume(); } catch (e) {}
  if (VA.paused) { VA.E.stop(); vaMsg(VA.land ? 'Remets le téléphone debout, puis touche Reprendre' : '⏸ En pause', 'warn'); } else vaMsg('');
  vaBar();
}
async function vaAskQuit() {
  if (!VA) return; if (VA.step !== 'direct' || !VA.E.reps.length) return vaClose();
  if (await ask('Abandonner cette série ?\n\nLes répétitions comptées ne seront pas enregistrées.', { ok: 'Abandonner', no: 'Continuer' })) vaClose();
}
async function vaEndSet() {
  if (!VA || VA.step !== 'direct') return; VA.E.fin(performance.now()); VA.step = 'fin';
  VA.run = false; cancelAnimationFrame(VA.raf);
  const blob = await new Promise(res => { if (!VA.rec || VA.rec.state === 'inactive') return res(null); VA.rec.onstop = () => res(VA.chunks.length ? new Blob(VA.chunks, { type: VA.rec.mimeType || 'video/mp4' }) : null); try { VA.rec.stop(); } catch (e) { res(null); } });
  vaStopStream(); if (typeof awakeOff === 'function') awakeOff();
  await vaSerie(blob, VA.video ? VA.video.videoWidth : 0, VA.video ? VA.video.videoHeight : 0, Math.round((Date.now() - VA.setT0) / 1000));
  VA.rec = null; VA.recT0 = 0; vaRender();
}
// fabrique le bilan d'une série, filmée en direct ou importée
async function vaSerie(blob, W, H, dur) {
  const reps = VA.E.reps.slice(), F = VA.F, sum = vaSummary(F, reps, VA.cal);
  const det = vaDetail(F, reps, VA.cal, VA.fk); if (det) det.reps.forEach(x => { x.t0 = Math.round(x.t0 - (VA.recT0 || x.t0)); });
  const ser = { det, fk: VA.fk, reps: reps.map(r => ({ t0: Math.round(r.t0 - (VA.recT0 || r.t0)), tMin: Math.round(r.tMin - (VA.recT0 || r.t0)), t1: Math.round(r.t1 - (VA.recT0 || r.t0)), d1: r.d1, d2: r.d2, top: r.top, tilt: r.tilt, sym: r.sym, sag: r.sag, heel: r.heel, vm: r.vm ?? null, vx: r.vx ?? null, valid: r.valid, q: r.q, f: r.f, nj: r.nj, vue: r.vue, score: r.score, min: r.min })), sum, n: sum.valid, dur, vue: reps.length ? reps[reps.length - 1].vue : null };
  ser.pxm = VA.pxm || null; ser.W = W; ser.H = H; const V = reps.map(r => r.vm).filter(Boolean); ser.vm = V.length ? Math.round(V.reduce((a, b) => a + b, 0) / V.length * 100) / 100 : null;
  if (blob && reps.length) ser.vid = await vaSaveVideo(blob, ser, VA.tl);
  VA.series.push(ser); VA.step = 'bilan';
}

// ---------- bilan de série ----------
function vaBilanHtml() {
  const d = $('#vid'), ser = VA.series[VA.series.length - 1], B = ser.sum, F = VA.F;
  const why = Object.keys(B.fautes || {}).filter(k => k !== 'amplitude');
  d.innerHTML = `<div class="vid-h"><span style="width:40px"></span><b>Bilan de la série ${VA.series.length}</b><span style="width:40px"></span></div><div class="vid-b">
    ${B.n ? `<div class="vid-sum"><div><b>${B.n}</b><small>répétition${B.n > 1 ? 's' : ''} comptée${B.n > 1 ? 's' : ''}</small></div><div><b>${B.valid}</b><small>validée${B.valid > 1 ? 's' : ''}</small></div><div><b>${B.score}</b><small>score /100</small></div></div>
    ${B.qn ? `<div class="vid-q"><span style="--hc:${VA_HALO.bien}"><b>${B.qn.bien}</b>parfaite${B.qn.bien > 1 ? 's' : ''}</span><span style="--hc:${VA_HALO.moyen}"><b>${B.qn.moyen}</b>à améliorer</span><span style="--hc:${VA_HALO.mauvais}"><b>${B.qn.mauvais}</b>ratée${B.qn.mauvais > 1 ? 's' : ''}</span></div>` : ''}
    ${B.nonValid ? `<p class="small" style="margin:8px 2px">${B.nonValid} non comptée${B.nonValid > 1 ? 's' : ''} : amplitude insuffisante.</p>` : ''}
    <div class="card" style="border-color:#2dd4bf55"><b>➜ Priorité pour la prochaine série</b><p class="small" style="margin:4px 0 0;line-height:1.5">${esc(B.prochaine)}</p></div>
    ${vaDetailHtml(ser.det && Object.assign(ser.det, { fk: ser.fk }), ser.vid)}
    ${B.calibre ? '' : `<p class="mu tiny" style="margin:6px 2px">Sans calibration : seuils prudents par défaut.</p>`}`
    : `<div class="card"><b>Aucune répétition comptée</b><p class="mu small" style="margin:6px 0 0;line-height:1.5">Vérifie le placement : ${esc(F.consigne)}</p></div>`}
    <label class="f" style="margin-top:10px">Répétitions à enregistrer (corrige si besoin)<div class="row" style="gap:10px"><button class="btn" onclick="vaAdj(-1)" aria-label="Une répétition de moins">−</button><input class="in" id="vaN" inputmode="numeric" value="${ser.n}" style="text-align:center;font-size:22px;font-weight:800" onchange="vaAdj(0)"><button class="btn" onclick="vaAdj(1)" aria-label="Une répétition de plus">+</button></div></label>
    ${ser.vid ? `<button class="btn w" style="margin-top:4px" onclick="vaReplay('${ser.vid}')">▶ Revoir la vidéo de ma série</button>` : ''}
    ${VA.live ? `<button class="btn pri w" style="margin-top:10px" onclick="vaToLive()">✓ Valider la série dans ma séance</button>` : `<div class="grid2" style="margin-top:10px"><button class="btn" onclick="vaNext()">Série suivante</button><button class="btn pri" onclick="vaSave()">Terminer et enregistrer</button></div>`}
    <button class="btn ghost w" style="margin-top:8px" onclick="vaDrop()">Ne pas enregistrer</button></div>`;
}
// analyse détaillée (bilan et « revoir ») : critères chiffrés, ce qui va, à corriger (mesure, pourquoi, comment), évolution, répétition par répétition
function vaDetailHtml(D, vidId) {
  if (!D) return '';
  const col = p => p == null ? '#94a3b8' : p >= 85 ? '#2dd4bf' : p >= 60 ? '#f5c451' : '#f87171';
  let h = `<div class="card"><b>Tes critères</b>${D.crit.map(c => `<div class="va-cr"><div class="row" style="justify-content:space-between"><span>${c.nom}</span><b style="color:${col(c.pct)}">${c.pct == null ? '' : c.pct + ' %'}</b></div>${c.pct == null ? '' : `<div class="va-bar"><i style="width:${c.pct}%;background:${col(c.pct)}"></i></div>`}<div class="mu small">${esc(c.txt)}</div></div>`).join('')}</div>`;
  if (D.bien.length) h += `<div class="card"><b>✓ Ce qui va</b><ul class="va-ul">${D.bien.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  if (D.mal.length) h += `<h3 class="sec" style="margin:14px 2px 6px">À corriger, par ordre d’importance</h3>` + D.mal.map((m, i) => `<div class="card va-mal"><b>${i + 1}. ${esc(m.titre)}</b><div class="mu tiny" style="margin:2px 0 6px">${esc(m.mesure)}</div><div class="small"><b>Pourquoi :</b> ${esc(m.pourquoi)}</div><div class="small" style="margin-top:4px"><b>Comment :</b> ${esc(m.comment)}</div></div>`).join('');
  else h += `<div class="card"><b>Rien à corriger sur cette série 👏</b><div class="mu small">Mouvement complet, contrôlé et stable.</div></div>`;
  if (D.serie.length) h += `<div class="card"><b>Pendant la série</b><ul class="va-ul">${D.serie.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  if (D.nj && D.nj.length) h += `<div class="card"><b>Non jugé sous cet angle${D.vue ? ` (${vaVueTxt(D.vue).toLowerCase()})` : ''}</b><ul class="va-ul">${D.nj.map(x => `<li>${esc(x[0])} : ${esc(x[1])}.</li>`).join('')}</ul></div>`;
  h += `<details class="card"><summary><b>Répétition par répétition</b></summary>${D.reps.map(r => `<div class="va-rep" ${vidId ? `onclick="vaReplay('${vidId}',${Math.max(0, r.t0 - 300)})" role="button"` : ''}><b>${r.i}</b><span>${r.valid ? (r.f.length ? '⚠️' : '✓') : '✗'}</span><span class="va-bar" style="flex:1"><i style="width:${Math.min(100, r.pct)}%;background:${col(r.pct)}"></i></span><span class="tiny mu">${r.deg}° · ↓${String(r.d1).replace('.', ',')} s</span></div>${r.f.length ? `<div class="tiny mu" style="margin:-2px 0 6px 26px">${r.f.map(k => esc(vaFauteTxt(VA_FICHES[D.fk] || VA.F || VA_FICHES.squat, k).split(/ ?[:—]/)[0])).join(' · ')}</div>` : ''}`).join('')}${vidId ? '<div class="mu tiny" style="margin-top:6px">Touche une répétition pour la revoir en vidéo.</div>' : ''}</details>`;
  return h;
}
function vaAdj(d) { const e = $('#vaN'), ser = VA.series[VA.series.length - 1]; let n = Math.round(+String(e.value).replace(',', '.') || 0) + d; n = vaClamp(n, 0, 200); e.value = n; ser.n = n; ser.edited = n !== ser.sum.valid; }
function vaNext() { if (!VA) return; if (VA.imp) { VA.step = 'import'; return vaRender(); } VA.step = 'cadrage'; VA.frameOk = false; VA.force = false; VA.calSkipped = true; const d = $('#vid'); if (d) d.innerHTML = ''; vaRender(); vaCamera(); }
async function vaDrop() { if (await ask('Ne pas enregistrer ?\n\nLes séries de cette analyse ne seront pas ajoutées à ton historique. Les vidéos restent dans « Revoir mes séries filmées ».', { ok: 'Ne pas enregistrer', no: 'Retour' })) vaClose(); }
// enregistrement dans l'historique : une séance normale (même format que les autres), avec le résumé d'analyse
async function vaSave() {
  if (!VA) return; const S0 = VA.series.filter(s => s.n > 0); if (!S0.length) { toast('Aucune répétition à enregistrer'); return; }
  const byMv = {}; S0.forEach(s => { const F = VA_FICHES[s.fk], mv = mvById(F.mv) ? F.mv : F.mvAlt; (byMv[mv] = byMv[mv] || []).push(s); });
  const sec = Math.max(1, Math.round((Date.now() - VA.t0) / 1000));
  const sess = { id: uid(), date: today(), sport: 'muscu', nom: 'Analyse vidéo · ' + [...new Set(S0.map(s => VA_FICHES[s.fk].nom))].join(', '), dur: Math.max(1, Math.round(sec / 60)), sec,
    items: Object.entries(byMv).map(([mv, L]) => ({ mv, rest: 90, sets: L.map(s => ({ reps: s.n, done: true, va: vaSetSum(s) })) })),
    va: { series: S0.map(s => ({ fk: s.fk, n: s.sum.n, valid: s.sum.valid, score: s.sum.score, ampl: s.sum.ampl, vid: s.vid || null })) }, notes: 'Analysée avec la caméra' };
  // v17.4 : une série de test ne doit pas compter comme une séance de plus si tu t'es déjà entraîné aujourd'hui
  const tod = [...(S.sessions || [])].filter(x => x.date === today() && x.items && x.items.length).sort((a, b) => (+b.ts || 0) - (+a.ts || 0))[0], nRep = S0.reduce((a, s) => a + s.n, 0);
  if (tod && await ask(`Ajouter à ta séance d’aujourd’hui ?\n\n« ${tod.nom || 'Séance'} » : tes ${nRep} répétitions s’y ajoutent, sans créer une séance de plus.`, { ok: 'Ajouter à cette séance', no: 'Nouvelle séance' })) {
    sess.items.forEach(it => { const ex = tod.items.find(x => x.mv === it.mv); if (ex && Array.isArray(ex.sets)) ex.sets.push(...it.sets); else tod.items.push(it); });
    tod.va = { series: [...((tod.va || {}).series || []), ...sess.va.series] }; save(); vaClose(); toast(`✅ ${nRep} répétitions ajoutées à « ${tod.nom || 'ta séance'} »`, 3200); return;
  }
  sess.ts = Date.now(); S.sessions.push(sess); save(); vaClose(); toast(`✅ ${nRep} répétitions enregistrées dans ton historique`, 3200);
}
// résumé gardé dans la série (historique et progression)
function vaSetSum(s) { return { fk: s.fk, valid: s.sum.valid, compt: s.sum.n, score: s.sum.score, ampl: s.sum.ampl, vm: s.vm || null, corr: !!s.edited, vid: s.vid || null }; }
// ---------- depuis la séance en cours : 📹 sur l'exercice, les répétitions remplissent la série ----------
const VA_MV = { squat: ['xbodyweightsquat', 'squat', 'goblet', 'squatbox', 'squatfront', 'squatsmith'], squatchaise: ['squatchaise'], fentes: ['fentes', 'fentesarr', 'fentesmarchees', 'bulgare', 'bulgareh'], pont: ['pont', 'pontbarre', 'hipthrust', 'glutepont1', 'hipthrust1'], sdt: ['sdt'], couche: ['dc', 'dch'], rowing: ['rowb', 'rowh'], sdtr: ['sdtr', 'sdtrh', 'goodmorning'], situp: ['x34situp'], curl: ['curl', 'marteau', 'curlbarre', 'curle', 'curlconc', 'curlincl'], devepaules: ['dm', 'dmh', 'dmassis', 'xbarbellshoulderpress'], elev: ['elev', 'elev1bras', 'xlateralraisewithbands'], dips: ['dipschaise', 'dipsbanc', 'dips', 'dipstri', 'xparallelbardip'], tractions: ['tractions', 'tracsup', 'tracneutre', 'traclarge', 'tracassist'], jj: ['jj'], pompe: ['pompe', 'pompeincl', 'pompeleste'], pompegenoux: ['pompegenoux'] };
function vaFkOf(mv) { return Object.keys(VA_MV).find(k => VA_MV[k].includes(mv)) || null; }
function vaFromLive(i) {
  if (typeof L === 'undefined' || !L || !L.items[i]) return; const it = L.items[i], fk = vaFkOf(it.mv); if (!fk) return;
  let j = it.sets.findIndex(z => !z.done && z.sec == null); if (j < 0) { addSet(i); j = it.sets.length - 1; }
  vaOpen(); if (!VA) return; VA.live = { i, j }; if (S.vaInfo) vaPick(fk); else VA.after = fk;
}
function vaToLive() {
  if (!VA || !VA.live || !VA.series.length) return; const ser = VA.series[VA.series.length - 1], { i, j } = VA.live;
  if (!(ser.n >= 1)) return toast('Aucune répétition à valider : corrige le nombre ou refais la série');
  const it = L && L.items[i]; if (!it) { vaClose(); return; } const z = it.sets[j]; z.reps = ser.n; z.va = vaSetSum(ser); z.done = false;
  vaClose(); toggleSet(i, j);
}
// saisie à la main (caméra refusée ou indisponible) : jamais de cul-de-sac
function vaManual() {
  const F = VA && VA.F || VA_FICHES.squat, mv = mvById(F.mv) ? F.mv : F.mvAlt; vaClose();
  sheet(`<h2>Noter ma série</h2><p class="mu small">${esc(F.nom)}</p><label class="f">Répétitions<input class="in" id="vmN" inputmode="numeric" value="10"></label>
    <div class="grid2"><button class="btn ghost" onclick="closeSheet()">Annuler</button><button class="btn pri" onclick="const n=Math.round(+$('#vmN').value||0);if(n<1)return toast('Indique au moins 1 répétition');S.sessions.push({id:uid(),date:today(),sport:'muscu',nom:'${esc(F.nom)}',dur:2,items:[{mv:'${mv}',rest:90,sets:[{reps:n,done:true}]}]});save();closeSheet();render();toast('✅ Série enregistrée')">Enregistrer</button></div>`);
}

// ---------- v29.0 : analyser une vidéo de la galerie, image par image (plus lent que le direct, mais aucune image sautée) ----------
const VA_IMAX = 90, VA_IFPS = 20;
async function vaImport(file) {
  if (!file || !VA) return; const box = $('#vaImp'), A = VA, u = URL.createObjectURL(file), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
  const rate = (t, d) => { URL.revokeObjectURL(u); if (VA !== A) return; VA.err = { t, d, retry: "VA.step='import';vaRender()" }; VA.step = 'erreur'; vaRender(); };
  box.innerHTML = '<p style="font-size:17px">Analyse de ta vidéo…</p><canvas id="vaIC" style="width:100%;max-height:46vh;object-fit:contain;border-radius:14px;background:#000"></canvas><div class="vid-prog"><b id="vaProg" style="width:0"></b></div><p class="mu small" id="vaProgT" role="status">Préparation…</p>';
  try { await new Promise((ok, ko) => { v.onloadeddata = ok; v.onerror = () => ko(new Error('format')); v.src = u; setTimeout(() => ko(new Error('format')), 20000); }); } catch (e) { return rate('Vidéo illisible', 'Ton téléphone n’arrive pas à lire ce fichier. Essaie une vidéo filmée avec l’appareil photo.'); }
  if (VA !== A) return URL.revokeObjectURL(u); if (!isFinite(v.duration)) { v.currentTime = 1e6; await new Promise(r => { v.onseeked = r; setTimeout(r, 3000); }); }
  if (!(v.duration > 1) || v.duration > VA_IMAX + 1) return rate(v.duration > VA_IMAX ? 'Vidéo trop longue' : 'Vidéo trop courte', `Garde une seule série, ${VA_IMAX} secondes au maximum. Tu peux la couper dans Photos.`);
  const W = v.videoWidth, H = v.videoHeight, k = Math.min(1, 720 / Math.max(W, H)), c = $('#vaIC'); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext('2d', { willReadFrequently: true }), n = Math.floor(v.duration * VA_IFPS), base = Math.max(performance.now(), VA_TS + 1000);
  Object.assign(VA, { cal: vaCalOf(VA.fk), sm: vaSmoother(), body: vaBody(), pc: null, E: vaEngine(VA.F, vaCalOf(VA.fk)), tl: [], recT0: base, impStop: 0, scl: [], kp: [], pxm: null, CK: vaChecks4(VA.F) }); if (typeof awakeOn === 'function') awakeOn(); let vus = 0;
  for (let i = 0; i <= n; i++) {
    const s = Math.min(v.duration - .01, i / VA_IFPS); await new Promise(r => { const t0 = setTimeout(r, 1500); v.onseeked = () => { clearTimeout(t0); r(); }; v.currentTime = s; }); if (VA !== A || VA.impStop) { URL.revokeObjectURL(u); if (typeof awakeOff === 'function') awakeOff(); return; }
    x.drawImage(v, 0, 0, c.width, c.height); const t = base + s * 1000; let r; try { r = vaDetect(c, t); } catch (e) { continue; }
    const pk = vaPick1(r, c.width, c.height); let mz = { ok: false }, lm2 = null;
    if (pk.i >= 0) { vus++; lm2 = VA.sm(r.landmarks[pk.i].map(p => ({ x: p.x * c.width, y: p.y * c.height, z: 0, v: p.visibility ?? 1 })), t, 'a'); const w = r.worldLandmarks && r.worldLandmarks[pk.i], lm3 = w ? VA.sm(w.map(p => ({ x: p.x, y: p.y, z: p.z, v: p.visibility ?? 1 })), t, 'w') : null; mz = vaMeasure(VA.F, lm2, lm3, .5, VA.body); vaTrack(lm2, t); vaKeep(t - base, lm2, c.width, c.height, mz); }
    const ev = VA.E.step(mz, t); ev.forEach(e => { if (e.k === 'rep') vaRepSpeed(e.r); });
    if (lm2) { x.strokeStyle = '#2dd4bf'; x.lineWidth = Math.max(3, c.width / 120); x.lineCap = 'round'; VA_BONES.forEach(([a, b]) => { const p = lm2[a], q = lm2[b]; if (p.v < .4 || q.v < .4) return; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); }); }
    if (i % 5 === 0) { const p = Math.round(i / n * 100), nb = VA.E.reps.length, a = $('#vaProg'), b = $('#vaProgT'); if (a) a.style.width = p + '%'; if (b) b.textContent = `${p} % · ${nb} répétition${nb > 1 ? 's' : ''} repérée${nb > 1 ? 's' : ''}`; await new Promise(r => setTimeout(r)); }
  }
  URL.revokeObjectURL(u); VA.E.fin(base + v.duration * 1000); if (typeof awakeOff === 'function') awakeOff();
  if (vus < n * .3) return rate('On ne te voit pas assez', 'Le corps n’est reconnu que sur une petite partie de la vidéo. Filme de plus loin, avec plus de lumière, sans rien devant toi.');
  await vaSerie(S.vaRec !== false && file.size < 12e7 ? file : null, c.width, c.height, Math.round(v.duration)); VA.recT0 = 0; vaRender();
}
// ---------- vidéos de séries : enregistrées sur le téléphone, revues avec le squelette ----------
async function vaSaveVideo(blob, ser, tl) {
  const F = VA_FICHES[ser.fk], v = { id: uid(), mv: mvById(F.mv) ? F.mv : F.mvAlt, date: today(), key: 'vid_' + uid(), mb: Math.round(blob.size / 1e5) / 10, va: { fk: ser.fk, n: ser.sum.n, valid: ser.sum.valid, score: ser.sum.score, reps: ser.reps, dur: ser.dur, vue: ser.vue, det: ser.det, pxm: ser.pxm, W: ser.W, H: ser.H } };
  try { await idbPut(v.key, blob); await idbPut(v.key + '_p', JSON.stringify(tl || [])); } catch (e) { toast('Mémoire pleine : la vidéo n’a pas été gardée'); return null; }
  S.videos = S.videos || []; S.videos.push(v);
  const mine = S.videos.filter(x => x.va); while (mine.length > VA_KEEP) { const o = mine.shift(); delPhoto(o.key); delPhoto(o.key + '_p'); S.videos = S.videos.filter(x => x !== o); }
  save(); return v.id;
}
function vaVideos() {
  const V = (S.videos || []).filter(x => x.va).slice().reverse();
  sheet(`<h2>Mes séries filmées</h2><p class="mu small">Gardées sur ton téléphone (les ${VA_KEEP} dernières).</p>${V.length ? V.map(v => `<button class="li" onclick="vaReplay('${v.id}')"><span class="t"><b>${esc(VA_FICHES[v.va.fk] ? VA_FICHES[v.va.fk].nom : mvName({ mv: v.mv }))} · ${v.va.n} rép.</b><small>${fmtDate(v.date, { day: 'numeric', month: 'long' })} · score ${v.va.score} · ${String(v.mb).replace('.', ',')} Mo</small></span>${ic('play')}</button>`).join('') : '<div class="empty">Aucune série filmée pour l’instant.</div>'}`);
}
async function vaReplay(id, at) {
  const v = (S.videos || []).find(x => x.id === id); if (!v) return toast('Vidéo introuvable');
  const b = await idbGet(v.key); if (!b) return toast('Vidéo introuvable sur ce téléphone'); let tl = []; try { tl = JSON.parse(await idbGet(v.key + '_p') || '[]'); } catch (e) {}
  const u = URL.createObjectURL(b), R = v.va.reps || [], F = VA_FICHES[v.va.fk] || VA_FICHES.squat, CK = vaChecks4(F);
  { const hv = tl.filter(f => f[29] != null && !R.some(r => f[0] >= r.t0 && f[0] <= r.t1)).map(f => f[29]).sort((a, b) => a - b); CK.hb = hv.length ? hv[hv.length >> 1] : null; }
  let d = $('#vrp'); if (!d) { d = document.createElement('div'); d.id = 'vrp'; d.className = 'vid'; d.setAttribute('role', 'dialog'); document.body.appendChild(d); }
  const ph = F.inv ? ['Départ', 'Aller', 'Cible', 'Retour'] : ['Départ', 'Descente', 'En bas', 'Remontée'];
  d.innerHTML = `<div class="vid-h"><button class="btn sm ghost" onclick="vaReplayClose()" aria-label="Fermer">${ic('x')}</button><b>Revoir ma série</b><button class="btn sm ghost" id="vrSp" onclick="vaSpeed()">×1</button></div>
    <div class="vid-replay"><video id="vrV" src="${u}" playsinline controls preload="auto"></video><canvas id="vrC"></canvas></div>
    <div class="vd">
      <div class="vd-top"><div><div class="vd-nom">${esc(F.nom)}</div><div class="vd-sub" id="vdSub">${vaVueTxt(v.va.vue || { diagonale: 'biais' }[F.vue] || F.vue)} · ${R.length} rép.</div></div><div class="vd-score"><b id="vdSc">${v.va.score}</b><small>/100</small></div></div>
      <div class="vd-ph" id="vdPh">${ph.map((p, i) => `<span data-i="${i}">${p}</span>`).join('')}</div>
      <div class="vd-reps">${R.map((r, i) => `<button class="vd-rc" data-i="${i}" onclick="vaSeek(${Math.max(0, r.t0 - 250)})"><small>${i + 1}</small><b>${r.valid ? r.score : '✗'}</b><span>${CK.map(c => `<i class="${c.ok(r) === false ? 'ko' : c.ok(r) ? 'ok' : ''}"></i>`).join('')}</span></button>`).join('')}</div>
      ${tl.some(f => f[25] != null) ? `<div class="vd-t">Angle ${VA_ART[F.metric] === 'épaule' ? 'de l’épaule' : 'du ' + VA_ART[F.metric]} <span class="mu">— zone verte = profondeur visée</span></div><canvas id="vdCh" class="vd-ch"></canvas>
      <div class="vd-live"><div><b id="vdA">–</b><small>° ${F.inv ? 'ouvert' : 'plié'}</small></div><div><b id="vdV">–</b><small id="vdVa">°/s</small></div></div>` : '<p class="mu small">Courbe indisponible pour cette ancienne vidéo.</p>'}
      <div class="vd-t" id="vdRt">Rép. 1 : chiffres</div>
      <div class="vd-num" id="vdNum"></div>
      <div class="vd-t">En direct</div>
      <div class="vd-chk" id="vdLive">${CK.filter(c => c.live).map((c, i) => `<div><span class="vd-n">${i + 1}</span><span>${c.nom}</span><b id="vdL${i}">–</b></div>`).join('')}</div>
      <div class="vd-t" id="vdCt">Rép. 1 : contrôles</div>
      <div class="vd-chk" id="vdCk"></div>
    </div>
    <div class="vid-b" style="padding-top:4px">${vaDetailHtml(v.va.det && Object.assign(v.va.det, { fk: v.va.fk }), null)}
    <div class="grid2" style="margin-top:8px"><button class="btn ghost" onclick="vaVidDel('${v.id}')">Supprimer la vidéo</button><button class="btn" onclick="vaReplayClose()">Fermer</button></div></div>`;
  const vid = $('#vrV'), c = $('#vrC'), x = c.getContext('2d'), ch = $('#vdCh'), deg = m => F.inv ? 360 - m : m;
  VA_RP = { u, tl, vid, cur: -1 };
  const frameAt = t => { let lo = 0, hi = tl.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (tl[m][0] <= t) lo = m; else hi = m - 1; } return lo; };
  const repAt = t => { let k = R.findIndex(r => t >= r.t0 - 150 && t <= r.t1 + 400); if (k < 0) { k = R.findIndex(r => r.t0 > t); k = k < 0 ? R.length - 1 : Math.max(0, k - 1); } return k; };
  const showRep = k => {
    const r = R[k]; if (!r) return; VA_RP.cur = k;
    document.querySelectorAll('#vrp .vd-rc').forEach(e => e.classList.toggle('on', +e.dataset.i === k));
    $('#vdRt').textContent = `Rép. ${k + 1} : chiffres`; $('#vdCt').textContent = `Rép. ${k + 1} : contrôles`; $('#vdSub').textContent = `${vaVueTxt(r.vue || { diagonale: 'biais' }[F.vue] || F.vue)} · rép. ${k + 1} sur ${R.length}`;
    $('#vdSc').textContent = r.valid ? r.score : '✗';
    const vmax = vaPeakSpeed(tl, r, deg), f2 = n => n == null ? '–' : String(n).replace('.', ',');
    $('#vdNum').innerHTML = [[F.inv ? 'Aller' : 'Descente', f2(r.d1) + ' s'], [F.inv ? 'Retour' : 'Remontée', f2(r.d2) + ' s'], [F.inv ? 'Angle atteint' : 'Angle au plus bas', Math.round(deg(r.min)) + '°'], ['Vitesse angulaire max', vmax ? vmax + ' °/s' : '–'], ...(r.vm ? [['Vitesse moy. de poussée', f2(r.vm) + ' m/s'], ['Pic de vitesse', f2(r.vx) + ' m/s']] : [])].map(([a, b2]) => `<div><small>${a}</small><b>${b2}</b></div>`).join('');
    $('#vdCk').innerHTML = CK.map(c2 => { const o = c2.ok(r); return o == null ? '' : `<div><i class="${o ? 'ok' : 'ko'}"></i><span>${c2.ctrl}</span><b class="mu">${c2.val ? c2.val(r, deg) : ''}</b></div>`; }).join('');
  };
  const drawChart = t => {
    if (!ch) return; const W = ch.clientWidth * 2, H = 220; if (ch.width !== W) { ch.width = W; ch.height = H; }
    const g = ch.getContext('2d'), pts = tl.filter(f => f[25] != null); g.clearRect(0, 0, W, H); if (pts.length < 2) return;
    const T0 = pts[0][0], T1 = Math.max(pts[pts.length - 1][0], T0 + 1), vals = pts.map(f => deg(f[25])), lo = Math.min(...vals, deg(F.seuils.basCible)) - 8, hi = Math.max(...vals) + 8;
    const X = tt => (tt - T0) / (T1 - T0) * (W - 20) + 10, Y = a => H - 24 - (a - lo) / (hi - lo) * (H - 40);
    const yC = Y(deg(F.seuils.basValide)), yB = Y(deg(F.seuils.basCible) - (F.inv ? -20 : 20));
    g.fillStyle = 'rgba(45,212,191,.12)'; g.fillRect(0, Math.min(yC, yB), W, Math.abs(yB - yC));
    R.forEach((r, i) => { const a = X(r.t0), b2 = X(r.t1); if (i === VA_RP.cur) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(a, 0, b2 - a, H); } g.fillStyle = '#94a3b8'; g.font = '22px system-ui'; g.fillText(String(i + 1), a + 2, 22); });
    g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#2dd4bf'; g.beginPath(); pts.forEach((f, i) => { const px = X(f[0]), py = Y(deg(f[25])); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
    const px = X(t); g.strokeStyle = '#f5c451'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, 0); g.lineTo(px, H); g.stroke();
    const f = tl[frameAt(t)]; if (f && f[25] != null) { g.fillStyle = '#f5c451'; g.beginPath(); g.arc(px, Y(deg(f[25])), 9, 0, 7); g.fill(); }
  };
  const draw = () => {
    if (!VA_RP) return; const W = vid.videoWidth, H = vid.videoHeight; if (W && (c.width !== W || c.height !== H)) { c.width = W; c.height = H; }
    x.clearRect(0, 0, c.width, c.height); const t = vid.currentTime * 1000, fi = frameAt(t), f = tl[fi];
    const k = repAt(t); if (k !== VA_RP.cur && k >= 0) showRep(k); const r = R[k];
    // phase en cours
    const p = !r || t < r.t0 || t > r.t1 + 200 ? 0 : t < (r.tMin ?? r.t0) - 120 ? 1 : t < (r.tMin ?? r.t0) + 120 ? 2 : 3;
    document.querySelectorAll('#vdPh span').forEach(e => e.classList.toggle('on', +e.dataset.i === p));
    if (f && Math.abs(f[0] - t) < 300) {
      const P = {}; [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach((kk, i) => { const a = f[1 + i * 2], b2 = f[2 + i * 2]; if (a >= 0) P[kk] = { x: a / 1000 * W, y: b2 / 1000 * H }; });
      if (S.vaSkel !== false) {
        const inRep = r && t >= r.t0 && t <= r.t1, col = inRep ? (r.valid && !r.f.length ? '#a3e635' : '#fbbf24') : '#a3e635'; x.lineWidth = Math.max(3, W / 120); x.lineCap = 'round'; x.strokeStyle = col;
        VA_BONES.forEach(([a, b2]) => { if (P[a] && P[b2]) { x.beginPath(); x.moveTo(P[a].x, P[a].y); x.lineTo(P[b2].x, P[b2].y); x.stroke(); } });
        x.fillStyle = '#fff'; Object.values(P).forEach(q => { x.beginPath(); x.arc(q.x, q.y, x.lineWidth * .9, 0, 7); x.fill(); });
        // repères numérotés (même numéro que la liste « En direct »)
        const rad = Math.max(13, W / 32); x.font = `bold ${Math.round(rad * 1.2)}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle';
        CK.filter(c2 => c2.live).forEach((c2, i) => { const q = c2.at(P); if (!q) return; const sg = i % 2 ? -1 : 1, ox = q.x + sg * rad * 1.7, oy = q.y - rad * .5; x.strokeStyle = 'rgba(163,230,53,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(q.x, q.y); x.lineTo(ox, oy); x.stroke(); x.fillStyle = '#a3e635'; x.beginPath(); x.arc(ox, oy, rad, 0, 7); x.fill(); x.fillStyle = '#0b0f0e'; x.fillText(String(i + 1), ox, oy + 1); });
      }
      // valeurs en direct
      if (f[25] != null) { const a = Math.round(deg(f[25])), pf = tl[Math.max(0, fi - 2)], sp = pf && pf[25] != null && f[0] > pf[0] ? Math.round((deg(f[25]) - deg(pf[25])) / ((f[0] - pf[0]) / 1000)) : 0; const eA = $('#vdA'), eV = $('#vdV'); if (eA) eA.textContent = a;
        const ki = { ep: [1, 2], co: [3, 4], po: [5, 6], ha: [7, 8] }[F.vp], pxm = v.va.pxm, W0 = v.va.W, H0 = v.va.H;
        const kp = fr0 => { if (!ki) return null; const q = ki.map(n => [fr0[1 + (n - 1) * 2], fr0[2 + (n - 1) * 2]]).filter(z => z[0] >= 0); return q.length ? [q.reduce((s0, z) => s0 + z[0], 0) / q.length / 1000 * W0, q.reduce((s0, z) => s0 + z[1], 0) / q.length / 1000 * H0] : null; };
        const k1 = pxm && W0 && pf ? kp(f) : null, k0 = k1 ? kp(pf) : null, ms = k0 && f[0] > pf[0] ? Math.hypot(k1[0] - k0[0], k1[1] - k0[1]) / pxm / ((f[0] - pf[0]) / 1000) : null;
        if (eV) { if (ms != null) { eV.textContent = ms.toFixed(2).replace('.', ','); $('#vdVa').textContent = 'm/s ' + (Math.abs(sp) < 8 ? '·' : (sp < 0) !== !!F.inv ? '▼' : '▲'); } else { eV.textContent = Math.abs(sp); $('#vdVa').textContent = '°/s ' + (Math.abs(sp) < 8 ? '·' : (sp < 0) !== !!F.inv ? '▼' : '▲'); } } }
      CK.filter(c2 => c2.live).forEach((c2, i) => { const e = $('#vdL' + i); if (e) { const lv = c2.live(f, deg); e.textContent = lv == null ? '–' : lv.t; e.className = lv && lv.bad ? 'ko' : ''; } });
    }
    drawChart(t); VA_RP.raf = requestAnimationFrame(draw);
  };
  showRep(0); draw(); if (at != null) vid.addEventListener('loadedmetadata', () => vaSeek(at), { once: true });
}
// vitesse angulaire max pendant une répétition (°/s), depuis la courbe enregistrée
function vaPeakSpeed(tl, r, deg) { let mx = 0; for (let i = 1; i < tl.length; i++) { const a = tl[i], b = tl[i - 1]; if (a[0] < r.t0 || a[0] > r.t1 || a[25] == null || b[25] == null || a[0] <= b[0]) continue; mx = Math.max(mx, Math.abs((deg(a[25]) - deg(b[25])) / ((a[0] - b[0]) / 1000))); } return mx ? Math.round(mx) : null; }
// contrôles de l'exercice : repère sur le corps, valeur en direct, verdict par répétition
function vaChecks4(F) {
  const K = VA_METRIC[F.metric], mid = (P, a, b) => P[a] && P[b] ? { x: (P[a].x + P[b].x) / 2, y: (P[a].y + P[b].y) / 2 } : P[a] || P[b] || null;
  const J = { ge: [25, 26], co: [13, 14], ha: [23, 24], ep: [11, 12], ch: [27, 28] }, A = [];
  const art = VA_ART[F.metric];
  A.push({ nom: `Angle ${art === 'épaule' ? 'de l’épaule' : 'du ' + art}`, ctrl: F.inv ? 'Amplitude atteinte' : 'Profondeur atteinte', at: P => { const j = J[K[1]]; return P[j[0]] || P[j[1]]; }, live: (f, deg) => f[25] == null ? null : { t: Math.round(deg(f[25])) + '°' }, ok: r => r.valid, val: (r, deg) => Math.round(deg(r.min)) + '°' });
  if (F.buste) A.push({ nom: F.metric === 'coude' ? 'Buste (balancement)' : 'Inclinaison du buste', ctrl: 'Buste maîtrisé', at: P => mid(P, 11, 12), live: f => f[26] == null ? null : { t: Math.round(f[26]) + '°', bad: !F.balance && f[26] > F.buste }, ok: r => r.tilt == null || (r.nj || []).includes('buste') ? null : !r.f.includes('buste'), val: r => r.tilt != null ? r.tilt + '°' : '' });
  if (F.sym) A.push({ nom: 'Écart gauche / droite', ctrl: 'Côtés équilibrés', at: P => mid(P, 23, 24), live: f => f[27] == null ? null : { t: Math.round(f[27]) + '°', bad: f[27] > 28 }, ok: r => r.sym == null || (r.nj || []).includes('asym') ? null : !r.f.includes('asym'), val: r => r.sym != null ? r.sym + '°' : '' });
  if (F.gainage) A.push({ nom: 'Alignement du corps', ctrl: 'Corps gainé', at: P => mid(P, 23, 24), live: f => f[28] == null ? null : { t: Math.round(f[28] * 100) + ' %', bad: Math.abs(f[28]) > .16 }, ok: r => r.sag == null ? null : !r.f.includes('hanches') && !r.f.includes('fesses'), val: r => r.sag != null ? Math.round(r.sag * 100) + ' %' : '' });
  if (F.metric === 'genou') A.push({ nom: 'Talons', ctrl: 'Talons au sol', at: P => P[27] || P[28], live: f => f[29] == null || A.hb == null ? null : { t: f[29] - A.hb > .5 ? 'décollés' : 'au sol', bad: f[29] - A.hb > .5 }, ok: r => r.heel == null ? null : !r.f.includes('talons'), val: () => '' });
  if (F.rapide) A.push({ nom: 'Tempo', ctrl: 'Descente contrôlée', ok: r => r.d1 == null ? null : !r.f.includes('rapide'), val: r => r.d1 != null ? String(r.d1).replace('.', ',') + ' s' : '' });
  return A;
}
let VA_RP = null;
function vaSeek(ms) { const v = $('#vrV'); if (v) { v.currentTime = ms / 1000; v.play().catch(() => {}); } }
function vaSpeed() { const v = $('#vrV'), b = $('#vrSp'); if (!v) return; v.playbackRate = v.playbackRate === 1 ? .5 : 1; b.textContent = '×' + String(v.playbackRate).replace('.', ','); }
function vaReplayClose() { if (VA_RP) { cancelAnimationFrame(VA_RP.raf); URL.revokeObjectURL(VA_RP.u); } VA_RP = null; const d = $('#vrp'); if (d) d.remove(); }
async function vaVidDel(id) { if (!(await ask('Supprimer cette vidéo ?\n\nElle sera effacée de ton téléphone. Le résumé reste dans ton historique.', { ok: 'Supprimer' }))) return; const v = (S.videos || []).find(x => x.id === id); if (v) { delPhoto(v.key); delPhoto(v.key + '_p'); S.videos = S.videos.filter(x => x !== v); save(); } vaReplayClose(); toast('Vidéo supprimée'); }

// ---------- progression (onglet Progrès) : score, amplitude et vitesse par exercice, séance après séance ----------
function vaHist() {
  const H = {}; (S.sessions || []).forEach(se => (se.items || []).forEach(it => (it.sets || []).forEach(z => { const a = z.va; if (!a || !a.fk || !VA_FICHES[a.fk]) return; (H[a.fk] = H[a.fk] || []).push({ date: se.date, score: a.score, ampl: a.ampl, vm: a.vm, n: z.reps, vid: a.vid }); })));
  Object.values(H).forEach(L0 => L0.sort((a, b) => a.date.localeCompare(b.date))); return H;
}
function vaSpark(vals, w = 110, h = 30) { const V = vals.filter(x => x != null); if (V.length < 2) return ''; const lo = Math.min(...V) - 2, hi = Math.max(...V) + 2, X = i => 3 + i / (V.length - 1) * (w - 6), Y = x => h - 3 - (x - lo) / (hi - lo || 1) * (h - 6);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline fill="none" stroke="#2dd4bf" stroke-width="2.5" stroke-linejoin="round" points="${V.map((x, i) => X(i).toFixed(1) + ',' + Y(x).toFixed(1)).join(' ')}"/><circle cx="${X(V.length - 1)}" cy="${Y(V[V.length - 1])}" r="3.5" fill="#f5c451"/></svg>`; }
function vaProgressCard() {
  const H = vaHist(), K = Object.keys(H); if (!K.length) return '';
  return `<div class="card"><b>📹 Analyse vidéo : ta progression</b>${K.map(k => { const L0 = H[k].slice(-12), a = L0[L0.length - 1], b = L0[L0.length - 2], d = b ? a.score - b.score : 0;
    return `<button class="li" style="margin-top:8px" onclick="vaProgSheet('${k}')"><span class="t"><b>${esc(VA_FICHES[k].nom)}</b><small>score ${a.score}${b ? ` (${d >= 0 ? '+' : ''}${d})` : ''} · amplitude ${a.ampl} %${a.vm ? ' · ' + String(a.vm).replace('.', ',') + ' m/s' : ''} · ${L0.length} série${L0.length > 1 ? 's' : ''}</small></span>${vaSpark(L0.map(x => x.score))}</button>`; }).join('')}</div>`;
}
function vaProgSheet(k) {
  const L0 = (vaHist()[k] || []).slice().reverse(), F = VA_FICHES[k], best = L0.reduce((m, x) => x.score > (m ? m.score : -1) ? x : m, null);
  const row = (lab, vals, unit) => vals.filter(x => x != null).length >= 2 ? `<div class="row" style="justify-content:space-between;margin-top:8px"><span class="small">${lab}</span>${vaSpark(vals.slice().reverse(), 150, 34)}<b class="small">${vals[0] == null ? '–' : String(vals[0]).replace('.', ',') + unit}</b></div>` : '';
  sheet(`<h2>${esc(F.nom)}</h2><p class="mu small">Tes séries analysées, de la plus récente à la plus ancienne.</p>
    <div class="card">${row('Score', L0.map(x => x.score), '/100')}${row('Amplitude', L0.map(x => x.ampl), ' %')}${row('Vitesse de poussée', L0.map(x => x.vm ?? null), ' m/s')}${best ? `<div class="mu tiny" style="margin-top:8px">Meilleure série : ${best.score}/100 le ${fmtDate(best.date, { day: 'numeric', month: 'long' })}.</div>` : ''}</div>
    ${L0.slice(0, 20).map(x => `<div class="li" ${x.vid && (S.videos || []).some(v => v.id === x.vid) ? `onclick="closeSheet();vaReplay('${x.vid}')" role="button"` : ''}><span class="t"><b>${fmtDate(x.date, { day: 'numeric', month: 'short' })} · ${x.n} rép.</b><small>score ${x.score} · amplitude ${x.ampl} %${x.vm ? ' · ' + String(x.vm).replace('.', ',') + ' m/s' : ''}</small></span>${x.vid && (S.videos || []).some(v => v.id === x.vid) ? ic('play') : ''}</div>`).join('')}`);
}

// ---------- réglages (Profil) et licences ----------
function vaSettingsHtml() {
  return `<h3 class="sec">Analyse vidéo <span class="pill">bêta</span></h3><div class="card">
    <label class="row tgl"><span style="flex:1">Conseils à la voix</span><input type="checkbox" ${S.vaVoice !== false ? 'checked' : ''} onchange="S.vaVoice=this.checked;save()"></label>
    <label class="row tgl"><span style="flex:1">La voix compte mes répétitions</span><input type="checkbox" ${S.vaCount !== false ? 'checked' : ''} onchange="S.vaCount=this.checked;save()"></label>
    <label class="row tgl"><span style="flex:1">Départ et fin automatiques <small class="mu">(3-2-1 quand tu es en place, fin après 8 s sans bouger)</small></span><input type="checkbox" ${S.vaAuto !== false ? 'checked' : ''} onchange="S.vaAuto=this.checked;save()"></label>
    <div class="row" style="justify-content:space-between;margin:8px 0"><span class="small" style="flex:1">Suivi du corps</span><div class="chips"><button class="chip ${S.vaModel !== 'rapide' ? 'on' : ''}" onclick="S.vaModel='precis';save();render()">Précis</button><button class="chip ${S.vaModel === 'rapide' ? 'on' : ''}" onclick="S.vaModel='rapide';save();render()">Rapide</button></div></div>
    <div class="mu tiny" style="margin:-4px 0 6px">« Précis » suit mieux le corps ; « Rapide » pour les téléphones anciens.</div>
    <label class="row tgl"><span style="flex:1">Afficher le squelette</span><input type="checkbox" ${S.vaSkel !== false ? 'checked' : ''} onchange="S.vaSkel=this.checked;save()"></label>
    <label class="row tgl"><span style="flex:1">Garder la vidéo de la série <small class="mu">(sur ton téléphone, pour la revoir)</small></span><input type="checkbox" ${S.vaRec !== false ? 'checked' : ''} onchange="S.vaRec=this.checked;save()"></label>
    <div class="grid2" style="margin-top:6px"><button class="btn sm" onclick="vaVideos()">Mes séries filmées</button><button class="btn sm" onclick="S.vaCal={};save();toast('Calibrations effacées : elles se referont à la prochaine série')">Refaire les calibrations</button></div>
    <button class="btn sm ghost w" style="margin-top:6px" onclick="vaLicences()">Licences</button></div>`;
}
function vaLicences() {
  sheet(`<h2>Licences</h2><p class="small" style="line-height:1.55"><b>MediaPipe Tasks Vision 0.10.35</b> et le modèles <b>Pose Landmarker (full et lite)</b> — © Google LLC, sous licence Apache 2.0. Utilisés sans modification, hébergés par Bogatyr ; l’analyse se fait sur ton téléphone.</p>
    <p class="small" style="line-height:1.55">Polices <b>Russo One</b>, <b>Oswald</b>, <b>Ruslan Display</b>, <b>Noto Emoji</b> : SIL Open Font License 1.1.</p>
    <p class="small" style="line-height:1.55">Les fiches d’exercices, le moteur de comptage, les conseils et l’interface sont créés par Bogatyr.</p>
    <a class="btn w" href="mp/LICENSE-mediapipe.txt" target="_blank" rel="noopener">Lire la licence Apache 2.0</a>`);
}
