// ===================== v21.6 : analyse IA d’une photo d’assiette (demandée par Nat) =====================
// Sur demande seulement, après accord : la photo (réduite) part au serveur Bogatyr, est lue par l’IA de Cloudflare (Workers AI),
// puis oubliée. Rien n’est enregistré, ni sur le serveur ni dans l’appli. Les chiffres sont des estimations.
// v22.0 : fonction coupée. L’ancien modèle (Llama 3.2 Vision) n’est pas autorisé aux développeurs établis dans l’Union européenne.
// Remplaçant prévu : Mistral Small 3.1 (licence Apache 2.0). Pour rouvrir : PLATE_OPEN ici et dans serveur/worker.js, plus confidentialite.html.
const PLATE_OPEN = false;
function plateStart() {
  if (!PLATE_OPEN) return toast('📸 L’analyse d’assiette est en pause');
  if (!SRV()) return toast('Serveur non configuré');
  if (S.plateOk) return platePick();
  sheet(`<h2>📸 Analyser une assiette</h2><p class="small" style="line-height:1.55">Prends ton assiette en photo, <b>vue du dessus</b> : l’IA estime ce qu’il y a dedans, les quantités, les calories et les macros.</p>
    <div class="card small" style="line-height:1.6">🔒 <b>Ta photo</b> est envoyée au serveur Bogatyr, lue par l’IA de Cloudflare, puis <b>oubliée : rien n’est enregistré</b>.<br>📏 Ce sont des <b>estimations</b> (souvent ±20 à 30 %), pas une pesée.</div>
    <div class="grid2" style="margin-top:12px"><button class="btn ghost" onclick="closeSheet()">Annuler</button><button class="btn pri" onclick="S.plateOk=today();save();platePick()">📸 D’accord, photo</button></div>`);
}
function platePick() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment');
  i.style.display = 'none'; document.body.appendChild(i); i.onchange = () => { const f = i.files && i.files[0]; i.remove(); if (f) plateSend(f); }; i.click();
}
// photo réduite à 768 px (rapide, légère, suffisante pour l’IA)
function plateShrink(f) {
  return new Promise((ok, ko) => { const im = new Image(), u = URL.createObjectURL(f); im.onload = () => { const k = Math.min(1, 768 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .8)); }; im.onerror = () => { URL.revokeObjectURL(u); ko(new Error('photo illisible')); }; im.src = u; });
}
async function plateSend(f) {
  let img; try { img = await plateShrink(f); } catch { return toast('📸 Photo illisible'); }
  sheet(`<h2>📸 Analyse en cours…</h2><img src="${img}" alt="Ton assiette" style="width:100%;border-radius:14px;margin:6px 0 10px"><p class="mu small">L’IA regarde ton assiette (quelques secondes).</p>`);
  let o; try { const r = await fetch(SRV() + '/api/plate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ img }) }); o = await r.json(); } catch { o = { ok: false, err: navigator.onLine === false ? 'Pas de connexion : l’analyse a besoin d’Internet.' : 'Le serveur ne répond pas. Réessaie dans un instant.' }; }
  plateShow(img, o);
}
function plateShow(img, o) {
  if (!o || !o.ok) return sheet(`<h2>📸 Analyse impossible</h2><p class="small">${esc((o && o.err) || 'Erreur inconnue')}</p><div class="grid2" style="margin-top:12px"><button class="btn ghost" onclick="closeSheet()">Fermer</button><button class="btn pri" onclick="platePick()">📸 Autre photo</button></div>`);
  const T = o.total || {}, N = typeof nutPlan === 'function' ? nutPlan() : null, pct = N && N.kcal ? Math.round(T.kcal / N.kcal * 100) : null;
  sheet(`<h2>🍽️ Ton assiette</h2><img src="${img}" alt="Ton assiette" style="width:100%;max-height:220px;object-fit:cover;border-radius:14px;margin:4px 0 10px">
    ${o.aliments.length ? `<div class="kpi" style="text-align:center;margin:6px 0 10px"><div class="l">Estimation</div><div class="v">≈ ${T.kcal} <small>kcal</small></div>${pct != null ? `<div class="mu tiny">soit environ ${pct} % de ton objectif du jour (${N.kcal} kcal)</div>` : ''}</div>
    <div class="macros"><div style="--c:#f472b6"><b>${T.prot} g</b><small>Protéines</small></div><div style="--c:#f59e0b"><b>${T.gluc} g</b><small>Glucides</small></div><div style="--c:#38bdf8"><b>${T.lip} g</b><small>Lipides</small></div></div>
    <h3 class="sec">Ce que l’IA a vu</h3>${o.aliments.map(x => `<div class="li" style="cursor:default"><span class="t"><b>${esc(x.nom)}</b><small>≈ ${x.g} g · ${x.kcal} kcal · P ${x.prot} g · G ${x.gluc} g · L ${x.lip} g</small></span></div>`).join('')}` : ''}
    ${o.remarque ? `<div class="tip" style="margin-top:10px">💬 ${esc(o.remarque)}</div>` : ''}
    <p class="mu tiny" style="margin-top:10px;line-height:1.5">Fiabilité : ${esc(o.confiance || 'moyenne')}. Estimation par l’IA à partir d’une seule photo : les sauces, l’huile et les quantités cachées sont difficiles à voir. La photo n’a pas été gardée.</p>
    <div class="grid2" style="margin-top:12px"><button class="btn ghost" onclick="closeSheet()">Fermer</button><button class="btn pri" onclick="platePick()">📸 Autre assiette</button></div>`);
}
