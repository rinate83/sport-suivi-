const APEX_ID = 'apexfit-rinate83-7f3c9e'; // empreinte de l’auteur original
// ===================== COMPATIBILITÉ (iPhone anciens) + ERREURS VISIBLES =====================
if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', { value: function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; }, writable: true, configurable: true });
if (!Array.prototype.flat) Object.defineProperty(Array.prototype, 'flat', { value: function () { return [].concat(...this); }, writable: true, configurable: true });
if (!Array.prototype.flatMap) Object.defineProperty(Array.prototype, 'flatMap', { value: function (f) { return [].concat(...this.map(f)); }, writable: true, configurable: true });
window.addEventListener('error', e => showErr(e.message));
window.addEventListener('unhandledrejection', e => showErr(e.reason && e.reason.message || String(e.reason)));
function showErr(m) { try { const d = document.createElement('div'); d.className = 'toast'; d.style.background = '#7f1d1d'; d.textContent = '⚠️ Erreur : ' + m + ' — envoyez une capture'; document.body.appendChild(d); setTimeout(() => d.remove(), 7000); } catch (e) {} }

// ===================== OUTILS =====================
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ymd(new Date());
const fmtDate = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => parseD(s).toLocaleDateString('fr-FR', o);
const mmss = s => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;
const hmin = m => m >= 60 ? `${Math.floor(m / 60)} h ${pad(Math.round(m % 60))}` : `${Math.round(m)} min`;
const mvById = id => LIB.find(m => m.id === id);
// image d'un mouvement : 2 images = animation départ ↔ arrivée
function mvImg(id, cls = '') {
  const m = IMG[id]; if (!m) return '';
  const src = i => `img/${m[2] || ''}${m[3] || id}-${i}.${m[0]}`;
  const ctl = cls === 'big' && m[1] > 1 ? `<span class="mvctl"><button onclick="event.stopPropagation();this.closest('.mvimg').classList.toggle('slow');this.textContent=this.closest('.mvimg').classList.contains('slow')?'🐢 Ralenti':'⏩ Normal'">⏩ Normal</button><button onclick="event.stopPropagation();const e=this.closest('.mvimg');e.classList.toggle('paused');this.textContent=e.classList.contains('paused')?'▶':'⏸'">⏸</button></span>` : '';
  return `<span class="mvimg ${cls} ${m[1] > 1 ? 'anim' : ''}"><img src="${src(0)}" alt="" loading="lazy">${m[1] > 1 ? `<img src="${src(1)}" alt="" loading="lazy">` : ''}${ctl}</span>`;
}
const mvName = it => it.n || (mvById(it.mv) || {}).n || it.mv;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const monday = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const ICONS = {
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', trend: '<path d="M3 20h18"/><path d="m4 15 5-5 4 4 7-7"/><path d="M15 7h5v5"/>', dumb: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  play: '<path d="M7 4v16l13-8z"/>', trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z"/>', test: '<path d="M9 3h6M10 3v6L4 20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1L14 9V3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>', edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'
};
const ic = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
function toast(t, ms = 2200) { try { toast0(t, ms); } catch (e) {} }
function toast0(t, ms) { /* toasts en haut, empilés (2 max), sans doublon */
  let box = document.querySelector('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  [...box.children].forEach(c => { if (c.textContent === t) c.remove(); }); while (box.children.length >= 2) box.firstChild.remove();
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; box.appendChild(d); setTimeout(() => d.remove(), Math.min(ms, 4000) + Math.min(1500, t.length * 15)); }
function frDec(v) { return v == null || v === '' ? '' : String(v).replace('.', ','); }
function beep(f = 880, ms = 180) { try { const a = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)()), o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.25, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + ms / 1000); o.start(); o.stop(a.currentTime + ms / 1000); } catch (e) {} try { navigator.vibrate && navigator.vibrate(200); } catch (e) {} }

// ===================== DONNÉES =====================
const KEY = 'apexfit_v3';
let S = load();
try { myExoSync(); } catch (e) {}
try { bikeCatalog(); bikePlanInstall(); triPlanInstall(); tendonsInstall(); tendonize(); pbInstall(); } catch (e) { console.error(e); }
try { themeApply(S.theme); lightApply(); } catch (e) {}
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
function save() { saveNow(); } // v5.4 : stockage principal + copie de secours (voir v54.js)
const sessionsOf = sp => S.sessions.filter(x => !sp || x.sport === sp);
const practiced = () => { const set = new Set([...(S.profile.sports || []), ...S.sessions.map(x => x.sport)]); return Object.keys(SPORTS).filter(k => set.has(k)); };
const distKm = x => !x.dist ? 0 : (SPORTS[x.sport] && SPORTS[x.sport].dist === 'm' ? x.dist / 1000 : x.dist);
const volKg = x => (x.items || []).reduce((a, it) => a + it.sets.filter(s => s.done).reduce((b, s) => b + (+s.reps || 0) * (+s.kg || 0), 0), 0);
const e1rm = (kg, r) => kg * (1 + r / 30);

// ===================== NAVIGATION =====================
let route = { v: 'home' }, calMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
function go(v, p = {}) { if (v === 'sport' && p.sp !== route.sp) { spTab = 'suivi'; libQ = ''; libG = 'Tous'; } route = Object.assign({ v }, p); render(); window.scrollTo(0, 0); navPage(); }
function render() {
  const v = route.v; document.body.classList.toggle('calm', !!S.calm); document.body.classList.toggle('orig', !!S.imgOrig); ageSync();
  $$('.nav button[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v || ((v === 'sport' || v === 'charges') && b.dataset.v === 'sports') || ((v === 'lib' || v === 'wods') && b.dataset.v === 'programmes') || ((v === 'defis' || v === 'coach') && b.dataset.v === 'sports')));
  const back = ['sport', 'lib', 'defis', 'charges'].includes(v), bT = v === 'lib' ? '📚 Exercices' : v === 'defis' ? '🏆 Défis' : v === 'charges' ? '📈 Charges' : '';
  $('#top').innerHTML = `${back ? `<button class="back" onclick="route.v === 'defis' || route.v === 'coach' ? go('sports', { t: 'amis' }) : go(route.v === 'sport' || route.v === 'charges' ? 'sports' : route.v === 'lib' || route.v === 'wods' ? 'programmes' : 'home')">${ic('left')}</button>` : helmIcon(40)}
    <div><b>${back ? esc(bT || SPORTS[route.sp].ic + ' ' + SPORTS[route.sp].nom) : WORDMARK}</b><small>${back ? (bT ? 'Bogatyr' : 'Suivi, mouvements, séances types') : greeting()}</small></div>
    <button class="srch" onclick="searchSheet()" aria-label="Rechercher">🔍</button><div class="streak ${streak() ? 'hot' : ''}">${ic('flame')}<span>${streak()} j</span></div>`;
  try { ({ home: vHome, sports: vProgres, sport: vSport, programmes: vProgrammes, profil: vProfil, coach: vCoach, wods: vWods, lib: vLib, defis: vDefis, charges: vCharges })[v](); if (v !== 'charges') $('#view').insertAdjacentHTML('beforeend', versionFooter());
  enhance(); if ($('#svSt')) saveStatusHtml().then(h => { const e = $('#svSt'); if (e) e.innerHTML = h; });
  }
  catch (e) { console.error(e); $('#view').innerHTML = `<div class="card empty"><div class="e">⚠️</div>Un problème d’affichage est survenu.<br><small class="mu">${esc(e.message)}</small></div>`; }
}
function greeting() { const h = new Date().getHours(); return `${h < 18 ? 'Bonjour' : 'Bonsoir'}${S.profile.prenom ? ' ' + esc(S.profile.prenom) : ''} · ${fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long' })}`; }
// série réelle : jours consécutifs avec au moins une séance (aujourd'hui ou hier pour ne pas casser la série du jour)
function streak() {
  const days = new Set(S.sessions.map(x => x.date)); let d = new Date(); if (!days.has(ymd(d))) d.setDate(d.getDate() - 1);
  let n = 0; while (days.has(ymd(d))) { n++; d.setDate(d.getDate() - 1); } return n;
}
// ===================== CALORIES (MET × kg × heures — Compendium 2024) =====================
// Estimation brute (repos inclus). Mesure de la montre prioritaire si l'activité est importée.
const RUN_MPH = [[4, 6.5], [5, 8.5], [5.5, 9], [6, 9.3], [6.7, 10.5], [7, 11], [7.5, 11.8], [8, 12], [9, 13], [10, 14.8], [11, 16.8], [12, 18.5]];
function interp(T, x) { if (x <= T[0][0]) return T[0][1] * x / T[0][0] > 6 ? T[0][1] * x / T[0][0] : 6; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, va] = T[i - 1], [b, vb] = T[i]; return va + (vb - va) * (x - a) / (b - a); } return T.at(-1)[1]; }
function bodyKg() { if (+S.profile.poids) return +S.profile.poids; const b = (S.body || []).filter(x => +x.poids).sort((a, c) => a.date.localeCompare(c.date)).at(-1); return b ? +b.poids : 0; }
const usesKg = s => (s.items || []).some(it => it.sets.some(z => z.done && +z.kg));
function metOf(s) {
  const r = +s.rpe || 6, h = (+s.dur || 0) / 60, km = distKm(s), kmh = h ? km / h : 0, mph = kmh / 1.609;
  switch (s.sport) {
    case 'course': return kmh > 4 ? interp(RUN_MPH, mph) : r >= 8 ? 11 : r >= 6 ? 9.3 : 8.5;
    case 'velo': return kmh > 3 ? (mph < 10 ? 4 : mph < 12 ? 6.8 : mph < 14 ? 8 : mph < 16 ? 10 : mph < 20 ? 12 : 16.8) : r >= 8 ? 10 : r >= 6 ? 8 : 6.8;
    case 'natation': return r >= 7 ? 9.8 : 5.8;
    case 'ergo': return r >= 8 ? 9.5 : r >= 6 ? 7 : 4.8;
    case 'marche': return (s.deniv && km && s.deniv / km > 30) ? 6 : kmh >= 5.6 ? 4.3 : kmh >= 4.5 ? 3.5 : kmh > 0 ? 3 : r >= 7 ? 6 : 4.3;
    case 'mobilite': return r >= 6 ? 4 : 2.3;
    case 'hiit': return r >= 8 ? 7.5 : r >= 6 ? 7 : 6;
    case 'muscu': return usesKg(s) ? (r >= 8 ? 6 : r >= 5 ? 5 : 3.5) : (r >= 8 ? 8 : r >= 6 ? 5 : r >= 4 ? 3.8 : 2.8);
    default: return r >= 8 ? 7.5 : r >= 5 ? 5.5 : 3.5;
  }
}
/* Temps de travail minimal d'une séance de force : ~3,2 s par répétition (ou durée de la série) + repos après chaque série */
function workMin(s) {
  if (!s.items || !s.items.length) return 0;
  let t = 0;
  s.items.forEach(it => { const ss = (it.sets || []).filter(z => z.done !== false); ss.forEach((z, j) => { t += (+z.sec || (+z.reps || 10) * 3.2) + (j < ss.length - 1 || it !== s.items.at(-1) ? setRest(it, j) : 0); }); });
  return Math.round(t / 60);
}
function setRest(it, j) { const z = (it.sets || [])[j] || {}; return it.rv && z.r != null ? +z.r || 0 : it.rest != null ? +it.rest || 0 : 60; }
/* Nom automatique d'une séance d'après ses exercices : « Pompes · Squat + 2 » */
function autoNom(items) { const n = [...new Set((items || []).map(it => it.n || mvName(it)).filter(Boolean))]; return n.length ? n.slice(0, 2).join(' · ') + (n.length > 2 ? ' + ' + (n.length - 2) : '') : 'Séance libre'; }
function kcalOf(s) {
  if (s.pw && +s.pw.avg && +s.dur) return { k: Math.round(s.pw.avg * s.dur * 60 / 1000), src: 'puissance' }; /* vélo : 1 kJ de travail ≈ 1 kcal dépensée (rendement ~24 %) */
  if (s.hrd && +s.hrd.kcal) return { k: Math.round(+s.hrd.kcal), src: 'montre' };
  if (s.ext && +s.ext.kcal) return { k: Math.round(+s.ext.kcal), src: 'montre' };
  const kg = bodyKg() || 70, age = +S.profile.age || 30, f = age >= 60 ? 2.7 / 3.5 : 1; // ≥ 60 ans : métabolisme de repos plus bas (Compendium seniors)
  let h = Math.max((+s.dur || 0) / 60, workMin(s) / 60); /* séance notée après coup ou chrono trop court : on se base sur le travail réel (séries + repos) */
  if (!h && s.sport === 'course' && distKm(s)) return { k: Math.round(distKm(s) * kg * f), met: 0, kg, est: !bodyKg() }; // ≈ 1 kcal/kg/km
  if (!h) return null; const met = metOf(s);
  return { k: Math.round(met * kg * h * f), met: +met.toFixed(1), kg, est: !bodyKg() };
}
const kc = s => (kcalOf(s) || {}).k || 0;
const kcTxt = k => '≈ ' + (k >= 1000 ? (k / 1000).toFixed(1).replace('.', ',') + ' k' : k) + ' kcal';
function kcalInfo() {
  sheet(`<h2>🔥 Calories : comment c’est calculé</h2><p class="small">Estimation <b>MET × poids (kg) × durée (h)</b>, avec les valeurs du <b>Compendium des activités physiques 2024</b> (référence scientifique).</p>
    <div class="card"><p class="small" style="margin:0">• <b>Course / vélo / marche</b> : selon la vitesse (distance ÷ durée).<br>• <b>Muscu, HIIT, poids du corps, yoga</b> : selon le ressenti (RPE) et la présence de charges.<br>• <b>Activités importées</b> : la valeur mesurée par la montre est utilisée en priorité.<br>• <b>60 ans et plus</b> : valeur corrigée (métabolisme de repos plus bas).</p></div>
    <p class="mu small">Poids utilisé : <b>${bodyKg() || 70} kg</b>${bodyKg() ? '' : ' (par défaut — indiquez votre poids dans « Corps » pour être plus juste)'}.</p>
    <p class="mu small">⚠️ C’est une estimation brute (elle inclut ce que vous auriez dépensé au repos) : comptez ±20–30 % selon la personne. Utile pour comparer vos semaines, pas pour compter au gramme près.</p>`);
}

function weekStats(off = 0) {
  const a = monday(new Date()); a.setDate(a.getDate() + 7 * off); const b = new Date(a); b.setDate(b.getDate() + 7);
  const L = S.sessions.filter(x => { const d = parseD(x.date); return d >= a && d < b; });
  return { L, n: L.length, min: L.reduce((s, x) => s + (+x.dur || 0), 0), km: L.reduce((s, x) => s + distKm(x), 0), kcal: L.reduce((s, x) => s + kc(x), 0), days: new Set(L.map(x => x.date)).size, a };
}

