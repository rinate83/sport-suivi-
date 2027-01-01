// ===================== v36.6 : TON ANNÉE EN RELIEF =====================
// Accepté par Nat le 01/01/2027 (démo « Ton année ») : chaque semaine est un morceau de montagne, d’autant plus haut qu’elle était chargée (temps × effort). Un bonhomme marche sur la crête, les vrais moments forts sont des panneaux.
// Une case dans Suivi › Mes bilans toute l’année ; une invitation sur Aujourd’hui du 26 décembre au 15 janvier, qui disparaît dès qu’on l’ouvre ou qu’on la ferme.
// Tout est calculé sur le téléphone à partir des séances : rien n’est inventé, envoyé ni partagé (les sorties Strava comptent, puisque seule la personne voit cet écran). Une pause reste « une pause » : jamais de cause, jamais de donnée de santé.
const AN_MIN = 8, AN_PASSE = 4; // semaines d’entraînement avant d’ouvrir : l’année en cours, une année finie (elle ne peut plus grandir)
const AN_KM = { course: 'Ta plus longue course', velo: 'Ta plus longue sortie à vélo', natation: 'Ta plus longue nage', marche: 'Ta plus longue marche', ergo: 'Ta plus longue rame' };
const anJ = s => fmtDate(s, { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ');
const anDif = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5); // jours entre deux dates, changement d’heure compris
// une année : semaines du lundi au dimanche, de la première séance (ou du 1er janvier) à aujourd’hui (ou au 31 décembre)
function anCalc(y, now = new Date()) {
  const a = `${y}-01-01`, z = y === now.getFullYear() ? ymd(now) : `${y}-12-31`, V = S.sessions.filter(s => s.date), L = V.filter(s => s.date >= a && s.date <= z).sort((p, q) => p.date.localeCompare(q.date)); if (!L.length) return null;
  const neuf = !V.some(s => s.date < a), w0 = ymd(monday(parseD(neuf ? L[0].date : a))), N = Math.floor(anDif(w0, z) / 7) + 1, W = Array(N).fill(0), C = W.map(() => ({ n: 0, min: 0, km: 0, t: 0 })), at = d => (anDif(w0, d) + .5) / 7;
  L.forEach(s => { const i = Math.floor(at(s.date)), c = C[i]; if (countable(s)) c.n++; c.min += +s.dur || 0; c.km += distKm(s); c.t += volKg(s) / 1000; W[i] += (+s.dur || 0) / 60 * rpeOf(s) / 6; });
  const R = { y, w0, N, W, C, L, neuf, wk: C.filter(c => c.n).length, tot: C.reduce((p, c) => ({ n: p.n + c.n, min: p.min + c.min, km: p.km + c.km, t: p.t + c.t }), { n: 0, min: 0, km: 0, t: 0 }) }; R.F = anForts(R, a, at); return R;
}
// les moments forts, par ordre d’importance ; deux panneaux trop proches : le plus important reste
function anForts(R, a, at) {
  const { L, W, C, N, w0 } = R, F = [], add = (x, t, s) => F.push({ x, t, s }), top = (A, f) => A.reduce((m, s) => f(s) > f(m) ? s : m, A[0]), w = W.indexOf(Math.max(...W));
  if (W[w] > 0) add(w + .5, 'Ton plus haut sommet', `${hmin(C[w].min)}, semaine du ${anJ(ymdAdd(w0, w * 7))}`);
  // charges : record jamais soulevé avant, après au moins 4 séances de l’exercice dans l’année
  const M = {}; S.sessions.filter(s => s.date).sort((p, q) => p.date.localeCompare(q.date)).forEach(s => (s.items || []).forEach(it => { if (it.soin) return; const k = Math.max(0, ...(it.sets || []).filter(z => tpW(z) && +z.reps).map(z => +z.kg || 0)); if (!k) return; const m = M[it.mv] = M[it.mv] || { n: 0, best: 0, d: '', deb: k }; if (s.date > L.at(-1).date) return; if (s.date >= a) m.n++; if (k > m.best) { m.best = k; m.d = s.date; } }));
  const fo = Object.entries(M).filter(([, m]) => m.n >= 4 && m.d >= a && m.best > m.deb).sort((p, q) => q[1].n - p[1].n).map(([mv, m]) => [m.d, `${(Object.values(OC_F).find(f => f[1][0] === mv) || [mvName({ mv }).split(/[,(]/)[0].trim()])[0]} : ${kgTxt(m.best)} kg`]);
  const km = Object.keys(AN_KM).map(k => [k, L.filter(s => s.sport === k && +s.dist > 0)]).filter(x => x[1].length >= 3).sort((p, q) => q[1].length - p[1].length).map(([k, A]) => { const s = top(A, distKm); return [s.date, AN_KM[k], `${SPORTS[k].dist === 'm' ? nFr(s.dist) + ' m' : fr(distKm(s), 1).replace(/,0$/, '') + ' km'}, ${anJ(s.date)}`]; });
  const put = (A, i) => A[i] && add(at(A[i][0]), A[i][1], A[i][2] || anJ(A[i][0])); put(fo, 0); put(km, 0);
  // plus longue pause : au moins deux semaines entre deux jours d’activité
  let p = [0]; L.forEach((s, i) => { const g = i ? anDif(L[i - 1].date, s.date) : 0; if (g > p[0]) p = [g, L[i - 1].date, s.date]; }); if (p[0] > 14) { const n = Math.floor((p[0] - 1) / 7), m = [p[1], p[2]].map(d => fmtDate(d, { month: 'long' })), de = x => (/^[ao]/.test(x) ? 'd’' : 'de ') + x; add((at(p[1]) + at(p[2])) / 2, `${n} semaines de pause`, m[0] === m[1] ? 'en ' + m[0] : `${de(m[0])} à ${m[1]}`); }
  if (R.neuf) add(at(L[0].date), 'Ta première séance', anJ(L[0].date)); put(fo, 1); put(km, 1); const lg = top(L, s => +s.dur || 0); if (+lg.dur >= 20) add(at(lg.date), 'Ta plus longue séance', `${hmin(+lg.dur)}, ${anJ(lg.date)}`);
  const px = anLong(N) / N, K = []; F.forEach(f => { if (K.length < 8 && K.every(k => Math.abs(k.x - f.x) * px > .55)) K.push(f); }); return K.sort((p, q) => p.x - q.x);
}
const anLong = N => clamp(N * .42, 9, 22.3); // longueur de la chaîne : une année entière, ou quelques semaines étirées
const anOk = (D, now = new Date()) => !!D && D.wk >= (D.y === now.getFullYear() ? AN_MIN : AN_PASSE);
const anYears = (now = new Date()) => [...new Set(S.sessions.map(s => +String(s.date || '').slice(0, 4)))].filter(y => y > 1990 && y <= now.getFullYear()).sort().map(y => anCalc(y, now)).filter(D => anOk(D, now));
// bruit de montagne (toujours le même pour une année donnée)
const anH2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, anNo = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (anH2(i, j) * (1 - u) + anH2(i + 1, j) * u) * (1 - v) + (anH2(i, j + 1) * (1 - u) + anH2(i + 1, j + 1) * u) * v; };
const anRoc = (x, y) => { let s = 0, a = .5, k = 1; for (let o = 0; o < 5; o++) { s += a * (1 - Math.abs(2 * anNo(x * k + o * 17, y * k) - 1)); a *= .5; k *= 2.07; } return s; };
// hauteur de la crête à la semaine t (courbe douce qui passe par chaque semaine), 1 = la plus haute
function anCrete(W) { const mx = Math.max(3, ...W), N = W.length, p = k => W[clamp(k, 0, N - 1)] / mx; return t => { t = clamp(t - .5, 0, Math.max(0, N - 1.001)); const i = Math.floor(t), f = t - i, a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return Math.max(.016, b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))); }; }
// la même chaîne en silhouette, pour la case et l’invitation
function anRidge(D) {
  const c = anCrete(D.W), n = 90, P = (k, h, o) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * D.N, q = i / n, e = Math.min(1, q * 9, (1 - q) * 14); return `${(q * 300).toFixed(1)} ${(100 - e * (o + h * c(t + k) * (.72 + .5 * anRoc(q * 7 + D.y + k * 9, k + 2)))).toFixed(1)}`; }).join('L');
  return `<svg class="an-rg" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path class="an-r2" d="M0 100L${P(1.7, 66, 12)}L300 100Z"/><path class="an-r1" d="M0 100L${P(0, 84, 4)}L300 100Z"/><path class="an-rl" d="M${P(0, 84, 4)}"/></svg>`;
}
const anNb = D => `${nFr(D.tot.n)} séance${D.tot.n > 1 ? 's' : ''} en relief`;
// ---------- portes : Suivi › Mes bilans, et Aujourd’hui autour du Nouvel An ----------
function anCase(now = new Date()) {
  const D = anYears(now).at(-1), b = (n, d, a, x) => `<button class="cs k-g an-c${x ? '' : ' nu'}" onclick="${a}" style="${csK('mer')}">${x}<b>${n}</b><small>${d}</small></button>`; if (D) return b(`Ton année ${D.y}`, anNb(D), `anOpen(${D.y})`, anRidge(D));
  const c = anCalc(now.getFullYear(), now), r = AN_MIN - (c ? c.wk : 0), m = `encore ${r} semaine${r > 1 ? 's' : ''}`; return b('Ton année', m + ' d’entraînement', `toast('Ton année en relief s’ouvre après ${AN_MIN} semaines d’entraînement : ${m}')`, c ? anRidge(c) : '');
}
function anInvite(now = new Date()) {
  const m = now.getMonth(), j = now.getDate(), y = m === 11 && j >= 26 ? now.getFullYear() : m === 0 && j <= 15 ? now.getFullYear() - 1 : 0; if (!y || S.anVu === y) return ''; const D = anCalc(y, now); if (!anOk(D, now)) return '';
  return `<div class="an-in"><button class="an-go" onclick="anOpen(${y})">${anRidge(D)}<b>Ton année ${y} est prête</b><small>Survole tes ${nFr(D.tot.n)} séances</small></button><button class="an-no" onclick="S.anVu=${y};save();render()" aria-label="Ne plus afficher">${ic('x')}</button></div>`;
}
// ---------- l’écran ----------
// séances, temps, distance, tonnage ; une ligne vide sur l’année entière n’est pas montrée
const anTot = (v, max) => [[nFr(Math.round(v.n)), 'séances'], [v.min < 60 ? hmin(v.min) : nFr(Math.round(v.min / 60)) + ' h', 'd’effort'], max.km >= 1 && [nFr(Math.round(v.km)) + ' km', 'parcourus'], max.t >= 1 && [nFr(Math.round(v.t)) + ' t', 'soulevées']].filter(Boolean).map(([x, y]) => `<div><b>${x}</b>${y}</div>`).join('');
let AN = null;
function anOpen(y) {
  const Y = anYears(), D = Y.find(x => x.y === y) || Y.at(-1); if (!D) return; anClose(); closeSheet(); if (S.anVu !== D.y && D.y >= new Date().getFullYear() - 1) { S.anVu = D.y; save(); render(); }
  const d = document.createElement('div'); d.id = 'anp'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', `Ton année ${D.y}`);
  d.innerHTML = `<canvas id="anGl" role="img" aria-label="Ton année ${D.y} dessinée comme une chaîne de montagnes : plus la semaine était chargée, plus le sommet est haut"></canvas><div id="anLa" aria-hidden="true"><div id="anBo">${bhSvg('marche')}</div></div>
    <div class="an-hu"><h1 id="anT">Ton année ${D.y}</h1><div class="an-to" id="anN">${anTot(D.tot, D.tot)}</div>${Y.length > 1 ? `<div class="an-ys">${Y.map(x => `<button class="chip ${x === D ? 'on' : ''}" aria-pressed="${x === D}" onclick="anOpen(${x.y})">${x.y}</button>`).join('')}</div>` : ''}</div><button class="an-x" onclick="anClose()" aria-label="Fermer">${ic('x')}</button>
    <ul class="vh">${D.F.map(f => `<li>${esc(f.t)} : ${esc(f.s)}</li>`).join('')}</ul>
    <div class="an-ba"><div class="an-rs"><button class="an-jo" id="anJ" onclick="AN&&AN.joue()"></button><input id="anR" type="range" min="0" max="1000" value="1000" oninput="AN&&AN.va(this.value/1000)" onchange="AN&&AN.pose()" aria-label="Moment de l’année"></div><p>Plus le sommet est haut, plus la semaine était chargée.</p></div>`;
  document.body.appendChild(d); document.body.style.overflow = 'hidden'; AN = anScene(D); setTimeout(() => AN && AN.monte(), 60);
}
function anClose() { if (AN) AN.fin(); AN = null; const e = $('#anp'); if (e) { e.remove(); document.body.style.overflow = ''; } }
// sans puce graphique : la silhouette et les moments forts, en clair
function anPlat(D) { const e = $('#anp'); if (!e) return; e.classList.add('plat'); $('#anGl').remove(); $('#anLa').innerHTML = anRidge(D); $('#anLa').insertAdjacentHTML('afterend', `<div class="an-li" aria-hidden="true">${D.F.map(f => `<p><b>${esc(f.t)}</b>${esc(f.s)}</p>`).join('')}</div>`); $('#anp .an-ba').remove(); }
// terrain calculé une fois, dessiné par la puce graphique, sans bibliothèque ; arrêté après 20 s sans toucher, mémoire rendue à la fermeture
function anScene(D) {
  const { W, C: SEM, N, w0 } = D, calme = reduced(), LX = anLong(N), PX = LX / N, gr = (D.y - 2026) * 5.3, gd = clamp((LX - 9) / 12, 0, 1), /* 0 = quelques semaines, 1 = année entière */ haut = anCrete(W), lis = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const crete = x => .10 + haut(x / PX) * 2.04 * lis(-1.5, .3, x) * (1 - lis(LX + .2, LX + 2.5, x) * .8), cy = x => .75 * Math.sin(x * .42 + .4) + .35 * Math.sin(x * 1.05);
  function H(x, y) { const L = crete(x), d = Math.abs(y - cy(x)), r = anRoc(x * .62 + 3 + gr, y * .62), f = Math.exp(-Math.pow(d / (.56 + .46 * L), 1.12)), r2 = anRoc(x * 2.3 + 9 + gr, y * 2.3), c = 1 - Math.exp(-d * d * 9); return L * f * (1 + ((r - .55) * 1.5 + (r2 - .55) * .42) * c) + c * lis(.5, 3.4, d) * (.16 + 1.7 * r * r * lis(1.8, 7, d) + .10 * r2) * .85 - .06; }
  const X0 = Math.min(-3, LX - 24), X1 = LX + 4, Y0 = -7, Y1 = 9.5, E = .062, nx = Math.round((X1 - X0) / E), ny = Math.round((Y1 - Y0) / E);
  let gl, pT, pC, pL, vT, nI, vL, nL, pret = 0, raf = 0, T = 1, lit = 0, vol = 0, cible = 0, sale = 1, avant = 0, touche = 0, fin = 0, dpr = Math.min(1.75, devicePixelRatio || 1), nb = 0, tb = 0, fixe = 0, saut = 0, pas = 0, allure = 0, Cm; const LA = [];
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(o)); return o; };
  const prog = (v, f) => { const p = gl.createProgram(), u = {}; gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const CIEL = `vec3 ciel(vec3 d){float e=d.z,a=max(0.,dot(normalize(d.xy+1e-5),vec2(-.17,.985)));vec3 c=mix(vec3(.030,.120,.125),vec3(.010,.026,.060),smoothstep(-.02,.30,e));c=mix(c,vec3(.006,.010,.030),smoothstep(.22,.8,e));c+=(vec3(.10,.42,.33)*pow(a,3.)+vec3(.85,.52,.22)*pow(a,26.)*.55)*exp(-max(e,0.)*11.)*.55;return c;}`;
  // petites roches : relief ajouté à la lumière, pas au maillage
  const ROC = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float rc(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*(1.-abs(2.*ns(p)-1.));a*=.5;p=mat2(1.6,1.2,-1.2,1.6)*p;}return s;}`;
  function scene() {
    const w = nx + 1, Z = new Float32Array(w * (ny + 1)), V = new Float32Array(w * (ny + 1) * 6), I = new Uint32Array(nx * ny * 6); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) Z[j * w + i] = H(X0 + i * E, Y0 + j * E);
    for (let j = 0, k = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, k += 6) { const a = (Z[j * w + Math.min(nx, i + 1)] - Z[j * w + Math.max(0, i - 1)]) / (2 * E), b = (Z[Math.min(ny, j + 1) * w + i] - Z[Math.max(0, j - 1) * w + i]) / (2 * E), n = 1 / Math.hypot(a, b, 1); V[k] = X0 + i * E; V[k + 1] = Y0 + j * E; V[k + 2] = Z[j * w + i]; V[k + 3] = -a * n; V[k + 4] = -b * n; V[k + 5] = n; }
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * w + i; I[k++] = a; I[k++] = a + 1; I[k++] = a + w; I[k++] = a + 1; I[k++] = a + w + 1; I[k++] = a + w; } nI = I.length;
    const tab = (d, A) => { const o = gl.createVertexArray(), tt = A.reduce((x, y) => x + y) * 4; gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); let s = 0; A.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, tt, s * 4); s += n; }); return o; };
    vT = tab(V, [3, 3]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    // sentier : un ruban posé sur la crête
    const R = [], M = 1400; for (let i = 0; i <= M; i++) { const x = .25 + (LX - .25) * i / M, y = cy(x), dx = (cy(x + .01) - cy(x - .01)) / .02, n = Math.hypot(dx, 1); for (const s of [-1, 1]) { const px = x - dx / n * s * .036, py = y + s * .036 / n; R.push(px, py, Math.max(H(px, py), H(x, y)) + .022, i / M, s); } } vL = tab(new Float32Array(R), [3, 2]); nL = R.length / 5;
    pT = prog('layout(location=0)in vec3 p;layout(location=1)in vec3 n;uniform mat4 m;out vec3 P,N;void main(){P=p;N=n;gl_Position=m*vec4(p,1.);}', `in vec3 P,N;uniform vec3 o,s;uniform float a;out vec4 c;${CIEL}
    ${ROC}void main(){vec3 n=normalize(N),d=P-o;float q=length(d),z=P.z;d/=q;
    vec2 u=P.xy*vec2(3.1,3.1)+z*1.7;float e0=.035,r0=rc(u),am=.26*smoothstep(22.,3.,q)*smoothstep(.12,.55,z)*(1.25-n.z);n=normalize(n+am*vec3(r0-rc(u+vec2(e0,0.)),r0-rc(u+vec2(0.,e0)),0.)/e0*.32);
    float l=max(0.,dot(n,s)),y=pow(1.-max(0.,dot(n,-d)),4.),g=smoothstep(1.12,1.42,z+(n.z-.62)*.85+(r0-.5)*.35);
    vec3 b=mix(vec3(.010,.034,.050),vec3(.030,.088,.092),smoothstep(0.,.9,z));b=mix(b,vec3(.070,.085,.105),smoothstep(.55,1.2,z)*smoothstep(.95,.5,n.z));b=mix(b,vec3(.42,.52,.64),g);
    vec3 k=b*(vec3(.22,.34,.42)*(.5+.5*n.z)+vec3(1.55,1.18,.82)*l*1.35)+vec3(.10,.42,.36)*y*.10;
    float h=z*13.,f=fwidth(h),e=abs(fract(h-.5)-.5)/f,L=(1.-smoothstep(.3,1.25,e))*clamp(1.35-f*1.8,0.,1.),M=step(mod(floor(h+.5),5.),.5);
    vec3 t=mix(vec3(.05,.42,.42),vec3(.16,.86,.56),smoothstep(.05,.8,z));t=mix(t,vec3(1.,.80,.42),smoothstep(.9,1.7,z));k+=t*L*(.22+.42*M)*(1.-g*.72);
    k=1.-exp(-k*1.55);float w=1.-exp(-pow(q*a,2.4));c=vec4(mix(k,ciel(vec3(d.xy,max(d.z,0.)*.4)),w)+(hs(gl_FragCoord.xy)-.5)/170.,1.);}`);
    pC = prog('out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,.9999,1.);}', `in vec2 q;uniform vec3 x,y,z;uniform vec2 k;out vec4 c;${CIEL}
    void main(){vec3 d=normalize(z+x*q.x*k.x+y*q.y*k.y);vec3 e=ciel(d);vec2 g=vec2(atan(d.y,d.x),d.z)*90.;vec2 i=floor(g);float r=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);vec2 f=fract(g)-vec2(.5);e+=vec3(.8,.9,1.)*step(.975,r)*smoothstep(.16,.0,length(f))*smoothstep(.12,.45,d.z)*(.35+.6*fract(r*77.));c=vec4(e+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/170.,1.);}`);
    pL = prog('layout(location=0)in vec3 p;layout(location=1)in vec2 t;uniform mat4 m;out vec2 v;out vec3 P;void main(){v=t;P=p;gl_Position=m*vec4(p,1.);gl_Position.z-=.0016*gl_Position.w;}', 'in vec2 v;in vec3 P;uniform float T,a;uniform vec3 o;out vec4 c;void main(){float f=v.x<=T?1.:step(.5,fract(v.x*170.))*.34,b=1.-smoothstep(.45,1.,abs(v.y));float w=exp(-pow(length(P-o)*a,2.2));vec3 k=mix(vec3(1.,.80,.36),vec3(1.,.97,.86),1.-abs(v.y));c=vec4(k,f*b*w);}');
    gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); pret = 1;
  }
  function monte() {
    const cv = $('#anGl'); if (!cv || fin) return; gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' }); if (!gl) return anPlat(D);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); pret = 0; stop(); }); cv.addEventListener('webglcontextrestored', () => { if (!fin) { scene(); marche(); } });
    try { scene(); } catch (e) { return anPlat(D); } panneaux(); ico(); cv.parentNode.addEventListener('pointerdown', marche, { passive: true }); addEventListener('resize', vite); document.addEventListener('visibilitychange', vite); marche();
  }
  const stop = () => { cancelAnimationFrame(raf); raf = 0; }, marche = () => { touche = performance.now(); sale = 1; if (!raf && pret && !fin && !document.hidden) { avant = tb = 0; raf = requestAnimationFrame(image); } }, vite = () => { if (document.hidden) stop(); else marche(); };
  // caméra
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nz = a => { const n = Math.hypot(...a); return a.map(v => v / n); }, dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mel = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const doux = x => { let s = 0; for (let i = -4; i <= 4; i++) s += crete(x + i * .28); return s / 9; };
  function camera(now, asp) {
    const x = .25 + (LX - .25) * T, z = doux(x), g = calme || fixe ? 0 : Math.sin(now / 5200), v = { o: [x - 1.7 + .12 * g, cy(x) - 2.9, z + 1.25], c: [x + .45, cy(x) + .1, z * .84 + .46] }, e = { o: [LX + 4.6 + 2 * gd, -3.3 - .2 * gd + .45 * g, 5 + 1.3 * gd], c: [LX - 6.4 - 3 * gd, .1, .45] };
    const o = mel(e.o, v.o, vol), c = mel(e.c, v.c, vol), ky = Math.tan(23 * Math.PI / 180) * (asp < .62 ? .62 / asp * .92 : 1), kx = ky * asp; o[2] = Math.max(o[2], H(o[0], o[1]) + .5); const Z = nz(sub(c, o)), X = nz(cr(Z, [0, 0, 1])), Y = cr(X, Z), n = .08, f = 60, q = (f + n) / (f - n);
    const A = [X[0] / kx, Y[0] / ky, Z[0] * q, Z[0], X[1] / kx, Y[1] / ky, Z[1] * q, Z[1], X[2] / kx, Y[2] / ky, Z[2] * q, Z[2], -dt(X, o) / kx, -dt(Y, o) / ky, -dt(Z, o) * q - 2 * f * n / (f - n), -dt(Z, o)];
    Cm = { A, o, X, Y, Z, kx, ky, x, a: .036 + .060 * vol };
  }
  const SOL = nz([.42, -.72, .46]), proj = (p, w, h) => { const A = Cm.A, q = A[3] * p[0] + A[7] * p[1] + A[11] * p[2] + A[15]; return [(1 + (A[0] * p[0] + A[4] * p[1] + A[8] * p[2] + A[12]) / q) / 2 * w, (1 - (A[1] * p[0] + A[5] * p[1] + A[9] * p[2] + A[13]) / q) / 2 * h, q]; };
  const cache = p => { const d = sub(p, Cm.o), n = Math.hypot(...d); for (let k = Math.max(.1, 1 - 6 / n); k < .97; k += .045) if (H(Cm.o[0] + d[0] * k, Cm.o[1] + d[1] * k) > Cm.o[2] + d[2] * k + .02) return 1; return 0; };
  // étiquettes : mois au loin, moments forts au passage
  const moisDe = i => ymdAdd(w0, Math.round(clamp(i, 0, N - .01) * 7 + .01)), nomM = d => fmtDate(d < D.y + '-01-01' ? D.y + '-01-01' : d > D.y + '-12-31' ? D.y + '-12-31' : d, { month: 'long' });
  function panneaux() {
    if (LA.length) return; const la = (c, x, dz, h, m) => { const e = document.createElement('div'); e.className = 'an-l ' + c; e.innerHTML = h; $('#anLa').append(e); const X = x * PX, Y = cy(X); LA.push({ e, c, m, p: [X, Y, H(X, Y) + dz], x: X, w: e.offsetWidth, h: e.offsetHeight, a: 0 }); };
    const M = {}; W.forEach((v, i) => { const n = nomM(ymdAdd(w0, i * 7 + 3)); if (!(n in M) || v > W[M[n]]) M[n] = i; }); const K = Object.entries(M), p = Math.ceil(K.length / 4); K.forEach(([n, i], j) => la('m', i + .5, .24, n, (K.length - 1 - j) % p === 0)); D.F.forEach(f => la('f', Math.min(N, f.x + .04 / PX), .10, `${esc(f.t)}<small>${esc(f.s)}</small>`));
  }
  function etiquettes(w, h) {
    const pris = [], L = LA.map(l => ({ l, q: proj(l.p, w, h) })).sort((a, b) => a.l.c < b.l.c ? -1 : a.l.c > b.l.c ? 1 : a.q[2] - b.q[2]), y0 = ($('#anp .an-hu') || {}).offsetHeight || 60;
    for (const { l, q } of L) {
      const f = l.c === 'f', s = clamp(12 / q[2], .92, 1.1), x = q[0] - l.w / 2, y = q[1] - l.h - (f ? 76 * s : 0), B = [q[0] - l.w * s / 2, y + l.h * (1 - s), q[0] + l.w * s / 2, y + l.h]; let v = q[2] > .6 && q[2] < (f ? 7 : 30) && B[0] > 6 && B[2] < w - 6 && B[1] > (f && vol > .5 ? y0 : 60) && y < h - 120;
      v = v && (vol > .5 ? f ? Math.abs(l.x - Cm.x - .5) < 2.3 : l.x > Cm.x + 1.1 : !f && l.m); if (v && pris.some(b => b[0] < B[2] && B[0] < b[2] && b[1] < B[3] && B[1] < b[3])) v = 0; if (v && cache(l.p)) v = 0; if (v) pris.push(B);
      l.a += ((v ? f ? 1 : Math.min(1, 22 / q[2]) : 0) - l.a) * (calme ? 1 : .18); l.e.style.opacity = l.a < .02 ? 0 : l.a.toFixed(2); l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(2)})`;
    }
    const p = [Cm.x, cy(Cm.x), H(Cm.x, cy(Cm.x)) + .03], q = proj(p, w, h), b = $('#anBo'); b.style.opacity = vol > .6 ? 1 : 0; b.style.transform = `translate(${(q[0] - 36).toFixed(1)}px,${(q[1] - 72 * 60 / 64).toFixed(1)}px) scale(${Math.min(1.15, 3.3 / q[2]).toFixed(2)})`;
    if (lit && !calme) { const P = bhPose('marche', pas / 1150 % 1), E_ = [...b.querySelectorAll('path')], hd = b.querySelector('circle'); P.d.forEach((d, i) => { if (d || E_[i].getAttribute('d')) E_[i].setAttribute('d', d); }); hd.setAttribute('cx', P.hd[0].toFixed(1)); hd.setAttribute('cy', P.hd[1].toFixed(1)); }
  }
  // chiffres : ceux de l’année en vue d’ensemble, cumulés jusqu’ici pendant le survol
  const QU = ['n', 'min', 'km', 't'], cum = SEM.reduce((a, c) => (a.push(Object.fromEntries(QU.map(k => [k, a.at(-1)[k] + c[k]]))), a), [{ n: 0, min: 0, km: 0, t: 0 }]); let der = '';
  function chiffres() {
    const ens = vol < .5, s = clamp(Cm.x / PX, 0, N), i = Math.min(N - 1, Math.floor(s)), m = nomM(moisDe(s)), t = ens ? `Ton année ${D.y}` : m[0].toUpperCase() + m.slice(1), h = anTot(ens ? D.tot : Object.fromEntries(QU.map(k => [k, cum[i][k] + SEM[i][k] * (s - i)])), D.tot);
    if (t + h === der) return; der = t + h; $('#anT').textContent = t; $('#anN').innerHTML = h; $('#anR').setAttribute('aria-valuetext', m);
  }
  function image(now) {
    const cv = $('#anGl'), w = cv && cv.clientWidth, h = cv && cv.clientHeight; if (!w || !pret) { raf = 0; return; } raf = requestAnimationFrame(image); const d = Math.min(60, now - (avant || now)); avant = now;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); sale = 1; }
    if (lit) { pas += d; if (calme) { if (now > saut) { const X = D.F.map(f => f.x / N).filter(x => x > T + .004); if (X.length) { T = X[0]; saut = now + 2600; } else T = 1; } } else { allure += ((vol < .97 ? 0 : LA.some(l => l.c === 'f' && l.a > .25) ? .38 : 1.15) - allure) * Math.min(1, d / 260); T = Math.min(1, T + allure * d / Math.max(10000, 21000 * LX / 22)); } /* il ralentit devant un panneau, le temps de le lire */ $('#anR').value = T * 1000; if (T >= 1) { arret(); cible = 0; } }
    const b = cible - vol; vol = calme || Math.abs(b) < .001 ? cible : vol + b * Math.min(1, d / 520); const repos = !lit && vol === cible; if (repos && !sale && calme) { stop(); return; } if (repos && performance.now() - touche > 20000) { stop(); return; } sale = 0;
    camera(now, w / h); chiffres(); $('#anR').style.setProperty('--p', T * 100 + '%'); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.DEPTH_BUFFER_BIT); const c = Cm;
    gl.disable(gl.BLEND); gl.depthMask(false); gl.useProgram(pC.p); gl.uniform3fv(pC.u.x, c.X); gl.uniform3fv(pC.u.y, c.Y); gl.uniform3fv(pC.u.z, c.Z); gl.uniform2f(pC.u.k, c.kx, c.ky); gl.bindVertexArray(vT); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    gl.useProgram(pT.p); gl.uniformMatrix4fv(pT.u.m, false, c.A); gl.uniform3fv(pT.u.o, c.o); gl.uniform3fv(pT.u.s, SOL); gl.uniform1f(pT.u.a, c.a); gl.drawElements(gl.TRIANGLES, nI, gl.UNSIGNED_INT, 0);
    gl.enable(gl.BLEND); gl.useProgram(pL.p); gl.uniformMatrix4fv(pL.u.m, false, c.A); gl.uniform1f(pL.u.T, vol < .5 ? 1 : T); gl.uniform1f(pL.u.a, c.a); gl.uniform3fv(pL.u.o, c.o); gl.bindVertexArray(vL); gl.drawArrays(gl.TRIANGLE_STRIP, 0, nL); etiquettes(w, h);
    // téléphone trop lent : moins de finesse, puis plus de balancement (30 images par seconde pile = économie d’énergie, ce n’est pas un manque de puissance)
    nb++; if (!tb) { tb = now; nb = 0; } else if (now - tb > 900) { const f = nb * 1000 / (now - tb); tb = now; nb = 0; if (f < 45 && !(f > 27 && f < 32)) { if (dpr > 1) dpr = Math.max(1, dpr - .3); else if (f < 24) fixe = 1; } }
  }
  const ico = () => { const b = $('#anJ'); b.innerHTML = lit ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5v15l12-7.5z"/></svg>'; b.setAttribute('aria-label', lit ? 'Pause' : 'Survoler mon année'); }, arret = () => { lit = 0; ico(); };
  return { monte, D, etat: () => ({ T, lit, vol, pret, raf: !!raf, lab: LA.filter(l => l.a > .5).map(l => l.e.textContent) }), joue() { if (!pret) return; marche(); if (lit) return arret(); if (T >= .999) T = 0; lit = 1; cible = 1; saut = allure = 0; ico(); haptic(8); }, va(v) { if (lit) arret(); T = v; cible = 1; marche(); }, pose() { if (T >= .999) cible = 0; marche(); }, fin() { fin = 1; stop(); removeEventListener('resize', vite); document.removeEventListener('visibilitychange', vite); const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
}
