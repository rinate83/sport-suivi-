/* ===================== MOLETTE DES POIDS (v14.2) =====================
   1) Glisser le doigt à l'horizontale sur un poids : la charge défile au bon pas (barre 2,5 kg, haltères 1 ou 2 kg,
      kettlebell 4 kg), une bulle montre la valeur en grand, une petite vibration à chaque cran. Vers la droite = plus lourd.
      Un simple toucher garde le clavier comme avant ; le glissement vertical fait toujours défiler la page.
   2) Appui long sur un poids : la molette plein écran (règle graduée qu'on fait tourner, avec inertie), les disques
      à mettre de chaque côté de la barre, et l'option de reporter la charge sur les séries suivantes. */
let KG_D = null;
function kgFmt(v) { return String(Math.round(v * 100) / 100).replace('.', ','); }
function kgStepOf(i, v) { const it = L && L.items[i]; try { return it ? loadStep(it.mv, v) || 2.5 : 2.5; } catch (e) { return 2.5; } }
function kgApply(i, j, v, el) {
  const z = L.items[i].sets[j]; const fake = { value: kgFmt(v) };
  setIn(i, j, 'kg', fake); if (el) { el.value = z.kg === '' || z.kg == null ? '' : kgFmt(z.kg); nFit(el); }
}
function kgBubble(v, d) {
  let b = $('#kgBub'); if (!b) { b = document.createElement('div'); b.id = 'kgBub'; b.setAttribute('aria-live', 'polite'); document.body.appendChild(b); }
  b.innerHTML = `<b>${kgFmt(v)}</b><span>kg</span>${d ? `<small>${d > 0 ? '+' : '−'}${kgFmt(Math.abs(d))}</small>` : ''}`; b.classList.add('on');
}
function kgDown(e) {
  const cell = e.target.closest && e.target.closest('.sv-k'), el = cell ? cell.querySelector('input[data-kg]') : e.target.closest && e.target.closest('input[data-kg]'); if (!el /* v23.0 : toute la case (nombre et « kg ») se glisse */ || (e.pointerType === 'mouse' && e.button)) return;
  const [i, j] = el.dataset.kg.split(',').map(Number), v0 = +String(el.value || el.placeholder || '').replace(',', '.') || 0;
  KG_D = { el, i, j, x: e.clientX, y: e.clientY, v0, v: v0, mode: 0, last: e.clientX, t: performance.now(), lp: setTimeout(() => { if (KG_D && !KG_D.mode) { KG_D.mode = 3; haptic(20); el.blur(); kgWheel(i, j); } }, 520) };
}
function kgMove(e) {
  const D = KG_D; if (!D) return; const dx = e.clientX - D.x, dy = e.clientY - D.y;
  if (!D.mode) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { clearTimeout(D.lp); KG_D = null; return; } // défilement de la page
    if (Math.abs(dx) > 10) { clearTimeout(D.lp); D.mode = 1; D.el.blur(); D.el.classList.add('scrub'); kgBubble(D.v, 0); }
    else return;
  }
  if (D.mode !== 1) return;
  e.preventDefault();
  const now = performance.now(), speed = Math.abs(e.clientX - D.last) / Math.max(1, now - D.t); D.last = e.clientX; D.t = now;
  const st = kgStepOf(D.i, D.v), px = speed > 1.2 ? 7 : 16; // plus on glisse vite, plus ça défile vite
  const n = Math.trunc((e.clientX - D.x) / px);
  if (n) { const nv = clamp(Math.round((D.v + n * st) / st) * st, 0, 500); D.x += n * px; if (nv !== D.v) { D.v = nv; haptic(4); kgBubble(nv, nv - D.v0); D.el.value = kgFmt(nv); nFit(D.el); } }
}
function kgUp() {
  const D = KG_D; if (!D) return; clearTimeout(D.lp); KG_D = null;
  if (D.mode === 1) { D.el.classList.remove('scrub'); const b = $('#kgBub'); if (b) b.classList.remove('on'); if (D.v !== D.v0) kgApply(D.i, D.j, D.v, D.el); }
}
document.addEventListener('pointerdown', kgDown, { passive: true });
document.addEventListener('pointermove', kgMove, { passive: false });
document.addEventListener('pointerup', kgUp); document.addEventListener('pointercancel', kgUp);
// iOS : sans ça, le geste horizontal peut être pris pour un retour arrière / un défilement
document.addEventListener('touchmove', e => { if (KG_D && KG_D.mode === 1) e.preventDefault(); }, { passive: false });

