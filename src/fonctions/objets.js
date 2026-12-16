/* ===================== OBJETS 3D ANIMÉS (v14.4, style Verre) =====================
   Rendus photo réalistes faits sous Blender (img/obj-*.webp, fond transparent) posés sur les cartes, qui dépassent du cadre.
   Mouvements : balancier (kettlebell), flottement (haltère, casque, gourde), rebond (ballon), disque qui arrive en roulant,
   chrono qui tremble. Ils n'entrent en scène (petit rebond) et ne bougent que lorsqu'ils sont visibles à l'écran.
   « Réduire les animations » du téléphone : tout reste immobile. */
const OBJ_VER = { 'kettlebell-peche': 2 }; // image retouchée → nouvelle adresse, pour ne pas garder l'ancienne en cache
const OBJ_MOT = { kettlebell: 'swing', 'kettlebell-peche': 'swing', haltere: 'float', 'haltere-menthe': 'float', ballon: 'bounce', disque: 'roll', gourde: 'float', chrono: 'tick', rouleau: 'float', casque: 'float' };
function objArt(n, cls = '', mot) {
  return `<img class="obj ${cls} m-${mot || OBJ_MOT[n] || 'float'}" src="img/obj-${n}.webp${OBJ_VER[n] ? '?v=' + OBJ_VER[n] : ''}" alt="" decoding="async" loading="lazy" draggable="false">`;
}
// ancre de hauteur nulle : l'objet se pose sur le coin de la carte qui suit
function objSpot(n, cls, mot) { return `<div class="obj-spot ${cls}" aria-hidden="true">${objArt(n, '', mot)}</div>`; }
let OBJ_IO = null;
function objWatch() {
  if (!('IntersectionObserver' in window)) { $$('img.obj').forEach(i => i.classList.add('ovis')); return; }
  OBJ_IO = OBJ_IO || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('ovis'); OBJ_IO.unobserve(e.target); } }), { threshold: .05, rootMargin: '0px 160px' });
  $$('img.obj:not([data-w])').forEach(i => { i.dataset.w = 1; OBJ_IO.observe(i); });
}
try { new MutationObserver(() => { if (document.body.classList.contains('verre')) objWatch(); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}

/* ---------- icônes 3D (v14.5) : les émojis « logos » (tuiles, boutons, titres, puces) deviennent des icônes en pâte brillante
   rendues sous Blender (img/i3d-*.webp). Seulement en style Verre ; les phrases, toasts et notifications gardent les émojis. ---------- */
const I3D = {
  '🏋': 'barre', '⏱': 'chrono', '🔄': 'boucle', '🔁': 'boucle', '🏃': 'chaussure', '🚴': 'velo', '⚡': 'eclair', '🔥': 'flamme', '🏊': 'lunettes', '🔔': 'cloche', '🛎': 'kettlebell',
  '▶': 'lecture', '🚣': 'rame', '🏆': 'trophee', '🏠': 'maison', '💪': 'muscle', '⏰': 'reveil', '✍': 'crayon', '✏': 'crayon', '📝': 'crayon', '🧘': 'yoga', '🤸': 'yoga',
  '📋': 'presse', '🧰': 'boite', '🛠': 'boite', '🎯': 'cible', '🧭': 'boussole', '📈': 'courbe', '📊': 'barres', '⚖': 'balance', '🌱': 'pousse', '📄': 'doc', '📜': 'doc',
  '🛰': 'epingle', '🗺': 'epingle', '📍': 'epingle', '🧪': 'fiole', '🔬': 'loupe', '🔍': 'loupe', '🦴': 'os', '🛡': 'bouclier', '🎧': 'casque-audio', '📤': 'envoi',
  '📅': 'calendrier', '📆': 'calendrier', '🗓': 'calendrier', '❤': 'coeur', '💓': 'coeur', '🫀': 'coeur', '💾': 'nuage', '☁': 'nuage', '📸': 'photo', '📷': 'photo', '🖼': 'photo',
  '🚀': 'fusee', '🏅': 'medaille', '🎖': 'medaille', '🔋': 'batterie', '🩺': 'stetho', '🩹': 'stetho', '⚙': 'engrenage', '🔒': 'cadenas', '📲': 'telephone', '📱': 'telephone',
  '⌚': 'montre', '🗑': 'poubelle', '⭐': 'etoile', '🌟': 'etoile', '✨': 'etoile', '🏁': 'drapeau', '🎒': 'sac', '🔗': 'lien', '👤': 'profil', '👥': 'groupe', '🧑‍🏫': 'profil',
  '🍽': 'pomme', '🍎': 'pomme', '🎙': 'micro', '🤖': 'robot', '🎨': 'etoile', '📚': 'livres', '📁': 'dossier', '🗂': 'dossier', '🧮': 'disque', '📉': 'courbe',
};
const I3D_SEL = '.em,.td-ic,.tools button,.tq,h3.sec,.fold>summary,.card>b,.card>.row>b,.li b,.chip,.btn,.seg button,.t-l button,.pill,label.f,#view h2,.sheet h2,.qa button,.st-ic,.lb-a';
const I3D_RE = /^(\s*)(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*️?)(?:[‍️♀♂\u{1F3FB}-\u{1F3FF}]*)\s?/u;
function i3dName(e) { const k = e.replace(/[️\u{1F3FB}-\u{1F3FF}]/gu, ''); return I3D[k] || I3D[[...k][0]] || null; }
function i3dSwap(root) {
  if (!document.body.classList.contains('verre')) return;
  (root || document).querySelectorAll(I3D_SEL).forEach(el => {
    if (el.dataset.i3 || el.closest('#toasts,.nav,nav')) return; el.dataset.i3 = 1;
    const w = document.createTreeWalker(el, 4); let t;
    while ((t = w.nextNode())) { if (t.nodeValue.trim()) break; }
    if (!t) return; const m = t.nodeValue.match(I3D_RE); if (!m) return; const n = i3dName(m[2]); if (!n || (n === 'lecture' && el.matches('.btn.pri,.seg button,.qs-go'))) return;
    const im = document.createElement('img'); im.className = 'i3d'; im.src = `img/i3d-${n}.webp${n === 'flamme' ? '?v=2' : ''}`; im.alt = ''; im.decoding = 'async'; im.draggable = false;
    t.nodeValue = t.nodeValue.slice(m[0].length); t.parentNode.insertBefore(im, t);
    if (!t.nodeValue.trim() && t.parentNode === el) el.classList.add('i3-only');
  });
}
let I3D_T = 0;
try { new MutationObserver(() => { cancelAnimationFrame(I3D_T); I3D_T = requestAnimationFrame(() => i3dSwap()); }).observe(document.documentElement, { childList: true, subtree: true, characterData: true }); } catch (e) {}
