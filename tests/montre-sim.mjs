// Simulateur de l’appli de la montre : lit les vrais fichiers montre/source/*.mc, les traduit en JavaScript et les exécute avec les règles strictes
// du langage de Garmin (entiers et décimaux séparés, textes comparés par equals, rien de permis sur une valeur vide, fonctions inconnues refusées).
// Il ne remplace pas le compilateur de Garmin ni la vraie montre : il vérifie la logique, l’affichage et les échanges.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import crypto from 'node:crypto';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), LINT = ROOT + '/.lint/montre';
if (!fs.existsSync(LINT + '/node_modules/@markw65/prettier-plugin-monkeyc')) { fs.mkdirSync(LINT, { recursive: true }); fs.writeFileSync(LINT + '/package.json', '{}'); execSync('npm i --silent @markw65/prettier-plugin-monkeyc', { cwd: LINT, stdio: 'inherit' }); }
const PL = createRequire(LINT + '/x.js')('@markw65/prettier-plugin-monkeyc'), parse = t => (PL.default || PL).parsers.monkeyc.parse(t, {});
const W = JSON.parse(fs.readFileSync(ROOT + '/tests/donnees/montre-polices.json', 'utf8'));

// ---------- valeurs ----------
class F { constructor(v) { this.v = Math.fround(v); } }
class BA { constructor(a = []) { this.a = Array.from(a); } }
class Dict { constructor(e = []) { this.m = new Map(e); } }
class Err extends Error {}
const bad = m => { throw new Err(m); }, int = n => (Number.isInteger(n) && Math.abs(n) <= 2147483647) ? n : bad('nombre entier hors limites : ' + n);
const isN = x => typeof x === 'number' || x instanceof F, val = x => x instanceof F ? x.v : typeof x === 'number' ? x : bad('nombre attendu, reçu ' + (x === null ? 'null' : typeof x)), num = (a, b, r) => a instanceof F || b instanceof F ? new F(r) : int(r);
const str = x => x === null || x === undefined ? bad('texte + null') : x instanceof F ? x.v.toFixed(6) : typeof x === 'symbol' ? bad('texte + symbole') : String(x);
const bool = x => typeof x === 'boolean' ? x : bad('condition non booléenne : ' + String(x));
const OP = {
  '+': (a, b) => typeof a === 'string' || typeof b === 'string' ? str(a) + str(b) : num(a, b, val(a) + val(b)), '-': (a, b) => num(a, b, val(a) - val(b)), '*': (a, b) => num(a, b, val(a) * val(b)),
  '/': (a, b) => val(b) === 0 ? bad('division par zéro') : a instanceof F || b instanceof F ? new F(val(a) / val(b)) : Math.trunc(a / b), '%': (a, b) => typeof a === 'number' && typeof b === 'number' && b ? a % b : bad('% sur un décimal'),
  '&': (a, b) => a & b, '|': (a, b) => a | b, '^': (a, b) => a ^ b, '<': (a, b) => val(a) < val(b), '>': (a, b) => val(a) > val(b), '<=': (a, b) => val(a) <= val(b), '>=': (a, b) => val(a) >= val(b),
  '==': (a, b) => { if (a === undefined || b === undefined) bad('valeur non définie'); if (typeof a === 'string' && typeof b === 'string') bad('textes comparés avec == : utiliser equals'); return isN(a) && isN(b) ? val(a) === val(b) : a === b; }, '!=': (a, b) => !OP['=='](a, b), instanceof: (a, t) => t(a), has: (o, k) => Symbol.keyFor(k) in o.__raw };
