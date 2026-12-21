// Comutator de limba RO / EN. Interfata e scrisa in romana; in engleza se traduce pe loc,
// inclusiv ce apare ulterior (mesaje, rapoarte). Datele utilizatorului (zonele translate="no") nu se ating.
const I18n = (() => {
  const D = window.I18N_EN || {};          // cheie: text sau HTML normalizat in romana -> engleza
  const P = window.I18N_EN_TIPARE || [];   // [regex, inlocuire] pentru mesaje cu valori variabile (text)
  const PH = window.I18N_EN_TIPARE_HTML || []; // la fel, pentru elemente cu <b>, <small> etc.
  const norm = s => String(s).replace(/\s+/g, ' ').trim();
  const ATR = ['placeholder', 'aria-label', 'title', 'alt'];
  const INLINE = new Set(['B', 'STRONG', 'I', 'EM', 'CODE', 'SMALL', 'SPAN', 'A', 'BR', 'KBD']);
  const origHtml = new WeakMap(), origText = new WeakMap(), origAttr = new WeakMap();
  let limba = 'ro', obs = null;
  try { limba = localStorage.getItem('excelcalc.limba') || (/^ro/i.test(navigator.language || 'ro') ? 'ro' : 'en'); } catch {}

  const exclus = el => el.closest('script,style,textarea,svg') || (el.closest('[translate]') && el.closest('[translate]').getAttribute('translate') === 'no');
  const doarInline = el => [...el.children].every(c => INLINE.has(c.tagName) && doarInline(c));

  function tradText(t) {
    const k = norm(t);
    if (!k || !/[A-Za-zĂÂÎȘȚăâîșț]/.test(k)) return null;
    if (D[k] !== undefined) return D[k];
    for (const [re, r] of P) if (re.test(k)) return k.replace(re, r);
    return null;
  }
  function tradEl(el) {
    if (el.nodeType !== 1) return;
    // in campurile de text se traduce doar indiciul (placeholder), nu ce a scris utilizatorul
    if (el.tagName === 'TEXTAREA' && !(el.closest('[translate]') && el.closest('[translate]').getAttribute('translate') === 'no')) { atrib(el); return; }
    if (exclus(el)) return;
    if (el.tagName === 'OPTION' && !el.hasAttribute('value')) el.setAttribute('value', el.textContent);
    if (el.children.length && doarInline(el) && el.tagName !== 'OPTION' && el.tagName !== 'NAV' && !el.querySelector('a[data-v]')) {
      const k = norm(el.innerHTML);
      let v = D[k];
      if (v === undefined) for (const [re, r] of PH) if (re.test(k)) { v = k.replace(re, r); break; }
      if (v !== undefined) { if (!origHtml.has(el)) origHtml.set(el, el.innerHTML); if (norm(el.innerHTML) !== norm(v)) el.innerHTML = v; atrib(el); return; }
    }
    atrib(el);
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 3) {
        const v = tradText(n.nodeValue);
        if (v !== null) {
          if (!origText.has(n)) origText.set(n, n.nodeValue);
          const lead = n.nodeValue.match(/^\s*/)[0], trail = n.nodeValue.match(/\s*$/)[0];
          const nou = lead + v + trail;
          if (n.nodeValue !== nou) n.nodeValue = nou;
        }
      } else if (n.nodeType === 1) tradEl(n);
    }
  }
  function atrib(el) {
    for (const a of ATR) if (el.hasAttribute && el.hasAttribute(a)) {
      const v = tradText(el.getAttribute(a));
      if (v !== null) { const o = origAttr.get(el) || {}; if (!(a in o)) o[a] = el.getAttribute(a); origAttr.set(el, o); if (el.getAttribute(a) !== v) el.setAttribute(a, v); }
    }
  }
  function restaurare(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    const noduri = []; let n; while ((n = w.nextNode())) noduri.push(n);
    for (const x of noduri) {
      if (x.nodeType === 3 && origText.has(x)) { x.nodeValue = origText.get(x); origText.delete(x); }
      if (x.nodeType === 1) {
        if (origHtml.has(x)) { x.innerHTML = origHtml.get(x); origHtml.delete(x); }
        const o = origAttr.get(x); if (o) { for (const a in o) x.setAttribute(a, o[a]); origAttr.delete(x); }
      }
    }
  }
  function porneste() {
    if (obs) return;
    obs = new MutationObserver(ms => {
      obs.disconnect();
      for (const m of ms) {
        if (m.type === 'characterData') { const p = m.target.parentElement; if (p && !exclus(p)) { origText.delete(m.target); tradEl(p); } }
        for (const n of m.addedNodes) { if (n.nodeType === 1) tradEl(n); else if (n.nodeType === 3 && n.parentElement) { origText.delete(n); tradEl(n.parentElement); } }
        if (m.type === 'attributes' && ATR.includes(m.attributeName)) { const o = origAttr.get(m.target); if (o) delete o[m.attributeName]; atrib(m.target); }
      }
      obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
  }
  function seteaza(l) {
    limba = l === 'en' ? 'en' : 'ro';
    try { localStorage.setItem('excelcalc.limba', limba); } catch {}
    document.documentElement.lang = limba;
    if (limba === 'en') { tradEl(document.body); porneste(); }
    else { if (obs) { obs.disconnect(); obs = null; } restaurare(document.body); }
    document.querySelectorAll('[data-href-en]').forEach(a => { if (!a.dataset.hrefRo) a.dataset.hrefRo = a.getAttribute('href'); a.setAttribute('href', limba === 'en' ? a.dataset.hrefEn : a.dataset.hrefRo); });
    dispatchEvent(new CustomEvent('excelcalc:limba', { detail: limba }));
    document.querySelectorAll('[data-limba]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.limba === limba)));
  }
  // textul pentru AI si mesaje generate din cod: cere raspunsul in limba aleasa
  const t = s => limba === 'en' ? (tradText(s) ?? s) : s;
  window.__tr = s => tradText(s) ?? s;
  window.LOC = () => limba === 'en' ? 'en-GB' : 'ro-RO';
  return { seteaza, limba: () => limba, t };
})();