// ===================== ACCUEIL : RÉCAP + CALENDRIER =====================
// ===================== BANNIÈRES MANGA (dessins originaux) =====================
// silhouette « encrée » : membres épais à bouts ronds, contour blanc façon case de manga
function mgFig(p, props = '') {
  const L = (a, b, c) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}${c ? `L${c[0]} ${c[1]}` : ''}`;
  const limbs = [L(p.sh, p.e1, p.h1), L(p.sh, p.e2, p.h2), L(p.hip, p.k1, p.f1), L(p.hip, p.k2, p.f2)].join('');
  const torso = L(p.sh, p.hip);
  const fist = (h, r = 8) => `<circle cx="${h[0]}" cy="${h[1]}" r="${r}"/>`;
  const body = (col, w, hr) => `<g stroke="${col}" fill="${col}" stroke-linecap="round" stroke-linejoin="round"><path d="${torso}" stroke-width="${w + 10}" fill="none"/><path d="${limbs}" stroke-width="${w}" fill="none"/><circle cx="${p.head[0]}" cy="${p.head[1]}" r="${hr}"/>${fist(p.h1, w / 2 + 2)}${fist(p.h2, w / 2 + 2)}</g>`;
  const burst = Array.from({ length: 28 }, (_, i) => { const r = i % 2 ? 62 : 96, t = i / 28 * Math.PI * 2; return `${(100 + r * Math.cos(t)).toFixed(1)},${(104 + r * Math.sin(t) * .9).toFixed(1)}`; }).join(' ');
  return `<polygon points="${burst}" fill="var(--mc)" opacity=".28" stroke="#0b0b0f" stroke-width="2.5" stroke-linejoin="round"/>${props}${body('#fff', 22, 19)}${body('#0b0b0f', 14, 15)}`;
}
var MG_POSE = {
  sprint: { head: [112, 46], sh: [104, 68], hip: [86, 112], e1: [128, 84], h1: [146, 66], e2: [80, 82], h2: [62, 100], k1: [116, 132], f1: [104, 166], k2: [62, 128], f2: [42, 150] },
  lift: { head: [100, 62], sh: [100, 84], hip: [100, 128], e1: [72, 58], h1: [62, 30], e2: [128, 58], h2: [138, 30], k1: [80, 150], f1: [74, 182], k2: [120, 150], f2: [126, 182] },
  punch: { head: [96, 52], sh: [100, 74], hip: [92, 120], e1: [130, 70], h1: [162, 62], e2: [78, 92], h2: [86, 72], k1: [118, 146], f1: [130, 180], k2: [70, 148], f2: [54, 178] },
  victory: { head: [100, 56], sh: [100, 78], hip: [100, 124], e1: [78, 52], h1: [70, 24], e2: [122, 52], h2: [130, 24], k1: [88, 152], f1: [84, 184], k2: [114, 152], f2: [118, 184] },
  focus: { head: [100, 66], sh: [100, 88], hip: [100, 134], e1: [80, 112], h1: [96, 120], e2: [120, 112], h2: [104, 120], k1: [66, 150], f1: [118, 158], k2: [134, 150], f2: [82, 158] },
  pull: { head: [100, 60], sh: [100, 80], hip: [100, 124], e1: [74, 52], h1: [70, 22], e2: [126, 52], h2: [130, 22], k1: [94, 154], f1: [104, 176], k2: [108, 150], f2: [116, 172] },
  rest: { head: [58, 128], sh: [76, 140], hip: [120, 146], e1: [70, 160], h1: [56, 150], e2: [94, 158], h2: [110, 154], k1: [146, 130], f1: [170, 152], k2: [148, 146], f2: [176, 164] }
};
var MG_PROPS = {
  lift: '<g stroke="#fff" stroke-width="12" stroke-linecap="round"><path d="M28 28H172"/></g><g stroke="#0b0b0f" stroke-width="6" stroke-linecap="round"><path d="M28 28H172"/></g><g fill="#0b0b0f" stroke="#fff" stroke-width="3"><rect x="20" y="10" width="14" height="36" rx="3"/><rect x="166" y="10" width="14" height="36" rx="3"/></g>',
  pull: '<path d="M40 22H160" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M40 22H160" stroke="#0b0b0f" stroke-width="6" stroke-linecap="round"/>',
  punch: '<g fill="none" stroke="#0b0b0f" stroke-width="4" stroke-linecap="round" opacity=".9"><path d="M176 50l18-8M178 64h20M176 78l18 8"/></g>',
  rest: '<text x="128" y="92" font-size="26" font-weight="900" fill="#0b0b0f" stroke="#fff" stroke-width="5" paint-order="stroke" font-family="system-ui">Z</text><text x="150" y="70" font-size="20" font-weight="900" fill="#0b0b0f" stroke="#fff" stroke-width="5" paint-order="stroke" font-family="system-ui">z</text><text x="166" y="52" font-size="15" font-weight="900" fill="#0b0b0f" stroke="#fff" stroke-width="4" paint-order="stroke" font-family="system-ui">z</text>',
  focus: '<g fill="none" stroke="#0b0b0f" stroke-width="3" opacity=".55"><path d="M100 18c-30 30-50 60-50 100M100 18c30 30 50 60 50 100"/><path d="M100 4c-40 36-64 72-64 120M100 4c40 36 64 72 64 120" opacity=".6"/></g>'
};
// sfx = onomatopées japonaises courantes en manga (son de pression, de choc, d'élan…)
var BANNERS = [
  { k: 'force1', pose: 'punch', c: '#ef4444', sfx: 'ドン!', t: 'Dépasse tes limites !', s: 'La force naît là où tu voulais abandonner.' },
  { k: 'force2', pose: 'lift', c: '#f59e0b', sfx: 'ゴゴゴ', t: 'Chaque répétition compte', s: 'Petit à petit, ton corps forge sa légende.' },
  { k: 'cardio', pose: 'sprint', c: '#22d3ee', sfx: 'シュッ', t: 'Plus vite qu’hier !', s: 'Ton seul rival, c’est le toi d’hier.' },
  { k: 'mental', pose: 'focus', c: '#a78bfa', sfx: 'ゴゴゴ', t: 'L’esprit d’abord', s: 'Respire. Concentre-toi. Le corps suivra.' },
  { k: 'grit', pose: 'pull', c: '#f43f5e', sfx: 'グッ!', t: 'Ne lâche rien !', s: 'Encore une. Puis encore une.' },
  { k: 'rise', pose: 'victory', c: '#22c55e', sfx: 'キラッ', t: 'Ton futur toi te dit merci', s: 'La discipline d’aujourd’hui, c’est la victoire de demain.' },
  { k: 'start', pose: 'sprint', c: '#f97316', sfx: 'ダッ!', t: 'Le premier pas est le plus dur', s: 'Tu es déjà en route. Continue !' }
];
var MG_SPECIAL = {
  rest: { pose: 'rest', c: '#60a5fa', sfx: 'スー…', t: 'Jour de récupération', s: 'Le muscle se construit pendant le repos. Recharge tes batteries.' },
  win: { pose: 'victory', c: '#facc15', sfx: 'ドーン!', t: 'Mission accomplie !', s: 'Séance terminée. Tu as gagné ce combat.' },
  pr: { pose: 'lift', c: '#facc15', sfx: 'ズドン!', t: 'Nouveau record !', s: 'Niveau supérieur débloqué.' },
  go: { pose: 'punch', c: '#ef4444', sfx: 'いくぞ!', t: 'C’est parti !', s: 'Donne tout.' }
};
function mangaBanner(b, opt = {}) {
  const sub = opt.sub || b.s, tag = opt.tag || '';
  return `<div class="manga ${opt.cls || ''}" style="--mc:${b.c}" ${opt.click ? `onclick="${opt.click}"` : ''}>
    <div class="mg-lines"></div><div class="mg-dots"></div>
    <div class="mg-sfx">${b.sfx}</div>
    <svg class="mg-fig" viewBox="0 0 200 200" aria-hidden="true">${mgFig(MG_POSE[b.pose], MG_PROPS[b.pose] || '')}</svg>
    <div class="mg-txt">${tag ? `<span class="mg-tag">${tag}</span>` : ''}<b>${esc(b.t)}</b><small>${esc(sub)}</small></div>
    ${opt.click ? `<button class="mg-x" aria-label="Masquer les bannières" onclick="event.stopPropagation();mgHide()">✕</button>` : ''}
  </div>`;
}
function mgHide() { S.manga = false; save(); render(); toast('Bannières masquées · réactivables dans Profil › Réglages'); }
// bannière du jour sur l'accueil : change chaque jour, ou d'un geste
var mgIdx = null;
function homeBanner() {
  if (S.manga === false) return '';
  const done = S.sessions.some(x => x.date === today()), planned = plannedMap().has(today());
  const streak = (() => { let n = 0; const d = new Date(); if (!S.sessions.some(x => x.date === ymd(d))) d.setDate(d.getDate() - 1); while (S.sessions.some(x => x.date === ymd(d))) { n++; d.setDate(d.getDate() - 1); } return n; })();
  // la grande affiche « VICTOIRE » ne s’affiche qu’un moment ; ensuite on revient à l’affiche du jour
  if (done && mgIdx == null && S.vicSeen !== today()) { clearTimeout(window.__vic); window.__vic = setTimeout(() => { S.vicSeen = today(); save(); }, 8000); return bogB(['VICTOIRE', streak > 1 ? `${streak} jours d’affilée. Rien ne peut t’arrêter !` : 'Séance faite aujourd’hui. Bravo, bogatyr.'], { tag: 'AUJOURD’HUI ✓', click: 'nextBanner()' }); }
  if (!planned && (S.prog || (S.remind && S.remind.days.length)) && mgIdx == null) return bogA(BOG_PROV[4], { tag: 'JOUR DE REPOS', click: 'nextBanner()' });
  const i = mgIdx == null ? Math.floor(Date.now() / 864e5) : mgIdx;
  return bogOfDay(i, { click: 'nextBanner()' });
}
function nextBanner() {
  haptic(10); mgIdx = (mgIdx == null ? Math.floor(Date.now() / 864e5) : mgIdx) + 1;
  const el = $('#view .bog'); if (el) { el.outerHTML = bogOfDay(mgIdx, { click: 'nextBanner()', cls: 'slam' }); }
}
// écran plein « coup de manga » : départ de séance, record
function mangaSplash(kind, sub, ms = 1500) {
  if (S.manga === false || S.calm) return;
  const d = document.createElement('div'); d.className = 'mg-splash';
  d.innerHTML = mangaBanner(MG_SPECIAL[kind], { cls: 'slam big', sub: sub || MG_SPECIAL[kind].s });
  document.body.appendChild(d); haptic([20, 30, 40]);
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 350); }, ms);
}

// ===================== COACH ADAPTATIF (sans clé) + IA (clé gratuite facultative) =====================
// ---- forme du jour : sommeil, énergie, courbatures, stress (1 à 5)
var READY_Q = [['sleep', '😴', 'Sommeil', ['Très mauvais', 'Mauvais', 'Moyen', 'Bon', 'Excellent']], ['energy', '⚡', 'Énergie', ['À plat', 'Faible', 'Moyenne', 'Bonne', 'Au top']],
  ['sore', '🦵', 'Courbatures', ['Très fortes', 'Fortes', 'Légères', 'Quasi rien', 'Aucune']], ['stress', '🧠', 'Stress', ['Très élevé', 'Élevé', 'Moyen', 'Faible', 'Zen']]];
function readyToday() { const r = (S.ready || {})[today()]; if (!r) return null; const v = READY_Q.map(([k]) => r[k] || 3), avg = v.reduce((a, b) => a + b, 0) / v.length; return { ...r, avg, mode: avg >= 3.5 ? 'go' : avg >= 2.5 ? 'light' : 'rest' }; }
var MODE = { go: ['🟢', 'En forme', 'Séance normale : vous pouvez viser les progressions proposées.'], light: ['🟠', 'Forme moyenne', 'Séance allégée conseillée : version express, une série de moins, sans chercher de record.'], rest: ['🔴', 'Fatigue', 'Récupération conseillée : mobilité douce ou marche, et reportez la séance intense.'] };
function readyForm(after) {
  const r = (S.ready || {})[today()] || {};
  sheet(`<h2>Comment vous sentez-vous ?</h2><p class="mu small">30 secondes pour adapter la séance du jour à votre forme.</p>
    ${READY_Q.map(([k, e, l, lab]) => `<label class="f">${e} ${l}</label><div class="rq" data-k="${k}">${[1, 2, 3, 4, 5].map(v => `<button class="${(r[k] || 0) === v ? 'on' : ''}" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on'));this.classList.add('on');haptic(5)" title="${lab[v - 1]}"><b>${v}</b><small>${lab[v - 1]}</small></button>`).join('')}</div>`).join('')}
    <button class="btn pri w" style="margin-top:16px" onclick="saveReady(${after ? 1 : 0})">Valider</button>`);
}
function saveReady(after) {
  const r = {}; $$('.rq').forEach(d => { const b = d.querySelector('button.on'); r[d.dataset.k] = b ? +b.querySelector('b').textContent : 3; });
  S.ready = S.ready || {}; S.ready[today()] = r; save(); closeSheet(); const t = readyToday(); toast(`${MODE[t.mode][0]} ${MODE[t.mode][1]} : ${t.mode === 'go' ? 'go !' : t.mode === 'light' ? 'séance allégée' : 'récupération'}`, 3200); render();
  if (after) startAdapted();
}
// démarre la prochaine séance adaptée à la forme du jour
function startAdapted() {
  const t = readyToday(), nx = nextProgSession();
  if (!t) { if (nx) return startProgSession(0); return plusMenu(); }
  if (t.mode === 'rest') { const m = PROGRAMS.find(p => p.id === 'mobfull'); if (m) startLive(JSON.parse(JSON.stringify(m.seances[0])), {}); toast('🧘 Récupération active : la séance du programme est gardée pour un autre jour', 4000); return; }
  if (nx) startProgSession(t.mode === 'light' ? 1 : 0); else plusMenu();
}
// ---- charge d'entraînement : effort ressenti × durée (méthode « session-RPE »)
const sLoad = x => (+x.dur || 0) * (+x.rpe || 5);
function loadStats() {
  const now = new Date(), d0 = n => { const d = new Date(now); d.setDate(d.getDate() - n); return ymd(d); };
  const acute = S.sessions.filter(x => x.date > d0(7)).reduce((a, x) => a + sLoad(x), 0);
  const chronic = S.sessions.filter(x => x.date > d0(28)).reduce((a, x) => a + sLoad(x), 0) / 4;
  const ratio = chronic ? acute / chronic : null, hist = S.sessions.some(x => x.date <= d0(21));
  return { acute: Math.round(acute), chronic: Math.round(chronic), ratio, hist };
}
// ---- conseils automatiques (règles simples, sans IA)
function coachTips() {
  const T = [], L = loadStats(), r = readyToday(), last = S.sessions.slice(-3), t = S.tests.at(-1);
  if (r) T.push([MODE[r.mode][0], MODE[r.mode][2]]);
  else T.push(['📝', 'Indiquez votre forme du jour : la séance sera ajustée automatiquement.']);
  if (L.ratio != null && L.hist) {
    if (L.ratio > 1.5) T.push(['⚠️', `Charge de la semaine bien plus haute que d’habitude (×${L.ratio.toFixed(1)}). Allégez les prochains jours pour limiter le risque de blessure.`]);
    else if (L.ratio < 0.8) T.push(['📉', 'Charge en baisse par rapport à vos 4 dernières semaines : reprenez progressivement votre rythme.']);
    else T.push(['✅', 'Charge d’entraînement équilibrée par rapport à vos 4 dernières semaines.']);
  }
  if (last.length >= 2 && last.slice(-2).every(x => +x.rpe >= 9)) T.push(['😮‍💨', 'Vos 2 dernières séances étaient très dures (effort 9–10/10). Prévoyez une séance légère ou un jour de repos.']);
  // mouvements qui stagnent : 3 séances sans progrès de charge → décharge de 10 %
  const stall = []; const byMv = {};
  S.sessions.slice(-30).forEach(s => (s.items || []).forEach(it => { const b = Math.max(0, ...it.sets.filter(z => z.done && z.kg).map(z => +z.kg)); if (b) (byMv[it.mv] = byMv[it.mv] || []).push(b); }));
  Object.entries(byMv).forEach(([mv, v]) => { if (v.length >= 4 && Math.max(...v.slice(-3)) <= v[v.length - 4]) stall.push(mv); });
  if (stall.length) T.push(['🔁', `Stagnation sur ${stall.slice(0, 3).map(m => mvName({ mv: m })).join(', ')} : baissez la charge de 10 % pendant une semaine puis repartez (décharge).`]);
  if (t) { const days = Math.round((Date.now() - parseD(t.date)) / 864e5); if (days > 42) T.push(['🧪', `Votre dernier test date de ${days} jours : refaites-le pour mettre à jour niveaux et exercices.`]); }
  else T.push(['🧪', 'Faites le test de capacités : niveaux, exercices et conseils seront personnalisés.']);
  const imp = S.sessions.filter(x => x.ext).length; if (!imp) T.push(['⌚', 'Importez vos activités Garmin ou Strava pour que le coach tienne compte de tout votre entraînement.']);
  return T;
}
// ---- IA : Google Gemini (clé gratuite) ou fournisseur compatible OpenAI (Groq, OpenRouter, Mistral…)
const AIK = 'apexfit_ai';
const aiCfg = () => { try { return JSON.parse(localStorage.getItem(AIK)) || {}; } catch (e) { return {}; } };
const aiOn = () => !!aiCfg().key;
function aiSaveCfg() {
  const c = { prov: $('#aiProv').value, key: $('#aiKey').value.trim(), base: ($('#aiBase') || {}).value || '', model: ($('#aiModel') || {}).value || '' };
  try { localStorage.setItem(AIK, JSON.stringify(c)); } catch (e) {}
  toast(c.key ? '🤖 Clé enregistrée sur cet appareil' : 'Clé supprimée'); openCoach();
}
let AI_USED = '';
async function aiCall(system, user, json, hist) {
  const c = aiCfg(); if (!c.key) throw new Error('Aucune clé IA'); if (!consentOk('ai')) throw new Error('Accord nécessaire pour utiliser le coach IA');
  const H = (hist || []).slice(-12);
  if ((c.prov || 'gemini') === 'gemini') {
    const models = c.model ? [c.model] : ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite']; /* « latest » = toujours le dernier modèle Flash de Google */
    let err;
    for (const m of models) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [...H.map(x => ({ role: x.r === 'm' ? 'model' : 'user', parts: [{ text: x.t }] })), { role: 'user', parts: [{ text: user }] }], generationConfig: { temperature: .6, maxOutputTokens: 2048, ...(json ? { responseMimeType: 'application/json' } : {}) } }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { const t = (((d.candidates || [])[0] || {}).content || {}).parts; if (t) { AI_USED = m; return t.map(p => p.text || '').join(''); } err = new Error('Réponse vide'); continue; }
      err = new Error((d.error && d.error.message) || 'Erreur ' + r.status); if (r.status === 401 || r.status === 403 || (r.status === 400 && /key|API_KEY/i.test(err.message))) break;
    }
    throw err;
  }
  const base = (c.base || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
  const r = await fetch(base + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.key },
    body: JSON.stringify({ model: c.model || 'llama-3.3-70b-versatile', temperature: .6, messages: [{ role: 'system', content: system }, ...H.map(x => ({ role: x.r === 'm' ? 'assistant' : 'user', content: x.t })), { role: 'user', content: user }], ...(json ? { response_format: { type: 'json_object' } } : {}) }) });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error((d.error && (d.error.message || d.error)) || 'Erreur ' + r.status);
  AI_USED = c.model || 'llama-3.3-70b-versatile'; return d.choices[0].message.content;
}
// contexte envoyé à l'IA : résumé, sans nom ni données superflues
function aiContext() {
  const P = S.profile, t = S.tests.at(-1), L = loadStats(), r = readyToday(), nx = nextProgSession(), d28 = (() => { const d = new Date(); d.setDate(d.getDate() - 28); return ymd(d); })();
  const ses = S.sessions.filter(x => x.date > d28).slice(-40).map(x => ({ date: x.date, sport: x.sport, nom: x.nom || '', min: x.dur, effort: x.rpe, km: distKm(x) ? +distKm(x).toFixed(1) : undefined, kcal: kc(x) || undefined, fc: x.ext && x.ext.hr || undefined,
    exos: x.items ? x.items.map(it => `${it.n || mvName(it)}: ${it.sets.filter(z => z.done).map(z => (z.sec ? z.sec + 's' : z.reps) + (z.kg ? '×' + z.kg + 'kg' : '')).join(', ')}`).slice(0, 8) : undefined }));
  return JSON.stringify({ sante: S.aiHealth && S.health && S.health.done ? { antecedents: (S.health.items || []).map(h => ({ zone: h.zone, type: h.type, date: h.date, etat: h.status, protection: ['aucune', 'vigilance', 'prudence', 'stricte'][hLevel(h)] })), conditions: Object.keys(S.health.conds || {}).filter(k => S.health.conds[k]) } : null, profil: { age: P.age, sexe: P.sexe, poids: P.poids, taille: P.taille, objectif: OBJ[P.obj], seances_semaine_voulues: P.jours, materiel: P.mat, sports_pratiques: (P.pratique || []).map(k => SPEC[k] && SPEC[k].nom) },
    test: t ? { date: t.date, niveau: t.levelTxt, scores_sur_5: Object.fromEntries(Object.entries(t.scores).map(([k, v]) => [QUAL[k], v])), mesures: t.res } : null,
    forme_du_jour: r ? { sommeil: r.sleep, energie: r.energy, courbatures: r.sore, stress: r.stress, note_sur_5: +r.avg.toFixed(1) } : null,
    charge: { semaine: L.acute, moyenne_4_semaines: L.chronic, ratio: L.ratio && +L.ratio.toFixed(2) },
    programme: S.prog ? { nom: (PROGRAMS.find(p => p.id === S.prog.id) || {}).nom, faites: S.prog.done.length } : null,
    prochaine_seance: nx ? { nom: nx.s.nom, sport: nx.s.sport, exercices: (nx.s.items || []).map(it => ({ id: it.mv, nom: mvName(it), series: it.sets, reps: it.reps, sec: it.sec, repos: it.rest })), blocs: nx.s.blocks } : null,
    seances_28_jours: ses });
}
const AI_SYS = 'Tu es le coach sportif de l’application Bogatyr. Réponds en français, de façon concrète, bienveillante et concise (moins de 220 mots), avec des listes courtes. Base-toi uniquement sur les données fournies. Tu n’es pas médecin : en cas de douleur, de malaise ou de problème de santé, conseille de consulter un professionnel. Ne propose jamais de régime extrême ni de surentraînement.';
// rendu simple : **gras**, listes, retours à la ligne
const mdLite = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,4} ?(.+)$/gm, '<b>$1</b>').replace(/^\s*[-*•] (.+)$/gm, '<li>$1</li>').replace(/(<li>.*<\/li>\n?)+/g, m => `<ul>${m.replace(/\n/g, '')}</ul>`).replace(/\n{2,}/g, '\n').replace(/\n/g, '<br>').replace(/<br><ul>/g, '<ul>');
/* Conversation avec mémoire : les derniers échanges sont renvoyés à l’IA pour qu’elle puisse rebondir */
const AI_LBL = { week: '📊 Analyse mes 4 dernières semaines', plan: '🗓️ Propose ma semaine idéale' };
function aiThread() {
  const C = S.aiChat || []; if (!C.length) return '';
  return `<div class="aichat">${C.map(x => x.r === 'u' ? `<div class="aim u">${esc(x.t)}</div>` : `<div class="aim m aibox">${mdLite(x.t)}</div>`).join('')}</div><button class="btn sm ghost" style="margin-top:6px" onclick="aiReset()">🗑 Nouvelle conversation</button>`;
}
function aiReset() { S.aiChat = []; save(); const o = $('#aiOut'); if (o) o.innerHTML = ''; }
async function aiAsk(kind) {
  const out = $('#aiOut'); if (!out) return;
  const q = kind === 'chat' ? ($('#aiQ').value || '').trim() : '';
  if (kind === 'chat' && !q) return;
  const prompt = { week: 'Analyse mes 4 dernières semaines : points positifs, points à corriger, et 3 actions précises pour la semaine prochaine (fréquence, intensité, récupération, exercices).',
    plan: 'Propose ma semaine idéale (jours, type de séance, durée, intensité) en tenant compte de mon objectif, de ma forme, de ma charge et de mes sports pratiqués.', chat: q }[kind];
  const C = S.aiChat = (S.aiChat || []).slice(-16), hist = C.map(x => ({ r: x.r, t: x.t }));
  C.push({ r: 'u', t: AI_LBL[kind] || q, d: today() }); if ($('#aiQ')) $('#aiQ').value = '';
  out.innerHTML = aiThread() + '<div class="aiload"><i></i><i></i><i></i> Le coach réfléchit…</div>'; haptic(8); out.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  try {
    const txt = await aiCall(AI_SYS + ' Tu peux rebondir sur les échanges précédents de la conversation.', `Données de l’utilisateur à jour (JSON) :\n${aiContext()}\n\nDemande : ${prompt}`, false, hist);
    C.push({ r: 'm', t: txt.slice(0, 4000), d: today() }); S.aiLast = { date: today(), kind, txt: txt.slice(0, 4000) }; save();
    out.innerHTML = aiThread(); const lm = [...out.querySelectorAll('.aim')].pop(); if (lm) lm.scrollIntoView({ block: 'start', behavior: 'smooth' });
  } catch (e) { C.pop(); save(); out.innerHTML = aiThread() + `<div class="tip" style="border-color:rgba(244,63,94,.4);color:#fda4af">⚠️ ${esc(e.message)}${/quota|429|rate|exhausted/i.test(e.message) ? '<br>Limite gratuite atteinte : réessayez plus tard.' : /key|API_KEY|401|403/i.test(e.message) ? '<br>Vérifiez votre clé dans les réglages ci-dessous.' : ''}</div>`; }
}
// l'IA ajuste la prochaine séance : uniquement des exercices de la bibliothèque, valeurs bornées
async function aiAdapt() {
  const nx = nextProgSession(), out = $('#aiOut'); if (!out) return;
  if (!nx || !nx.s.items) { out.innerHTML = '<div class="tip">Aucune séance de musculation à adapter : lancez un programme ou une préparation sportive.</div>'; return; }
  out.innerHTML = '<div class="aiload"><i></i><i></i><i></i> Adaptation de la séance…</div>';
  const ids = LIB.filter(m => SPORTS[m.s].kind === 'force').map(m => m.id);
  const hx = aiPerfHist((nx.s.items || []).map(it => it.mv));
  const prompt = `Adapte la prochaine séance à ma forme du jour, à ma charge et à mon test. Garde la même logique. Pour chaque exercice, propose la CHARGE (kg) d’après mon historique ci-dessous (progression douce : +2,5 à 5 % si toutes les séries ont été réussies, maintien sinon, −10 % si forme basse ou douleur ; 0 si poids du corps ou inconnu). Historique par exercice (du plus récent au plus ancien) : ${JSON.stringify(hx)}. Réponds UNIQUEMENT en JSON : {"resume":"une phrase","items":[{"id":"identifiant","series":3,"reps":10,"sec":0,"kg":40,"repos":60,"note":"conseil court"}]}. Utilise "reps" OU "sec" (l’autre à 0). Identifiants autorisés : ${ids.join(',')}.`;
  try {
    const raw = await aiCall(AI_SYS, `Données (JSON) :\n${aiContext()}\n\n${prompt}`, true);
    const j = JSON.parse(raw.replace(/^```json|```$/g, '').trim());
    const items = (j.items || []).filter(x => ids.includes(x.id)).slice(0, 10).map(x => { const sec = clamp(Math.round(+x.sec || 0), 0, 600), it = { mv: x.id, sets: clamp(Math.round(+x.series || 3), 1, 8), rest: clamp(Math.round(+x.repos || 60), 0, 300), note: String(x.note || '').slice(0, 140) }; if (sec >= 5) it.sec = sec; else it.reps = clamp(Math.round(+x.reps || 10), 1, 50); it.kg = aiKg(x.id, +x.kg); return it; });
    if (!items.length) throw new Error('Proposition inutilisable, réessayez.');
    window.AI_SESS = { nom: nx.s.nom + ' · adaptée IA', sport: nx.s.sport, items: items.map(it => ({ mv: it.mv, rest: it.rest, note: it.note, sets: Array.from({ length: it.sets }, () => it.sec ? { sec: it.sec, ...(it.kg ? { kg: it.kg } : {}) } : { reps: it.reps, kg: it.kg || '' }) })), key: nx.s.key };
    out.innerHTML = `<div class="aibox"><b>🤖 ${esc(String(j.resume || 'Séance adaptée'))}</b><div class="spl">${items.map(it => `<div class="spi">${mvImg(it.mv, 'thumb')}<span><b>${esc(mvName(it))}</b><small>${it.sets} × ${it.sec ? it.sec + ' s' : it.reps}${it.kg ? ' à <b>' + frDec(it.kg) + ' kg</b>' : ''} · repos ${it.rest} s${it.note ? ' · ' + esc(it.note) : ''}</small></span></div>`).join('')}</div>
      <div class="grid2" style="margin-top:12px"><button class="btn pri" onclick="closeSheet();startLive(AI_SESS,{src:{type:'prog',key:AI_SESS.key}})">${ic('play')}Lancer</button><button class="btn" onclick="aiAdapt()">↻ Autre</button></div></div>`;
  } catch (e) { out.innerHTML = `<div class="tip" style="border-color:rgba(244,63,94,.4);color:#fda4af">⚠️ ${esc(e.message)}</div>`; }
}
function openCoach() {
  const r = readyToday(), L = loadStats(), c = aiCfg(), tips = coachTips();
  const g = L.ratio == null ? 0 : clamp(L.ratio / 2, 0, 1);
  let h = `<h2>🤖 Coach</h2><p class="mu small">Adapte vos séances à votre forme, votre charge et votre test.</p>
    <div class="card" style="margin-top:10px"><div class="row"><div style="font-size:30px">${r ? MODE[r.mode][0] : '📝'}</div><div style="flex:1"><b>Forme du jour</b><div class="mu small">${r ? `${MODE[r.mode][1]} · ${r.avg.toFixed(1)}/5` : 'Pas encore renseignée'}</div></div><button class="btn sm" onclick="readyForm()">${r ? 'Modifier' : 'Renseigner'}</button></div>
    <button class="btn pri w" style="margin-top:12px" onclick="closeSheet();startAdapted()">${ic('play')}Séance adaptée à ma forme</button></div>
    <div class="card"><b>Charge d’entraînement</b><div class="mu tiny" style="margin-top:2px">Effort ressenti × durée · 7 jours comparés à la moyenne de 4 semaines</div>
      <div class="gauge"><i style="left:${g * 100}%"></i></div><div class="row mu tiny" style="justify-content:space-between"><span>Sous-charge</span><span>Équilibrée</span><span>Risque</span></div>
      <div class="grid3" style="margin-top:10px"><div class="kpi"><div class="l">7 jours</div><div class="v" style="font-size:18px">${L.acute}</div></div><div class="kpi"><div class="l">Moy. 4 sem.</div><div class="v" style="font-size:18px">${L.chronic}</div></div><div class="kpi"><div class="l">Ratio</div><div class="v" style="font-size:18px">${L.ratio == null ? '—' : L.ratio.toFixed(2)}</div></div></div></div>
    <div class="grid2"><button class="btn" onclick="painForm()">🩹 Douleurs${activePain().length ? ' (' + activePain().length + ')' : ''}</button><button class="btn" onclick="eventForm()">🎯 Objectif${S.event ? ' ✓' : ''}</button></div>${eventCard()}${zonesCard()}
    <h3 class="sec">Conseils du coach</h3><div class="card">${tips.map(([e, t]) => `<div class="tipline"><span>${e}</span><p>${esc(t)}</p></div>`).join('')}</div>
    <h3 class="sec">Coach IA ${aiOn() ? '<span class="mu tiny" style="font-weight:600">· connecté</span>' : ''}</h3>`;
  if (aiOn()) h += `<div class="card"><div class="grid2"><button class="btn" onclick="aiAsk('week')">📊 Analyser mes 4 semaines</button><button class="btn" onclick="aiAdapt()">🎯 Adapter ma séance</button></div>
      <button class="btn w" style="margin-top:8px" onclick="aiAsk('plan')">🗓️ Ma semaine idéale</button>
      <div id="aiOut" style="margin-top:12px">${(S.aiChat || []).length ? aiThread() : S.aiLast ? `<div class="aibox"><div class="mu tiny">Dernière réponse (${fmtDate(S.aiLast.date, { day: 'numeric', month: 'short' })})</div>${mdLite(S.aiLast.txt)}</div>` : ''}</div>
      <div class="row" style="margin-top:10px;gap:8px"><input class="in" id="aiQ" placeholder="${(S.aiChat || []).length ? 'Répondez ou posez une autre question…' : 'Posez une question au coach…'}" onkeydown="if(event.key==='Enter')aiAsk('chat')"><button class="btn pri sm" onclick="aiAsk('chat')">${ic('right')}</button></div>
      <p class="mu tiny" style="margin-top:10px">Un résumé de vos séances, de votre test et de votre forme est envoyé au fournisseur d’IA (sans votre prénom). Les conseils de l’IA peuvent se tromper : en cas de douleur, consultez.</p></div>`;
  else h += `<div class="card"><b>Activer l’IA gratuite (2 minutes)</b><ol class="small" style="padding-left:18px;line-height:1.6;margin:8px 0">
      <li>Ouvrez <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:var(--ac2)">Google AI Studio</a> avec un compte Google.</li><li>Touchez « Create API key » et copiez la clé.</li><li>Collez-la ci-dessous : elle reste sur cet appareil.</li></ol>
      <p class="mu tiny">Gratuit avec des limites d’utilisation. Sur l’offre gratuite, Google peut utiliser les échanges pour améliorer ses produits. Sans clé, le coach ci-dessus fonctionne quand même.</p></div>`;
  h += `<details class="card"${aiOn() ? '' : ' open'}><summary><b>⚙️ Réglages de l’IA</b></summary>
    <label class="f">Fournisseur</label><select class="in" id="aiProv" onchange="$('#aiAdv').style.display=this.value==='openai'?'':'none'"><option value="gemini" ${(c.prov || 'gemini') === 'gemini' ? 'selected' : ''}>Google Gemini (gratuit)</option><option value="openai" ${c.prov === 'openai' ? 'selected' : ''}>Compatible OpenAI (Groq, OpenRouter, Mistral…)</option></select>
    <label class="f">Clé API</label><input class="in" id="aiKey" type="password" autocomplete="off" value="${esc(c.key || '')}" placeholder="Collez votre clé">
    <div id="aiAdv" style="${c.prov === 'openai' ? '' : 'display:none'}"><label class="f">Adresse de l’API</label><input class="in" id="aiBase" value="${esc(c.base || 'https://api.groq.com/openai/v1')}"></div>
    <label class="f">Modèle (facultatif)</label><input class="in" id="aiModel" value="${esc(c.model || '')}" placeholder="${c.prov === 'openai' ? 'llama-3.3-70b-versatile' : 'automatique'}">
    <label class="row" style="gap:10px;margin:12px 0 4px;align-items:flex-start"><input type="checkbox" id="aiAuto" ${S.aiAuto !== false ? 'checked' : ''} onchange="S.aiAuto=this.checked;save()" style="margin-top:3px"><span class="small">Bilan automatique après chaque séance et récap le dimanche soir</span></label>
    <div class="grid2" style="margin-top:12px"><button class="btn pri" onclick="aiSaveCfg()">Enregistrer</button><button class="btn" onclick="aiTest()">🔌 Tester ma clé</button></div><button class="btn ghost w" style="margin-top:8px" onclick="$('#aiKey').value='';aiSaveCfg()">Supprimer la clé</button></details>`;
  const sh = $('#sheetBg .sheet'); if (sh && sh.querySelector('#aiProv')) { sh.innerHTML = '<div class="grab"></div>' + h; } else sheet(h);
}

// ===================== IMPORT GARMIN / STRAVA : fichiers FIT, GPX, TCX, ZIP, GZ =====================
var FIT_SPORT = { 1: 'course', 2: 'velo', 5: 'natation', 11: 'marche', 17: 'marche', 10: 'muscu', 4: 'muscu', 62: 'hiit', 43: 'marche', 15: 'ergo', 37: 'autre', 7: 'collectif', 8: 'raquette', 6: 'collectif', 12: 'ski', 13: 'ski', 14: 'ski', 31: 'escalade', 26: 'raquette', 64: 'raquette', 41: 'escalade', 38: 'ski' };
const gunzip = async buf => new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const inflateRaw = async buf => new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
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
const hav = (a, b) => { const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const XSPORT = s => { s = String(s || '').toLowerCase(); return /run|course|9\b/.test(s) ? 'course' : /bik|cycl|ride|vélo|velo|1\b/.test(s) ? 'velo' : /swim|nata/.test(s) ? 'natation' : /walk|hik|marche|rando/.test(s) ? 'marche' : /weight|strength|muscu/.test(s) ? 'muscu' : /yoga/.test(s) ? 'mobilite' : null; };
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
  const take = (acts) => acts.forEach(a => { if (!a.start || isNaN(a.start) || !a.sec) return; const s = pwApply(toSession(a, src), a), k = s.ext.start + s.sport; if (known.has(k)) { dup++; return; } known.add(k); S.sessions.push(s); if (!S.profile.sports.includes(s.sport)) S.profile.sports.push(s.sport); added++; });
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
  sheet(`<h2>⌚ Garmin & Strava</h2><p class="mu small">Importez vos activités : elles comptent dans vos statistiques, votre calendrier et la charge suivie par le coach.</p>
    <div class="card"><b>Importer des fichiers</b><p class="mu small" style="margin:6px 0 10px">Formats : .fit, .gpx, .tcx, .zip, .gz. Plusieurs fichiers ou une archive complète d’un coup.</p>
      <label class="f">Provenance</label><select class="in" id="impSrc"><option value="garmin">Garmin</option><option value="strava">Strava</option><option value="fichier">Autre (montre, appli…)</option></select>
      <label class="btn pri w" style="margin-top:12px">${ic('plus')}Choisir les fichiers<input type="file" multiple accept=".fit,.gpx,.tcx,.zip,.gz,application/zip,application/gzip,application/octet-stream" style="display:none" onchange="importFiles([...this.files]);this.value=''"></label>
      <div id="impOut" style="margin-top:10px"></div>
      ${imp.length ? `<p class="mu tiny" style="margin-top:8px">Déjà importées : ${imp.length} (Garmin ${bySrc('garmin')}, Strava ${bySrc('strava')}, autres ${bySrc('fichier')}). <a style="color:#fda4af" onclick="if(confirm('Supprimer les ${imp.length} activités importées ?')){S.sessions=S.sessions.filter(x=>!x.ext);save();closeSheet();render();toast('Activités importées supprimées')}">Tout supprimer</a></p>` : ''}</div>
    <details class="card"><summary><b>🟦 Depuis Garmin Connect</b></summary><ol class="small" style="padding-left:18px;line-height:1.6;margin-top:8px">
      <li><b>Une activité</b> : sur connect.garmin.com, ouvrez l’activité → ⚙️ → « Exporter l’original » (fichier .zip) puis importez-le ici.</li>
      <li><b>Tout l’historique</b> : sur votre compte Garmin, rubrique gestion des données → « Exporter vos données ». Vous recevez un lien par e-mail ; importez l’archive .zip ici.</li>
      <li><b>Astuce</b> : si votre montre synchronise déjà vers Strava, un seul export Strava suffit.</li></ol></details>
    <details class="card"><summary><b>🟧 Depuis Strava</b></summary><ol class="small" style="padding-left:18px;line-height:1.6;margin-top:8px">
      <li><b>Une activité</b> : sur strava.com (navigateur), ouvrez l’activité → menu « ⋯ » → « Exporter l’original » ou « Exporter GPX ».</li>
      <li><b>Tout l’historique</b> : Paramètres → Mon compte → « Télécharger ou supprimer votre compte » → « Demander votre archive ». Importez le .zip reçu par e-mail.</li></ol></details>
    <details class="card"><summary><b>Pourquoi pas une connexion automatique ?</b></summary><p class="small" style="line-height:1.55;margin-top:8px">Vos données restent sur votre téléphone (sauvegarde en ligne chiffrée seulement si vous l’activez). Une connexion directe Strava demande un serveur, un abonnement développeur, et les conditions de Strava interdisent d’utiliser ses données dans une IA. Garmin réserve son API complète aux entreprises ; l’accès personnel ouvert en 2026 n’est pas prévu pour une appli web sans serveur comme celle-ci. L’import de vos propres fichiers évite tout cela.</p></details>`);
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
  o.body = o.body || []; o.avail = o.avail || {}; o.weekOk = o.weekOk || {}; o.ready = o.ready || {}; o.specLvl = o.specLvl || {}; o.pain = o.pain || {}; o.badges = o.badges || [];
  o.profile.pratique = (o.profile.pratique || []).map(k => k === 'combat' ? 'boxe' : k).filter(k => SPEC[k]);
  if (o.prog && o.prog.id === 'sp_combat') o.prog.id = 'sp_boxe';
  if (!o.matKb) { o.matKb = 1; const M = o.profile.mat || []; if (M.includes('halteres') && !M.includes('kb')) M.push('kb'); }
  o.defis = o.defis || [];
  [...(o.sessions || []), ...(o.templates || [])].forEach(x => x.sport === 'mobilite' && (x.items || []).forEach(it => { if (it.mv === 'papillon') it.mv = 'papillonmob'; })); // v5 : id en double corrigé
  return o;
}
async function idbAll() { const d = await idb(); return new Promise(r => { const out = {}, q = d.transaction('ph').objectStore('ph').openCursor(); q.onsuccess = () => { const c = q.result; if (c) { out[c.key] = c.value; c.continue(); } else r(out); }; q.onerror = () => r(out); }); }
const toDataURL = b => new Promise(r => { if (typeof b === 'string') return r(b); const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => r(null); f.readAsDataURL(b); });
const daysSince = d => d ? Math.floor((Date.now() - parseD(d)) / 864e5) : 9999;
const needBackup = () => S.sessions.length >= 5 && daysSince(S.lastBackup) > 14;
async function exportData() { bkChoose(); }
async function exportGo(pw) {
  /* TOUT dans un seul fichier : séances, programmes, tests, pesées, réglages + photos + tracés GPS */
  const ph = {}, raw = {}; let all = {}; try { all = await idbAll(); } catch (e) {}
  for (const [k, v] of Object.entries(all)) { if (/^vid_/.test(k)) continue; try { if (v instanceof Blob) { const u = await toDataURL(v); if (u) ph[k] = u; } else if (typeof v === 'string') ph[k] = v; else raw[k] = v; } catch (e) {} }
  S.lastBackup = today(); save();
  const name = `bogatyr_${(S.profile.prenom || 'sauvegarde').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '_')}_${today()}${pw ? '_chiffre' : ''}.json`;
  const obj = { ...S, syncCode: undefined, _photos: ph, _idb: raw, _exported: new Date().toISOString(), _app: APP_VERSION };
  const file = new File([pw ? JSON.stringify(await bkSeal(obj, pw)) : JSON.stringify(obj)], name, { type: 'application/json' });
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
    if (S.sessions.length && !confirm(`Remplacer vos données actuelles (${S.sessions.length} séances) par cette sauvegarde (${(d.sessions || []).length} séances) ?`)) return;
    S = migrate(Object.assign(blank(), d)); save(); try { myExoSync(); } catch (e) {}
    for (const [k, u] of Object.entries(ph)) { try { await idbPut(k, await (await fetch(u)).blob()); } catch (e) {} }
    for (const [k, v] of Object.entries(raw)) { try { await idbPut(k, v); } catch (e) {} }
    render(); toast(`Données restaurées ✅ · ${(d.sessions || []).length} séances, ${Object.keys(raw).filter(k => /^trk_/.test(k)).length} tracés GPS`);
  }
}

// ===================== OBJECTIF COMPÉTITION : PÉRIODISATION =====================
var PH = { fondation: ['🧱', 'Fondation', 'Construire la base : technique et volume modéré.'], construction: ['📈', 'Construction', 'Le volume et les charges progressent.'],
  allegee: ['🌙', 'Semaine allégée', 'Une série de moins pour assimiler le travail (récupération planifiée toutes les 4 semaines).'],
  intensif: ['🔥', 'Intensification', 'Moins de répétitions, charges plus lourdes : qualité maximale.'], affutage: ['🎯', 'Affûtage', 'Volume réduit d’environ 40 % en gardant l’intensité, pour arriver frais le jour J.'],
  recup: ['🛌', 'Récupération', 'Semaine légère après l’objectif : bougez sans forcer.'] };
function phase() {
  const e = S.event; if (!e || !e.date) return null;
  const d = Math.ceil((parseD(e.date) - parseD(today())) / 864e5);
  if (d < -7) return null; if (d < 0) return { k: 'recup', d };
  const w = Math.ceil((d + 1) / 7);
  const k = w <= 1 ? 'affutage' : w <= 4 ? 'intensif' : w % 4 === 0 ? 'allegee' : w <= 12 ? 'construction' : 'fondation';
  return { k, d, w };
}
function applyPhase(s) {
  const p = phase(); if (!p || !s.items) return s;
  s.phase = p.k;
  s.items.forEach(it => {
    if (typeof it.sets !== 'number') return;
    if (p.k === 'affutage') it.sets = Math.max(1, Math.round(it.sets * .6));
    else if (p.k === 'allegee' || p.k === 'recup') it.sets = Math.max(1, it.sets - 1);
    else if (p.k === 'intensif' && it.reps && it.reps > 5) { it.reps = Math.max(3, it.reps - 2); it.rest = (it.rest || 60) + 30; }
  });
  return s;
}
function eventForm() {
  const e = S.event || {};
  sheet(`<h2>🎯 Objectif compétition</h2><p class="mu small">Match, course, combat, passage de grade… Les séances s’organisent en phases jusqu’au jour J : fondation, construction, intensification, puis affûtage.</p>
    <label class="f">Nom de l’objectif</label><input class="in" id="evN" value="${esc(e.nom || '')}" placeholder="Ex. 10 km de Lyon, tournoi de judo">
    <label class="f">Date</label><input class="in" type="date" id="evD" value="${e.date || ''}" min="${today()}">
    <button class="btn pri w" style="margin-top:14px" onclick="if(!$('#evD').value)return toast('Choisissez une date');S.event={nom:$('#evN').value.trim()||'Mon objectif',date:$('#evD').value};save();closeSheet();render();toast('🎯 Objectif enregistré')">Enregistrer</button>
    ${S.event ? `<button class="btn ghost w" style="margin-top:8px" onclick="S.event=null;save();closeSheet();render()">Supprimer l’objectif</button>` : ''}`);
}
function eventCard() {
  const p = phase(); if (!p) return '';
  const [e, n, t] = PH[p.k];
  return `<div class="card evcard" onclick="eventForm()"><div class="row"><div class="em" style="font-size:26px">${e}</div><div style="flex:1;min-width:0"><b>${esc(S.event.nom)} · ${p.d > 0 ? 'J-' + p.d : p.d === 0 ? 'aujourd’hui !' : 'terminé'}</b><div class="mu small">Phase : ${n}. ${t}</div></div></div></div>`;
}

// ===================== DOULEURS : retrait automatique des exercices =====================
var ZONES = { cou: 'Cou', epaule: 'Épaule', coude: 'Coude', poignet: 'Poignet / main', dos: 'Bas du dos', hanche: 'Hanche / aine', genou: 'Genou', cheville: 'Cheville / pied' };
var ZRE = { cou: /\bcou\b|nuque|pont de lutte/, epaule: /épaule|deltoïde|coiffe|pector|dips|développé|pompe|traction|y-t-w|équilibre sur les mains|élévation|face pull|oiseau|rowing|tirage|lancer|slam|cordes|serviette|pull-apart|uchi/,
  coude: /triceps|biceps|curl|dips|traction|coude|pompe/, poignet: /poignet|avant-bras|pompe|planche|ours|équilibre sur les mains|l-sit|burpee|grip|doigts|sac de frappe|mountain/,
  dos: /lombaire|soulevé|swing|good morning|superman|pont de lutte|rowing barre|kettlebell|get-up|turkish|russian/, hanche: /hanche|adduct|copenhague|kick|écart|pigeon|cosaque|fessier|fente/,
  genou: /squat|fente|genou|quadri|saut|jump|pistol|thruster|wall ?ball|pop-up|descente de marche|chaise|cavalier|départ|burpee|bond|presse|leg|box|sprint|skipping/, cheville: /mollet|cheville|saut|corde|bond|départ|skipping|jump|sprint|tuck/ };
const mvZoneCache = {};
function mvZones(mv) {
  if (mvZoneCache[mv]) return mvZoneCache[mv];
  const m = LIB.find(x => x.id === mv); const txt = m ? (m.n + ' ' + m.mu).toLowerCase() : '';
  return mvZoneCache[mv] = Object.keys(ZRE).filter(z => ZRE[z].test(txt));
}
const activePain = () => [...new Set([...Object.entries(S.pain || {}).filter(([, p]) => p.lvl >= 4).map(([z]) => z), ...(S.health && S.health.done ? strictZones() : [])])]; // douleurs du jour + antécédents récents
function filterPain(s) {
  const zs = activePain(); if (!zs.length || !s.items) return s;
  const out = [], keep = [];
  s.items.forEach(it => { if (!mvZones(it.mv).some(z => zs.includes(z))) return keep.push(it); const a = typeof safeAlt === 'function' ? safeAlt(it.mv, zs) : null; out.push(mvName(it) + (a ? ' → ' + a.n : '')); if (a && !keep.some(k => k.mv === a.id)) keep.push({ ...it, mv: a.id, n: undefined }); });
  if (out.length) { s.items = keep.length ? keep : [T('worlds', 2, 45, 10), T('chatvache', 1, 60, 10)]; s.painRemoved = out; s.painZones = zs; }
  return s;
}
function painForm() {
  const P = S.pain || {};
  sheet(`<h2>🩹 Douleurs</h2><p class="mu small">Indiquez une gêne de 0 (rien) à 10. À partir de 4/10, les exercices qui sollicitent la zone sont retirés de vos séances.</p>
    ${Object.entries(ZONES).map(([z, n]) => `<div class="painrow"><span>${n}</span><input type="range" min="0" max="10" value="${P[z] ? P[z].lvl : 0}" data-z="${z}" oninput="this.nextElementSibling.textContent=this.value"><b>${P[z] ? P[z].lvl : 0}</b></div>`).join('')}
    <button class="btn pri w" style="margin-top:14px" onclick="savePain()">Enregistrer</button>
    <p class="mu tiny" style="margin-top:10px">Ceci n’est pas un diagnostic. Douleur forte (7/10 ou plus), qui dure plus d’une semaine, gonflement, fourmillements ou douleur la nuit : consultez un médecin ou un kinésithérapeute.</p>`);
}
function savePain() {
  const P = S.pain || {}, n = {};
  $$('.painrow input').forEach(i => { const v = +i.value, z = i.dataset.z; if (v > 0) n[z] = { lvl: v, since: P[z] && P[z].lvl > 0 ? P[z].since : today() }; });
  S.pain = n; save(); closeSheet(); render();
  const bad = Object.entries(n).filter(([, p]) => p.lvl >= 7 || daysSince(p.since) > 7);
  toast(bad.length ? '⚠️ Douleur importante ou durable : demandez l’avis d’un professionnel de santé' : activePain().length ? '🩹 Séances adaptées : exercices concernés retirés' : '✅ Aucune douleur active', 4000);
}
function painNote() {
  const z = activePain(); if (!z.length) return '';
  const old = Object.entries(S.pain || {}).some(([, p]) => p.lvl >= 7 || daysSince(p.since) > 7);
  return `<div class="tip" style="margin-top:10px;border-color:rgba(244,63,94,.4);background:rgba(244,63,94,.08);color:#fecdd3" onclick="painForm()">🩹 Douleur : ${z.map(k => ZONES[k].toLowerCase()).join(', ')}. Exercices concernés retirés.${old ? ' <b>Consultez si ça persiste.</b>' : ''}</div>`;
}

// ===================== ZONES CARDIO =====================
function hrMax() {
  if (+S.profile.fcmax) return +S.profile.fcmax;
  const seen = Math.max(0, ...S.sessions.filter(x => x.ext && x.ext.hrmax).map(x => x.ext.hrmax));
  return Math.max(seen, Math.round(208 - .7 * (+S.profile.age || 30)));
}
var HRZ = [['Z1', 'Récupération', .5, .6, '#60a5fa'], ['Z2', 'Endurance fondamentale', .6, .7, '#22c55e'], ['Z3', 'Tempo', .7, .8, '#eab308'], ['Z4', 'Seuil', .8, .9, '#f97316'], ['Z5', 'VO2max', .9, 1, '#ef4444']];
function zonesCard() {
  const m = hrMax(), d28 = (() => { const d = new Date(); d.setDate(d.getDate() - 28); return ymd(d); })();
  const L = S.sessions.filter(x => x.date > d28 && x.ext && x.ext.hr), cnt = HRZ.map(([, , a, b]) => L.filter(x => x.ext.hr / m >= a && x.ext.hr / m < b).reduce((s, x) => s + (+x.dur || 0), 0)), tot = cnt.reduce((a, b) => a + b, 0);
  return `<div class="card"><b>❤️ Zones cardio</b><div class="mu tiny" style="margin-top:2px">FC max ${+S.profile.fcmax ? 'saisie' : 'estimée (208 − 0,7 × âge, ou la plus haute importée)'} : <b>${m}</b> bpm · <a style="color:var(--ac2)" onclick="const v=prompt('Votre FC max mesurée (bpm), vide pour l’estimation :',S.profile.fcmax||'');if(v!==null){S.profile.fcmax=+v||'';save();openCoach()}">modifier</a></div>
    ${HRZ.map(([z, n, a, b, c], i) => `<div class="zrow"><i style="background:${c}"></i><b>${z}</b><span>${n}</span><em>${Math.round(m * a)}–${Math.round(m * b)}</em>${tot ? `<small>${Math.round(cnt[i] / tot * 100)} %</small>` : ''}</div>`).join('')}
    <p class="mu tiny" style="margin:8px 0 0">${tot ? 'Répartition de vos séances importées sur 28 jours, d’après la fréquence cardiaque moyenne.' : 'Importez des activités avec cardio (Garmin, Strava) pour voir votre répartition.'} Une formule d’âge peut se tromper de plusieurs battements : une FC max mesurée est plus fiable.</p></div>`;
}

// ===================== MODE SALLE : VOIX ET GRAND AFFICHAGE =====================
function say(t) {
  if (!S.voice || !window.speechSynthesis) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = 1.05; const v = speechSynthesis.getVoices().find(x => /^fr/i.test(x.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) {}
}
const sayDur = s => s >= 60 ? `${Math.floor(s / 60)} minute${s >= 120 ? 's' : ''}${s % 60 ? ' ' + (s % 60) : ''}` : `${s} secondes`;
function toggleVoice() { S.voice = !S.voice; save(); if (S.voice) say('Voix activée'); toast(S.voice ? '🔊 Annonces vocales activées' : '🔇 Annonces vocales coupées'); const b = $('#vBtn'); if (b) b.textContent = S.voice ? '🔊' : '🔇'; }
function toggleBig() { S.big = !S.big; save(); const l = $('#live'); if (l) l.classList.toggle('bigmode', !!S.big); toast(S.big ? '🔠 Grand affichage' : 'Affichage normal'); }

// ===================== PARTAGE DE SÉANCES PAR LIEN (sans serveur) =====================
const b64u = buf => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function pack(o) { return b64u(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); }
async function unpack(s) { return JSON.parse(await new Response(new Blob([unb64u(s)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()); }
const appUrl = () => location.href.split('#')[0].split('?')[0];
function normItems(items) { return (items || []).map(it => ({ mv: it.mv, n: it.n || undefined, rest: it.rest || 60, sets: Array.isArray(it.sets) ? it.sets.map(z => ({ reps: z.reps, sec: z.sec })) : Array.from({ length: it.sets || 3 }, () => ({ reps: it.reps, sec: it.sec })) })); }
async function shareSession(s) {
  const o = { v: 1, from: S.profile.prenom || '', nom: s.nom, sport: s.sport, items: s.items ? normItems(s.items) : null, blocks: s.blocks || null };
  const url = appUrl() + '#s=' + await pack(o), text = `💪 ${o.from ? o.from + ' te partage' : 'Séance partagée'} : « ${s.nom} » sur Bogatyr`;
  if (navigator.share) { try { await navigator.share({ title: 'Séance Bogatyr', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('🔗 Lien copié : envoyez-le à vos amis'); } catch (e) { prompt('Copiez ce lien :', url); }
}
const shareTpl = id => { const t = S.templates.find(x => x.id === id); if (t) shareSession(t); };
function shareApp() { return shareAppNow(); }
async function checkShared() {
  const m = location.hash.match(/^#s=([\w-]+)/); if (!m) return;
  try { window.history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
  try {
    const o = await unpack(m[1]); if (!o || !o.sport || !SPORTS[o.sport]) throw 0;
    o.items = o.items ? o.items.filter(it => typeof it.mv === 'string' && /^[\w-]{1,40}$/.test(it.mv) && mvById(it.mv)).slice(0, 20).map(it => ({ mv: it.mv.slice(0, 40), n: it.n ? String(it.n).slice(0, 60) : undefined, rest: clamp(+it.rest || 60, 0, 600), sets: (it.sets || []).slice(0, 10).map(z => ({ reps: z.reps ? clamp(+z.reps, 1, 100) : undefined, sec: z.sec ? clamp(+z.sec, 1, 3600) : undefined })) })) : null;
    o.blocks = o.blocks ? o.blocks.slice(0, 12).map(b => ({ t: String(b.t || '').slice(0, 60), d: String(b.d || '').slice(0, 200) })) : null;
    window.SHARED = o;
    sheet(`<div style="font-size:40px">📩</div><h2>${o.from ? esc(String(o.from).slice(0, 30)) + ' vous partage une séance' : 'Séance partagée'}</h2><p class="mu small">${SPORTS[o.sport].ic} <b>${esc(String(o.nom || '').slice(0, 80))}</b></p>
      ${o.items ? `<div class="spl">${o.items.map(it => `<div class="spi">${mvImg(it.mv, 'thumb')}<span><b>${esc(mvName(it))}</b><small>${it.sets.length} × ${it.sets[0] ? (it.sets[0].sec ? it.sets[0].sec + ' s' : it.sets[0].reps) : ''} · repos ${it.rest} s</small></span></div>`).join('')}</div>` : ''}
      ${o.blocks ? o.blocks.map(b => `<div class="kpi" style="margin-top:6px"><b>${esc(b.t)}</b><div class="small mu">${esc(b.d)}</div></div>`).join('') : ''}
      <div class="grid2" style="margin-top:14px"><button class="btn pri" onclick="S.templates.push({id:uid(),sport:SHARED.sport,nom:String(SHARED.nom||'Séance partagée').slice(0,80),items:SHARED.items,blocks:SHARED.blocks});save();closeSheet();toast('💾 Ajoutée à vos séances types')">💾 Garder</button><button class="btn" onclick="closeSheet();startLive(JSON.parse(JSON.stringify({...SHARED,nom:String(SHARED.nom||'Séance partagée').slice(0,80)})),{})">${ic('play')}Démarrer</button></div>`);
  } catch (e) { toast('Lien de séance invalide'); }
}

// ===================== BADGES & DÉFI DU MOIS =====================
const totalKm = () => S.sessions.reduce((a, x) => a + distKm(x), 0), totalMin = () => S.sessions.reduce((a, x) => a + (+x.dur || 0), 0);
const prCount = () => S.sessions.reduce((a, s) => a + (s.items || []).reduce((b, it) => b + it.sets.filter(z => z.pr).length, 0), 0);
function weeksOk() { const g = +S.profile.jours || 3; let n = 0; for (let w = 1; w <= 52; w++) { if (weekStats(-w).days >= g) n++; else break; } return n + (weekStats(0).days >= g ? 1 : 0); }
var BADGES = [
  ['first', '🥇', 'Premier pas', '1 séance', () => [S.sessions.length, 1]], ['s10', '🔟', 'Régulier', '10 séances', () => [S.sessions.length, 10]], ['s50', '💪', 'Acharné', '50 séances', () => [S.sessions.length, 50]],
  ['s100', '🏛️', 'Légende', '100 séances', () => [S.sessions.length, 100]], ['st3', '🔥', 'En feu', '3 jours d’affilée', () => [streak(), 3]], ['st7', '☄️', 'Inarrêtable', '7 jours d’affilée', () => [streak(), 7]],
  ['w4', '📆', 'Discipline', '4 semaines d’objectif tenues', () => [weeksOk(), 4]], ['w12', '🗓️', 'Mental d’acier', '12 semaines d’objectif tenues', () => [weeksOk(), 12]],
  ['km50', '🛣️', 'Baroudeur', '50 km au total', () => [Math.floor(totalKm()), 50]], ['km500', '🌍', 'Globe-trotteur', '500 km au total', () => [Math.floor(totalKm()), 500]],
  ['h10', '⏳', 'Endurant', '10 h d’entraînement', () => [Math.floor(totalMin() / 60), 10]], ['h100', '⌛', 'Infatigable', '100 h d’entraînement', () => [Math.floor(totalMin() / 60), 100]],
  ['pr1', '🏅', 'Record !', '1 record battu', () => [prCount(), 1]], ['pr10', '🏆', 'Briseur de records', '10 records battus', () => [prCount(), 10]],
  ['test2', '🧪', 'Progrès mesurés', '2 tests de capacités', () => [S.tests.length, 2]], ['multi', '🎽', 'Polyvalent', '3 sports différents', () => [new Set(S.sessions.map(x => x.sport)).size, 3]],
  ['prog', '📋', 'Programme bouclé', '1 programme terminé', () => [S.progFinished || 0, 1]], ['ready', '🧘', 'À l’écoute', '7 bilans de forme', () => [Object.keys(S.ready || {}).length, 7]]];
function checkBadges(quiet) {
  S.badges = S.badges || []; const got = [];
  BADGES.forEach(([id, e, n, , f]) => { const [c, t] = f(); if (c >= t && !S.badges.includes(id)) { S.badges.push(id); got.push(e + ' ' + n); } });
  if (got.length) { save(); if (!quiet) { setTimeout(() => { toast(got.length > 1 ? `🏅 ${got.length} badges débloqués : ${got.slice(0, 2).join(', ')}${got.length > 2 ? '…' : ''}` : '🏅 Badge débloqué : ' + got[0], 3500); confetti(80); }, 900); } }
}
function monthChallenge() {
  const d = new Date(), k = d.getMonth() % 3, g = +S.profile.jours || 3, pre = ymd(d).slice(0, 7), L = S.sessions.filter(x => x.date.startsWith(pre));
  const C = [['séances', g * 4, L.length, '💥'], ['minutes d’entraînement', g * 4 * 40, L.reduce((a, x) => a + (+x.dur || 0), 0), '⏱'], ['jours actifs', g * 4, new Set(L.map(x => x.date)).size, '📅']][k];
  return { lab: C[0], target: C[1], cur: C[2], ic: C[3], month: d.toLocaleDateString('fr-FR', { month: 'long' }) };
}
function challengeLine() { const c = monthChallenge(), p = clamp(c.cur / c.target, 0, 1); return `<div class="chal"><span>${c.ic} Défi de ${c.month} : ${Math.min(c.cur, c.target)}/${c.target} ${c.lab}${p >= 1 ? ' ✅' : ''}</span><div class="pbar"><i style="width:${Math.round(p * 100)}%"></i></div></div>`; }
function badgesSection() {
  S.badges = S.badges || [];
  return `<h3 class="sec">Trophées <span class="mu tiny" style="font-weight:600">${S.badges.length}/${BADGES.length}</span></h3><div class="card">${challengeLine()}<div class="badges">${BADGES.map(([id, e, n, d, f]) => { const ok = S.badges.includes(id), [c, t] = f(); return `<div class="bdg ${ok ? 'on' : ''}" title="${esc(d)}"><span>${e}</span><b>${n}</b><small>${ok ? d : Math.min(c, t) + '/' + t}</small></div>`; }).join('')}</div></div>`;
}

// ===================== BILAN DU MOIS EN IMAGE =====================
async function monthReport(off) {
  if (off == null) off = new Date().getDate() <= 3 ? -1 : 0;
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + off);
  const pre = ymd(d).slice(0, 7), L = S.sessions.filter(x => x.date.startsWith(pre)), mois = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const min = L.reduce((a, x) => a + (+x.dur || 0), 0), km = L.reduce((a, x) => a + distKm(x), 0), days = new Set(L.map(x => x.date)).size, pr = L.reduce((a, s) => a + (s.items || []).reduce((b, it) => b + it.sets.filter(z => z.pr).length, 0), 0);
  const bySp = {}; L.forEach(x => bySp[x.sport] = (bySp[x.sport] || 0) + 1); const fav = Object.entries(bySp).sort((a, b) => b[1] - a[1])[0];
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0b1220'); bg.addColorStop(1, '#111b2e'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W * .78, 260); for (let i = 0; i < 72; i++) { g.rotate(Math.PI / 36); g.fillStyle = i % 2 ? 'rgba(34,197,94,.10)' : 'rgba(56,189,248,.06)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(1400, -24); g.lineTo(1400, 24); g.fill(); } g.restore();
  const F = (w, s) => `${w} ${s}px -apple-system, "Segoe UI", Roboto, sans-serif`;
  g.fillStyle = '#22c55e'; g.font = F(900, 40); g.fillText('BOGATYR', 80, 120);
  g.fillStyle = '#fff'; g.font = F(900, 92); g.fillText('BILAN', 80, 240); g.fillStyle = '#86efac'; g.fillText(mois.toUpperCase(), 80, 340);
  if (S.profile.prenom) { g.fillStyle = '#94a3b8'; g.font = F(700, 40); g.fillText(S.profile.prenom, 80, 400); }
  const kcal = L.reduce((a, x) => a + kc(x), 0), stats = [[L.length, `séances · ${days} jours`], [hmin(min), 'd’entraînement'], [kcal ? '≈ ' + kcal.toLocaleString('fr-FR') : '—', 'kcal dépensées (est.)'], [km ? km.toFixed(km < 100 ? 1 : 0) + ' km' : '—', 'parcourus'], [pr, 'records battus'], [fav ? SPORTS[fav[0]].ic + ' ' + SPORTS[fav[0]].nom : '—', 'sport favori']];
  stats.forEach(([v, l], i) => { const x = 80 + (i % 2) * 470, y = 450 + Math.floor(i / 2) * 200; g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.roundRect ? g.roundRect(x, y, 440, 176, 28) : g.rect(x, y, 440, 176); g.fill();
    g.fillStyle = '#fff'; g.font = F(900, String(v).length > 10 ? 44 : 68); g.fillText(String(v), x + 32, y + 96); g.fillStyle = '#94a3b8'; g.font = F(700, 32); g.fillText(l, x + 32, y + 146); });
  const wk = [0, 0, 0, 0, 0]; L.forEach(x => { const i = Math.min(4, Math.floor((+x.date.slice(8) - 1) / 7)); wk[i] += +x.dur || 0; }); const mx = Math.max(60, ...wk);
  wk.forEach((v, i) => { const h = v / mx * 110, x = 100 + i * 190; g.fillStyle = v ? '#22c55e' : 'rgba(255,255,255,.1)'; g.fillRect(x, 1220 - h, 120, Math.max(6, h)); g.fillStyle = '#64748b'; g.font = F(700, 26); g.fillText('S' + (i + 1), x + 40, 1250); });
  g.fillStyle = '#64748b'; g.font = F(600, 26); g.fillText(`${(S.badges || []).length} trophées · ${appUrl().replace(/^https?:\/\//, '')}`, 80, 1310);
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], `bogatyr-bilan-${pre}.png`, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Mon bilan Bogatyr' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  sheet(`<h2>📸 Bilan de ${mois}</h2><img src="${URL.createObjectURL(blob)}" style="width:100%;border-radius:16px;margin-top:10px" alt="Bilan du mois"><a class="btn pri w" style="margin-top:12px" href="${URL.createObjectURL(blob)}" download="bogatyr-bilan-${pre}.png">⬇️ Enregistrer l’image</a>`);
}

// ===================== ÉVOLUTION DU TEST =====================
var QCOL = ['#818cf8', '#22c55e', '#f59e0b', '#c084fc', '#38bdf8'];
function testEvo() {
  const T = S.tests.filter(t => t.scores); if (T.length < 2) return '';
  return `<div class="card"><b>📈 Évolution de vos capacités</b><canvas class="ch" id="testEvo" height="170" style="margin-top:8px"></canvas><div class="legend">${Object.entries(QUAL).map(([k, n], i) => `<span><i style="background:${QCOL[i]}"></i>${n}</span>`).join('')}</div></div>`;
}
function drawTestEvo() {
  const c = $('#testEvo'); if (!c) return; const T = S.tests.filter(t => t.scores), w = c.clientWidth || 320, h = 170, r = devicePixelRatio || 1;
  c.width = w * r; c.height = h * r; const g = c.getContext('2d'); g.scale(r, r);
  const x = i => 24 + i * (w - 40) / Math.max(1, T.length - 1), y = v => h - 20 - (v - 1) / 4 * (h - 36);
  g.strokeStyle = 'rgba(255,255,255,.08)'; for (let v = 1; v <= 5; v++) { g.beginPath(); g.moveTo(20, y(v)); g.lineTo(w - 10, y(v)); g.stroke(); g.fillStyle = '#64748b'; g.font = '10px sans-serif'; g.fillText(v, 6, y(v) + 3); }
  Object.keys(QUAL).forEach((k, qi) => { const pts = T.map((t, i) => (t.scores || {})[k] != null ? [x(i), y((t.scores || {})[k])] : null).filter(Boolean); if (pts.length < 1) return;
    g.strokeStyle = QCOL[qi]; g.lineWidth = 2.5; g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b + qi * .8) : g.moveTo(a, b + qi * .8)); g.stroke(); g.fillStyle = QCOL[qi]; pts.forEach(([a, b]) => { g.beginPath(); g.arc(a, b + qi * .8, 3.5, 0, 7); g.fill(); }); });
  g.fillStyle = '#64748b'; g.font = '10px sans-serif'; T.forEach((t, i) => g.fillText(fmtDate(t.date, { day: 'numeric', month: 'short' }), Math.min(w - 44, Math.max(0, x(i) - 18)), h - 4));
}
const retestDue = () => { const t = S.tests.at(-1); return t && daysSince(t.date) >= 42; };