const fmt = (f, x) => { const m = f.match(/^%(0?)(\d*)(?:\.(\d+))?([df])$/) || bad('format ' + f); let s = m[4] === 'd' ? String(Math.trunc(val(x))) : val(x).toFixed(m[3] === undefined ? 6 : +m[3]); return s.padStart(+m[2] || 0, m[1] || ' '); };
const NUMM = { toNumber: x => int(Math.trunc(val(x))), toFloat: x => new F(val(x)), abs: x => x instanceof F ? new F(Math.abs(x.v)) : Math.abs(x), format: (x, f) => fmt(f, x), toString: x => str(x) };
const STRM = { length: s => s.length, substring: (s, a, b) => a < 0 || a >= b || b > s.length ? null : s.slice(a, b), find: (s, t) => { const p = s.indexOf(t); return p < 0 ? null : p; }, equals: (s, t) => s === t, toNumber: s => { const m = s.match(/^-?\d+/); return m ? int(+m[0]) : null; }, toFloat: s => { const m = s.match(/^-?\d+(\.\d+)?/); return m ? new F(+m[0]) : null; }, toLower: s => s.toLowerCase(), toString: s => s };
const ARRM = { size: a => a.length, add: (a, x) => { a.push(x); return a; }, remove: (a, x) => { const i = a.indexOf(x); if (i >= 0) a.splice(i, 1); return i >= 0; } };
const DM = { get: (d, k) => d.m.has(k) ? d.m.get(k) : null, put: (d, k, v) => { d.m.set(k, v); return null; }, remove: (d, k) => { d.m.delete(k); return null; }, keys: d => [...d.m.keys()], hasKey: (d, k) => d.m.has(k), size: d => d.m.size };
const BAM = { size: b => b.a.length, add: (b, x) => { b.a.push(int(x) & 255); return b; }, addAll: (b, c) => { c instanceof BA || bad('addAll'); b.a.push(...c.a); return b; }, slice: (b, x, y) => new BA(b.a.slice(x, y === null ? undefined : y)) };
const meth = (T, o, n, A) => (T[n] || bad('méthode inconnue : ' + n))(o, ...A);
const call = (o, n, A) => { if (o === null || o === undefined) bad('appel de ' + n + ' sur null'); if (isN(o)) return meth(NUMM, o, n, A); if (typeof o === 'string') return meth(STRM, o, n, A); if (Array.isArray(o)) return meth(ARRM, o, n, A); if (o instanceof BA) return meth(BAM, o, n, A); if (o instanceof Dict) return meth(DM, o, n, A); if (typeof o[n] !== 'function') bad('fonction inconnue : ' + n); const r = o[n](...A); return r === undefined ? null : r; };
const get = (o, k) => { if (o === null) bad('lecture dans null'); if (o instanceof Dict) return o.m.has(k) ? o.m.get(k) : null; const a = o instanceof BA ? o.a : Array.isArray(o) ? o : bad('indice sur ' + typeof o); return Number.isInteger(k) && k >= 0 && k < a.length ? a[k] : bad(`indice ${String(k)} hors du tableau (${a.length})`); };
const set = (o, k, v) => { if (o instanceof Dict) { o.m.set(k, v); return v; } const a = Array.isArray(o) ? o : bad('écriture'); Number.isInteger(k) && k >= 0 && k < a.length || bad('indice ' + k); return a[k] = v; };
const mem = (o, k) => { if (o === null || o === undefined) bad('lecture de ' + k + ' sur null'); if (!(k in o)) bad('membre inconnu : ' + k); return o[k]; };
const strict = (n, o) => new Proxy(o, { get: (t, k) => k === '__raw' ? t : k in t ? t[k] : bad(`Toybox.${n}.${String(k)} n’existe pas dans la liste vérifiée`), has: (t, k) => k in t });

