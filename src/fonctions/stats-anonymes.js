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
  const rp = L.map(s => +s.rpe).filter(Boolean), jbz = typeof jbOn === 'function' && jbOn() ? JB_Z.map(z => jbState(z)) : [];
  let errs = []; try { errs = JSON.parse(localStorage.getItem(ERRK) || '[]').filter(e => daysSince(e.t) < 30); } catch (e) {}
  const E = {}; errs.forEach(e => { const k = (e.m + ' @ ' + e.s).slice(0, 160); E[k] = (E[k] || 0) + 1; });
  return {
    v: APP_VERSION, os: IOS ? 'ios' : /android/i.test(navigator.userAgent) ? 'android' : 'autre', pwa: !!(typeof STANDALONE === 'function' && STANDALONE()),
    n: L.length, sp, dur: L.length ? Math.round(L.reduce((a, s) => a + (+s.dur || 0), 0) / L.length) : 0, live: L.filter(s => s.items && s.items.length).length,
    sets: done.length, failPct: W.length ? Math.round(fail / W.length * 100) : null, feel, rpe: rp.length ? Math.round(rp.reduce((a, b) => a + b, 0) / rp.length * 10) / 10 : null, rpeN: rp.length,
    jb: jbz.length ? { on: 1, presque: jbz.filter(x => x.k === 'presque').length, depasse: jbz.filter(x => x.k === 'depasse').length } : { on: 0 }, painN: Object.keys(S.pain || {}).length,
    gps: L.filter(s => s.ext && s.ext.src === 'gps').length, gpsGap: L.filter(s => s.gpsGap).length, distFix: L.filter(s => s.distGps).length,
    va: L.filter(s => (s.items || []).some(it => (it.sets || []).some(z => z.va))).length,
    prog: S.prog ? (/^(custom|pb_|bike|tri)/.test(S.prog.id) ? 'perso' : String(S.prog.id).slice(0, 20)) : null, adj: (S.prog && S.prog.adjLog || []).slice(-4).map(x => x.mode),
    f: { amis: !!(S.social && S.social.uid), defis: (SO().chCache || []).filter(c => c.joined).length, obj: S.event ? S.event.type || 'compet' : null, saison: typeof seasonOn === 'function' && seasonOn() ? 1 : 0, strava: !!(S.strava && S.strava.on), rappels: !!S.pushOn, theme: S.theme || 'sombre' },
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
  return `<div class="card notice"><div class="row" style="gap:10px"><span class="em">📊</span><div style="flex:1"><b>Aider à améliorer Bogatyr ?</b><div class="mu small">Envoie chaque jour des totaux anonymes (nombre de séances, séries ratées, alertes, bugs) pour régler l’appli. Jamais tes dates, parcours, notes, poids ni douleurs.</div></div></div>
    <div class="grid2" style="margin-top:8px"><button class="btn sm" onclick="S.statsAsked=today();save();render()">Non merci</button><button class="btn pri sm" onclick="statsEnable()">Oui, j’aide</button></div></div>`;
}
async function statsEnable() { S.statsAsked = today(); if (!(await consentOk('stats'))) { save(); return render(); } save(); render(); toast('📊 Merci ! Tu peux arrêter à tout moment dans Profil › Confidentialité', 4000); statsSend(true); }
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
async function admFp(k) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(admNorm(k)))); return [...d.slice(0, 2)].map(x => x.toString(16).padStart(2, '0')).join(''); }
async function adminDiag(st, A) {
  const k = S.adminKey || '', mine = { len: [...admNorm(k)].length, fp: await admFp(k) }; delete S.adminKey; save();
  const old = st === 403 && !A.code, L = [];
  if (st === 404 || old) L.push(`⚠️ Le serveur (${esc(SRV().replace(/^https?:\/\//, ''))}) n’a pas la dernière version${A.v ? ' (v' + esc(A.v) + ')' : ''}. Le déploiement Cloudflare a peut-être échoué : regarde l’onglet <b>Deployments</b> du worker.`);
  else if (A.code === 'nokey') L.push('🔑 Le serveur ne trouve pas <b>ADMIN_KEY</b>. Vérifie : Workers › sport-suivi › Settings › <b>Variables and Secrets</b> (pas « Build »), nom exact <b>ADMIN_KEY</b>, puis « Deploy ».');
  else if (A.code === 'bad') L.push(`La clé tapée ne correspond pas à celle du serveur.<br>Ta clé : <b>${mine.len}</b> caractères · empreinte <b>${mine.fp}</b><br>Serveur : <b>${A.len}</b> caractères · empreinte <b>${esc(A.fp)}</b><br><span class="mu">${mine.len !== A.len ? 'Longueurs différentes : un caractère en trop ou en moins (guillemets copiés autour, espace…).' : 'Même longueur : une lettre ou un chiffre diffère.'}</span>`);
  else L.push('⚠️ ' + esc(A.err || 'Erreur ' + st));
  sheet(`<h2>📊 Tableau de bord</h2><div class="card small" style="line-height:1.6">${L.join('')}</div><p class="mu tiny">Appli v${APP_VERSION}${A.v ? ' · serveur v' + esc(A.v) : ''}. Envoie une capture de cet écran si besoin : la clé n’y apparaît pas.</p><button class="btn pri w" style="margin-top:10px" onclick="adminKeySheet()">Retaper la clé</button>`);
}
async function statsAdmin() {
  if (!S.adminKey) return adminKeySheet();
  sheet('<h2>📊 Tableau de bord</h2><div class="mu small">Chargement…</div>');
  let A, r; try { r = await fetch(SRV() + '/api/stats/admin', { headers: { 'X-Admin': encodeURIComponent(S.adminKey) }, cache: 'no-store' }); A = await r.json().catch(() => ({})); }
  catch (e) { return sheet(`<h2>📊 Tableau de bord</h2><div class="card small">📶 Serveur injoignable (${esc(SRV())}) : ${esc(e.message)}</div>`); }
  if (!r.ok || !A.ok) return adminDiag(r.status, A);
  const row = (l, v) => `<div class="row" style="justify-content:space-between;margin:5px 0"><span class="small">${l}</span><b class="small">${v}</b></div>`, M = A.cur || {};
  sheet(`<h2>📊 Tableau de bord</h2><p class="mu small">${esc(A.mo)} · ${M.users || 0} personne${(M.users || 0) > 1 ? 's partagent leurs' : ' partage ses'} stats</p>
    <div class="card">${row('Séances (30 j, moy./pers.)', M.n ?? '—')}${row('Durée moyenne', (M.dur ?? '—') + ' min')}${row('Séances détaillées (séries)', (M.livePct ?? '—') + ' %')}${row('Séries ratées', (M.failPct ?? '—') + ' %')}${row('Ressenti des séries', M.feel ? `😌 ${M.feel.f} % · 💪 ${M.feel.j} % · 🥵 ${M.feel.d} %` : '—')}${row('Effort moyen noté', M.rpe ?? '—')}</div>
    <h3 class="sec">Santé de l’appli</h3><div class="card">${row('Budget articulaire activé', (M.jbPct ?? '—') + ' %')}${row('Zones presque au budget (moy.)', M.jbAlert ?? '—')}${row('Sorties GPS coupées', `${M.gpsGap ?? 0} / ${M.gps ?? 0}`)}${row('Installée sur l’écran d’accueil', (M.pwaPct ?? '—') + ' %')}${row('Versions', esc(Object.entries(M.v || {}).map(([k, v]) => k + ' (' + v + ')').join(', ') || '—'))}</div>
    <h3 class="sec">Fonctions utilisées</h3><div class="card">${Object.entries(M.f || {}).map(([k, v]) => row(esc({ amis: '👥 Profil d’amis', defis: '🏁 Défis rejoints', obj: '🎯 Objectif daté', saison: '⚽ Saison sportive', strava: '🟧 Strava connecté', rappels: '🔔 Rappels' }[k] || k), v + ' %')).join('') || '—'}${row('Sports', esc(Object.entries(M.sp || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => (SPORTS[k] ? SPORTS[k].ic : '') + ' ' + v).join(' · ') || '—'))}</div>
    <h3 class="sec">🐞 Erreurs (30 j)</h3><div class="card small">${(A.err || []).length ? A.err.map(e => `<div style="margin:6px 0"><b>${e.c}×</b> <span class="mu">(${e.u} pers.)</span> ${esc(e.m)}</div>`).join('') : 'Aucune erreur remontée 🎉'}</div>
    <button class="btn ghost w sm" style="margin-top:10px" onclick="delete S.adminKey;save();closeSheet()">Oublier la clé sur ce téléphone</button>`);
}
