// =====================================================================
// Bogatyr v7.2 : partager à un ami
//  • une belle image de la séance (stats, parcours dessiné, résultat de WOD) à envoyer par Messages, WhatsApp, Instagram…
//  • un lien « Refais ma séance » (exercices), « Défi WOD » (mon score à battre) ou « Mon parcours » (carte à ouvrir dans Bogatyr)
// Rien ne passe par un serveur : tout est dans l’image ou dans le lien.
// =====================================================================
const SHARED_IN = typeof location !== 'undefined' && /^#[wrsd]=/.test(location.hash); // lien reçu d’un ami : on l’affiche avant l’accueil
function shareSheet(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; const w = s.wod && WODS.find(x => x.id === s.wod);
  sheet(`<h2>📤 Partager à un ami</h2><p class="mu small">« ${esc(s.nom)} » · ${fmtDate(s.date, { day: 'numeric', month: 'long' })}</p>
    <button class="li" onclick="shareImage('${id}')"><span class="em">🖼️</span><span class="t"><b>Image de ma séance</b><small>Stats${s.trk ? ', parcours' : ''}${w ? ', résultat du WOD' : ''} : pour Messages, WhatsApp, Instagram…</small></span>${ic('right')}</button>
    ${w ? `<button class="li" onclick="wodChallenge('${id}')"><span class="em">🔥</span><span class="t"><b>Défier un ami sur ${esc(w.n)}</b><small>Il reçoit le WOD et votre score à battre</small></span>${ic('right')}</button>` : ''}
    ${s.trk ? `<button class="li" onclick="shareRoute('${id}')"><span class="em">🗺️</span><span class="t"><b>Envoyer mon parcours</b><small>Votre ami l’ouvre sur la carte dans Bogatyr</small></span>${ic('right')}</button>` : ''}
    ${s.items && s.items.length ? `<button class="li" onclick="closeSheet();shareSession(S.sessions.find(x=>x.id==='${id}'))"><span class="em">🏋️</span><span class="t"><b>« Refais ma séance »</b><small>Lien avec les exercices, il la lance en un geste</small></span>${ic('right')}</button>` : ''}
    <p class="mu tiny" style="margin-top:10px">Rien ne passe par un serveur : tout est contenu dans l’image ou le lien.</p>`);
}
async function sendShare(o) {
  try { if (o.file && navigator.canShare && navigator.canShare({ files: [o.file] })) { await navigator.share({ files: [o.file], text: o.text || '' }); return; }
    if (navigator.share && !o.file) { await navigator.share({ title: 'Bogatyr', text: o.text, url: o.url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  if (o.file) { const a = document.createElement('a'); a.href = URL.createObjectURL(o.file); a.download = o.file.name; document.body.appendChild(a); a.click(); a.remove(); toast('🖼️ Image enregistrée : envoyez-la depuis vos photos', 4000); return; }
  copyTxt(o.text + '\n' + o.url, '🔗 Lien copié : collez-le dans un message');
}
// ---------- image de la séance ----------
async function shareImage(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; const sp = SPORTS[s.sport] || SPORTS.autre, w = s.wod && WODS.find(x => x.id === s.wod);
  const W_ = 1080, H_ = 1350, c = document.createElement('canvas'); c.width = W_; c.height = H_; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W_, H_); bg.addColorStop(0, '#0b1424'); bg.addColorStop(1, '#05070d'); g.fillStyle = bg; g.fillRect(0, 0, W_, H_);
  const glow = g.createRadialGradient(W_ * .85, 80, 10, W_ * .85, 80, 700); glow.addColorStop(0, 'rgba(34,197,94,.35)'); glow.addColorStop(1, 'rgba(34,197,94,0)'); g.fillStyle = glow; g.fillRect(0, 0, W_, H_);
  const F = (sz, wt = 800) => `${wt} ${sz}px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif`;
  g.font = `34px 'Russo One', -apple-system, sans-serif`; g.fillStyle = '#eef2f9'; g.fillText('BOGA', 70, 110); g.fillStyle = (THEMES[S.theme] || THEMES.vert).ac; g.fillText('TYR', 70 + g.measureText('BOGA').width, 110);
  g.fillStyle = '#94a3b8'; g.font = F(30, 600); g.textAlign = 'right'; g.fillText(fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'long' }), W_ - 70, 110); g.textAlign = 'left';
  g.fillStyle = '#fff'; g.font = F(76, 900); const title = w ? `🔥 ${w.n}` : `${sp.ic} ${s.nom || sp.nom}`; let tt = title; while (g.measureText(tt).width > W_ - 140 && tt.length > 8) tt = tt.slice(0, -2); g.fillText(tt === title ? tt : tt + '…', 70, 230);
  if (S.profile.prenom) { g.fillStyle = '#94a3b8'; g.font = F(34, 600); g.fillText(`par ${S.profile.prenom}`, 70, 285); }
  // zone centrale : parcours, WOD ou exercices
  const top = 330, bh = 560; g.fillStyle = 'rgba(255,255,255,.04)'; rr(g, 60, top, W_ - 120, bh, 36); g.fill();
  const P = s.trk ? await trkGet(s.id) : null;
  if (P && P.length > 1) {
    const la = P.map(p => p[0]), lo = P.map(p => p[1]), a0 = Math.min(...la), a1 = Math.max(...la), o0 = Math.min(...lo), o1 = Math.max(...lo), k = Math.cos(a0 * Math.PI / 180), ww = Math.max((o1 - o0) * k, 1e-5), hh = Math.max(a1 - a0, 1e-5), sc = Math.min((W_ - 240) / ww, (bh - 120) / hh), ox = 60 + (W_ - 120 - ww * sc) / 2, oy = top + (bh - hh * sc) / 2;
    const X = p => ox + (p[1] - o0) * k * sc, Y = p => oy + (a1 - p[0]) * sc;
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = 'rgba(34,197,94,.25)'; g.lineWidth = 26; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p))); g.stroke();
    const lg = g.createLinearGradient(X(P[0]), Y(P[0]), X(P.at(-1)), Y(P.at(-1))); lg.addColorStop(0, '#22c55e'); lg.addColorStop(1, '#38bdf8'); g.strokeStyle = lg; g.lineWidth = 10; g.stroke();
    [[P[0], '#22c55e'], [P.at(-1), '#f43f5e']].forEach(([p, col]) => { g.beginPath(); g.arc(X(p), Y(p), 16, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); });
  } else if (w) {
    const r = ((S.wods || {})[w.id] || []).slice(-1)[0];
    g.fillStyle = '#fb923c'; g.font = F(34, 800); g.fillText(`🔥 WOD ${w.n.toUpperCase()} · ${WOD_TYPE[w.type][1].toUpperCase()}`, 110, top + 80);
    g.fillStyle = '#fff'; g.font = F(92, 900); g.fillText(r ? wodRes(w, r).split(' · ')[0] : '—', 110, top + 210);
    g.fillStyle = '#cbd5e1'; g.font = F(34, 600); (s.nom.match(/\((.*)\)/) ? w[r ? r.lv : 'rx'] : w.rx).slice(0, 6).forEach((l, i) => g.fillText(l.length > 46 ? l.slice(0, 45) + '…' : l, 110, top + 300 + i * 46));
  } else if (s.items && s.items.length) {
    g.fillStyle = '#cbd5e1'; g.font = F(38, 700); s.items.slice(0, 8).forEach((it, i) => { const n = mvName(it), sets = Array.isArray(it.sets) ? it.sets.length : it.sets; g.fillText(`• ${n.length > 32 ? n.slice(0, 31) + '…' : n}`, 110, top + 90 + i * 60); g.fillStyle = '#94a3b8'; g.textAlign = 'right'; g.fillText(`${sets || ''} séries`, W_ - 110, top + 90 + i * 60); g.textAlign = 'left'; g.fillStyle = '#cbd5e1'; });
    if (s.items.length > 8) { g.fillStyle = '#94a3b8'; g.fillText(`+ ${s.items.length - 8} autres exercices`, 110, top + 90 + 8 * 60); }
  } else { g.font = F(220, 400); g.textAlign = 'center'; g.fillText(sp.ic, W_ / 2, top + bh / 2 + 80); g.textAlign = 'left'; }
  // statistiques
  const st = [];
  if (s.dist) st.push([sp.dist === 'm' ? s.dist + ' m' : String(s.dist).replace('.', ',') + ' km', 'distance']);
  if (s.dur) st.push([hmin(s.dur), 'durée']);
  if (s.dist && s.dur && sp.dist !== 'm') st.push([pace((s.sec ? s.sec / 60 : s.dur) / s.dist), 'allure /km']);
  if (s.deniv) st.push(['+' + s.deniv + ' m', 'dénivelé']);
  if (s.items) st.push([Math.round(volKg(s)).toLocaleString('fr-FR') + ' kg', 'soulevés']);
  if (s.ext && s.ext.hr) st.push([s.ext.hr + ' bpm', 'pouls moyen']);
  if (s.rpe && st.length < 4) st.push([s.rpe + '/10', 'effort']);
  const S4 = st.slice(0, 4), cw = (W_ - 120) / Math.max(1, S4.length);
  S4.forEach(([v, l], i) => { const x = 60 + i * cw + cw / 2; g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = F(S4.length > 3 ? 58 : 68, 900); g.fillText(v, x, 1010); g.fillStyle = '#94a3b8'; g.font = F(28, 600); g.fillText(l.toUpperCase(), x, 1058); });
  g.textAlign = 'left';
  // pied
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(60, 1130, W_ - 120, 2);
  g.fillStyle = '#e5e7eb'; g.font = F(34, 800); g.fillText('Bogatyr', 70, 1205); g.fillStyle = '#94a3b8'; g.font = F(28, 600); g.fillText('Le coach qui s’adapte à ton corps', 70, 1250);
  const r = rankOf(); g.textAlign = 'right'; g.fillStyle = '#e5e7eb'; g.font = F(34, 800); g.fillText(`${r.r.ic} ${r.r.n}`, W_ - 70, 1205); if (streak() > 1) { g.fillStyle = '#fb923c'; g.font = F(28, 700); g.fillText(`🔥 ${streak()} jours de suite`, W_ - 70, 1250); } g.textAlign = 'left';
  const blob = await new Promise(res => c.toBlob(res, 'image/png'));
  const file = new File([blob], `bogatyr-${s.date}.png`, { type: 'image/png' });
  closeSheet(); sendShare({ file, text: `${sp.ic} ${s.nom} sur Bogatyr` });
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// ---------- défi WOD ----------
async function wodChallenge(sid, wid) {
  const s = sid && S.sessions.find(x => x.id === sid), id = wid || (s && s.wod), w = WODS.find(x => x.id === id); if (!w) return;
  const r = ((S.wods || {})[id] || []).slice(-1)[0], b = wodBest(id), best = b || r;
  const url = appUrl() + '#w=' + await pack({ i: id, f: S.profile.prenom || SO().pseudo || '', r: best ? { lv: best.lv, sec: best.sec, rounds: best.rounds, reps: best.reps, v: best.v, cap: best.cap } : null });
  closeSheet(); sendShare({ url, text: `🔥 Défi Bogatyr : ${w.n} ! ${best ? `Mon score : ${wodRes(w, best)}. ` : ''}À toi de battre ça 💪` });
}
// ---------- parcours ----------
async function shareRoute(id) {
  const s = S.sessions.find(x => x.id === id), P = s && await trkGet(id); if (!P) return toast('Parcours indisponible');
  const Q = trkSimplify(P, 250).map(p => [Math.round(p[0] * 1e5), Math.round(p[1] * 1e5), p[2] != null ? Math.round(p[2]) : null, Math.round(p[3])]);
  const url = appUrl() + '#r=' + await pack({ n: s.nom, sp: s.sport, d: s.date, f: S.profile.prenom || '', dist: s.dist, dur: s.dur, dz: s.deniv, p: Q });
  closeSheet(); sendShare({ url, text: `🗺️ ${S.profile.prenom ? S.profile.prenom + ' te partage' : 'Voici'} son parcours « ${s.nom} »${s.dist ? ' (' + String(s.dist).replace('.', ',') + ' km)' : ''} sur Bogatyr` });
}
// ---------- liens reçus ----------
async function friendHash() {
  const m = location.hash.match(/^#([wr])=([\w-]+)/); if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  let o; try { o = await unpack(m[2]); } catch (e) { return toast('Lien de partage illisible'); }
  if (m[1] === 'w') {
    const w = WODS.find(x => x.id === o.i); if (!w) return;
    const res = o.r ? wodRes(w, o.r) : null; S.wodDefis = S.wodDefis || {}; if (res) { S.wodDefis[w.id] = { f: String(o.f || 'Un ami').slice(0, 30), r: o.r, d: today() }; save(); }
    route = { v: 'wods' }; render(); setTimeout(() => { wodSheet(w.id, o.r && o.r.lv); }, 300);
    toast(`🔥 ${esc(o.f || 'Un ami')} vous défie sur ${w.n}${res ? ' : ' + res : ''}`, 5000);
  } else {
    o.dist = +o.dist || 0; o.dur = +o.dur || 0; o.dz = +o.dz || 0; o.d = /^\d{4}-\d{2}-\d{2}$/.test(o.d || '') ? o.d : ''; o.sp = SPORTS[o.sp] ? o.sp : 'course'; o.n = String(o.n || '').slice(0, 60); o.f = String(o.f || '').slice(0, 30);
    const P = (o.p || []).filter(p => Array.isArray(p)).map(p => [+p[0] / 1e5, +p[1] / 1e5, p[2] == null ? null : +p[2], +p[3] || 0]).filter(p => isFinite(p[0]) && isFinite(p[1])); if (P.length < 2) return;
    const sp = SPORTS[o.sp] || SPORTS.autre;
    sheet(`<h2>🗺️ ${esc(o.n || 'Parcours')}</h2><p class="mu small">${o.f ? 'Partagé par ' + esc(o.f) + ' · ' : ''}${sp.ic} ${sp.nom}${o.d ? ' · ' + fmtDate(o.d, { day: 'numeric', month: 'long' }) : ''}</p>
      <div class="grid3" style="margin:10px 0"><div class="kpi"><div class="l">Distance</div><div class="v">${o.dist ? String(o.dist).replace('.', ',') + '<small> km</small>' : '—'}</div></div><div class="kpi"><div class="l">Durée</div><div class="v">${o.dur ? hmin(o.dur) : '—'}</div></div><div class="kpi"><div class="l">D+</div><div class="v">${o.dz != null ? o.dz + '<small> m</small>' : '—'}</div></div></div>
      <div class="trkmap" id="trkMap"></div><canvas id="trkAlt" class="trkalt" height="110"></canvas><div id="trkSplits"></div>
      <button class="btn pri w" style="margin-top:12px" onclick="rtUseShared()">🛰️ Faire ce parcours${P.at(-1)[3] > 0 ? ' contre son fantôme' : ' moi aussi'}</button>`);
    window.__sharedRoute = o; const fake = { id: '_shared_', trk: P.length }; window.__sharedTrk = P; setTimeout(() => trkDraw(fake), 80);
  }
}

// ---------- partager l’appli à ses proches (Profil) ----------
const APP_LINK = typeof location !== 'undefined' && /^https:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.origin + location.pathname.replace(/[^/]*$/, '') : APP_HOST + '/'; /* le lien partagé = l’adresse qu’on utilise vraiment (GitHub Pages ou Cloudflare) */
const APP_PITCH = 'Je m’entraîne avec Bogatyr 💪 Programmes, WOD, course GPS, test de capacités et rééducation adaptés à ta santé. Gratuit, sans compte, sans pub. Installe-la ici :';
function shareAppCard() {
  return `<div class="card" style="border-color:rgba(var(--acR),.55);background:linear-gradient(135deg,rgba(var(--acR),.14),rgba(56,189,248,.08))"><div class="row" style="gap:12px"><span style="font-size:30px">📣</span><div style="flex:1"><b>Partager Bogatyr à mes proches</b><div class="mu tiny">WhatsApp, Messages, Messenger, mail… ou un QR code à scanner.</div></div></div>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" onclick="shareAppNow()">📤 Envoyer le lien</button><button class="btn" onclick="shareAppQr()">🔳 QR code</button></div></div>`;
}
function shareAppNow() { sendShare({ url: APP_LINK, text: APP_PITCH }); }
async function shareAppQr() {
  try { await loadVendor('vendor/qrgen.min.js'); } catch (e) { return shareAppNow(); }
  const q = qrcode(0, 'M'); q.addData(APP_LINK); q.make();
  sheet(`<h2>🔳 Scannez pour installer Bogatyr</h2><p class="mu small">Votre proche ouvre l’appareil photo de son téléphone et vise ce code.</p>
    <div style="background:#fff;border-radius:18px;padding:16px;margin:12px auto;max-width:300px">${q.createSvgTag({ cellSize: 6, margin: 1, scalable: true })}</div>
    <div class="mu small" style="text-align:center;word-break:break-all">${APP_LINK}</div>
    <div class="card small" style="margin-top:12px;line-height:1.6"><b>Ensuite, pour l’avoir comme une vraie appli :</b><br>• <b>iPhone</b> : dans Safari, Partager › <b>Sur l’écran d’accueil</b><br>• <b>Android</b> : menu ⋮ › <b>Installer l’application</b></div>
    <button class="btn pri w" style="margin-top:10px" onclick="shareAppNow()">📤 Envoyer plutôt le lien</button>`);
}
