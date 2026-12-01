// =====================================================================
// ApexFit v6.7 : âge suivi à partir de la date de naissance (recalculé tout seul, anniversaire)
// + rendez-vous mensuel « pesée & mensurations » toujours au même jour du mois (rappel calendrier possible)
// =====================================================================
function ageFrom(d, at) {
  if (!d) return null; const b = new Date(d + 'T12:00'), n = at ? new Date(at + 'T12:00') : new Date(); if (isNaN(b)) return null;
  let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a;
}
// met à jour l’âge du profil (utilisé par les barèmes, la FC max, les calories…) et fête l’anniversaire
function ageSync(boot) {
  const P = S.profile; if (!P.naissance) return; const a = ageFrom(P.naissance); if (a == null || a < 5 || a > 110) return;
  if (+P.age !== a) {
    const old = +P.age; P.age = a; S.ageLog = S.ageLog || []; S.ageLog.push({ date: today(), age: a }); save();
    if (boot && old && a === old + 1) setTimeout(() => toast(`🎂 Joyeux anniversaire${P.prenom ? ' ' + esc(P.prenom) : ''} ! ${a} ans : FC max, barèmes et calories sont mis à jour.`, 5000), 1500);
  }
}
// champ date de naissance (remplace le champ âge)
const BIRTH_MAX = () => { const d = new Date(); d.setFullYear(d.getFullYear() - 10); return ymd(d); };
function birthInput(id) {
  const P = S.profile, v = P.naissance || '';
  return `<label class="f">Date de naissance<input class="in" type="date" id="${id}" value="${v}" min="1920-01-01" max="${BIRTH_MAX()}" onchange="const a=ageFrom(this.value);const s=document.getElementById('${id}_a');if(s)s.textContent=a!=null?a+' ans':''"><small class="mu" id="${id}_a">${v ? ageFrom(v) + ' ans' : P.age ? 'actuellement ' + P.age + ' ans' : ''}</small></label>`;
}
// lit le champ ; renvoie false (et prévient) si invalide
function birthRead(id) {
  const v = ($('#' + id) || {}).value, a = ageFrom(v);
  if (!v || a == null || a < 10 || a > 100) { toast('Indiquez votre date de naissance'); return false; }
  S.profile.naissance = v; S.profile.age = a; return true;
}
function ageLine() { const P = S.profile; return P.naissance ? `${P.age} ans` : P.age ? `${P.age} ans <a onclick="editProfile()" class="tiny">(ajouter la date de naissance)</a>` : ''; }

