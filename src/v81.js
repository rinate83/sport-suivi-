// ===================== v8.0 — Corrections de l’audit : santé partout, saisies fiables, sécurité =====================

// ---------- remplaçant sûr d’un exercice (santé + douleurs du jour) ----------
function safeAlt(mv, zs) {
  const src = mvById(mv) || {}, bad = m => !m || m.id === mv || m.reh || mvRisk(m.id) || (zs && zs.length && mvZones(m.id).some(z => zs.includes(z)));
  const A = (typeof altsFor === 'function' ? altsFor(mv, 60) : []).filter(x => !bad(x)); let c = A.find(x => (x.niv || 1) <= (src.niv || 1)) || A[0]; if (c) return c;
  const pk = src.pk || [];
  c = LIB.filter(m => m.s === src.s && !bad(m) && (m.pk || []).some(k => pk.includes(k))).sort((a, b) => (a.niv || 1) - (b.niv || 1))[0]; if (c) return c;
  return ['shadow', 'climber', 'gainage', 'pontfessier', 'pompe', 'chatvache'].map(mvById).find(m => !bad(m)) || null;
}
// ---------- un programme convient-il au profil santé ? ----------
const IMPACT_RE = /cour|trottin|footing|sprint|fractionn|saut|burpee|corde|jump|bond/i;
function progHealthWhy(p) {
  if (!S.health || !S.health.done || p.reh) return null;
  const Z = healthZones(), low = ['genou', 'cheville', 'hanche'].filter(z => (Z[z] || 0) >= 2), S0 = p.seances && p.seances.length ? p.seances : p.weeks ? p.weeks[0] || [] : [];
  const impact = S0.filter(s => ['course', 'hiit'].includes(s.sport) && !s.items && (!s.blocks || IMPACT_RE.test(JSON.stringify(s.blocks))) || (s.sport === 'course')).length;
  if (low.length && impact / Math.max(1, S0.length) >= .3) return `course et sauts déconseillés pour l’instant (${low.map(z => H_ZONES()[z].toLowerCase()).join(', ')})`;
  const items = S0.flatMap(s => s.items || []); if (items.length) { const lost = items.filter(it => mvRisk(it.mv) && !safeAlt(it.mv)).length; if (lost / items.length > .25) return 'trop d’exercices à retirer pour vous protéger'; }
  if (typeof medHigh === 'function' && medHigh() && p.niv >= 3) return 'programme très intense : demandez d’abord l’avis de votre médecin';
  return null;
}
const progHealthOk = p => !progHealthWhy(p);
// ---------- WOD du jour compatible avec le profil ----------
function wodOfDay() {
  const d = Math.floor(Date.now() / 864e5), L = WODS.filter(w => !wodRisk(w, 'deb') && !wodRisk(w, 'sc'));
  const pool = L.length ? L : WODS; return pool[d % pool.length];
}
// ---------- échauffement cardio adapté ----------
function warmCardioTxt() {
  const Z = S.health && S.health.done ? healthZones() : {}, low = ['genou', 'cheville', 'hanche'].some(z => (Z[z] || 0) >= 2);
  return low ? '1 min 30 de cardio léger sans sauter (marche rapide, vélo ou rameur)' : '1 min 30 de cardio léger (jumping jacks, corde, rameur)';
}
