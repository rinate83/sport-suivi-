// ---------- Saisie express : le sport, puis la durée = enregistré ----------
let EXL = { sp: '', d: 0 };

const redoLine = () => { const s = lastOf(x => (x.items && x.items.length) || (x.blocks && x.blocks.length)); return s ? `<button class="li" onclick="redoSess('${s.id}')"><span class="em">🔁</span><span class="t"><b>Refaire comme la dernière fois</b><small>${esc(s.nom || SPORTS[s.sport].nom)} · ${fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' })}${s.items ? ' · charges reprises' : ''}</small></span>${ic('play')}</button>` : ''; };

// ---------- Favoris ----------
const favList = () => (S.favs = S.favs || []);
const favIs = (k, id) => favList().some(f => f.k === k && f.id === id);
const favBtn = (k, id) => `<button id="favB" class="fav-b ${favIs(k, id) ? 'on' : ''}" aria-label="${favIs(k, id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}" onclick="favToggle('${k}','${id}',event)">${favIs(k, id) ? '★' : '☆'}</button>`;

// ---------- Démarrage en 3 questions ----------
let QS = { min: 30, mat: 'mine', obj: 'renfo' };
const QS_MAT = [['mine', '🎒 Mon matériel'], ['aucun', '🏠 Rien'], ['halteres', '🏋️ Haltères'], ['kb', '🛎️ Kettlebell'], ['salle', '🏟️ Salle']];
const QS_OBJ = [['renfo', '💪 Renfo'], ['cardio', '🔥 Cardio'], ['mobi', '🧘 Mobilité'], ['mix', '⚡ Un peu de tout']];
let QS_S = null;

// ---------- Historique : cocher 2 séances pour les comparer ----------
let CMPSEL = null;

const profBlock = (t, d) => `<div class="prof-bl"><h2>${t}</h2>${d ? `<div class="mu small">${d}</div>` : ''}</div>`;
// ---------- Mon matériel : réglable à tout moment (avant : seulement via le test ou le créateur) ----------
const MAT_ALL = [['aucun', '🏠 Rien (maison)'], ['halteres', '🏋️ Haltères'], ['kb', '🛎️ Kettlebell'], ['barre', '🪜 Barre de traction'], ['elastique', '🟢 Élastiques'], ['salle', '🏟️ Salle de sport'], ['piscine', '🏊 Piscine'], ['velo', '🚴 Vélo']];
const matLine = () => { const M = S.profile.mat || []; return `<button class="li" onclick="matSheet()"><span class="em">🎒</span><span class="t"><b>Mon matériel</b><small>${M.length ? MAT_ALL.filter(([k]) => M.includes(k)).map(([, l]) => l.replace(/^\S+ /, '')).join(', ') : 'Non renseigné'}</small></span>${ic('right')}</button>`; };

// ---------- Chrono des séances guidées sauvegardé (rameur par blocs, abdos 8 min, cardio guidé) ----------
const TMKEY = 'bog_timer'; let TM_LIVE = false;
const TM_IV = setInterval(() => {
  const k = typeof CT !== 'undefined' && CT ? 'ct' : typeof AB !== 'undefined' && AB ? 'ab' : typeof GD !== 'undefined' && GD ? 'gd' : '';
  if (!k) { if (TM_LIVE) { TM_LIVE = false; try { localStorage.removeItem(TMKEY); } catch (e) {} } return; }
  const o = { ct: CT, ab: AB, gd: GD }[k], c = {}; Object.keys(o).forEach(x => { if (x !== 'iv') c[x] = o[x]; });
  try { localStorage.setItem(TMKEY, JSON.stringify({ k, o: c, rem: Math.max(0, o.pause ? o.left : o.end - Date.now()), at: Date.now() })); TM_LIVE = true; } catch (e) {}
}, 2000); if (TM_IV && TM_IV.unref) TM_IV.unref(); // (tests Node : ne bloque pas la fin)