/* ---------- la molette plein écran ---------- */
let KW = null; const KW_PX = 14; // écart entre deux crans de 0,5 kg
function kgWheel(i, j) {
  const it = L.items[i], z = it.sets[j], v = +z.kg || +(it.sets.find(q => +q.kg) || {}).kg || 20, bar = (() => { try { return loadEq(it.mv, v) === 'bar'; } catch (e) { return false; } })();
  KW = { i, j, v, bar, max: 300 };
  const labels = [...Array(KW.max / 5 + 1)].map((_, k) => `<span style="left:${k * 10 * KW_PX}px">${k * 5}</span>`).join('');
  sheet(`<h2 style="margin-bottom:2px">${esc(mvName(it))}</h2><p class="mu small" style="margin:0">Série ${j + 1} · fais tourner la molette</p>
    <div class="kw-val"><button class="kw-pm" onclick="kwNudge(-1)" aria-label="Moins lourd">−</button><div><b id="kwV">${kgFmt(v)}</b><span>kg</span></div><button class="kw-pm" onclick="kwNudge(1)" aria-label="Plus lourd">+</button></div>
    <div class="kw" id="kw" role="slider" aria-label="Charge en kilos" aria-valuemin="0" aria-valuemax="${KW.max}" aria-valuenow="${v}" tabindex="0" onkeydown="if(event.key==='ArrowRight')kwNudge(1);if(event.key==='ArrowLeft')kwNudge(-1)">
      <div class="kw-in" style="width:${KW.max * 2 * KW_PX}px">${labels}</div></div>
    <div class="kw-needle" aria-hidden="true"></div>
    ${bar ? '<div class="kw-pl" id="kwPl"></div>' : ''}
    <label class="row" style="gap:10px;margin:12px 0 4px"><input type="checkbox" id="kwAll" checked style="width:20px;height:20px"><span class="small">Mettre aussi sur les séries suivantes pas encore faites</span></label>
    <button class="btn pri w" onclick="kwOk()">Valider ${''}</button>`);
  const w = $('#kw'); requestAnimationFrame(() => { w.scrollLeft = v * 2 * KW_PX; kwPlates(v); });
  let tm = 0;
  w.addEventListener('scroll', () => {
    const nv = Math.round(w.scrollLeft / KW_PX) / 2; if (nv !== KW.v) { KW.v = clamp(nv, 0, KW.max); $('#kwV').textContent = kgFmt(KW.v); w.setAttribute('aria-valuenow', KW.v); haptic(3); kwPlates(KW.v); }
    clearTimeout(tm); tm = setTimeout(() => { const s = kgStepOf(i, KW.v); if (s >= 1) { const sv = Math.round(KW.v / s) * s; if (sv !== KW.v) w.scrollTo({ left: sv * 2 * KW_PX, behavior: 'smooth' }); } }, 140); // se cale sur une charge qui existe
  }, { passive: true });
}
function kwNudge(d) { if (!KW) return; const s = kgStepOf(KW.i, KW.v), w = $('#kw'); const nv = clamp(Math.round((KW.v + d * s) / s) * s, 0, KW.max); w.scrollTo({ left: nv * 2 * KW_PX, behavior: 'smooth' }); haptic(8); }
function kwPlates(v) {
  const el = $('#kwPl'); if (!el || !KW.bar) return;
  const P = S.plateCfg || { bar: 20, avail: [25, 20, 15, 10, 5, 2.5, 1.25] }, r = platesFor(v, P.bar, P.avail);
  const col = { 25: '#E5484D', 20: '#3E7BFA', 15: '#F5B524', 10: '#2FA383', 5: '#E8EBEE', 2.5: '#1E2B2A', 1.25: '#9AA4AE' };
  const disc = p => `<i style="height:${Math.round(26 + p * 2.2)}px;background:${col[p] || '#888'}" title="${kgFmt(p)} kg"></i>`;
  el.innerHTML = v < P.bar ? `<span class="mu small">Moins que la barre seule (${P.bar} kg)</span>` :
    `<div class="kw-bar"><span class="kw-sl"></span>${r.out.map(disc).join('')}<span class="kw-rod"></span>${[...r.out].reverse().map(disc).join('')}<span class="kw-sl"></span></div>
     <div class="mu small" style="text-align:center">Par côté : <b style="color:var(--tx)">${r.out.length ? r.out.map(kgFmt).join(' + ') + ' kg' : 'rien, barre seule'}</b>${r.rest ? ` · il manque ${kgFmt(r.rest)} kg` : ''}</div>`;
}
function kwOk() {
  if (!KW) return; const { i, j, v } = KW, all = $('#kwAll') && $('#kwAll').checked, it = L.items[i];
  kgApply(i, j, v); if (all) it.sets.forEach((q, k) => { if (k > j && !q.done && q.w !== 'E') q.kg = it.sets[j].kg; });
  liveSaved(); closeSheet(); haptic(12); renderLive(); KW = null;
}

// astuce montrée une seule fois, à la première séance avec des charges
function kgTip() { if (S.tipKg || !$('input[data-kg]')) return; S.tipKg = 1; save(); toast('💡 Astuce : glisse le doigt sur un poids vers la droite ou la gauche pour le régler, ou appui long pour la molette', 6000); }
