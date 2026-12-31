// ===================== Sauvegarde, export, import =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// écriture principale : synchrone, avec nouvelle tentative allégée si la mémoire est pleine
function saveNow() {
  try { careLog(); } catch (e) {}
  S._ts = Date.now(); MEMO.k = null; let txt = JSON.stringify(S); // MEMO : les calculs mémorisés seront refaits
  try { localStorage.setItem(KEY, txt); SV.last = S._ts; SV.err = ''; }
  catch (e) {
    // allège : courbes de pouls détaillées (recalculables depuis le fichier de la montre)
    try { S.sessions.forEach(s => { if (s.hrd && s.hrd.pts) delete s.hrd.pts; }); txt = JSON.stringify(S); localStorage.setItem(KEY, txt); SV.last = S._ts; SV.err = ''; }
    catch (e2) { SV.err = 'plein'; toast('⚠️ Mémoire du navigateur pleine : la copie de secours garde tes données, mais fais une sauvegarde (Moi › Données).', 6000); }
  }
  clearTimeout(SV.t); SV.t = setTimeout(svMirror, 800);
  if (typeof syncSoon === 'function') { syncSoon(); pushRefresh(); coachSoon(); } // copie de secours un peu après (regroupe les enregistrements rapprochés)
}
// au démarrage : récupère la copie de secours si elle est plus complète ou plus récente
async function storageBoot() {
  try { if (navigator.storage && navigator.storage.persist) { SV.persisted = await navigator.storage.persisted(); if (!SV.persisted) SV.persisted = await navigator.storage.persist(); } } catch (e) {}
  try {
    const txt = await svGet('state'); if (!txt) { svMirror(); return; }
    const o = JSON.parse(txt); if (!o || o.v !== 3) return;
    const newer = (o._ts || 0) > (S._ts || 0) + 2000, richer = svCount(o) > svCount(S);
    if (SV.corrupt || (!S._ts && richer) || (newer && svCount(o) >= svCount(S))) {
      S = migrate(Object.assign(blank(), o)); progReinstall(); saveNow(); render();
      toast(`🛟 Progression restaurée depuis la copie de secours (${(o.sessions || []).length} séances).`, 5000);
    } else svMirror();
  } catch (e) {} finally { setTimeout(liveResumeCheck, 900); setTimeout(progRescue, 1500); } /* v19.2 : après l’affichage de l’accueil, pour que la fenêtre ne soit pas recouverte */ // la séance en cours est toujours proposée à la reprise, même sans copie de secours
}
// enregistre tout dès que l’appli passe en arrière-plan (appel, verrouillage, changement d’appli)
function flushAll() { try { if (L) livePersist(); if (TS) testPersist(); localStorage.setItem(KEY, JSON.stringify(S)); svMirror(); } catch (e) {} }
// ---------- état de la sauvegarde (profil) ----------
async function saveStatusHtml() {
  let snaps = []; try { snaps = (await svKeys()).filter(x => /^snap-/.test(x)).sort().reverse(); } catch (e) {}
  const st = SV.persisted, sa = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return `<div class="mu small" style="line-height:1.7">${SV.err === 'plein' ? '⚠️ Mémoire pleine : fais une sauvegarde fichier' : `✅ Progression enregistrée automatiquement${SV.last ? ' (' + new Date(SV.last).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ')' : ''}`}<br>
    ${SV.mirror || snaps.length ? `✅ Copie de secours sur l’appareil · ${snaps.length} copie(s) datée(s)` : '⏳ Copie de secours en cours'}<br>
    ${st ? '✅ Stockage protégé : le navigateur ne l’effacera pas' : sa ? 'ℹ️ Appli installée sur l’écran d’accueil : données conservées' : (IOS ? '⚠️ <b>Installe l’appli sur l’écran d’accueil</b> (Safari › Partager › Sur l’écran d’accueil) : sinon Safari peut effacer les données d’un site non visité pendant 7 jours.' : '⚠️ <b>Installe l’appli</b> (Chrome › menu ⋮ › Installer l’application) : le stockage sera mieux protégé.')}</div>
    ${snaps.length ? `<details open style="margin-top:8px"><summary class="mu small">Revenir à une copie précédente</summary>${snaps.map(k => `<button class="li" onclick="snapRestore('${k}')"><span class="t"><b>${fmtDate(k.slice(5), { weekday: 'long', day: 'numeric', month: 'long' })}</b><small>Copie automatique du jour</small></span>${ic('right')}</button>`).join('')}</details>` : ''}`;
}
async function snapRestore(k) {
  try { const o = JSON.parse(await svGet(k)); if (!o || o.v !== 3) throw 0;
    if (!await ask(`Revenir à la copie du ${fmtDate(k.slice(5), { day: 'numeric', month: 'long' })} (${(o.sessions || []).length} séances) ? Les changements faits après seront perdus.`)) return;
    await svPut('avant-restauration', JSON.stringify(S)); S = migrate(Object.assign(blank(), o)); progReinstall(); saveNow(); render(); toast('🛟 Copie restaurée');
  } catch (e) { toast('Copie illisible'); }
}
// ---------- 9. transfert vers un autre téléphone par QR codes (sans serveur) ----------
function loadVendor(src) { return new Promise((r, j) => { if (document.querySelector(`script[data-v="${src}"]`)) return r(); const s = document.createElement('script'); s.src = src; s.dataset.v = src; s.onload = r; s.onerror = () => j(new Error('chargement')); document.head.appendChild(s); }); }
// ---------- Rappel de sauvegarde mensuel (les données ne vivent que sur le téléphone) ----------
function backupDue() {
  const L = S.sessions || []; if (L.length < 5) return false;
  if (S.bkSnooze && S.bkSnooze > today()) return false;
  const last = S.lastBackup || L.map(s => s.date).sort()[0]; return (Date.now() - parseD(last)) / 864e5 >= 30;
}
function backupCard() {
  if (!backupDue()) return '';
  const d = S.lastBackup ? `Dernière sauvegarde : ${fmtDate(S.lastBackup, { day: 'numeric', month: 'long' })}.` : 'Aucune sauvegarde pour l’instant.';
  return `<div class="card bk-card"><div class="row" style="gap:12px;align-items:flex-start"><span style="font-size:26px">💾</span><div style="flex:1"><b>Sauvegarde ton historique</b><div class="mu small" style="margin-top:2px">${d} Tes ${S.sessions.length} séances ne sont que sur ce téléphone : garde une copie dans Fichiers ou iCloud.</div></div></div>
    <div class="grid2" style="margin-top:12px"><button class="btn pri" onclick="exportData()">💾 Sauvegarder</button><button class="btn ghost" onclick="S.bkSnooze=ymd(new Date(Date.now()+7*864e5));save();render()">Plus tard</button></div></div>`;
}
/* droit à l’effacement : tout, partout */
async function wipeAll() {
  if (!await ask('Supprimer TOUTES tes données ?\n\nSur ce téléphone : profil, santé, séances, photos, tracés, réglages.\nSur le serveur : sauvegarde en ligne, rappels, classement, coach, Strava.\n\nConseil : fais d’abord une sauvegarde (Tout sauvegarder) si tu veux les garder.')) return;
  if (!await ask('Dernière confirmation : tout effacer définitivement ?')) return;
  toast('Effacement en cours…', 6000);
  let bad = 0; for (const [k] of PRIV_KINDS) { try { if (!(await privRevokeRaw(k))) bad++; } catch (e) { bad++; } }
  if (bad && !await ask('⚠️ Le serveur ne répond pas : tes données en ligne n’ont pas pu être effacées.\n\nSi tu effaces ce téléphone maintenant, tu ne pourras plus les supprimer depuis l’appli. Annule et réessaie avec du réseau (conseillé), ou continue quand même.', { ok: 'Effacer quand même', no: 'Annuler', danger: 1 })) return;
  try { Object.keys(localStorage).filter(k => /^(apexfit|bogatyr|bog_)/i.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  for (const db of ['apexfit', 'apexfit-save']) { try { indexedDB.deleteDatabase(db); } catch (e) {} }
  try { sessionStorage.clear(); } catch (e) {}
  S = blank(); try { localStorage.removeItem(KEY); } catch (e) {}
  alert('Toutes tes données ont été effacées.'); location.reload();
}
function save() { saveNow(); } // v5.4 : stockage principal + copie de secours (voir v54.js)
function saveReady(after) {
  const r = {}; $$('.rq').forEach(d => { const b = d.querySelector('button.on'); r[d.dataset.k] = b ? +b.querySelector('b').textContent : 3; });
  S.ready = S.ready || {}; S.ready[today()] = r; save(); closeSheet(); const t = readyToday(); toast(`${MODE[t.mode][0]} ${MODE[t.mode][1]} : ${t.mode === 'go' ? 'go !' : t.mode === 'light' ? 'séance allégée' : 'récupération'}`, 3200); render();
  if (after) startAdapted();
}
function loadStats() {
  const now = new Date(), d0 = n => { const d = new Date(now); d.setDate(d.getDate() - n); return ymd(d); };
  const L = S.sessions.filter(x => x.date <= d0(0)), acute = L.filter(x => x.date > d0(7)).reduce((a, x) => a + sLoad(x), 0);
  // v18.3 : la moyenne de 4 semaines est divisée par le nombre de semaines réellement couvertes par ton historique
  // (avant : toujours par 4, ce qui sous-estimait l'habitude des nouveaux et mettait la jauge dans le rouge à tort)
  const first = L.reduce((a, x) => x.date < a ? x.date : a, d0(0)), span = Math.min(28, Math.round((Date.parse(d0(0)) - Date.parse(first)) / 864e5) + 1);
  const chronic = span >= 7 ? L.filter(x => x.date > d0(28)).reduce((a, x) => a + sLoad(x), 0) / (span / 7) : 0;
  const ratio = chronic ? acute / chronic : null, hist = span >= 21;
  return { acute: Math.round(acute), chronic: Math.round(chronic), ratio, hist, span };
}
// lecteur FIT minimal : messages « session » (18), sinon points (20) pour reconstituer l'activité
function parseFIT(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), hs = u8[0];
  if (u8.length < 14 || String.fromCharCode(u8[8], u8[9], u8[10], u8[11]) !== '.FIT') throw new Error('Fichier FIT invalide');
  const end = Math.min(u8.length, hs + dv.getUint32(4, true)), defs = {}, sessions = [], rec = { t0: null, t1: null, dist: null, hr: [], hs: [] };
  let p = hs, lastTs = 0;
  const rd = (o, size, le) => size === 1 ? dv.getUint8(o) : size === 2 ? dv.getUint16(o, le) : size === 4 ? dv.getUint32(o, le) : null;
  const INV = { 1: 0xFF, 2: 0xFFFF, 4: 0xFFFFFFFF };
  while (p < end) {
    const h = u8[p++];
    if (h & 0x80) { const def = defs[(h >> 5) & 3]; if (!def) break; p += def.len; continue; }
    if (h & 0x40) {
      const loc = h & 0x0F, dev = h & 0x20; p++; const le = u8[p++] === 0, gnum = le ? dv.getUint16(p, true) : dv.getUint16(p, false); p += 2;
      const n = u8[p++], f = []; let len = 0;
      for (let i = 0; i < n; i++) { f.push({ num: u8[p], size: u8[p + 1] }); len += u8[p + 1]; p += 3; }
      if (dev) { const nd = u8[p++]; for (let i = 0; i < nd; i++) { len += u8[p + 1]; p += 3; } }
      defs[loc] = { gnum, le, f, len }; continue;
    }
    const def = defs[h & 0x0F]; if (!def) break;
    let o = p; const v = {};
    for (const fd of def.f) { if ([1, 2, 4].includes(fd.size)) { const x = rd(o, fd.size, def.le); if (x !== INV[fd.size]) v[fd.num] = x; } o += fd.size; }
    if (v[253] != null) lastTs = v[253];
    if (def.gnum === 18) sessions.push({ start: v[2] != null ? v[2] : v[253], sport: v[5], sub: v[6], el: v[7] != null ? v[7] / 1000 : null, tm: v[8] != null ? v[8] / 1000 : null, dist: v[9] != null ? v[9] / 100 : null, kcal: v[11], hr: v[16], hrmax: v[17], asc: v[22], pw: v[20], pmax: v[21], np: v[34], cad: v[18] });
    if (def.gnum === 20 && v[253] != null) { if (v[0] != null && v[1] != null && v[0] !== 0x7FFFFFFF && v[0] !== -0x80000000) { const sc = x => (x > 0x7FFFFFFF ? x - 0x100000000 : x) * 180 / 2147483648, al = v[78] != null ? v[78] / 5 - 500 : v[2] != null ? v[2] / 5 - 500 : null; (rec.trk = rec.trk || []).push([sc(v[0]), sc(v[1]), al, v[253]]); } if (rec.t0 == null) rec.t0 = v[253]; rec.t1 = v[253]; if (v[5] != null) rec.dist = v[5] / 100; if (v[3] != null) { rec.hr.push(v[3]); rec.hs.push([(v[253] + 631065600) * 1000, v[3]]); } }
    if (def.gnum === 12 && v[0] != null) rec.sport = v[0];
    if (def.gnum === 20 && v[253] != null) { if (v[7] != null && v[7] < 3000) (rec.pw = rec.pw || []).push([v[253], v[7]]); if (v[4] != null && v[4] < 250) (rec.cd = rec.cd || []).push(v[4]); }
    p += def.len;
  }
  const FE = 631065600; // époque FIT (31/12/1989) en secondes Unix
  const out = sessions.filter(s => s.start != null).map(s => ({ start: new Date((s.start + FE) * 1000), sport: s.sport, sub: s.sub, sec: s.tm || s.el, m: s.dist, kcal: s.kcal, hr: s.hr, hrmax: s.hrmax, asc: s.asc, pw: s.pw, pmax: s.pmax, np: s.np, cad: s.cad }));
  if (!out.length && rec.t0 != null) out.push({ start: new Date((rec.t0 + FE) * 1000), sport: rec.sport, sec: rec.t1 - rec.t0, m: rec.dist, hr: rec.hr.length ? Math.round(rec.hr.reduce((a, b) => a + b, 0) / rec.hr.length) : null });
  if (out.length && rec.pw && rec.pw.length > 30) out[0].pws = rec.pw; if (out.length && rec.cd) out[0].cads = rec.cd; if (out.length && rec.hs.length) out[0].hrs = rec.hs; if (out.length && rec.trk && rec.trk.length > 1) out[0].trk = rec.trk;
  return out;
}
function parseXML(txt) {
  const doc = new DOMParser().parseFromString(txt, 'application/xml'), q = (el, n) => [...el.getElementsByTagName('*')].filter(e => e.localName === n);
  const name = (q(doc, 'name')[0] || {}).textContent || '';
  if (q(doc, 'gpx').length || doc.documentElement.localName === 'gpx') {
    const pts = q(doc, 'trkpt').map(e => ({ ll: [+e.getAttribute('lat'), +e.getAttribute('lon')], ele: +((q(e, 'ele')[0] || {}).textContent || NaN), t: (q(e, 'time')[0] || {}).textContent, hr: +((q(e, 'hr')[0] || {}).textContent || NaN) })).filter(x => x.t);
    if (!pts.length) return [];
    let m = 0, asc = 0; for (let i = 1; i < pts.length; i++) { m += hav(pts[i - 1].ll, pts[i].ll); const d = pts[i].ele - pts[i - 1].ele; if (d > 0.5) asc += d; }
    const hr = pts.map(x => x.hr).filter(x => x > 0);
    return [{ trk: pts.map(x => [x.ll[0], x.ll[1], isNaN(x.ele) ? null : x.ele, new Date(x.t).getTime() / 1000]), start: new Date(pts[0].t), sec: (new Date(pts.at(-1).t) - new Date(pts[0].t)) / 1000, m, asc: Math.round(asc), hrs: pts.filter(x => x.hr > 0).map(x => [new Date(x.t).getTime(), x.hr]), hr: hr.length ? Math.round(hr.reduce((a, b) => a + b, 0) / hr.length) : null, xs: XSPORT((q(doc, 'type')[0] || {}).textContent) || XSPORT(name), name }];
  }
  return q(doc, 'Activity').map(a => {
    const laps = q(a, 'Lap'), num = (el, n) => +((q(el, n)[0] || {}).textContent || 0);
    const hrs = laps.map(l => +((q(l, 'AverageHeartRateBpm')[0] || { textContent: '' }).textContent.trim() || 0)).filter(Boolean);
    const alt = q(a, 'AltitudeMeters').map(e => +e.textContent); let asc = 0; for (let i = 1; i < alt.length; i++) { const d = alt[i] - alt[i - 1]; if (d > 0.5) asc += d; }
    const tps = q(a, 'Trackpoint').map(tp => [new Date((q(tp, 'Time')[0] || {}).textContent).getTime(), +(((q(tp, 'HeartRateBpm')[0] || {}).textContent || '').trim() || 0)]).filter(x => x[1] > 0 && !isNaN(x[0]));
    const trk = q(a, 'Trackpoint').map(tp => { const la = (q(tp, 'LatitudeDegrees')[0] || {}).textContent, lo = (q(tp, 'LongitudeDegrees')[0] || {}).textContent, al = (q(tp, 'AltitudeMeters')[0] || {}).textContent; return la && lo ? [+la, +lo, al ? +al : null, new Date((q(tp, 'Time')[0] || {}).textContent).getTime() / 1000] : null; }).filter(x => x && !isNaN(x[3]));
    return { trk, hrs: tps, start: new Date((q(a, 'Id')[0] || {}).textContent), sec: laps.reduce((s, l) => s + num(l, 'TotalTimeSeconds'), 0), m: laps.reduce((s, l) => s + num(l, 'DistanceMeters'), 0), kcal: laps.reduce((s, l) => s + num(l, 'Calories'), 0), hr: hrs.length ? Math.round(hrs.reduce((x, y) => x + y, 0) / hrs.length) : null, asc: Math.round(asc), xs: XSPORT(a.getAttribute('Sport')), name };
  }).filter(x => !isNaN(x.start));
}
function toSession(a, src) {
  let sport = a.xs || (a.sport != null ? (a.sport === 10 && a.sub === 20 ? 'muscu' : FIT_SPORT[a.sport] || 'autre') : 'autre');
  const P = S.profile, hrmax = 220 - (+P.age || 35), pct = a.hr ? a.hr / hrmax : 0;
  const rpe = !pct ? 5 : pct < .6 ? 3 : pct < .7 ? 4 : pct < .78 ? 5 : pct < .85 ? 6 : pct < .9 ? 7 : 8;
  const sp = SPORTS[sport], s = { id: uid(), date: ymd(a.start), sport, nom: a.name || `${sp.nom} (${src})`, dur: Math.max(1, Math.round((a.sec || 0) / 60)), rpe, notes: '',
    ext: { src, start: a.start.toISOString().slice(0, 16), hr: a.hr || null, hrmax: a.hrmax || null, kcal: a.kcal || null } };
  if (sp.dist && a.m) s.dist = sp.dist === 'm' ? Math.round(a.m) : +(a.m / 1000).toFixed(2);
  if (sp.deniv && a.asc) s.deniv = Math.round(a.asc);
  const TK = trkFromImport(a); if (TK && TK.length > 1) { s.trk = TK.length; trkPut(s.id, TK); }
  return s;
}
async function importFiles(files) {
  const out = $('#impOut'); let added = 0, dup = 0, bad = 0, seen = 0;
  const known = new Set(S.sessions.filter(x => x.ext).map(x => x.ext.start + x.sport));
  const src = $('#impSrc') ? $('#impSrc').value : 'fichier';
  const take = (acts) => acts.forEach(a => { if (!a.start || isNaN(a.start) || !a.sec) return; if (wtTwin(a.start)) { dup++; return; } const s = pwApply(toSession(a, src), a), k = s.ext.start + s.sport; if (known.has(k)) { dup++; return; } known.add(k); S.sessions.push(s); if (!S.profile.sports.includes(s.sport)) S.profile.sports.push(s.sport); added++; });
  const one = async (name, data) => {
    seen++; if (out && seen % 10 === 0) out.innerHTML = `<div class="aiload"><i></i><i></i><i></i> ${seen} fichiers lus…</div>`;
    try {
      if (/\.gz$/i.test(name)) { data = await gunzip(data); name = name.replace(/\.gz$/i, ''); }
      if (/\.fit$/i.test(name)) take(parseFIT(data)); else take(parseXML(new TextDecoder().decode(data)));
    } catch (e) { bad++; }
  };
  if (out) out.innerHTML = '<div class="aiload"><i></i><i></i><i></i> Lecture des fichiers…</div>';
  for (const f of files) {
    try {
      if (/\.zip$/i.test(f.name)) { for await (const z of zipEntries(f)) await one(z.name, z.data); }
      else await one(f.name, new Uint8Array(await f.arrayBuffer()));
    } catch (e) { bad++; }
  }
  save(); render();
  const msg = `${added} activité${added > 1 ? 's' : ''} importée${added > 1 ? 's' : ''}${dup ? ` · ${dup} déjà présente${dup > 1 ? 's' : ''}` : ''}${bad ? ` · ${bad} fichier${bad > 1 ? 's' : ''} illisible${bad > 1 ? 's' : ''}` : ''}`;
  if (out) out.innerHTML = `<div class="tip">${added ? '✅' : 'ℹ️'} ${msg}</div>`; toast((added ? '⌚ ' : '') + msg, 3500); if (added) confetti(60);
}
function openConnect() {
  const imp = S.sessions.filter(x => x.ext), bySrc = s => imp.filter(x => x.ext.src === s).length;
  sheet(`<h2>⌚ Garmin & Strava</h2><p class="mu small">Importe tes activités : elles comptent dans tes statistiques, ton calendrier et la charge suivie par le coach.</p>
    <div class="card"><b>📸 Depuis des captures d’écran</b><p class="mu small" style="margin:6px 0 10px;line-height:1.5">Le plus simple : capture le résumé de l’activité (distance, durée, date), et la courbe du pouls si tu veux. Tout est lu sur ton téléphone.</p>
      <label class="btn pri w">${ic('plus')}Choisir les captures${capInput()}</label></div>
    <div class="card"><b>Importer des fichiers</b><p class="mu small" style="margin:6px 0 10px">Formats : .fit, .gpx, .tcx, .zip, .gz. Plusieurs fichiers ou une archive complète d’un coup.</p>
      <label class="f">Provenance</label><select class="in" id="impSrc"><option value="garmin">Garmin</option><option value="strava">Strava</option><option value="fichier">Autre (montre, appli…)</option></select>
      <label class="btn w" style="margin-top:12px">${ic('plus')}Choisir les fichiers<input type="file" multiple accept=".fit,.gpx,.tcx,.zip,.gz,application/zip,application/gzip,application/octet-stream" style="display:none" onchange="importFiles([...this.files]);this.value=''"></label>
      <div id="impOut" style="margin-top:10px"></div>
      ${imp.length ? `<p class="mu tiny" style="margin-top:8px">Déjà importées : ${imp.length} (Garmin ${bySrc('garmin')}, Strava ${bySrc('strava')}, autres ${bySrc('fichier')}). <a style="color:#fda4af" onclick="ask('Supprimer les ${imp.length} activités importées ?').then(o=>{if(o){S.sessions=S.sessions.filter(x=>!x.ext);save();closeSheet();render();toast('Activités importées supprimées')}})">Tout supprimer</a></p>` : ''}</div>
    <details class="card"><summary><b>🟦 Depuis Garmin Connect</b></summary><ol class="small" style="padding-left:18px;line-height:1.6;margin-top:8px">
      <li><b>Une activité</b> : sur connect.garmin.com, ouvre l’activité → ⚙️ → « Exporter l’original » (fichier .zip) puis importe-le ici.</li>
      <li><b>Tout l’historique</b> : sur ton compte Garmin, rubrique gestion des données → « Exporter vos données ». Tu reçois un lien par e-mail ; importe l’archive .zip ici.</li>
      <li><b>Astuce</b> : si ta montre synchronise déjà vers Strava, un seul export Strava suffit.</li></ol></details>
    <details class="card"><summary><b>🟧 Depuis Strava</b></summary><ol class="small" style="padding-left:18px;line-height:1.6;margin-top:8px">
      <li><b>Une activité</b> : sur strava.com (navigateur), ouvre l’activité → menu « ⋯ » → « Exporter l’original » ou « Exporter GPX ».</li>
      <li><b>Tout l’historique</b> : Paramètres → Mon compte → « Télécharger ou supprimer votre compte » → « Demander votre archive ». Importe le .zip reçu par e-mail.</li></ol></details>
    <details class="card"><summary><b>Pourquoi pas une connexion automatique ?</b></summary><p class="small" style="line-height:1.55;margin-top:8px">Strava : la connexion existe (Moi › Connexions), mais Strava la limite à quelques comptes par appli et demande un abonnement payant au propriétaire de l’appli. Garmin réserve la sienne aux entreprises. Les captures et les fichiers marchent toujours, sans compte à relier.</p></details>`);
}
// ===================== SAUVEGARDE (fichier, sans service extérieur) =====================
// sécurité : les identifiants finissent dans des onclick="…('id')" → on retire tout caractère qui pourrait en sortir
function cleanId(x) { return String(x).replace(/['"`\\<>&]/g, '').slice(0, 80); } // fonction (et non const) : utilisée au chargement, avant le reste du script
function hardenIds(o, d = 0) {
  if (!o || typeof o !== 'object' || d > 8) return o;
  if (Array.isArray(o)) { o.forEach(x => hardenIds(x, d + 1)); return o; }
  for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string' && /^(id|mv|sport|k|code|wid|pid|prog|tpl|src)$/.test(k)) o[k] = cleanId(v); else if (v && typeof v === 'object') hardenIds(v, d + 1); }
  return o;
}
// séries absurdes (fautes de frappe : -5 répétitions, 9 999 kg) : on les neutralise pour ne pas fausser records et calculs
function fixSets(o) {
  [...(o.sessions || []), ...(o.templates || [])].forEach(s => (s.items || []).forEach(it => (it.sets || []).forEach(z => {
    if (z.reps != null && z.reps !== '' && !(+z.reps >= 0 && +z.reps <= 300)) { z.reps = Math.min(300, Math.round(Math.abs(+z.reps) || 0)); z.fixed = 1; }
    if (z.kg != null && z.kg !== '' && !(+z.kg >= 0 && +z.kg <= 600)) { z.kg = ''; z.fixed = 1; z.pr = false; }
    if (z.sec != null && z.sec !== '' && !(+z.sec >= 0 && +z.sec <= 7200)) { z.sec = Math.min(7200, Math.max(1, Math.abs(+z.sec) || 30)); z.fixed = 1; }
  })));
}
function migrate(o) {
  hardenIds(o); fixSets(o);
  delete o.aiChat; delete o.aiLast; delete o.aiWeek; delete o.aiAuto; delete o.plateOk; (o.sessions || []).forEach(x => { delete x.ai; }); // v18.1 : coach IA retiré
  o.body = o.body || []; o.avail = o.avail || {}; o.weekOk = o.weekOk || {}; o.ready = o.ready || {}; o.specLvl = o.specLvl || {}; o.pain = o.pain || {}; o.badges = o.badges || [];
  o.profile.pratique = (o.profile.pratique || []).map(k => k === 'combat' ? 'boxe' : k).filter(k => SPEC[k]);
  if (o.prog && o.prog.id === 'sp_combat') o.prog.id = 'sp_boxe';
  if (!o.matKb) { o.matKb = 1; const M = o.profile.mat || []; if (M.includes('halteres') && !M.includes('kb')) M.push('kb'); }
  o.defis = o.defis || [];
  [...(o.sessions || []), ...(o.templates || [])].forEach(x => x.sport === 'mobilite' && (x.items || []).forEach(it => { if (it.mv === 'papillon') it.mv = 'papillonmob'; })); // v5 : id en double corrigé
  return o;
}
async function idbAll() { const d = await idb(); return new Promise(r => { const out = {}, q = d.transaction('ph').objectStore('ph').openCursor(); q.onsuccess = () => { const c = q.result; if (c) { out[c.key] = c.value; c.continue(); } else r(out); }; q.onerror = () => r(out); }); }
async function exportData() { bkChoose(); }
// v25.2 : un fichier sans mot de passe ne contient aucune clé (amis, coach, Strava, admin). Le reste est complet.
const bkNoKeys = o => { const c = { ...o, _nokeys: 1 }; ['adminKey', 'social', 'strava', 'myCoach', 'pendCoach', 'pushId', 'syncCode', 'watch'].forEach(k => delete c[k]); c.pushOn = 0; if (c.coach) { c.coach = { ...c.coach }; delete c.coach.space; delete c.coach.old; } return c; };
// restauration d’un tel fichier : les liens déjà présents sur ce téléphone sont gardés
function bkKeepKeys(d, cur) {
  if (!d._nokeys) return d; delete d._nokeys; ['adminKey', 'social', 'strava', 'myCoach', 'pushId', 'pushOn', 'syncCode', 'watch'].forEach(k => { if (cur[k] != null) d[k] = cur[k]; });
  if (cur.coach && cur.coach.space) d.coach = { ...(d.coach || {}), space: cur.coach.space, ...(cur.coach.old ? { old: cur.coach.old } : {}) }; return d;
}
async function exportGo(pw) {
  /* TOUT dans un seul fichier : séances, programmes, tests, pesées, réglages + photos + tracés GPS */
  const ph = {}, raw = {}; let all = {}; try { all = await idbAll(); } catch (e) {}
  for (const [k, v] of Object.entries(all)) { if (/^vid_/.test(k)) continue; try { if (v instanceof Blob) { const u = await toDataURL(v); if (u) ph[k] = u; } else if (typeof v === 'string') ph[k] = v; else raw[k] = v; } catch (e) {} }
  S.lastBackup = today(); save();
  const name = `bogatyr_${(S.profile.prenom || 'sauvegarde').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '_')}_${today()}${pw ? '_chiffre' : ''}.json`;
  const obj = { ...S, syncCode: undefined, _photos: ph, _idb: raw, _exported: new Date().toISOString(), _app: APP_VERSION };
  const file = new File([pw ? JSON.stringify(await bkSeal(obj, pw)) : JSON.stringify(bkNoKeys(obj))], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Sauvegarde Bogatyr' }); toast(pw ? '🔐 Sauvegarde chiffrée prête' : '💾 Sauvegarde prête'); render(); return; } catch (e) { if (e.name === 'AbortError') { render(); return; } }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast('💾 Sauvegarde téléchargée'); render();
}
function importData(f) {
  if (!f) return;
  f.text().then(async t => {
    let d = JSON.parse(t); if (d && d._enc) return bkAskPw(d);
    importObj(d);
  }).catch(() => toast('Fichier invalide'));
}
async function importObj(d) {
  {
    if (!d || d.v !== 3) return toast('Fichier invalide');
    const ph = d._photos || {}, raw = d._idb || {}; delete d._photos; delete d._idb; delete d._exported; delete d._app;
    if (S.sessions.length && !await ask(`Remplacer tes données actuelles (${S.sessions.length} séances) par cette sauvegarde (${(d.sessions || []).length} séances) ?`)) return;
    S = migrate(Object.assign(blank(), bkKeepKeys(d, S))); progReinstall(); save(); try { myExoSync(); } catch (e) {}
    for (const [k, u] of Object.entries(ph)) { try { await idbPut(k, await (await fetch(u)).blob()); } catch (e) {} }
    for (const [k, v] of Object.entries(raw)) { try { await idbPut(k, v); } catch (e) {} }
    render(); toast(`Données restaurées ✅ · ${(d.sessions || []).length} séances, ${Object.keys(raw).filter(k => /^trk_/.test(k)).length} tracés GPS`);
  }
}
function savePain() {
  const n = painRead();
  S.pain = n; save(); closeSheet(); render(); mvSoft($$('#view .hbl .hero-n, #view .hbl .hero-t, #view .today-al, #view .hk b, #view .sc-san .sc-t'));
  if (typeof L !== 'undefined' && L && !L.tplMode && typeof livePainAdapt === 'function') return livePainAdapt(); // v19.3 : la séance en cours s’adapte tout de suite
  if (Object.values(n).some(p => p.lvl >= 4) && !repOn()) return repOffer(); // v22.2 : proposé dès la déclaration
  const bad = Object.entries(n).filter(([, p]) => p.lvl >= 7 || daysSince(p.since) > 7);
  toast(bad.length ? '⚠️ Douleur importante ou durable : demande l’avis d’un professionnel de santé' : Object.values(n).some(p => p.lvl >= 4) ? '🩹 Séances adaptées : exercices concernés retirés' : Object.keys(n).length ? '🩹 Douleur légère notée (moins de 4/10) : tes séances restent les mêmes. Si elle monte, signale-la.' : '✅ Aucune douleur signalée', 4000);
}
async function pack(o) { return b64u(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); }
async function unpack(s) { return JSON.parse(await new Response(new Blob([unb64u(s)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()); }
function normItems(items) { return (items || []).map(it => ({ mv: it.mv, n: it.n || undefined, rest: it.rest || 60, sets: Array.isArray(it.sets) ? it.sets.map(z => ({ reps: z.reps, sec: z.sec })) : Array.from({ length: it.sets || 3 }, () => ({ reps: it.reps, sec: it.sec })) })); }
async function checkShared() {
  const m = location.hash.match(/^#s=([\w-]+)/); if (!m) return;
  try { window.history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
  try {
    const o = await unpack(m[1]); if (!o || !o.sport || !SPORTS[o.sport]) throw 0;
    o.items = o.items ? o.items.filter(it => typeof it.mv === 'string' && /^[\w-]{1,40}$/.test(it.mv) && mvById(it.mv)).slice(0, 20).map(it => ({ mv: it.mv.slice(0, 40), n: it.n ? String(it.n).slice(0, 60) : undefined, rest: clamp(+it.rest || 60, 0, 600), sets: (it.sets || []).slice(0, 10).map(z => ({ reps: z.reps ? clamp(+z.reps, 1, 100) : undefined, sec: z.sec ? clamp(+z.sec, 1, 3600) : undefined })) })) : null;
    o.blocks = o.blocks ? o.blocks.slice(0, 12).map(b => ({ t: String(b.t || '').slice(0, 60), d: String(b.d || '').slice(0, 200) })) : null;
    window.SHARED = o;
    sheet(`<div style="font-size:40px">📩</div><h2>${o.from ? esc(String(o.from).slice(0, 30)) + ' te partage une séance' : 'Séance partagée'}</h2><p class="mu small">${SPORTS[o.sport].ic} <b>${esc(String(o.nom || '').slice(0, 80))}</b></p>
      ${o.items ? `<div class="spl">${o.items.map(it => `<div class="spi">${mvImg(it.mv, 'thumb')}<span><b>${esc(mvName(it))}</b><small>${it.sets.length} × ${it.sets[0] ? (it.sets[0].sec ? secTxt(it.sets[0].sec) : it.sets[0].reps) : ''} · repos ${it.rest} s</small></span></div>`).join('')}</div>` : ''}
      ${o.blocks ? o.blocks.map(b => `<div class="kpi" style="margin-top:6px"><b>${esc(b.t)}</b><div class="small mu">${esc(b.d)}</div></div>`).join('') : ''}
      <div class="grid2" style="margin-top:14px"><button class="btn pri" onclick="S.templates.push({id:uid(),sport:SHARED.sport,nom:String(SHARED.nom||'Séance partagée').slice(0,80),items:SHARED.items,blocks:SHARED.blocks});save();closeSheet();toast('💾 Ajoutée à tes séances types')">💾 Garder</button><button class="btn" onclick="closeSheet();startLive(JSON.parse(JSON.stringify({...SHARED,nom:String(SHARED.nom||'Séance partagée').slice(0,80)})),{})">${ic('play')}Démarrer</button></div>`);
  } catch (e) { toast('Lien de séance invalide'); }
}
function saveAsTemplate(id) {
  const s = S.sessions.find(x => x.id === id); const nom = prompt('Nom de la séance type :', s.nom || SPORTS[s.sport].nom); if (!nom) return;
  S.templates.push(toTemplate(s, nom)); save(); toast('Séance type enregistrée 💾'); closeSheet();
}
// ---------- hausse des charges : pas réalistes selon le matériel ----------
// barre : disques de 1,25 kg (+2,5 kg), 5 kg sur les gros mouvements lourds ; haltères : de 1 en 1 sous 10 kg puis de 2 en 2 ;
// machines et poulies : 2,5 kg ; kettlebell : 4 kg. Les charges proposées tombent toujours sur une charge qui existe.
function loadEq(mv, kg) {
  const m = mvById(mv) || {}, t = m.mat || '';
  if (/^Kettlebell/i.test(t)) return 'kb';
  if (/^Halt/i.test(t) || /^Banc \+ halt|Haltère léger/i.test(t)) return /barre/i.test(t) && kg && kg % 2 && kg % 2.5 === 0 && kg >= 20 ? 'bar' : 'db'; // « haltères ou barre » : 22,5 kg = barre
  if (/Machine|Poulie|Presse|Smith|Poulies/i.test(t)) return 'st';
  if (/Barre|EZ|landmine/i.test(t)) return 'bar';
  return 'other';
}
function loadStep(mv, kg) {
  const e = loadEq(mv, kg); kg = +kg || 0;
  if (e === 'kb') return 4;
  if (e === 'db') return kg < 10 ? 1 : 2;
  if (BIG.includes(mv) && kg >= 60) return 5;
  return 2.5;
}
function saveLive() {
  const s = { id: uid(), date: today(), ts: Date.now(), sport: L.sport, nom: L.nom, dur: +String($('#fiT').value).replace(',', '.') || 0, ...(L.secR && $('#fiT').value === $('#fiT').dataset.v0 ? { secR: L.secR } : {}), rpe: $('#fiR').dataset.set ? +$('#fiR').value : undefined, notes: $('#fiN').value.trim() };
  if ($('#fiD') && +$('#fiD').value) s.dist = +$('#fiD').value; if ($('#fiE') && +$('#fiE').value) s.deniv = +$('#fiE').value;
  if (L.items) s.items = L.items.map(it => ({ mv: it.mv, n: it.n || mvName(it), rest: it.rest, ...(it.ss ? { ss: true } : {}), ...(it.pl ? { pl: it.pl, pm: it.pm } : {}), target: it.target || 0, ...(it.tempo ? { tempo: it.tempo } : {}), ...(it.iso ? { iso: 1 } : {}), ...(it.soin ? { soin: it.soin } : {}), ...(it.rir != null ? { rir: it.rir } : {}), ...(it.rv ? { rv: 1 } : {}), sets: it.sets.map(z => ({ reps: z.reps, kg: z.kg, sec: z.sec, done: !!z.done, ...(z.rir != null ? { rir: z.rir } : {}), ...(z.r != null ? { r: z.r } : {}), ...(z.cnt != null ? { cnt: z.cnt } : {}), ...(z.spm ? { spm: z.spm } : {}), ...(z.m ? { m: z.m } : {}), ...(z.feel ? { feel: z.feel } : {}), ...(z.t ? { t: z.t } : {}), ...(z.w ? { w: z.w } : {}), ...(z.tp != null && z.done ? { tp: z.tp } : {}) })) }));
  if (L.blocks) s.blocks = L.blocks.map(b => ({ t: b.t, d: b.d, done: b.done }));
  if (!s.items && !(s.blocks || []).some(b => b.done)) miniTag(s);
  if (L.cardio && L.cardio.length) s.cardio = L.cardio.map(x => ({ ...x }));
  if ($('#fiPain')) s.pain = +$('#fiPain').value;
  const wt = L.wt, wk = L.wk; if (wt) wtStamp(s, wt); if (wk) { s.wk = wk; wdFin(wk, !!L.wc && !wt); }
  if (typeof jbFinishPainSave === 'function') jbFinishPainSave(s);
  PG_HOLD = 1; setTimeout(() => { PG_HOLD = 0; if (duoOn()) render(); }, 0); // le tour change après l’enregistrement complet
  if (L.src && L.src.type === 'prog' && S.prog && pgForSrc(L.src)) { s.prog = S.prog.id; s.pu = pgU(S.prog); S.prog.done.push(L.src.key); }
  if ($('#fiTpl').checked) { const tp = toTemplate(s, s.nom); tp.items && tp.items.forEach(it => it.sets.forEach(z => delete z.done)); S.templates.push(tp); }
  duoSave(); closeSheet(); endLive(); addSession(s); if (typeof actShare === 'function') actShare(s, true); rehAfterSave(s); diffAfterSave(s); confetti(140); haptic([20, 50, 20]); recapSoon(s.id);
  if (wt && wt.mal) { painForm(); toast('🩹 Tu as signalé une douleur sur la montre : indique où, tes prochaines séances s’adapteront.', 5000); }
  if (s.prog) { const nx = nextProgSession(); if (!nx) { S.progFinished = (S.progFinished || 0) + 1; S.progDone = (S.progDone || []).concat(s.prog); save(); } if (!nx) toast('🏆 Programme terminé ! Refais le test pour mesurer tes progrès.', 5000); }
}
function saveTestProfile() {
  const P = S.profile; if (!$('#tS').value) return toast('Indique ton sexe, ou « Ne pas préciser »'); if (!birthRead('tA')) return; P.prenom = $('#tP').value.trim(); P.sexe = $('#tS').value; P.poids = +$('#tW').value || ''; P.taille = +$('#tH').value || ''; P.obj = $('#tO').value; P.jours = +$('#tJ').value;
  P.pratique = pickedSports('tSp'); if ($('#tEn')) { P.endu = $('#tEn').value; enduAddSport(); }
  P.mat = $$('#live .chip.on[data-m]').map(b => b.dataset.m); if (!P.mat.length) P.mat = ['aucun']; save(); TS.step++; renderTest();
}
function saveTestValue(ti) {
  const t = TESTS[ti];
  if (t.cardio) { if (CARDIO_T[TS.cardio]) { const T = CARDIO_T[TS.cardio], raw = $('#tV').value, v = T.time ? ivParse(raw, 'course') : +String(raw).replace(',', '.'); if (!v) return toast(T.time ? 'Indique le temps, par ex. ' + T.ph : 'Indique ton résultat'); let fc = 0; if (T.fc && !(fc = fcRead('tF', v))) return; TS.res.ct = { t: TS.cardio, v, ...(fc ? { fc } : {}) }; delete TS.res.cooper; delete TS.res.ruffier; } else if (TS.cardio === 'cooper') { const v = +$('#tV').value; if (!v) return toast('Indique la distance (ou prends la marche rapide)'); TS.res.cooper = v; delete TS.res.ruffier; delete TS.res.ct; } else { const a = [+$('#r0').value, +$('#r1').value, +$('#r2').value]; if (a.some(x => !x)) return toast('Indique les 3 mesures de pouls'); TS.res.ruffier = a; TS.res.montre = $('#rW').checked; delete TS.res.cooper; delete TS.res.ct; } }
  else if (!t.choices) { const v = $('#tV').value; if (v === '' && !t.optional) return toast('Indique ton résultat'); if (v !== '') TS.res[t.id] = +v; else delete TS.res[t.id]; }
  else if (TS.res[t.id] == null) return toast('Choisis une réponse');
  TS.step++; renderTest();
}
function saveTest(silent) {
  const r = scoreTest(TS.res); S.tests.push({ date: today(), age: +S.profile.age || null, ...r }); S.skipTest = true; save();
  endTest(); confetti(120); if (!silent) { go('programmes'); toast('Résultats enregistrés ✅ Voici tes programmes conseillés'); }
}
function loadThumbs() { $$('img[data-ph]').forEach(async i => { i.src = await photoURL(i.dataset.ph); }); }