// ===================== NUTRITION : REPÈRES SIMPLES =====================
function nutritionCard() {
  const p = +S.profile.poids; if (!p) return `<div class="card"><b>🍽️ Repères nutrition</b><p class="mu small" style="margin:6px 0 0">Indiquez votre poids dans le profil pour obtenir vos repères en protéines.</p></div>`;
  return `<div class="card"><b>🍽️ Repères nutrition</b><div class="grid2" style="margin-top:10px"><div class="kpi"><div class="l">Protéines par jour</div><div class="v" style="font-size:20px">${Math.round(p * 1.4)}–${Math.round(p * 2)} g</div></div><div class="kpi"><div class="l">Par repas</div><div class="v" style="font-size:20px">${clamp(Math.round(p * .25), 20, 40)} g</div></div></div>
    <p class="mu small" style="margin:10px 0 0;line-height:1.5">Pour les sportifs, 1,4 à 2 g de protéines par kg et par jour, réparties toutes les 3 à 4 heures, suffisent à construire et garder du muscle. Privilégiez des aliments variés ; buvez régulièrement, davantage les jours d’entraînement et quand il fait chaud.</p>
    <p class="mu tiny" style="margin:6px 0 0">Source : position de l’International Society of Sports Nutrition (2017). En cas de maladie rénale, de grossesse ou de régime particulier, demandez l’avis d’un professionnel.</p><button class="btn pri w" style="margin-top:10px" onclick="nutritionSheet()">🍽️ Mon plan complet (calories, macros, repas)</button></div>`;
}

// ===================== SAISIE RAPIDE : DICTÉE OU TEXTE =====================
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
var ALIAS = { 'pompe': 'pompe', 'pompes diamant': 'pompediam', 'traction': 'tractions', 'traction lestee': 'tracleste', 'muscle up': 'muscleup', 'squat': 'squat', 'squat goblet': 'goblet', 'goblet': 'goblet', 'squat avant': 'squatfront', 'front squat': 'squatfront', 'squat bulgare': 'bulgare', 'fente bulgare': 'bulgare',
  'gainage': 'gainage', 'planche': 'gainage', 'gainage lateral': 'gainlat', 'dips': 'dips', 'developpe couche': 'dc', 'developpe couche haltere': 'dch', 'developpe incline': 'dcincl', 'developpe militaire': 'dm', 'developpe epaules': 'dmh', 'souleve de terre': 'sdt', 'souleve de terre roumain': 'sdtr', 'terre roumain': 'sdtr',
  'fente': 'fentes', 'fentes marchees': 'fentesmarchees', 'abdo': 'releve', 'crunch': 'releve', 'releve de jambes': 'relevesusp', 'burpee': 'burpee', 'corde a sauter': 'corde', 'corde': 'corde', 'curl': 'curl', 'curl marteau': 'marteau', 'hip thrust': 'hipthrust', 'rowing': 'rowh', 'rowing barre': 'rowb', 'rowing haltere': 'rowh', 'tirage vertical': 'tirage', 'tirage poulie': 'tirage',
  'presse': 'presse', 'presse a cuisses': 'presse', 'leg curl': 'legcurl', 'leg extension': 'legext', 'extension triceps': 'extcorde', 'elevation laterale': 'elev', 'oiseau': 'oiseau', 'face pull': 'facepull', 'shrug': 'shrugb', 'mollet': 'mollets', 'jumping jack': 'jj', 'mountain climber': 'climber', 'mountain': 'climber',
  'kettlebell': 'swing', 'swing': 'swing', 'wall ball': 'wallball', 'thruster': 'thruster', 'box jump': 'boxjump', 'rameur': 'rameur', 'skierg': 'skierg', 'ski erg': 'skierg', 'chaise': 'chaise', 'shadow': 'shadow', 'sac de frappe': 'sac', 'sac': 'sac', 'bench': 'dc', 'bench press': 'dc', 'deadlift': 'sdt', 'military press': 'dm', 'pull up': 'tractions', 'push up': 'pompe', 'dips': 'dips', 'lunge': 'fentes' };
const MV_STOP = /^(series?|sets?|reps?|repetitions?|minutes?|secondes?|kilos?|seances?|fois|avec|puis|apres)$/; // mots qui ne désignent jamais un exercice
function matchMv(f) {
  const t = norm(f); let best = null, sc = 0;
  Object.entries(ALIAS).forEach(([a, id]) => { if (t.includes(a) && a.length + 2 > sc && mvById(id)) { best = id; sc = a.length + 2; } });
  if (best) return best;
  LIB.forEach(m => { const w = [...new Set(norm(m.n).split(/[^a-z0-9]+/).filter(x => x.length > 3 && !MV_STOP.test(x)))]; if (!w.length) return; const k = w.filter(x => t.includes(x) || t.includes(x.replace(/s$/, ''))).length, v = k * 4 + k / w.length; if (k && v > sc) { best = m.id; sc = v; } });
  return best;
}
// nombres dictés en toutes lettres → chiffres (« quatre séries de huit », « quarante-cinq minutes », « une heure et demie »)
const NUMW = { zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100, cents: 100, mille: 1000 };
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
const SER = /(\d+)\s*(?:series?|sets?|x|×|fois)\s*(?:de\s*)?(\d+(?:[.,]\d+)?)/;
// repère chaque exercice cité dans le texte (même sans virgule : la dictée n’en met pas)
function mvMentions(t) {
  const H = [], add = (re, id) => { let m; while ((m = re.exec(t))) H.push({ i: m.index, e: m.index + m[0].length, id }); };
  Object.entries(ALIAS).forEach(([a, id]) => { if (mvById(id)) add(new RegExp(`\\b${a.split(' ').map(w => w + 's?').join('\\s+')}\\b`, 'g'), id); });
  LIB.forEach(m => { const n = norm(m.n).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); if (n.length >= 5 && n.split(' ').length <= 5) add(new RegExp(`\\b${n.split(' ').map(w => w + 's?').join('\\s+')}\\b`, 'g'), m.id); });
  H.sort((a, b) => a.i - b.i || (b.e - b.i) - (a.e - a.i)); const out = []; H.forEach(h => { const l = out.at(-1); if (l && h.i < l.e) return; out.push(h); }); return out;
}
function segSets(f) { // chiffres d’un exercice : séries × répétitions, charge, durée
  f = f.replace(/(\d+)\s*(?:min|minutes?)\s+(\d{1,2})\b(?!\s*(?:km|kg|kilos?|series?|sets?|x|fois|m\b|metres?|h\b|rep))/g, (m, a, b) => `${+a * 60 + +b} s`).replace(/(\d+)\s*(?:min|minutes?)\s*(\d{1,2})\s*(?:s\b|sec|secondes?)/g, (m, a, b) => `${+a * 60 + +b} s`);
  const num = x => +String(x).replace(',', '.'), sr = f.match(SER), tm = f.match(/(\d+)\s*(?:s\b|sec|secondes?)/), mi = f.match(/(\d+)\s*(?:min|minutes?)\b/);
  const kg = f.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|kilos?|kilogrammes?)\b/) || f.match(/\b(?:a|avec)\s+(\d+(?:[.,]\d+)?)\b(?!\s*(?:series?|sets?|x|fois|rep|min|s\b|sec|m\b|metres?))/);
  const timed = (sr && new RegExp(sr[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?:s\\b|sec|secondes?|min|minutes?)').test(f)) || (!sr && (tm || mi));
  if (timed) { const secs = tm ? +tm[1] + (mi && !sr ? +mi[1] * 60 : 0) : mi ? +mi[1] * 60 : sr ? num(sr[2]) : 30, n = sr ? clamp(+sr[1], 1, 20) : 1; return Array.from({ length: n }, () => ({ sec: sr && !tm && !mi ? num(sr[2]) : secs, done: true })); }
  const f2 = (kg ? f.replace(kg[0], ' ') : f).replace(/\d+\s*(?:series?|sets?)\s*(?:de\s*)?(?=\d)/, ' '), rl = f2.match(/\d+(?:\s*(?:reps?|repetitions?))?(?:\s*[,;\/-]?\s*\d+(?:\s*(?:reps?|repetitions?))?)+/);
  const list = rl && !/\d\s*(?:x|×)\s*\d/.test(rl[0]) ? (rl[0].match(/\d+/g) || []).map(Number).filter(v => v >= 1 && v <= 100) : [];
  if (list.length >= 2) { /* « 10, 8, 8, 6 » ou « 5 reps, 5 reps, 4 reps » : une valeur par série */ return list.slice(0, 20).map(r => ({ reps: r, kg: kg ? num(kg[1]) : '', done: true })); }
  const nums = (f.match(/\d+(?:[.,]\d+)?/g) || []).map(num).filter(v => !kg || v !== num(kg[1]));
  const n = sr ? clamp(+sr[1], 1, 20) : 1, reps = sr ? clamp(num(sr[2]), 1, 300) : nums.length ? clamp(nums[0], 1, 300) : 10;
  return Array.from({ length: sr || nums.length ? n : 3 }, () => ({ reps, kg: kg ? num(kg[1]) : '', done: true }));
}
const FREE_SP = [[/\b(yoga|pilates|stretching|etirements?)\b/, 'mobilite'], [/\b(tennis|padel|badminton|squash|ping[\s-]?pong|tennis de table)\b/, 'raquette'], [/\b(foot|football|futsal|basket|basketball|handball|hand|volley|volleyball|rugby)\b/, 'collectif'], [/\b(boxe|judo|karate|mma|jjb|jiu[\s-]?jitsu|lutte|kick[\s-]?boxing|muay thai|taekwondo)\b/, 'combat'], [/\b(escalade|bloc|grimpe)\b/, 'escalade'], [/\b(ski|snowboard|ski de fond)\b/, 'ski'], [/\b(crossfit|hiit|tabata)\b/, 'hiit'], [/\b(danse|zumba|golf|equitation|surf|paddle|kayak|aviron)\b/, 'autre']];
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
  const fr = !withSets && FREE_SP.find(([re]) => re.test(t)), fdur = hh ? +hh[1] * 60 + (+hh[2] || 0) : mn ? +mn[1] : 0;
  if (fr && fdur && !(card && (km || mm))) { const w = t.match(fr[0])[1]; return { id: uid(), date: today(), sport: fr[1], nom: w.charAt(0).toUpperCase() + w.slice(1), dur: fdur, rpe: 6, notes: txt.slice(0, 200) }; }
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
  sheet(`<h2>🎙️ Raconter sa séance</h2><p class="mu small" style="line-height:1.5">Parlez naturellement, par exemple :<br>« squat quatre séries de huit à 80 kilos, pompes trois fois quinze, gainage trois fois 45 secondes »<br>« j’ai couru huit kilomètres en quarante-cinq minutes »</p>
    ${SR ? `<button class="btn pri w" id="qlMic" style="margin-top:10px;font-size:17px;padding:14px" onclick="qlListen()">🎤 Appuyer et parler</button>` : ''}
    <div id="qlHint" class="mu small" style="margin:8px 2px;line-height:1.5">${SR ? '' : '🎤 Touchez la zone de texte, puis la touche <b>micro du clavier</b> (en bas) et parlez.'}</div>
    <textarea class="in" id="qlT" rows="4" placeholder="Ce que j’ai fait aujourd’hui…" oninput="clearTimeout(window.qlTo);window.qlTo=setTimeout(()=>qlParse(true),500)"></textarea>
    <button class="btn w" style="margin-top:8px" onclick="qlParse()">Analyser</button>
    <div id="qlOut" style="margin-top:12px"></div>`);
}
let QLR = null;
function qlKeyboard(msg) { const h = $('#qlHint'), t = $('#qlT'); if (h) h.innerHTML = `${msg ? msg + '<br>' : ''}🎤 Utilisez plutôt la <b>dictée du clavier</b> : touchez la zone de texte, puis la touche micro en bas du clavier.`; if (t) t.focus(); const b = $('#qlMic'); if (b) b.style.display = 'none'; }
function qlListen() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, b = $('#qlMic');
  if (QLR) { try { QLR.stop(); } catch (e) {} return; }
  if (!SR) return qlKeyboard();
  let r; try { r = new SR(); } catch (e) { return qlKeyboard('La dictée de l’appli n’est pas disponible ici.'); }
  QLR = r; r.lang = 'fr-FR'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
  const base = ($('#qlT').value || '').trim(); let heard = false;
  r.onresult = e => { const all = [...e.results].map(x => x[0].transcript.trim()).filter(Boolean).join(' '); heard = true; /* texte reconstruit à chaque fois : Safari renvoie parfois les mêmes résultats */ const t = $('#qlT'); if (t) t.value = ((base ? base + ' ' : '') + all).trim(); clearTimeout(window.qlTo); window.qlTo = setTimeout(() => qlParse(true), 400); };
  r.onerror = e => { const c = e && e.error; QLR = null; if (b) { b.textContent = '🎤 Appuyer et parler'; b.classList.remove('rec'); }
    if (c === 'no-speech') return toast('Je n’ai rien entendu : réessayez en parlant près du téléphone');
    if (c === 'aborted') return;
    qlKeyboard(c === 'not-allowed' ? 'Le micro est refusé pour l’appli (Réglages › Safari › Microphone).' : c === 'service-not-allowed' ? 'Sur iPhone, la dictée intégrée ne marche pas toujours depuis l’écran d’accueil.' : c === 'network' ? 'La dictée de l’appli a besoin d’Internet.' : 'La dictée de l’appli a échoué.'); };
  r.onend = () => { QLR = null; clearTimeout(window.qlStop); if (b) { b.textContent = '🎤 Appuyer et parler'; b.classList.remove('rec'); } if (heard && ($('#qlT').value || '').trim()) qlParse(); };
  try { r.start(); if (b) { b.textContent = '⏹ J’écoute… touchez pour finir'; b.classList.add('rec'); } window.qlStop = setTimeout(() => { try { r.stop(); } catch (e) {} }, 90000); }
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
  if (!s) { out.innerHTML = '<div class="tip">🤔 Je n’ai pas reconnu d’exercice. Essayez « squat 3 séries de 10 » ou « course 5 km en 30 minutes ».</div>'; return; }
  window.QL = s;
  out.innerHTML = `<div class="kpi"><b>${SPORTS[s.sport].ic} ${esc(s.nom)}</b><div class="mu small">${s.dur} min${s.dist ? ' · ' + s.dist + ' ' + SPORTS[s.sport].dist : ''}</div>
    ${s.items ? `<div class="spl">${s.items.map(it => `<div class="spi">${mvImg(it.mv, 'thumb')}<span><b>${esc(mvName(it))}</b><small>${it.sets.length} × ${it.sets[0].sec ? it.sets[0].sec + ' s' : it.sets[0].reps}${it.sets[0].kg ? ' à ' + String(it.sets[0].kg).replace('.', ',') + ' kg' : ''}</small></span></div>`).join('')}</div>` : ''}</div>
    <p class="mu tiny" style="margin:8px 2px 0">Une erreur ? Corrigez le texte au-dessus : l’aperçu se met à jour. Vous pourrez aussi modifier la séance après l’enregistrement.</p>
    ${s.also ? `<div class="kpi" style="margin-top:8px"><b>＋ ${SPORTS[s.also.sport].ic} ${esc(s.also.nom)}</b><div class="mu small">${s.also.dur} min${s.also.dist ? ' · ' + frDec(s.also.dist) + ' ' + SPORTS[s.also.sport].dist : ''}</div></div>` : ''}
    <button class="btn pri w" style="margin-top:10px" onclick="closeSheet();const a=QL.also;delete QL.also;if(a)addSession(a);addSession(QL)">${ic('check')}Enregistrer${s.also ? ' les 2 séances' : ''}</button>`;
}

