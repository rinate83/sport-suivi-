// ===================== v22.1 : VOIX ENREGISTRÉE, MIXÉE AVEC LA MUSIQUE =====================
// Sur iPhone, la voix du système (speechSynthesis) prend l’exclusivité du son : la musique s’arrête, aucun réglage ne l’évite.
// Les annonces sont donc des clips enregistrés, joués par Web Audio en session « ambient » : ils se superposent à la musique.
// Packs (outils/voix) : base = phrases et nombres, noms = exercices, zen = détente. Texte inconnu : la portion est sautée, jamais lue par le système.
const VX_FILES = {'base': 'base-94e5b650.bin', 'noms': 'noms-2298cadb.bin', 'zen': 'zen-8d23b873.bin'};
const VX = { p: {}, idx: {}, buf: new Map(), q: [], src: [], busy: false, id: 0, end: 0 };
const vxNorm = s => String(s).toLowerCase().replace(/\([^)]*\)/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/(\d)\s*min\b/g, '$1 minutes').replace(/(\d)\s*s\b/g, '$1 secondes').replace(/(\d)\s*km\b/g, '$1 kilometres').replace(/(\d)[,.](\d)/g, '$1 virgule $2').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\b([01]) (minute|seconde|repetition|kilometre)s\b/g, '$1 $2');
const sndVol = () => ({ 1: .55, 2: 1, 3: 1.7 })[S.sndVol || 2];
// un seul moteur audio pour toute l’appli, relancé s’il a été interrompu (appel, Siri, écran verrouillé)
function audioCtx() {
  audioMix(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  if (beep.ctx && beep.ctx.state === 'closed') beep.ctx = null;
  if (!beep.ctx) { beep.ctx = new A(); const c = beep.ctx; try { beep.out = c.createDynamicsCompressor(); beep.out.threshold.value = -8; beep.out.ratio.value = 8; beep.out.connect(c.destination); } catch (e) { beep.out = c.destination; } }
  if (beep.ctx.state !== 'running' && beep.ctx.resume) { const r = beep.ctx.resume(); if (r && r.catch) r.catch(() => {}); }
  return beep.ctx;
}
// un geste (ou le retour dans l’appli) réveille le son ; s’il reste bloqué, on recrée le moteur
function audioWake() {
  if (!beep.ctx || beep.ctx.state === 'running') return; const c = audioCtx();
  setTimeout(() => { if (beep.ctx === c && c && c.state !== 'running' && !document.hidden) { try { c.close(); } catch (e) { /* déjà fermé */ } beep.ctx = null; VX.busy = false; VX.src = []; } }, 900);
}
document.addEventListener('pointerdown', audioWake, { passive: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) audioWake(); });
function vxLoad(k) {
  if (VX.p[k]) return VX.p[k]; if (typeof fetch !== 'function') return Promise.resolve(null);
  return VX.p[k] = fetch('voix/' + VX_FILES[k]).then(r => { if (!r.ok) throw new Error('voix'); return r.arrayBuffer(); }).then(b => { vxIndex(k, b); return true; }).catch(() => { delete VX.p[k]; return null; });
}
function vxIndex(k, b) { const n = new DataView(b).getUint32(0, true), L0 = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; L0.forEach(([t, l]) => { const key = vxNorm(t); if (!(key in VX.idx)) VX.idx[key] = [b, o, l]; o += l; }); }
const vxHas = t => vxNorm(t) in VX.idx;
// découpe un texte en clips : par phrase, sinon par virgule ; une portion inconnue est sautée (null = pause courte)
function vxSeg(s) {
  const W = vxNorm(s).replace(/\b1(\d{3})\b/g, (m, a) => +a ? '1000 ' + +a : '1000').replace(/\b([1-9])(\d\d)\b/g, (m, a, b) => +b ? a + '00 ' + +b : m).split(' ').filter(Boolean), out = [];
  for (let i = 0; i < W.length;) { let n = Math.min(16, W.length - i), k = ''; for (; n > 0; n--) { k = W.slice(i, i + n).join(' '); if (k in VX.idx) break; } if (!n) return null; out.push(k); i += n; }
  return out;
}
function vxPlan(t) {
  const out = [], push = a => { if (a && a.length) { if (out.length) out.push(null); out.push(...a); } };
  const whole = vxNorm(t); if (whole in VX.idx) return [whole];
  String(t).split(/[!?;:…]+|\.(?!\d)/).forEach(s => { if (!s.trim()) return; const a = vxSeg(s); if (a) return push(a); s.split(/,(?!\d)/).forEach(x => x.trim() && push(vxSeg(x))); });
  return out;
}
async function vxBuf(k, c) {
  if (VX.buf.has(k)) return VX.buf.get(k); const [b, o, l] = VX.idx[k], raw = b.slice(o, o + l);
  const a = await new Promise((ok, ko) => { const r = c.decodeAudioData(raw, ok, ko); if (r && r.then) r.then(ok, ko); });
  if (VX.buf.size > 160) VX.buf.delete(VX.buf.keys().next().value); VX.buf.set(k, a); return a;
}
function vxStop() { VX.q = []; VX.id++; VX.busy = false; VX.src.forEach(s => { try { s.stop(); } catch (e) { /* déjà fini */ } }); VX.src = []; }
// o.now : remplace l’annonce en cours (décompte, tempo) ; sinon les annonces se suivent sans se couper
function voix(t, o = {}) {
  if (!t) return; if (S.voxTel) return voixTel(t, o); if (o.now) vxStop();
  VX.q.push({ t, o, at: Date.now() }); if (VX.q.length > 3) VX.q.shift(); vxRun();
}
async function vxRun() {
  if (VX.busy || !VX.q.length) return; VX.busy = true; const id = VX.id, x = VX.q.shift(), done = () => { if (id === VX.id) { VX.busy = false; vxRun(); } };
  try {
    await Promise.all(['base', ...(x.o.packs || ['noms'])].map(vxLoad)); if (id !== VX.id) return;
    if (Date.now() - x.at > 6000) return done(); // trop tard : une vieille annonce tromperait
    const P = vxPlan(x.t), c = audioCtx(); if (!P.length || !c) return done();
    const B = await Promise.all(P.map(k => k && vxBuf(k, c))); if (id !== VX.id) return;
    let at = c.currentTime + .02; const g = c.createGain(); g.gain.value = Math.min(2, 1.15 * sndVol()); g.connect(beep.out || c.destination); VX.src = [];
    B.forEach(b => { if (!b) { at += .14; return; } const s = c.createBufferSource(); s.buffer = b; s.connect(g); s.start(at); at += b.duration - .03; VX.src.push(s); });
    VX.end = Date.now() + (at - c.currentTime) * 1000; setTimeout(done, Math.max(30, (at - c.currentTime) * 1000 + 60));
  } catch (e) { done(); }
}
// voix du téléphone : lit tout mais interrompt la musique sur iPhone (choix explicite)
function voixTel(t, o = {}) {
  if (!window.speechSynthesis) return; audioMix();
  try { if (o.now && speechSynthesis.speaking) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = o.rate || 1.05; const v = speechSynthesis.getVoices().find(z => /^fr/i.test(z.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) { /* voix indisponible */ }
}
function voixStop() { vxStop(); try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* rien */ } }
// ---------- réglages du son (touche 🔊 en séance, ou Moi › Séance) ----------
const sndIcon = () => S.voice ? '🔊' : S.beepOff ? '🔇' : '🔔';
const sndIc = () => ic(S.voice ? 'vol' : S.beepOff ? 'mute' : 'bell'); // en-tête de la séance
function sndSheet() {
  const m = S.voice ? 'v' : S.beepOff ? 'n' : 'b', opt = (k, e, t, d) => `<button class="li${m === k ? ' on' : ''}" onclick="sndMode('${k}')" aria-pressed="${m === k}"><span class="em">${e}</span><span class="t"><b>${t}</b><small>${d}</small></span>${m === k ? ic('check') : ''}</button>`;
  sheet(`<h2>🔊 Son de la séance</h2><p class="mu small" style="margin:-4px 0 10px">Ta musique continue : les annonces se posent par-dessus.</p><div class="snd">
    ${opt('v', '🔊', 'Voix et bips', 'Exercice, série, repos, tempo')}${opt('b', '🔔', 'Bips seulement', 'Fin de repos et rythme du tempo')}${opt('n', '🔇', 'Silence', 'Rien, même pas les bips')}</div>
    <label class="f">Volume des annonces par rapport à ta musique</label><div class="seg">${[[1, 'Doux'], [2, 'Normal'], [3, 'Fort']].map(([k, l]) => `<button class="${(S.sndVol || 2) === k ? 'on' : ''}" onclick="S.sndVol=${k};save();sndSheet();sndTest()">${l}</button>`).join('')}</div>
    <button class="btn w" style="margin-top:12px" onclick="sndTest()">${ic('play')}Écouter un essai</button>
    <label class="row small" style="gap:10px;margin-top:14px;align-items:flex-start"><input type="checkbox" ${S.voxTel ? 'checked' : ''} onchange="S.voxTel=this.checked;save();sndTest()" style="accent-color:var(--ac);margin-top:3px"><span><b>Utiliser la voix du téléphone</b><br><span class="mu tiny">Elle lit tous les noms, mais elle <b>coupe la musique</b> à chaque annonce sur iPhone.</span></span></label>
    <p class="mu tiny" style="margin-top:10px">Aucun son ? Vérifie que l’iPhone n’est pas en mode silencieux : il coupe aussi les annonces.</p>`);
}
function sndMode(k) { S.voice = k === 'v'; S.beepOff = k === 'n'; save(); if (k !== 'v') voixStop(); const b = $('#vBtn'); if (b) b.innerHTML = sndIc(); sndSheet(); if (k !== 'n') sndTest(); }
function sndTest() { beep(880, 180); if (S.voice) setTimeout(() => voix('Série 2 sur 4. 8 répétitions à 60 kilos.', { now: 1 }), 350); }
function sndSetting() { return `<button class="li" style="margin-top:10px" onclick="sndSheet()"><span class="em">${sndIcon()}</span><span class="t"><b>Son de la séance</b><small>${S.voice ? 'Voix et bips' : S.beepOff ? 'Silence' : 'Bips seulement'} · volume ${['', 'doux', 'normal', 'fort'][S.sndVol || 2]}${S.voxTel ? ' · voix du téléphone' : ''}</small></span>${ic('right')}</button>`; }
