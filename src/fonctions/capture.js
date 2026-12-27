// ===================== v25.4 — importer une activité depuis des captures d’écran (Strava, Garmin…) =====================
// Lecture de texte Tesseract (Apache 2.0), hébergée dans /ocr/, sur le téléphone : aucune image envoyée ni gardée. Pas d’IA générative.
// 1. capRead : image → mots placés ; 2. capFacts : mots → chiffres, par leur libellé ; 3. capCurve : courbe du pouls lue sur les pixels ; 4. écran de vérification, puis enregistrement.
let CAPW = null, CAP = null;
const capN = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
const capSimd = () => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } };
async function capWorker() {
  if (CAPW) return CAPW; await loadVendor('ocr/tesseract.min.js'); const B = new URL('ocr/', location.href).href;
  return (CAPW = await Tesseract.createWorker('fra', 1, { workerPath: B + 'worker.min.js', corePath: B + (capSimd() ? 'core-simd.wasm.js' : 'core.wasm.js'), langPath: B, workerBlobURL: false, cacheMethod: 'none', gzip: true }));
}
function capStop() { if (CAPW) { try { CAPW.terminate(); } catch (e) { /* déjà arrêté */ } CAPW = null; } }
// image → { img (pixels), W (mots) } ; les zones colorées (barres, courbes) sont effacées et le fond sombre est inversé pour la lecture du texte
async function capRead(file) {
  const u = URL.createObjectURL(file); let im; try { im = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error('image illisible')); i.src = u; }); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
  const k = im.naturalWidth > 1320 ? 1320 / im.naturalWidth : im.naturalWidth < 800 ? Math.min(2, 1100 / im.naturalWidth) : 1, w = Math.round(im.naturalWidth * k), h = Math.min(6000, Math.round(im.naturalHeight * k)), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, Math.round(im.naturalHeight * k)); const img = g.getImageData(0, 0, w, h), d = img.data, H = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 64) H[(d[i] + d[i + 1] + d[i + 2]) / 3 | 0]++; const bg = H.indexOf(Math.max(...H)), dark = bg < 110, out = g.createImageData(w, h), o = out.data;
  for (let i = 0; i < d.length; i += 4) { const a = Math.max(d[i], d[i + 1], d[i + 2]), b = Math.min(d[i], d[i + 1], d[i + 2]); let v = a - b > 55 ? bg : (d[i] + d[i + 1] + d[i + 2]) / 3; if (dark) v = 255 - v; o[i] = o[i + 1] = o[i + 2] = v; o[i + 3] = 255; }
  g.putImageData(out, 0, 0); const T = await capWorker(), all = [];
  for (const m of ['3', '11']) { await T.setParameters({ tessedit_pageseg_mode: m, user_defined_dpi: '300' }); const r = await T.recognize(c, {}, { text: false, blocks: true }), L = []; (r.data.blocks || []).forEach(b => b.paragraphs.forEach(p => p.lines.forEach(l => l.words.forEach(x => { if (x.text.trim() && x.confidence > 20) L.push({ t: x.text.trim(), c: x.confidence, x0: x.bbox.x0, y0: x.bbox.y0, x1: x.bbox.x1, y1: x.bbox.y1 }); })))); all.push(L); }
  // deux lectures (page, puis mots épars) : la seconde complète la première là où elle n’a rien vu, ou la remplace si elle est plus sûre
  const W = all[0].slice(); all[1].forEach(b => { const hit = W.filter(a => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > .4 * Math.min(a.y1 - a.y0, b.y1 - b.y0)); if (!hit.length) W.push(b); else if (hit.length === 1 && b.c > hit[0].c + 8) W[W.indexOf(hit[0])] = b; });
  return { img, W, w, h, c, thumb: capThumb(im) };
}
// échelle de gauche mal lue : seconde lecture de cette seule bande, agrandie, chiffres uniquement
async function capStrip(x, [y0, y1, x1]) {
  const k = 2, c = document.createElement('canvas'); c.width = x1 * k + 40; c.height = (y1 - y0) * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(x.c, 0, y0, x1, y1 - y0, 20, 0, x1 * k, c.height);
  const T = await capWorker(); await T.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '0123456789' }); const r = await T.recognize(c, {}, { text: false, blocks: true }), L = []; await T.setParameters({ tessedit_char_whitelist: '' });
  (r.data.blocks || []).forEach(b => b.paragraphs.forEach(p => p.lines.forEach(l => l.words.forEach(m => { if (/^\d{2,3}$/.test(m.text.trim())) L.push({ t: m.text.trim(), c: m.confidence, x0: (m.bbox.x0 - 20) / k, x1: (m.bbox.x1 - 20) / k, y0: m.bbox.y0 / k + y0, y1: m.bbox.y1 / k + y0 }); })))); return L;
}
function capThumb(im) { const c = document.createElement('canvas'), w = 90, h = Math.min(150, Math.round(im.naturalHeight / im.naturalWidth * w)); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, im.naturalWidth, im.naturalWidth * h / w, 0, 0, w, h); return c.toDataURL('image/jpeg', .7); }
// mots → morceaux de texte alignés (un libellé ou une valeur), triés de haut en bas
function capSegs(W) {
  const L = []; [...W].sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1)).forEach(m => { const y = (m.y0 + m.y1) / 2, l = L.find(l => Math.abs(l.y - y) < .45 * Math.max(12, Math.min(l.h, m.y1 - m.y0))); if (l) { l.m.push(m); l.h = Math.max(l.h, m.y1 - m.y0); } else L.push({ y, h: m.y1 - m.y0, m: [m] }); });
  const S = []; L.forEach((l, li) => { l.m.sort((a, b) => a.x0 - b.x0); let s = null; l.m.forEach(m => { if (s && m.x0 - s.x1 < 1.1 * Math.max(s.y1 - s.y0, 18)) { s.t += ' ' + m.t; s.x1 = Math.max(s.x1, m.x1); s.y0 = Math.min(s.y0, m.y0); s.y1 = Math.max(s.y1, m.y1); } else S.push(s = { ...m, li }); }); });
  return S.map(s => ({ ...s, n: capN(s.t), cx: (s.x0 + s.x1) / 2, cy: (s.y0 + s.y1) / 2, h: s.y1 - s.y0 }));
}
const capNum = t => +String(t).replace(/[\s\u202f\u00a0]/g, '').replace(',', '.');
function capSec(t) { let m = t.match(/(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?!\d)/); if (m) return (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3]; m = t.match(/(\d{1,2}) ?h(?: ?(\d{1,2}))?/i); if (m) return +m[1] * 3600 + (+m[2] || 0) * 60; m = t.match(/(\d{1,3}) ?min(?: ?(\d{1,2}) ?s)?/i); return m ? +m[1] * 60 + (+m[2] || 0) : null; }
const capIn = (v, a, b) => (v != null && isFinite(v) && v >= a && v <= b ? v : null);
// libellés connus (français, anglais) et lecture de la valeur : la valeur doit avoir la bonne forme ET être plausible
const CAP_BPM = /^\W{0,2}(\d{2,3})(?: ?[a-z]{1,4})?\W*$/i, CAP_L = [
  ['dist', ['distance', 'distance totale', 'total distance'], t => { const m = t.match(/(\d[\d\s\u202f]*(?:[.,]\d+)?) ?(km|mi|m)\b/i); return m && !/\//.test(t) ? capIn(capNum(m[1]) * ({ km: 1, mi: 1.609344, m: .001 })[m[2].toLowerCase()], .05, 1000) : null; }],
  ['sec', ['duree de deplacement', 'temps de deplacement', 'moving time', 'temps en mouvement', 'duree', 'temps', 'temps total', 'duree totale', 'time', 'total time', 'workout time', 'duration'], t => (/\/ ?(km|mi)/i.test(t) ? null : capIn(capSec(t), 30, 2 * 86400))],
  ['el', ['temps ecoule', 'elapsed time', 'duree ecoulee'], t => (/\/ ?(km|mi)/i.test(t) ? null : capIn(capSec(t), 30, 4 * 86400))],
  ['pace', ['allure moyenne', 'allure moy', 'average pace', 'avg pace', 'pace'], t => (/\/ ?(km|mi)/i.test(t) ? capIn(capSec(t) / (/\/ ?mi/i.test(t) ? 1.609344 : 1), 120, 1800) : null)],
  ['asc', ['denivele positif', 'denivele', 'gain d altitude', "gain d'altitude", 'ascension totale', 'elevation gain', 'total ascent', 'elev gain'], t => { const m = t.match(/(\d[\d\s\u202f]*(?:[.,]\d+)?) ?(m|ft)\b/i); return m ? capIn(capNum(m[1]) * (m[2].toLowerCase() === 'ft' ? .3048 : 1), 0, 12000) : null; }],
  ['kcal', ['calories', 'calories totales', 'calories brulees', 'total calories', 'calories burned', 'depense calorique'], t => { const m = t.match(/^\W{0,2}(\d{1,3}(?:[\s\u202f.,]?\d{3})?|\d{1,5}) ?(k?cal|c)?\W*$/i); return m ? capIn(+m[1].replace(/\D/g, ''), 5, 15000) : null; }],
  ['hr', ['frequence cardiaque moyenne', 'frequence cardiaque moy', 'fc moyenne', 'fc moy', 'average heart rate', 'avg heart rate', 'avg hr'], t => { const m = t.match(CAP_BPM); return m ? capIn(+m[1], 40, 230) : null; }],
  ['hrmax', ['frequence cardiaque maximum', 'frequence cardiaque maximale', 'frequence cardiaque max', 'fc maximale', 'fc max', 'max heart rate', 'max hr'], t => { const m = t.match(CAP_BPM); return m ? capIn(+m[1], 50, 240) : null; }]
];
const CAP_MO = { janv: 1, jan: 1, fevr: 2, fev: 2, feb: 2, mars: 3, mar: 3, avr: 4, apr: 4, mai: 5, may: 5, juin: 6, jun: 6, juil: 7, jul: 7, aout: 8, aug: 8, sept: 9, sep: 9, oct: 10, nov: 11, dec: 12 };
function capDate(t) { // { d, h, sure } — « 4 mars 2026 à 16:10 », « Hier à 9:00 », « March 4, 2026 at 4:10 PM »
  const n = capN(t.replace(/:/g, 'q')), hm = n.match(/\b(\d{1,2})q(\d{2})\b(?: ?(am|pm))?/), h = hm && +hm[1] < 24 ? `${String((+hm[1] % (hm[3] ? 12 : 24)) + (hm[3] === 'pm' ? 12 : 0)).padStart(2, '0')}:${hm[2]}` : '';
  let m = n.match(/\b(\d{1,2})(?:er)? ([a-z]{3,9}) (\d{4})\b/), D, M, Y; if (m) [D, M, Y] = [m[1], m[2], m[3]]; else if ((m = n.match(/\b([a-z]{3,9}) (\d{1,2}) (\d{4})\b/))) [D, M, Y] = [m[2], m[1], m[3]];
  if (m) { const k = Object.keys(CAP_MO).find(x => M.startsWith(x)), mo = CAP_MO[k]; if (mo && +D >= 1 && +D <= 31 && +Y > 2000) { const d = `${Y}-${String(mo).padStart(2, '0')}-${String(D).padStart(2, '0')}`; if (d <= today()) return { d, h, sure: 1 }; } }
  if (h && /\b(aujourd'?hui|today)\b/.test(n)) return { d: today(), h, sure: 0 }; if (h && /\b(hier|yesterday)\b/.test(n)) { const x = new Date(); x.setDate(x.getDate() - 1); return { d: ymd(x), h, sure: 0 }; } return null;
}
function capSport(t) {
  const n = capN(t); return /muscu|weight|strength|force|workout|entrainement/.test(n) ? 'muscu' : /velo|ride|cycl|vtt|bike/.test(n) ? 'velo' : /natation|swim|nage/.test(n) ? 'natation' : /rando|hike|marche|walk/.test(n) ? 'marche' : /course|trail|run|footing|jogging/.test(n) ? 'course' : /yoga|stretch|pilates/.test(n) ? 'mobilite' : /hiit|crossfit/.test(n) ? 'hiit' : /aviron|row|rameur/.test(n) ? 'ergo' : /ski|snow/.test(n) ? 'ski' : '';
}
// libellé coupé sur deux lignes (« Fréquence cardiaque / moyenne ») : recollé
function capJoin(S) {
  const K = CAP_L.flatMap(l => l[1]); return S.reduce((o, s) => { const p = o.find(q => q.cy < s.cy && s.y0 - q.y1 < 1.2 * Math.max(q.h, 26) && (Math.abs(q.x0 - s.x0) < 14 || Math.abs(q.cx - s.cx) < 14) && !K.includes(s.n) && K.includes(q.n + ' ' + s.n)); if (p) { p.t += ' ' + s.t; p.n += ' ' + s.n; p.y1 = s.y1; p.cy = (p.y0 + p.y1) / 2; p.li = s.li; } else o.push({ ...s }); return o; }, []);
}
function capFacts(W, w) {
  const S = capJoin(capSegs(W)), F = {}, at = {}, lab = [], over = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0 || Math.abs(a.cx - b.cx) < w * .09;
  S.forEach(s => CAP_L.forEach(([k, L, f]) => { if (L.includes(s.n)) lab.push({ k, f, s }); else { const l = L.find(x => x.length > 6 && s.n.startsWith(x + ' ')), v = l && f(s.t.split(/\s+/).slice(l.split(' ').length).join(' ')); if (v != null && l) { F[k] = F[k] ?? v; at[k] = s; } } }));
  const isL = s => lab.some(l => l.s === s), near = { r: (l, s) => s.li === l.li && s.x0 > l.x1, b: (l, s) => s.cy > l.cy && s.cy - l.cy < 3.4 * Math.max(l.h, 26) && over(l, s), a: (l, s) => s.cy < l.cy && l.cy - s.cy < 3.4 * Math.max(l.h, 26) && over(l, s) };
  const pick = (l, d) => { const C = S.filter(s => !isL(s) && near[d](l.s, s) && l.f(s.t) != null).sort((p, q) => Math.abs(p.cy - l.s.cy) + Math.abs(p.cx - l.s.cx) - Math.abs(q.cy - l.s.cy) - Math.abs(q.cx - l.s.cx)); return C[0] ? l.f(C[0].t) : null; };
  // valeur à droite, dessous (Strava) ou dessus (Garmin) : la même disposition vaut pour toute la capture
  const n = d => lab.filter(l => pick(l, d) != null).length, ver = ['r', n('a') > n('b') ? 'a' : 'b'];
  lab.forEach(l => { if (F[l.k] != null) return; for (const d of ver) { const v = pick(l, d); if (v != null) { F[l.k] = v; at[l.k] = l.s; break; } } });
  let dl = null; for (const s of S) { const d = capDate(s.t); if (d) { F.date = d; dl = s; break; } }
  if (dl) { const y1 = Math.min(...lab.map(l => l.s.y0).filter(y => y > dl.y1), Infinity), T = S.filter(s => s.y0 > dl.y1 && s.y1 < y1 && s.x0 < w * .25 && s.h > w * .02 && /[a-zà-ÿ]{3}/i.test(s.t)).sort((a, b) => b.h - a.h)[0]; if (T) F.nom = T.t.replace(/[<>]/g, '').trim().slice(0, 60); }
  const all = S.map(s => s.n).join(' | '), head = S.filter(s => /^(trail|course a pied|course|velo|marche|randonnee|natation|musculation|entrainement|run|ride|walk|hike|swim|workout)$/.test(s.n))[0];
  F.sport = capSport(F.nom || '') || (head ? capSport(head.t) : '');
  F.src = /kudos|\bvap\b|duree de deplacement|sur le temps ecoule|remixer|strava|moving time/.test(all) || (/frequence cardiaque moyenne/.test(all) && /frequence cardiaque maximum/.test(all)) ? 'strava' : /garmin connect|effet aerobie|training effect|charge d'exercice|body battery/.test(all) ? 'garmin' : '';
  // tableau par kilomètre : Km · Allure · Élév. · FC
  const hd = S.filter(s => s.n === 'km' || /^km /.test(s.n)).map(k => ({ k, a: S.find(s => Math.abs(s.cy - k.cy) < 20 && /allure|pace/.test(s.n)) })).find(x => x.a);
  if (hd) {
    const col = re => { const s = S.find(q => Math.abs(q.cy - hd.k.cy) < 20 && re.test(q.n)); return s && W.filter(m => Math.abs((m.y0 + m.y1) / 2 - hd.k.cy) < 20 && re.test(capN(m.t)))[0]; }, el = col(/^elev/), fc = col(/^(fc|hr|bpm)$/), R = [];
    const P = W.filter(m => /^\d{1,2}[:.]\d{2}$/.test(m.t) && m.y0 > hd.k.y1 && Math.abs(m.x0 - hd.a.x0) < w * .08).sort((a, b) => a.y0 - b.y0);
    let py = hd.k.cy; for (const p of P) { const y = (p.y0 + p.y1) / 2; if (R.length > 1 && y - py > 2.2 * (R[1].y - R[0].y)) break; py = y; const row = W.filter(m => Math.abs((m.y0 + m.y1) / 2 - y) < 18), rt = c => c && row.filter(m => Math.abs(m.x1 - c.x1) < w * .035 && /^[-–—−]?\d{1,4}$/.test(m.t))[0], km = row.filter(m => m.x1 < p.x0 && /^\d{1,3}([.,]\d+)?$/.test(m.t))[0], e = rt(el), c = rt(fc);
      R.push({ y, km: km ? capNum(km.t) : null, sec: capSec(p.t.replace('.', ':')), dz: e ? +e.t.replace(/[–—−]/, '-') : null, hr: c ? capIn(+c.t, 40, 230) : null }); }
    F.kmt = R.map(({ y, ...r }, i) => ({ ...r, km: r.km != null && r.km < 1 && i === R.length - 1 ? r.km : i + 1 }));
  }
  F._at = at; return F;
}
// ---------- courbe du pouls ----------
// Haut de la zone rouge, colonne par colonne ; échelle lue sur les nombres de gauche. Refusée si elle est coupée ou si sa moyenne ne colle pas au chiffre écrit.
function capCurve(img, W, w, F) {
  const an = F._at.hr || F._at.hrmax; if (!an) return { why: '' }; const d = img.data, red = (x, y) => { const i = (y * w + x) * 4, m = Math.max(d[i + 1], d[i + 2]); return d[i] > 130 && d[i] - m > 45 && d[i + 2] - d[i + 1] < 40; };
  const S = capSegs(W), hd = S.filter(s => /^(frequence cardiaque|heart rate)( .)?$/.test(s.n) && s.cy < an.cy).at(-1), nb = hd ? [] : W.filter(m => /^\d{2,3}$/.test(m.t) && m.x1 < w * .15 && m.y1 < an.y0 && an.y0 - m.y0 < w * 1.2).sort((a, b) => a.y0 - b.y0); // titre absent (capture qui commence au milieu) : on ne remonte pas plus haut qu’un cran au-dessus de l’échelle
  if (!hd && nb.length < 2) { let n = 0; for (let y = 0; y < an.y0; y += 6) for (let x = 0; x < w; x += 6) if (red(x, y)) n++; return { why: n > w * .4 ? 'le haut de la courbe est coupé sur la capture' : '' }; } const top = Math.round(hd ? hd.y1 : Math.max(0, nb[0].y0 - 1.1 * (nb[1].y0 - nb[0].y0))); let base = 0, xa = w, xb = 0; const cols = new Int32Array(w).fill(-1), bas = new Int32Array(w), y9 = Math.round(an.y0) - 1;
  // par colonne : la plus longue bande rouge (les traits de repère fins n’y coupent pas) ; elle doit reposer sur le même bas que les autres
  for (let x = 0; x < w; x++) { let a = -1, z = -1, n = 0; for (let y = top; y <= y9; y++) { if (y < y9 && red(x, y)) { if (a < 0) a = y; z = y; } else if (a >= 0 && (y === y9 || y - z > 6)) { if (z - a > n) { n = z - a; cols[x] = a; bas[x] = z; } a = -1; } } }
  const Z = []; for (let x = 0; x < w; x++) if (cols[x] >= 0 && bas[x] - cols[x] > 12) Z.push(bas[x]); if (Z.length < w * .3) return { why: '' }; Z.sort((a, b) => a - b); base = Z[Z.length >> 1]; for (let x = 0; x < w; x++) if (cols[x] >= 0 && (Math.abs(bas[x] - base) > 8 || cols[x] >= base - 1)) cols[x] = -1;
  // une courbe est une plage de colonnes continue : les points rouges isolés (icône, bord coloré d’un chiffre) ne comptent pas
  let r0 = -1, last = -1, best = [0, -1]; for (let x = 0; x <= w; x++) { if (x < w && cols[x] >= 0) { if (r0 < 0) r0 = x; last = x; } else if (r0 >= 0 && (x === w || x - last > w * .012)) { if (last - r0 > best[1] - best[0]) best = [r0, last]; r0 = -1; } } [xa, xb] = best;
  if (xb - xa < w * .4) return { why: '' };
  const Y = W.map(m => ({ ...m, t: m.t.replace(/^[^\d]+|[^\d]+$/g, '') })).filter(m => /^\d{2,3}$/.test(m.t) && m.x0 < xa && m.x1 <= xa + w * .02 && m.y0 > top && m.y1 < base + 40 && +m.t >= 40 && +m.t <= 230).map(m => [(m.y0 + m.y1) / 2, +m.t]), fit = P => { const n = P.length, a = P.reduce((s, p) => s + p[0], 0) / n, b = P.reduce((s, p) => s + p[1], 0) / n, q = P.reduce((s, p) => s + (p[0] - a) ** 2, 0), k = q ? P.reduce((s, p) => s + (p[0] - a) * (p[1] - b), 0) / q : 0; return v => b + k * (v - a); };
  // droite d’échelle : un nombre mal lu ne compte pas, si au moins deux tiers des autres s’accordent
  const fitR = (P, tol) => { let B = []; P.forEach((p, i) => P.slice(i + 1).forEach(q => { if (Math.abs(p[0] - q[0]) < 8) return; const f = fit([p, q]), I = P.filter(r => Math.abs(f(r[0]) - r[1]) <= tol); if (I.length > B.length) B = I; })); return B.length >= 2 && B.length >= P.length * .66 ? fit(B) : null; };
  if (Y.length < 2) return { why: 'l’échelle du pouls n’est pas visible', strip: [Math.max(0, top - 10), Math.min(img.height, base + 30), Math.round(xa + w * .015)] }; const fy = fitR(Y, 1.5); if (!fy || fy(0) < fy(base)) return { why: 'l’échelle du pouls est mal lue' };
  const V = []; for (let x = xa; x <= xb; x++) if (cols[x] >= 0) V.push([x, fy(cols[x])]); const mx = Math.max(...V.map(v => v[1])), av = V.reduce((s, v) => s + v[1], 0) / V.length, flat = V.filter(v => v[1] > mx - .3).length;
  if ((F.hrmax && mx < F.hrmax - 8) || flat > V.length * .2) return { why: 'le haut de la courbe est coupé sur la capture' }; if (F.hrmax && mx > F.hrmax + 5) return { why: 'la courbe ne correspond pas au maximum écrit' };
  if (F.hr && Math.abs(av - F.hr) > 7) return { why: 'la courbe ne correspond pas à la moyenne écrite' };
  // axe du bas : temps (0:10 = heures:minutes, 10:00 = minutes:secondes) ou kilomètres
  const A = W.filter(m => m.y0 > base - 6 && m.y1 < Math.min(an.y0, base + 110)), TT = A.filter(m => /^\d{1,2}:\d{2}(:\d{2})?$/.test(m.t)), hm = TT.some(m => /^0:\d{2}$/.test(m.t)), T = TT.map(m => { const p = m.t.split(':').map(Number); return [(m.x0 + m.x1) / 2, p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : hm ? p[0] * 3600 + p[1] * 60 : p[0] * 60 + p[1]]; });
  let fx, tot = 0; if (T.length >= 2) { fx = fitR(T, 40); if (!fx || Math.abs(fx(xa)) > 60) return { why: 'l’axe du temps est mal lu' }; tot = Math.round(fx(xb)); } else if (F.sec) fx = x => (x - xa) / (xb - xa) * F.sec; else return { why: 'l’axe du temps n’est pas visible' };
  const n = Math.min(300, V.length), pts = []; for (let i = 0; i < n; i++) { const v = V[Math.round(i * (V.length - 1) / Math.max(1, n - 1))]; pts.push([Math.max(0, Math.round(fx(v[0]))), Math.round(v[1])]); } return { pts, tot, km: T.length < 2 };
}
// ---------- captures → activités ----------
// Deux captures vont ensemble si aucun chiffre ne se contredit ; sinon elles viennent de deux activités.
const capClash = (A, B) => { const far = (a, b, p, m) => a != null && b != null && Math.abs(a - b) > Math.max(m, p * Math.max(a, b)); const da = A.sec || A.tot, db = B.sec || B.tot; return far(A.dist, B.dist, .01, .02) || far(A.sec, B.sec, .01, 2) || far(A.hr, B.hr, 0, 1) || far(A.hrmax, B.hrmax, 0, 1) || far(A.kcal, B.kcal, .02, 2) || far(A.asc, B.asc, .02, 2) || far(da, db, .08, 60) || !!(A.date && B.date && A.date.d !== B.date.d) || !!(A.tot && !A.dist && B.dist) || !!(B.tot && !B.dist && A.dist); };
function capMerge(L) {
  const G = []; L.forEach(x => { const g = [...G].reverse().find(g => !capClash(g.F, x.F)); if (!g) G.push({ F: { ...x.F }, X: [x] }); else { g.X.push(x); Object.entries(x.F).forEach(([k, v]) => { if (g.F[k] == null || g.F[k] === '' || (Array.isArray(v) && v.length && !(g.F[k] || []).length)) g.F[k] = v; }); } });
  return G.map(g => capSettle(g));
}
function capSettle(g) {
  const F = g.F, ok = F.kmt && F.kmt.length ? (() => { const full = F.kmt.filter(r => r.km >= 1), last = F.kmt.at(-1), part = last.km < 1 ? last : null, km = F.dist || full.length + (part ? part.km : 0), t = full.reduce((a, r) => a + r.sec, 0) + (part ? part.sec * Math.max(0, km - full.length) : 0); return F.kmt.every(r => r.sec) && (!F.dist || full.length === Math.floor(F.dist + .02)) && (!F.sec || Math.abs(t - F.sec) < Math.max(20, F.sec * .02)); })() : false;
  if (F.kmt && !ok) { delete F.kmt; F.kmbad = 1; }
  if (F.dist && F.sec && F.pace && Math.abs(F.sec / F.dist - F.pace) > 8) F.warn = 'La distance, la durée et l’allure ne tombent pas juste : vérifie ces trois chiffres.';
  if (!F.sec && F.tot) { F.sec = F.tot; F.secEst = 1; } if (!F.sport) F.sport = F.dist ? 'course' : 'muscu'; return g;
}
async function capFiles(files, sid) {
  const L = [...files].filter(f => /^image\//.test(f.type) || /\.(png|jpe?g|webp|heic)$/i.test(f.name)).slice(0, 12); if (!L.length) return toast('Choisis des captures d’écran (images)');
  const say = (t, p) => { const e = $('#capMsg'), b = $('#capBar'); if (e) e.textContent = t; if (b) b.style.width = Math.round(p * 100) + '%'; };
  sheet(`<h2>📸 Lecture des captures</h2><div class="card"><div class="small" id="capMsg" aria-live="polite">Préparation…</div><div class="pbar" style="margin-top:10px"><i id="capBar" style="width:4%"></i></div><p class="mu tiny" style="margin:10px 0 0;line-height:1.5">La lecture se fait sur ton téléphone : tes captures ne sont ni envoyées ni gardées. La première fois, l’outil de lecture se télécharge (environ 3 Mo).</p></div>`);
  const R = []; let bad = 0;
  try { say('Chargement de l’outil de lecture…', .08); await capWorker(); } catch (e) { capStop(); return sheet(`<h2>📸 Lecture impossible</h2><p class="small">L’outil de lecture n’a pas pu se charger. Vérifie ta connexion : il ne se télécharge qu’une fois, ensuite il marche hors ligne.</p><button class="btn pri w" onclick="openConnect()">Retour</button>`); }
  for (let i = 0; i < L.length; i++) {
    if (!$('#capMsg')) { capStop(); return; } say(`Capture ${i + 1} sur ${L.length}…`, .1 + .9 * i / L.length);
    try { const x = await capRead(L[i]), F = capFacts(x.W, x.w); let C = capCurve(x.img, x.W, x.w, F); if (C.strip) C = capCurve(x.img, x.W.concat(await capStrip(x, C.strip)), x.w, F); if (C.pts) { F.pts = C.pts; F.tot = C.tot; F.ptkm = C.km; } else if (C.why) F.cwhy = C.why; const at = F._at; delete F._at; if (!Object.keys(at).length && !F.date && !F.kmt) { bad++; continue; } R.push({ F, th: x.thumb }); } catch (e) { bad++; }
  }
  setTimeout(() => { if (!$('#capMsg')) capStop(); }, 60000); if (!$('#capMsg')) return;
  if (!R.length) return sheet(`<h2>📸 Rien de lisible</h2><p class="small" style="line-height:1.5">Je n’ai reconnu aucun chiffre d’activité. Capture l’écran où l’on voit la distance, la durée ou le pouls avec leur nom, sans zoomer.</p><button class="btn pri w" onclick="openConnect()">Retour</button>`);
  CAP = { G: capMerge(R), i: 0, bad, sid: sid || null, done: 0 }; capShow();
}
// séances déjà là, le même jour ou proches : pour compléter au lieu de compter deux fois
function capNear(F) {
  const d = F.date && F.date.d, L = S.sessions.filter(s => (d ? s.date === d : daysSince(s.date) <= 30)), dm = s => (s.sec || s.dur * 60 || 0);
  const same = s => (F.dist && distKm(s) ? Math.abs(distKm(s) - F.dist) < F.dist * .05 : s.sport === F.sport || (F.sport === 'muscu' && s.items)) && (!F.sec || !dm(s) || Math.abs(dm(s) - F.sec) < Math.max(300, F.sec * .15));
  return { L: L.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12), best: d ? L.find(same) : null };
}
function capShow() {
  const g = CAP.G[CAP.i]; if (!g) return capEnd(); const F = g.F, N = capNear(F), hrOnly = !F.dist && !F.date && (F.hr || F.pts), to = CAP.sid || (N.best ? N.best.id : ''), P = SPORTS[F.sport] || SPORTS.autre;
  const f = (id, l, v, x = '') => `<label class="f">${l}<input class="in" id="${id}" value="${esc(v ?? '')}" ${x}></label>`, dec = 'inputmode="decimal" autocomplete="off"';
  sheet(`<h2>📸 ${CAP.G.length > 1 ? `Activité ${CAP.i + 1} sur ${CAP.G.length}` : 'Vérifie ce que j’ai lu'}</h2><p class="mu small" style="line-height:1.5">${hrOnly ? 'Je n’ai trouvé que le pouls : ajoute-le à une séance, ou complète pour en créer une.' : 'Corrige si besoin, puis enregistre.'}${CAP.bad && !CAP.i ? ` ${CAP.bad} image${CAP.bad > 1 ? 's' : ''} sans chiffre reconnu.` : ''}</p>
    <div class="row" style="gap:8px;overflow-x:auto;margin:8px 0">${g.X.map((x, i) => `<div style="position:relative;flex:none"><img src="${x.th}" alt="Capture ${i + 1}" style="height:84px;border-radius:10px;border:1px solid var(--line2)">${g.X.length > 1 ? `<button class="cap-x" onclick="capSplit(${i})" aria-label="Cette capture vient d’une autre activité">${ic('x')}</button>` : ''}</div>`).join('')}</div>
    ${g.X.length > 1 ? '<p class="mu tiny" style="margin:0 0 8px">Une capture vient d’une autre activité ? Touche sa croix, elle sera traitée à part.</p>' : ''}
    ${F.warn ? `<div class="tip" style="border-color:rgba(245,158,11,.55)">⚠️ ${F.warn}</div>` : ''}
    <label class="f">Où l’enregistrer<select class="in" id="cpTo" onchange="capTo(this.value)"><option value="">Nouvelle activité</option>${N.L.map(s => `<option value="${s.id}" ${s.id === to ? 'selected' : ''}>Compléter : ${esc((s.nom || SPORTS[s.sport].nom).slice(0, 34))} · ${fmtDate(s.date, { day: 'numeric', month: 'short' })}</option>`).join('')}</select></label>
    ${N.best && !CAP.sid ? `<p class="mu tiny" style="margin:4px 0 0">Une séance ressemblante existe déjà ce jour-là : la compléter évite de la compter deux fois.</p>` : ''}
    <div id="cpNew" ${to ? 'hidden' : ''}><div class="grid2"><label class="f">Sport<select class="in" id="cpS">${Object.entries(SPORTS).map(([k, s]) => `<option value="${k}" ${k === F.sport ? 'selected' : ''}>${s.nom}</option>`).join('')}</select></label>
      <label class="f">Date<input class="in" type="date" id="cpD" max="${today()}" value="${F.date ? F.date.d : ''}"></label></div>
      ${F.date && F.date.sure ? '' : `<p class="mu tiny" style="margin:4px 0 0">📅 ${F.date ? 'La capture dit « aujourd’hui » ou « hier » : vérifie la date.' : 'La date n’est pas sur la capture : choisis-la.'}</p>`}
      ${f('cpN', 'Nom', F.nom || P.nom, 'maxlength="60"')}<div class="grid2">${f('cpT', `Durée${F.secEst ? ' (lue sur la courbe)' : ''}`, F.sec ? fmtClock(F.sec) : '', 'inputmode="text" placeholder="45:30"')}${f('cpK', 'Distance (km)', F.dist ? fr(F.dist, 2) : '', dec)}</div>${f('cpA', 'Dénivelé + (m)', F.asc != null ? Math.round(F.asc) : '', dec)}</div>
    <div class="grid3" style="gap:8px">${f('cpH', 'Pouls moyen', F.hr, dec)}${f('cpM', 'Pouls max', F.hrmax, dec)}${f('cpC', 'Calories', F.kcal, dec)}</div>
    ${F.pts ? `<h3 class="sec">Courbe du pouls lue</h3><canvas class="ch" id="capCh" height="150"></canvas>${F.ptkm ? '<p class="mu tiny">La capture est en kilomètres : la courbe est répartie sur la durée, à peu près.</p>' : ''}` : F.cwhy ? `<p class="mu tiny" style="margin-top:8px">📈 Courbe du pouls non reprise : ${F.cwhy}.</p>` : ''}
    ${F.kmt ? `<h3 class="sec">Kilomètres lus</h3>${kmtHtml(F.kmt)}` : F.kmbad ? '<p class="mu tiny" style="margin-top:8px">⏱️ Tableau des kilomètres non repris : il est incomplet ou ne correspond pas à la durée.</p>' : ''}
    <label class="f">Provenance<select class="in" id="cpP">${[['strava', 'Strava'], ['garmin', 'Garmin'], ['fichier', 'Autre']].map(([k, l]) => `<option value="${k}" ${k === (F.src || 'strava') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <div id="cpR" ${to ? 'hidden' : ''} style="margin-top:8px">${rpeField('cpRp')}</div><div id="cpE" role="alert"></div>
    <div class="grid2" style="margin-top:14px"><button class="btn ghost" onclick="capNext()">${CAP.G.length > 1 ? 'Passer' : 'Annuler'}</button><button class="btn pri" onclick="capSave()">${ic('check')}Enregistrer</button></div>`);
  if (F.pts) setTimeout(() => { const c = $('#capCh'); if (c) multiLine(c, [{ n: 'Pouls', pts: F.pts.map(([t, v]) => [t * 1000, v]), col: '#f43f5e', nodots: 1, w: 4 }], { h: 380, u: 'bpm', tlab: t => mmss(t / 1000), head: hrHead }); }, 60);
}
function capTo(v) { ['#cpNew', '#cpR'].forEach(q => { const e = $(q); if (e) e.hidden = !!v; }); }
function capSplit(i) { const g = CAP.G[CAP.i], [x] = g.X.splice(i, 1); CAP.G.splice(CAP.i, 1, ...capMerge(g.X).slice(0, 1), capSettle({ F: { ...x.F }, X: [x] })); capShow(); }
const kmtHtml = K => `<div class="card" style="padding:8px 10px"><table class="cmp-t"><thead><tr><th>km</th><th>Allure</th>${K.some(r => r.dz != null) ? '<th>Dénivelé</th>' : ''}${K.some(r => r.hr) ? '<th>Pouls</th>' : ''}</tr></thead><tbody>${K.map(r => `<tr><td class="mu">${fr(+r.km, r.km < 1 ? 1 : 0)}</td><td><b>${fmtClock(+r.sec)}</b></td>${K.some(q => q.dz != null) ? `<td>${r.dz != null ? (r.dz > 0 ? '+' : r.dz < 0 ? '−' : '') + Math.abs(+r.dz) + ' m' : '—'}</td>` : ''}${K.some(q => q.hr) ? `<td>${+r.hr || '—'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
function capSave() {
  const g = CAP.G[CAP.i], F = g.F, val = id => ($('#' + id) || {}).value || '', num = (id, a, b) => { const t = val(id).trim(); if (!t) return null; const v = capNum(t); return v >= a && v <= b ? v : NaN; }, err = t => { $('#cpE').innerHTML = `<div class="tip" style="border-color:rgba(244,63,94,.55);margin-top:10px">⚠️ ${t}</div>`; };
  const hr = num('cpH', 40, 230), mx = num('cpM', 50, 240), kc0 = num('cpC', 1, 15000), src = val('cpP'), to = val('cpTo'); if ([hr, mx, kc0].some(Number.isNaN)) return err('Un chiffre du pouls ou des calories n’est pas possible.'); if (hr && mx && hr > mx) return err('Le pouls moyen dépasse le pouls maximum.');
  const hrd = hr || mx ? { avg: hr ? Math.round(hr) : null, max: mx ? Math.round(mx) : null, ...(kc0 ? { kcal: Math.round(kc0) } : {}), src, cap: 1, pts: F.pts || null } : null;
  if (to) { const s = S.sessions.find(x => x.id === to); if (!s) return err('Cette séance n’existe plus.'); if (!hrd && !F.kmt) return err('Rien à ajouter : ni pouls, ni kilomètres.');
    if (hrd) { const old = s.hrd || {}; s.hrd = { ...old, ...hrd, avg: hrd.avg || old.avg || null, max: hrd.max || old.max || null, pts: hrd.pts || old.pts || null }; } if (F.kmt && !s.trk) s.kmt = F.kmt; save(); CAP.last = s.id; CAP.done++; return capNext(); }
  const d = val('cpD'), sport = val('cpS'), sp = SPORTS[sport], sec = capSec(val('cpT').trim()) || (/^\d{1,3}$/.test(val('cpT').trim()) ? +val('cpT') * 60 : 0), km = num('cpK', .01, 1000), asc = num('cpA', 0, 12000);
  if (!YMDOK(d) || d > today()) return err('Choisis la date de l’activité.'); if (!(sec >= 30)) return err('Écris la durée, par exemple 45:30 ou 45.'); if (Number.isNaN(km)) return err('La distance n’est pas possible.'); if (Number.isNaN(asc)) return err('Le dénivelé n’est pas possible.');
  const start = d + 'T' + (F.date && F.date.d === d && F.date.h || '12:00'), s = { id: uid(), date: d, sport, nom: val('cpN').trim().slice(0, 60) || sp.nom, dur: Math.max(1, Math.round(sec / 60)), sec, secR: sec, rpe: rpeGet('cpRp'), notes: '', ext: { src, cap: 1, start, hr: hr ? Math.round(hr) : null, hrmax: mx ? Math.round(mx) : null, kcal: kc0 ? Math.round(kc0) : null } };
  if (km && sp.dist) s.dist = sp.dist === 'm' ? Math.round(km * 1000) : +km.toFixed(2); if (asc != null && sp.deniv) s.deniv = Math.round(asc); if (hrd) s.hrd = hrd;
  if (F.kmt && (!km || Math.abs(km - (F.dist || km)) < .05)) { s.kmt = F.kmt; s.splits = F.kmt.filter(r => r.km >= 1).map(r => r.sec); }
  miniTag(s); S.sessions.push(s); if (!S.profile.sports.includes(sport)) S.profile.sports.push(sport); save(); CAP.last = s.id; CAP.done++; capNext();
}
const YMDOK = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d));
function capNext() { CAP.i++; CAP.sid = null; CAP.G[CAP.i] ? capShow() : capEnd(); }
function capEnd() { const n = CAP ? CAP.done : 0, id = CAP && CAP.last; CAP = null; capStop(); closeSheet(); if (!n) return toast('Rien n’a été enregistré'); render(); checkBadges(); toast(`📸 ${n} activité${n > 1 ? 's' : ''} enregistrée${n > 1 ? 's' : ''}`, 3200); if (n === 1) setTimeout(() => openSession(id), 350); }
const capInput = sid => `<input type="file" accept="image/*" multiple hidden onchange="capFiles([...this.files]${sid ? `,'${sid}'` : ''});this.value=''">`;