function vHome() {
  const w = weekStats(), goal = +S.profile.jours || 3, p = clamp(Math.round(w.days / goal * 100), 0, 100), prev = weekStats(-1);
  const delta = w.min - prev.min, nx = nextProgSession(), lastTest = S.tests.at(-1), r = readyToday(), tp = plannedMap().get(today());
  const doneToday = S.sessions.filter(x => x.date === today()), ph = phase();
  const nb = isNewbie(); let tc = ''; let h = privCard() + penCard(penMissed().filter(g => !penDone(g))) + backupCard() + aiWeekCard() + coachMsgCard() + syncNewerCard() + healthHomeCard() + firstStepsCard();
  // ---- carte unique « Aujourd'hui » : séance, forme du jour, douleurs, phase
  {
    const title = doneToday.length ? `✅ ${doneToday.length > 1 ? doneToday.length + ' séances faites' : 'Séance faite'} aujourd’hui` : nx ? (tp && tp.express ? '⏱ Aujourd’hui (journée chargée)' : tp ? '🔔 Séance prévue aujourd’hui' : 'Prochaine séance') : 'Aujourd’hui';
    const sub = doneToday.length ? todayDone(doneToday) : nx ? `${SPORTS[nx.s.sport].ic} ${esc(nx.s.nom)} · ${esc(sessDesc(nx.s))}` : 'Choisissez une séance ou un programme.';
    tc = `<div class="card today"><div class="mu tiny" style="text-transform:uppercase;letter-spacing:.08em;font-weight:800">${title}</div><div style="font-size:16px;font-weight:700;margin-top:6px;line-height:1.35">${sub}</div>
      ${nx && !doneToday.length ? `<div class="pbar" style="margin:10px 0 4px"><i style="width:${Math.round(nx.done / nx.total * 100)}%"></i></div><div class="mu tiny">${esc(nx.p.nom)} · ${nx.done}/${nx.total} séances${ph ? ' · ' + PH[ph.k][0] + ' ' + PH[ph.k][1] : ''}</div>` : ''}
      <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="chipb ${r ? 'ok' : ''}" onclick="readyForm()">${r ? MODE[r.mode][0] + ' ' + MODE[r.mode][1] : '📝 Forme du jour'}</button>${diffChip()}${activePain().length ? `<button class="chipb bad" onclick="painForm()">🩹 ${activePain().map(z => ZONES[z]).join(', ')}</button>` : ''}<button class="chipb" onclick="openCoach()">🤖 Coach</button></div>
      ${doneToday.length ? secondSession(doneToday, nx) : `${todayAlert(nx)}<button class="btn pri w today-go" onclick="${nx ? 'startAdapted()' : 'dayPlanSheet()'}">${nx ? `${ic('play')}${r && r.mode !== 'go' ? 'Lancer la séance adaptée' : 'Lancer ma séance'}` : '⚡ Ma séance d’aujourd’hui'}</button><div class="grid3" style="margin-top:8px">${nx ? `<button class="btn sm" onclick="dayPlanSheet()">⚡ Autre séance</button><button class="btn sm" onclick="startProgSession(1)">⏱ Express</button>` : `<button class="btn sm" onclick="go('programmes')">📋 Programmes</button><button class="btn sm" onclick="go('programmes',{t:'go'})">🔥 WOD & guidées</button>`}<button class="btn sm" onclick="expressLog()">✍️ Déjà faite</button></div>`}</div>`;
  }
  h = homeBanner() + tc + homeCal() + h + rehCard() + (nb ? '' : beginnerCard());
  // ---- semaine + défi du mois
  h += `<div class="card hero"><div class="row" style="position:relative;gap:16px">
    <div class="ring" style="--p:${p}"><div><b>${w.days}/${goal}</b><small>jours</small></div></div>
    <div style="flex:1"><div class="mu small">Cette semaine</div><div style="font-size:22px;font-weight:800;margin:2px 0">${w.n} séance${w.n > 1 ? 's' : ''} · ${hmin(w.min)}</div>
    <div class="mu small">${w.km ? w.km.toFixed(1) + ' km · ' : ''}${w.kcal ? '🔥 ' + kcTxt(w.kcal) + ' · ' : ''}${prev.min || w.min ? (delta >= 0 ? '▲ ' : '▼ ') + hmin(Math.abs(delta)) + ' vs sem. dernière' : 'Commencez votre semaine !'}</div></div></div>
    <canvas class="ch" id="weekChart" height="110" style="margin-top:12px;position:relative"></canvas>${challengeLine()}${w.n ? `<button class="btn sm ghost w" style="margin-top:10px" onclick="weekRecapImage(0)">📤 Partager ma semaine</button>` : ''}</div>`;
  if (!nb) h += `<div class="card" style="cursor:pointer" onclick="readinessSheet()">${readinessHtml()}</div>`; h += overloadCard() + stuckCard() + ((S.objectifs || []).length ? goalsCard() : '');
  // ---- rappels utiles uniquement (au plus 2)
  const alerts = [];
  if (S.event && ph) alerts.push(eventCard());
  const pp = planPrompt(); if (pp) alerts.push(pp);
  const bb = bilanBanner(); if (bb) alerts.unshift(bb);
  const mc = mesCard(); if (mc) alerts.unshift(mc);
  if (!mc && photoDue()) alerts.push(`<div class="card" style="cursor:pointer" onclick="photoMonthSheet()"><b>📸 C’est l’heure de la photo du mois</b><div class="mu small">Face et profil, mêmes conditions que la dernière fois : 1 minute.</div></div>`);
  if (installCard()) alerts.push(installCard());
  if (nb) {} else if (!lastTest && !S.skipTest) alerts.push(`<div class="card" style="border-color:rgba(245,158,11,.4)"><div class="row"><div class="em" style="font-size:28px">🧪</div><div style="flex:1"><b>Faites le test de capacités</b><div class="mu small">15–25 min pour un programme et des exercices adaptés à votre niveau.</div></div></div>
    <div class="grid2" style="margin-top:12px"><button class="btn pri" onclick="startTest()">${ic('test')}Commencer</button><button class="btn ghost" onclick="S.skipTest=true;save();render()">Plus tard</button></div><button class="btn w" style="margin-top:8px" onclick="knownStats()">✍️ Je connais déjà mes chiffres (FTP, VMA, 1RM…)</button></div>`);
  else if (retestDue()) alerts.push(`<div class="card row" onclick="startTest()" style="cursor:pointer"><div class="em" style="font-size:26px">🧪</div><div style="flex:1"><b>C’est l’heure du retest</b><div class="mu small">6 semaines depuis votre dernier test : mesurez vos progrès.</div></div>${ic('right')}</div>`);
  if (!nb && lastTest && tmodDueCard()) alerts.push(tmodDueCard());
  if (!S.profile.naissance && S.health && S.health.done && !S.birthHide) alerts.push(`<div class="card row" style="gap:12px"><span style="font-size:26px">🎂</span><div style="flex:1"><b>Votre date de naissance</b><div class="mu small">Pour que l’âge (FC max, barèmes, calories) se mette à jour tout seul.</div></div><div style="display:flex;flex-direction:column;gap:4px"><button class="btn sm pri" onclick="editProfile()">Ajouter</button><button class="btn sm ghost" onclick="S.birthHide=1;save();render()">Non</button></div></div>`);
  if (needBackup()) alerts.push(`<div class="card row" onclick="exportData()" style="cursor:pointer;border-color:rgba(56,189,248,.4)"><div class="em" style="font-size:26px">💾</div><div style="flex:1"><b>Pensez à sauvegarder</b><div class="mu small">${S.lastBackup ? 'Dernière sauvegarde il y a ' + daysSince(S.lastBackup) + ' jours.' : 'Aucune sauvegarde : un geste suffit (Fichiers, iCloud, AirDrop).'}</div></div>${ic('right')}</div>`);
  h += alerts.slice(0, 2).join('');
  h += S.sessions.length ? '' : `<div class="card empty"><div class="e">🏁</div>Enregistrez une première séance avec le bouton <b>+</b>.</div>`;
  $('#view').innerHTML = h;
  weekChart(); hcarInit();
}
function spCard(k) {
  const L = sessionsOf(k), m = new Date().getMonth(), y = new Date().getFullYear(), mo = L.filter(x => { const d = parseD(x.date); return d.getMonth() === m && d.getFullYear() === y; });
  const sp = SPORTS[k], extra = sp.dist ? `${mo.reduce((a, x) => a + distKm(x), 0).toFixed(1).replace('.', ',')} km` : hmin(mo.reduce((a, x) => a + (+x.dur || 0), 0));
  return `<button class="sp" style="--c:${sp.c}" onclick="go('sport',{sp:'${k}'})"><span class="e">${sp.ic}</span><span><b>${sp.nom}</b><br><small>${mo.length} ce mois · ${extra}</small></span></button>`;
}
function weekChart(k = 1) {
  const c = $('#weekChart'); if (!c) return; const W = c.width = c.clientWidth * 2, H = c.height = 240, x = c.getContext('2d'), a = monday(new Date());
  const days = [...Array(7)].map((_, i) => { const d = new Date(a); d.setDate(d.getDate() + i); return ymd(d); });
  const per = days.map(d => S.sessions.filter(s => s.date === d)), mx = Math.max(30, ...per.map(L => L.reduce((s, z) => s + (+z.dur || 0), 0)));
  const bw = W / 7, lab = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  per.forEach((L, i) => {
    let y = H - 40; const x0 = i * bw + bw * .22, w = bw * .56;
    x.fillStyle = 'rgba(255,255,255,.06)'; roundRect(x, x0, 16, w, H - 56, 12); x.fill();
    L.forEach(s => { const h = (+s.dur || 0) / mx * (H - 60) * k; x.fillStyle = SPORTS[s.sport].c; roundRect(x, x0, y - h, w, Math.max(h, 6), 10); x.fill(); y -= h; });
    x.fillStyle = days[i] === today() ? '#4ade80' : '#64708a'; x.font = '700 22px -apple-system,system-ui'; x.textAlign = 'center'; x.fillText(lab[i], x0 + w / 2, H - 8);
  });
}
function roundRect(x, a, b, w, h, r) { r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function calendar() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth(), first = new Date(y, m, 1), start = monday(first), plan = plannedDays();
  let h = `<div class="cal-h"><button aria-label="Mois précédent" onclick="calMonth=new Date(${y},${m - 1},1);render()">${ic('left')}</button><b class="cap1">${first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</b><button aria-label="Mois suivant" onclick="calMonth=new Date(${y},${m + 1},1);render()">${ic('right')}</button></div><div class="cal">`;
  h += ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<div class="dn">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(d.getDate() + i); const k = ymd(d), L = S.sessions.filter(s => s.date === k);
    if (i >= 35 && d.getMonth() !== m) break;
    h += `<div class="d${d.getMonth() !== m ? ' out' : ''}${k === today() ? ' today' : ''}${L.length ? ' act' : ''}${plan.has(k) && !L.length ? ' plan' : ''}${S.avail[k] ? ' av-' + S.avail[k] : ''}" onclick="openDay('${k}')"><span>${d.getDate()}</span><span class="dots">${[...new Set(L.map(s => s.sport))].map(s => `<i style="background:${SPORTS[s].c}"></i>`).join('')}</span></div>`;
  }
  const used = [...new Set(S.sessions.map(s => s.sport))];
  return h + `</div><div class="legend">${used.map(s => `<span><i style="background:${SPORTS[s].c}"></i>${SPORTS[s].nom}</span>`).join('')}${plan.size ? '<span><i style="border:1.5px solid var(--warn)"></i>Séance prévue</span>' : ''}${Object.keys(S.avail || {}).length ? '<span><i style="background:#475569"></i>Indisponible</span><span>⏱ Peu de temps</span>' : ''}</div>`;
}
// jours prévus par le programme suivi (selon la fréquence, à partir d'aujourd'hui)
function defaultDays() { const p = S.prog && PROGRAMS.find(x => x.id === S.prog.id), f = p ? p.freq : (+S.profile.jours || 3); return { 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] }[f] || [0, 2, 4]; }
// ---- planning de la semaine : jours préférés, indisponibilités, séances « express » les jours chargés
const pref = () => S.remind && S.remind.days.length ? S.remind.days : defaultDays();
const wantPerWeek = () => { const p = S.prog && PROGRAMS.find(x => x.id === S.prog.id); return p ? p.freq : (+S.profile.jours || 3); };
function weekDates(off) { const a = monday(new Date()); a.setDate(a.getDate() + 7 * off); return [...Array(7)].map((_, i) => { const d = new Date(a); d.setDate(d.getDate() + i); return ymd(d); }); }
function weekPlan(off = 0) {
  const days = weekDates(off), t = today(), hasSess = d => S.sessions.some(x => x.date === d);
  const done = off === 0 ? S.sessions.filter(x => days.includes(x.date)).length : 0, want = Math.max(0, wantPerWeek() - done);
  const cand = days.filter(d => d >= t && S.avail[d] !== 'off' && !hasSess(d)), P = pref(), chosen = [];
  cand.filter(d => P.includes((parseD(d).getDay() + 6) % 7)).forEach(d => { if (chosen.length < want) chosen.push(d); });
  while (chosen.length < want) { // compléter en espaçant au maximum les séances
    const rest = cand.filter(d => !chosen.includes(d)); if (!rest.length) break;
    const gap = d => Math.min(9, ...chosen.concat(days.filter(hasSess)).map(c => Math.abs(parseD(d) - parseD(c)) / 864e5));
    chosen.push(rest.sort((x, y) => gap(y) - gap(x) || (S.avail[x] === 'court') - (S.avail[y] === 'court'))[0]);
  }
  chosen.sort();
  // séances du programme dans l'ordre (la semaine suivante reprend après celles de cette semaine)
  let queue = [];
  if (S.prog) { const p = PROGRAMS.find(x => x.id === S.prog.id); if (p) queue = progSessions(p).filter(x => !S.prog.done.includes(x.key)); }
  const skip = off === 1 ? weekPlan(0).items.length : 0;
  const items = chosen.map((d, i) => { const base = queue[skip + i]; let s = base ? personalize(JSON.parse(JSON.stringify(base))) : null; const ex = S.avail[d] === 'court'; if (s && ex) s = express(s); return { date: d, s, express: ex }; });
  return { days, items, want, missing: Math.max(0, want - chosen.length), done };
}
function plannedMap() {
  const m = new Map(); [0, 1].forEach(o => weekPlan(o).items.forEach(it => m.set(it.date, it)));
  if (S.prog || (S.remind && S.remind.days.length)) for (let w = 2; w < 6; w++) weekDates(w).forEach(d => { if (pref().includes((parseD(d).getDay() + 6) % 7) && S.avail[d] !== 'off') m.set(d, { date: d }); });
  return m;
}
function plannedDays() { return new Set(plannedMap().keys()); }
// version courte d'une séance : 4 exercices maximum, une série de moins, cardio raccourci
function express(s) {
  const x = JSON.parse(JSON.stringify(s)); x.express = true; x.nom = x.nom + ' · express';
  if (x.items) x.items = x.items.slice(0, 4).map(it => typeof it.sets === 'number' ? { ...it, sets: Math.max(2, it.sets - 1) } : it);
  if (x.blocks) x.blocks = x.blocks.map(b => /corps/i.test(b.t) ? { ...b, d: b.d + ' — version courte : environ la moitié' } : b);
  return x;
}
const AV = { ok: ['✅', 'Disponible'], court: ['⏱', 'Peu de temps'], off: ['❌', 'Indisponible'] };
function setAvail(d, v) { if (v === 'ok') delete S.avail[d]; else S.avail[d] = v; save(); }
let planOff = 0;
function openPlanner(off) {
  if (off != null) planOff = off; const P = weekPlan(planOff), ws = P.days[0], t = today();
  const lab = d => parseD(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' });
  const plan = new Map(P.items.map(i => [i.date, i]));
  let h = `<h2>📅 Planifier ${planOff ? 'la semaine prochaine' : 'cette semaine'}</h2><p class="mu small">Indiquez les jours où vous avez quelque chose de prévu : vos ${P.want + P.done} séances sont réparties sur les autres jours, en version express les jours chargés.</p>
    <div class="seg"><button class="${planOff === 0 ? 'on' : ''}" onclick="openPlanner(0)">Cette semaine</button><button class="${planOff === 1 ? 'on' : ''}" onclick="openPlanner(1)">Semaine prochaine</button></div>`;
  h += P.days.map(d => { const past = d < t, v = S.avail[d] || 'ok', it = plan.get(d), did = S.sessions.filter(x => x.date === d);
    return `<div class="dayrow ${past ? 'past' : ''} ${v}"><div class="dl"><b class="cap1">${lab(d)}</b><small>${did.length ? '✓ ' + did.map(x => esc(x.nom || SPORTS[x.sport].nom)).join(', ') : it ? `${it.express ? '⏱ ' : '💪 '}${it.s ? esc(it.s.nom) : 'Séance prévue'}` : past ? '' : v === 'off' ? 'Pas d’entraînement' : 'Repos'}</small></div>
      ${past ? '' : `<div class="avb">${Object.entries(AV).map(([k, [e, l]]) => `<button class="${v === k ? 'on ' + k : ''}" title="${l}" onclick="setAvail('${d}','${k}');openPlanner()">${e}</button>`).join('')}</div>`}</div>`; }).join('');
  if (P.missing) h += `<div class="tip" style="border-color:rgba(245,158,11,.4);background:rgba(245,158,11,.08);color:#fde68a">⚠️ ${P.missing} séance${P.missing > 1 ? 's' : ''} ne rentre${P.missing > 1 ? 'nt' : ''} pas cette semaine : ${S.prog ? 'le programme reprendra là où vous en êtes, sans rien sauter.' : 'pas de souci, gardez le rythme la semaine suivante.'} Astuce : marquez un jour chargé « ⏱ Peu de temps » plutôt que « ❌ » pour faire une séance express.</div>`;
  else h += `<div class="tip">✅ Semaine prête : ${P.items.length} séance${P.items.length > 1 ? 's' : ''} prévue${P.items.length > 1 ? 's' : ''}${P.items.some(i => i.express) ? ', dont des versions express les jours chargés' : ''}.</div>`;
  h += `<p class="mu tiny" style="margin-top:10px">✅ disponible · ⏱ peu de temps (séance express) · ❌ indisponible</p>
    <button class="btn pri w" style="margin-top:8px" onclick="S.weekOk['${ws}']=1;save();closeSheet();render();toast('Semaine planifiée 📅')">Valider ma semaine</button>`;
  const sh = $('#sheetBg .sheet'); if (sh) { sh.innerHTML = '<div class="grab"></div>' + h; } else sheet(h);
}
// carte « planifiez votre semaine » : le week-end pour la semaine suivante, le lundi pour la semaine en cours
function planPrompt() {
  const d = new Date().getDay(), off = d === 6 || d === 0 ? 1 : d === 1 ? 0 : null; if (off == null) return '';
  const ws = weekDates(off)[0]; if (S.weekOk[ws]) return '';
  return `<div class="card plancard"><div class="row"><div class="em" style="font-size:28px">📅</div><div style="flex:1"><b>Planifiez ${off ? 'la semaine prochaine' : 'votre semaine'}</b><div class="mu small">Des choses de prévu ? Indiquez vos indisponibilités, l’entraînement s’adapte.</div></div></div>
    <div class="grid2" style="margin-top:12px"><button class="btn pri" onclick="openPlanner(${off})">Planifier</button><button class="btn ghost" onclick="S.weekOk['${ws}']=1;save();render()">Semaine normale</button></div></div>`;
}
function sessDesc(s) { return s.items ? s.items.slice(0, 4).map(mvName).join(' · ') + (s.items.length > 4 ? ' …' : '') : (s.blocks || []).map(b => b.d).join(' · ').slice(0, 90); }
function sessRow(s) {
  const sp = SPORTS[s.sport], info = [s.dur ? hmin(s.dur) : '', s.dist ? (sp.dist === 'm' ? s.dist + ' m' : (+s.dist).toFixed(2).replace('.', ',') + ' km') : '', s.items ? s.items.length + ' exos' : '', s.rpe ? 'RPE ' + s.rpe : '', kc(s) ? '🔥 ' + kc(s) : ''].filter(Boolean).join(' · ');
  return `<button class="li" onclick="openSession('${s.id}')"><span class="em" style="background:${sp.c}22">${sp.ic}</span><span class="t"><b>${esc(s.nom || sp.nom)}</b><small>${fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${info}</small></span><span class="chev">${ic('right')}</span></button>`;
}
function openDay(k) {
  const L = S.sessions.filter(s => s.date === k);
  const v = S.avail[k] || 'ok', pl = plannedMap().get(k);
  sheet(`<h2 class="cap1">${fmtDate(k)}</h2><p class="mu small">${L.length ? L.length + ' séance(s)' : pl ? (pl.express ? '⏱ Séance express prévue' : '💪 Séance prévue') + (pl.s ? ' : ' + esc(pl.s.nom) : '') : 'Aucune séance ce jour-là.'}</p>${L.map(sessRow).join('')}
    ${k >= today() ? `<label class="f">Ce jour-là, je suis…</label><div class="seg" style="margin-top:6px">${Object.entries(AV).map(([x, [e, l]]) => `<button class="${v === x ? 'on' : ''}" onclick="setAvail('${k}','${x}');openDay('${k}');render()">${e} ${l}</button>`).join('')}</div>` : ''}
    <button class="btn pri w" style="margin-top:14px" onclick="closeSheet();logForm(null,'${k}')">${ic('plus')}Ajouter une séance ce jour</button>`);
}
function openSession(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; const sp = SPORTS[s.sport];
  let h = `<h2>${sp.ic} ${esc(s.nom || sp.nom)}</h2><p class="mu small cap1">${fmtDate(s.date)}</p><div class="grid3" style="margin-top:10px">
    <div class="kpi"><div class="l">Durée</div><div class="v">${s.dur ? hmin(s.dur) : '—'}</div></div>
    <div class="kpi"><div class="l">${s.items ? 'Volume' : 'Distance'}</div><div class="v">${s.items ? Math.round(volKg(s)) + '<small> kg</small>' : s.dist ? (sp.dist === 'm' ? s.dist + '<small> m</small>' : (+s.dist).toFixed(2) + '<small> km</small>') : '—'}</div></div>
    <div class="kpi"><div class="l">Ressenti</div><div class="v">${s.rpe ? s.rpe + '<small>/10</small>' : '—'}</div></div></div>`;
  h += chartBox(s) + tutBox(s) + cardBox(s) + pwBox(s) + aiSessBox(s);
  { const K = kcalOf(s); if (K) h += `<p class="mu small" style="margin-top:8px" onclick="kcalInfo()">🔥 Dépense : <b style="color:var(--tx)">${kcTxt(K.k)}</b> ${K.src === 'puissance' ? '(calculée avec la puissance)' : K.src ? '(mesurée par la montre)' : `(estimation · MET ${String(K.met).replace('.', ',')} · ${K.kg} kg${K.est ? ' par défaut' : ''})`} <span style="color:var(--ac2)">ⓘ</span></p>`; }
  if (s.sport === 'course' && s.dist && s.dur) h += `<p class="mu small">Allure moyenne : <b style="color:var(--tx)">${pace((s.sec ? s.sec / 60 : s.dur) / s.dist)}/km</b>${s.deniv ? ' · D+ ' + s.deniv + ' m' : ''}</p>`;
  if (s.items) { const sx = statsHtml(s); if (sx) h += `<h3 class="sec">Analyse de la séance</h3>` + sx + `<h3 class="sec">Détail des séries</h3>`; }
  if (s.items) h += s.items.map(it => `<div class="kpi" style="margin-top:8px"><b>${esc(mvName(it))}</b><div class="mu small" style="margin-top:4px">${it.sets.filter(z => z.done).map(z => z.sec ? z.sec + ' s' : (z.w === 'E' ? 'éch. ' : '') + (z.reps || 0) + (z.kg ? ' × ' + z.kg + ' kg' : ' reps')).join(' · ') || 'Aucune série validée'}</div></div>`).join('');
  if (s.blocks) h += s.blocks.map(b => `<div class="kpi" style="margin-top:8px"><b>${esc(b.t)}</b><div class="mu small">${esc(b.d)}</div></div>`).join('');
  h += trkHtml(s) + hrHtml(s);
  if (s.notes) h += `<p class="small" style="margin-top:10px">📝 ${esc(s.notes)}</p>`;
  h += `<button class="btn pri w" style="margin-top:14px" onclick="editSession('${s.id}')">✏️ Modifier (séries, charges, date, durée)</button><div class="grid2" style="margin-top:8px"><button class="btn" onclick="saveAsTemplate('${s.id}')">${ic('save')}Séance type</button><button class="btn" onclick="replay('${s.id}')">${ic('play')}Refaire</button></div>
    <button class="btn dan w" style="margin-top:8px" onclick="if(confirm('Supprimer cette séance ?')){S.sessions=S.sessions.filter(x=>x.id!=='${s.id}');save();closeSheet();render();toast('Séance supprimée')}">${ic('trash')}Supprimer</button>`;
  h += `${(s.items && s.items.length) || (s.blocks && s.blocks.length) ? `<button class="btn pri w" style="margin-top:8px" onclick="redoSess('${s.id}')">🔁 Refaire cette séance</button>` : ''}<div class="grid3" style="margin-top:8px"><button class="btn sm" onclick="cmpPick('${s.id}')">⚖️ Comparer</button><button class="btn sm" onclick="favToggle('sess','${s.id}');openSession('${s.id}')">${favIs('sess', s.id) ? '★ Favori' : '☆ Favori'}</button><button class="btn sm" onclick="shareSheet('${s.id}')">📤 Partager</button></div>`;
  sheet(h); setTimeout(() => { hrDraw(s); if (s.trk) trkDraw(s); }, 60);
}
const pace = minPerKm => { const s = Math.round(minPerKm * 60); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

// ===================== FEUILLES =====================
function sheet(html) { closeSheet(); const b = document.createElement('div'); b.className = 'sheet-bg'; b.id = 'sheetBg'; b.innerHTML = `<div class="sheet"><div class="grab"></div>${html}</div>`; b.addEventListener('click', e => { if (e.target === b) closeSheet(); }); document.body.appendChild(b); swipeClose(b.firstChild); }
function closeSheet() { const b = $('#sheetBg'); if (b) b.remove(); }
// Verrou de défilement : tant qu’une fenêtre (feuille, séance, test, animation) est ouverte,
// la page derrière ne bouge plus (Safari iOS ignore overflow:hidden sur body).
const SCROLL_LOCK = { on: false, y: 0 };
function syncScrollLock() {
  const need = !!document.querySelector('#sheetBg, #live, .mg-splash');
  if (need === SCROLL_LOCK.on) return;
  const b = document.body;
  if (need) { SCROLL_LOCK.y = window.scrollY; Object.assign(b.style, { position: 'fixed', top: -SCROLL_LOCK.y + 'px', left: '0', right: '0', width: '100%' }); }
  else { Object.assign(b.style, { position: '', top: '', left: '', right: '', width: '', overflow: '' }); window.scrollTo(0, SCROLL_LOCK.y); }
  SCROLL_LOCK.on = need;
}
if (typeof MutationObserver !== 'undefined' && document.body) new MutationObserver(syncScrollLock).observe(document.body, { childList: true });
// Empêche le « rebond » de Safari de faire glisser la page quand on touche le fond grisé
document.addEventListener('touchmove', e => { const bg = e.target.closest && e.target.closest('.sheet-bg, .mg-splash'); if (bg && !e.target.closest('.sheet')) e.preventDefault(); }, { passive: false });
function swipeClose(sh) {
  let y0 = null, dy = 0;
  sh.addEventListener('touchstart', e => { if (sh.scrollTop > 0) return; y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; }, { passive: true });
  sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0) sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
  sh.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; sh.style.transition = 'transform .25s ease';
    if (dy > 110) { sh.style.transform = 'translateY(100%)'; haptic(10); setTimeout(closeSheet, 200); } else sh.style.transform = ''; });
}

// ===================== PAGE SPORTS =====================
function vSports() {
  const P = practiced(), others = Object.keys(SPORTS).filter(k => !P.includes(k));
  return `${P.length ? `<div class="sports">${P.map(spCard).join('')}</div>` : '<div class="card empty"><div class="e">🏁</div>Aucun sport encore. Choisissez-en un ci-dessous.</div>'}
    <h3 class="sec">${P.length ? 'Autres sports' : 'Tous les sports'}</h3><div class="sports">${others.map(k => `<button class="sp off" style="--c:${SPORTS[k].c}" onclick="addSport('${k}')"><span class="e">${SPORTS[k].ic}</span><span><b>${SPORTS[k].nom}</b><br><small>+ Ajouter</small></span></button>`).join('')}</div>`;
}
function addSport(k) { if (!S.profile.sports.includes(k)) S.profile.sports.push(k); save(); go('sport', { sp: k }); }

// ===================== PAGE D'UN SPORT =====================
let spTab = 'suivi', libQ = '', libG = 'Tous';
function vSport() {
  const k = route.sp, sp = SPORTS[k], L = sessionsOf(k).sort((a, b) => b.date.localeCompare(a.date)), tpl = S.templates.filter(t => t.sport === k);
  const nLib = LIB.length;
  let h = `<div class="grid2"><button class="btn pri" onclick="startPicker('${k}')">${ic('play')}Démarrer</button><button class="btn" onclick="logForm('${k}')">${ic('plus')}Enregistrer</button></div>
    <div class="seg">${[['suivi', 'Suivi'], ...(['course', 'velo'].includes(k) ? [['perf', '⚡ Entraînement']] : []), ['lib', `Mouvements (${nLib})`], ['tpl', `Séances types (${tpl.length})`]].map(([t, l]) => `<button class="${spTab === t ? 'on' : ''}" onclick="spTab='${t}';render()">${l}</button>`).join('')}</div>`;
  if (spTab === 'suivi') {
    const tot = L.reduce((a, x) => a + (+x.dur || 0), 0), km = L.reduce((a, x) => a + distKm(x), 0);
    h += `<div class="grid3"><div class="kpi"><div class="l">Séances</div><div class="v">${L.length}</div></div><div class="kpi"><div class="l">Temps</div><div class="v" style="font-size:20px">${hmin(tot)}</div></div>
      <div class="kpi"><div class="l">${sp.dist ? 'Distance' : sp.kind === 'force' ? 'Volume' : 'Ressenti moy.'}</div><div class="v" style="font-size:20px">${sp.dist ? km.toFixed(1) + '<small> km</small>' : sp.kind === 'force' ? Math.round(L.reduce((a, x) => a + volKg(x), 0) / 1000 * 10) / 10 + '<small> t</small>' : avgRpe(L)}</div></div></div>`;
    h += records(k, L);
    h += `<h3 class="sec">Évolution</h3><div class="card">${k === 'muscu' ? exoPicker(L) : ''}<canvas class="ch" id="spChart" height="200"></canvas><div class="mu tiny" id="spChartL"></div></div>`;
    h += `<h3 class="sec">Historique</h3>${L.length ? L.slice(0, 40).map(sessRow).join('') : `<div class="card empty"><div class="e">${sp.ic}</div>Pas encore de séance de ${sp.nom.toLowerCase()}.</div>`}`;
  } else if (spTab === 'perf' && k === 'course') h += runPerfHtml();
  else if (spTab === 'perf' && k === 'velo') h += bikePerfHtml();
  else if (spTab === 'lib') h += libView(k);
  else h += tplView(k, tpl);
  $('#view').innerHTML = h;
  if (spTab === 'suivi') spChart(k, L);
  if (spTab === 'perf') setTimeout(drawRunKm, 30);
}
const avgRpe = L => { const r = L.filter(x => x.rpe); return r.length ? (r.reduce((a, x) => a + +x.rpe, 0) / r.length).toFixed(1) + '<small>/10</small>' : '—'; };
function records(k, L) {
  const sp = SPORTS[k]; if (!L.length) return '';
  const R = [];
  if (sp.dist) {
    const lg = L.reduce((a, x) => distKm(x) > distKm(a) ? x : a, L[0]); R.push(['Plus longue', sp.dist === 'm' ? lg.dist + ' m' : distKm(lg).toFixed(2).replace('.', ',') + ' km', lg.date]);
    if (k === 'course') { const r = L.filter(x => x.dist >= 3 && x.dur); if (r.length) { const b = r.reduce((a, x) => x.dur / x.dist < a.dur / a.dist ? x : a); R.push(['Meilleure allure (≥ 3 km)', pace(b.dur / b.dist) + '/km', b.date]); } }
    const dp = L.reduce((a, x) => (+x.deniv || 0) > (+a.deniv || 0) ? x : a, L[0]); if (dp.deniv) R.push(['Plus gros D+', dp.deniv + ' m', dp.date]);
    if (k === 'ergo') ergoRecords(L).forEach(r => R.push(r));
  } else if (sp.kind === 'force') {
    const best = {}; L.forEach(x => (x.items || []).forEach(it => it.sets.filter(z => z.done && z.kg && z.reps).forEach(z => { const v = e1rm(+z.kg, +z.reps); if (!best[it.mv] || v > best[it.mv].v) best[it.mv] = { v, z, d: x.date, n: mvName(it) }; })));
    Object.values(best).sort((a, b) => b.v - a.v).slice(0, 4).forEach(b => R.push([b.n, `${b.z.reps} × ${frDec(b.z.kg)} kg <small class="mu">(1RM ≈ ${Math.round(b.v)} kg)</small>`, b.d]));
    const lg = L.reduce((a, x) => (+x.dur || 0) > (+a.dur || 0) ? x : a, L[0]); if (!R.length && lg.dur) R.push(['Plus longue séance', hmin(lg.dur), lg.date]);
  } else {
    const lg = L.reduce((a, x) => (+x.dur || 0) > (+a.dur || 0) ? x : a, L[0]); if (lg.dur) R.push(['Plus longue séance', hmin(lg.dur), lg.date]);
    const hd = L.filter(x => +x.rpe >= 8); if (hd.length) R.push(['Séances intenses (RPE ≥ 8)', String(hd.length), hd[0].date]);
    if (sp.sub) { const c = {}; L.forEach(x => sp.sub.forEach(n => { if ((x.nom || '').toLowerCase().includes(n.toLowerCase())) c[n] = (c[n] || 0) + 1; })); const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; if (top) R.push(['Discipline n° 1', `${top[0]} (${top[1]})`, L[0].date]); }
  }
  return R.length ? `<h3 class="sec">Records</h3><div class="card">${R.map(([a, b, d]) => `<div class="row" style="justify-content:space-between;padding:6px 0"><span class="mu small">🏅 ${esc(a)}</span><span style="text-align:right"><b>${b}</b><br><small class="mu tiny">${fmtDate(d, { day: 'numeric', month: 'short' })}</small></span></div>`).join('')}</div>` : '';
}
let chartExo = null;
function exoPicker(L) {
  const ids = [...new Set(L.flatMap(x => (x.items || []).filter(it => it.sets.some(z => z.done && z.kg)).map(it => it.mv)))];
  if (!ids.length) return ''; if (!ids.includes(chartExo)) chartExo = ids[0];
  return `<div class="chips" style="margin-bottom:10px">${ids.map(id => `<button class="chip ${id === chartExo ? 'on' : ''}" onclick="chartExo='${id}';render()">${esc(mvName({ mv: id }))}</button>`).join('')}</div>`;
}
function spChart(k, L) {
  const c = $('#spChart'); if (!c) return; const sp = SPORTS[k]; let pts = [], lab = '';
  if (k === 'muscu' && chartExo) {
    pts = [...L].reverse().map(x => { const it = (x.items || []).find(i => i.mv === chartExo); if (!it) return null; const v = Math.max(0, ...it.sets.filter(z => z.done && z.kg).map(z => e1rm(+z.kg, +z.reps || 1))); return v ? [x.date, v] : null; }).filter(Boolean);
    lab = '1RM estimé (kg) — formule d’Epley, par séance';
  } else { // par semaine sur 12 semaines
    const a = monday(new Date()); a.setDate(a.getDate() - 77);
    for (let w = 0; w < 12; w++) { const s0 = new Date(a); s0.setDate(s0.getDate() + w * 7); const s1 = new Date(s0); s1.setDate(s1.getDate() + 7); const W = L.filter(x => { const d = parseD(x.date); return d >= s0 && d < s1; }); pts.push([ymd(s0), sp.dist ? W.reduce((s, x) => s + distKm(x), 0) : W.reduce((s, x) => s + (+x.dur || 0), 0)]); }
    lab = sp.dist ? 'Kilomètres par semaine (12 dernières semaines)' : 'Minutes par semaine (12 dernières semaines)';
  }
  $('#spChartL').textContent = lab; drawLine(c, pts, sp.c, !(k === 'muscu' && chartExo));
}
function drawLine(c, pts, col, bars, zoom) {
  const W = c.width = c.clientWidth * 2, H = c.height = 400, x = c.getContext('2d'), P = 60; x.clearRect(0, 0, W, H);
  if (!pts.length) { x.fillStyle = '#64708a'; x.font = '26px system-ui'; x.textAlign = 'center'; x.fillText('Pas encore assez de données', W / 2, H / 2); return; }
  const lo = zoom ? Math.min(...pts.map(p => p[1])) - 1 : 0, mx0 = Math.max(1, ...pts.map(p => p[1])), mx = zoom ? mx0 + 1 - lo : mx0 * 1.15, n = pts.length, X = i => P + (n === 1 ? (W - P - 20) / 2 : i * (W - P - 20) / (n - 1)), Y = v => H - 40 - (v - lo) / mx * (H - 70);
  x.strokeStyle = 'rgba(255,255,255,.06)'; x.fillStyle = '#64708a'; x.font = '20px system-ui'; x.textAlign = 'right';
  for (let k = 0; k <= 3; k++) { const v = lo + mx * k / 3; x.beginPath(); x.moveTo(P, Y(v)); x.lineTo(W - 10, Y(v)); x.stroke(); x.fillText(v >= 100 ? Math.round(v) : v.toFixed(1), P - 8, Y(v) + 7); }
  x.textAlign = 'center'; pts.forEach((p, i) => { if (n <= 8 || i % Math.ceil(n / 6) === 0) x.fillText(parseD(p[0]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), X(i), H - 10); });
  if (bars) { const bw = Math.min(46, (W - P) / n * .6); pts.forEach((p, i) => { x.fillStyle = col; x.globalAlpha = p[0] >= ymd(monday(new Date())) ? 1 : .55; roundRect(x, X(i) - bw / 2, Y(p[1]), bw, Math.max(4, H - 40 - Y(p[1])), 8); x.fill(); }); x.globalAlpha = 1; return; }
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, col + '66'); g.addColorStop(1, col + '00');
  x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(i), Y(p[1])) : x.moveTo(X(i), Y(p[1]))); x.lineTo(X(n - 1), H - 40); x.lineTo(X(0), H - 40); x.fillStyle = g; x.fill();
  x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(i), Y(p[1])) : x.moveTo(X(i), Y(p[1]))); x.strokeStyle = col; x.lineWidth = 5; x.stroke();
  pts.forEach((p, i) => { x.beginPath(); x.arc(X(i), Y(p[1]), 7, 0, 7); x.fillStyle = col; x.fill(); });
}

// ---- Bibliothèque de mouvements
function libView(k) {
  if (SPORTS[k].kind === 'cardio' && !LX.q) { LX.mode = 'tree'; LX.path = ['type', 'c_sport']; }
  return libExplorer('view');
}
const lvl = n => `<span class="lvl" title="Niveau ${n}/3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
function openMv(id, fromLive) {
  const m = mvById(id); if (!m) return;
  const zc = k => (m.pk || []).includes(k) ? '#818cf8' : (m.sk || []).includes(k) ? 'rgba(129,140,248,.4)' : null, hasZ = (m.pk || []).length;
  sheet(`${mvImg(m.id, 'big')}${IMG[m.id] && IMG[m.id][1] > 1 ? '<div class="mu tiny" style="text-align:center;margin:-4px 0 8px">Position de départ ↔ position d’arrivée</div>' : ''}
    <div class="mu tiny" style="text-transform:uppercase;letter-spacing:.08em;font-weight:800">${m.cat ? CATN[m.cat] : SPORTS[m.s].nom} · ${esc(m.g)}</div><h2>${esc(m.n)}</h2>${m.en ? `<div class="mu tiny" style="margin-top:-6px">En anglais : ${esc(m.en)}</div>` : ''}${m.own ? `<div class="row" style="gap:8px;margin:6px 0"><span class="pill ok">✍️ Mon exercice</span><button class="btn sm" onclick="myExoForm('${m.id}')">✏️ Modifier</button><button class="btn sm ghost" onclick="myExoDel('${m.id}')">🗑 Supprimer</button></div>` : ''}
    <div class="row" style="flex-wrap:wrap;gap:6px;margin:8px 0"><span class="pill">🧰 ${esc(m.mat)}</span><span class="pill">Niveau ${lvl(m.niv)}</span>${m.dose ? `<span class="pill ok">⏱ ${esc(m.dose)}</span>` : ''}</div>
    ${hasZ ? `<div class="mzbox">${bodyPair(zc)}</div><div class="mu small" style="text-align:center;margin-top:-4px"><b style="color:#a5b4fc">■</b> ${(m.pk || []).map(k => ZN[k]).join(', ')}${(m.sk || []).length ? ` &nbsp;<b style="color:rgba(129,140,248,.5)">■</b> ${m.sk.map(k => ZN[k]).join(', ')}` : ''}</div>` : `<div class="pill" style="margin-bottom:6px">💪 ${esc(m.mu)}</div>`}
    <h3 class="sec" style="margin-top:14px">Exécution${m.ext ? ' <span class="mu tiny" style="text-transform:none;letter-spacing:0">(consignes d’origine en anglais)</span>' : ''}</h3><ol class="how">${m.how.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    ${m.ext ? `<a class="btn sm w" style="text-decoration:none" target="_blank" rel="noopener" href="${trUrl(m.how.join(' '))}">🌐 Traduire les consignes en français</a>` : ''}
    ${(() => { const r = S.health && S.health.done && mvRisk(m.id); return r ? `<div class="tip" style="border-color:rgba(244,63,94,.5);margin-top:10px">🛡️ ${r.lvl >= 3 ? 'À éviter' : 'Prudence'} : ${esc(r.why)}.</div>` : ''; })()}
    ${m.err && m.err.length ? `<h3 class="sec">Erreurs fréquentes</h3><ul class="err">${m.err.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${m.tip ? `<div class="tip">💡 ${esc(m.tip)}</div>` : ''}
    ${mvProgressHtml(m.id)}${mvExtraHtml(m.id)}
    <a class="btn w" style="margin-top:14px;text-decoration:none" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent((m.en || m.n) + (m.en ? ' exercise form' : ' technique exécution'))}">${ic('play')}Voir des vidéos de démonstration</a>
    ${fromLive ? '' : `<button class="btn pri w" style="margin-top:8px" onclick="closeSheet();quickStart('${m.s}','${m.id}')">${ic('plus')}Faire une séance avec ce mouvement</button>`}`);
  setTimeout(mvChartDraw, 60);
}

// ---- Séances types
function tplView(k, tpl) {
  return `<button class="btn w" onclick="startLive({sport:'${k}',nom:'Nouvelle séance type',items:${SPORTS[k].kind === 'cardio' ? 'null' : '[]'},blocks:${SPORTS[k].kind === 'cardio' ? "[{t:'Échauffement',d:'10 min'},{t:'Corps de séance',d:''},{t:'Retour au calme',d:'5 min'}]" : 'null'}},{tplMode:true})">${ic('plus')}Créer une séance type</button>
    <p class="mu small" style="margin:10px 4px">Astuce : après chaque séance, cochez « Enregistrer comme séance type » pour la refaire en un geste.</p>
    ${tpl.length ? tpl.map(t => `<div class="li" style="cursor:default"><span class="em">${SPORTS[t.sport].ic}</span><span class="t"><b>${esc(t.nom)}</b><small>${esc(sessDesc(t))}</small></span>
      <button class="btn sm ghost" onclick="tplEdit('${t.id}')" aria-label="Modifier">✏️</button><button class="btn sm" onclick="shareTpl('${t.id}')" aria-label="Partager">🔗</button><button class="btn sm pri" onclick="startTpl('${t.id}')">${ic('play')}</button><button class="btn sm" onclick="if(confirm('Supprimer la séance type ?')){S.templates=S.templates.filter(x=>x.id!=='${t.id}');save();render()}">${ic('trash')}</button></div>`).join('') : '<div class="card empty"><div class="e">💾</div>Aucune séance type pour l’instant.</div>'}`;
}
function startTpl(id) { const t = S.templates.find(x => x.id === id); if (t) startLive(JSON.parse(JSON.stringify(t)), { src: { type: 'tpl', id } }); }
function saveAsTemplate(id) {
  const s = S.sessions.find(x => x.id === id); const nom = prompt('Nom de la séance type :', s.nom || SPORTS[s.sport].nom); if (!nom) return;
  S.templates.push(toTemplate(s, nom)); save(); toast('Séance type enregistrée 💾'); closeSheet();
}
function toTemplate(s, nom) {
  return { id: uid(), sport: s.sport, nom, items: s.items ? s.items.map(it => ({ mv: it.mv, n: it.n, rest: it.rest || 90, ...(it.ss ? { ss: true } : {}), ...(it.rv ? { rv: 1 } : {}), sets: it.sets.map(z => ({ reps: z.reps, kg: z.kg, sec: z.sec, ...(it.rv && z.r != null ? { r: z.r } : {}) })) })) : null, blocks: s.blocks ? s.blocks.map(b => ({ t: b.t, d: b.d })) : null, dist: s.dist || null };
}
function tplEdit(id) { const t = S.templates.find(x => x.id === id); if (!t) return; if (t.bike) return bkBuilder(id); startLive(t, { tplMode: true }); if (L) { L.editId = id; livePersist(); } }
function replay(id) { const s = S.sessions.find(x => x.id === id); closeSheet(); startLive(toTemplate(s, s.nom || SPORTS[s.sport].nom)); }

// ===================== + : DÉMARRER / ENREGISTRER =====================
function startPicker(k) {
  if (!k) return sheet(`<h2>Quel sport ?</h2><div class="sports" style="margin-top:12px">${Object.keys(SPORTS).map(s => `<button class="sp" style="--c:${SPORTS[s].c}" onclick="startPicker('${s}')"><span class="e">${SPORTS[s].ic}</span><b>${SPORTS[s].nom}</b></button>`).join('')}</div>`);
  const tpl = S.templates.filter(t => t.sport === k), sp = SPORTS[k];
  const ready = READY = PROGRAMS.flatMap(p => (p.seances || []).filter(s => s.sport === k).map(s => ({ s, p })));
  sheet(`<h2>${sp.ic} ${sp.nom}</h2>
    <button class="li" onclick="closeSheet();startLive({sport:'${k}',nom:'${esc(sp.nom)}',items:${sp.kind === 'cardio' ? 'null' : '[]'},blocks:${sp.kind === 'cardio' ? '[]' : 'null'}})"><span class="em">✨</span><span class="t"><b>Séance libre</b><small>${sp.kind === 'cardio' ? 'Chrono puis distance' : 'Ajoutez vos exercices au fur et à mesure'}</small></span>${ic('right')}</button>
    ${sp.sub ? `<h3 class="sec">Discipline</h3><div class="chips">${sp.sub.map(n => `<button class="chip" onclick="closeSheet();startLive({sport:'${k}',nom:'${esc(n)}',items:null,blocks:[]})">${esc(n)}</button>`).join('')}</div>` : ''}
    ${tpl.length ? `<h3 class="sec">Mes séances types</h3>${tpl.map(t => `<button class="li" onclick="closeSheet();startTpl('${t.id}')"><span class="em">💾</span><span class="t"><b>${esc(t.nom)}</b><small>${esc(sessDesc(t))}</small></span>${ic('play')}</button>`).join('')}` : ''}
    ${ready.length ? `<h3 class="sec">Séances prêtes</h3>${ready.slice(0, 8).map(({ s, p }, i) => `<button class="li" onclick="closeSheet();startReady(${i})"><span class="em">${p.ic}</span><span class="t"><b>${esc(s.nom)}</b><small>${esc(p.nom)}</small></span>${ic('play')}</button>`).join('')}` : ''}`);
}
let READY = [];
function startReady(i) { const r = READY[i]; if (r) startLive(personalize(JSON.parse(JSON.stringify(r.s)))); }
function quickStart(sport, mv) { startLive({ sport, nom: mvById(mv).n, items: SPORTS[sport].kind === 'cardio' ? null : [newItem(mv)], blocks: SPORTS[sport].kind === 'cardio' ? [{ t: mvById(mv).n, d: mvById(mv).dose || '' }] : null }); }
function newItem(mv) { const it = newItem0(mv); if (L && !L.tplMode) applySuggestions([it]); return it; }
function newItem0(mv) {
  const m = mvById(mv), rx = prescribe(mv), last = lastPerf(mv);
  if (last) {
    const L0 = last.sets.filter(z => z.w !== 'E'), ref = L0.at(-1) || last.sets.at(-1), n = rx ? Math.max(rx.sets, 1) : L0.length || 3;
    const it = { mv, rest: rx ? rx.rest : 90, sets: [...Array(n)].map((_, k) => { const z = L0[k] || ref; return { reps: z.reps, kg: z.kg, sec: z.sec }; }) };
    if (rx) { it.rx = `🎯 Conseillé : ${rx.sets} séries${rx.sec != null ? '' : ', charge de votre dernière séance (l’appli la fait progresser)'}, repos ${restTxt(rx.rest)} pour votre objectif.`; it.rx0 = rx.rest; } return it;
  }
  if (!rx) return { mv, rest: 90, sets: [1, 2, 3].map(() => ({ reps: 10, kg: '' })) };
  return { mv, rest: rx.rest, rx: '🎯 Conseillé pour vous : ' + rx.why, rx0: rx.rest, sets: [...Array(rx.sets)].map(() => rx.sec != null ? { sec: rx.sec } : { reps: rx.reps, kg: rx.kg === '' ? '' : rx.kg }) };
}
function lastPerf(mv) { for (const s of [...S.sessions].sort((a, b) => b.date.localeCompare(a.date))) { const it = (s.items || []).find(i => i.mv === mv && i.sets.some(z => z.done)); if (it) return { date: s.date, sets: it.sets.filter(z => z.done) }; } return null; }

