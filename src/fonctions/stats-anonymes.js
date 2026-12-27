// ===================== v18.9 : « Aider à améliorer Bogatyr » (statistiques anonymes, sur accord) =====================
// Le téléphone calcule des TOTAUX sur 30 jours et les envoie au plus une fois par jour.
// Jamais : dates précises, tracés GPS, notes, noms, poids, zones de douleur, maladies, données Strava.
// Identifiant tiré au hasard, qui change chaque mois (on ne peut pas suivre une personne dans le temps).
function statsOn() { return !!(S.consent || {}).stats; }
function statsId() {
  const mo = today().slice(0, 7); S.statsIds = S.statsIds || [];
  let x = S.statsIds.find(o => o.m === mo); if (!x) { x = { m: mo, id: [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('') }; S.statsIds = S.statsIds.concat(x).slice(-14); save(); }
  return x;
}
function statsReport() {
  const L = S.sessions.filter(s => daysSince(s.date) < 30 && !(s.ext && s.ext.src === 'strava')), sp = {};
  L.forEach(s => { sp[s.sport] = (sp[s.sport] || 0) + 1; });
  const W = L.flatMap(s => (s.items || []).filter(it => !(typeof isWarm === 'function' && isWarm(it))).flatMap(it => (it.sets || []).filter(z => z.w !== 'E').map(z => ({ z, t: +it.target || 0 }))));
  const done = W.filter(x => x.z.done), fail = W.filter(({ z, t }) => !z.done || z.w === 'F' || (t && +z.reps && +z.reps < t - 1)).length, feel = { f: 0, j: 0, d: 0 };
  done.forEach(({ z }) => { if (feel[z.feel] != null) feel[z.feel]++; });
  const rp = L.map(s => +s.rpe).filter(Boolean);
  let errs = []; try { errs = JSON.parse(localStorage.getItem(ERRK) || '[]').filter(e => daysSince(e.t) < 30); } catch (e) {}
  const E = {}; errs.forEach(e => { const k = (e.m + ' @ ' + e.s).slice(0, 160); E[k] = (E[k] || 0) + 1; });
  return {
    v: APP_VERSION, os: IOS ? 'ios' : /android/i.test(navigator.userAgent) ? 'android' : 'autre', pwa: !!(typeof STANDALONE === 'function' && STANDALONE()),
    n: L.length, sp, dur: L.length ? Math.round(L.reduce((a, s) => a + (+s.dur || 0), 0) / L.length) : 0, live: L.filter(s => s.items && s.items.length).length,
    sets: done.length, failPct: W.length ? Math.round(fail / W.length * 100) : null, feel, rpe: rp.length ? Math.round(rp.reduce((a, b) => a + b, 0) / rp.length * 10) / 10 : null, rpeN: rp.length,
    gps: L.filter(s => s.ext && s.ext.src === 'gps').length, gpsGap: L.filter(s => s.gpsGap).length, distFix: L.filter(s => s.distGps).length,
    va: L.filter(s => (s.items || []).some(it => (it.sets || []).some(z => z.va))).length,
    // v20.0 : aucune donnée de santé dans la mesure d'audience (ni douleurs, ni budget articulaire, ni programme de rééducation)
    prog: S.prog ? (/^(reh_|inj|bless)/.test(S.prog.id) ? null : /^(custom|pb|bike|tri|coachp)/.test(S.prog.id) ? 'perso' : String(S.prog.id).slice(0, 20)) : null, adj: (S.prog && S.prog.adjLog || []).slice(-4).map(x => x.mode),
    f: { amis: socOn(), defis: (SO().chCache || []).filter(c => c.joined).length, obj: S.event ? S.event.type || 'compet' : null, saison: typeof seasonOn === 'function' && seasonOn() ? 1 : 0, strava: !!(S.strava && S.strava.on), rappels: !!S.pushOn, theme: S.theme || 'sombre' },
    err: Object.entries(E).slice(0, 15).map(([m, c]) => ({ m, c }))
  };
}
async function statsSend(force) {
  if (!statsOn() || !SRV() || (!force && S.statsSent === today())) return;
  try { const x = statsId(); await api('/stats', { id: x.id, m: x.m, d: statsReport() }); S.statsSent = today(); save(); } catch (e) { /* réessaiera demain */ }
}
// une seule question, une seule fois, sur l'accueil
function statsAskCard() {
  if (statsOn() || S.statsAsked || !S.sessions || S.sessions.length < 3) return '';
  return `<div class="card notice"><div class="row" style="gap:10px"><span class="em">📊</span><div style="flex:1"><b>Aider à améliorer Bogatyr ?</b><div class="mu small">Envoie chaque jour des totaux anonymes (nombre de séances, séries ratées, bugs) pour régler l’appli. Jamais tes dates, parcours, notes, poids, douleurs ni blessures.</div></div></div>
    <div class="grid2" style="margin-top:8px"><button class="btn sm" onclick="S.statsAsked=today();save();render()">Non merci</button><button class="btn pri sm" onclick="statsEnable()">Oui, j’aide</button></div></div>`;
}
async function statsEnable() { S.statsAsked = today(); if (!(await consentOk('stats'))) { save(); return render(); } save(); render(); toast('📊 Merci ! Tu peux arrêter à tout moment dans Moi › Données › Confidentialité et accords', 4000); statsSend(true); }
function statsDetail() { sheet(`<h2>📊 Ce qui est envoyé</h2><p class="mu small">Exactement ce que le serveur reçoit aujourd’hui (anonyme, identifiant changé chaque mois) :</p><pre class="small" style="white-space:pre-wrap;background:rgba(255,255,255,.04);padding:10px;border-radius:12px;max-height:55vh;overflow:auto">${esc(JSON.stringify(statsReport(), null, 1))}</pre>`); }
// ---------- tableau de bord (propriétaire de l'appli) : clé saisie sur son téléphone, jamais dans une discussion ----------
// v19.0.1 : vrai champ mot de passe (pas de majuscule ni de correction automatique, remplissage par le trousseau)
function adminKeySheet() {
  sheet(`<h2>🔑 Clé admin</h2><p class="mu small">Celle enregistrée dans Cloudflare sous <b>ADMIN_KEY</b>. Elle restera sur ce téléphone.</p>
    <input class="in" id="admK" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Colle ta clé ici">
    <label class="row small" style="gap:8px;margin-top:8px"><input type="checkbox" onchange="$('#admK').type=this.checked?'text':'password'"> Afficher</label>
    <button class="btn pri w" style="margin-top:12px" onclick="const v=$('#admK').value.trim();if(v){S.adminKey=v;save();statsAdmin()}">Ouvrir le tableau de bord</button>`);
  setTimeout(() => { const i = $('#admK'); if (i) i.focus(); }, 300);
}
// v19.0.3 : diagnostic quand la clé est refusée (sans jamais afficher la clé ni celle du serveur)
const admNorm = k => String(k || '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D\u00AB\u00BB]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim().toLowerCase();
async function adminDiag(st, A) {
  const n = [...admNorm(S.adminKey || '')].length; if (A.code !== 'wait') { delete S.adminKey; save(); }
  const old = st === 403 && !A.code, L = [];
  if (st === 404 || old) L.push(`⚠️ Le serveur (${esc(SRV().replace(/^https?:\/\//, ''))}) n’a pas la dernière version${A.v ? ' (v' + esc(A.v) + ')' : ''}. Le déploiement Cloudflare a peut-être échoué : regarde l’onglet <b>Deployments</b> du worker.`);
  else if (A.code === 'nokey') L.push('🔑 Le serveur ne trouve pas <b>ADMIN_KEY</b>. Vérifie : Workers › sport-suivi › Settings › <b>Variables and Secrets</b> (pas « Build »), nom exact <b>ADMIN_KEY</b>, puis « Deploy ».');
  else if (A.code === 'bad') L.push(`La clé tapée (${n} caractères) ne correspond pas à celle du serveur. Vérifie qu’il n’y a ni guillemets ni espace copiés autour, et compare-la avec celle notée quand tu l’as créée.${A.left != null ? `<br>Encore <b>${A.left}</b> essai${A.left > 1 ? 's' : ''} avant une pause de 10 minutes.` : ''}`);
  else L.push('⚠️ ' + esc(A.err || 'Erreur ' + st));
  sheet(`<h2>📊 Tableau de bord</h2><div class="card small" style="line-height:1.6">${L.join('')}</div><p class="mu tiny">Appli v${APP_VERSION}${A.v ? ' · serveur v' + esc(A.v) : ''}. Envoie une capture de cet écran si besoin : la clé n’y apparaît pas.</p><button class="btn pri w" style="margin-top:10px" onclick="adminKeySheet()">Retaper la clé</button>`);
}
// v25.8 : ce que le serveur a consommé aujourd’hui (l’offre gratuite de Cloudflare s’arrête à 1 000 écritures, effacements et listes par jour)
function quotaHtml(q) {
  if (!q || !q.max) return ''; const L = [['Écritures', q.w], ['Effacements', q.x], ['Listes', q.l]].map(([n, v]) => [n, +v || 0]), hi = Math.max(...L.map(x => x[1])) / q.max, col = hi >= .9 ? '#f43f5e' : hi >= .7 ? '#f59e0b' : '';
  return `<h3 class="sec">Serveur aujourd’hui</h3>${col ? `<div class="tip" role="alert" style="border-color:${col};margin-bottom:10px">⚠️ <b>Quota du jour utilisé à ${Math.min(100, Math.round(hi * 100))} %.</b> ${hi >= 1 ? 'Amis, coach et sauvegarde en ligne sont arrêtés jusqu’à la remise à zéro.' : L[0][1] >= q.max * .8 ? 'Les nouvelles inscriptions sont refusées pour garder de la place aux personnes déjà inscrites.' : 'Il reste de la place, mais surveille.'} Si cela revient souvent sans robot, il est temps de passer à l’offre payante de Cloudflare.</div>` : ''}
    <div class="card">${L.map(([n, v]) => `<div class="row" style="justify-content:space-between;margin:5px 0 3px"><span class="small">${n}</span><b class="small">${nFr(v)} / ${nFr(q.max)}</b></div><div class="pbar" role="progressbar" aria-label="${n}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(v / q.max * 100))}"><i style="width:${Math.min(100, v / q.max * 100)}%${v / q.max >= .7 ? `;background:${v / q.max >= .9 ? '#f43f5e' : '#f59e0b'}` : ''}"></i></div>`).join('')}
    <div class="row" style="justify-content:space-between;margin:10px 0 3px"><span class="small">Nouveaux profils</span><b class="small">${+q.nv || 0}</b></div><div class="row" style="justify-content:space-between;margin:3px 0"><span class="small">Demandes refusées (abus)</span><b class="small">${+q.no || 0}</b></div><p class="mu tiny" style="margin:8px 0 0">Remise à zéro à ${new Date(new Date().setUTCHours(24, 0, 0, 0)).getHours()} h, heure de ton téléphone.</p></div>`;
}
async function statsAdmin() {
  if (!S.adminKey) return adminKeySheet();
  sheet('<h2>📊 Tableau de bord</h2><div class="mu small">Chargement…</div>');
  let A, r; try { r = await fetch(SRV() + '/api/stats/admin', { headers: { 'X-Admin': encodeURIComponent(S.adminKey) }, cache: 'no-store' }); A = await r.json().catch(() => ({})); }
  catch (e) { return sheet(`<h2>📊 Tableau de bord</h2><div class="card small">📶 Serveur injoignable (${esc(SRV())}) : ${esc(e.message)}</div>${srvForm()}`); }
  if (!r.ok || !A.ok) return adminDiag(r.status, A);
  const row = (l, v) => `<div class="row" style="justify-content:space-between;margin:5px 0"><span class="small">${l}</span><b class="small">${v}</b></div>`, M = A.cur || {};
  sheet(`<h2>📊 Tableau de bord</h2><p class="mu small">${esc(A.mo)} · ${M.users || 0} personne${(M.users || 0) > 1 ? 's partagent leurs' : ' partage ses'} stats</p>
    ${A.weak ? '<div class="tip" style="border-color:rgba(245,158,11,.55);margin-bottom:10px">🔑 <b>Ta clé admin est courte.</b> Dans Cloudflare, remplace ADMIN_KEY par une clé d’au moins 16 caractères au hasard.</div>' : ''}
    ${quotaHtml(A.quota)}<h3 class="sec">Entraînement</h3>
    <div class="card">${row('Séances (30 j, moy./pers.)', M.n ?? '—')}${row('Durée moyenne', (M.dur ?? '—') + ' min')}${row('Séances détaillées (séries)', (M.livePct ?? '—') + ' %')}${row('Séries ratées', (M.failPct ?? '—') + ' %')}${row('Ressenti des séries', M.feel ? `😌 ${M.feel.f} % · 💪 ${M.feel.j} % · 🥵 ${M.feel.d} %` : '—')}${row('Effort moyen noté', M.rpe ?? '—')}</div>
    <h3 class="sec">Santé de l’appli</h3><div class="card">${row('Sorties GPS coupées', `${M.gpsGap ?? 0} / ${M.gps ?? 0}`)}${row('Installée sur l’écran d’accueil', (M.pwaPct ?? '—') + ' %')}${row('Versions', esc(Object.entries(M.v || {}).map(([k, v]) => k + ' (' + v + ')').join(', ') || '—'))}</div>
    <h3 class="sec">Fonctions utilisées</h3><div class="card">${Object.entries(M.f || {}).map(([k, v]) => row(esc({ amis: '👥 Profil d’amis', defis: '🏁 Défis rejoints', obj: '🎯 Objectif daté', saison: '⚽ Saison sportive', strava: '🟧 Strava connecté', rappels: '🔔 Rappels' }[k] || k), v + ' %')).join('') || '—'}${row('Sports', esc(Object.entries(M.sp || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => (SPORTS[k] ? SPORTS[k].ic : '') + ' ' + v).join(' · ') || '—'))}</div>
    <h3 class="sec">🐞 Erreurs (30 j)</h3><div class="card small">${(A.err || []).length ? A.err.map(e => `<div style="margin:6px 0"><b>${e.c}×</b> <span class="mu">(${e.u} pers.)</span> ${esc(e.m)}</div>`).join('') : 'Aucune erreur remontée 🎉'}</div>
    <h3 class="sec">🐞 Signalements</h3><div id="admBugs" class="mu small">Chargement…</div>
    ${srvForm()}<button class="btn ghost w sm" style="margin-top:10px" onclick="delete S.adminKey;save();closeSheet()">Oublier la clé sur ce téléphone</button>`);
  admBugs();
}
// v19.8 : signalements envoyés par les utilisateurs (lecture, capture, classement, copie pour correction)
let ADM_B = [];
async function admReq(path, method = 'GET') { const r = await fetch(SRV() + '/api/bug/' + path, { method, headers: { 'X-Admin': encodeURIComponent(S.adminKey || ''), 'Content-Type': 'application/json' }, body: method === 'POST' ? '{}' : undefined, cache: 'no-store' }); const o = await r.json().catch(() => ({})); if (!r.ok || o.ok === false) throw new Error(o.err || 'Erreur ' + r.status); return o; }
async function admBugs() {
  const el = $('#admBugs'); if (!el) return;
  try { ADM_B = (await admReq('admin')).list || []; } catch (e) { el.textContent = '⚠️ ' + e.message; return; }
  const L = [...ADM_B].sort((a, b) => (a.done - b.done) || b.at.localeCompare(a.at));
  el.className = ''; el.innerHTML = L.length ? `<p class="mu small">${L.filter(x => !x.done).length} à traiter · ${L.length} au total (gardés 6 mois)</p>` + L.map(x => `<div class="card small" style="margin:8px 0;${x.done ? 'opacity:.55' : ''}">
    <div class="row" style="justify-content:space-between"><b>${x.done ? '✅' : '🆕'} ${esc(new Date(x.at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}</b><span class="mu tiny">v${esc(x.v)} · ${esc(x.os)}</span></div>
    ${x.who || x.scr ? `<div class="mu tiny">${x.who ? '👤 ' + esc(x.who) : ''}${x.who && x.scr ? ' · ' : ''}${x.scr ? '📍 ' + esc(x.scr) : ''}</div>` : ''}
    <div style="white-space:pre-wrap;margin:6px 0">${esc(x.t)}</div>
    ${x.err && x.err.length ? `<details><summary class="mu tiny">${x.err.length} erreur(s) technique(s)</summary><pre style="white-space:pre-wrap;font-size:11px">${esc(x.err.join('\n'))}</pre></details>` : ''}
    <div id="bs_${x.id}"></div>
    <div class="chips" style="margin-top:6px">${x.shot ? `<button class="chip" onclick="admShot('${x.id}')">📷 Capture</button>` : ''}<button class="chip" onclick="admCopy('${x.id}')">📋 Copier pour Claude</button><button class="chip" onclick="admDone('${x.id}')">${x.done ? '↩️ Rouvrir' : '✓ Traité'}</button><button class="chip" onclick="admDel('${x.id}')">🗑️</button></div></div>`).join('') : '<p class="mu small">Aucun signalement pour l’instant.</p>';
}
async function admShot(id) { const el = $('#bs_' + id); if (!el) return; el.innerHTML = '<span class="mu tiny">Chargement…</span>'; try { const o = await admReq('shot?id=' + id); el.innerHTML = o.shot && /^data:image\//.test(o.shot) ? `<img src="${o.shot}" style="max-width:100%;border-radius:10px;margin-top:6px">` : '<span class="mu tiny">Capture expirée</span>'; } catch (e) { el.textContent = '⚠️ ' + e.message; } }
async function admDone(id) { try { await admReq('done?id=' + id, 'POST'); admBugs(); } catch (e) { toast('⚠️ ' + e.message); } }
async function admDel(id) { if (!(await ask('Supprimer ce signalement ?', { ok: 'Supprimer', danger: true }))) return; try { await admReq('del?id=' + id, 'POST'); admBugs(); } catch (e) { toast('⚠️ ' + e.message); } }
function admCopy(id) {
  const x = ADM_B.find(b => b.id === id); if (!x) return;
  const t = `Signalement Bogatyr du ${new Date(x.at).toLocaleString('fr-FR')}\nVersion ${x.v} · ${x.os}${x.scr ? ' · écran : ' + x.scr : ''}\n\n${x.t}${x.err && x.err.length ? '\n\nErreurs :\n' + x.err.join('\n') : ''}${x.shot ? '\n\n(capture d’écran disponible dans le tableau de bord)' : ''}`;
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('📋 Copié : colle-le dans ta discussion avec Claude'), () => ask(t, { ok: 'OK' }));
}
