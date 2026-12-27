// ===================== v25.2 — deuxième barrière contre un texte piégé =====================
// La première barrière reste esc() : tout texte saisi ou reçu est échappé. Si un oubli laissait passer du code, il est retiré ici
// avant d’entrer dans la page : balises de script, cadres, et événements qui partent tout seuls (onerror, onload…).
// Les seuls événements écrits dans les gabarits de l’appli sont dans HTML_EV ; ontoggle et onscroll seulement avec leur valeur exacte.
const HTML_EV = /^on(click|change|input|keydown)$/, HTML_EXACT = /^(OPEN(\.[a-z]+|\['[\w-]*'\])=this\.open|hhDot\(this\)|hcarDot\(this\))$/, HTML_TAG = /^(script|iframe|frame|object|embed|base|meta|link|applet|portal|foreignobject|animate|set)$/i;
const HTML_BAD = /[\s"'/]on(?!(?:click|change|input|keydown)\s*=|toggle="OPEN|scroll="h(?:h|car)Dot\(this\)")[a-z]+\s*=|<\/?(?:\w+:)?(?:script|iframe|frame|object|embed|base|meta|link|applet|portal|foreignobject|animate|set)\b|srcdoc|javascript:/i;
const htmlSuspect = h => HTML_BAD.test(h);
const htmlAttrOk = (n, v) => { n = n.toLowerCase(); if (n.startsWith('on')) return HTML_EV.test(n) || (/^on(toggle|scroll)$/.test(n) && HTML_EXACT.test(v)); return n !== 'srcdoc' && !(/^(href|src|action|formaction|xlink:href)$/.test(n) && /^\W*(javascript|vbscript|data:text\/html)/i.test(v.replace(/[\u0000-\u0020]/g, ''))); };
(() => {
  if (typeof Element === 'undefined' || typeof Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML') === 'undefined') return;
  const P = Element.prototype, D = Object.getOwnPropertyDescriptor(P, 'innerHTML'), O = Object.getOwnPropertyDescriptor(P, 'outerHTML'), I = P.insertAdjacentHTML;
  // analyse dans un document inerte (rien ne se charge, rien ne s’exécute), nettoyage, puis copie vers la page
  const clean = (ctx, html) => {
    const doc = document.implementation.createHTMLDocument(''), box = doc.createElementNS(ctx.namespaceURI, ctx.localName), out = document.createDocumentFragment(); D.set.call(box, html);
    box.querySelectorAll('*').forEach(e => { if (HTML_TAG.test(e.localName)) return e.remove(); [...e.attributes].forEach(a => { if (!htmlAttrOk(a.name, a.value)) e.removeAttribute(a.name); }); });
    [...(box.content || box).childNodes].forEach(n => out.appendChild(document.importNode(n, true))); console.warn('Bogatyr : contenu suspect retiré'); return out;
  };
  // v26.0 : seul endroit où un emoji écrit dans un texte devient une icône en trait fin (voir 00-icones.js)
  const ico = h => { h = h == null ? '' : String(h); try { return emoHtml(h); } catch (e) { return h; } };
  const X = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent'), eh = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  Object.defineProperty(P, 'textContent', { ...X, set(t) { t = t == null ? '' : String(t); EMO_HAS.test(t) && this instanceof HTMLElement && !/^(OPTION|TEXTAREA|TITLE|STYLE|SCRIPT)$/.test(this.tagName) ? D.set.call(this, ico(eh(t))) : X.set.call(this, t); } });
  Object.defineProperty(P, 'innerHTML', { ...D, set(h) { h = ico(h); htmlSuspect(h) ? this.replaceChildren(clean(this, h)) : D.set.call(this, h); } });
  Object.defineProperty(P, 'outerHTML', { ...O, set(h) { h = ico(h); htmlSuspect(h) && this.parentElement ? this.replaceWith(clean(this.parentElement, h)) : O.set.call(this, h); } });
  P.insertAdjacentHTML = function (w, h) { h = ico(h); if (!htmlSuspect(h)) return I.call(this, w, h); const k = String(w).toLowerCase(), f = clean(/^(beforebegin|afterend)$/.test(k) ? this.parentElement : this, h); k === 'beforebegin' ? this.before(f) : k === 'afterbegin' ? this.prepend(f) : k === 'beforeend' ? this.append(f) : this.after(f); };
})();