// ---------- traduction ----------
function traduire(files) {
  const G = {}, using = new Set(), consts = {}, out = []; const A = files.map(f => [path.basename(f), parse(fs.readFileSync(f, 'utf8'))]); let file = '';
  const top = b => b.flatMap(x => x.type === 'ClassElement' ? [x.item] : [x]);
  const names = b => top(b).flatMap(x => x.type === 'FunctionDeclaration' ? [x.id.name] : x.type === 'VariableDeclaration' ? x.declarations.map(d => d.id.name) : []);
  A.forEach(([f, a]) => top(a.body).forEach(x => { if (x.type === 'EnumDeclaration') x.body.members.forEach((m, i) => { consts[m.name] = i; }); if (['ClassDeclaration', 'ModuleDeclaration'].includes(x.type)) G[x.id.name] = { t: x.type, m: new Set(names(x.body.body)), sup: x.superClass }; }));
  let sc = [], own = null, isC = false;
  const err = (n, m) => bad(`${file}:${n.loc ? n.loc.start.line : '?'} ${m}`), has = n => sc.some(s => s.has(n));
  const decl = (n, id) => { if (has(id)) err(n, `« ${id} » déjà déclaré plus haut (le compilateur de Garmin le refuse)`); if (id in consts) err(n, id + ' est une constante'); sc.at(-1).add(id); };
  const id = n => { const x = n.name; if (has(x)) return '$' + x; if (own && G[own].m.has(x)) return isC ? `this.${x}` : `M.${own}.${x}`; if (x in consts) return String(consts[x]); if (G[x]) return `M.${x}`; if (using.has(x)) return `T.${x}`; if (x === 'Toybox') return 'T'; err(n, 'nom inconnu : ' + x); };
  const E = n => { switch (n.type) {
    case 'Literal': return n.value === null ? 'null' : typeof n.value === 'number' ? (/[.]/.test(n.raw) ? `new F(${n.value})` : String(n.value)) : JSON.stringify(n.value);
    case 'Identifier': return id(n); case 'ThisExpression': return 'this';
    case 'UnaryExpression': return n.operator === ':' ? `Symbol.for('${n.argument.name}')` : n.operator === '!' ? `!bool(${E(n.argument)})` : n.operator === '-' ? `OP['-'](0,${E(n.argument)})` : err(n, n.operator);
    case 'BinaryExpression': if (n.operator === 'instanceof') return `OP.instanceof(${E(n.left)},T.__type('${n.right.property ? n.right.property.name : n.right.name}'))`; return `OP['${n.operator}'](${E(n.left)},${E(n.right)})`;
    case 'LogicalExpression': return `(bool(${E(n.left)})${n.operator}bool(${E(n.right)}))`;
    case 'ConditionalExpression': return `(bool(${E(n.test)})?${E(n.consequent)}:${E(n.alternate)})`;
    case 'MemberExpression': return n.computed ? `get(${E(n.object)},${E(n.property)})` : `mem(${E(n.object)},'${n.property.name}')`;
    case 'AssignmentExpression': { const v = n.operator === '=' ? E(n.right) : `OP['${n.operator[0]}'](${E(n.left)},${E(n.right)})`; return n.left.type === 'MemberExpression' ? n.left.computed ? `set(${E(n.left.object)},${E(n.left.property)},${v})` : `(mem(${E(n.left.object)},'${n.left.property.name}'),${E(n.left.object)}.${n.left.property.name}=${v})` : `(${id(n.left)}=${v})`; }
    case 'UpdateExpression': return n.argument.type === 'MemberExpression' ? err(n, '++ sur un membre') : `(${id(n.argument)}=OP['${n.operator[0]}'](${id(n.argument)},1))`;
    case 'CallExpression': { const a = n.arguments.map(E).join(','), c = n.callee; if (c.type === 'Identifier') { if (c.name === 'method') { if (!isC) err(n, 'method() hors d’une classe'); const s = n.arguments[0].argument.name; if (!G[own].m.has(s)) err(n, 'fonction absente : ' + s); return `T.__method(this,'${s}')`; } const N = G[own]; if (!(own && N.m.has(c.name))) err(n, 'fonction inconnue : ' + c.name); arity(n, own, c.name, n.arguments.length); return `call(${isC ? 'this' : 'M.' + own},'${c.name}',[${a}])`; }
      if (c.property.name === 'initialize' && isC && G[own].sup && (c.object.name === (G[own].sup.property || G[own].sup).name)) return 'null'; if (c.object.type === 'Identifier' && !has(c.object.name) && G[c.object.name]) arity(n, c.object.name, c.property.name, n.arguments.length); return `call(${E(c.object)},'${c.property.name}',[${a}])`; }
    case 'NewExpression': return n.callee.type === 'Identifier' ? (arity(n, n.callee.name, 'initialize', n.arguments.length), `neuf('${n.callee.name}',[${n.arguments.map(E)}])`) : `new (mem(${E(n.callee.object)},'${n.callee.property.name}'))(${n.arguments.map(E)})`;
    case 'ArrayExpression': return n.byte ? `new BA([${n.elements.map(E)}])` : `[${n.elements.map(E)}]`;
    case 'ObjectExpression': return `new Dict([${n.properties.map(p => `[${E(p.key)},${E(p.value)}]`)}])`;
    case 'ParenthesizedExpression': return E(n.expression);
    default: err(n, 'expression ' + n.type); } };
  const AR = {}; A.forEach(([f, a]) => top(a.body).forEach(x => { if (x.body && x.id) top(x.body.body).forEach(y => { if (y.type === 'FunctionDeclaration') AR[x.id.name + '.' + y.id.name] = y.params.length; }); }));
  const arity = (n, o, m, k) => { const w = AR[o + '.' + m]; if (w === undefined) err(n, `${o}.${m} n’existe pas`); if (w !== k) err(n, `${o}.${m} attend ${w} valeur(s), reçoit ${k}`); };
  const B = n => { if (n.type !== 'BlockStatement') err(n, 'accolades obligatoires'); sc.push(new Set()); const s = n.body.map(St).join(''); sc.pop(); return `{${s}}`; };
  const St = n => { switch (n.type) {
    case 'ExpressionStatement': return E(n.expression) + ';'; case 'VariableDeclaration': return n.declarations.map(d => { const v = d.init ? E(d.init) : 'null'; decl(n, d.id.name); return `let $${d.id.name}=${v};`; }).join('');
    case 'IfStatement': return `if(bool(${E(n.test)}))${B(n.consequent)}${n.alternate ? 'else ' + (n.alternate.type === 'IfStatement' ? St(n.alternate) : B(n.alternate)) : ''}`;
    case 'WhileStatement': return `while(bool(${E(n.test)})){T.__tour();${B(n.body)}}`; case 'ForStatement': { sc.push(new Set()); const i = n.init ? (n.init.type === 'VariableDeclaration' ? St(n.init) : E(n.init) + ';') : ''; const r = `{${i}for(;${n.test ? `bool(${E(n.test)})` : ''};${n.update ? E(n.update) : ''}){T.__tour();${B(n.body)}}}`; sc.pop(); return r; }
    case 'ReturnStatement': return `return ${n.argument ? E(n.argument) : 'null'};`; case 'BreakStatement': return 'break;'; case 'ContinueStatement': return 'continue;'; case 'BlockStatement': return B(n);
    case 'TryStatement': { const h = n.handler.handlers ? n.handler.handlers[0] || n.handler.catchAll : n.handler; const c = h || n.handler; sc.push(new Set([c.param ? c.param.name : '_'])); const b = B(c.body); sc.pop(); return `try${B(n.block)}catch($${c.param ? c.param.name : '_'})${b}`; }
    default: err(n, 'instruction ' + n.type); } };
  const fn = x => { sc = [new Set(x.params.map(p => p.name || p.left.name))]; const s = B(x.body); const p = [...sc[0]].map(q => '$' + q); sc = []; return `function(${p}){if(arguments.length!==${p.length})bad('${own}.${x.id.name} : ${p.length} valeur(s) attendue(s), '+arguments.length+' reçue(s)');${s}return null}`; };
  A.forEach(([f, a]) => { file = f; using.clear(); top(a.body).forEach(x => { if (x.type === 'Using') using.add((x.as || x.id.property).name); });
    top(a.body).forEach(x => { if (!['ClassDeclaration', 'ModuleDeclaration'].includes(x.type)) return; own = x.id.name; isC = x.type === 'ClassDeclaration'; const fs = [], vs = [];
      top(x.body.body).forEach(y => { if (y.type === 'FunctionDeclaration') fs.push(`${y.id.name}:${fn(y)}`); else if (y.type === 'VariableDeclaration') y.declarations.forEach(d => vs.push([d.id.name, d.init ? E(d.init) : 'null'])); else err(y, y.type); });
      const lus = new Set([...using].map(u => u)); void lus;
      out.push(isC ? `C.${own}={f:{${fs}},v:function(){${vs.map(([k, v]) => `this.${k}=${v};`).join('')}}};` : `M.${own}=mod('${own}',{${fs}},m=>{M.${own}=m;${vs.map(([k, v]) => `m.${k}=${v};`).join('')}});`); }); own = null; });
  return out.join('\n');
}

