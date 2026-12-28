// ---------- v18.2 : accueil plus riche — tableau du jour (4 repères) + carrousel « En un coup d'œil » ----------
// Tout est calculé sur le téléphone, avec des données déjà présentes.
function homeKpis() {
  if (!S.sessions.length) return '';
  const R = readiness(), rec = muscleRecov(), low = Object.entries(rec).filter(([k]) => ['quadris', 'pecs', 'dorsaux', 'ischios', 'fessiers', 'epaules'].includes(k)).sort((a, b) => a[1] - b[1])[0];
  const J = typeof jbOn === 'function' && jbOn() ? JB_Z.map(z => jbState(z)).sort((a, b) => (b.k === 'douleur') - (a.k === 'douleur') || b.pct - a.pct)[0] : null, st = streak();
  const col = v => v >= 70 ? '#22c55e' : v >= 45 ? '#f59e0b' : '#f43f5e';
  const T = (ico, v, l, c, a) => `<button class="hk" onclick="${a}"><span class="hk-i">${ico}</span><b class="hc" style="--hc:${c || 'currentColor'}">${v}</b><small>${l}</small></button>`;
  return `<div class="hk-row">${T('⚡', R.score, 'forme', col(R.score), 'readinessSheet()')}${low ? T('🔋', low[1] + ' %', 'récup ' + esc(ZN[low[0]]).toLowerCase(), col(low[1]), 'recovSheet()') : ''}${J ? T('🦴', J.k === 'douleur' ? '🩹' : J.pct + ' %', esc(JB_NOM[J.z]).toLowerCase(), J.col, `jbSheet('${J.z}')`) : ''}${T('🔥', st, st > 1 ? 'jours de suite' : 'jour de suite', st ? '#f97316' : '', "go('sports',{t:'apercu'})")}</div>`;
}
var HH_I = 0;
// la semaine du lundi au dimanche : fait, prévu (programme), repos conseillé
function hhWeek() {
  const t = today(), mon = monday(new Date()), P = typeof progPlan === 'function' && S.prog ? progPlan() : null, plan = {};
  if (P) (duoOn() ? duoItems().map(i => [i.date, i.s]) : ppSchedule(P)).forEach(([d, s]) => { plan[d] = plan[d] || s; });
  const days = Array.from({ length: 7 }, (_, i) => { const d = ymd(new Date(mon.getTime() + i * 864e5 + 12 * 36e5)), S0 = S.sessions.filter(x => x.date === d), pl = plan[d];
    const mt = evAt(d), ico = S0.length ? (SPORTS[S0[0].sport] || { ic: '✅' }).ic : mt ? evWe(mt)[3] : pl ? '📌' : d < t ? '·' : '';
    return `<div data-k="${d}" class="hw-d ${d === t ? 'now' : ''} ${S0.length ? 'ok' : ''}"><small>${'LMMJVSD'[i]}</small><span>${ico}</span><em>${!S0.length && mt ? evWe(mt)[0] : S0.length ? hmin(S0.reduce((a, x) => a + (+x.dur || 0), 0)) || '✓' : pl ? esc(pl.nom.replace(/^Sem\. \d+ · /, '').split(/ [·(]/)[0].slice(0, 8)) : ''}</em></div>`; }).join('');
  const w = weekStats0 ? weekStats0() : { n: 0, min: 0 };
  return `<div class="hw">${days}</div><div class="mu tiny hc-1l" style="text-align:center;margin-top:8px">${P ? `📌 = séance du programme conseillée ce jour-là · ${progPlanLine(P).replace(/<[^>]+>/g, '')}` : `${w.n} séance${w.n > 1 ? 's' : ''} cette semaine · ${hmin(w.min) || '0 min'}`}</div>`;
}
// derniers records (toutes séances), du plus récent au plus ancien
function hhRecords() {
  const L = []; S.sessions.slice().sort((a, b) => a.date < b.date ? 1 : -1).some(s => { (s.items || []).forEach(it => (it.sets || []).forEach(z => { if (z.pr && L.length < 5) L.push([s.date, mvName(it), z]); })); return L.length >= 5; });
  if (!L.length) return '<div class="mu small" style="padding:18px 4px;text-align:center">Pas encore de record. Ils apparaîtront ici dès ta prochaine perf 🏆</div>';
  return L.map(([d, n, z]) => `<div class="row" style="justify-content:space-between;margin:7px 0;gap:8px"><span class="small" style="flex:1">🏆 ${esc(n)}</span><b class="small">${z.kg ? fr(+z.kg, 1) + ' kg × ' + z.reps : z.reps ? z.reps + ' reps' : z.sec ? secTxt(z.sec) : ''}</b><span class="mu tiny" style="min-width:58px;text-align:right">${daysSince(d) ? 'il y a ' + daysSince(d) + ' j' : 'aujourd’hui'}</span></div>`).join('');
}
function hhJoints() {
  if (typeof jbOn !== 'function' || !jbOn()) return '<div class="mu small" style="padding:18px 4px;text-align:center">Active le budget articulaire dans Santé pour suivre tes articulations.</div>';
  const Z = JB_Z.map(z => jbState(z)).sort((a, b) => b.pct - a.pct).slice(0, 5);
  return Z.map(x => `<div style="margin:7px 0"><div class="row" style="justify-content:space-between"><span class="small">${x.ic} ${esc(JB_NOM[x.z])}</span><b class="small hc" style="--hc:${x.col}">${x.k === 'douleur' ? 'douleur' : x.pct + ' %'}</b></div><div class="pbar" style="margin-top:3px;height:6px"><i style="width:${Math.min(100, x.pct)}%;background:${x.col}"></i></div></div>`).join('') + '<div class="mu tiny" style="margin-top:4px">Charge des 7 derniers jours par rapport à ton budget (repère).</div>';
}
function hhChallenges() {
  const C = (SO().chCache || []).filter(c => c.joined && c.to >= today()); if (!socOn()) return '<div class="mu small" style="padding:18px 4px;text-align:center">Crée ton profil d’amis pour rejoindre les défis du mois.</div>';
  if (!C.length) return `<div class="mu small" style="padding:14px 4px;text-align:center">Aucun défi en cours.</div><button class="btn sm w" onclick="progT='amis';SOCT='defis';CHL=null;go('sports')">Voir les défis du mois</button>`;
  return C.slice(0, 4).map(c => { const K = CH_K[c.k], D = chDays(c.k, (CHL && CHL.rows.find(x => x.id === c.id) || {}).from || today().slice(0, 8) + '01', c.to), r = CHL && CHL.rows.find(x => x.id === c.id);
    return `<div class="row" style="margin:8px 0;gap:8px;cursor:pointer" onclick="progT='amis';SOCT='defis';go('sports')"><span style="font-size:20px">${K.ic}</span><span class="small" style="flex:1">${esc(c.n)}</span><b class="small">${chFmt(c.k, chTotal(D))}</b>${r && r.rank ? `<span class="mu tiny">${['🥇', '🥈', '🥉'][r.rank - 1] || r.rank + 'e'}</span>` : ''}</div>`; }).join('');
}
// souvenir : ce que tu faisais il y a 1 an, 6 mois ou 1 mois — et la comparaison
function hhMemory() {
  const ago = n => { const d = new Date(); d.setMonth(d.getMonth() - n); return ymd(d); };
  for (const [n, l] of [[12, 'Il y a un an'], [6, 'Il y a 6 mois'], [3, 'Il y a 3 mois'], [1, 'Il y a un mois']]) {
    const d = ago(n), s = S.sessions.filter(x => Math.abs(ppDays(x.date, d)) <= 3).sort((a, b) => Math.abs(ppDays(a.date, d)) - Math.abs(ppDays(b.date, d)))[0]; if (!s) continue;
    const m0 = S.sessions.filter(x => ppDays(x.date, d) >= 0 && ppDays(x.date, d) < 30).length, m1 = S.sessions.filter(x => daysSince(x.date) < 30).length;
    return `<div class="small" style="line-height:1.5"><b>${l}</b>, le ${fmtDate(s.date, { day: 'numeric', month: 'long' })} : ${SPORTS[s.sport] ? SPORTS[s.sport].ic : ''} ${esc(s.nom || 'séance')}${s.dur ? ' · ' + hmin(s.dur) : ''}.</div>
      <div class="row" style="gap:8px;margin-top:10px"><div class="kpi" style="flex:1"><div class="l">30 j alors</div><div class="v" style="font-size:18px">${m0}</div></div><div class="kpi" style="flex:1"><div class="l">30 derniers j</div><div class="v" style="font-size:18px">${m1}</div></div></div>
      <div class="mu tiny" style="margin-top:8px">${m1 > m0 ? '📈 Tu t’entraînes plus qu’à l’époque, continue !' : m1 === m0 ? 'Même régularité qu’à l’époque.' : 'Un peu moins qu’à l’époque : une séance courte cette semaine relance la machine.'}</div>`;
  }
  return '<div class="mu small" style="padding:18px 4px;text-align:center">Reviens dans un mois : tu verras ici ce que tu faisais à la même époque 🕰️</div>';
}
function hhTip() { const T = coachTips(), t = T[Math.floor(Date.now() / 864e5) % T.length] || ['💡', 'Bois de l’eau et dors bien : ce sont tes meilleurs alliés.']; return `<div class="tipline"><span>${t[0]}</span><p>${esc(t[1])}</p></div><button class="btn ghost sm w" style="margin-top:8px" onclick="openCoach()">Tous les conseils</button>`; }
function homeGlance() {
  if (S.sessions.length < 1) return '';
  const slides = [['📅 Ma semaine', hhWeek()], ['🏆 Derniers records', hhRecords()], ['📈 Projections', projCard(1)], ['🦴 Articulations', hhJoints()], ['🏁 Mes défis', hhChallenges()], ['🕰️ Souvenir', hhMemory()], ['💡 Conseil du jour', hhTip()]];
  if (HH_I >= slides.length) HH_I = 0;
  return `<div class="hcar-w"><div class="hcar hh" id="hhcar" onscroll="hhDot(this)">${slides.map(([n, b]) => `<div class="card hcs"><div class="hc-t"><b>${n}</b></div>${b}</div>`).join('')}</div>
    <div class="hcdots hhdots">${slides.map(([n], i) => `<button aria-label="${esc(n)}" class="${i === HH_I ? 'on' : ''}" onclick="hhGo(${i})"></button>`).join('')}</div></div>`;
}
function hhDot(c) { const i = Math.round(c.scrollLeft / Math.max(1, c.clientWidth)); if (i !== HH_I) { HH_I = i; haptic(5); $$('.hhdots button').forEach((b, k) => b.classList.toggle('on', k === i)); } }
function hhGo(i) { const c = $('#hhcar'); if (c) c.scrollTo({ left: i * c.clientWidth, behavior: 'smooth' }); }
function hhInit() { const c = $('#hhcar'); if (c && HH_I) { c.style.scrollBehavior = 'auto'; c.scrollLeft = HH_I * c.clientWidth; c.style.scrollBehavior = ''; } }