// ---------- pesée & mensurations du mois ----------
const mesDay = () => clamp(+S.mesDay || (() => { const B = (S.body || []).filter(b => b.poids).map(b => b.date).sort(); return B.length ? +B[0].slice(8, 10) : new Date().getDate(); })(), 1, 28);
// date du rendez-vous en cours (ce mois-ci si le jour est passé, sinon le mois précédent)
function mesSlot(ref) {
  const n = ref ? new Date(ref + 'T12:00') : new Date(), d = mesDay(); let y = n.getFullYear(), m = n.getMonth();
  if (n.getDate() < d) { m--; if (m < 0) { m = 11; y--; } }
  return ymd(new Date(y, m, d));
}
function mesNext() { const s = new Date(mesSlot() + 'T12:00'); s.setMonth(s.getMonth() + 1); return ymd(s); }
function mesDue() {
  if (S.mesOff) return false; const slot = mesSlot();
  if (S.mesSkip === slot) return false;
  return !(S.body || []).some(b => b.date >= slot && (b.poids || Object.keys(MES).some(k => k !== 'poids' && b[k] != null)));
}
// check-list du mois : tout ce qui rend le suivi complet, coché automatiquement dès que c’est fait
function mesChk() {
  const slot = mesSlot(), B = (S.body || []).filter(b => b.date >= slot), L = [];
  L.push({ k: 'poids', ic: '⚖️', n: 'Pesée', d: 'le matin, à jeun, après les toilettes', ok: B.some(b => b.poids), go: 'mesStart()' });
  L.push({ k: 'mes', ic: '📏', n: 'Mensurations', d: 'taille, hanches, poitrine, bras, cuisse', ok: B.some(b => Object.keys(MES).some(k => k !== 'poids' && k !== 'mg' && b[k] != null)), go: 'mesStart()' });
  L.push({ k: 'photo', ic: '📸', n: 'Photo du mois', d: 'face et profil, même lumière, même tenue', ok: B.some(b => b.photo), go: typeof photoMonthSheet === 'function' ? 'photoMonthSheet()' : 'mesStart()' });
  L.push({ k: 'fc', ic: '💓', n: 'Pouls au repos', d: 'au réveil, allongé, sur 1 minute', ok: (S.fcLog || []).some(x => x.date >= slot), go: 'fcRestSheet()' });
  const tDue = typeof retestDue === 'function' && S.tests.length && retestDue(), mDue = typeof tmodDueK === 'function' ? tmodDueK() : [];
  if (tDue || mDue.length) L.push({ k: 'test', ic: '🧪', n: tDue ? 'Refaire le test de capacités' : 'Refaire un test complémentaire', d: 'toutes les 6 à 8 semaines, pour mesurer vos progrès', ok: false, go: tDue ? 'startTest()' : 'tmodHub()' });
  return L.filter(x => !(S.mesChkOff || []).includes(x.k));
}
function mesCard() {
  if (S.mesOff) return ''; const slot = mesSlot(), L = mesChk(), done = L.filter(x => x.ok).length, late = Math.round((Date.now() - new Date(slot + 'T12:00')) / 864e5);
  if (S.mesSkip === slot || done === L.length || (!mesDue() && late > 7)) return '';
  const last = [...(S.body || [])].filter(b => b.poids).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const when = !mesDue() ? `Pesée faite ✅ Il reste ${L.length - done} point${L.length - done > 1 ? 's' : ''} pour un suivi complet.` : late <= 0 ? 'C’est aujourd’hui !' : late === 1 ? `⏰ En retard d’un jour (prévue hier, le ${fmtDate(slot, { day: 'numeric', month: 'long' })}) : faites-la demain matin à jeun.` : `⏰ En retard de ${late} jours (prévue le ${fmtDate(slot, { day: 'numeric', month: 'long' })}) : faites-la dès demain matin, à jeun. La suivante reste le ${fmtDate(mesNext(), { day: 'numeric', month: 'long' })}.`;
  return `<div class="card" style="border-color:${late > 0 && mesDue() ? 'rgba(251,191,36,.6)' : 'rgba(167,139,250,.55)'}"><div class="row" style="gap:12px"><span style="font-size:30px">🗓️</span><div style="flex:1"><b>Bilan du mois · ${done}/${L.length}</b><div class="mu small" style="line-height:1.45">${when}${last && mesDue() ? ` Dernière pesée : ${String(last.poids).replace('.', ',')} kg le ${fmtDate(last.date, { day: 'numeric', month: 'long' })}.` : ''}</div></div></div>
    <div class="pbar" style="margin:10px 0 6px;height:5px"><i style="width:${done / L.length * 100}%"></i></div>
    ${L.map(x => `<button class="li" style="margin:6px 0 0;${x.ok ? 'opacity:.6' : ''}" onclick="${x.ok ? '' : x.go}"><span class="em">${x.ok ? '✅' : x.ic}</span><span class="t"><b style="${x.ok ? 'text-decoration:line-through' : ''}">${x.n}</b><small>${x.d}</small></span>${x.ok ? '' : ic('right')}</button>`).join('')}
    <div class="row" style="justify-content:space-between;margin-top:10px"><button class="btn sm ghost" onclick="mesChkSettings()">Personnaliser</button><button class="btn sm ghost" onclick="pdfSheet()">📄 Bilan PDF</button><button class="btn sm ghost" onclick="S.mesSkip=mesSlot();save();render()">Pas ce mois-ci</button></div></div>`;
}
function mesChkSettings() {
  const all = [['mes', '📏 Mensurations'], ['photo', '📸 Photo du mois'], ['fc', '💓 Pouls au repos'], ['test', '🧪 Rappel des tests']], off = S.mesChkOff || [];
  sheet(`<h2>🗓️ Bilan du mois</h2><p class="mu small">La pesée est toujours proposée. Choisissez le reste :</p>${all.map(([k, n]) => `<label class="row tgl"><span style="flex:1">${n}</span><input type="checkbox" data-ck="${k}" ${off.includes(k) ? '' : 'checked'}></label>`).join('')}
    <button class="btn" style="margin-top:10px;width:100%" onclick="mesSettings()">⚖️ Changer le jour du mois (${mesDay()})</button>
    <button class="btn pri w" style="margin-top:10px" onclick="S.mesChkOff=[...document.querySelectorAll('[data-ck]')].filter(c=>!c.checked).map(c=>c.dataset.ck);save();closeSheet();render()">Enregistrer</button>`);
}
// pouls au repos : bon indicateur de forme (il baisse quand on progresse, monte avec la fatigue ou un début de maladie)
function fcRestSheet() {
  const L = (S.fcLog || []).slice(-6);
  sheet(`<h2>💓 Pouls au repos</h2><p class="small" style="line-height:1.55">Au réveil, avant de vous lever : restez allongé 1 min, puis comptez vos battements pendant <b>60 secondes</b> (au poignet ou au cou), ou lisez la valeur de votre montre.</p>
    <label class="f">Battements par minute<input class="in" id="fcR" type="number" inputmode="numeric" placeholder="62"></label>
    ${L.length ? `<div class="mu small" style="margin-top:6px">Précédents : ${L.map(x => `${x.v} (${fmtDate(x.date, { day: 'numeric', month: 'short' })})`).join(' · ')}</div>` : ''}
    <button class="btn pri w" style="margin-top:12px" onclick="fcRestSave()">${ic('check')}Enregistrer</button>`);
}
function fcRestSave() {
  const v = +$('#fcR').value; if (!v || v < 30 || v > 130) return toast('Indiquez un pouls entre 30 et 130');
  S.fcLog = S.fcLog || []; const prev = S.fcLog.at(-1); S.fcLog.push({ date: today(), v }); S.perf = S.perf || {}; S.perf.fcrep = v; save(); closeSheet(); render();
  toast(prev && v >= prev.v + 7 ? `💓 ${v} bpm : nettement plus haut que d’habitude. Fatigue, stress ou début de maladie ? Allégez la séance du jour.` : `💓 ${v} bpm enregistré (sert aussi à vos zones cardio)`, 4500);
}
// guide de mesure : comment prendre chaque mensuration au même endroit
const MES_HOW = { mg: 'même balance, même heure, pieds nus et secs', taille_t: 'au niveau du nombril, ventre relâché, en fin d’expiration', hanches: 'à l’endroit le plus large des fesses, pieds joints', poitrine: 'sous les aisselles, au niveau des mamelons, bras le long du corps',
  bras: 'au milieu entre épaule et coude, bras relâché', cuisse: 'à mi-hauteur entre l’aine et le genou, jambe relâchée', mollet: 'à l’endroit le plus large, debout', cou: 'juste sous la pomme d’Adam' };