// ---- formulaire d'enregistrement rapide
function logForm(k, date) {
  const sports = Object.keys(SPORTS), sp = k || (practiced()[0] || 'course');
  sheet(`<h2>Enregistrer une séance</h2><label class="f">Sport<select class="in" id="lfS" onchange="lfFields()">${sports.map(s => `<option value="${s}" ${s === sp ? 'selected' : ''}>${SPORTS[s].ic} ${SPORTS[s].nom}</option>`).join('')}</select></label>
    <div class="grid2"><label class="f">Date<input class="in" type="date" id="lfD" max="${today()}" value="${date || today()}"></label><label class="f">Durée (min)<input class="in" type="number" inputmode="numeric" id="lfT" placeholder="45"></label></div>
    <div id="lfX"></div><label class="f">Nom (facultatif)<input class="in" id="lfN" placeholder="Ex. : Sortie du dimanche"></label>
    <label class="f">Ressenti de l'effort : <b id="lfRv">6</b>/10<input type="range" min="1" max="10" value="6" id="lfR" oninput="$('#lfRv').textContent=this.value"></label>
    <label class="f">Notes<textarea class="in" id="lfNo" placeholder="Météo, sensations, douleurs…"></textarea></label>
    <button class="btn pri w" style="margin-top:14px" onclick="lfSave()">${ic('check')}Enregistrer</button>
    <p class="mu tiny" style="text-align:center;margin-top:8px">Pour la musculation, utilisez plutôt « Démarrer » : séries, charges et repos sont suivis.</p>`);
  lfFields();
}
function lfFields() {
  const sp = SPORTS[$('#lfS').value];
  const subs = sp.sub ? `<div class="chips" style="margin:4px 0 6px">${sp.sub.map(n => `<button type="button" class="chip" onclick="$('#lfN').value='${esc(n)}';document.querySelectorAll('#lfX .chip').forEach(c=>c.classList.toggle('on',c===this))">${esc(n)}</button>`).join('')}</div>` : '';
  $('#lfX').innerHTML = subs + ($('#lfS').value === 'ergo' ? '<label class="f">Temps exact (min:s) — pour vos records<input class="in" id="lfSec" inputmode="decimal" placeholder="7:45"></label>' : '') + (sp.dist ? `<div class="grid2"><label class="f">Distance (${sp.dist})<input class="in" type="number" step="${sp.dist === 'm' ? 25 : 0.01}" inputmode="decimal" id="lfDi" placeholder="${sp.dist === 'm' ? 1500 : 10}"></label>${sp.deniv ? '<label class="f">Dénivelé + (m)<input class="in" type="number" inputmode="numeric" id="lfDe" placeholder="0"></label>' : '<span></span>'}</div>` : '');
}
function lfSave() {
  const n = v => +String(v || '').replace(',', '.') || 0, sport = $('#lfS').value, dur = Math.round(n($('#lfT').value)), dist = $('#lfDi') ? n($('#lfDi').value) : 0, dt = $('#lfD').value || today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dt) || dt > today() || dt < '2000-01-01') return toast('Date invalide (pas dans le futur)');
  if (dur < 0 || dur > 900) return toast('Durée entre 1 et 900 min');
  if (dist < 0 || dist > (SPORTS[sport].dist === 'm' ? 100000 : 1000)) return toast('Distance invalide');
  if (!dur && !dist && !($('#lfSec') && $('#lfSec').value)) return toast('Indiquez au moins une durée ou une distance');
  const s = { id: uid(), date: dt, sport, nom: $('#lfN').value.trim() || SPORTS[sport].nom, dur, rpe: +$('#lfR').value, notes: $('#lfNo').value.trim() };
  if (dist) s.dist = dist; if ($('#lfDe') && +$('#lfDe').value) s.deniv = +$('#lfDe').value;
  const ex = $('#lfSec') && ivParse($('#lfSec').value, 'course'); if (ex) { s.sec = ex; if (!dur) s.dur = Math.max(1, Math.round(ex / 60)); }
  addSession(s); closeSheet();
}
function addSession(s) {
  penTag(s); S.sessions.push(s); if (!S.profile.sports.includes(s.sport)) S.profile.sports.push(s.sport);
  save(); syncSoon(true); socSoon(true); coachShare(); render(); aiDebriefSoon(s); toast(`✅ Séance enregistrée${streak() > 1 ? ` · série de ${streak()} jours 🔥` : ''}`); checkBadges(); checkRank();
}

