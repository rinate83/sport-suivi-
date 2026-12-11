// =====================================================================
// Bogatyr v5.4 : sauvegarde fiable de la progression
// - double enregistrement : stockage principal + copie de secours (IndexedDB) + 10 copies datées
// - restauration automatique si le stockage principal est vide, abîmé ou plus ancien
// - séance et test en cours sauvegardés en continu, reprise après fermeture ou appel
// - enregistrement à la mise en arrière-plan, stockage « protégé » demandé au navigateur
// =====================================================================
const SV = { db: null, t: null, last: 0, mirror: 0, err: '', persisted: null, corrupt: false };
function svDb() {
  if (SV.db) return SV.db;
  return SV.db = new Promise((r, j) => { const q = indexedDB.open('apexfit-save', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); }).catch(e => { SV.db = null; throw e; });
}
async function svPut(k, v) { const d = await svDb(); return new Promise((r, j) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = r; t.onerror = () => j(t.error); }); }
async function svGet(k) { const d = await svDb(); return new Promise(r => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); }
async function svKeys() { const d = await svDb(); return new Promise(r => { const q = d.transaction('kv').objectStore('kv').getAllKeys(); q.onsuccess = () => r(q.result || []); q.onerror = () => r([]); }); }
async function svDel(k) { const d = await svDb(); return new Promise(r => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = r; t.onerror = r; }); }
const svCount = o => o ? (o.sessions || []).length + (o.tests || []).length + (o.body || []).length : 0;

