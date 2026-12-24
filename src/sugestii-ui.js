// Lista de sugestii sub campurile de formule si cereri: functii (cand scrii cu majuscule sau dupa „=”),
// etichete din fisier (dupa „[”), si „Prompturi”: cereri gata scrise si cele salvate de tine.
// Alegerea doar pune text in camp; nimic nu se trimite si nu se aplica singur.
const SugestiiUI = (() => {
  const EN = () => typeof I18n !== 'undefined' && I18n.limba() === 'en';
  const L = (ro, en) => EN() ? en : ro;
  const CHEIE = 'excelcalc.prompturi';
  const salvate = () => { try { const l = JSON.parse(localStorage.getItem(CHEIE)); return Array.isArray(l) ? l : []; } catch { return []; } };
  const pastreaza = l => { try { localStorage.setItem(CHEIE, JSON.stringify(l)); } catch {} };
  const campuri = () => [...Sugestii.CAMPURI, 'fxFormula'];
  const cuFunctii = id => ['axText', 'fxFormula', 'rAIcerere', 'intrebare', 'agTxt'].includes(id);

  const css = `
.sg-pop{position:fixed;z-index:82;width:min(420px,calc(100vw - 20px));max-height:min(340px,55vh);overflow:auto;background:#fff;color:#2a0a40;border:1px solid #d9c6f0;border-radius:12px;box-shadow:0 12px 34px rgba(42,10,64,.28);padding:4px;font-size:14px}
.sg-i{display:block;width:100%;text-align:left;border:0;background:none;padding:7px 10px;border-radius:8px;cursor:pointer;color:inherit;font:inherit}
.sg-i.act,.sg-i:hover{background:#f1e6fd}.sg-i b{font-family:ui-monospace,Consolas,monospace;font-weight:700}.sg-i small{display:block;color:#7a5c96;font-size:12px;margin-top:1px}
.sg-t{font-size:11.5px;color:#8a6aa6;padding:6px 10px 2px;text-transform:uppercase;letter-spacing:.04em}
.sg-f{display:flex;gap:6px;flex-wrap:wrap;padding:6px 6px 4px;border-top:1px solid #f0e6fa;margin-top:4px}.sg-f button{font-size:12.5px;padding:5px 9px;border-radius:8px;border:0;background:#efe2fd;color:#2a0a40;cursor:pointer}
.sg-btn{position:fixed;z-index:79;font:600 11.5px/1 system-ui,sans-serif;padding:4px 8px;border-radius:999px;border:1px solid #cdb3ea;background:#fff;color:#6c2b9a;cursor:pointer;box-shadow:0 2px 6px rgba(42,10,64,.15)}`;

  let pop, btn, camp = null, elemente = [], activ = 0;
  function monteaza() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    pop = document.createElement('div'); pop.className = 'sg-pop'; pop.hidden = true; pop.setAttribute('role', 'listbox'); pop.setAttribute('translate', 'no');
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sg-btn'; btn.hidden = true; btn.setAttribute('translate', 'no');
    document.body.append(pop, btn);
    for (const e of [pop, btn]) e.addEventListener('mousedown', ev => ev.preventDefault());
    btn.onclick = () => (pop.hidden ? arataPrompturi() : inchide());
    document.addEventListener('focusin', e => { if (campuri().includes(e.target.id)) { camp = e.target; aratBtn(); if (!camp.value.trim() && camp.id !== 'fxFormula') arataPrompturi(); } });
    document.addEventListener('focusout', () => setTimeout(() => { if (document.activeElement !== camp) { inchide(); btn.hidden = true; camp = null; } }, 150));
    document.addEventListener('input', e => { if (e.target === camp) analizeaza(); });
    document.addEventListener('click', e => { if (e.target === camp && !pop.hidden && pop.dataset.tip !== 'prompt') analizeaza(); });
    // inaintea altor ascultatori (ex. Enter trimite in chatul agentului)
    document.addEventListener('keydown', e => {
      if (e.target !== camp || pop.hidden || !elemente.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopImmediatePropagation(); activ = (activ + (e.key === 'ArrowDown' ? 1 : -1) + elemente.length) % elemente.length; marcheaza(); }
      else if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); elemente[activ].alege(); }
      else if (e.key === 'Escape') { e.stopImmediatePropagation(); inchide(); }
    }, true);
    addEventListener('scroll', aseaza, true); addEventListener('resize', aseaza);
    addEventListener('excelcalc:limba', () => { if (camp) aratBtn(); });
  }
  function aratBtn() {
    if (!camp || camp.id === 'fxFormula') { btn.hidden = true; return; }
    btn.textContent = L('Prompturi', 'Prompts'); btn.title = L('Cereri gata scrise și cele salvate de tine', 'Ready-made requests and your saved ones');
    btn.hidden = false; aseaza();
  }
  function aseaza() {
    if (!camp) return;
    const r = camp.getBoundingClientRect();
    if (!btn.hidden) { btn.style.left = Math.max(6, r.right - btn.offsetWidth - 6) + 'px'; btn.style.top = Math.max(6, r.top - btn.offsetHeight / 2) + 'px'; }
    if (!pop.hidden) {
      const sus = r.bottom + 6 + pop.offsetHeight > innerHeight && r.top > pop.offsetHeight + 6;
      pop.style.left = Math.max(10, Math.min(innerWidth - pop.offsetWidth - 10, r.left)) + 'px';
      pop.style.top = (sus ? r.top - pop.offsetHeight - 6 : r.bottom + 6) + 'px';
    }
  }
  function inchide() { pop.hidden = true; elemente = []; }
  function marcheaza() { elemente.forEach((x, i) => x.el.classList.toggle('act', i === activ)); elemente[activ] && elemente[activ].el.scrollIntoView({ block: 'nearest' }); }
  function seteaza(v, caret) {
    camp.value = v; camp.setSelectionRange(caret, caret);
    camp.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const listaModel = () => {
    const m = window.ExcelCalc && ExcelCalc.model(); if (!m) return [];
    try { return [...m.iesiri(), ...m.intrari(), ...m.formuleCurente()]; } catch { return []; }
  };

  // ce e inaintea cursorului: „[Tot” -> etichete; „=SU” sau „SU” -> functii
  function analizeaza() {
    if (!camp) return;
    const v = camp.value, c = camp.selectionStart ?? v.length, ina = v.slice(0, c);
    const p = ina.lastIndexOf('['), q = ina.lastIndexOf(']');
    if (p > q) {
      const pref = ina.slice(p + 1), dupa = v.slice(c), inchis = /^[^\[\n]*?\]/.exec(dupa);
      const l = Sugestii.etichete(listaModel(), pref);
      if (l.length) return arata(l.map(x => ({ ...x, alege: () => { const fin = c + (inchis ? inchis[0].length : 0); seteaza(v.slice(0, p) + x.insereaza + v.slice(fin), p + x.insereaza.length); inchide(); } })), '');
    }
    const m = /(^|[=(;,+\-*\/\s<>&^])([A-Za-z][A-Za-z.]{0,14})$/.exec(ina);
    if (m && cuFunctii(camp.id) && (/=/.test(ina.slice(0, m.index + m[1].length)) || (m[2].length >= 2 && m[2] === m[2].toUpperCase()))) {
      const l = Sugestii.functii(m[2], EN());
      if (l.length && !(l.length === 1 && l[0].text === m[2].toUpperCase() && v[c] === '(')) {
        const st = c - m[2].length;
        return arata(l.map(x => ({ ...x, alege: () => { const urm = v[c] === '(' ? 1 : 0; seteaza(v.slice(0, st) + x.insereaza + v.slice(c + urm), st + x.insereaza.length); inchide(); } })), '');
      }
    }
    // lista de prompturi e pentru campul gol; cand scrii, dispare
    if (pop.dataset.tip !== 'prompt' || v.trim()) inchide();
  }
  function arata(lista, tip, subsol) {
    pop.replaceChildren(); pop.dataset.tip = tip; elemente = []; activ = 0;
    let tema = null;
    for (const x of lista) {
      if (x.tema && x.tema !== tema) { tema = x.tema; const t = document.createElement('div'); t.className = 'sg-t'; t.textContent = tema; pop.append(t); }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sg-i'; b.setAttribute('role', 'option');
      const t = document.createElement(x.tip === 'prompt' ? 'span' : 'b'); t.textContent = x.tip === 'eticheta' ? '[' + x.text + ']' : x.text; b.append(t);
      if (x.detalii) { const s = document.createElement('small'); s.textContent = x.detalii; b.append(s); }
      b.onclick = () => x.alege(); pop.append(b); elemente.push({ el: b, alege: x.alege });
    }
    if (subsol) pop.append(subsol);
    if (!elemente.length && !subsol) return inchide();
    pop.hidden = false; marcheaza(); aseaza();
  }

  // ---------------------------------------------------------------- prompturi
  function arataPrompturi() {
    if (!camp) return;
    const m = window.ExcelCalc && ExcelCalc.model();
    let et = '';
    try { const r = m ? m.iesiri() : [], o = r[r.length - 1] || (m && m.formuleCurente().slice(-1)[0]); et = o ? o.eticheta : ''; } catch {}
    const l = Sugestii.prompturi(camp.id, EN(), et, salvate()).map(x => ({ ...x, alege: () => { seteaza(x.text, x.text.length); inchide(); camp.focus(); } }));
    const f = document.createElement('div'); f.className = 'sg-f';
    const bt = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = fn; f.append(b); };
    if (camp.value.trim()) bt(L('★ Salvează textul din câmp', '★ Save the text in the field'), () => {
      const l = salvate(), t = camp.value.trim();
      if (!l.some(s => s.camp === camp.id && s.text === t)) { l.unshift({ camp: camp.id, text: t }); pastreaza(l.slice(0, 100)); }
      arataPrompturi();
    });
    if (salvate().some(s => s.camp === camp.id)) bt(L('Șterge salvatele de aici', 'Delete saved ones here'), () => { pastreaza(salvate().filter(s => s.camp !== camp.id)); arataPrompturi(); });
    bt(L('Exportă', 'Export'), () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ excelcalcPrompturi: 1, lista: salvate() }, null, 1)], { type: 'application/json' }));
      a.download = 'prompturi-excelcalc.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
    bt(L('Importă', 'Import'), () => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
      i.onchange = async () => {
        try {
          const o = JSON.parse(await i.files[0].text()), noi = (o && Array.isArray(o.lista) ? o.lista : []).filter(s => s && typeof s.camp === 'string' && typeof s.text === 'string').map(s => ({ camp: s.camp, text: s.text.slice(0, 2000) }));
          const l = salvate(); for (const s of noi) if (!l.some(x => x.camp === s.camp && x.text === s.text)) l.push(s);
          pastreaza(l.slice(0, 300)); if (camp) { camp.focus(); arataPrompturi(); }
        } catch { alert(L('Fișierul nu e o listă de prompturi ExcelCalc.', 'The file is not an ExcelCalc prompt list.')); }
      };
      i.click();
    });
    arata(l, 'prompt', f);
  }

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', monteaza); else monteaza();
  return { arataPrompturi, inchide: () => pop && inchide() };
})();
window.SugestiiUI = SugestiiUI;
