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