// écriture principale : synchrone, avec nouvelle tentative allégée si la mémoire est pleine
function saveNow() {
  S._ts = Date.now(); let txt = JSON.stringify(S);
  try { localStorage.setItem(KEY, txt); SV.last = S._ts; SV.err = ''; }
  catch (e) {
    // allège : courbes de pouls détaillées (recalculables depuis le fichier de la montre)
    try { S.sessions.forEach(s => { if (s.hrd && s.hrd.pts) delete s.hrd.pts; }); txt = JSON.stringify(S); localStorage.setItem(KEY, txt); SV.last = S._ts; SV.err = ''; }
    catch (e2) { SV.err = 'plein'; toast('⚠️ Mémoire du navigateur pleine : la copie de secours garde vos données, mais faites une sauvegarde (Profil › Sauvegarde et données).', 6000); }
  }
  clearTimeout(SV.t); SV.t = setTimeout(svMirror, 800);
  if (typeof syncSoon === 'function') { syncSoon(); pushRefresh(); } // copie de secours un peu après (regroupe les enregistrements rapprochés)
}
async function svMirror() {
  try {
    const txt = JSON.stringify(S); await svPut('state', txt); SV.mirror = Date.now();
    const k = 'snap-' + today(); await svPut(k, txt); // une copie par jour, on garde les 10 dernières
    const snaps = (await svKeys()).filter(x => /^snap-/.test(x)).sort(); for (const old of snaps.slice(0, -10)) await svDel(old);
  } catch (e) { SV.err = SV.err || 'secours'; }
}
// au démarrage : récupère la copie de secours si elle est plus complète ou plus récente
async function storageBoot() {
  try { if (navigator.storage && navigator.storage.persist) { SV.persisted = await navigator.storage.persisted(); if (!SV.persisted) SV.persisted = await navigator.storage.persist(); } } catch (e) {}
  try {
    const txt = await svGet('state'); if (!txt) { svMirror(); return; }
    const o = JSON.parse(txt); if (!o || o.v !== 3) return;
    const newer = (o._ts || 0) > (S._ts || 0) + 2000, richer = svCount(o) > svCount(S);
    if (SV.corrupt || (!S._ts && richer) || (newer && svCount(o) >= svCount(S))) {
      S = migrate(Object.assign(blank(), o)); saveNow(); render();
      toast(`🛟 Progression restaurée depuis la copie de secours (${(o.sessions || []).length} séances).`, 5000);
    } else svMirror();
  } catch (e) {}
  liveResumeCheck();
}
// ---------- séance en cours : sauvegarde continue et reprise ----------
const LIVEKEY = 'apexfit_live', TESTKEY = 'apexfit_test';
// à chaque série validée, chaque saisie (reps, kg, durée) et chaque changement : la séance est enregistrée deux fois
function livePersist() {
  if (!L) return; const txt = JSON.stringify({ ...L, t2: undefined, at: Date.now(), restEnd: rest && rest.end ? rest.end : 0 });
  try { localStorage.setItem(LIVEKEY, txt); } catch (e) {}
  clearTimeout(SV.lt); SV.lt = setTimeout(() => svPut('live', txt).catch(() => {}), 400);
}
function liveSaved() { livePersist(); const b = $('#svPill'); if (!b) return; b.classList.add('on'); clearTimeout(SV.pt); SV.pt = setTimeout(() => b.classList.remove('on'), 1600); }
function liveClear() { try { localStorage.removeItem(LIVEKEY); } catch (e) {} svDel('live').catch(() => {}); }
// toute saisie dans la séance (répétitions, charge, durée, nom) est sauvegardée aussitôt
document.addEventListener('change', e => { if (L && e.target.closest && e.target.closest('#live')) liveSaved(); }); // phase de remontée : après la mise à jour de la valeur
async function liveResumeCheck() {
  let o = null; try { o = JSON.parse(localStorage.getItem(LIVEKEY)); } catch (e) {}
  if (!o) try { const t = await svGet('live'); if (t) { o = JSON.parse(t); localStorage.setItem(LIVEKEY, t); } } catch (e) {}
  if (o && !L && Date.now() - (o.at || 0) < 18 * 36e5) {
    const n = o.items ? o.items.reduce((a, it) => a + it.sets.filter(z => z.done).length, 0) : (o.blocks || []).filter(b => b.done).length;
    sheet(`<h2>⏯ Séance en cours retrouvée</h2><p class="mu small">« ${esc(o.nom || SPORTS[o.sport].nom)} » commencée à ${new Date(o.start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · ${n} ${o.items ? 'série(s) validée(s)' : 'étape(s) faite(s)'}. L’appli a été fermée avant la fin : rien n’est perdu.</p>
      <button class="btn pri w" style="margin-top:10px" onclick="liveResume()">${ic('play')}Reprendre la séance</button>
      ${n ? `<button class="btn w" style="margin-top:8px" onclick="liveResume(1)">${ic('check')}La terminer et l’enregistrer</button>` : ''}
      <button class="btn ghost w" style="margin-top:8px" onclick="if(confirm('Abandonner cette séance ?')){liveClear();closeSheet()}">Abandonner</button>`);
    return;
  }
  if (o) liveClear();
  let t = null; try { t = JSON.parse(localStorage.getItem(TESTKEY)); } catch (e) {}
  if (t && !TS && Date.now() - (t.at || 0) < 18 * 36e5 && t.step > 1) {
    sheet(`<h2>🧪 Test en cours retrouvé</h2><p class="mu small">Vous étiez à l’étape ${t.step + 1}. Vos résultats déjà notés sont gardés.</p><button class="btn pri w" onclick="testResume()">${ic('play')}Reprendre le test</button><button class="btn ghost w" style="margin-top:8px" onclick="testClear();closeSheet()">Recommencer plus tard</button>`);
  } else if (t) testClear();
  else if (!o) setTimeout(timerCheck, 400);
}
function liveResume(finish) {
  let o = null; try { o = JSON.parse(localStorage.getItem(LIVEKEY)); } catch (e) {} if (!o) return closeSheet();
  closeSheet(); const restEnd = o.restEnd; delete o.at; delete o.restEnd; L = o;
  document.body.style.overflow = 'hidden'; renderLive(); clearInterval(liveTick); liveTick = setInterval(() => { const c = $('#liveClock'); if (c) c.textContent = mmss((Date.now() - L.start) / 1000); }, 1000); awakeOn();
  if (finish) return finishLive();
  if (restEnd > Date.now() + 3000) { const ns = (() => { for (let i = 0; i < L.items.length; i++) for (let j = L.items[i].sets.length - 1; j >= 0; j--) if (L.items[i].sets[j].done) return [i, j]; return null; })(); if (ns) { restStart(Math.round((restEnd - Date.now()) / 1000), ns[0], ns[1]); } }
  toast('⏯ Séance reprise'); setTimeout(timerCheck, 600);
}
function testPersist() { if (!TS) return; try { localStorage.setItem(TESTKEY, JSON.stringify({ step: TS.step, res: TS.res, cardio: TS.cardio, cardioSet: TS.cardioSet, at: Date.now() })); } catch (e) {} }
function testClear() { try { localStorage.removeItem(TESTKEY); } catch (e) {} }
function testResume() { let t = null; try { t = JSON.parse(localStorage.getItem(TESTKEY)); } catch (e) {} closeSheet(); if (!t) return; startTest(); Object.assign(TS, { step: t.step, res: t.res || {}, cardio: t.cardio || 'cooper', cardioSet: t.cardioSet }); renderTest(); }
// enregistre tout dès que l’appli passe en arrière-plan (appel, verrouillage, changement d’appli)
function flushAll() { try { if (L) livePersist(); if (TS) testPersist(); localStorage.setItem(KEY, JSON.stringify(S)); svMirror(); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAll(); });
window.addEventListener('pagehide', flushAll);
// ---------- état de la sauvegarde (profil) ----------
async function saveStatusHtml() {
  let snaps = []; try { snaps = (await svKeys()).filter(x => /^snap-/.test(x)).sort().reverse(); } catch (e) {}
  const st = SV.persisted, sa = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return `<div class="mu small" style="line-height:1.7">${SV.err === 'plein' ? '⚠️ Mémoire pleine : faites une sauvegarde fichier' : `✅ Progression enregistrée automatiquement${SV.last ? ' (' + new Date(SV.last).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ')' : ''}`}<br>
    ${SV.mirror || snaps.length ? `✅ Copie de secours sur l’appareil · ${snaps.length} copie(s) datée(s)` : '⏳ Copie de secours en cours'}<br>
    ${st ? '✅ Stockage protégé : le navigateur ne l’effacera pas' : sa ? 'ℹ️ Appli installée sur l’écran d’accueil : données conservées' : (IOS ? '⚠️ <b>Installez l’appli sur l’écran d’accueil</b> (Safari › Partager › Sur l’écran d’accueil) : sinon Safari peut effacer les données d’un site non visité pendant 7 jours.' : '⚠️ <b>Installez l’appli</b> (Chrome › menu ⋮ › Installer l’application) : le stockage sera mieux protégé.')}</div>
    ${snaps.length ? `<details style="margin-top:8px"><summary class="mu small">Revenir à une copie précédente</summary>${snaps.map(k => `<button class="li" onclick="snapRestore('${k}')"><span class="t"><b>${fmtDate(k.slice(5), { weekday: 'long', day: 'numeric', month: 'long' })}</b><small>Copie automatique du jour</small></span>${ic('right')}</button>`).join('')}</details>` : ''}`;
}
async function snapRestore(k) {
  try { const o = JSON.parse(await svGet(k)); if (!o || o.v !== 3) throw 0;
    if (!confirm(`Revenir à la copie du ${fmtDate(k.slice(5), { day: 'numeric', month: 'long' })} (${(o.sessions || []).length} séances) ? Les changements faits après seront perdus.`)) return;
    await svPut('avant-restauration', JSON.stringify(S)); S = migrate(Object.assign(blank(), o)); saveNow(); render(); toast('🛟 Copie restaurée');
  } catch (e) { toast('Copie illisible'); }
}
// plusieurs onglets ouverts : on suit les changements faits ailleurs pour ne jamais écraser une version plus récente
window.addEventListener('storage', e => {
  if (e.key !== 'apexfit_v3' || !e.newValue) return;
  try { const o = JSON.parse(e.newValue); if (o && o.v === 3 && (o._ts || 0) > (S._ts || 0)) { S = migrate(Object.assign(blank(), o)); if (!L && !TS) render(); } } catch (x) {}
});
