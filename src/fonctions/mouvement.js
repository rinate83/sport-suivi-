// ===================== v30.0 : LE MOUVEMENT, UNE SEULE RÈGLE =====================
// Demande de Nat (28/12/2026) : appli fluide, sans changer le design. Un mouvement répond à une question : où je vais, qu’est-ce qui a changé, mon geste est-il pris en compte.
// Une courbe (--ease / mvEase), une variante élastique (--spring) réservée aux boutons et aux cartes glissées. Écrans 180 à 240 ms, boutons 120 à 180 ms, chiffres et anneaux 800 ms, graphiques 700 ms.
// Rien ne bloque : le contenu est toujours posé dans son état final, le mouvement s’ajoute par-dessus. reduced() (réglage Calme ou réglage du téléphone) : aucun mouvement.
const MV = { r: null, an: null, skip: 0, seen: new Map(), done: new Set() }, MV_E = 'cubic-bezier(.25,.8,.25,1)', MV_S = 'cubic-bezier(.3,1.35,.5,1)';
// la même courbe que --ease, pour ce qui se dessine image par image (chiffres, anneaux, graphiques)
function mvEase(x) { if (x <= 0) return 0; if (x >= 1) return 1; let a = 0, b = 1, t = x; for (let i = 0; i < 18; i++) { t = (a + b) / 2; const u = 1 - t; if (3 * u * u * t * .25 + 3 * u * t * t * .25 + t * t * t < x) a = t; else b = t; } const u = 1 - t; return 3 * u * u * t * .8 + 3 * u * t * t + t * t * t; }
// un écran recouvert n’est pas animé : le mouvement attend d’être vu
const mvHid = el => document.hidden || [...document.querySelectorAll('#land,#onb,#igate,#live,#guide,#gps,#rcp,#anp,#ced,.rankup,#sheetBg')].some(o => !el || !o.contains(el));
// valeur de départ : 0 la première fois, l’ancienne valeur si la donnée a changé, null s’il n’y a rien à montrer
function mvFrom(key, v, el) { if (mvHid(el)) return null; const o = MV.seen.get(key); MV.seen.set(key, v); return reduced() || o === v ? null : o === undefined ? 0 : o; }
function mvRun(ms, fn, el) {
  let over = 0; const t0 = performance.now(), end = () => { if (!over) { over = 1; fn(1); } }; fn(0);
  const st = t => { if (over) return; const k = (t - t0) / ms; if (k >= 1 || (el && !el.isConnected)) return end(); fn(mvEase(k)); requestAnimationFrame(st); };
  requestAnimationFrame(st); setTimeout(end, ms + 300); // onglet en arrière-plan : la valeur finale est toujours posée
}
const mvAnim = (el, K, ms, o = {}) => el && el.animate && !reduced() ? el.animate(K, { duration: ms, easing: MV_E, ...o }) : null;
// au moment où l’élément devient visible (tout de suite s’il l’est déjà)
function mvSee(el, fn) {
  const r = el.getBoundingClientRect(); if (!r.width) return; if (r.top < innerHeight * .92 && r.bottom > 0 && r.left < innerWidth && r.right > 0) return fn(); if (typeof IntersectionObserver === 'undefined') return;
  const o = new IntersectionObserver(E => { if (E.some(e => e.isIntersecting)) { o.disconnect(); fn(); } }, { threshold: .25 }); o.observe(el);
}
// ---------- changement d’écran ----------
// niveau d’une page : 0 = onglet, 1 = sous-page, 2 = page d’une sous-page. Plus profond : avance ; moins profond : recule ; même niveau : transition neutre.
const mvDepth = r => ['home', 'programmes', 'sante', 'sports', 'profil', 'lib'].includes(r.v) ? (r.s ? 1 : 0) : ['coach', 'moncoach'].includes(r.v) && r.s ? 2 : 1;
function mvDir(a, b, back) { if (!a) return ''; const x = mvDepth(a), y = mvDepth(b); return y > x ? 'f' : y < x ? 'b' : x ? (back ? 'b' : a.v === b.v && a.s === b.s ? 't' : 'f') : 't'; }
function mvScreen(back) {
  const d = mvDir(MV.r, route, back), v = $('#view'), s = MV.skip; MV.r = { ...route }; MV.skip = 0; v.dataset.mv = d; if (MV.an) MV.an.cancel(); MV.an = null; if (!d || s || mvHid()) return;
  MV.an = d === 't' ? mvAnim(v, [{ opacity: .7 }, { opacity: 1 }], 180) : mvAnim(v, [{ transform: `translateX(${d === 'f' ? 34 : -34}px)`, opacity: .8 }, { transform: 'none', opacity: 1 }], 220);
}
// ce qui vient de changer dans un écran déjà affiché : le texte est déjà le bon, il se pose en douceur
const mvSoft = L => [...L].forEach(e => mvAnim(e, [{ opacity: .35 }, { opacity: 1 }], 240));
// fermeture d’une feuille ou d’une question : l’élément n’existe déjà plus pour l’appli (sans identifiant, inerte), il finit seulement de sortir
function mvOut(b, box, K, ms) {
  if (reduced() || document.hidden || !box || !box.animate) return b.remove();
  b.removeAttribute('id'); b.querySelectorAll('[id]').forEach(e => { if (!e.closest('defs')) e.removeAttribute('id'); }); b.classList.add('out'); b.inert = true; b.setAttribute('aria-hidden', 'true');
  b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: MV_E, fill: 'forwards' }); box.animate([{ transform: box.style.transform || 'none' }, K], { duration: ms, easing: MV_E, fill: 'forwards' }); setTimeout(() => b.remove(), ms);
}
// ---------- chiffres, barres et anneaux : une fois, puis seulement si la donnée change ----------
function mvNum(el, key) {
  const tn = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent)); if (!tn) return; const full = tn.textContent, m = full.match(/^(\D*)(\d+(?:[.,]\d+)?)(?![\d\s\u00a0\u202f]*\d)(.*)$/s); if (!m) return;
  const to = parseFloat(m[2].replace(',', '.')), sep = m[2].includes(',') ? ',' : '.', dec = (m[2].split(/[.,]/)[1] || '').length, o = mvFrom(key, to, el); if (o == null || o === to) return;
  mvRun(800, k => { if (tn.isConnected) tn.textContent = k >= 1 ? full : m[1] + (o + (to - o) * k).toFixed(dec).replace('.', sep) + m[3]; }, el);
}
function mvPage() {
  const pg = [route.v, route.s || '', route.sp || ''].join('.');
  $$('#view .kpi .v, #view .ring:not(.hg) b, #view .sc-su .sc-big, #view .moi-n b').forEach((el, i) => mvSee(el, () => mvNum(el, `n.${pg}.${i}`)));
  $$('#view .ring').forEach((r, i) => { const p = +getComputedStyle(r).getPropertyValue('--p') || 0; if (p) mvSee(r, () => { const o = mvFrom(`r.${pg}.${i}`, p, r); if (o != null) mvRun(800, k => r.style.setProperty('--p', (o + (p - o) * k).toFixed(1)), r); }); });
  $$('#view .pbar i, #view .xpbar i').forEach((e, i) => { const w = parseFloat(e.style.width) || 0; if (w) mvSee(e, () => { const o = mvFrom(`b.${pg}.${i}`, w, e); if (o != null) mvAnim(e, [{ transform: `scaleX(${Math.max(.01, o / w)})` }, { transform: 'none' }], 800); }); });
  const B = $('#view .sc-bars'); if (B) { const L = [...B.querySelectorAll('i')]; if (mvFrom('su', L.map(e => e.style.height).join(), B) != null) L.forEach(e => mvAnim(e, [{ transform: 'scaleY(.02)' }, { transform: 'none' }], 700)); }
  helmPlay(); mvWeek('#view .cal .d.cw.act', '.n', 'cal'); mvWeek('#view .hw-d.ok', '', 'hw');
}
// ---------- la semaine qui s’allume : seulement les jours où une séance est faite ; repos et reprise ne bougent pas ----------
function mvWeek(q, inner, key) {
  const L = $$(q); if (!L.length) return; mvSee(L.at(-1), () => { if (mvHid(L[0]) || !L[0].isConnected) return; const N = L.filter(e => { const k = key + e.dataset.k; if (MV.done.has(k)) return false; MV.done.add(k); return true; }); const st = Math.min(40, 140 / Math.max(1, N.length));
    N.forEach((e, i) => mvAnim(inner ? e.querySelector(inner) : e, [{ opacity: .15, transform: 'scale(.86)' }, { opacity: 1, transform: 'none' }], 150, { delay: i * st, fill: 'backwards' })); });
}
// ---------- l’arc du casque (Aujourd’hui) : la forme du logo, qui se remplit de gauche à droite ----------
const HELM_ARC = 'M51 97 C42 56 92 44 100 30 C108 44 158 56 149 97';
// reprise : part des charges retrouvée, exercice par exercice, comparée aux 6 mois d’avant la reprise. Les séries en tempo sont à part, les exercices de la zone passent d’abord. Rien à comparer : null.
function repCapa() {
  if (!repOn() || !S.reprise.since) return null; const d0 = S.reprise.since, a0 = ymdAdd(d0, -180), B = {}, A = {}, Z = repZones();
  S.sessions.forEach(s => { if (s.date < a0 || !countable(s)) return; (s.items || []).forEach(it => { if (it.soin) return; workSets(it.sets).forEach(z => { if (!(+z.kg > 0 && +z.reps > 0)) return; const T = s.date < d0 ? B : A, k = it.mv + (setSlow(it, z) ? '|t' : ''); T[k] = Math.max(T[k] || 0, e1rm(+z.kg, +z.reps)); }); }); });
  const all = Object.keys(A).filter(k => B[k]), zn = all.filter(k => mvZones(k.split('|')[0]).some(z => Z.includes(z))), K = zn.length ? zn : all;
  return { n: K.length, zone: !!zn.length, d0, pc: K.length ? Math.round(K.reduce((a, k) => a + Math.min(1, A[k] / B[k]), 0) / K.length * 100) : 0 };
}
function helmData() {
  const w = weekStats(), g = weekGoal(), C = repCapa(), wk = `${w.n} séance${w.n > 1 ? 's' : ''} sur ${g} cette semaine`, day = d => fmtDate(d, { day: 'numeric', month: 'long' });
  if (!S.sessions.length) return { v: null, t: 'Ton casque est vide', s: `Il se remplit dès ta première séance. 0/${g} cette semaine.`, go: 'dayPlanSheet()' };
  if (C && !C.n) return { v: null, t: 'Capacité à mesurer', s: `Refais un exercice avec charge d’avant le ${day(C.d0)} pour comparer. ${wk[0].toUpperCase() + wk.slice(1)}.`, go: "go('sports',{t:'apercu'})" };
  if (C) return { v: C.pc, max: 100, u: '\u202f%', t: 'Capacité retrouvée', s: `${C.n} exercice${C.n > 1 ? 's' : ''}${C.zone ? ' de ta zone' : ''}, comparé${C.n > 1 ? 's' : ''} à avant le ${day(C.d0)}. ${w.n}/${g} séance${g > 1 ? 's' : ''} cette semaine.`, go: "go('sports',{t:'apercu'})" };
  return { v: w.n, max: g, u: '/' + g, t: 'Cette semaine', s: w.n ? [hmin(w.min) || '', w.km ? fr(w.km, 1).replace(/,0$/, '') + ' km' : '', streak() > 1 ? streak() + ' jours d’affilée' : ''].filter(Boolean).join(', ') || wk : 'Pas encore de séance', go: "go('sports',{t:'apercu'})", lab: wk };
}
function helmGauge() {
  const D = helmData(), no = D.v == null, p = no ? 0 : Math.min(100, D.v / Math.max(1, D.max) * 100), ok = p >= 100, dia = (x, y, w, h) => `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`;
  return `<button class="card wk-line hg-l" onclick="${D.go}"><svg class="hg${no ? ' no' : ''}${ok ? ' ok' : ''}" viewBox="38 2 124 118" role="img" aria-label="${esc(no ? D.t : D.lab || `${D.t} : ${D.v} %`)}" data-p="${p.toFixed(1)}" data-v="${no ? '' : D.v}" data-u="${esc(D.u || '')}"><defs><linearGradient id="hgG" x1="0" x2="1"><stop offset="0" stop-color="var(--hgA)"/><stop offset="1" stop-color="var(--hgB)"/></linearGradient></defs>
    <path class="hg-f" d="${dia(100, 11.5, 6.5, 7.5)}M100 20L104 31L96 31Z"/><path class="hg-t" d="${HELM_ARC}"/><path class="hg-p" d="${HELM_ARC}" pathLength="100" stroke-dasharray="${p.toFixed(1)} 101"${p ? '' : ' opacity="0"'}/>
    <rect class="hg-b" x="43" y="103" width="114" height="15" rx="2"/><path class="hg-d" d="${[62, 81, 100, 119, 138].map(x => dia(x, 110.5, 4, 4)).join('')}"/>${no ? '' : `<text class="hg-n${D.v > 99 ? ' s' : ''}" x="100" y="93" text-anchor="middle">${D.v}<tspan>${esc(D.u)}</tspan></text>`}</svg>
    <div class="t"><b>${D.t}</b><small>${D.s}</small></div>${ic('right')}</button>`;
}
function helmPlay() {
  const g = $('#view .hg'); if (!g || !g.dataset.v) return; const p = +g.dataset.p, v = +g.dataset.v, u = g.dataset.u;
  mvSee(g, () => { const o = mvFrom('helm' + u, v, g); if (o == null) return; const a = g.querySelector('.hg-p'), n = g.querySelector('.hg-n').firstChild, p0 = v ? Math.min(100, p * o / v) : 0; if (p) mvRun(850, k => { const q = p0 + (p - p0) * k; a.setAttribute('stroke-dasharray', `${q.toFixed(1)} 101`); a.setAttribute('opacity', q > .5 ? 1 : 0); n.textContent = Math.round(o + (v - o) * k); }, g); });
}
// ---------- la douleur réécrit la séance, en direct ----------
// Aucune règle ici : la séance est recalculée par les mêmes fonctions que l’accueil et le lancement (nextProgSession / dayPlan → guardSession → careZones), avec la douleur en cours de réglage, puis l’état réel est remis. Rien n’est enregistré avant « Enregistrer ».
const PN = { k: new Map(), last: '' };
function painRead() { const P = S.pain || {}, n = {}; $$('.painrow input').forEach(i => { const v = +i.value, z = i.dataset.z; if (v > 0) n[z] = { lvl: v, since: P[z] && P[z].lvl > 0 ? P[z].since : today() }; }); return n; }
function painWith(P, fn) { const o = S.pain; S.pain = P; try { return fn(); } finally { S.pain = o; } }
function painSess(P) {
  return painWith(P, () => {
    if (typeof L !== 'undefined' && L && !L.tplMode) { const c = L.items ? livePainCalc(JSON.parse(JSON.stringify(L.items))) : { ch: [], items: null }; return { live: 1, nom: L.nom || SPORTS[L.sport].nom, items: c.items, ch: c.ch, soin: '' }; }
    const nx = nextProgSession(), r = readyToday(), src = nx ? { src: { type: 'prog', key: nx.s.key } } : {}; let s = nx ? nx.s : dayPlan().s; if (!s) return null; s = JSON.parse(JSON.stringify(nx && r && r.mode === 'light' ? express(s) : s));
    return { nom: heroTx(s.nom)[0], sport: s.sport, items: s.items ? liveItems(s, src) : null, min: durOf(s, src), ch: (s.painRemoved || []).concat(s.healthSwap || []), soin: soinTxt(s) };
  });
}
// ce que cette douleur change, comparé à la même séance sans douleur du jour
function painDiff(P) {
  const key = Object.keys(P).sort().map(z => z + (P[z].lvl >= 7 ? 7 : P[z].lvl >= 4 ? 4 : 0)).filter(x => !x.endsWith('0')).join() || '-', mx = Math.max(0, ...Object.values(P).map(x => x.lvl)); let D = PN.k.get(key);
  if (!D) {
    const A = painSess({}), B = painSess(P); if (!A || !B) return null; const nS = I => (I || []).reduce((a, it) => a + it.sets.filter(z => z.w !== 'E' && !z.done).length, 0), plan = it => apSets(it).replace(/ · (\d)/, ', $1'), have = new Set((A.items || []).map(it => it.mv)), R = [];
    B.ch.filter(x => !A.ch.includes(x)).forEach(x => { const to = (x.split(' → ')[1] || '').trim(), it = to && (B.items || []).find(i => mvName(i) === to || (mvById(i.mv) || {}).n === to); R.push(x + (it && !B.live ? ` : ${plan(it)}` : '')); });
    (B.items || []).forEach(it => { const o = have.has(it.mv) && (A.items || []).find(x => x.mv === it.mv); if (o && !it.soin && !B.live && plan(o) !== plan(it)) R.push(`${mvName(it)} : ${plan(o)} → ${plan(it)}`); });
    if (B.soin && B.soin !== A.soin) R.push(B.soin.replace(/ \([^)]*\)$/, ''));
    PN.k.set(key, D = { nom: B.nom, live: B.live, R: R.map(x => fem(String(x).replace(/^🩹 /, ''))), s0: nS(A.items), s1: nS(B.items), m0: A.min, m1: B.min });
  }
  const why = painWith(P, () => careWhy()); return { ...D, mx, why };
}
function painLive() {
  const el = $('#pnRec'); if (!el) return; let D = null; try { D = painDiff(painRead()); } catch (e) { console.error(e); } if (!D) { el.hidden = true; return; }
  const hi = D.mx >= 7, ad = D.mx >= 4, chg = ad && D.R.length, st = hi ? 'Avis médical' : chg ? 'Adaptée' : 'Inchangée', cut = D.R.slice(0, 2), more = D.R.length - cut.length;
  const why = hi ? 'Repos relatif et avis médical avant de forcer.' : ad ? (chg ? '' : 'Aucun exercice prévu ne charge cette zone.') : D.mx ? 'Moins de 4/10 : la séance reste la même. Si ça monte, reviens ici.' : 'Aucune douleur du jour.', T = { '.pn-s': st, '.pn-n': `${D.live ? 'Ta séance en cours' : 'Ta prochaine séance'} : ${D.nom}`, '.pn-r': ad ? cut.join('\n') + (more > 0 ? `\net ${more} autre${more > 1 ? 's' : ''} changement${more > 1 ? 's' : ''}` : '') : '', '.pn-w': [why, D.why ? `${D.why[0].toUpperCase() + D.why.slice(1)}.` : ''].filter(Boolean).join(' ') };
  el.dataset.st = hi ? 'hi' : chg ? 'ad' : 'ok';
  Object.entries(T).forEach(([q, t]) => { const e = el.querySelector(q); if (e.dataset.t === t) return; const first = e.dataset.t == null; e.dataset.t = t; e.textContent = t; if (!first) mvAnim(e, [{ opacity: .15 }, { opacity: 1 }], 240); });
  [['.pn-c1', D.s1, D.s1 === 1 ? ' série' : ' séries'], ['.pn-c2', D.live ? null : D.m1, ' min']].forEach(([q, v, u]) => { const e = el.querySelector(q); e.hidden = !v; if (!v) return; const o = +e.dataset.v; if (o === v) return; const had = e.dataset.v != null; e.dataset.v = v; if (!had || reduced()) { e.textContent = v + u; return; } mvRun(260, k => { if (+e.dataset.v === v) e.textContent = Math.round(o + (v - o) * k) + u; }, e); });
}
// Safari n’applique l’état « enfoncé » d’un bouton que si la page écoute les touchers
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('touchstart', () => {}, { passive: true });