// ---------- montre simulée ----------
export function montre(opt = {}) {
  const D = { t: opt.t || Math.floor(Date.now() / 1000), hr: 120, stock: opt.stock || new Map(), vib: [], req: [], fit: [], fitS: null, pile: [], tours: 0, sorti: false, info: { distance: 0, speed: 0, alt: 100 }, gps: null, gpsQ: 0, reseau: true, vol: [], annul: [], ops: [], maxStock: 0 };
  const S = opt.taille || 260, k = opt.police || 1, font = Object.fromEntries(Object.entries(W).map(([n, f]) => ['FONT_' + n, { n, h: Math.round(f.h * k * S / 260), a: Math.round(f.a * k * S / 260) }])); // polices mesurées sur la Fenix 6 par le simulateur de Garmin
  const larg = (t, f) => Math.round([...t].reduce((a, c) => a + ((/^NUM/.test(f.n) && !/[0-9:.+-]/.test(c) ? undefined : W[f.n].w[c]) ?? bad(`signe « ${c} » absent des polices de la montre`)), 0) * k * S / 260);
  const json = v => v === null || v === undefined ? null : Array.isArray(v) ? v.map(json) : typeof v === 'object' ? new Dict(Object.entries(v).map(([a, b]) => [a, json(b)])) : typeof v === 'number' && !Number.isInteger(v) ? new F(v) : v;
  const clone = v => v === null || ['number', 'string', 'boolean'].includes(typeof v) || v instanceof F ? v : Array.isArray(v) ? v.map(clone) : v instanceof Dict ? new Dict([...v.m].map(([a, b]) => [a, clone(b)])) : bad('valeur impossible à ranger');
  const poids = v => typeof v === 'string' ? Buffer.byteLength(v) + 3 : Array.isArray(v) ? v.reduce((a, x) => a + poids(x), 5) : v instanceof Dict ? [...v.m].reduce((a, [x, y]) => a + poids(x) + poids(y), 5) : 5;
  const o = (d, n) => d.m.has(Symbol.for(n)) ? d.m.get(Symbol.for(n)) : undefined, hash = (...L) => new BA(crypto.createHash('sha256').update(Buffer.concat(L.map(x => Buffer.from(x.a)))).digest());
  const REP = { REPRESENTATION_STRING_PLAIN_TEXT: 'utf8', REPRESENTATION_BYTE_ARRAY: 'ba', REPRESENTATION_STRING_BASE64: 'base64', REPRESENTATION_STRING_HEX: 'hex' };
  const pile = () => D.pile.at(-1);
  class Menu2 { constructor(x) { this.titre = o(x, 'title'); this.items = []; larg(this.titre, font.FONT_SMALL); } addItem(i) { this.items.push(i); } }
  class MenuItem { constructor(l, s, i) { this.l = l; this.s = s; this.i = i; } getId() { return this.i; } }
  class Confirmation { constructor(t) { this.titre = t; larg(t, font.FONT_SMALL); } }
  class Base {} ;
  const T = {
    __type: n => ({ Dictionary: x => x instanceof Dict, Array: x => Array.isArray(x), String: x => typeof x === 'string', Number: x => typeof x === 'number' }[n] || bad('type ' + n)), __method: (self, n) => ({ invoke: (...a) => call(self, n, a) }), __tour: () => { if (++D.tours > 60000) bad('calcul trop long : la montre arrêterait l’appli'); },
    Lang: strict('Lang', {}), Math: strict('Math', { round: x => new F(Math.round(val(x))), sqrt: x => new F(Math.sqrt(val(x))), cos: x => new F(Math.cos(val(x))) }),
    Time: strict('Time', { now: () => ({ value: () => D.t }) }), System: strict('System', { getClockTime: () => ({ hour: 10, min: 9 }) }), Timer: strict('Timer', { Timer: class { start(cb, ms, r) { D.tic = [cb, ms, r]; } stop() { D.tic = null; } } }),
    Storage: strict('Application.Storage', { getValue: q => D.stock.has(q) ? clone(D.stock.get(q)) : null, setValue: (q, v) => { const p = poids(v); if (p > 8000) bad(`« ${q} » trop lourd pour la mémoire : ${p} octets`); D.maxStock = Math.max(D.maxStock, p); D.stock.set(q, clone(v)); }, deleteValue: q => { D.stock.delete(q); } }),
    Application: strict('Application', { AppBase: Base }),
    Attention: strict('Attention', { vibrate: a => { if (a.length > 8) bad('8 vibrations maximum'); D.vib.push(a.length); }, playTone: () => {}, backlight: () => {}, TONE_INTERVAL_ALERT: 7, TONE_SUCCESS: 3, VibeProfile: class { constructor(a, b) { int(a); int(b); } } }),
    Graphics: strict('Graphics', { ...font, TEXT_JUSTIFY_CENTER: 1, TEXT_JUSTIFY_LEFT: 2, TEXT_JUSTIFY_RIGHT: 0, COLOR_TRANSPARENT: -1, COLOR_BLACK: 0, ARC_CLOCKWISE: 1, ARC_COUNTER_CLOCKWISE: 0 }),
    WatchUi: strict('WatchUi', { View: Base, BehaviorDelegate: Base, Menu2InputDelegate: Base, ConfirmationDelegate: Base, Menu2, MenuItem, Confirmation, CONFIRM_YES: 1, SLIDE_LEFT: 1, SLIDE_UP: 2, SLIDE_DOWN: 3, requestUpdate: () => {}, pushView: (v, d) => { D.pile.push([v, d]); }, popView: () => { D.pile.length > 1 ? D.pile.pop() : bad('fermeture de l’écran principal'); }, switchToView: (v, d) => { D.pile[D.pile.length - 1] = [v, d]; } }),
    StringUtil: strict('StringUtil', { ...REP, CHAR_ENCODING_UTF8: 1, convertEncodedString: (x, q) => { const a = o(q, 'fromRepresentation'), b = o(q, 'toRepresentation'); if (typeof x === 'string' && !x.length) bad('texte vide converti'); const buf = a === 'ba' ? Buffer.from(x.a) : Buffer.from(x, a); return b === 'ba' ? new BA(buf) : buf.toString(b); } }),
    Cryptography: strict('Cryptography', { HASH_SHA256: 1, CIPHER_AES256: 1, MODE_CBC: 1, randomBytes: n => new BA(crypto.randomBytes(n)), Hash: class { constructor() { this.L = []; } update(b) { this.L.push(b); } digest() { const r = hash(...this.L); this.L = []; return r; } },
      HashBasedMessageAuthenticationCode: class { constructor(q) { this.h = crypto.createHmac('sha256', Buffer.from(o(q, 'key').a)); } update(b) { this.h.update(Buffer.from(b.a)); } digest() { return new BA(this.h.digest()); } },
      Cipher: class { constructor(q) { this.k = Buffer.from(o(q, 'key').a); this.iv = Buffer.from(o(q, 'iv').a); if (this.k.length !== 32 || this.iv.length !== 16) bad('clé ou iv'); } go(f, b) { if (b.a.length % 16 || !b.a.length) bad('taille de bloc'); const c = f('aes-256-cbc', this.k, this.iv).setAutoPadding(false); return new BA(Buffer.concat([c.update(Buffer.from(b.a)), c.final()])); } encrypt(b) { return this.go(crypto.createCipheriv, b); } decrypt(b) { return this.go(crypto.createDecipheriv, b); } } }),
    Communications: strict('Communications', { HTTP_REQUEST_METHOD_POST: 3, REQUEST_CONTENT_TYPE_JSON: 1, HTTP_RESPONSE_CONTENT_TYPE_JSON: 0, makeWebRequest: (url, p, q, cb) => { const b = JSON.stringify(Object.fromEntries(p.m)); D.maxReq = Math.max(D.maxReq || 0, b.length); if (o(q, 'method') !== 3) bad('méthode'); D.req.push({ url, b, cb, x: o(q, 'context') }); }, cancelAllRequests: () => { const L = [...D.req, ...D.vol]; D.req = []; D.vol = []; L.forEach(q => { q.mort = 1; q.cb.invoke(-1003, null); }); } }),
    Activity: strict('Activity', { getActivityInfo: () => ({ currentHeartRate: D.hr, calories: D.fitS ? 123 : null, altitude: new F(D.info.alt), elapsedDistance: D.fitS ? new F(D.info.distance) : null, currentSpeed: new F(D.info.speed) }) }),
    Sensor: strict('Sensor', { SENSOR_HEARTRATE: 1, setEnabledSensors: () => [], getInfo: () => ({ heartRate: D.hr }) }),
    Position: strict('Position', { LOCATION_CONTINUOUS: 1, LOCATION_DISABLE: 2, QUALITY_USABLE: 3, enableLocationEvents: (m, cb) => { D.gpsCb = m === 1 ? cb : null; } }),
    ActivityRecording: strict('ActivityRecording', { SPORT_TRAINING: 10, SPORT_RUNNING: 1, SPORT_CYCLING: 2, SPORT_WALKING: 11, SUB_SPORT_STRENGTH_TRAINING: 20, SUB_SPORT_GENERIC: 0, createSession: q => { if (D.fitS) bad('deux enregistrements à la fois'); const s = { sport: o(q, 'sport'), on: false, laps: 0, start() { this.on = true; return true; }, stop() { this.on = false; return true; }, isRecording() { return this.on; }, addLap() { this.laps++; }, save() { D.fit.push(['save', this.sport, this.laps]); D.fitS = null; D.info.distance = 0; return true; }, discard() { D.fit.push(['discard']); D.fitS = null; D.info.distance = 0; return true; } }; D.info.distance = 0; return D.fitS = s; } }),
  };
  T.Toybox = T;
  const M = {}, C = {}, mod = (n, f, init) => { const m = Object.create(null); Object.assign(m, f); init(m); return m; }, neuf = (n, A) => { const c = C[n] || bad('classe ' + n), x = {}; for (const q in c.f) x[q] = c.f[q]; c.v.call(x); x.initialize(...A); return x; };
  const src = fs.readdirSync(ROOT + '/montre/source').filter(f => f.endsWith('.mc')).map(f => ROOT + '/montre/source/' + f);
  new Function('M', 'C', 'T', 'F', 'BA', 'Dict', 'OP', 'bool', 'get', 'set', 'mem', 'call', 'mod', 'neuf', 'bad', montre.code || (montre.code = traduire(src)))(M, C, T, F, BA, Dict, OP, bool, get, set, mem, call, mod, neuf, bad);
  const app = neuf('BogatyrApp', []), un = f => { D.tours = 0; return f(); };
  un(() => app.onStart(null)); const [vue, touches] = app.getInitialView(); D.pile.push([vue, touches]);
  const dc = { getWidth: () => S, getHeight: () => S, clear: () => {}, setColor: (c, b) => { D.c = int(c); }, setPenWidth: w => { D.w = int(w); }, getFontHeight: f => (f && f.h) || bad('police'), getFontAscent: f => f.a, getTextWidthInPixels: (t, f) => larg(typeof t === 'string' ? t : bad('texte attendu'), f), drawText: (x, y, f, t, j) => { typeof t === 'string' || bad('drawText'); const w = larg(t, f); if (t) D.ops.push({ o: 't', x: val(x) - (j === 1 ? w / 2 : j === 0 ? w : 0), y: val(y), w, h: f.h, f: f.n, t, c: D.c }); }, drawCircle: (x, y, r) => D.ops.push({ o: 'c', x: val(x), y: val(y), r: val(r), c: D.c, w: D.w }), fillCircle: (x, y, r) => D.ops.push({ o: 'fc', x: val(x), y: val(y), r: val(r), c: D.c }), drawArc: (x, y, r, s, a, b) => D.ops.push({ o: 'a', x: val(x), y: val(y), r: val(r), s, a: int(a), b: int(b), c: D.c, w: D.w }), drawLine: (a, b, c, d) => D.ops.push({ o: 'l', p: [a, b, c, d].map(val), c: D.c, w: D.w }), fillPolygon: p => D.ops.push({ o: 'p', p: p.map(q => q.map(val)), c: D.c }) };
  const R = {
    D, M, app, S, F, val,
    dessiner() { D.ops = []; un(() => vue.onUpdate(dc)); return D.ops; },
    textes() { return R.dessiner().filter(x => x.o === 't').map(x => x.t); },
    // textes qui se chevauchent ou sortent de l’écran rond
    defauts() { const X = R.dessiner().filter(x => x.o === 't'), E = [], n = /^NUMBER/; X.forEach((a, i) => { const m = n.test(a.f) ? .2 : .16, y1 = a.y + a.h * m, y2 = a.y + a.h * (1 - m), r = S / 2 + 1; for (const [x, y] of [[a.x, y1], [a.x + a.w, y1], [a.x, y2], [a.x + a.w, y2]]) if (Math.hypot(x - S / 2, y - S / 2) > r) { E.push(`« ${a.t} » sort de l’écran`); break; }
      X.slice(i + 1).forEach(b => { const q = n.test(b.f) ? .2 : .16, v = Math.min(y2, b.y + b.h * (1 - q)) - Math.max(y1, b.y + b.h * q), h = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x); if (v > 2 && h > 2) E.push(`« ${a.t} » sur « ${b.t} »`); }); }); return E; },
    menu() { return pile()[0]; },
    touche(q) { const [v, d] = pile(); if (v !== vue) bad('un menu est ouvert'); const r = un(() => d[{ start: 'onSelect', retour: 'onBack', haut: 'onPreviousPage', bas: 'onNextPage', menu: 'onMenu' }[q]]()); if (q === 'retour' && r === false) D.sorti = true; R.dessiner(); return r; },
    choisir(l) { const [v, d] = pile(); const i = v.items.find(x => x.l === l) || bad('choix absent : ' + l); un(() => d.onSelect(i)); R.dessiner(); },
    repondre(oui) { const [v, d] = pile(); v instanceof Confirmation || bad('pas de question'); D.pile.pop(); un(() => d.onResponse(oui ? 1 : 0)); R.dessiner(); },
    avancer(s, f) { for (let i = 0; i < s; i++) { D.t++; if (f) f(i); if (D.gpsCb && D.gps) un(() => D.gpsCb.invoke({ accuracy: D.gpsQ, altitude: null, position: { toDegrees: () => D.gps.map(x => new F64(x)) } })); if (D.tic) un(() => D.tic[0].invoke()); if (i % 7 === 0) R.dessiner(); } },
    // une demande au serveur ; `srv(url, corps)` rend [code, objet]
    async reseau(srv) { let n = 0; R.annules(); while (D.req.length && n++ < 60) { await R.une(srv); R.annules(); } R.dessiner(); },
    annules() { while (D.annul.length) { const q = D.annul.shift(); un(() => q.x === undefined ? q.cb.invoke(-1003, null) : q.cb.invoke(-1003, null, q.x)); } },
    async une(srv) { const q = D.req.shift(); if (!q) return; D.vol.push(q); let c = -104, d = null; if (D.reseau) try { [c, d] = await srv(q.url, q.b, q); } catch (e) { c = -300; } D.vol = D.vol.filter(x => x !== q); if (q.mort) return; const v = json(d); un(() => q.x === undefined ? q.cb.invoke(c, v) : q.cb.invoke(c, v, q.x)); },
    eteindre() { un(() => app.onStop(null)); return D.stock; },
  };
  // les positions sont en double précision sur la montre
  class F64 extends F { constructor(v) { super(v); this.v = v; } }
  R.dessiner(); return R;
}
