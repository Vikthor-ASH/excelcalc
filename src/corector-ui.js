// Corectorul in pagina: insigna langa campurile de text, lista cu propuneri, „Verifica textele din fisier”.
// Nimic nu se schimba singur: omul alege si apasa „Aplica”; dupa orice schimbare exista „Anuleaza”.
// Textul verificat ramane pe dispozitiv; de pe internet vin doar dictionarele, o singura data.
const CorectorUI = (() => {
  const EN = () => typeof I18n !== 'undefined' && I18n.limba() === 'en';
  const L = (ro, en) => EN() ? en : ro;
  const SITE = 'https://vikthor-ash.github.io/excelcalc/lib/';
  const LS = { g: k => { try { return localStorage.getItem('excelcalc.corector.' + k); } catch { return null; } }, s: (k, v) => { try { localStorage.setItem('excelcalc.corector.' + k, v); } catch {} } };
  const pornit = () => LS.g('oprit') !== '1';

  // ---------------------------------------------------------------- motorul (in fundal pe site, altfel in pagina)
  let motor = null, eroare = '';
  function porneste() {
    if (motor) return motor;
    motor = (async () => {
      if (/^https?:$/.test(location.protocol) && typeof Worker !== 'undefined') {
        try {
          const w = new Worker(new URL('lib/corector-worker.js', location.href));
          let n = 0; const astept = new Map();
          w.onmessage = e => { const a = astept.get(e.data.id); if (!a) return; astept.delete(e.data.id); e.data.eroare ? a.nu(new Error(e.data.eroare)) : a.da(e.data.rez); };
          const cere = (texte, limba) => new Promise((da, nu) => { const id = ++n; astept.set(id, { da, nu }); w.postMessage({ id, texte, limba }); });
          await cere(['test'], 'ro');
          return cere;
        } catch (e) { /* in pagina, mai jos */ }
      }
      const baze = /^https?:$/.test(location.protocol) ? [new URL('lib/', location.href).href, SITE] : [SITE];
      let ultima;
      for (const b of baze) {
        try {
          const ia = async f => { const r = await fetch(b + f); if (!r.ok) throw new Error(f + ': ' + r.status); return r.text(); };
          const [ra, rd, ea, ed] = await Promise.all(['dict-ro.aff', 'dict-ro.dic', 'dict-en.aff', 'dict-en.dic'].map(ia));
          await new Promise(r => setTimeout(r, 30));
          const c = Corector.creeaza({ ro: nspell(ra, rd), en: nspell(ea, ed) });
          return async (texte, limba) => texte.map(t => c.verifica(t, { limba }));
        } catch (e) { ultima = e; }
      }
      throw ultima || new Error('dict');
    })();
    motor.catch(e => { eroare = String(e.message || e); motor = null; });
    return motor;
  }
  async function verifica(texte, limba) { const cere = await porneste(); return cere(texte, limba || (EN() ? 'en' : 'ro')); }
  const mesajEroare = () => L('Corectorul are nevoie o singură dată de internet, ca să descarce dicționarele (aprox. 2,8 MB). Acum nu s-au putut descărca.', 'The checker needs the internet once, to download its dictionaries (about 2.8 MB). They could not be downloaded now.');

  // ---------------------------------------------------------------- stil
  const css = `
.cr-chip{position:fixed;z-index:80;font:600 12px/1 system-ui,sans-serif;padding:5px 9px;border-radius:999px;border:0;background:#6c2b9a;color:#fff;box-shadow:0 3px 10px rgba(42,10,64,.3);cursor:pointer}
.cr-chip.ok{background:#1f8a5b}.cr-chip.anul{background:#2a0a40}
.cr-pop{position:fixed;z-index:81;width:min(380px,calc(100vw - 20px));max-height:min(420px,60vh);overflow:auto;background:#fff;color:#2a0a40;border:1px solid #d9c6f0;border-radius:14px;box-shadow:0 14px 40px rgba(42,10,64,.3);padding:10px 12px;font-size:14px}
.cr-pop h4{margin:0 0 6px;font-size:14px}.cr-pop p{margin:0 0 8px;font-size:12.5px;color:#6b4f87}
.cr-r{display:flex;gap:8px;align-items:center;padding:5px 0;border-top:1px solid #f0e6fa}
.cr-r label{flex:1;min-width:0;display:flex;gap:6px;align-items:center;cursor:pointer}.cr-w{text-decoration:underline wavy #d1335b;text-underline-offset:3px}
.cr-r select{max-width:48%;font-size:13px;padding:3px;border-radius:7px;border:1px solid #cdb3ea}
.cr-r .cr-loc{font-size:11.5px;color:#8a6aa6}
.cr-b{display:flex;gap:8px;justify-content:flex-end;margin-top:8px;flex-wrap:wrap}.cr-b button{font-size:13px;padding:6px 12px;border-radius:9px;border:0;cursor:pointer;background:#efe2fd;color:#2a0a40}.cr-b button.p{background:#6c2b9a;color:#fff}
.cr-link{background:none!important;color:#8a6aa6!important;text-decoration:underline;padding:6px 4px!important;margin-right:auto}
dialog.cr-dlg{border:0;border-radius:18px;padding:16px 18px;width:min(640px,calc(100vw - 24px));max-height:80vh;color:#2a0a40;box-shadow:0 20px 60px rgba(42,10,64,.4)}
dialog.cr-dlg::backdrop{background:rgba(42,10,64,.45)}dialog.cr-dlg h3{margin:0 0 4px}
.cr-lst{max-height:52vh;overflow:auto;margin:8px 0}`;

  // ---------------------------------------------------------------- campurile de text
  let camp = null, chip, pop, ultimaVal = new WeakMap(), timer = 0, probleme = [], anulare = null;
  const potrivit = el => el && !el.closest('.cr-pop,.cr-dlg') && !el.readOnly && !el.disabled && el.dataset.faraCorector === undefined
    && el.getAttribute('spellcheck') !== 'false' && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|)$/.test(el.getAttribute('type') || '') && !/^in\d+$/.test(el.id)));

  function monteaza() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    chip = document.createElement('button'); chip.type = 'button'; chip.className = 'cr-chip'; chip.hidden = true; chip.setAttribute('translate', 'no');
    pop = document.createElement('div'); pop.className = 'cr-pop'; pop.hidden = true; pop.setAttribute('translate', 'no'); pop.setAttribute('role', 'dialog');
    document.body.append(chip, pop);
    chip.addEventListener('mousedown', e => e.preventDefault());
    pop.addEventListener('mousedown', e => { if (!/^(SELECT|OPTION|INPUT)$/.test(e.target.tagName)) e.preventDefault(); });
    chip.onclick = () => { if (anulare) return anulare(); pop.hidden ? deschideLista() : (pop.hidden = true); };
    document.addEventListener('focusin', e => { if (potrivit(e.target)) { camp = e.target; programeaza(0); } });
    document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (a !== camp && !pop.contains(a)) ascunde(); }, 150));
    document.addEventListener('input', e => { if (e.target === camp) { anulare = null; programeaza(700); } });
    addEventListener('scroll', aseaza, true); addEventListener('resize', aseaza);
    addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { pop.hidden = true; camp && camp.focus(); } });
    butonFisier();
  }
  function ascunde() { chip.hidden = true; pop.hidden = true; camp = null; anulare = null; }
  function aseaza() {
    if (!camp || chip.hidden) return;
    const r = camp.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) { chip.style.display = 'none'; pop.hidden = true; return; }
    chip.style.display = '';
    chip.style.left = Math.max(6, Math.min(innerWidth - chip.offsetWidth - 6, r.right - chip.offsetWidth - 6)) + 'px';
    chip.style.top = Math.max(6, r.bottom - chip.offsetHeight / 2) + 'px';
    if (!pop.hidden) {
      const sus = r.bottom + 14 + pop.offsetHeight > innerHeight && r.top > pop.offsetHeight + 14;
      pop.style.left = Math.max(10, Math.min(innerWidth - pop.offsetWidth - 10, r.right - pop.offsetWidth)) + 'px';
      pop.style.top = (sus ? r.top - pop.offsetHeight - 8 : r.bottom + 14) + 'px';
    }
  }
  function programeaza(ms) { clearTimeout(timer); timer = setTimeout(verificaCamp, ms); }
  async function verificaCamp() {
    const el = camp; if (!el || !pornit()) return;
    const t = el.value;
    if (!/\p{L}{2}/u.test(t)) { chip.hidden = true; pop.hidden = true; return; }
    let r;
    try { [r] = await verifica([t]); } catch { return; }
    if (el !== camp || el.value !== t) return;
    probleme = r;
    if (!r.length) { chip.hidden = true; pop.hidden = true; return; }
    chip.className = 'cr-chip'; chip.hidden = false;
    chip.textContent = '✎ ' + (r.length === 1 ? L('1 sugestie', '1 suggestion') : L(`${r.length} sugestii`, `${r.length} suggestions`));
    chip.title = L('Corectură: diacritice și greșeli de scriere', 'Spelling and diacritics');
    aseaza(); if (!pop.hidden) deschideLista();
  }

  // lista: fiecare problema cu bifa (cele sigure, bifate), variantele de ales si „Aplica”
  function randuri(container, lista, loc) {
    const r = [];
    for (const p of lista) {
      const d = document.createElement('div'); d.className = 'cr-r';
      const lb = document.createElement('label'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!p.sigur && p.sugestii.length > 0;
      const w = document.createElement('span'); w.className = 'cr-w'; w.textContent = p.cuvant;
      lb.append(cb, w);
      if (loc && p.loc) { const s = document.createElement('span'); s.className = 'cr-loc'; s.textContent = p.loc; lb.append(s); }
      const sel = document.createElement('select');
      if (!p.sugestii.length) { const o = document.createElement('option'); o.textContent = L('nicio propunere', 'no suggestion'); sel.append(o); sel.disabled = cb.disabled = true; }
      for (const s of p.sugestii) { const o = document.createElement('option'); o.value = s; o.textContent = s === p.cuvant ? s + L(' (rămâne așa)', ' (keep)') : s; sel.append(o); }
      sel.onchange = () => { cb.checked = sel.value !== p.cuvant; };
      d.title = p.tip === 'diacritice' ? L('Diacritice', 'Diacritics') : p.tip === 'cedila' ? L('Ș și Ț cu virgulă, nu cu sedilă', 'Ș and Ț with a comma, not a cedilla') : L('Greșeală de scriere', 'Spelling');
      d.append(lb, sel); container.append(d); r.push({ p, cb, sel });
    }
    return r;
  }
  const textAntet = lista => lista.some(p => p.tip === 'diacritice' && !p.sigur)
    ? L('Unele cuvinte sunt corecte și fără diacritice („plata” sau „plată”). Alege tu varianta; cele sigure sunt deja bifate.', 'Some words have several correct forms. Pick the one you mean; the certain ones are already ticked.')
    : L('Bifează ce vrei să corectez, apoi apasă Aplică.', 'Tick what to correct, then press Apply.');
  function deschideLista() {
    if (!camp) return;
    if (window.SugestiiUI) SugestiiUI.inchide();
    pop.replaceChildren();
    const h = document.createElement('h4'); h.textContent = L('Corectură', 'Corrections');
    const p = document.createElement('p'); p.textContent = textAntet(probleme);
    pop.append(h, p);
    const r = randuri(pop, probleme);
    const b = document.createElement('div'); b.className = 'cr-b';
    const stop = document.createElement('button'); stop.className = 'cr-link'; stop.textContent = L('Oprește corectorul', 'Turn the checker off');
    stop.onclick = () => { LS.s('oprit', '1'); ascunde(); };
    const inch = document.createElement('button'); inch.textContent = L('Închide', 'Close'); inch.onclick = () => { pop.hidden = true; camp && camp.focus(); };
    const ap = document.createElement('button'); ap.className = 'p'; ap.textContent = L('Aplică', 'Apply');
    ap.onclick = () => {
      const s = r.filter(x => x.cb.checked && x.sel.value !== x.p.cuvant).map(x => ({ start: x.p.start, end: x.p.end, inlocuire: x.sel.value }));
      if (!s.length) { pop.hidden = true; return; }
      const el = camp, vechi = el.value; seteaza(el, Corector.aplica(vechi, s));
      pop.hidden = true;
      chip.className = 'cr-chip anul'; chip.textContent = '↶ ' + L(`Anulează (${s.length})`, `Undo (${s.length})`); chip.hidden = false; aseaza();
      anulare = () => { seteaza(el, vechi); anulare = null; el.focus(); programeaza(0); };
      el.focus();
    };
    b.append(stop, inch, ap); pop.append(b);
    pop.hidden = false; aseaza();
  }
  function seteaza(el, v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }

  // ---------------------------------------------------------------- textele din fisierul deschis
  function butonFisier() {
    const d = document.getElementById('descarca'); if (!d || document.getElementById('crFisier')) return;
    const b = document.createElement('button'); b.id = 'crFisier'; b.type = 'button'; b.className = d.className.replace(/\bprimary\b/, '').trim() || 'btn';
    const t = () => { b.textContent = L('Verifică textele din fișier', 'Check the file’s texts'); b.title = L('Diacritice și greșeli de scriere în etichete și celule cu text', 'Diacritics and spelling in labels and text cells'); };
    t(); addEventListener('excelcalc:limba', t);
    b.onclick = verificaFisier;
    d.insertAdjacentElement('afterend', b);
  }
  function celuleText() {
    const m = window.ExcelCalc && ExcelCalc.model(); if (!m) return [];
    const wb = XLSX.read(m.exporta(), { type: 'array', cellFormula: true });
    const out = [];
    for (const foaie of wb.SheetNames) {
      const ws = wb.Sheets[foaie];
      for (const cel in ws) if (cel[0] !== '!' && ws[cel].t === 's' && !ws[cel].f && /\p{L}{2}/u.test(String(ws[cel].v))) out.push({ foaie, cel, text: String(ws[cel].v) });
    }
    return out;
  }
  async function verificaFisier() {
    const dlg = document.createElement('dialog'); dlg.className = 'cr-dlg'; dlg.setAttribute('translate', 'no');
    const h = document.createElement('h3'), p = document.createElement('p'), lst = document.createElement('div'), b = document.createElement('div');
    lst.className = 'cr-lst'; b.className = 'cr-b';
    dlg.append(h, p, lst, b); document.body.append(dlg); dlg.showModal();
    const inch = document.createElement('button'); inch.textContent = L('Închide', 'Close'); inch.onclick = () => dlg.close();
    dlg.addEventListener('close', () => dlg.remove());
    b.append(inch);
    h.textContent = L('Textele din fișier', 'The file’s texts');
    const cel = celuleText();
    if (!cel.length) { p.textContent = window.ExcelCalc && ExcelCalc.model() ? L('Fișierul nu are celule cu text.', 'The file has no text cells.') : L('Nu e niciun fișier deschis.', 'No file is open.'); return; }
    p.textContent = L('Verific…', 'Checking…');
    const unice = [...new Set(cel.map(c => c.text))];
    let rez;
    try { rez = await verifica(unice); } catch { p.textContent = mesajEroare(); return; }
    const peText = new Map(unice.map((t, i) => [t, rez[i]]));
    // o problema pe fiecare cuvant al fiecarui text; textul apare in toate celulele lui
    const lista = [];
    for (const t of unice) for (const pr of peText.get(t)) {
      const unde = cel.filter(c => c.text === t);
      lista.push({ ...pr, text: t, unde, loc: `${unde[0].foaie}!${unde[0].cel}` + (unde.length > 1 ? L(` și încă ${unde.length - 1}`, ` and ${unde.length - 1} more`) : '') + ` · „${t.length > 40 ? t.slice(0, 40) + '…' : t}”` });
    }
    if (!lista.length) { p.textContent = L(`Am verificat ${cel.length} celule cu text: nicio greșeală găsită.`, `I checked ${cel.length} text cells: no mistakes found.`); return; }
    p.textContent = L(`Am verificat ${cel.length} celule cu text. `, `I checked ${cel.length} text cells. `) + textAntet(lista) + ' ' + L('Schimbările intră în fișierul deschis aici; originalul de pe disc nu se schimbă. Descarcă apoi fișierul recalculat.', 'Changes go into the file open here; the original on disk does not change. Then download the recalculated file.');
    const r = randuri(lst, lista, true);
    const ap = document.createElement('button'); ap.className = 'p'; ap.textContent = L('Aplică', 'Apply');
    ap.onclick = () => {
      const alese = r.filter(x => x.cb.checked && x.sel.value !== x.p.cuvant);
      if (!alese.length) return dlg.close();
      const nou = new Map();
      for (const x of alese) { const t = x.p.text; (nou.get(t) || nou.set(t, []).get(t)).push({ start: x.p.start, end: x.p.end, inlocuire: x.sel.value }); }
      const scrie = [], inapoi = [], redenumiri = {};
      for (const [t, s] of nou) {
        const n = Corector.aplica(t, s); redenumiri[t] = n;
        for (const c of cel.filter(c => c.text === t)) { scrie.push({ foaie: c.foaie, cel: c.cel, val: n }); inapoi.push({ foaie: c.foaie, cel: c.cel, val: t }); }
      }
      try { ExcelCalc.scrieCelule(scrie); } catch (e) { p.textContent = e.message; return; }
      const reguli = window.Rapoarte && Rapoarte.redenumesteColoane ? Rapoarte.redenumesteColoane(redenumiri) : 0;
      lst.replaceChildren(); ap.remove();
      p.textContent = L(`Am corectat ${scrie.length} celule.`, `I corrected ${scrie.length} cells.`) + (reguli ? L(` Am actualizat și ${reguli} locuri din regulile de raport care foloseau vechile nume.`, ` I also updated ${reguli} places in the report rules that used the old names.`) : '') + ' ' + L('Descarcă fișierul ca să le ai și în Excel.', 'Download the file to have them in Excel too.');
      const an = document.createElement('button'); an.textContent = L('Anulează', 'Undo');
      an.onclick = () => { try { ExcelCalc.scrieCelule(inapoi); if (window.Rapoarte && Rapoarte.redenumesteColoane) Rapoarte.redenumesteColoane(Object.fromEntries(Object.entries(redenumiri).map(([a, b]) => [b, a]))); } catch (e) { p.textContent = e.message; return; } p.textContent = L('Am anulat corecturile.', 'Corrections undone.'); an.remove(); };
      b.prepend(an);
    };
    b.append(ap);
  }

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', monteaza); else monteaza();
  return { verifica, verificaFisier, porneste, eroare: () => eroare, pornit, porneste_: () => LS.s('oprit', '0') };
})();
window.CorectorUI = CorectorUI;
