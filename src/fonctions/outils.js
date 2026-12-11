// ===================== Petits outils communs (dates, nombres, calculs) =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

function showErr(m) { try { const d = document.createElement('div'); d.className = 'toast'; d.style.background = '#7f1d1d'; d.textContent = '⚠️ Erreur : ' + m + ' — envoyez une capture'; document.body.appendChild(d); setTimeout(() => d.remove(), 7000); } catch (e) {} }
// ---- outils communs : texte et nombres ----
// minuscules sans accents (recherche, comparaisons)
function norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
// nombre à la française : fr(8, 1) → « 8,0 »
function fr(v, d = 1) { return (+v || 0).toFixed(d).replace('.', ','); }
function frDec(v) { return v == null || v === '' ? '' : String(v).replace('.', ','); }
function blank() { return { v: 3, profile: { prenom: '', age: 30, sexe: 'h', poids: '', taille: '', obj: 'forme', jours: 3, mat: ['aucun'], sports: [] }, sessions: [], templates: [], tests: [], prog: null, goals: [], skipTest: false, body: [], remind: null, avail: {}, weekOk: {} }; }
function load() {
  let raw = null; try { raw = localStorage.getItem(KEY); const s = JSON.parse(raw); if (s && s.v === 3) { return migrate(Object.assign(blank(), s)); } } catch (e) { try { if (raw) localStorage.setItem(KEY + '_abime_' + Date.now(), raw); } catch (e2) {} SV.corrupt = true; } // données abîmées : gardées à part, la copie de secours prendra le relais
  const s = blank();
  try { // reprise des données de l'ancienne version (apexfit_state)
    const o = JSON.parse(localStorage.getItem('apexfit_state'));
    if (o && Array.isArray(o.workouts)) {
      const map = { 'Développé Couché': 'dc', 'Squat': 'squat', 'Tractions': 'tractions', 'Développé Militaire': 'dm', 'Soulevé de Terre': 'sdt', 'Curl Biceps': 'curl' };
      o.workouts.forEach(w => {
        if (w.type === 'running') s.sessions.push({ id: uid(), date: w.date, sport: 'course', nom: 'Course', dur: +w.duration || 0, dist: +w.distance || 0, deniv: +w.elevation || 0, rpe: 0 });
        else if (w.type === 'muscu') s.sessions.push({ id: uid(), date: w.date, sport: 'muscu', nom: w.exercise, dur: (w.sets || 3) * 3, rpe: 0, items: [{ mv: map[w.exercise] || w.exercise, n: w.exercise, sets: Array.from({ length: w.sets || 1 }, () => ({ reps: w.reps, kg: w.weight, done: true })) }] });
      });
      (o.goals || []).forEach(g => s.goals.push({ id: uid(), type: g.unit === 'km' ? 'km' : 'seances', sport: g.unit === 'km' ? 'course' : (g.id === 2 ? 'muscu' : 'all'), target: g.target, titre: g.title, penalite: g.penalty }));
      s.profile.sports = [...new Set(s.sessions.map(x => x.sport))];
    }
  } catch (e) {}
  if (!s.goals.length) s.goals = [{ id: uid(), type: 'seances', sport: 'all', target: 3, titre: '3 séances par semaine', penalite: '1 séance bonus' }];
  return s;
}
function interp(T, x) { if (x <= T[0][0]) return T[0][1] * x / T[0][0] > 6 ? T[0][1] * x / T[0][0] : 6; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, va] = T[i - 1], [b, vb] = T[i]; return va + (vb - va) * (x - a) / (b - a); } return T.at(-1)[1]; }
/* Nom automatique d'une séance d'après ses exercices : « Pompes · Squat + 2 » */
function autoNom(items) { const n = [...new Set((items || []).map(it => it.n || mvName(it)).filter(Boolean))]; return n.length ? n.slice(0, 2).join(' · ') + (n.length > 2 ? ' + ' + (n.length - 2) : '') : 'Séance libre'; }
// lecture d'un ZIP (export Garmin « original », archive Strava) sans tout charger en mémoire
async function* zipEntries(file) {
  const tailLen = Math.min(file.size, 66000), tail = new Uint8Array(await file.slice(file.size - tailLen).arrayBuffer()), tv = new DataView(tail.buffer);
  let e = -1; for (let i = tail.length - 22; i >= 0; i--) if (tv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('ZIP illisible');
  const n = tv.getUint16(e + 10, true), cdSize = tv.getUint32(e + 12, true), cdOff = tv.getUint32(e + 16, true);
  const cd = new Uint8Array(await file.slice(cdOff, cdOff + cdSize).arrayBuffer()), cv = new DataView(cd.buffer), dec = new TextDecoder();
  for (let i = 0, p = 0; i < n && p < cd.length; i++) {
    const method = cv.getUint16(p + 10, true), csize = cv.getUint32(p + 20, true), nl = cv.getUint16(p + 28, true), xl = cv.getUint16(p + 30, true), cl = cv.getUint16(p + 32, true), lo = cv.getUint32(p + 42, true);
    const name = dec.decode(cd.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (!/\.(fit|gpx|tcx)(\.gz)?$/i.test(name)) continue;
    const lh = new DataView(await file.slice(lo, lo + 30).arrayBuffer()), start = lo + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
    const raw = new Uint8Array(await file.slice(start, start + csize).arrayBuffer());
    yield { name, data: method === 8 ? await inflateRaw(raw) : raw };
  }
}
function frNum(t) {
  const W = Object.keys(NUMW).join('|'), re = new RegExp(`\\b(?:${W})(?:(?:[\\s-]+(?:et[\\s-]+)?)(?:${W}))*\\b`, 'g');
  t = t.replace(re, m => {
    const out = []; let tot = 0, cur = 0, last = null;
    const flush = () => { if (last !== null) out.push(String(tot + cur)); tot = 0; cur = 0; last = null; };
    m.split(/(\s+et\s+|[\s-]+)/).forEach(tok => {
      const w = tok.trim(); if (!w || w === 'et' || /^[\s-]+$/.test(tok)) return; const v = NUMW[w];
      const joins = last !== null && ((v === 100 && tot === 0 && cur >= 1 && cur <= 9) || v === 1000 || (v === 20 && cur % 100 === 4) || (last >= 20 && last % 10 === 0 && last < 100 && v < (last === 60 || last === 80 ? 20 : 10)) || (last >= 100 && v < 100 && cur % 100 === 0));
      if (!joins) flush();
      if (v === 100) cur = (cur || 1) * 100; else if (v === 1000) { tot += (cur || 1) * 1000; cur = 0; } else if (v === 20 && cur % 100 === 4) cur += 76; else cur += v; last = v === 20 && cur % 100 === 80 ? 80 : v;
    }); flush(); return out.join(' ');
  });
  return t.replace(/(\d+)\s*(?:h|heures?)\s*(?:et\s*)?demie?\b/g, (m, h) => `${h} h 30`).replace(/(\d+)\s*(km|kilometres?)\s*et\s*demi\b/g, (m, k, u) => `${+k + .5} ${u}`).replace(/(\d+)\s*(?:min|minutes?)\s*et\s*demie?\b/g, (m, k) => `${k} min 30 s`);
}
function roundRect(x, a, b, w, h, r) { r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