function mesStart() {
  bodyForm();
  setTimeout(() => { const s = $('#sheetBg') || document; const p = s.querySelector('p.mu.small'); if (!p) return;
    const keys = Object.keys(MES).filter(k => MES_HOW[k]);
    p.insertAdjacentHTML('afterend', `<details class="card" style="margin:8px 0"><summary><b>📏 Comment bien mesurer</b></summary><div class="small" style="margin-top:6px;line-height:1.5">Mètre ruban posé à plat, sans serrer, toujours du même côté. ${keys.map(k => `<div>• <b>${MES[k][0]}</b> : ${MES_HOW[k]}</div>`).join('')}</div></details>`); }, 60);
}
function mesSettings() {
  sheet(`<h2>⚖️ Pesée du mois</h2><p class="mu small">Un rendez-vous fixe, le même jour chaque mois, pour comparer ce qui est comparable (le poids varie de 1 à 2 kg d’un jour à l’autre).</p>
    <label class="f">Jour du mois<select class="in" id="mD">${[...Array(28)].map((_, i) => `<option ${mesDay() === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
    <label class="row tgl"><span style="flex:1">Me le proposer sur l’accueil</span><input type="checkbox" id="mOn" ${S.mesOff ? '' : 'checked'}></label>
    <div class="grid2" style="margin-top:12px"><button class="btn" onclick="S.mesDay=+$('#mD').value;S.mesOff=!$('#mOn').checked;save();mesIcs()">📅 Rappel calendrier</button><button class="btn pri" onclick="S.mesDay=+$('#mD').value;S.mesOff=!$('#mOn').checked;save();closeSheet();render();toast('Prochaine pesée : '+fmtDate(mesNext(),{day:'numeric',month:'long'}))">Enregistrer</button></div>
    <p class="mu tiny" style="margin-top:10px">Le rappel calendrier ajoute un événement chaque mois à 7 h 30 dans le calendrier de votre téléphone, avec une alerte.</p>`);
}
function mesIcs() {
  const d = new Date(mesNext() + 'T07:30'), f = x => `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ApexFit//FR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:apexfit-pesee-${uid()}@apexfit`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(d)}`, 'DURATION:PT15M',
    `RRULE:FREQ=MONTHLY;BYMONTHDAY=${mesDay()}`, 'SUMMARY:⚖️ Pesée et mensurations ApexFit', `DESCRIPTION:À jeun, avant le petit-déjeuner. Ouvrez ApexFit : ${location.href.split(/[?#]/)[0]}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Pesée et mensurations du mois ⚖️', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })); a.download = 'apexfit-pesee.ics'; document.body.appendChild(a); a.click(); a.remove();
  closeSheet(); render(); toast('📅 Ouvrez le fichier pour ajouter le rappel mensuel', 4000);
}
function mesLine() { return `<div class="row small" style="gap:8px;margin:6px 0 10px;cursor:pointer" onclick="mesSettings()"><span>⚖️</span><span style="flex:1">Pesée et mensurations : le <b>${mesDay()}</b> de chaque mois${S.mesOff ? ' (rappel désactivé)' : (mesDue() ? (Date.now() - new Date(mesSlot() + 'T12:00') > 864e5 ? ` · <b style="color:#fbbf24">en retard</b> (prévue le ${fmtDate(mesSlot(), { day: 'numeric', month: 'long' })})` : ` · <b style="color:#a78bfa">à faire aujourd’hui</b>`) : ` · prochaine le ${fmtDate(mesNext(), { day: 'numeric', month: 'long' })}`)}</span><span class="mu">Régler ›</span></div>`; }
// évolution mois par mois (dernière mesure de chaque mois)
function mesMonthly() {
  const B = [...(S.body || [])].filter(b => b.poids).sort((a, b) => a.date.localeCompare(b.date)), M = {};
  B.forEach(b => M[b.date.slice(0, 7)] = b); const L = Object.values(M).slice(-6); if (L.length < 2) return '';
  return `<div class="card"><b>📅 Mois par mois</b>${L.map((b, i) => { const d = i ? b.poids - L[i - 1].poids : 0; return `<div class="row small" style="justify-content:space-between;padding:4px 0;border-top:${i ? '1px solid var(--line)' : '0'}"><span style="text-transform:capitalize">${fmtDate(b.date, { month: 'long', year: 'numeric' })}</span><b>${String(b.poids).replace('.', ',')} kg</b><span style="width:70px;text-align:right;color:${!i ? 'var(--mu)' : d > 0 ? '#f59e0b' : '#4ade80'}">${i ? (d > 0 ? '+' : '') + d.toFixed(1).replace('.', ',') : '—'}</span></div>`; }).join('')}</div>`;
}