// ===================== PROGRESSION AUTOMATIQUE =====================
// Double progression : toutes les séries réussies la dernière fois -> on augmente ; 2 échecs de suite -> on allège de 10 %.
const BIG = ['squat', 'sdt', 'sdtr', 'presse', 'hipthrust', 'fentes'];
const r25 = v => Math.round(v / 2.5) * 2.5;
function mvHistory(mv, n = 3) {
  const out = [];
  for (const s of [...S.sessions].sort((a, b) => b.date.localeCompare(a.date))) { const it = (s.items || []).find(i => i.mv === mv && i.sets.some(z => z.done)); if (it) { out.push({ s, it }); if (out.length >= n) break; } }
  return out;
}
function success(h) {
  const it = h.it, tg = it.target || Math.max(...it.sets.map(z => +z.reps || 0));
  if (it.sets.some(z => z.sec != null)) return it.sets.every(z => z.done);
  return it.sets.every(z => z.done && (+z.reps || 0) >= tg) && !(h.s.rpe >= 10);
}
// Échelle de progression : au plafond sur toutes les séries -> proposer la variante plus dure
function ladderOf(mv) { const c = LADDERS.find(c => c.includes(mv)); if (!c) return null; const i = c.indexOf(mv); return { next: c[i + 1] || null, prev: c[i - 1] || null, cap: LADDER_CAP[mv] || 15 }; }
function ladderUp(mv, done) {
  const l = ladderOf(mv); if (!l || !l.next || !done.length) return null;
  const v = done.map(z => z.sec != null ? +z.sec || 0 : +z.reps || 0);
  if (done.length < 2 || Math.min(...v) < l.cap) return null;
  return { next: l.next, why: `⤴ ${done.length} séries à ${l.cap}${done[0].sec != null ? ' s' : ''} ou plus : passez à « ${mvById(l.next).n} »`, up: 1 };
}
function switchMv(i, to) {
  const it = L.items[i], m = mvById(to), l = ladderOf(to), timed = it.sets.some(z => z.sec != null);
  const start = timed ? 20 : Math.max(4, Math.round((l ? l.cap : 12) * .5));
  it.mv = to; delete it.n; it.sug = { why: `Nouvelle variante : ${m.n}. Repartez à ${start}${timed ? ' s' : ' répétitions'} et remontez.`, up: 1 };
  it.sets.forEach(z => { if (timed) z.sec = start; else z.reps = start; }); it.target = timed ? 0 : start; renderLive(); toast('⤴ ' + m.n);
}
// total de répétitions (ou secondes) validées, comparé à la dernière fois
function itTotal(sets) { return sets.filter(z => z.done !== false).reduce((a, z) => a + (z.sec != null ? +z.sec || 0 : +z.reps || 0), 0); }
function totalsHtml(items) {
  const rows = items.filter(it => !it.sets.some(z => +z.kg)).map(it => { const done = it.sets.filter(z => z.done); if (!done.length) return ''; const t = itTotal(done), lp = lastPerf(it.mv), p = lp ? itTotal(lp.sets) : null, u = done[0].sec != null ? ' s' : ''; return `<span class="chip" style="margin:3px 4px 0 0">${esc(mvName(it))} : <b>${t}${u}</b>${p != null ? ` <span style="color:${t >= p ? 'var(--ac2)' : '#fb7185'}">${t >= p ? '+' : ''}${t - p}</span>` : ''}</span>`; }).filter(Boolean);
  return rows.length ? `<div style="margin-top:8px"><div class="mu tiny">Total par exercice (vs dernière fois)</div><div style="display:flex;flex-wrap:wrap">${rows.join('')}</div></div>` : '';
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
function roundStep(mv, v) {
  const e = loadEq(mv, v); v = Math.max(0, +v || 0);
  if (e === 'kb') return Math.max(4, Math.round(v / 2) * 2);
  if (e === 'db') return v < 10 ? Math.max(1, Math.round(v)) : Math.round(v / 2) * 2;
  return r25(v);
}
// haut de la fourchette pour la double progression (on ajoute des répétitions, puis des kilos)
const repTop = tg => tg + (tg < 8 ? 2 : tg < 12 ? 3 : 4);
// meilleure charge tenue sur au moins tg répétitions ces 6 derniers mois (sert à remonter vite après une baisse ou une pause)
function bestKgAt(mv, tg) {
  let b = 0; S.sessions.forEach(s => { if (daysSince(s.date) > 180) return; (s.items || []).forEach(it => { if (it.mv === mv) it.sets.forEach(z => { if (z.done && z.w !== 'E' && +z.kg && (+z.reps || 0) >= tg) b = Math.max(b, +z.kg); }); }); });
  return b;
}
const kgTxt = v => String(v).replace('.', ',');
function suggest(mv, targetReps, isTimed) {
  const H = mvHistory(mv); if (!H.length) return null;
  const last = H[0].it, done = last.sets.filter(z => z.done && z.w !== 'E'), kg = Math.max(0, ...done.map(z => +z.kg || 0)), gap = daysSince(H[0].s.date);
  // reprise après une pause : on repart plus bas pour les muscles et les tendons, puis on remonte vite
  if (gap >= 21 && done.length) {
    const f = gap >= 90 ? .7 : gap >= 42 ? .8 : .9, pc = Math.round((1 - f) * 100), why = `🔄 Reprise après ${Math.round(gap / 7)} semaines sans cet exercice : −${pc} % pour réhabituer muscles et tendons. On remonte vers votre niveau dès les prochaines séances.`;
    if (isTimed) return { sec: Math.max(10, Math.round(Math.max(...done.map(z => +z.sec || 0)) * f / 5) * 5), why, down: 1 };
    if (!kg) return { reps: Math.max(1, Math.round(Math.max(...done.map(z => +z.reps || 0)) * f)), why, down: 1 };
    return { kg: roundStep(mv, kg * f), why, down: 1 };
  }
  if (isTimed) { const up = ladderUp(mv, done); if (up) return up; const s = Math.max(...done.map(z => +z.sec || 0)); return success(H[0]) ? { sec: s + 5, why: '↑ +5 s : tenu la dernière fois', up: 1 } : { sec: s, why: '= même durée que la dernière fois' }; }
  if (!kg) { const up = ladderUp(mv, done); if (up) return up; const r = Math.max(...done.map(z => +z.reps || 0)); return success(H[0]) ? { reps: r + 1, why: '↑ +1 répétition : séance précédente réussie', up: 1 } : { reps: r, why: '= mêmes répétitions : consolidez' }; }
  const tg = +targetReps || 0, ok = success(H[0]), reps = done.map(z => +z.reps || 0), minR = Math.min(...reps), med = reps.slice().sort((a, b) => a - b)[reps.length >> 1];
  // le nombre de répétitions demandé change (nouvelle phase) : charge recalculée sur le 1RM estimé
  const prevTg = +last.target || med;
  if (tg && Math.abs(prevTg - tg) >= 3) {
    const e1 = Math.max(...done.map(z => e1rm(+z.kg || 0, +z.reps || 0))), nk = roundStep(mv, e1 / (1 + (tg + (ok ? 1 : 2)) / 30));
    return { kg: nk, reps: tg, why: `↻ ${tg} répétitions au lieu de ${prevTg} : charge recalculée sur votre 1RM estimé (${Math.round(e1)} kg) = ${kgTxt(nk)} kg`, up: nk > kg ? 1 : 0, down: nk < kg ? 1 : 0 };
  }
  const step = loadStep(mv, kg);
  if (ok) {
    // retour vers le niveau d’avant (après une pause, une baisse ou une semaine allégée) : on remonte plus vite
    const ref = tg ? bestKgAt(mv, tg) : 0;
    if (ref && kg < ref * .97) { const nk = Math.min(ref, Math.max(roundStep(mv, kg + step), roundStep(mv, kg * 1.05))); return { kg: nk, reps: tg || undefined, why: `↗ Retour vers votre niveau d’avant (${kgTxt(ref)} kg) : +${kgTxt(+(nk - kg).toFixed(2))} kg`, up: 1 }; }
    // double progression quand le saut de charge est gros (petits exercices) ou en séries longues
    const dbl = tg >= 6 && (step / kg > .05 || tg >= 12), top = repTop(tg);
    if (dbl && minR < top) { const r = Math.min(top, minR + 1); return { kg, reps: r, why: `↑ +1 répétition (${r}, objectif ${top}) : à ${top} sur toutes les séries, on ajoutera ${kgTxt(step)} kg`, up: 1 }; }
    const nk = roundStep(mv, kg + step);
    return { kg: nk, reps: dbl ? tg : undefined, why: dbl ? `↑ +${kgTxt(+(nk - kg).toFixed(2))} kg : ${top} répétitions réussies partout, on repart à ${tg}` : `↑ +${kgTxt(+(nk - kg).toFixed(2))} kg : toutes les séries réussies la dernière fois`, up: 1 };
  }
  if (H.length >= 2 && !success(H[1])) return { kg: roundStep(mv, kg * .9), why: `↓ −10 % : 2 séances difficiles d’affilée, on repart plus léger pour regagner ${kgTxt(kg)} kg en 2 à 3 séances`, down: 1 };
  return { kg, why: '= même charge : terminez toutes les séries avant d’augmenter' };
}
// séries d'échauffement pour les exercices lourds
function warmup(mv, kg) {
  if (!kg || kg < 30 || !['dc', 'squat', 'sdt', 'dm', 'rowb', 'presse', 'hipthrust', 'sdtr', 'dih'].includes(mv)) return '';
  const bar = 20, w = [[.4, 8], [.6, 5], [.8, 3]].map(([p, r]) => `${r} × ${String(Math.max(bar, r25(kg * p))).replace('.', ',')} kg`).filter((v, i, A) => A.indexOf(v) === i);
  return `Échauffement conseillé : ${['10 × barre (20 kg)', ...w].join(' · ')}`;
}
function applySuggestions(items) {
  if (L && L.tplMode) return items;
  items.forEach(it => {
    if (it.pyr || it.test) return;
    const timed = it.sets.some(z => z.sec != null), tg = it.target || (timed ? 0 : Math.max(...it.sets.map(z => +z.reps || 0)));
    it.target = tg || it.target; const sg = suggest(it.mv, tg, timed); if (!sg) return; it.sug = sg;
    it.sets.forEach(z => { if (z.w === 'E') return; if (sg.kg != null) z.kg = sg.kg; if (sg.sec != null && z.sec != null) z.sec = sg.sec; if (sg.reps != null && !timed) z.reps = sg.kg != null ? sg.reps : Math.max(+z.reps || 0, sg.reps); });
  });
  return items;
}

// ===================== OBJECTIFS : maximum actuel et adaptation =====================
function maxFor(mv) {
  const T0 = S.tests.at(-1), R = T0 ? T0.res : {}, lim = new Date(Date.now() - 60 * 864e5);
  let best = mv === 'pompe' ? (R.pompes || 0) : mv === 'tractions' ? (R.tractions || 0) : 0;
  const fam = mv === 'tractions' ? ['tractions', 'tracsup', 'tracneutre', 'traclarge'] : [mv];
  S.sessions.forEach(s => { if (parseD(s.date) < lim) return; (s.items || []).forEach(it => { if (fam.includes(it.mv)) it.sets.forEach(z => { if (z.done && !+z.kg && z.w !== 'E') best = Math.max(best, +z.reps || 0); }); }); });
  return best || (mv === 'pompe' ? 10 : mv === 'tractions' ? 0 : 10);
}
function objAdjust(s) {
  if (!s.items || !s.items.some(it => it.of)) return s;
  s.items = s.items.filter(it => { if (!it.ifMax) return true; const m = maxFor(it.of); return m >= it.ifMax[0] && m <= it.ifMax[1]; });
  s.items.forEach(it => {
    if (!it.of) return; const m = Math.max(1, maxFor(it.of));
    if (it.pyr) { it.pyrReps = it.pyr.map(p => Math.max(1, Math.round(m * p))); it.sets = it.pyrReps.length; it.reps = Math.max(...it.pyrReps); }
    else if (it.pct) it.reps = Math.max(1, Math.round(m * it.pct));
    else if (it.test) it.reps = m + 1;
  });
  return s;
}

// ===================== PRÉPARATION DE LA SÉANCE (repos avant de commencer) =====================
let PREP = null;
const restTxt = s => s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ' ' + pad(s % 60) : ''}` : s + ' s';
const nS = it => typeof it.sets === 'number' ? it.sets : (it.sets || []).length, rS = it => typeof it.sets === 'number' ? it.reps : ((it.sets || [])[0] || {}).reps || 10, sS = it => typeof it.sets === 'number' ? it.sec : ((it.sets || [])[0] || {}).sec;
function itPlan(it) { return (sS(it) ? `${nS(it)} × ${sS(it)} s` : it.pyrReps ? `Pyramide ${it.pyrReps.join('-')}` : it.test ? 'Maximum' : `${nS(it)} × ${rS(it)}${it.amrap ? '+' : ''}`) + (it.rm ? ` · ${Math.round(it.rm * 100)} %` : '') + (it.rir != null ? ` · RIR ${it.rir}` : ''); }
function estDur(items) { return Math.round(items.reduce((a, it) => a + (it.rv && Array.isArray(it.sets) ? it.sets.reduce((b, z, j) => b + (+z.sec || (+z.reps || 10) * 3.2) + setRest(it, j), 0) : nS(it) * ((sS(it) || (it.pyrReps ? rS(it) * .8 : rS(it) || 10) * 3.2) + (it.rest || 0))), 0) / 60); }
function prepSheet(sess, opt) {
  PREP = { sess, opt };
  const its = sess.items;
  sheet(`<h2>⏱ Avant de commencer</h2><p class="mu small">Réglez le repos de chaque exercice. Durée estimée (échauffement compris) : <b id="prepDur" style="color:var(--tx)">${realDur(its)} min</b>.</p>
    <h3 class="sec">Repos pour tous les exercices</h3><div class="chips">${[30, 45, 60, 90, 120, 180].map(v => `<button class="chip" onclick="PREP.sess.items.forEach(i=>{if(i.rest)i.rest=${v}});prepSheet(PREP.sess,PREP.opt)">${restTxt(v)}</button>`).join('')}</div>
    <h3 class="sec">Exercice par exercice</h3>
    ${its.map((it, i) => `<div class="prow"><div style="flex:1;min-width:0"><b>${esc(mvName(it))}</b><div class="mu tiny">${esc(itPlan(it))}${it.tempo ? ' · ' + tempoLabel(it.tempo) : ''}${it.iso ? ' · 🧱 isométrie lourde' : ''}</div></div>
      ${it.rv ? '<span class="mu small">réglé par série</span>' : `<div class="stepper"><button onclick="prepRest(${i},-15)">−</button><span id="pr${i}">${restTxt(it.rest || 0)}</span><button onclick="prepRest(${i},15)">+</button></div>`}</div>`).join('')}
    <h3 class="sec">Exercices chronométrés (gainage, tenues…)</h3>
    <div class="chips">${[0, 5, 10].map(v => `<button class="chip ${(S.prepSec ?? 5) === v ? 'on' : ''}" onclick="S.prepSec=${v};save();prepSheet(PREP.sess,PREP.opt)">${v ? v + ' s pour se placer' : 'Départ immédiat'}</button>`).join('')}</div>
    <label class="row" style="margin-top:14px;gap:10px"><input type="checkbox" style="width:20px;height:20px;accent-color:var(--ac)" ${S.prepSheet === false ? '' : 'checked'} onchange="S.prepSheet=this.checked;save()"> <span class="small">Afficher cet écran avant chaque séance</span></label>
    <button class="btn pri w" style="margin-top:14px" onclick="startLive(PREP.sess,Object.assign({},PREP.opt,{skipPrep:true}))">${ic('play')}C’est parti</button>`);
}
function prepRest(i, d) { const it = PREP.sess.items[i]; it.rest = clamp((it.rest || 0) + d, 0, 600); $('#pr' + i).textContent = restTxt(it.rest); $('#prepDur').textContent = realDur(PREP.sess.items) + ' min'; }
function rvToggle(i) { const it = L.items[i]; it.rv = it.rv ? 0 : 1; if (it.rv) it.sets.forEach(z => { if (z.r == null) z.r = +it.rest || 0; }); else { const v = it.sets.map(z => +z.r).filter(x => x >= 0); if (v.length) it.rest = v[0]; } renderLive(); }
function setRestAdj(i, j, d) { const it = L.items[i], z = it.sets[j]; z.r = clamp(setRest(it, j) + d, 0, 600); const e = $('#sr' + i + '_' + j); if (e) e.textContent = restTxt(z.r); livePersist(); }
function liveRest(i, d) { const it = L.items[i]; it.rest = clamp((it.rest || 0) + d, 0, 600); const e = $('#lr' + i); if (e) e.textContent = restTxt(it.rest); }
const SET_TYPES = { '': ['', 'Série de travail'], E: ['É', 'Échauffement (non comptée dans les stats)'], D: ['D', 'Dégressive (drop set)'], F: ['É!', 'Jusqu’à l’échec'] };
function cycleSetType(i, j) { const z = L.items[i].sets[j], o = ['', 'E', 'D', 'F']; z.w = o[(o.indexOf(z.w || '') + 1) % o.length]; toast(SET_TYPES[z.w][1], 1500); renderLive(); }

// ===================== STATISTIQUES DE FIN DE SÉANCE =====================
const MUSC = [['Pectoraux', /pector/i], ['Dos', /dorsal|dos\b|du dos|rhombo|grand rond|épaisseur|milieu du dos/i], ['Trapèzes', /trapèze/i], ['Épaules', /épaule|deltoï/i], ['Biceps', /biceps|brachial/i], ['Triceps', /triceps/i], ['Avant-bras', /avant-bras|fléchisseurs|extenseurs|prise/i],
  ['Quadriceps', /quadriceps|cuisses/i], ['Ischios', /ischio/i], ['Fessiers', /fessier/i], ['Mollets', /mollet|soléaire/i], ['Abdos', /abdo|grand droit|oblique|gainage|transverse/i], ['Lombaires', /lombaire/i], ['Adducteurs', /adducteur/i]];
function musclesOf(mv) {
  const m = mvById(mv); if (!m || !m.mu) return [];
  const hits = MUSC.map(([g, re]) => { const x = m.mu.search(re); return x >= 0 ? [g, x] : null; }).filter(Boolean).sort((a, b) => a[1] - b[1]);
  return hits.map(([g], k) => [g, k === 0 ? 1 : .5]);
}
const PUSH = ['Pectoraux', 'Épaules', 'Triceps'], PULL = ['Dos', 'Biceps', 'Trapèzes'];
function workSec(z) { return z.sec != null ? +z.sec || 0 : 6 + (+z.reps || 0) * (+z.kg ? 3.5 : 2.8); }
function prevItems(mv, s) { const before = S.sessions.filter(x => x !== s && x.id !== s.id && (x.date < s.date || (x.date === s.date && (x.ts || 0) < (s.ts || Date.now())))).sort((a, b) => b.date.localeCompare(a.date)); for (const x of before) { const it = (x.items || []).find(i => i.mv === mv && i.sets.some(z => z.done)); if (it) return it.sets.filter(z => z.done && z.w !== 'E'); } return null; }
function allBefore(mv, s) { const out = []; S.sessions.forEach(x => { if (x === s || x.id === s.id) return; (x.items || []).forEach(it => { if (it.mv === mv) it.sets.forEach(z => { if (z.done && z.w !== 'E') out.push(z); }); }); }); return out; }
function sessStats(s) {
  const items = (s.items || []).filter(it => it.sets.some(z => z.done)), W = [], st = { items: [], prs: [], musc: {}, effect: { Force: 0, Hypertrophie: 0, Endurance: 0, Isométrie: 0 } };
  let planned = 0, done = 0;
  (s.items || []).forEach(it => it.sets.forEach(z => { if (z.w !== 'E') { planned++; if (z.done) done++; } }));
  items.forEach(it => {
    const sets = it.sets.filter(z => z.done && z.w !== 'E'), kgs = sets.some(z => +z.kg), timed = sets.some(z => z.sec != null);
    const vol = sets.reduce((a, z) => a + (+z.reps || 0) * (+z.kg || 0), 0), reps = sets.reduce((a, z) => a + (timed ? 0 : +z.reps || 0), 0), secs = sets.reduce((a, z) => a + (+z.sec || 0), 0);
    const best = kgs ? sets.reduce((b, z) => Math.max(b, e1rm(+z.kg || 0, +z.reps || 0)), 0) : sets.reduce((b, z) => Math.max(b, timed ? +z.sec || 0 : +z.reps || 0), 0);
    const prev = prevItems(it.mv, s), pv = prev ? (kgs ? prev.reduce((a, z) => a + (+z.reps || 0) * (+z.kg || 0), 0) : prev.reduce((a, z) => a + (timed ? +z.sec || 0 : +z.reps || 0), 0)) : null;
    const cur = kgs ? vol : timed ? secs : reps;
    // records (comparés à tout l’historique précédent)
    const hist = allBefore(it.mv, s);
    if (hist.length) {
      if (kgs) { const hb = hist.reduce((b, z) => Math.max(b, +z.kg ? e1rm(+z.kg, +z.reps || 0) : 0), 0); if (best > hb + .01 && hb) st.prs.push(`${mvName(it)} : 1RM estimé ${Math.round(best)} kg (+${Math.round(best - hb)} kg)`); }
      else { const hb = hist.reduce((b, z) => Math.max(b, timed ? +z.sec || 0 : (!+z.kg ? +z.reps || 0 : 0)), 0); if (best > hb && hb) st.prs.push(`${mvName(it)} : ${best}${timed ? ' s' : ' répétitions'} en une série (avant : ${hb})`); }
      if (pv && cur > pv * 1.0001 && sets.length) { const hv = Math.max(...S.sessions.filter(x => x.id !== s.id && x !== s).map(x => { const i2 = (x.items || []).find(i => i.mv === it.mv); return i2 ? i2.sets.filter(z => z.done && z.w !== 'E').reduce((a, z) => a + (kgs ? (+z.reps || 0) * (+z.kg || 0) : timed ? +z.sec || 0 : +z.reps || 0), 0) : 0; })); if (cur > hv && hv) st.prs.push(`${mvName(it)} : ${kgs ? 'volume' : timed ? 'temps total' : 'total de répétitions'} record (${kgs ? Math.round(cur) + ' kg' : cur + (timed ? ' s' : '')})`); }
    }
    st.items.push({ n: mvName(it), mv: it.mv, sets: sets.length, vol, reps, secs, best, kgs, timed, delta: pv ? Math.round((cur - pv) / pv * 100) : null });
    sets.forEach(z => {
      musclesOf(it.mv).forEach(([g, w]) => st.musc[g] = (st.musc[g] || 0) + w);
      if (timed) st.effect.Isométrie++; else { const r = +z.reps || 0; if (r <= 5 && +z.kg) st.effect.Force++; else if (r <= 15) st.effect.Hypertrophie++; else st.effect.Endurance++; }
      W.push({ z, it, t: z.t || 0 });
    });
  });
  const ws = W.filter(x => x.t).sort((a, b) => a.t - b.t);
  st.sets = W.length; st.reps = st.items.reduce((a, x) => a + x.reps, 0); st.vol = st.items.reduce((a, x) => a + x.vol, 0); st.secs = st.items.reduce((a, x) => a + x.secs, 0);
  st.dur = (+s.dur || 0) * 60 || (ws.length > 1 ? (ws.at(-1).t - ws[0].t) / 1000 + workSec(ws[0].z) : 0);
  st.active = W.reduce((a, x) => a + workSec(x.z), 0); if (st.dur) st.active = Math.min(st.active, st.dur); st.restT = Math.max(0, st.dur - st.active); st.density = st.dur ? Math.round(st.active / st.dur * 100) : null;
  const ratios = []; for (let k = 1; k < ws.length; k++) { const gap = (ws[k].t - ws[k - 1].t) / 1000 - workSec(ws[k].z), pl = ws[k - 1].it.rest || 0; if (pl >= 15 && gap > 0 && gap < 900) ratios.push(gap / pl); }
  st.restRatio = ratios.length >= 2 ? ratios.reduce((a, b) => a + b, 0) / ratios.length : null;
  st.restPlanned = ratios.length ? Math.round(ws.slice(0, -1).reduce((a, x) => a + (x.it.rest || 0), 0) / (ws.length - 1)) : null;
  st.completion = planned ? done / planned : 1; st.fail = W.filter(x => x.z.w === 'F').length;
  st.load = Math.round((+s.dur || st.dur / 60) * (+s.rpe || 7));
  st.recovery = clamp(Math.round(8 + st.load / 12 + st.fail * 1.5 + (st.effect.Force ? 4 : 0)), 8, 72);
  const deltas = st.items.filter(x => x.delta != null).map(x => x.delta), prog = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : null; st.prog = prog;
  const rpe = +s.rpe || 7;
  st.score = Math.round(35 * Math.min(1, st.completion) + (prog == null ? 15 : prog >= 0 ? Math.min(25, 18 + prog) : Math.max(5, 18 + prog)) + (st.restRatio == null ? 14 : Math.max(4, 20 - Math.abs(st.restRatio - 1) * 25)) + (rpe >= 6 && rpe <= 9 ? 20 : rpe === 10 ? 14 : 10));
  st.score = clamp(st.score, 0, 100);
  st.label = st.score >= 85 ? 'Excellente séance' : st.score >= 70 ? 'Très bonne séance' : st.score >= 55 ? 'Séance solide' : 'Séance partielle';
  st.timeline = W.map(x => ({ v: x.z.sec != null ? +x.z.sec || 0 : +x.z.kg ? (+x.z.reps || 0) * (+x.z.kg || 0) : +x.z.reps || 0, k: x.z.sec != null ? 's' : +x.z.kg ? 'kg' : 'r', n: mvName(x.it), w: x.z.w || '' }));
  st.tips = sessTips(s, st);
  return st;
}
function weekMuscles(s) {
  const a = monday(parseD(s.date || today())), out = {};
  S.sessions.concat(S.sessions.includes(s) ? [] : [s]).forEach(x => { if (!x.items || parseD(x.date || today()) < a) return; x.items.forEach(it => it.sets.forEach(z => { if (z.done && z.w !== 'E') musclesOf(it.mv).forEach(([g, w]) => out[g] = (out[g] || 0) + w); })); });
  return out;
}
function sessTips(s, st) {
  const T = [], obj = S.profile.obj, wm = weekMuscles(s);
  if (st.restRatio != null && st.restRatio > 1.4) T.push(`⏱ Tes repos réels ont duré ${Math.round((st.restRatio - 1) * 100)} % de plus que prévu. Le minuteur sonne à la fin : reprendre à l’heure garde la séance dense et plus courte.`);
  else if (st.restRatio != null && st.restRatio < .7 && obj === 'force') T.push('⏱ Tes repos ont été plus courts que prévu. En force, 2 à 3 minutes entre les grosses séries permettent de soulever plus lourd.');
  const push = PUSH.reduce((a, g) => a + (wm[g] || 0), 0), pull = PULL.reduce((a, g) => a + (wm[g] || 0), 0);
  if (push >= 6 && pull < push * .6) T.push(`⚖️ Cette semaine : ${Math.round(push)} séries de poussée pour ${Math.round(pull)} de tirage. Ajoute du tirage (tractions, rowing, tirage horizontal) pour équilibrer et protéger tes épaules.`);
  const low = Object.entries(st.musc).filter(([g, n]) => n >= 2 && (wm[g] || 0) < 8).map(([g]) => g);
  if (obj === 'muscle' && low.length) T.push(`📈 Pour la prise de muscle, vise environ 10 à 20 séries par muscle et par semaine. Encore peu cette semaine : ${low.slice(0, 3).join(', ')}.`);
  const high = Object.entries(wm).filter(([, n]) => n > 22).map(([g]) => g);
  if (high.length) T.push(`🛑 Gros volume cette semaine sur : ${high.join(', ')}. Au-delà d’environ 20 séries, le gain supplémentaire est faible et la fatigue grimpe.`);
  const up = (s.items || []).filter(it => { const d = it.sets.filter(z => z.done && z.w !== 'E'); return d.length && d.length === it.sets.filter(z => z.w !== 'E').length && it.target && d.every(z => (+z.reps || 0) >= it.target) && d.some(z => +z.kg); });
  if (up.length) T.push(`🎯 La prochaine fois, monte la charge sur ${up.slice(0, 2).map(it => mvName(it)).join(' et ')} (+2,5 kg) : toutes les séries ont atteint l’objectif.`);
  if (st.fail > 3) T.push('⚠️ Beaucoup de séries jusqu’à l’échec : s’arrêter 1 à 2 répétitions avant donne presque les mêmes gains avec moins de fatigue.');
  T.push({ muscle: '🍗 Visez environ 1,6 g de protéines par kg de poids par jour, réparties sur 3 à 4 repas, pour construire du muscle.', force: '🏋️ En force : séries de 3 à 6 répétitions, repos 2 à 5 min, et une progression régulière de la charge.', poids: '🥗 Pour perdre du poids, la musculation préserve vos muscles ; le déficit calorique fait le reste. Ajoutez de la marche les jours sans séance.', endurance: '🫀 Le renforcement musculaire améliore l’économie de course et réduit le risque de blessure : gardez 1 à 2 séances par semaine.', forme: '🌱 La régularité compte plus que l’intensité : 2 à 3 séances par semaine suffisent pour progresser durablement.', mobilite: '🧘 Ajoutez quelques minutes d’étirements doux après la séance, quand les muscles sont chauds.' }[obj] || '💧 Pensez à bien vous hydrater et à dormir 7 à 9 h : c’est là que les progrès se construisent.');
  T.push(`😴 Récupération estimée : environ ${st.recovery} h avant de retravailler lourdement les mêmes muscles${st.recovery >= 36 ? ' — une activité légère (marche, mobilité) est idéale demain' : ''}.`);
  return T.slice(0, 5);
}
const nf = n => Math.round(n).toLocaleString('fr-FR');
function ring(score) { const r = 34, c = 2 * Math.PI * r, col = score >= 85 ? '#22c55e' : score >= 70 ? '#4ade80' : score >= 55 ? '#f59e0b' : '#f43f5e'; return `<svg viewBox="0 0 84 84" width="84" height="84"><circle cx="42" cy="42" r="${r}" fill="none" stroke="#1f2a3d" stroke-width="8"/><circle cx="42" cy="42" r="${r}" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c * score / 100} ${c}" transform="rotate(-90 42 42)"/><text x="42" y="47" text-anchor="middle" font-size="22" font-weight="800" fill="#eef2f9">${score}</text></svg>`; }
const COLS = ['#22c55e', '#818cf8', '#f59e0b', '#38bdf8', '#f472b6', '#a3e635', '#fb7185', '#2dd4bf', '#c084fc', '#facc15'];
function statsHtml(s, st) {
  st = st || sessStats(s); if (!st.sets) return '';
  const K = kcalOf(s), names = [...new Set(st.timeline.map(x => x.n))], mxk = {}; st.timeline.forEach(x => mxk[x.n] = Math.max(mxk[x.n] || 1, x.v));
  const bars = st.timeline.map((x, k) => `<span title="${esc(x.n)}" style="height:${Math.max(8, x.v / mxk[x.n] * 100)}%;background:${COLS[names.indexOf(x.n) % COLS.length]};opacity:${x.w === 'E' ? .35 : 1}"></span>`).join('');
  const eff = Object.entries(st.effect).filter(([, v]) => v), effT = eff.reduce((a, [, v]) => a + v, 0);
  const mus = Object.entries(st.musc).sort((a, b) => b[1] - a[1]), mm = mus.length ? mus[0][1] : 1;
  return `<div class="stx">
    <div class="row" style="gap:14px">${ring(st.score)}<div style="flex:1"><b style="font-size:17px">${st.label}</b><div class="mu small">Score de séance /100 · séries faites ${Math.round(st.completion * 100)}\u202f%${st.prog != null ? ` · ${st.prog >= 0 ? '+' : ''}${Math.round(st.prog)} % vs dernière fois` : ''}</div></div></div>
    <div class="grid3" style="margin-top:12px">
      <div class="kpi"><div class="l">Durée</div><div class="v">${st.dur ? hmin(Math.round(st.dur / 60)) : '—'}</div></div>
      <div class="kpi"><div class="l">Temps actif${st.density != null ? ' · ' + st.density + '\u202f%' : ''}</div><div class="v">${hmin(Math.max(1, Math.round(st.active / 60)))}</div></div>
      <div class="kpi"><div class="l">Séries</div><div class="v">${st.sets}</div></div>
      <div class="kpi"><div class="l">${st.vol ? 'Volume' : 'Répétitions'}</div><div class="v">${st.vol ? nf(st.vol) + '<small> kg</small>' : st.reps}</div></div>
      <div class="kpi"><div class="l">${st.vol ? 'Répétitions' : 'Gainage'}</div><div class="v">${st.vol ? st.reps : st.secs ? mmss(st.secs) : '—'}</div></div>
      <div class="kpi"><div class="l">Calories</div><div class="v">${K ? '≈' + K.k : '—'}</div></div></div>
    ${st.prs.length ? `<h3 class="sec">🏅 Records</h3>${st.prs.map(p => `<div class="pr">${esc(p)}</div>`).join('')}` : ''}
    <h3 class="sec">Déroulé des séries <span class="mu tiny" style="text-transform:none;letter-spacing:0">hauteur = effort de la série</span></h3><div class="tl">${bars}</div>
    <div class="row" style="flex-wrap:wrap;gap:6px 12px;margin-top:6px">${names.map((n, k) => `<span class="mu tiny"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${COLS[k % COLS.length]};margin-right:4px"></i>${esc(n)}</span>`).join('')}</div>
    ${eff.length ? `<h3 class="sec">Effet de la séance</h3><div class="effbar">${eff.map(([k, v], i) => `<span style="flex:${v};background:${['#f43f5e', 'var(--ac)', '#38bdf8', '#818cf8'][Object.keys(st.effect).indexOf(k)]}"></span>`).join('')}</div>
      <div class="row" style="flex-wrap:wrap;gap:4px 12px;margin-top:6px">${eff.map(([k, v]) => `<span class="small"><b>${k}</b> <span class="mu">${Math.round(v / effT * 100)} %</span></span>`).join('')}</div>
      <p class="mu tiny" style="margin:4px 0 0">Force : 1–5 reps lourdes · Hypertrophie : 6–15 · Endurance musculaire : 16 et plus.</p>` : ''}
    ${mus.length ? `<h3 class="sec">Muscles travaillés <span class="mu tiny" style="text-transform:none;letter-spacing:0">séries</span></h3>${mus.map(([g, n]) => `<div class="mrow"><span>${g}</span><div class="pbar" style="flex:1"><i style="width:${n / mm * 100}%"></i></div><b>${Math.round(n * 10) / 10}</b></div>`).join('')}` : ''}
    <h3 class="sec">Par exercice</h3>${st.items.map(x => `<div class="mrow" style="align-items:flex-start"><span style="flex:1;min-width:0"><b>${esc(x.n)}</b><div class="mu tiny">${x.sets} séries · ${x.kgs ? nf(x.vol) + ' kg · 1RM ≈ ' + Math.round(x.best) + ' kg' : x.timed ? x.secs + ' s · meilleure ' + x.best + ' s' : x.reps + ' reps · meilleure série ' + x.best}</div></span>${x.delta != null ? `<span class="pill ${x.delta >= 0 ? 'ok' : 'dan'}">${x.delta >= 0 ? '▲' : '▼'} ${Math.abs(x.delta)} %</span>` : '<span class="pill">1re fois</span>'}</div>`).join('')}
    <div class="grid2" style="margin-top:12px">
      <div class="kpi"><div class="l">Repos moyen</div><div class="v" style="font-size:19px">${st.restRatio != null ? restTxt(Math.round(st.restRatio * st.restPlanned / 5) * 5) : '—'}${st.restPlanned ? `<small> prévu ${restTxt(st.restPlanned)}</small>` : ''}</div></div>
      <div class="kpi"><div class="l">Récupération</div><div class="v" style="font-size:19px">≈ ${st.recovery} h<small> charge ${st.load}</small></div></div></div>
    <h3 class="sec">💡 Conseils</h3>${st.tips.map(t => `<div class="tipx">${esc(t)}</div>`).join('')}
  </div>`;
}

// ===================== SÉANCE EN DIRECT =====================
let L = null, liveTick = null, rest = null;
function startLive(sess, opt = {}) {
  if (sess && sess.bike && !(opt || {}).tplMode) return bkGo({ ...sess, src: opt.src || null });
  if (!opt.skipPrep && !opt.tplMode && sess.items && sess.items.length && S.prepSheet !== false) return prepSheet(sess, opt);
  closeSheet();
  const progItems = sess.items && sess.items.some(it => typeof it.sets === 'number');
  L = { sport: sess.sport, nom: sess.nom, items: sess.items && !progItems ? sess.items.map(it => ({ mv: it.mv, n: it.n, rest: it.rest ?? 90, ...(it.ss ? { ss: true } : {}), ...(it.rv ? { rv: 1 } : {}), sets: (it.sets || []).map(z => ({ ...z, done: false })) })) : null,
    blocks: sess.blocks ? sess.blocks.map(b => ({ ...b, done: false })) : null, start: Date.now(), src: opt.src || null, tplMode: !!opt.tplMode, dist: sess.dist || '', gw: sess.gw || null };
  // éléments de programme { mv, sets: nombre, reps|sec }
  if (progItems) L.items = sess.items.map(it => ({ mv: it.mv, rest: it.rest ?? 90, target: it.test ? 0 : it.reps || 0, ...(it.tempo ? { tempo: it.tempo } : {}), ...(it.iso ? { iso: 1 } : {}), ...(it.soin ? { soin: it.soin } : {}), ...(it.pyrReps ? { pyr: 1 } : {}), ...(it.test ? { test: 1 } : {}), ...(it.rir != null ? { rir: it.rir } : {}), ...(it.rm ? { rm: it.rm } : {}), ...(it.amrap ? { amrap: 1 } : {}), sets: Array.from({ length: it.sets }, (_, k) => it.sec ? { sec: it.sec, done: false } : { reps: it.pyrReps ? it.pyrReps[k] ?? it.reps : it.reps, kg: '', done: false }) }));
  if (L.items && !L.tplMode) { applySuggestions(L.items); rmApply(L.items); applyDeload(L.items); }
  document.body.style.overflow = 'hidden'; renderLive(); if (!L.tplMode) { bogSplash('AU COMBAT !', (L.nom || SPORTS[L.sport].nom) + ' · c’est parti', 1300); say('C’est parti : ' + (L.nom || SPORTS[L.sport].nom)); } if (sess.painRemoved && sess.painRemoved.length) setTimeout(() => toast(`🛡️ Adapté pour protéger : ${(sess.painZones || []).map(z => (typeof H_ZONES === 'function' && H_ZONES()[z] || z).toLowerCase()).join(', ')} — ` + sess.painRemoved.slice(0, 3).join(' · '), 5000), 1500); if (sess.phase && PH[sess.phase]) setTimeout(() => toast(PH[sess.phase][0] + ' Phase ' + PH[sess.phase][1] + ' : séance ajustée', 3000), 3200); clearInterval(liveTick); liveTick = setInterval(() => { const c = $('#liveClock'); if (c) c.textContent = mmss((Date.now() - L.start) / 1000); }, 1000);
  awakeOn(); // l’écran ne se verrouille pas pendant la séance
}
function renderLive() {
  let el = $('#live'); if (!el) { el = document.createElement('div'); el.id = 'live'; el.className = 'live'; document.body.appendChild(el); } el.classList.toggle('bigmode', !!S.big);
  const sp = SPORTS[L.sport], force = !!L.items, hasKg0 = L.sport === 'muscu';
  let h = `<div class="lh lh2"><div class="lh-row"><button class="back btn sm ghost" onclick="quitLive()" aria-label="Quitter">${ic('x')}</button><span class="lh-sp">${sp.ic} ${sp.nom}${L.tplMode ? ' · séance type' : ''}</span><span style="flex:1"></span>
    ${S.easy && !L.tplMode ? `<button class="icob" onclick="lexiqueSheet()" aria-label="Lexique">❓</button>` : ''}${L.tplMode || !L.items || S.easy ? '' : `<button class="icob" onclick="duoToggle()" aria-label="Mode partenaire" style="${L.duo ? 'background:rgba(167,139,250,.25)' : ''}">👥</button>`}${L.tplMode ? '' : `<button class="icob" id="vBtn" onclick="toggleVoice()" aria-label="Annonces vocales">${S.voice ? '🔊' : '🔇'}</button>`}${L.tplMode ? '' : `<span class="svpill" id="svPill" title="Chaque série est sauvegardée automatiquement">💾 ✓</span><span class="clock" id="liveClock">${mmss((Date.now() - L.start) / 1000)}</span>`}<button class="btn sm pri" onclick="finishLive()">${L.tplMode ? 'Enregistrer' : 'Terminer'}</button></div>
    <input class="in lh-name" value="${esc(L.nom)}" onchange="L.nom=this.value" aria-label="Nom de la séance" placeholder="Nom de la séance"></div>`;
  if (force) {
    h += L.items.map((it, i) => {
      const last = lastPerf(it.mv), m = mvById(it.mv), timed = it.sets.some(z => z.sec != null);
      const tag = ssTag(i), bw = hasKg0 && m && m.mat === 'Aucun' && !it.lest && !it.sets.some(z => +z.kg > 0), hasKg = hasKg0 && !bw; /* poids du corps : pas de colonne kg, sauf lest */
      return `${i === 0 ? warmCard() : ''}<div class="ex ${tag ? 'ss' : ''} ${tag && !it.ss ? 'ssend' : ''}">${tag ? `<span class="sstag">🔗 ${tag}</span>` : ''}<div class="eh">${m ? `<span onclick="openMv('${it.mv}',1)" style="cursor:pointer">${mvImg(it.mv, 'thumb')}</span>` : ''}<b onclick="openMv('${it.mv}',1)" style="cursor:pointer">${esc(mvName(it))} <span class="mu">${m ? ic('info', 'i small') : ''}</span></b>
        ${S.easy ? '' : `<button class="btn sm ghost" onclick="vidPick('${it.mv}')" aria-label="Filmer la série">🎥</button>`}<button class="btn sm ghost" onclick="swapSheet(${i})" aria-label="Remplacer">⇄</button><button class="btn sm ghost" onclick="L.items.splice(${i},1);renderLive()">${ic('trash')}</button></div>
        <div class="row" style="justify-content:space-between;margin:-2px 0 8px;flex-wrap:wrap;gap:6px">${rirPill(it)}${it.pyr ? '<span class="pill ok">🔺 Pyramide : montez puis redescendez</span>' : it.test ? '<span class="pill warn">🏁 Test : le maximum de répétitions propres</span>' : '<span></span>'}<span class="row" style="gap:6px"><button class="btn sm ghost rv-tg" onclick="rvToggle(${i})" title="Repos identique entre chaque série, ou réglé série par série">${it.rv ? '⏱ Repos : par série' : '⏱ Repos : identique'}</button>${it.rv ? '' : `<span class="stepper sm"><button onclick="liveRest(${i},-15)">−</button><span id="lr${i}">${restTxt(it.rest || 0)}</span><button onclick="liveRest(${i},15)">+</button></span>`}</span></div>
        ${tempoRow(i)}${it.soin && !L.tplMode ? `<div class="mu tiny" style="margin:-4px 0 6px;color:#38bdf8">🩹 Soin pour votre ${esc(String(it.soin).toLowerCase())} : charge légère, sans douleur (≤ 3/10).</div>` : ''}${it.iso && !L.tplMode ? '<div class="mu tiny" style="margin:-4px 0 6px">🧱 Isométrie lourde : poussez fort (7-8/10) et tenez immobile ; douleur au tendon ≤ 3/10.</div>' : ''}${it.rx && !it.sug ? `<div class="last" style="color:#a5b4fc">${esc(it.rx)}</div>` : ''}${!L.tplMode && stagnation(it.mv) ? `<div class="sug down" onclick="stagnationSheet('${it.mv}')" style="cursor:pointer">📉 Stagne depuis 3 séances : touchez pour les solutions</div>` : ''}${it.sug && !L.tplMode ? `<div class="sug ${it.sug.up ? 'up' : it.sug.down ? 'down' : ''}">${esc(it.sug.why)}${it.sug.next ? ` <button class="btn sm pri" style="margin-left:6px;padding:4px 10px" onclick="switchMv(${i},'${it.sug.next}')">Passer</button>` : ''}</div>` : ''}${it.tempo && TEMPO[it.tempo] ? `<div class="last">${TEMPO[it.tempo][0]} Tempo : ${TEMPO[it.tempo][1]}</div>` : ''}${!L.tplMode && hasKg && it.sets[0] && warmup(it.mv, +it.sets[0].kg) ? `<div class="last">🔥 ${warmup(it.mv, +it.sets[0].kg)}</div>` : ''}
        ${last && !L.tplMode ? `<div class="last">Dernière fois (${fmtDate(last.date, { day: 'numeric', month: 'short' })}) : ${last.sets.map(z => z.sec ? z.sec + ' s' : z.reps + (z.kg ? '×' + z.kg : '')).join(' · ')}</div>` : ''}
        <div class="set ${timed ? 't3' : hasKg ? '' : 't3'}"><span></span>${timed ? '<span class="lab">Durée (s)</span>' : '<span class="lab">Reps</span>' + (hasKg ? `<span class="lab" onclick="plateCalc(+L.items[${i}].sets[0].kg||60)" style="cursor:pointer">${kgLab(m)}</span>` : '')}<span></span></div>
        ${it.sets.map((z, j) => `<div class="set ${timed || !hasKg ? 't3' : ''} ${z.done ? 'done' : ''}"><span class="n ${z.w ? 'w' + z.w : ''}" onclick="cycleSetType(${i},${j})" title="Type de série">${z.w ? SET_TYPES[z.w][0] : j + 1}</span>
          ${timed ? (durBig(it, z) ? `<button class="dur-b" onclick="durSet(${i},${j})" aria-label="Régler la durée">${mmss(+z.sec || 0)}</button>` : `<input type="text" inputmode="numeric" value="${z.sec ?? ''}" onchange="setIn(${i},${j},'sec',this)">`) : `<input type="text" inputmode="numeric" value="${z.reps ?? ''}" onchange="setIn(${i},${j},'reps',this)">${hasKg ? `<input type="text" inputmode="decimal" value="${z.kg === '' || z.kg == null ? '' : String(z.kg).replace('.', ',')}" placeholder="—" onchange="setIn(${i},${j},'kg',this)">` : ''}`}
          ${L.tplMode ? `<button class="ok" onclick="L.items[${i}].sets.splice(${j},1);renderLive()">${ic('x')}</button>` : `<button class="ok" onclick="toggleSet(${i},${j})">${timed && !z.done ? ic('play') : ic('check')}</button>`}</div>${feelRow(i, j)}${cardRow(i, j)}${L.tplMode ? '' : duoRow(i, j, timed, hasKg)}${it.rv ? `<div class="srest"><span class="mu tiny">⏱ Repos après la série ${j + 1}</span><span class="stepper sm"><button onclick="setRestAdj(${i},${j},-15)">−</button><span id="sr${i}_${j}">${restTxt(setRest(it, j))}</span><button onclick="setRestAdj(${i},${j},15)">+</button></span></div>` : ''}`).join('')}
        <div class="row" style="margin-top:10px;justify-content:space-between"><button class="btn sm" onclick="addSet(${i})">${ic('plus')}Série</button>${bw ? `<button class="btn sm ghost" onclick="L.items[${i}].lest=1;renderLive()">＋ Lest</button>` : ''}${!hasKg || !it.sets.some(z => +z.kg) ? (() => { const d = it.sets.filter(z => z.done); return d.length ? `<span class="mu tiny">Total ${itTotal(d)}${timed ? ' s' : ''}${last ? ' / ' + itTotal(last.sets) : ''}</span>` : ''; })() : ''}
        ${S.easy ? `<button class="btn sm ghost" onclick="tooHard(${i})">😮‍💨 Trop dur ?</button>` : '<span class="mu tiny">Touchez le n° pour : échauffement · dégressive · échec</span>'}</div></div>${i < L.items.length - 1 && !S.easy ? `<button class="sslink ${it.ss ? 'on' : ''}" onclick="toggleSS(${i})">${it.ss ? '🔗 Enchaîné avec le suivant (superset) — toucher pour délier' : '🔗 Enchaîner avec le suivant (superset / circuit)'}</button>` : ''}`;
    }).join('');
    h += `<div style="padding:12px 16px"><button class="btn w" onclick="pickExo()">${ic('plus')}Ajouter un exercice</button></div>`;
  } else {
    h += `<div style="padding:14px 16px">${L.tplMode ? '' : `<div class="bigclock" id="liveClock2">${mmss((Date.now() - L.start) / 1000)}</div><p class="mu small" style="text-align:center;margin-top:-6px">Lancez votre activité, l’écran reste allumé. Cochez chaque étape.</p>${ctCard()}`}
      ${L.gw && !L.tplMode ? `<button class="btn pri w" style="margin-bottom:10px" onclick="guideWalkRun(${L.gw.join(',')})">🎧 Me guider à la voix (course / marche)</button>` : ''}${L.blocks.map((b, i) => `<div class="block ${b.done ? 'done' : ''}" ${L.tplMode ? '' : `onclick="L.blocks[${i}].done=!L.blocks[${i}].done;renderLive()"`}><span class="ck">${b.done ? ic('check') : ''}</span><div style="flex:1">
        ${L.tplMode ? `<input class="in" style="margin:0 0 6px" value="${esc(b.t)}" onchange="L.blocks[${i}].t=this.value"><textarea class="in" style="margin:0;min-height:50px" onchange="L.blocks[${i}].d=this.value">${esc(b.d)}</textarea>` : `<b>${esc(b.t)}</b><div class="mu small">${esc(b.d)}</div>`}</div>
        ${L.tplMode ? `<button class="btn sm ghost" onclick="L.blocks.splice(${i},1);renderLive()">${ic('trash')}</button>` : ''}</div>`).join('')}
      <button class="btn w" style="margin-top:10px" onclick="L.blocks.push({t:'Étape',d:''});${L.tplMode ? '' : 'L.blocks.at(-1).t=prompt(\'Étape (ex. 6 × 400 m)\')||\'Étape\';'}renderLive()">${ic('plus')}Ajouter une étape</button></div>`;
  }
  $('#live').innerHTML = h; livePersist();
  if (!force && !L.tplMode) { clearInterval(L.t2); L.t2 = setInterval(() => { const c = $('#liveClock2'); if (c) c.textContent = mmss((Date.now() - L.start) / 1000); else clearInterval(L.t2); }, 1000); }
}
function addSet(i) { const s = L.items[i].sets, p = s.at(-1) || { reps: 10, kg: '' }; s.push(p.sec != null ? { sec: p.sec } : { reps: p.reps, kg: p.kg }); if (L.items[i].rv) s.at(-1).r = p.r ?? L.items[i].rest ?? 90; renderLive(); }
// saisie d'une série : virgule acceptée, valeurs bornées, confirmation si la charge est très au-dessus de l'habitude
function setIn(i, j, f, el) {
  const it = L.items[i], z = it.sets[j], raw = String(el.value).trim().replace(',', '.'), back = () => { el.value = z[f] === '' || z[f] == null ? '' : String(z[f]).replace('.', ','); };
  if (raw === '') { z[f] = f === 'kg' ? '' : z[f]; if (f === 'kg') liveSaved(); return back(); }
  let n = +raw; if (!isFinite(n) || n < 0) { toast('Valeur invalide'); return back(); }
  if (f === 'reps') { n = Math.round(n); if (n > 100) { toast('100 répétitions maximum par série'); return back(); } }
  if (f === 'sec') { n = Math.round(n); if (n < 1 || n > 3600) { toast('Entre 1 s et 1 h'); return back(); } }
  if (f === 'kg') {
    n = Math.round(n * 4) / 4; if (n > 500) { toast('500 kg maximum : vérifiez la charge'); return back(); }
    const prev = Math.max(0, ...S.sessions.flatMap(s => (s.items || []).filter(x => x.mv === it.mv).flatMap(x => x.sets.filter(q => q.done && +q.kg).map(q => +q.kg))));
    if (prev && n > prev * 1.6 + 10 && !confirm(`${String(n).replace('.', ',')} kg, c’est bien plus que votre maximum sur cet exercice (${String(prev).replace('.', ',')} kg). Confirmer ?`)) return back();
  }
  z[f] = n; back(); liveSaved();
}
function toggleSet(i, j) {
  const it = L.items[i], z = it.sets[j];
  if (z.sec != null && !z.done) { const go = () => { countdown(z.sec, mvName(it), () => { cadOff(); cardAfter(it, z); z.done = true; z.t = Date.now(); renderLive(); setDoneFx(i, j); restCheckLong(i, j); afterSet(i, j); }); cadOn(cardSpm(it, z)); }; const pr = S.prepSec ?? 5; return pr ? countdown(pr, 'Mettez-vous en place', go) : go(); }
  if (!z.done && z.sec == null && !(+z.reps >= 1)) { toast('Indiquez d’abord le nombre de répétitions'); return; }
  z.done = !z.done; if (z.done) z.t = Date.now(); else delete z.t; renderLive(); if (z.done) { setDoneFx(i, j); restCheckLong(i, j); afterSet(i, j); }
}
function setDoneFx(i, j) {
  haptic(15); liveSaved();
  const rows = $$('#live .ex')[i] ? $$('#live .ex')[i].querySelectorAll('.set:not(:first-of-type)') : [], row = [...$$('#live .ex')[i].querySelectorAll('.set')].filter(r => r.querySelector('.n'))[j];
  if (row) row.classList.add('pop');
  const it = L.items[i], z = it.sets[j];
  if (it.sets.every(s => s.done)) { const card = $$('#live .ex')[i]; card && card.classList.add('allDone'); }
  // record : meilleur 1RM estimé jamais fait sur ce mouvement
  if (z.kg && z.reps) {
    const v = e1rm(+z.kg, +z.reps); let best = 0;
    S.sessions.forEach(s => (s.items || []).forEach(x => { if (x.mv === it.mv) x.sets.forEach(q => { if (q.done && q.kg && q.reps) best = Math.max(best, e1rm(+q.kg, +q.reps)); }); }));
    if (best && v > best + 0.01 && v <= best * 1.6 + 20 && !z.pr) { z.pr = true; confetti(70); toast(`🏅 Nouveau record sur ${mvName(it)} ! 1RM ≈ ${Math.round(v)} kg`, 3500); bogSplash('NOUVEAU RECORD', `${mvName(it)} · ${z.kg} kg × ${z.reps}`, 1800); haptic([30, 40, 30]); }
  }
  // fait défiler jusqu'à la prochaine série à faire
  setTimeout(() => { const nx = $('#live .set:not(.done) .ok'); if (nx) nx.closest('.set').scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 350);
}
function nextLabel(i, j) { const ns = nextSet(i, j); return ns ? `${mvName(L.items[ns[0]])} — série ${ns[1] + 1}${ssTag(ns[0]) ? ' (' + ssTag(ns[0]) + ')' : ''}` : 'Dernière série faite 💪'; }
function restStart(sec, i, j) {
  if (!sec) return; restStop(); const end = Date.now() + sec * 1000, tot = sec;
  const b = document.createElement('div'); b.className = 'restbar'; b.id = 'restbar';
  b.innerHTML = `<span class="big" id="restT">${mmss(sec)}</span><div style="flex:1;min-width:0"><b>Repos</b><div class="mu tiny" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Ensuite : ${esc(nextLabel(i, j))}</div></div>
    <button class="btn sm" onclick="rest.end+=15000">+15</button><button class="btn sm pri" onclick="restSkip()">Passer</button><span class="prog" id="restP"></span>`;
  document.body.appendChild(b); rest = { end, t: null, s10: false, start: Date.now(), i, j, tot: sec }; say('Repos ' + sayDur(sec));
  rest.t = setInterval(() => { const r = Math.max(0, (rest.end - Date.now()) / 1000); $('#restT').textContent = mmss(Math.ceil(r)); $('#restP').style.width = (100 - r / tot * 100) + '%'; const rb = $('#restbar'); rb && rb.classList.toggle('last', r <= 3); if (r <= 3 && r > 2.8) beep(660, 120); if (r <= 10 && !rest.s10 && tot > 15) { rest.s10 = true; say('Dix secondes'); } if (r <= 0) { beep(990, 400); const ns = nextSet(i, j); restStop(); if (ns) { announce(ns[0], ns[1], 'C’est reparti. '); focusSet(ns[0], ns[1]); } else say('Toutes les séries sont faites, bravo !'); } }, 200);
}
function restDone() { const d = rest && rest.done; restStop(); if (d) d(); }
function restStop() { if (rest) clearInterval(rest.t); rest = null; const b = $('#restbar'); if (b) b.remove(); }
function countdown(sec, label, done) {
  restStop(); let r = sec; const b = document.createElement('div'); b.className = 'restbar'; b.id = 'restbar'; b.style.background = '#1a1530'; b.style.borderColor = 'rgba(129,140,248,.6)';
  b.innerHTML = `<span class="big" id="restT" style="color:#a5b4fc">${mmss(r)}</span><div style="flex:1"><b>${esc(label)}</b><div class="mu tiny">C’est parti, tenez bon !</div></div><button class="btn sm" onclick="restDone()">Fini</button>`;
  document.body.appendChild(b); beep(880, 150); say(label + ', ' + sayDur(sec)); rest = { done, end: Date.now() + sec * 1000, hold: 1, t: setInterval(() => { r--; if (r === 10 && sec > 20) say('Dix secondes'); const t = $('#restT'); if (t) t.textContent = mmss(Math.max(0, r)); if (r === 3 || r === 2 || r === 1) beep(660, 100); if (r <= 0) { beep(990, 450); say('Terminé'); restDone(); } }, 1000) };
}
function pickExo() {
  LX.added = 0; LX.ids = []; LX.q = ''; LX.mode = 'quick'; LX.path = []; LX.qz = 'all'; LX.more = false;
  sheet(`<div class="row" style="justify-content:space-between"><h2 style="margin:0">Ajouter des exercices</h2><button class="btn sm pri" id="pkDone" onclick="closeSheet()">Terminé</button></div>
    <p class="mu tiny" style="margin:4px 2px 0">Touchez autant d’exercices que vous voulez : ils s’ajoutent à la séance.</p>${libExplorer('pick')}
    <button class="li" style="margin-top:10px" onclick="myExoForm(null, LX.q, 1)"><span class="em">✍️</span><span class="t"><b>Créer mon exercice</b><small>Introuvable dans la bibliothèque ? Ajoutez-le, il sera gardé pour les prochaines fois</small></span>${ic('plus')}</button>`);
}
function quitLive() { if (L.tplMode || confirm('Quitter la séance sans l’enregistrer ?')) { PEN_GO = null; endLive(); } }
function endLive() { liveClear(); clearInterval(liveTick); clearInterval(L && L.t2); restStop(); awakeOff(); L = null; const el = $('#live'); if (el) el.remove(); document.body.style.overflow = ''; }
function finishLive() {
  if (CT) ctStop();
  const sp = SPORTS[L.sport], dur = Math.max(1, Math.round((Date.now() - L.start) / 60000));
  if (L.tplMode) { const nom = L.nom.trim() || sp.nom, t = toTemplate({ sport: L.sport, items: L.items, blocks: L.blocks, dist: +L.dist || null }, nom), k = L.editId ? S.templates.findIndex(x => x.id === L.editId) : -1; if (k >= 0) { t.id = L.editId; S.templates[k] = t; } else S.templates.push(t); save(); endLive(); render(); return toast(k >= 0 ? 'Séance type modifiée ✏️' : 'Séance type enregistrée 💾'); }
  const doneSets = L.items ? L.items.reduce((a, it) => a + it.sets.filter(z => z.done).length, 0) : 1;
  if (L.items && !doneSets && !confirm('Aucune série validée. Terminer quand même ?')) return;
  sheet(`${S.manga === false ? '<h2>Bravo ! 🎉</h2>' : bogB(['VICTOIRE', 'Séance terminée. Tu as gagné ce combat.'], { cls: 'slam', tag: 'SÉANCE TERMINÉE' })}<p class="mu small">${L.items ? doneSets + ' séries validées · ' : ''}${hmin(dur)}</p>
    <div class="grid2"><label class="f">Durée (min)<input class="in" type="number" id="fiT" value="${dur}" oninput="fiKcal()"></label>${sp.dist ? `<label class="f">Distance (${sp.dist})<input class="in" type="number" step="0.01" inputmode="decimal" id="fiD" value="${L.dist || ''}" oninput="fiKcal()"></label>` : '<span></span>'}</div>
    ${sp.deniv ? '<label class="f">Dénivelé + (m)<input class="in" type="number" id="fiE"></label>' : ''}
    <label class="f">Ressenti de l'effort : <b id="fiRv">7</b>/10<input type="range" min="1" max="10" value="7" id="fiR" class="rpe-range" oninput="$('#fiRv').textContent=this.value;fiKcal()"></label>${rpeBtns('fiR', 7)}
    <p class="mu small" id="fiK" onclick="kcalInfo()" style="margin:6px 0 0"></p>${L.items ? '<div id="fiStats"></div>' + coolHtml(L.items) : ''}${painHtml()}
    <label class="f">Notes<textarea class="in" id="fiN" placeholder="Sensations, douleurs…"></textarea></label>
    <label class="row" style="margin-top:14px;gap:10px;font-weight:650"><input type="checkbox" id="fiTpl" style="width:22px;height:22px;accent-color:var(--ac)" ${L.src && L.src.type === 'tpl' ? '' : ''}> Enregistrer comme séance type</label>
    <button class="btn pri w" style="margin-top:14px" onclick="saveLive()">${ic('check')}Enregistrer la séance</button>`);
  fiKcal();
}
function fiKcal() { const el = $('#fiK'); if (!el || !L) return; const tmp = { id: 'live', date: today(), ts: Date.now(), sport: L.sport, dur: +$('#fiT').value || 0, rpe: +$('#fiR').value, dist: $('#fiD') ? +$('#fiD').value : 0, items: L.items }, K = kcalOf(tmp); el.innerHTML = K ? `🔥 Dépense estimée : <b style="color:var(--tx)">${kcTxt(K.k)}</b> <span style="color:var(--ac2)">ⓘ</span>` : ''; const fs = $('#fiStats'); if (fs && L.items) { clearTimeout(fiKcal.t); fiKcal.t = setTimeout(() => { fs.innerHTML = statsHtml(tmp); }, fs.innerHTML ? 250 : 0); } }
function saveLive() {
  const s = { id: uid(), date: today(), ts: Date.now(), sport: L.sport, nom: L.nom, dur: +$('#fiT').value || 0, rpe: +$('#fiR').value, notes: $('#fiN').value.trim() };
  if ($('#fiD') && +$('#fiD').value) s.dist = +$('#fiD').value; if ($('#fiE') && +$('#fiE').value) s.deniv = +$('#fiE').value;
  if (L.items) s.items = L.items.map(it => ({ mv: it.mv, n: it.n || mvName(it), rest: it.rest, ...(it.ss ? { ss: true } : {}), target: it.target || 0, ...(it.tempo ? { tempo: it.tempo } : {}), ...(it.iso ? { iso: 1 } : {}), ...(it.soin ? { soin: it.soin } : {}), sets: it.sets.map(z => ({ reps: z.reps, kg: z.kg, sec: z.sec, done: !!z.done, ...(z.cnt != null ? { cnt: z.cnt } : {}), ...(z.spm ? { spm: z.spm } : {}), ...(z.m ? { m: z.m } : {}), ...(z.feel ? { feel: z.feel } : {}), ...(z.t ? { t: z.t } : {}), ...(z.w ? { w: z.w } : {}) })) }));
  if (L.blocks) s.blocks = L.blocks.map(b => ({ t: b.t, d: b.d, done: b.done }));
  if (L.cardio && L.cardio.length) s.cardio = L.cardio.map(x => ({ ...x }));
  if ($('#fiPain')) s.pain = +$('#fiPain').value;
  if (L.src && L.src.type === 'prog' && S.prog) { s.prog = S.prog.id; S.prog.done.push(L.src.key); }
  if ($('#fiTpl').checked) { const tp = toTemplate(s, s.nom); tp.items && tp.items.forEach(it => it.sets.forEach(z => delete z.done)); S.templates.push(tp); }
  duoSave(); closeSheet(); endLive(); addSession(s); rehAfterSave(s); diffAfterSave(s); confetti(140); haptic([20, 50, 20]);
  if (s.prog) { const nx = nextProgSession(); if (!nx) { S.progFinished = (S.progFinished || 0) + 1; S.progDone = (S.progDone || []).concat(s.prog); save(); } if (!nx) toast('🏆 Programme terminé ! Refaites le test pour mesurer vos progrès.', 5000); }
}

// ===================== PROGRAMMES =====================
let progF = 'tous';
function progSessions(p) { return p.weeks ? p.weeks.flat() : Array.from({ length: p.sem }, (_, w) => p.seances.map((s, i) => ({ ...s, nom: `Sem. ${w + 1} · ${s.nom}`, key: `${w}-${i}`, week: w + 1 }))).flat().map((s, i) => ({ ...s, key: s.key || String(i) })); }
function nextProgSession() {
  if (!S.prog) return null; const p = PROGRAMS.find(x => x.id === S.prog.id); if (!p) return null;
  const all = progSessions(p).map((s, i) => ({ ...s, key: s.key || String(i) })), s = all.find(x => !S.prog.done.includes(x.key));
  H_SKIP = !!p.reh; const ps = s ? applyDiff(personalize(JSON.parse(JSON.stringify(s))), diffOf(p.id)) : null; H_SKIP = false; // rééducation : exercices choisis pour la zone, validés par le kiné
  return s ? { p, s: p.reh ? ps : progAdapt(healthFilter(ps), p), done: S.prog.done.length, total: all.length } : null;
}
function startProgSession(ex) { const nx = nextProgSession(); if (nx) startLive(ex ? express(nx.s) : nx.s, { src: { type: 'prog', key: nx.s.key } }); }
function progRaw() {
  const t = S.tests.at(-1), rec = recommend();
  let h = `<!--§custom--><button class="li" style="border-color:rgba(34,197,94,.6);background:linear-gradient(135deg,rgba(34,197,94,.12),rgba(129,140,248,.1))" onclick="pbOpen()"><span class="em" style="font-size:26px">🛠️</span><span class="t"><b>Créer mon programme</b><small>10 questions : objectif, maxis, jours, temps, priorités, exercices, gênes, autre sport</small></span>${ic('right')}</button>`
    + (S.pb && S.pb.T ? `<button class="li" onclick="PB_DRAFT=JSON.parse(JSON.stringify(S.pb));PB_WK=0;pbPreview()"><span class="em">📝</span><span class="t"><b>Modifier mon programme créé</b><small>Exercices, séries, puis relancer</small></span>${ic('right')}</button>` : '')
    + `<button class="li" onclick="customProgSheet()"><span class="em">🧬</span><span class="t"><b>Programme automatique rapide</b><small>Sans questions, à partir du profil</small></span>${ic('right')}</button>` + healthRehCard();
  h += '<!--§test-->' + (t ? `<div class="card"><div class="row"><div class="em" style="font-size:28px">🧪</div><div style="flex:1"><b>Votre niveau : ${t.levelTxt}</b><div class="mu small">Test du ${fmtDate(t.date, { day: 'numeric', month: 'long' })} · objectif ${OBJ[S.profile.obj].toLowerCase()}</div></div><button class="btn sm" onclick="showTest(${S.tests.length - 1})">Détail</button></div>
      <div class="grid2" style="margin-top:12px"><button class="btn" onclick="startTest()">${ic('test')}Refaire le test</button><button class="btn" onclick="tmodHub()">🔬 Tests complémentaires</button></div></div>`
    : `<div class="card" style="border-color:rgba(245,158,11,.45)"><b>🧪 Avant de choisir : testez vos capacités</b><p class="mu small">Une séance structurée (échauffement + 5 tests) pour connaître votre niveau et adapter les séries, durées et allures du programme.</p><button class="btn pri w" onclick="startTest()">${ic('test')}Faire le test</button></div>`);
  const nx = nextProgSession(); h += '<!--§encours-->';
  if (S.prog) { const p = PROGRAMS.find(x => x.id === S.prog.id); h += `<h3 class="sec">En cours</h3><div class="card"><div class="row"><div class="em" style="font-size:28px">${p.ic}</div><div style="flex:1"><b>${p.nom}</b><div class="mu small">${nx ? 'Prochaine : ' + esc(nx.s.nom) : 'Terminé 🏆'}</div></div></div>
      ${nx ? `<div class="pbar" style="margin:12px 0 6px"><i style="width:${Math.round(nx.done / nx.total * 100)}%"></i></div><div class="mu tiny">${nx.done}/${nx.total} séances</div>` : ''}
      <div class="grid2" style="margin-top:12px">${nx ? `<button class="btn pri" onclick="startProgSession()">${ic('play')}Démarrer</button>` : ''}<button class="btn dan" onclick="if(confirm('Arrêter ce programme ?')){S.prog=null;save();render()}">Arrêter</button></div></div>`; }
  const pr = S.profile.pratique || [];
  h += '<!--§sports-->' + `<h3 class="sec">Préparation pour vos sports <a onclick="sportsPicker()">${pr.length ? 'Modifier' : '+ Ajouter'}</a></h3>`;
  h += pr.length ? pr.map(k => `<button class="li" onclick="openSpec('${k}')"><span class="em" style="font-size:24px">${SPEC[k].ic}</span><span class="t"><b>Préparation ${esc(SPEC[k].nom)}</b><small>Niveau ${LV[specLevel(k)]} · ${esc(SPEC[k].qual)}</small></span>${ic('right')}</button>`).join('')
    : `<div class="card"><div class="row"><div class="em" style="font-size:26px">🏅</div><div style="flex:1"><b>Vous pratiquez un sport ?</b><div class="mu small">Football, tennis, escalade, ski, tir… Recevez une préparation physique et des exercices de prévention spécifiques.</div></div></div><button class="btn w" style="margin-top:10px" onclick="sportsPicker()">Choisir mes sports</button></div>`;
  h += '<!--§rec-->'; if (rec.length) h += `<h3 class="sec">Recommandés pour vous</h3>${rec.slice(0, 3).map(p => progRow(p, true)).join('')}`;
  h += '<!--§tous-->' + `<h3 class="sec">Tous les programmes</h3><div class="chips" style="margin-bottom:10px">${[['tous', 'Tous'], ['pdc', '🏠 Sans matériel'], ['kb', '🔔 Kettlebell'], ...Object.entries(OBJ)].map(([k, v]) => `<button class="chip ${progF === k ? 'on' : ''}" onclick="progF='${k}';render()">${v}</button>`).join('')}</div>`;
  h += `<button class="li" style="border-color:rgba(56,189,248,.45)" onclick="rehSheet()"><span class="em" style="font-size:26px">🩹</span><span class="t"><b>Rééducation : se reconstruire</b><small>Ligament croisé, genou, cheville, Achille, épaule, dos, césarienne, coude, fractures</small></span>${ic('right')}</button>`;
  h += PROGRAMS.filter(p => !p.reh).filter(p => (progF === 'tous' && !p.spec) || (progF === 'pdc' && p.mat === 'aucun' && !p.spec && !p.gen && (p.seances || p.weeks.flat()).some(x => x.items)) || (progF === 'kb' && p.mat === 'kb') || p.obj === progF).map(p => progRow(p)).join('');
  return h;
}
const NIV = ['', 'Débutant', 'Intermédiaire', 'Confirmé', 'Élite'];
function progRow(p, star) { return `<button class="li" onclick="openProg('${p.id}')"><span class="em" style="font-size:24px">${p.ic}</span><span class="t"><b>${star ? '⭐ ' : ''}${esc(p.nom)}</b><small>${NIV[p.niv]} · ${p.sem} sem. · ${p.freq}×/sem · ${OBJ[p.obj]}</small></span>${ic('right')}</button>`; }
function openProg(id) {
  const p = PROGRAMS.find(x => x.id === id); if (!p) return toast('Programme introuvable');
  const S0 = (p.weeks ? p.weeks[0] : p.seances).map(s => personalize(JSON.parse(JSON.stringify(s))));
  sheet(`<div style="font-size:40px">${p.ic}</div><h2 class="fav-h">${esc(p.nom)}${favBtn('prog', p.id)}</h2><div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0"><span class="pill">${NIV[p.niv]}</span><span class="pill">${p.sem} semaines</span><span class="pill">${p.freq} séances / sem.</span><span class="pill">${{ aucun: 'Sans matériel', salle: 'Salle', piscine: 'Piscine', velo: 'Vélo', kb: 'Kettlebell' }[p.mat] || 'Matériel'}</span></div>
    ${typeof progHealthWhy === 'function' && progHealthWhy(p) ? `<div class="tip" style="border-color:rgba(244,63,94,.55)">🛡️ <b>Déconseillé pour vous en ce moment</b> : ${esc(progHealthWhy(p))}. Voyez plutôt les programmes « Recommandés pour vous ».</div>` : ''}
    <p>${esc(p.desc)}</p><div class="tip">📈 Progression : ${esc(p.prog)}</div>${typeof planCfgHtml === 'function' ? planCfgHtml(p) : ''}
    ${S.tests.length ? '<p class="mu small" style="margin-top:10px">✅ Séries, durées et allures adaptées à votre test.</p>' : ''}
    <h3 class="sec">${p.weeks ? 'Semaine 1' : 'Les séances'}</h3>${S0.map(s => `<div class="kpi" style="margin-top:8px"><b>${SPORTS[s.sport].ic} ${esc(s.nom)}</b><div class="mu small" style="margin-top:4px">${s.items ? s.items.map(it => `${esc(mvName(it))} ${esc(itPlan(it))}`).join(' · ') : s.blocks.map(b => `<b>${esc(b.t)}</b> : ${esc(b.d)}`).join('<br>')}</div></div>`).join('')}
    ${p.reh ? rehProgHtml(p) + `<button class="btn pri w" style="margin-top:14px" onclick="rehStart('${p.id}')">🩹 Commencer la rééducation</button>` : `<button class="btn pri w" style="margin-top:14px" onclick="S.prog={id:'${p.id}',start:today(),done:[]};S.profile.jours=Math.max(S.profile.jours,${p.freq});save();closeSheet();go('home');toast('Programme lancé : bonne séance ! 💪')">${S.prog && S.prog.id === p.id ? 'Recommencer ce programme' : 'Suivre ce programme'}</button>`}`);
}

// ===================== TEST DE CAPACITÉS =====================
let TS = null;
function startTest() {
  closeSheet(); TS = { step: S.health && S.health.done ? 1 : 0, res: {}, cardio: (S.health && S.health.done && (healthZones().genou >= 2 || healthZones().cheville >= 2 || medHigh())) ? 'ruffier' : 'cooper' }; awakeOn();
  const el = document.createElement('div'); el.id = 'live'; el.className = 'live'; document.body.appendChild(el); document.body.style.overflow = 'hidden'; renderTest();
}
function testShell(title, body, foot) {
  const n = TESTS.length + 3;
  $('#live').innerHTML = `<div class="lh"><button class="back btn sm ghost" onclick="if(confirm('Quitter le test ?'))endTest()">${ic('x')}</button><div style="flex:1"><div class="test-step">Test de capacités · étape ${TS.step + 1}/${n}</div><b>${title}</b></div></div>
    <div class="pbar" style="margin:0 16px;height:5px"><i style="width:${(TS.step + 1) / n * 100}%"></i></div><div style="padding:16px">${body}</div>
    <div style="position:fixed;left:0;right:0;bottom:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--bg) 30%)"><div style="max-width:620px;margin:0 auto" class="grid2">${foot}</div></div>`;
}
function endTest() { testClear(); awakeOff(); clearInterval(TS && TS.t); clearInterval(TS && TS.sq); TS = null; const el = $('#live'); if (el) el.remove(); document.body.style.overflow = ''; render(); }
function renderTest() {
  testPersist(); clearInterval(TS.t); const P = S.profile, st = TS.step;
  const back = st ? `<button class="btn" onclick="TS.step--;renderTest()">Retour</button>` : '<span></span>';
  if (st === 0) return testShell('Votre profil', `<p class="mu">Ces informations servent à comparer vos résultats aux repères de votre âge et à choisir le bon programme.</p>
      <div class="grid2"><label class="f">Prénom<input class="in" id="tP" value="${esc(P.prenom)}"></label>${birthInput('tA')}</div>
      <div class="grid3"><label class="f">Sexe<select class="in" id="tS"><option value="h" ${P.sexe === 'h' ? 'selected' : ''}>Homme</option><option value="f" ${P.sexe === 'f' ? 'selected' : ''}>Femme</option></select></label><label class="f">Poids (kg)<input class="in" type="number" id="tW" value="${P.poids || ''}"></label><label class="f">Taille (cm)<input class="in" type="number" id="tH" value="${P.taille || ''}"></label></div>
      <label class="f">Objectif principal<select class="in" id="tO">${Object.entries(OBJ).map(([k, v]) => `<option value="${k}" ${P.obj === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="f">Séances possibles par semaine<select class="in" id="tJ">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option ${+P.jours === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="f">Vous pratiquez un sport ? (préparation spécifique)</label>${sportChips(P.pratique || [], 'tSp')}
      <label class="f">Sport d’endurance principal (pour adapter le test cardio)<select class="in" id="tEn">${[['', 'Aucun en particulier'], ['course', '🏃 Course à pied'], ['velo', '🚴 Vélo'], ['natation', '🏊 Natation'], ['ergo', '🚣 Rameur / aviron'], ['tri', '🏊🚴🏃 Triathlon']].map(([k, l]) => `<option value="${k}" ${(P.endu || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="f">Matériel disponible</label><div class="chips" style="flex-wrap:wrap">${[['aucun', 'Rien (maison)'], ['halteres', 'Haltères'], ['kb', 'Kettlebell'], ['barre', 'Barre de traction'], ['salle', 'Salle de sport'], ['piscine', 'Piscine'], ['velo', 'Vélo']].map(([k, v]) => `<button class="chip ${P.mat.includes(k) ? 'on' : ''}" onclick="this.classList.toggle('on')" data-m="${k}">${v}</button>`).join('')}</div>
      <button class="btn w" style="margin-top:12px" onclick="endTest();setTimeout(knownStats,200)">✍️ Sportif ? Entrez directement vos chiffres connus (FTP, VMA, 1RM…)</button>
      <div class="tip" style="margin-top:14px">⚠️ En cas de problème de santé, de douleur ou de reprise après une longue pause, demandez l’avis d’un médecin avant les tests d’effort maximal.</div>`,
    `<span></span><button class="btn pri" onclick="saveTestProfile()">Continuer</button>`);
  if (st === 1) return testShell('Échauffement — 6 minutes', `<p class="mu">Indispensable avant de pousser au maximum. Suivez le minuteur.</p>
      ${testWarm([['Marche sur place puis trottinement', '1 min'], ['Jumping jacks', '1 min'], ['Rotations d’épaules et de hanches', '1 min'], ['10 squats lents + 10 fentes', '1 min 30'], ['5 pompes faciles (genoux)', '30 s'], ['Montées de genoux', '1 min']]).map(([a, b]) => `<div class="block"><span class="ck"></span><div style="flex:1"><b>${a}</b><div class="mu small">${b}</div></div></div>`).join('')}
      <div class="tip" style="margin-top:10px">📋 <b>Déroulé :</b> les tests se font dans l’ordre, <b>sans les enchaîner</b>. ${typeof medHigh === 'function' && medHigh() ? 'Avec votre profil santé, <b>n’allez pas à l’épuisement</b> : arrêtez chaque test dès que l’effort devient dur (7/10) et ne bloquez jamais la respiration. ' : 'Chacun est un effort maximal. '}L’appli vous indique le temps de récupération avant chaque test (1 à 3 min) avec un minuteur. Chaque chrono démarre après 5 s de préparation.</div><div class="bigclock" id="tC">06:00</div><button class="btn w" onclick="testTimer(360,'tC',1)">${ic('play')}Lancer le minuteur</button>`,
    `${back}<button class="btn pri" onclick="TS.step++;renderTest()">Je suis échauffé</button>`);
  const ti = st - 2;
  if (ti < TESTS.length) {
    const t = TESTS[ti], m = mvById(t.mv), v = TS.res[t.id], skip = testSkip(t);
    if (skip) return testShell(t.nom, `<div class="card" style="text-align:center"><div style="font-size:40px">🛡️</div><b>Test non réalisé pour vous protéger</b><p class="mu small">${esc(skip[0].toUpperCase() + skip.slice(1))}. Ce point sera évalué plus tard, quand votre état le permettra. Le reste du test reste valable.</p></div>`, `${back}<button class="btn pri" onclick="delete TS.res['${t.id}'];TS.step++;renderTest()">${ti === TESTS.length - 1 ? 'Voir mes résultats' : 'Test suivant'}</button>`);
    if (t.cardio && !TS.cardioSet) { TS.cardioSet = 1; if (TS.cardio !== 'ruffier') TS.cardio = testCardioFor(); }
    let body = `${testRestHTML(t, ti)}${testNote(t)}${t.cardio && TS.cardio !== 'cooper' ? '' : mvImg(t.img || t.mv, 'big')}<p>${esc(t.how)}</p>${m && !t.img && !(t.cardio && TS.cardio !== 'cooper') ? `<button class="btn sm" onclick="openMv('${m.id}',1)">${ic('info')}Technique : ${esc(m.n)}</button>` : ''}${t.f_note && P.sexe === 'f' ? `<p class="mu small">${t.f_note}</p>` : ''}`;
    if (t.choices) body += `<div class="choice">${t.choices.map((c, i) => `<button class="btn ${v === i ? 'on' : ''}" onclick="TS.res.${t.id}=${i};renderTest()">${c}</button>`).join('')}</div>`;
    else if (t.cardio) {
      if (!TS.cardioSet) { TS.cardioSet = 1; if (TS.cardio !== 'ruffier') TS.cardio = testCardioFor(); }
      body += testCardioChips();
      body += CARDIO_T[TS.cardio] ? testSportCardio(TS.cardio) : TS.cardio === 'cooper' ? `<p class="mu small">Sur une piste ou un parcours mesuré (montre GPS), courez à allure régulière le plus loin possible en 12 minutes. Marcher est autorisé.</p><div class="bigclock" id="tC">12:00</div><button class="btn w" onclick="testTimer(720,'tC')">${ic('play')}Lancer 12 min</button>
          <label class="f">Distance parcourue (mètres)<input class="in" type="number" inputmode="numeric" id="tV" value="${TS.res.cooper || ''}" placeholder="2300"></label>`
        : `<ol class="how"><li>Allongé 5 min au calme, comptez votre pouls 15 s puis × 4 → <b>P0</b>.</li><li>Debout, 30 squats complets en 45 s (un au bip toutes les 1,5 s).</li><li>Aussitôt, debout : pouls 15 s × 4 → <b>P1</b>.</li><li>Allongé, 1 minute après la fin des squats : pouls 15 s × 4 → <b>P2</b>.</li></ol>
          <div class="card" style="text-align:center"><div class="bigclock" id="rgStart" style="font-size:22px;margin:0 0 8px">Test guidé pas à pas</div><div id="rgBox"></div><button class="btn pri w" style="margin-top:8px" onclick="ruffierGuide()">${ic('play')}Démarrer le test guidé (bips + minuteurs)</button></div>
          <div class="grid3"><label class="f">P0 (repos)<input class="in" type="number" inputmode="numeric" id="r0" placeholder="ex. 68" value="${(TS.res.ruffier || [])[0] || ''}"></label><label class="f">P1 (après)<input class="in" type="number" inputmode="numeric" id="r1" placeholder="ex. 124" value="${(TS.res.ruffier || [])[1] || ''}"></label><label class="f">P2 (1 min)<input class="in" type="number" inputmode="numeric" id="r2" placeholder="ex. 88" value="${(TS.res.ruffier || [])[2] || ''}"></label></div>
          <label class="row" style="gap:8px;margin:6px 2px"><input type="checkbox" id="rW" ${TS.res.montre ? 'checked' : ''}> <span class="small">J’ai pris P1 / P2 avec une montre connectée</span></label>${RUFFIER_WATCH}${RUFFIER_WHAT}`;
    } else {
      if (t.timer) body += `<div class="bigclock" id="tC">${mmss(t.timer)}</div><button class="btn w" onclick="testTimer(${t.timer},'tC')">${ic('play')}Lancer ${t.timer} s</button>`;
      if (t.stopwatch) body += `<div class="bigclock" id="tC">00:00</div><div class="grid2"><button class="btn" onclick="testWatch('tC')">${ic('play')}Départ</button><button class="btn" onclick="testWatchStop()">${ic('check')}Stop</button></div>`;
      body += `<label class="f">Résultat (${t.unit})<input class="in" type="number" inputmode="numeric" id="tV" value="${v ?? ''}" placeholder="${t.optional ? 'Laisser vide si pas de barre' : ''}"></label>`;
    }
    return testShell(t.nom, body, `${back}<button class="btn pri" onclick="saveTestValue(${ti})">${ti === TESTS.length - 1 ? 'Voir mes résultats' : 'Suivant'}</button>`);
  }
  // résultats
  const r = scoreTest(TS.res);
  return testShell('Vos résultats', testResultHTML(r, true), `${back}<button class="btn pri" onclick="saveTest()">${ic('check')}Enregistrer</button>`), drawRadar(r.scores);
}
function saveTestProfile() {
  const P = S.profile; if (!birthRead('tA')) return; P.prenom = $('#tP').value.trim(); P.sexe = $('#tS').value; P.poids = +$('#tW').value || ''; P.taille = +$('#tH').value || ''; P.obj = $('#tO').value; P.jours = +$('#tJ').value;
  P.pratique = pickedSports('tSp'); if ($('#tEn')) { P.endu = $('#tEn').value; enduAddSport(); }
  P.mat = $$('#live .chip.on[data-m]').map(b => b.dataset.m); if (!P.mat.length) P.mat = ['aucun']; save(); TS.step++; renderTest();
}
function saveTestValue(ti) {
  const t = TESTS[ti];
  if (t.cardio) { if (CARDIO_T[TS.cardio]) { const T = CARDIO_T[TS.cardio], raw = $('#tV').value, v = T.time ? ivParse(raw, 'course') : +String(raw).replace(',', '.'); if (!v) return toast(T.time ? 'Indiquez le temps, par ex. ' + T.ph : 'Indiquez votre résultat'); TS.res.ct = { t: TS.cardio, v }; delete TS.res.cooper; delete TS.res.ruffier; } else if (TS.cardio === 'cooper') { const v = +$('#tV').value; if (!v) return toast('Indiquez la distance (ou passez au test Ruffier)'); TS.res.cooper = v; delete TS.res.ruffier; delete TS.res.ct; } else { const a = [+$('#r0').value, +$('#r1').value, +$('#r2').value]; if (a.some(x => !x)) return toast('Indiquez les 3 mesures de pouls'); TS.res.ruffier = a; TS.res.montre = $('#rW').checked; delete TS.res.cooper; delete TS.res.ct; } }
  else if (!t.choices) { const v = $('#tV').value; if (v === '' && !t.optional) return toast('Indiquez votre résultat'); if (v !== '') TS.res[t.id] = +v; else delete TS.res[t.id]; }
  else if (TS.res[t.id] == null) return toast('Choisissez une réponse');
  TS.step++; renderTest();
}
function testTimer(sec, id, noPrep) { clearInterval(TS.t); if (!noPrep) return testPrep(id, () => testTimer(sec, id, 1)); let r = sec; beep(880, 150); TS.t = setInterval(() => { r--; const e = $('#' + id); if (!e) return clearInterval(TS.t); e.textContent = mmss(Math.max(0, r)); if (r <= 3 && r > 0) beep(660, 100); if (r <= 0) { clearInterval(TS.t); beep(990, 500); } }, 1000); }
function testWatch(id, go) { clearInterval(TS.t); if (!go) return testPrep(id, () => testWatch(id, 1)); const t0 = Date.now(); beep(880, 150); TS.t = setInterval(() => { const e = $('#' + id); if (!e) return clearInterval(TS.t); e.textContent = mmss((Date.now() - t0) / 1000); TS.w = Math.round((Date.now() - t0) / 1000); }, 250); }
function testWatchStop() { clearInterval(TS.t); beep(990, 300); if (TS.w) $('#tV').value = TS.w; }
// barèmes : seuils [faible, moyen, bon, très bon] -> score 1..5, ajustés avec l'âge
function band(v, th) { let s = 1; th.forEach(t => { if (v >= t) s++; }); return s; }
function scoreTest(res) {
  const P = S.profile, age = +P.age || 30, f = 1 - 0.08 * Math.max(0, (age - 30) / 10), sx = P.sexe === 'f' ? 'f' : 'h', sc = {}, info = {};
  const T = id => TESTS.find(t => t.id === id), adj = th => th.map(v => Math.round(v * f));
  if (res.pompes != null) sc.force_haut = band(res.pompes, adj(T('pompes')[sx]));
  if (res.tractions != null) { const s2 = band(res.tractions, T('tractions')[sx]); sc.force_haut = sc.force_haut ? Math.round((sc.force_haut + s2) / 2) : s2; }
  if (res.squats != null) sc.force_bas = band(res.squats, adj(T('squats')[sx]));
  if (res.gainage != null) sc.gainage = band(res.gainage, adj(T('gainage')[sx]));
  if (res.souplesse != null) sc.souplesse = res.souplesse + 1;
  if (res.cooper) { sc.cardio = band(res.cooper, COOPER[sx].map(v => v - Math.round(100 * Math.max(0, (age - 30) / 10)))); info.vo2 = Math.max(10, (res.cooper - 504.9) / 44.73); info.vma = res.cooper / 200 * 1.05; }
  if (res.ct && CARDIO_T[res.ct.t]) Object.assign(info, testSportScore(res.ct, sc, sx));
  const warn = [];
  if (res.ruffier) {
    const [a, b, c] = res.ruffier, ix = (a + b + c - 200) / 10, dk = ((b - 70) + 2 * (c - a)) / 10; info.ruffier = ix; info.dickson = dk;
    const s1 = ix <= 0 ? 5 : ix <= 5 ? 4 : ix <= 10 ? 3 : ix <= 15 ? 2 : 1, s2 = dk <= 0 ? 5 : dk <= 2 ? 4 : dk <= 4 ? 3 : dk <= 6 ? 2 : 1; sc.cardio = s2 < s1 - 1 ? s1 - 1 : s1; // Ruffier, corrigé si Dickson (moins sensible au pouls de repos) est nettement moins bon
    if (b - a < 25) { sc.cardio = Math.min(sc.cardio, 3); warn.push(`Pouls après les squats (P1 = ${b}) seulement ${b - a} au-dessus du repos : c’est inhabituellement bas. Squats complets et cadence respectée ? Pouls pris tout de suite ?${res.montre ? ' Avec une montre, la valeur est souvent en retard.' : ''} Score cardio limité à « Moyen » par prudence.`); }
    else if (res.montre) { sc.cardio = Math.min(sc.cardio, 4); warn.push('P1 et P2 pris avec une montre : souvent trop bas juste après l’effort, donc un indice trop flatteur. Score cardio limité à « Bon » ; refaites le test en comptant vous-même pour un résultat sûr.'); }
  }
  const vals = Object.values(sc), avg = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
  const mn = Math.min(...vals), elite = eliteOf(res); Object.keys(elite).forEach(k => { if ((sc[k] || 0) < 5) delete elite[k]; }); const ne = Object.keys(elite).length; /* « Élite » seulement si la qualité est déjà au maximum */ let level = avg >= 3.9 && mn >= 3 && vals.length >= 4 ? 3 : avg >= 2.8 ? 2 : 1; if (level === 3 && avg >= 4.6 && ne >= 2) level = 4;
  if (P.poids && P.taille) info.imc = P.poids / (P.taille / 100) ** 2;
  return { scores: sc, avg, level, levelTxt: NIV[level], info, warn, elite, res: { ...res }, v51: 1, v57: 1 };
}
function testResultHTML(r, fresh) {
  const sc = r.scores, weak = Object.entries(sc).sort((a, b) => a[1] - b[1])[0], strong = Object.entries(sc).sort((a, b) => b[1] - a[1])[0], word = ['', 'Insuffisant', 'Faible', 'Moyen', 'Bon', 'Très bon'];
  let h = `<div class="card hero" style="text-align:center"><div class="mu small">Niveau global</div><div style="font-size:30px;font-weight:800;margin:4px 0">${r.levelTxt}</div><div class="mu small">Score moyen ${r.avg.toFixed(1)} / 5</div><div class="mu tiny" style="margin-top:6px;line-height:1.45">Repères : la population générale de votre âge et de votre sexe (pas des sportifs entraînés). « Confirmé » demande au moins 4 tests et aucun point faible ; « Élite » est réservé aux performances d’athlète (bien au-delà de « Très bon »).</div></div>
    <div class="card"><canvas id="radar" class="ch" height="300"></canvas>${Object.entries(QUAL).filter(([k]) => sc[k]).map(([k, v]) => `<div class="score"><span>${v}</span><div class="pbar"><i style="width:${sc[k] * 20}%"></i></div><b style="width:78px;text-align:right;font-size:13px">${r.elite && r.elite[k] && sc[k] >= 5 ? 'Élite 🏅' : word[sc[k]]}</b></div><div class="mu tiny" style="margin:-4px 0 6px">${r.elite && r.elite[k] && sc[k] >= 5 ? 'au niveau des sportifs très entraînés' : PCTL[sc[k]]}</div>`).join('')}</div>${(r.warn || []).map(w => `<div class="tip" style="border-color:rgba(245,158,11,.5)">⚠️ ${w}</div>`).join('')}`;
  const I = r.info, R = r.res;
  h += `<div class="card"><b>Vos mesures</b><div class="mu small" style="margin-top:6px;line-height:1.7">${R.pompes != null ? `Pompes : <b>${R.pompes}</b> · ` : ''}${R.squats != null ? `Squats/min : <b>${R.squats}</b> · ` : ''}${R.gainage != null ? `Gainage : <b>${R.gainage} s</b> · ` : ''}${R.tractions != null ? `Tractions : <b>${R.tractions}</b> · ` : ''}${R.souplesse != null ? `Souplesse : <b>${TESTS.find(t => t.id === 'souplesse').choices[R.souplesse]}</b>` : ''}
    ${R.ct && CARDIO_T[R.ct.t] ? `<br>${CARDIO_T[R.ct.t].ic} ${esc(CARDIO_T[R.ct.t].n)} : <b>${CARDIO_T[R.ct.t].fmt(R.ct.v)}</b>${I.ftp ? ` → FTP ≈ <b>${I.ftp} W</b> (${String(I.wkg).replace('.', ',')} W/kg)` : I.vma ? ` → VMA ≈ <b>${I.vma.toFixed(1)} km/h</b>` : I.p ? ` → <b>${I.p}</b>` : ''}` : ''}${R.cooper ? `<br>Cooper : <b>${R.cooper} m</b> → VO₂max estimée <b>${I.vo2.toFixed(0)}</b> ml/kg/min · VMA ≈ <b>${I.vma.toFixed(1)} km/h</b>` : ''}${I.ruffier != null ? `<br>Indice de Ruffier : <b>${I.ruffier.toFixed(1)}</b> (repère : 0 à 5 bon, 5 à 10 moyen, plus de 10 faible)${I.dickson != null ? ` · Dickson : <b>${I.dickson.toFixed(1)}</b>` : ''} — pouls ${R.ruffier.join(' / ')}${R.montre ? ' (montre)' : ''}` : ''}${I.imc ? `<br>IMC : <b>${I.imc.toFixed(1)}</b>` : ''}</div></div>`;
  if (I.vma) h += `<div class="card"><b>🏃 Vos allures d’entraînement</b><div class="mu small" style="margin-top:6px;line-height:1.8">Endurance fondamentale (70 % VMA) : <b>${pace(60 / (I.vma * .7))}/km</b><br>Seuil (85 %) : <b>${pace(60 / (I.vma * .85))}/km</b><br>Fractionné court (100 %) : <b>${pace(60 / I.vma)}/km</b> · 400 m en <b>${mmss(400 / (I.vma / 3.6))}</b></div></div>`;
  h += `<div class="card"><b>💡 Analyse</b><p class="small" style="line-height:1.55">Point fort : <b>${QUAL[strong[0]]}</b>. À améliorer en priorité : <b>${QUAL[weak[0]]}</b>.
    ${weak[0] === 'cardio' ? 'Ajoutez 2 séances d’endurance fondamentale par semaine.' : weak[0] === 'souplesse' ? 'Ajoutez 10 min de mobilité après chaque séance (programme Mobilité).' : weak[0] === 'gainage' ? 'Terminez chaque séance par 3 séries de gainage.' : 'Les séances de renforcement de votre programme cibleront ce point.'}</p></div>`;
  if (fresh) h += tmodInvite();
  const rec = recommend(r).slice(0, 3);
  if (rec.length) h += `<h3 class="sec">Programmes conseillés</h3>${rec.map((p, i) => `<button class="li" onclick="${fresh ? 'saveTest(true);' : ''}openProg('${p.id}')"><span class="em" style="font-size:24px">${p.ic}</span><span class="t"><b>${i === 0 ? '⭐ ' : ''}${esc(p.nom)}</b><small>${NIV[p.niv]} · ${p.freq}×/sem · ${p.sem} sem.</small></span>${ic('right')}</button>`).join('')}`;
  return h;
}
function drawRadar(sc) {
  const c = $('#radar'); if (!c) return; const W = c.width = c.clientWidth * 2, H = c.height = 600, x = c.getContext('2d'), K = Object.keys(QUAL).filter(k => sc[k]), n = K.length; if (n < 3) return c.remove();
  const cx = W / 2, cy = H / 2 + 10, R = Math.min(W, H) / 2 - 80, P = (i, r) => [cx + Math.sin(i / n * 2 * Math.PI) * r, cy - Math.cos(i / n * 2 * Math.PI) * r];
  x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 2;
  for (let l = 1; l <= 5; l++) { x.beginPath(); K.forEach((_, i) => { const [a, b] = P(i, R * l / 5); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.stroke(); }
  x.beginPath(); K.forEach((k, i) => { const [a, b] = P(i, R * sc[k] / 5); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.fillStyle = 'rgba(34,197,94,.3)'; x.fill(); x.strokeStyle = '#4ade80'; x.lineWidth = 5; x.stroke();
  x.fillStyle = '#c7d2e3'; x.font = '600 24px -apple-system,system-ui'; x.textAlign = 'center'; K.forEach((k, i) => { const [a, b] = P(i, R + 44); x.fillText(QUAL[k], a, b + 8); });
}
function saveTest(silent) {
  const r = scoreTest(TS.res); S.tests.push({ date: today(), age: +S.profile.age || null, ...r }); S.skipTest = true; save();
  endTest(); confetti(120); if (!silent) { go('programmes'); toast('Résultats enregistrés ✅ Voici vos programmes conseillés'); }
}
function showTest(i) { const t = S.tests[i]; sheet(`<h2>Test du ${fmtDate(t.date, { day: 'numeric', month: 'long', year: 'numeric' })}</h2>${testResultHTML(t)}${i > 0 ? compareTests(S.tests[i - 1], t) : ''}`); setTimeout(() => drawRadar(t.scores), 30); }
function compareTests(a, b) { const R = ['pompes', 'squats', 'gainage', 'tractions', 'cooper']; const rows = R.filter(k => a.res[k] != null && b.res[k] != null).map(k => { const d = b.res[k] - a.res[k]; return `<div class="row" style="justify-content:space-between;padding:4px 0"><span class="mu small">${TESTS.find(t => t.id === k)?.nom || 'Cooper (m)'}</span><b>${a.res[k]} → ${b.res[k]} <span style="color:${d >= 0 ? 'var(--ac2)' : '#fb7185'}">${d >= 0 ? '+' : ''}${d}</span></b></div>`; }); return rows.length ? `<h3 class="sec">Évolution depuis le test précédent</h3><div class="card">${rows.join('')}</div>` : ''; }
// recommandation : objectif, niveau, matériel et disponibilité
function recommend(r) {
  const t = r || S.tests.at(-1), P = S.profile, lvl = t ? t.level : 1, mat = P.mat || ['aucun'];
  const ok = p => p.mat === 'aucun' || (p.mat === 'kb' && (mat.includes('kb') || mat.includes('salle'))) || (p.mat === 'salle' && mat.includes('salle')) || (p.mat === 'piscine' && mat.includes('piscine')) || (p.mat === 'velo' && mat.includes('velo'));
  const weakCardio = t && t.scores && t.scores.cardio && t.scores.cardio <= 2;
  const pr = P.pratique || [];
  return PROGRAMS.filter(ok).filter(p => !p.reh).filter(p => typeof progHealthOk !== 'function' || progHealthOk(p)).filter(p => !p.spec || pr.includes(p.spec)).map(p => ({ p, s: (S.easy ? (p.debut ? -3 : p.niv > 1 ? 2 : 0) : (p.debut && lvl >= 2 ? 4 : 0)) + (p.id === 'postpartum' && P.sexe !== 'f' ? 99 : 0) + (p.spec ? -1 : 0) + (p.obj === P.obj ? 0 : 3) + Math.abs(p.niv - (typeof progQLvl === 'function' ? progQLvl(p, lvl, t) : lvl)) * 1.5 + (p.freq > (+P.jours || 3) ? 2 : 0) + (weakCardio && p.obj === 'endurance' && p.niv === 1 ? -1 : 0) })).sort((a, b) => a.s - b.s).map(x => x.p);
}
// ---- sports pratiqués : choix groupé par catégorie
function sportChips(sel, id) {
  return Object.entries(SPCAT).map(([c, lab]) => `<div class="mu tiny" style="margin:12px 0 6px;font-weight:800;letter-spacing:.04em">${lab}</div><div class="chips" style="flex-wrap:wrap" id="${id}_${c}">${Object.entries(SPEC).filter(([, s]) => s.cat === c).map(([k, s]) => `<button class="chip ${sel.includes(k) ? 'on' : ''}" data-sp="${k}" onclick="this.classList.toggle('on')">${s.ic} ${s.nom}</button>`).join('')}</div>`).join('');
}
const pickedSports = id => $$(`[id^="${id}_"] .chip.on`).map(b => b.dataset.sp);
function sportsPicker() {
  const pr = S.profile.pratique || [];
  sheet(`<h2>Mes sports pratiqués</h2><p class="mu small">En club ou en loisir. Pour chaque sport : une préparation physique en 3 niveaux, ajustée à votre test, les risques de blessure et des exercices de prévention.</p>
    ${sportChips(pr, 'spP')}
    <button class="btn pri w" style="margin-top:16px" onclick="S.profile.pratique=pickedSports('spP');save();closeSheet();render()">Enregistrer</button>`);
}
// ---- niveau : choisi par l'utilisateur, sinon celui du test ; chaque exercice suit le score de la qualité qu'il travaille
const recLevel = () => { const t = S.tests.at(-1); return t ? t.level : 1; };
const specLevel = k => (S.specLvl && S.specLvl[k]) || recLevel();
function qLvl(q, L) {
  const t = S.tests.at(-1); if (!q || !t || !t.scores || t.scores[q] == null) return L;
  const v = t.scores[q], ql = v <= 2 ? 1 : v === 3 ? 2 : 3;
  return clamp(ql, Math.max(1, L - 1), Math.min(3, L + 1));
}
function weakKey(k) { const t = S.tests.at(-1); if (!t) return null; return SPEC[k].key.filter(q => (t.scores || {})[q] != null && (t.scores || {})[q] <= 2).sort((a, b) => t.scores[a] - t.scores[b])[0] || null; }
function specSession(k, i, L) {
  const s = SPEC[k].seances[i], adj = [];
  const items = s.slots.map(sl => { const l = qLvl(sl.q, L); const it = JSON.parse(JSON.stringify(sl.v[l - 1])); if (l !== L) { it.adj = l > L ? 'up' : 'down'; adj.push({ q: sl.q, l, mv: it.mv }); } return it; });
  const wq = weakKey(k);
  if (wq) { const it = JSON.parse(JSON.stringify(QFIX[wq].v[Math.min(L, 2) - 1])); if (!items.some(x => x.mv === it.mv)) { it.fix = wq; items.push(it); } }
  return { nom: `${s.nom} · ${LV[L]}`, sport: s.sport, items, lvl: L, adj, fix: wq };
}
function specSeances(k) { const L = specLevel(k); return tendonSpec(SPEC[k].seances.map((_, i) => specSession(k, i, L)), k, L); }
function setSpecLvl(k, l) { S.specLvl = S.specLvl || {}; if (l === recLevel()) delete S.specLvl[k]; else S.specLvl[k] = l; save(); haptic(8); openSpec(k, true); }
function openSpec(k, re) {
  const s = SPEC[k], L = specLevel(k), rec = recLevel(), t = S.tests.at(-1), wq = weakKey(k);
  const S0 = specSeances(k).map(x => personalize(x));
  READY = S0.map(x => ({ s: x }));
  const sc = q => t && (t.scores || {})[q] != null ? ` (${(t.scores || {})[q]}/5)` : '';
  let h = `<div class="row" style="gap:12px"><div style="font-size:40px">${s.ic}</div><div style="flex:1"><h2 style="margin:0">Préparation ${esc(s.nom)}</h2><div class="mu small">${esc(SPCAT[s.cat])}</div></div></div>
    <label class="f" style="margin-top:14px">Niveau de la préparation</label>
    <div class="seg lv3">${[1, 2, 3].map(l => `<button class="${L === l ? 'on' : ''}" onclick="setSpecLvl('${k}',${l})">${LV[l]}${l === rec && t ? '<i>conseillé</i>' : ''}</button>`).join('')}</div>
    <div class="tip" style="margin-top:10px">${t ? `🧪 D’après votre test (${esc(t.levelTxt)}), le niveau conseillé est <b>${LV[rec]}</b>. Chaque exercice est ensuite ajusté selon la qualité qu’il travaille : ${s.key.map(q => esc(QUAL[q]) + sc(q)).join(', ')}.` : '🧪 Faites le test de capacités pour obtenir un niveau conseillé et des exercices ajustés à vos points forts et faibles. <a onclick="closeSheet();startTest()" style="color:var(--ac2);font-weight:700">Faire le test</a>'}</div>
    ${wq ? `<div class="tip" style="margin-top:8px;border-color:rgba(245,158,11,.4);background:rgba(245,158,11,.08);color:#fde68a">🎯 Point faible détecté : <b>${esc(QUAL[wq])}</b>${sc(wq)}. Un exercice ciblé est ajouté à chaque séance.</div>` : ''}
    <div class="grid2" style="margin-top:12px"><div class="kpi"><div class="l">Qualités clés</div><div class="small" style="margin-top:4px">${esc(s.qual)}</div></div>
    <div class="kpi" style="border-color:rgba(244,63,94,.35)"><div class="l" style="color:#fda4af">Zones à protéger</div><div class="small" style="margin-top:4px">${esc(s.risques)}</div></div></div>
    <h3 class="sec">Séances · ${LV[L]}</h3>${S0.map((x, i) => `<div class="kpi" style="margin-top:8px"><div class="row" style="justify-content:space-between"><b>${SPORTS[x.sport].ic} ${esc(x.nom)}</b><span class="row" style="gap:6px"><button class="btn sm" onclick="shareSession(READY[${i}].s)" aria-label="Partager">🔗</button><button class="btn sm pri" onclick="closeSheet();startReady(${i})">${ic('play')}</button></span></div>
      <div class="spl">${x.items.map(it => `<div class="spi" onclick="openMv('${it.mv}',1)">${mvImg(it.mv, 'thumb')}<span><b>${esc(mvName(it))}</b><small>${typeof it.sets === 'number' ? it.sets + ' × ' + (it.sec ? it.sec + ' s' : it.reps) : ''}${it.rest ? ' · repos ' + it.rest + ' s' : ''}</small></span>${it.fix ? '<em class="b fix">point faible</em>' : it.adj === 'up' ? '<em class="b up">▲ plus dur</em>' : it.adj === 'down' ? '<em class="b down">▼ plus facile</em>' : ''}</div>`).join('')}</div></div>`).join('')}
    ${S.prog && S.prog.id === 'sp_' + k ? `<div class="tip" style="margin-top:14px">✅ Préparation suivie : ${S.prog.done.length} séance(s) faite(s). Le niveau choisi s’applique aux prochaines séances.</div>` : `<button class="btn pri w" style="margin-top:14px" onclick="S.prog={id:'sp_${k}',start:today(),done:[]};save();closeSheet();go('home');toast('Préparation ${esc(s.nom)} lancée 💪')">Suivre la préparation (6 semaines, 2×/sem.)</button>`}
    <h3 class="sec">Conseils</h3><ul class="small" style="padding-left:18px;line-height:1.5">${s.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    ${s.src && s.src.length ? `<p class="mu tiny" style="margin-top:12px">Sources : ${s.src.map(([a, u]) => `<a href="${u}" target="_blank" rel="noopener" style="color:var(--ac2)">${esc(a)}</a>`).join(' · ')}</p>` : ''}
    <p class="mu tiny">En cas de douleur ou de blessure, demandez l’avis d’un kiné ou d’un médecin. Les exercices avancés (pont de lutte, équilibre sur les mains…) se pratiquent idéalement avec un encadrement.</p>`;
  const sh = re && $('#sheetBg .sheet'); if (sh) { const st = sh.scrollTop; sh.innerHTML = '<div class="grab"></div>' + h; sh.scrollTop = st; } else sheet(h);
}
// adapte une séance aux résultats du test (répétitions, durées, allures)
function personalize(s) {
  const t = S.tests.at(-1); if (!t) return healthFilter(filterPain(applyPhase(objAdjust(s)))); const R = t.res;
  if (s.items) s.items.forEach(it => {
    if (it.mv === 'pompe' && R.pompes) it.reps = clamp(Math.round(R.pompes * .6), 3, 40);
    if (it.mv === 'tractions' && R.tractions != null) it.reps = R.tractions >= 2 ? clamp(Math.round(R.tractions * .6), 1, 15) : 3;
    if (it.mv === 'gainage' && R.gainage && it.sec) it.sec = clamp(Math.round(R.gainage * .5 / 5) * 5, 15, 120);
    if (it.mv === 'gainlat' && R.gainage && it.sec) it.sec = clamp(Math.round(R.gainage * .35 / 5) * 5, 15, 60);
    if (it.mv === 'goblet' && R.squats && !S.profile.mat.some(m => m === 'halteres' || m === 'salle')) it.reps = clamp(Math.round(R.squats * .4), 8, 30);
  });
  const vma = t.info && t.info.vma;
  if (s.blocks && vma && s.sport === 'course') s.blocks = s.blocks.map(b => ({ ...b, d: b.d + (/endurance|footing|course lente|continue/i.test(b.d) ? ` (≈ ${pace(60 / (vma * .7))}/km)` : /VMA|30\/30/i.test(b.d) ? ` (≈ ${pace(60 / vma)}/km)` : /seuil|allure 10 km/i.test(b.d) ? ` (≈ ${pace(60 / (vma * .87))}/km)` : '') }));
  return healthFilter(filterPain(applyPhase(objAdjust(s))));
}

// ===================== PROFIL & OBJECTIFS =====================
function goalProgress(g, off = 0) {
  const w = weekStats(off), L = w.L.filter(x => !x.pen && (g.sport === 'all' || x.sport === g.sport));
  const v = g.type === 'km' ? L.reduce((a, x) => a + distKm(x), 0) : g.type === 'minutes' ? L.reduce((a, x) => a + (+x.dur || 0), 0) : L.length;
  return { v, p: clamp(v / g.target, 0, 1) };
}
function profilRaw() {
  const first = S.sessions.length ? monday(parseD(S.sessions.map(x => x.date).sort()[0])) : new Date(), P = S.profile, rate = (() => { let ok = 0, n = 0; for (let w = 1; w <= 8; w++) { if (weekStats(-w).a < first) break; S.goals.forEach(g => { n++; if (goalProgress(g, -w).p >= 1) ok++; }); } return n ? Math.round(ok / n * 100) + '<small>%</small>' : '—'; })();
  const missed = penMissed();
  let h = `<h1 class="vt">Profil</h1><div class="card"><div class="row"><div class="em" style="font-size:30px">👤</div><div style="flex:1"><b style="font-size:17px">${esc(P.prenom || 'Sportif')}</b><div class="mu small">${P.age ? P.age + ' ans · ' : ''}${OBJ[P.obj]} · ${P.jours} séances/sem.</div></div><button class="btn sm" onclick="editProfile()">${ic('edit')}</button></div>
    <div class="grid3" style="margin-top:12px"><div class="kpi"><div class="l">Séances</div><div class="v">${S.sessions.length}</div></div><div class="kpi"><div class="l">Temps total</div><div class="v" style="font-size:19px">${hmin(S.sessions.reduce((a, x) => a + (+x.dur || 0), 0))}</div></div><div class="kpi"><div class="l">Objectifs tenus</div><div class="v">${rate}</div></div></div>
    <p class="mu small" style="margin:10px 0 0" onclick="kcalInfo()">🔥 Dépense totale estimée : <b style="color:var(--tx)">${kcTxt(S.sessions.reduce((a, x) => a + kc(x), 0))}</b> · ce mois-ci ${kcTxt(S.sessions.filter(x => x.date.startsWith(today().slice(0, 7))).reduce((a, x) => a + kc(x), 0))} <span style="color:var(--ac2)">ⓘ</span></p></div>`;
  const prt = S.profile.pratique || [];
  h += '<!--§moi-->' + `<h3 class="sec">Mes sports pratiqués <a onclick="sportsPicker()">Modifier</a></h3><div class="card">${prt.length ? `<div class="chips" style="flex-wrap:wrap">${prt.map(k => `<button class="chip on" onclick="openSpec('${k}')">${SPEC[k].ic} ${SPEC[k].nom}</button>`).join('')}</div>` : '<p class="mu small" style="margin:0">Ajoutez votre sport pour recevoir une préparation spécifique.</p>'}</div>
    <h3 class="sec">Ma semaine</h3><div class="card"><p class="mu small" style="margin-top:0">Indiquez vos jours indisponibles ou chargés : les séances sont réparties automatiquement.</p><div class="grid2"><button class="btn" onclick="openPlanner(0)">📅 Cette semaine</button><button class="btn" onclick="openPlanner(1)">📅 Semaine prochaine</button></div></div>`;
  h += '<!--§theme-->' + themeCard() + '<!--§motiv-->' + `<h3 class="sec">Motivation</h3><div class="card"><label class="row" style="gap:12px;cursor:pointer"><span class="em" style="font-size:26px">🛡️</span><span style="flex:1"><b>Bannières Bogatyr</b><span class="mu small" style="display:block">Proverbes, mots et légendes du jour ; écran « Au combat ! » au départ de séance, records et victoire</span></span><input type="checkbox" style="width:24px;height:24px;accent-color:var(--ac)" ${S.manga === false ? '' : 'checked'} onchange="S.manga=this.checked;save();toast(this.checked?'💥 Bannières activées':'Bannières désactivées')"></label></div>`;
  h += '<!--§succes-->' + badgesSectionV2() + `<div class="grid2" style="margin-top:10px"><button class="btn" onclick="monthReport()">📸 Bilan du mois</button><button class="btn" onclick="shareApp()">📤 Partager l’appli</button></div>`;
  h += '<!--§entr-->' + `<h3 class="sec">Entraînement</h3><div class="grid3"><button class="btn" onclick="eventForm()">🎯 Objectif</button><button class="btn" onclick="painForm()">🩹 Douleurs</button><button class="btn" onclick="openCoach()">❤️ Zones</button></div>${eventCard()}${painNote()}` + nutritionCard();
  h += '<!--§affich-->' + `<h3 class="sec">Affichage & séance</h3><div class="card">${[['voice', '🔊 Annonces vocales pendant la séance (repos, départ)'], ['big', '🔠 Grand affichage en séance (mode salle)'], ['calm', '🌿 Réduire les animations'], ['imgOrig', '🖼️ Photos d’exercices en couleurs d’origine'], ['rirMode', '🎯 Noter l’effort en RIR / RPE (confirmés)']].map(([k, l]) => `<label class="row tgl"><span style="flex:1">${l}</span><input type="checkbox" ${S[k] ? 'checked' : ''} onchange="S.${k}=this.checked;save();render()"></label>`).join('')}
    <label class="row tgl"><span style="flex:1">🌱 Mode débutant (écrans simplifiés, « Trop dur ? », lexique)</span><input type="checkbox" ${S.easy ? 'checked' : ''} onchange="S.easy=this.checked;save();render()"></label>
    <div class="row tgl" style="cursor:pointer" onclick="cycleSheet()"><span style="flex:1">🌸 Suivi du cycle menstruel (facultatif)</span><span class="mu small">${S.cycle ? 'activé ›' : 'désactivé ›'}</span></div>
    <label class="row tgl"><span style="flex:1">☀️ Écran toujours allumé pendant les séances et les tests</span><input type="checkbox" ${S.noAwake ? '' : 'checked'} onchange="S.noAwake=!this.checked;save();if(S.noAwake)awakeOff()"></label>
    <label class="row tgl"><span style="flex:1">☀️ Écran toujours allumé dès que l’appli est ouverte <small class="mu">(consomme un peu plus de batterie)</small></span><input type="checkbox" ${S.awakeAll ? 'checked' : ''} onchange="S.awakeAll=this.checked;save();S.awakeAll?awakeOn():awakeOff()"></label></div>`;
  h += '<!--§connex-->' + `<h3 class="sec">Connexions & coach</h3>${stravaCard()}<div class="card"><div class="grid2"><button class="btn" onclick="openConnect()">⌚ Garmin & Strava</button><button class="btn" onclick="openCoach()">🤖 Coach${aiOn() ? ' IA ✓' : ''}</button></div><p class="mu tiny" style="margin:8px 0 0">${S.sessions.filter(x => x.ext).length} activité(s) importée(s) · IA ${aiOn() ? 'activée' : 'non activée (facultative)'}</p></div>`;
  h += '<!--§sante-->' + healthSection() + '<!--§corps-->' + bodySection() + '<!--§duo-->' + partnersHtml() + '<!--§rappels-->' + remindSection();
  h += '<!--§goals-->' + `<h3 class="sec">Objectifs de la semaine <a onclick="goalForm()">+ Ajouter</a></h3>`;
  h += S.goals.map(g => { const r = goalProgress(g); return `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(g.titre)}</b><span><button class="btn sm ghost" onclick="goalForm('${g.id}')" aria-label="Modifier">✏️</button><button class="btn sm ghost" onclick="S.goals=S.goals.filter(x=>x.id!=='${g.id}');save();render()" aria-label="Supprimer">${ic('trash')}</button></span></div>
    <div class="pbar" style="margin:10px 0 6px"><i style="width:${r.p * 100}%"></i></div><div class="row" style="justify-content:space-between"><span class="mu small">${g.type === 'km' ? r.v.toFixed(1) : Math.round(r.v)} / ${g.target} ${g.type === 'km' ? 'km' : g.type === 'minutes' ? 'min' : 'séances'}</span>${r.p >= 1 ? '<span class="pill ok">Réussi ✓</span>' : `<span class="pill dan">Pénalité : ${esc(g.penalite || '—')}</span>`}</div></div>`; }).join('') || '<div class="card empty">Aucun objectif.</div>';
  h += penCard(missed);
  h += '<!--§tests-->' + `<h3 class="sec">Tests de capacités</h3><button class="btn w" style="margin-bottom:8px" onclick="knownStats()">✍️ Entrer mes chiffres connus (FTP, VMA, 1RM, chronos…)</button>${testEvo()}${tmodSection()}${retestDue() ? '<div class="tip" style="margin-bottom:8px">🧪 Votre dernier test date de plus de 6 semaines : refaites-le pour mesurer vos progrès.</div>' : ''}${S.tests.length ? S.tests.map((t, i) => `<button class="li" onclick="showTest(${i})"><span class="em">🧪</span><span class="t"><b>${t.levelTxt || NIV[t.level] || 'Test'}${t.avg != null ? ' · ' + (+t.avg).toFixed(1).replace('.', ',') + '/5' : ''}</b><small>${fmtDate(t.date, { day: 'numeric', month: 'long', year: 'numeric' })}</small></span>${ic('right')}</button>`).reverse().join('') : ''}<button class="btn w" style="margin-top:8px" onclick="startTest()">${ic('test')}${S.tests.length ? 'Refaire le test (conseillé toutes les 6 semaines)' : 'Faire le test'}</button>`;
  h += '<!--§data-->' + `<h3 class="sec">Données</h3><button class="btn pri w" style="min-height:56px;flex-direction:column;gap:2px" onclick="exportData()"><b>💾 Tout sauvegarder (un seul fichier)</b><small style="font-weight:500;opacity:.85">Toutes les séances, programmes, tests, pesées, photos, tracés GPS, réglages · chiffrement par mot de passe possible</small></button><label class="btn w" style="cursor:pointer;margin:8px 0 14px">⬆️ Restaurer une sauvegarde<input type="file" accept=".json,application/json" hidden onchange="importData(this.files[0])"></label><button class="li" onclick="pdfSheet()"><span class="em">📄</span><span class="t"><b>Bilan mensuel en PDF</b><small>Un résumé lisible d’un mois (ce n’est pas une sauvegarde)</small></span>${ic('right')}</button><div class="card"><p class="mu small" style="margin-top:0">Vos données restent sur cet appareil (<a onclick="privacySheet()">en savoir plus</a>). Sauvegardez-les dans Fichiers, iCloud Drive ou par AirDrop (photos incluses). Dernière sauvegarde fichier : <b>${S.lastBackup ? fmtDate(S.lastBackup, { day: 'numeric', month: 'long' }) : 'jamais'}</b>.</p><div id="svSt" style="margin:-2px 0 10px"></div><div class="grid2" style="margin-bottom:8px"><button class="btn" onclick="qrSendSheet()">📤 Envoyer (QR)</button><button class="btn" onclick="qrRecvSheet()">📥 Recevoir (QR)</button></div>
    <button class="btn ghost w" style="margin-top:8px" onclick="privacySheet()">🔒 Confidentialité et accords</button><button class="btn ghost w" style="margin-top:8px" onclick="bugReport()">🐞 Signaler un problème</button><button class="btn dan w" style="margin-top:8px" onclick="wipeAll()">🗑 Supprimer toutes mes données (téléphone + serveur)</button></div>
    <p class="mu tiny" style="text-align:center;margin:18px 0">Bogatyr v${APP_VERSION} · données sur votre téléphone, rien n’est envoyé sans votre accord · <a onclick="privacySheet()">confidentialité</a> · <a href="mentions-legales.html" target="_blank">mentions légales</a><br>Photos d’exercices : free-exercise-db (domaine public) · Planche anatomique : react-body-highlighter (MIT, © GV79)</p>`;
  return h;
}
function editProfile() {
  const P = S.profile;
  sheet(`<h2>Mon profil</h2><div class="grid2"><label class="f">Prénom<input class="in" id="pP" value="${esc(P.prenom)}"></label>${birthInput('pA')}</div>
    <label class="f">Objectif<select class="in" id="pO">${Object.entries(OBJ).map(([k, v]) => `<option value="${k}" ${P.obj === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="f">Séances visées par semaine<input class="in" type="number" min="1" max="7" id="pJ" value="${P.jours}"></label>
    <label class="f">Temps par séance (échauffement compris)<select class="in" id="pMin"><option value="">Pas de préférence</option>${[30, 45, 60, 75, 90].map(n => `<option value="${n}" ${+P.min === n ? 'selected' : ''}>${n} min</option>`).join('')}</select></label>
    <button class="btn pri w" style="margin-top:14px" onclick="if(!birthRead('pA'))return;Object.assign(S.profile,{prenom:$('#pP').value.trim(),obj:$('#pO').value,jours:clamp(+$('#pJ').value||3,1,7),min:+$('#pMin').value||undefined});save();closeSheet();render()">Enregistrer</button>`);
}
function goalForm(id) {
  const g = id ? S.goals.find(x => x.id === id) : null, o = (v, cur, lab) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${lab}</option>`;
  sheet(`<h2>${g ? 'Modifier l’objectif' : 'Nouvel objectif hebdo'}</h2><label class="f">Type<select class="in" id="gT">${o('seances', g && g.type, 'Nombre de séances')}${o('km', g && g.type, 'Kilomètres')}${o('minutes', g && g.type, 'Minutes d’activité')}</select></label>
    <label class="f">Sport<select class="in" id="gS">${o('all', g ? g.sport : 'all', 'Tous les sports')}${Object.keys(SPORTS).map(k => o(k, g && g.sport, SPORTS[k].nom)).join('')}</select></label>
    <label class="f">Cible par semaine<input class="in" type="text" inputmode="decimal" id="gV" value="${g ? String(g.target).replace('.', ',') : 3}"></label>
    <label class="f">Pénalité si raté<input class="in" id="gP" maxlength="60" value="${g ? esc(g.penalite === '—' ? '' : g.penalite || '') : '1 séance bonus'}" placeholder="Ex. : 50 burpees"></label>${penChips(g ? g.penalite : '1 séance bonus')}
    <p class="mu tiny" style="margin:6px 2px 0">Écrivez la vôtre si vous voulez (« 30 tractions », « 10 min de corde »…) : l’appli la lance comme une séance quand c’est possible.</p>
    <button class="btn pri w" style="margin-top:14px" onclick="goalAdd(${g ? `'${g.id}'` : ''})">${g ? 'Enregistrer' : 'Ajouter'}</button>`);
}
function goalAdd(id) {
  const t = $('#gT').value, sp = $('#gS').value, v = +String($('#gV').value).replace(',', '.');
  if (!(v > 0) || v > (t === 'km' ? 2000 : t === 'minutes' ? 5000 : 21)) return toast(t === 'seances' ? 'Entre 1 et 21 séances par semaine' : 'Cible invalide');
  const o = { type: t, sport: sp, target: v, penalite: $('#gP').value.trim().slice(0, 60) || '—', titre: `${String(v).replace('.', ',')} ${t === 'km' ? 'km' : t === 'minutes' ? 'min' : v > 1 ? 'séances' : 'séance'}${sp === 'all' ? '' : ' de ' + SPORTS[sp].nom.toLowerCase()} par semaine` };
  const g = id && S.goals.find(x => x.id === id); if (g) Object.assign(g, o); else S.goals.push({ id: uid(), ...o }); save(); closeSheet(); render(); toast(g ? '✅ Objectif modifié' : '✅ Objectif ajouté');
}

// ===================== CORPS : POIDS, MENSURATIONS, PHOTOS =====================
const MES = { poids: ['Poids', 'kg'], taille_t: ['Tour de taille', 'cm'], hanches: ['Hanches', 'cm'], poitrine: ['Poitrine', 'cm'], bras: ['Bras', 'cm'], cuisse: ['Cuisse', 'cm'], mg: ['Masse grasse', '%'] };
let bodyM = 'poids';
function bodySection() {
  const B = [...S.body].sort((a, b) => a.date.localeCompare(b.date)), keys = Object.keys(MES).filter(k => B.some(b => b[k] != null && b[k] !== ''));
  if (!keys.includes(bodyM)) bodyM = keys[0] || 'poids';
  let h = `<h3 class="sec" id="corps">Corps & mensurations <a onclick="bodyForm()">+ Mesure</a></h3>` + mesLine();
  if (!B.length) return h + `<div class="card empty"><div class="e">⚖️</div>Notez votre poids et vos mensurations (et des photos) pour suivre votre transformation.<br><button class="btn pri" style="margin-top:12px" onclick="bodyForm()">${ic('plus')}Première mesure</button></div>`;
  const first = B.find(b => b[bodyM] != null && b[bodyM] !== ''), last = [...B].reverse().find(b => b[bodyM] != null && b[bodyM] !== ''), d = last && first ? last[bodyM] - first[bodyM] : 0;
  const P = S.profile, imc = last && last.poids && P.taille ? last.poids / (P.taille / 100) ** 2 : 0;
  h += `<div class="card"><div class="chips" style="margin-bottom:10px">${keys.map(k => `<button class="chip ${k === bodyM ? 'on' : ''}" onclick="bodyM='${k}';render()">${MES[k][0]}</button>`).join('')}</div>
    <div class="grid3"><div class="kpi"><div class="l">Actuel</div><div class="v">${last ? String(last[bodyM]).replace('.', ',') : '—'}<small> ${MES[bodyM][1]}</small></div></div>
    <div class="kpi"><div class="l">Évolution</div><div class="v" style="color:${d <= 0 ? 'var(--ac2)' : '#fbbf24'}">${d > 0 ? '+' : ''}${d.toFixed(1).replace('.', ',')}<small> ${MES[bodyM][1]}</small></div></div>
    <div class="kpi"><div class="l">${imc ? 'IMC' : 'Mesures'}</div><div class="v">${imc ? imc.toFixed(1).replace('.', ',') : B.length}</div></div></div>
    <canvas class="ch" id="bodyChart" height="180" style="margin-top:10px"></canvas></div>`;
  const ph = B.filter(b => b.photo);
  h += `<div class="card"><div class="row" style="justify-content:space-between"><b>📸 Photos de progression</b><span class="row" style="gap:6px"><button class="btn sm" onclick="photoMonthSheet()">📸 Photo du mois</button>${ph.length >= 2 ? `<button class="btn sm" onclick="overlayForm('${(ph.at(-1).pose || 'face')}')">Avant / après</button>` : ''}</span></div>
    ${ph.length ? `<div class="thumbs">${ph.slice(-8).reverse().map(b => `<button class="th" onclick="viewPhoto('${b.id}')"><img data-ph="${b.photo}" alt=""><span>${fmtDate(b.date, { day: 'numeric', month: 'short' })}</span></button>`).join('')}</div>` : '<p class="mu small">Ajoutez une photo à vos mesures (même pose, même lumière) pour comparer.</p>'}</div>`;
  h += [...B].reverse().slice(0, 6).map(b => `<div class="li" style="cursor:default"><span class="em">⚖️</span><span class="t"><b>${fmtDate(b.date, { day: 'numeric', month: 'long', year: 'numeric' })}</b><small>${Object.keys(MES).filter(k => b[k] != null && b[k] !== '').map(k => `${MES[k][0]} ${String(b[k]).replace('.', ',')} ${MES[k][1]}`).join(' · ')}${b.photo ? ' · 📸' : ''}</small></span><button class="btn sm ghost" onclick="if(confirm('Supprimer cette mesure ?')){delPhoto('${b.photo || ''}');S.body=S.body.filter(x=>x.id!=='${b.id}');save();render()}">${ic('trash')}</button></div>`).join('');
  h += mesMonthly();
  return h;
}
function bodyChart() { const c = $('#bodyChart'); if (!c) return; const B = [...S.body].filter(b => b[bodyM] != null && b[bodyM] !== '').sort((a, b) => a.date.localeCompare(b.date)); drawLine(c, B.map(b => [b.date, +b[bodyM]]), '#22c55e', false, true); }
function bodyForm() {
  const last = [...S.body].sort((a, b) => a.date.localeCompare(b.date)).at(-1) || {};
  sheet(`<h2>Nouvelle mesure</h2><p class="mu small">Mesurez-vous le matin, à jeun, dans les mêmes conditions. Tout est facultatif sauf la date.</p>
    <label class="f">Date<input class="in" type="date" max="${today()}" id="bD" value="${today()}"></label>
    <div class="grid2">${Object.entries(MES).map(([k, [n, u]]) => `<label class="f">${n} (${u})<input class="in" type="number" step="0.1" inputmode="decimal" id="b_${k}" placeholder="${last[k] != null ? String(last[k]).replace('.', ',') : ''}"></label>`).join('')}</div>
    <label class="btn w" style="margin-top:14px;cursor:pointer">📸 Ajouter une photo<input type="file" accept="image/*" hidden onchange="pickPhoto(this.files[0])"></label><div id="bPh" class="mu small" style="text-align:center;margin-top:6px"></div>
    <button class="btn pri w" style="margin-top:12px" onclick="bodySave()">${ic('check')}Enregistrer</button>`);
}
let pendingPhoto = null;
async function pickPhoto(f) {
  if (!f) return; try {
    const url = URL.createObjectURL(f), img = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = url; });
    const k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    pendingPhoto = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); $('#bPh').innerHTML = `<img src="${URL.createObjectURL(pendingPhoto)}" style="max-height:140px;border-radius:12px;margin-top:6px">`;
  } catch (e) { toast('Photo illisible'); }
}
async function bodySave() {
  const b = { id: uid(), date: $('#bD').value || today() }; let any = false, err = '';
  if (b.date > today()) return toast('La date ne peut pas être dans le futur');
  Object.keys(MES).forEach(k => { const r = bodyNum(k, $('#b_' + k).value); if (r.err) err = err || r.err; else if (r.v !== '') { b[k] = r.v; any = true; } });
  if (err) return toast(err, 3500);
  if (b.poids && S.profile.taille) { const bad = bodyCheck(S.profile.taille, b.poids); if (bad) return toast(bad, 4000); }
  if (b.poids && !bodyJump(b.poids, b.date)) return;
  if (!any && !pendingPhoto) return toast('Indiquez au moins une mesure ou une photo');
  if (pendingPhoto) { b.photo = 'ph_' + b.id; await idbPut(b.photo, pendingPhoto); pendingPhoto = null; }
  if (b.poids) S.profile.poids = b.poids;
  S.body.push(b); save(); closeSheet(); lastKey = ''; render(); toast('Mesure enregistrée ✅'); haptic(15);
}
// photos : IndexedDB (trop lourdes pour le stockage simple)
function idb() { return new Promise((r, j) => { const q = indexedDB.open('apexfit', 1); q.onupgradeneeded = () => q.result.createObjectStore('ph'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); }); }
async function idbPut(k, v) { const d = await idb(); return new Promise((r, j) => { const t = d.transaction('ph', 'readwrite'); t.objectStore('ph').put(v, k); t.oncomplete = r; t.onerror = () => j(t.error); }); }
async function idbGet(k) { const d = await idb(); return new Promise(r => { const q = d.transaction('ph').objectStore('ph').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); }
function delPhoto(k) { if (!k) return; idb().then(d => d.transaction('ph', 'readwrite').objectStore('ph').delete(k)).catch(() => {}); }
const urlCache = {};
async function photoURL(k) { if (urlCache[k]) return urlCache[k]; const b = await idbGet(k); return b ? (urlCache[k] = URL.createObjectURL(b)) : ''; }
function loadThumbs() { $$('img[data-ph]').forEach(async i => { i.src = await photoURL(i.dataset.ph); }); }
async function viewPhoto(id) { const b = S.body.find(x => x.id === id); sheet(`<h2>${fmtDate(b.date, { day: 'numeric', month: 'long', year: 'numeric' })}</h2><img src="${await photoURL(b.photo)}" style="width:100%;border-radius:16px;margin-top:8px"><p class="mu small">${Object.keys(MES).filter(k => b[k] != null).map(k => `${MES[k][0]} ${String(b[k]).replace('.', ',')} ${MES[k][1]}`).join(' · ')}</p>`); }
async function compareForm(i0, i1) {
  const ph = [...S.body].filter(b => b.photo).sort((a, b) => a.date.localeCompare(b.date)); const A = ph[i0 ?? 0], B = ph[i1 ?? ph.length - 1];
  const opt = sel => ph.map((b, i) => `<option value="${i}" ${b === sel ? 'selected' : ''}>${fmtDate(b.date, { day: 'numeric', month: 'short', year: '2-digit' })}</option>`).join('');
  const dw = A.poids && B.poids ? B.poids - A.poids : null;
  sheet(`<h2>Avant / après</h2><div class="grid2"><select class="in" id="cA" onchange="compareForm(+this.value,+$('#cB').value)">${opt(A)}</select><select class="in" id="cB" onchange="compareForm(+$('#cA').value,+this.value)">${opt(B)}</select></div>
    <div class="cmp" id="cmp"><img src="${await photoURL(B.photo)}"><img id="cmpA" src="${await photoURL(A.photo)}" style="clip-path:inset(0 50% 0 0)"><div class="cmpBar" id="cmpBar"></div>
    <span class="cmpL">Avant</span><span class="cmpR">Après</span></div><input type="range" min="0" max="100" value="50" oninput="$('#cmpA').style.clipPath='inset(0 '+(100-this.value)+'% 0 0)';$('#cmpBar').style.left=this.value+'%'">
    ${dw != null ? `<p class="small" style="text-align:center">Poids : <b>${String(A.poids).replace('.', ',')} → ${String(B.poids).replace('.', ',')} kg</b> (${dw > 0 ? '+' : ''}${dw.toFixed(1).replace('.', ',')} kg) en ${Math.round((parseD(B.date) - parseD(A.date)) / 864e5)} jours</p>` : ''}`);
}
function spark(c, v) {
  if (!c || v.length < 2) return; const x = c.getContext('2d'), W = c.width, H = c.height, mn = Math.min(...v), mx = Math.max(...v), r = mx - mn || 1;
  const P = v.map((y, i) => [4 + i * (W - 8) / (v.length - 1), H - 6 - (y - mn) / r * (H - 12)]);
  x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.strokeStyle = v.at(-1) <= v[0] ? '#4ade80' : '#fbbf24'; x.lineWidth = 4; x.lineJoin = 'round'; x.stroke();
  const [a, b] = P.at(-1); x.beginPath(); x.arc(a, b, 5, 0, 7); x.fillStyle = x.strokeStyle; x.fill();
}

// ===================== RAPPELS =====================
const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'], ICSD = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
function remindSection() {
  const R0 = S.remind;
  return `<h3 class="sec">Rappels de séance</h3><div class="card"><p class="mu small" style="margin-top:0">${R0 ? `Jours : <b style="color:var(--tx)">${R0.days.map(d => JOURS[d]).join(', ')}</b> à <b style="color:var(--tx)">${R0.time}</b>` : 'Choisissez vos jours et votre heure d’entraînement : l’appli les ajoute à votre calendrier avec une alerte.'}</p>
    <button class="btn w ${R0 ? '' : 'pri'}" onclick="remindForm()">🔔 ${R0 ? 'Modifier les rappels' : 'Programmer mes rappels'}</button></div>`;
}
function remindForm() {
  const R0 = S.remind || { days: defaultDays(), time: '18:30', alert: 15 };
  sheet(`<h2>Rappels de séance</h2><p class="mu small">Les rappels sont ajoutés au <b>calendrier de votre téléphone</b> : vous recevez une alerte même appli fermée.</p>
    <label class="f">Jours d’entraînement</label><div class="chips" style="flex-wrap:wrap" id="rD">${JOURS.map((j, i) => `<button class="chip ${R0.days.includes(i) ? 'on' : ''}" data-d="${i}" onclick="this.classList.toggle('on')">${j}</button>`).join('')}</div>
    <div class="grid2"><label class="f">Heure<input class="in" type="time" id="rT" value="${R0.time}"></label><label class="f">Alerte<select class="in" id="rA">${[[0, 'À l’heure'], [15, '15 min avant'], [30, '30 min avant'], [60, '1 h avant']].map(([v, l]) => `<option value="${v}" ${R0.alert === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <button class="btn pri w" style="margin-top:14px" onclick="remindSave()">📅 Ajouter à mon calendrier</button>
    ${S.remind ? `<button class="btn dan w" style="margin-top:8px" onclick="S.remind=null;save();closeSheet();render();toast('Rappels désactivés dans l’appli (supprimez aussi l’événement du calendrier)')">Désactiver les rappels</button>` : ''}
    <p class="mu tiny" style="margin-top:10px">Sur iPhone : touchez le fichier téléchargé puis « Ajouter tout ». Pour changer d’horaire, supprimez l’ancien événement « Bogatyr » de votre calendrier.</p>`);
}
function remindSave() {
  const days = $$('#rD .chip.on').map(b => +b.dataset.d).sort(); if (!days.length) return toast('Choisissez au moins un jour');
  S.remind = { days, time: $('#rT').value || '18:30', alert: +$('#rA').value }; save();
  const [hh, mm] = S.remind.time.split(':').map(Number), d = new Date(); d.setHours(hh, mm, 0, 0);
  while (!days.includes((d.getDay() + 6) % 7) || d < new Date()) d.setDate(d.getDate() + 1);
  const f = x => `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`, now = new Date();
  const p = S.prog && PROGRAMS.find(x => x.id === S.prog.id);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bogatyr//FR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:apexfit-rappel-${uid()}@apexfit`, `DTSTAMP:${f(now)}`, `DTSTART:${f(d)}`, 'DURATION:PT1H',
    `RRULE:FREQ=WEEKLY;BYDAY=${days.map(i => ICSD[i]).join(',')}`, `SUMMARY:💪 Séance Bogatyr${p ? ' — ' + p.nom : ''}`, `DESCRIPTION:Ouvrez Bogatyr pour démarrer votre séance : ${location.href.split('#')[0]}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:C’est l’heure de votre séance Bogatyr 💪', `TRIGGER:-PT${S.remind.alert}M`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'bogatyr-rappels.ics'; document.body.appendChild(a); a.click(); a.remove();
  closeSheet(); lastKey = ''; render(); toast('📅 Fichier calendrier créé : ouvrez-le pour ajouter les rappels', 4500);
}

// ===================== INTERACTIONS DYNAMIQUES =====================
const haptic = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const reduced = () => !!S.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastKey = '';
function enhance() {
  const key = route.v + (route.sp || '') + (route.v === 'sport' ? spTab : '') + (route.v === 'programmes' ? progF : '');
  const fresh = key !== lastKey; lastKey = key;
  if (fresh && !reduced()) {
    [...$('#view').children].forEach((el, i) => { el.style.setProperty('--i', Math.min(i, 12)); el.classList.add('rise'); });
    countUp(); fillBars(); ringFill();
    if ($('#weekChart')) { const t0 = performance.now(); const st = t => { const k = Math.min(1, (t - t0) / 700); weekChart(1 - Math.pow(1 - k, 3)); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }
  }
  const cal = $('#view .cal'); if (cal) swipeCal(cal.parentElement);
  $$('#view .li[onclick^="openSession"]').forEach(swipeDelete);
}
// chiffres qui défilent jusqu'à leur valeur
function countUp() {
  $$('#view .kpi .v, #view .ring b, #view .hero [data-count]').forEach(el => {
    const tn = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent)); if (!tn) return;
    const m = tn.textContent.match(/(\d+(?:[.,]\d+)?)/); if (!m) return;
    const target = parseFloat(m[1].replace(',', '.')), dec = (m[1].split(/[.,]/)[1] || '').length, pre = tn.textContent.slice(0, m.index), post = tn.textContent.slice(m.index + m[1].length);
    if (!target) return; const t0 = performance.now(), D = 800;
    const st = t => { const k = Math.min(1, (t - t0) / D), v = target * (1 - Math.pow(1 - k, 3)); tn.textContent = pre + v.toFixed(dec) + post; if (k < 1) requestAnimationFrame(st); };
    requestAnimationFrame(st);
  });
}
function fillBars() { $$('#view .pbar i').forEach(i => { const w = i.style.width; i.style.width = '0'; requestAnimationFrame(() => requestAnimationFrame(() => { i.style.width = w; })); }); }
function ringFill() { const r = $('#view .ring'); if (!r) return; const p = +getComputedStyle(r).getPropertyValue('--p') || 0, t0 = performance.now(); const st = t => { const k = Math.min(1, (t - t0) / 900); r.style.setProperty('--p', (p * (1 - Math.pow(1 - k, 3))).toFixed(1)); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }
// calendrier : balayer pour changer de mois
function swipeCal(box) {
  if (box.dataset.sw || box.closest('.hcar')) return; box.dataset.sw = 1; let x0 = null, y0 = 0;
  box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + (dx < 0 ? 1 : -1), 1); haptic(8); render(); const c = $('#view .cal'); if (c) c.classList.add(dx < 0 ? 'slideL' : 'slideR'); } });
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
// confettis
function confetti(n = 100) {
  if (reduced()) return; const c = document.createElement('canvas'), W = c.width = innerWidth * 2, H = c.height = innerHeight * 2, x = c.getContext('2d');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:300'; document.body.appendChild(c);
  const col = ['#22c55e', '#4ade80', '#14b8a6', '#facc15', '#818cf8', '#f472b6', '#fb923c'];
  const P = Array.from({ length: n }, () => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .55, vx: (Math.random() - .5) * 34, vy: -Math.random() * 46 - 18, r: Math.random() * 10 + 6, a: Math.random() * 6, va: (Math.random() - .5) * .4, c: col[Math.random() * col.length | 0] }));
  const t0 = performance.now(); const st = t => { x.clearRect(0, 0, W, H); P.forEach(p => { p.vy += 1.4; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
    if (t - t0 < 2200) requestAnimationFrame(st); else c.remove(); }; requestAnimationFrame(st);
}
// petite vibration à chaque bouton (Android ; ignoré sur iPhone)
document.addEventListener('pointerdown', e => { if (e.target.closest('button, .li, .sp, .d, .block')) haptic(6); }, { passive: true });

// ===================== DÉMARRAGE =====================
if (!window.__TEST__) {

$('#nav').innerHTML = `<button data-v="home" onclick="go('home')">${ic('home')}Accueil</button><button data-v="programmes" onclick="go('programmes')">${ic('dumb')}S’entraîner</button>
  <button class="plus" onclick="plusMenu()" aria-label="Nouvelle séance">${ic('plus')}</button><button data-v="sports" onclick="go('sports')">${ic('trend')}Progrès</button><button data-v="profil" onclick="go('profil')">${ic('user')}Profil</button>`;
save(); ageSync(true); render(); checkBadges(true); addBadges(); ZRE.ventre = /crunch|sit-up|relevé|roue abdo|v-up|jackknife|portefeuille|dragon|hollow/; mvZoneCacheReset(); rescoreTests(); if (S.awakeAll) awakeOn(); if (!S.health && !S.sessions.length && !S.profile.start) { if (!SHARED_IN) setTimeout(() => (!STANDALONE() && !S.landSeen ? landingShow() : onboardStart()), 600); } inviteLinks(); setTimeout(() => { coachMsgCheck(); socSoon(); if (S.myCoach && Date.now() - (S.myCoach.sent || 0) > 6 * 36e5) coachShare(1); }, 3000); urlAction(); storageBoot(); setTimeout(friendHash, 900); window.addEventListener('hashchange', friendHash); gpsResumeCheck(); setTimeout(stravaBoot, 2000); setTimeout(() => { syncCheck(); pushRefresh(); }, 2500); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { syncCheck(); coachMsgCheck(); if (STV().on && Date.now() - (STV().at || 0) > 9e5) stravaSync(); } else if (S.syncCode && S.syncT !== S._ts) syncUp(); }); setTimeout(() => checkUpdate(0), 4000); if (/[?&]maj=/.test(location.search)) { try { history.replaceState(null, '', location.pathname); } catch (e) {} setTimeout(() => toast(`✅ Bogatyr mise à jour : version ${APP_VERSION}`, 3500), 800); } if (S.customProg || (S.prog && S.prog.id === 'custom')) customProgInstall(); runPlanInstall(); bikePlanInstall(); triPlanInstall(); render(); checkDefi().then(d => d || checkShared()); window.addEventListener('hashchange', () => checkDefi().then(d => d || checkShared()));
window.addEventListener('resize', () => { if (route.v === 'home') weekChart(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
