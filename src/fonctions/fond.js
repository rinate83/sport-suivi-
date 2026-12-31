// ===================== v36.1 : fond en courbes de niveau =====================
// Demandé par Nat (démo « Fond en courbes de niveau », réglage « Discret » et « Très lent », le 31/12/2026). Une carte topographique qui dérive lentement derrière toutes les pages, en thème sombre.
// Règles issues de ses retours : discret (« ça vient taper fort à l’œil »), jamais lié au doigt ni au défilement (« on dirait que ça bug »), dérive régulière.
// Dessiné par la puce graphique : aucune image à télécharger. Rien n’est calculé sous une séance, une sortie GPS ou une fenêtre, quand l’appli est cachée, ni après 45 s sans toucher l’écran (la dérive s’arrête en douceur, l’image reste).
// Animations réduites ou téléphone sans puce graphique : la même image, fixe.
const FD = { on: 0, raf: 0, gl: null, U: {}, dpr: 1, t: 40, v: 0, last: 0, step: 1 / 60, slow: 0, n: 0, t0: 0, touch: 0, fix: false, c: null, pg: '' };
const FD_C = { jour: ['#34d399', '#2dd4bf', '#7fa899'], train: ['#ffb35c', '#ff7a3c', '#a88f78'], sante: ['#ff8f9f', '#e0406a', '#a8808a'], suivi: ['#a9b4ff', '#6f7cf5', '#8488ac'], moi: ['#f5c451', '#d98f2b', '#a89878'] }; // [ligne forte, son dégradé, ligne fine]
const FD_F = .22, FD_V = .6, FD_IDLE = 45e3; // présence, vitesse, arrêt sans toucher
const FD_VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const FD_FS = `#version 300 es
precision highp float;
uniform vec2 R;uniform float D,T,F;uniform vec3 A,C,L;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 g(vec2 i,float s){float a=6.2832*h(i)+T*s*.8*(h(i+71.)<.5?-1.:1.);return vec2(cos(a),sin(a));}
float n(vec2 p,float s){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(dot(g(i,s),f),dot(g(i+vec2(1,0),s),f-vec2(1,0)),u.x),mix(dot(g(i+vec2(0,1),s),f-vec2(0,1)),dot(g(i+vec2(1,1),s),f-vec2(1,1)),u.x),u.y);}
void main(){
vec2 c=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/D,p=c/270.+vec2(3.7,9.1)+T*vec2(.045,-.03);
float w=n(p*.7+11.,.5),v=7.*(n(p+vec2(w,-w)*.9,1.)+.38*n(p*2.1+w+4.,1.2)),G=length(vec2(dFdx(v),dFdy(v)));
float M=1.-step(.5,mod(floor(v+.5)+40.,4.)),W=mix(.42,.55,M)*D,d=abs(fract(v+.5)-.5)/max(G,1e-5);
float a=(1.-smoothstep(W-.7,W+.7,d))*smoothstep(.0025,.009,G*D)*mix(.55,1.,M)*F;
vec3 k=mix(L,mix(L,mix(A,C,.5+.5*sin(c.x/230.+c.y/310.+w*3.)),.55),M);o=vec4(k*a,a);}`;
const fdHex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
function fdCols() {
  const k = document.body.dataset.pg || 'jour', t = THEMES[S.theme] || THEMES.vert; if (k !== 'jour' || t === THEMES.vert) return (FD_C[k] || FD_C.jour).map(fdHex);
  const a = fdHex(t.ac2); return [a, fdHex(t.g2), a.map((x, i) => x * .4 + [.55, .58, .62][i] * .6)]; // la page Aujourd’hui suit la couleur choisie
}
function fdInit() {
  const cv = document.createElement('canvas'), o = { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' }; cv.id = 'fond'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', o); if (!gl) { FD.no = true; return false; }
  const x = gl.getExtension('WEBGL_debug_renderer_info'); if (x && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)))) FD.fix = true; // calcul fait par le processeur, sans puce graphique : image fixe
  FD.gl = gl; FD.cv = cv; FD.dpr = Math.min(devicePixelRatio || 1, 2); FD.touch = performance.now(); if (!fdProg()) { FD.gl = null; FD.no = true; return false; }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); fdStop(); FD.lost = true; }); cv.addEventListener('webglcontextrestored', () => { FD.lost = false; if (fdProg()) { cv.width = 0; fdSync(true); } });
  document.body.prepend(cv); ['pointerdown', 'scroll'].forEach(x => addEventListener(x, () => { FD.touch = performance.now(); }, { passive: true })); addEventListener('resize', () => { if (!FD.raf) fdDraw(); }); document.addEventListener('visibilitychange', () => { FD.touch = performance.now(); fdSync(); });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => fdSync()); setInterval(fdSync, 700); return true;
}
function fdProg() {
  const gl = FD.gl, P = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, FD_VS], [gl.FRAGMENT_SHADER, FD_FS]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) return false; gl.attachShader(P, x); }
  gl.linkProgram(P); gl.useProgram(P); ['R', 'D', 'T', 'F', 'A', 'C', 'L'].forEach(k => { FD.U[k] = gl.getUniformLocation(P, k); }); return true;
}
function fdDraw() {
  const { gl, cv, U } = FD; if (!gl || FD.lost || !FD.c) return; const w = Math.round(cv.clientWidth * FD.dpr), h = Math.round(cv.clientHeight * FD.dpr); if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  gl.uniform2f(U.R, w, h); gl.uniform1f(U.D, FD.dpr); gl.uniform1f(U.T, FD.t * .11); gl.uniform1f(U.F, FD_F); ['A', 'C', 'L'].forEach((k, i) => gl.uniform3fv(U[k], FD.c[i])); gl.drawArrays(gl.TRIANGLES, 0, 3); FD.n++;
}
function fdStop() { cancelAnimationFrame(FD.raf); FD.raf = 0; }
const fdCalm = () => FD.fix || reduced(), fdIdle = now => now - FD.touch > FD_IDLE;
// appelé à chaque page affichée, puis toutes les 0,7 s : décide seulement de marcher ou de s’arrêter
function fdSync(force) {
  const on = lookOf() === 'sombre' && !FD.no && !!(FD.gl || fdInit()); if (on !== FD.on) { FD.on = on; document.body.classList.toggle('fd', on); } if (!on || FD.lost) return fdStop();
  FD.to = fdCols(); const k = FD.to.join(), now = performance.now(); if (!FD.c) { FD.c = FD.to.map(x => [...x]); force = true; }
  if (fdCalm()) { fdStop(); if (force === true || k !== FD.pg) { FD.c = FD.to.map(x => [...x]); fdDraw(); } FD.pg = k; return; }
  if (mvHid() || $('#vid')) { if (force === true) fdDraw(); return fdStop(); }
  if (FD.raf || (fdIdle(now) && k === FD.pg && !force)) return; FD.pg = k; FD.last = FD.t0 = now; FD.n0 = FD.n; FD.raf = requestAnimationFrame(fdLoop);
}
// une image à chaque rafraîchissement de l’écran, temps lissé ; la vitesse monte et descend en douceur
function fdLoop(now) {
  FD.raf = requestAnimationFrame(fdLoop); if (now - FD.last < 7) return; const dt = Math.min(.05, (now - FD.last) / 1000), k = 1 - Math.exp(-dt * 6), idle = fdIdle(performance.now()); FD.last = now; FD.step += (dt - FD.step) * .08; let mv = false;
  FD.to.forEach((c, i) => c.forEach((x, j) => { const d = x - FD.c[i][j]; FD.c[i][j] += d * k; if (Math.abs(d) > .004) mv = true; })); FD.v += ((idle ? 0 : FD_V) - FD.v) * (1 - Math.exp(-dt * 1.6)); FD.t += FD.step * FD.v; fdDraw();
  if (idle && FD.v < .004 && !mv) { FD.v = 0; FD.pg = FD.to.join(); return fdStop(); }
  // trop lent sur ce téléphone : on baisse la finesse, puis on garde une image fixe (30 images par seconde pile = économie d’énergie de l’iPhone, ce n’est pas un manque de puissance)
  if (now - FD.t0 > 1000) { const f = (FD.n - FD.n0) * 1000 / (now - FD.t0); FD.fps = Math.round(f); FD.t0 = now; FD.n0 = FD.n; if (f < 50 && !(f > 27 && f < 32)) { if (++FD.slow > 2) { FD.slow = 0; if (FD.dpr > 1.25) FD.dpr = Math.max(1.25, FD.dpr - .25); else if (f < 27) { FD.fix = true; fdSync(true); } } } else FD.slow = 0; }
}
