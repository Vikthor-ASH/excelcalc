// Formule refolosite: din celulele unui model -> noduri cu eticheta -> fisier nou sau alt fisier deschis.
// Nod: { id, eticheta, nume, valoare } sau { id, eticheta, nume, parti: ['ROUND(', { ref: id }, '*2)'] }
const Formule = (() => {
  const en = () => typeof I18n !== 'undefined' && I18n.limba() === 'en';
  const L = (ro, e) => en() ? e : ro;
  const norm = s => Asistent.norm(s);
  // functiile la care o zona se poate scrie celula cu celula
  const LISTA = /^(SUM|AVERAGE|MIN|MAX|COUNT|PRODUCT)$/, POZITIE = /^(INDIRECT|OFFSET|ROW|ROWS|COLUMN|COLUMNS|ADDRESS|CELL|INDEX|FORMULATEXT|SUBTOTAL)$/;
  const MAX_ZONA = 60;
  const JETON = /"(?:[^"]|"")*"|((?:'(?:[^']|'')+'|[\p{L}_][\p{L}\d_.]*)!)?(\$?[A-Z]{1,3}\$?\d+)(?::(\$?[A-Z]{1,3}\$?\d+))?(?![\p{L}\d_.(])|\$?[A-Z]{1,3}:\$?[A-Z]{1,3}(?![\p{L}\d_(])|[\p{L}_][\p{L}\d_.]*|\d+(?:\.\d+)?(?:E[+-]?\d+)?|[\s\S]/giu;

  function graf(m) {
    const loc = k => { const i = k.lastIndexOf('!'), x = k.slice(i + 1).match(/^([A-Z]+)(\d+)$/); let c = 0; for (const ch of x[1]) c = c * 26 + ch.charCodeAt(0) - 64; return { sheet: m.hf.getSheetId(k.slice(0, i)), row: +x[2] - 1, col: c - 1 }; };
    const cheie = (s, r, c) => `${m.hf.getSheetName(s)}!${Asistent.litera(c)}${r + 1}`;
    const nume = new Map((m.nume || []).map(n => [n.nume.toLowerCase(), n])), numeLa = new Map((m.nume || []).filter(n => n.cheie).map(n => [n.cheie, n.nume]));
    const val = k => m.hf.getCellValue(loc(k)), eF = k => m.hf.doesCellHaveFormula(loc(k));
    // eticheta: textul din stanga; daca se repeta, si antetul coloanei; daca tot se repeta, si celula
    const baza = new Map(), nr = {};
    const text = (s, r, c) => { const v = m.hf.getCellValue({ sheet: s, row: r, col: c }); return typeof v === 'string' && v.trim() ? v.trim() : ''; };
    for (const f of m.foi) {
      const s = m.hf.getSheetId(f);
      m.hf.getSheetValues(s).forEach((rand, r) => {
        let st = '';
        rand.forEach((v, c) => {
          const form = m.hf.doesCellHaveFormula({ sheet: s, row: r, col: c });
          if (!form && typeof v === 'string') { if (v.trim() && !numeLa.has(cheie(s, r, c))) { st = v.trim(); return; } }
          if (v == null && !form) return;
          let sus = ''; for (let q = r - 1; q >= 0 && !sus; q--) sus = text(s, q, c);
          baza.set(cheie(s, r, c), { st, sus });
        });
      });
    }
    const et = new Map(), numara = () => { for (const k in nr) delete nr[k]; for (const e of et.values()) nr[norm(e)] = (nr[norm(e)] || 0) + 1; };
    for (const [k, b] of baza) et.set(k, b.st || b.sus || k);
    numara(); for (const [k, b] of baza) if (nr[norm(et.get(k))] > 1 && b.st && b.sus) et.set(k, `${b.st} · ${b.sus}`);
    numara(); for (const k of baza.keys()) if (nr[norm(et.get(k))] > 1) et.set(k, `${et.get(k)} (${k.slice(k.lastIndexOf('!') + 1)})`);
    numara(); for (const k of baza.keys()) if (nr[norm(et.get(k))] > 1) et.set(k, `${et.get(k)} (${k})`);

    function parti(k) {
      const foaie = k.slice(0, k.lastIndexOf('!')), T = [...m.hf.getCellFormula(loc(k)).slice(1).matchAll(JETON)], P = [], functii = [];
      const nu = (ro, e) => { throw new Error(L(ro, e)); };
      T.forEach((t, i) => {
        const x = t[0], dupa = T[i + 1]?.[0], inainte = T.slice(0, i).reverse().find(q => q[0].trim())?.[0], urm = T.slice(i + 1).find(q => q[0].trim())?.[0];
        if (x === '(') { functii.push(/^[\p{L}_][\p{L}\d_.]*$/u.test(inainte || '') ? inainte.toUpperCase() : ''); P.push(x); return; }
        if (x === ')') { functii.pop(); P.push(x); return; }
        if (t[2]) {
          const f = t[1] ? t[1].slice(0, -1).replace(/^'|'$/g, '').replace(/''/g, "'") : foaie, a = t[2].replace(/\$/g, '').toUpperCase();
          if (m.hf.getSheetId(f) === undefined) nu(`folosește foaia ${f}, care nu există`, `uses the sheet ${f}, which does not exist`);
          if (!t[3]) { P.push({ ref: `${f}!${a}` }); return; }
          const A = loc(`${f}!${a}`), B = loc(`${f}!${t[3].replace(/\$/g, '').toUpperCase()}`), n = (B.row - A.row + 1) * (B.col - A.col + 1);
          if (!LISTA.test(functii.at(-1) || '') || !/^[(,]$/.test(inainte || '') || !/^[),]$/.test(urm || '')) nu(`caută în zona ${x}`, `looks up the range ${x}`);
          if (n > MAX_ZONA) nu(`zona ${x} are ${n} celule; pentru tabele folosește Rapoarte`, `the range ${x} has ${n} cells; use Reports for tables`);
          let pus = 0;
          for (let r = A.row; r <= B.row; r++) for (let c = A.col; c <= B.col; c++) {
            const q = cheie(A.sheet, r, c); if (!eF(q) && typeof val(q) !== 'number') continue;   // golurile si textele nu intra nici in SUM
            if (pus++) P.push(','); P.push({ ref: q });
          }
          if (!pus) nu(`zona ${x} e goală`, `the range ${x} is empty`);
          return;
        }
        if (/^\$?[A-Z]{1,3}:\$?[A-Z]{1,3}$/i.test(x)) nu(`folosește coloana întreagă ${x}`, `uses the whole column ${x}`);
        if (/^[\p{L}_]/u.test(x)) {
          if (dupa === '(') { if (POZITIE.test(x.toUpperCase())) nu(`${x.toUpperCase()} depinde de poziția în foaie`, `${x.toUpperCase()} depends on the position in the sheet`); }
          else if (nume.has(x.toLowerCase())) { const n = nume.get(x.toLowerCase()); if (!n.cheie) nu(`numele ${n.nume} cuprinde mai multe celule`, `the name ${n.nume} covers several cells`); P.push({ ref: n.cheie }); return; }
          else if (!/^(TRUE|FALSE)$/i.test(x)) nu(`nu recunosc „${x}”`, `“${x}” is not recognised`);
        }
        P.push(x);
      });
      return P;
    }
    const nod = k => {
      const n = { id: k, eticheta: et.get(k) || k, nume: numeLa.get(k) || '' }, v = val(k);
      if (!eF(k)) return { ...n, valoare: v ?? null };
      if (v && typeof v === 'object') throw new Error(L(`${k} are eroarea ${v.value}`, `${k} has the error ${v.value}`));
      return { ...n, parti: parti(k) };
    };
    return { nod, et, numeLa, eF };
  }

  // formulele cerute + tot de ce depind; ce nu se poate muta ajunge in erori
  function aduna(m, chei) {
    const g = graf(m), noduri = new Map(), erori = [];
    function ia(k, drum, loc) {
      if (noduri.has(k) || loc.has(k)) return;
      if (drum.includes(k)) throw new Error(L('se referă la ea însăși', 'refers to itself'));
      const n = g.nod(k);
      for (const p of n.parti || []) if (p.ref) ia(p.ref, [...drum, k], loc);
      loc.set(k, n);
    }
    for (const k of chei) {
      const loc = new Map();
      try { ia(k, [], loc); for (const [a, b] of loc) noduri.set(a, b); }
      catch (e) { erori.push({ cheie: k, eticheta: g.et.get(k) || k, mesaj: e.message }); }
    }
    return { noduri: [...noduri.values()], erori };
  }

  const formula = (parti, adr) => '=' + parti.map(p => p.ref ? adr(p.ref) : p).join('');
  // noduri -> model nou in forma folosita de deschideModel: intrarile sus, formulele sub ele
  function fisierNou(noduri, titlu, optiuni = {}) {
    const ord = [...noduri.filter(n => !n.parti), ...noduri.filter(n => n.parti)], rand = new Map(ord.map((n, i) => [n.id, i + 1]));
    const foaie = L('Calcul', 'Calculation'), celule = [], vazute = new Set(), nume = [];
    for (const n of ord) {
      const r = rand.get(n.id);
      celule.push(['A' + r, n.eticheta]);
      if (n.parti) celule.push(['B' + r, formula(n.parti, id => 'B' + rand.get(id))]);
      else if (!optiuni.gol && n.valoare !== null) celule.push(['B' + r, n.valoare]);
      if (n.nume && !vazute.has(n.nume.toLowerCase())) { vazute.add(n.nume.toLowerCase()); nume.push({ nume: n.nume, ref: `${foaie}!$B$${r}` }); }
    }
    return { titlu, foi: [{ nume: foaie, celule }], nume };
  }

  // ce se scrie in fisierul tinta: lista pentru scrieCelule, intr-o foaie separata
  function pentruFisier(sursa, chei, tinta) {
    const { noduri, erori } = aduna(sursa, chei), g = graf(tinta), index = new Map();
    const pune = (e, k) => { const x = norm(e); if (!index.has(x)) index.set(x, new Set()); index.get(x).add(k); };
    for (const [k, e] of g.et) { pune(e, k); pune(e.replace(/ (?:· .*|\([^)]*\))$/, ''), k); }
    for (const [k, n] of g.numeLa) pune(n, k);
    const legate = new Map(), neclare = new Set(), existente = [];
    for (const n of noduri) for (const e of [n.nume, n.eticheta].filter(Boolean)) {
      const x = index.get(norm(e)); if (!x) continue;
      if (x.size === 1) { legate.set(n.id, [...x][0]); neclare.delete(n.id); break; }
      neclare.add(n.id);
    }
    const dupaId = new Map(noduri.map(n => [n.id, n])), deScris = new Map(), foaie = L('Formule', 'Formulas');
    function cere(id) {
      if (legate.has(id) || deScris.has(id)) return;
      const n = dupaId.get(id);
      if (neclare.has(id)) throw new Error(L(`„${n.eticheta}” apare de mai multe ori în fișierul ales`, `“${n.eticheta}” appears more than once in the chosen file`));
      for (const p of n.parti || []) if (p.ref) cere(p.ref);
      deScris.set(id, n);
    }
    for (const k of chei) {
      if (!dupaId.has(k)) continue;
      if (legate.has(k)) { existente.push({ eticheta: dupaId.get(k).eticheta, cheie: legate.get(k) }); continue; }
      const inainte = new Map(deScris);
      try { cere(k); } catch (e) { deScris.clear(); for (const [a, b] of inainte) deScris.set(a, b); erori.push({ cheie: k, eticheta: dupaId.get(k).eticheta, mesaj: e.message }); }
    }
    const start = tinta.foi.includes(foaie) ? tinta.hf.getSheetValues(tinta.hf.getSheetId(foaie)).length : 0;
    const ord = [...deScris.values()].filter(n => !n.parti).concat([...deScris.values()].filter(n => n.parti)), rand = new Map(ord.map((n, i) => [n.id, start + i + 1]));
    const adr = id => { if (rand.has(id)) return 'B' + rand.get(id); const k = legate.get(id), i = k.lastIndexOf('!'); return k.slice(0, i) === foaie ? k.slice(i + 1) : `'${k.slice(0, i).replace(/'/g, "''")}'!${k.slice(i + 1)}`; };
    const lista = ord.flatMap(n => [{ foaie, cel: 'A' + rand.get(n.id), val: n.eticheta }, n.parti ? { foaie, cel: 'B' + rand.get(n.id), text: formula(n.parti, adr) } : { foaie, cel: 'B' + rand.get(n.id), val: n.valoare }]);
    return { lista, foaie, adaugate: ord.filter(n => n.parti).length, intrari: ord.filter(n => !n.parti).map(n => n.eticheta), legate: [...new Set([...deScris.values()].flatMap(n => n.parti || []).filter(p => p.ref && legate.has(p.ref)).map(p => dupaId.get(p.ref).eticheta))], existente, erori };
  }

  // formula scrisa cu etichete, pentru lista exportata si pentru AI
  function lista(m) {
    const g = graf(m);
    return m.formuleCurente().map(f => {
      let cu = '', motiv = '';
      try { cu = formula(g.nod(f.cheie).parti, id => `[${g.et.get(id) || id}]`); } catch (e) { motiv = e.message; }
      return { cheie: f.cheie, eticheta: g.et.get(f.cheie) || f.cheie, nume: f.nume, formula: f.formula, cuEtichete: cu, motiv, valoare: f.valoare, eroare: f.eroare };
    });
  }

  // „Pret = 25” / „Total = Ore * Pret” pe linii -> noduri; null daca textul nu e scris asa
  function dinText(text, sursa) {
    const linii = String(text).split(/\n+/).map(s => s.trim()).filter(Boolean).map(l => l.match(/^([\p{L}_][^=<>]{0,59}?)\s*=\s*(.+)$/u));
    if (!linii.length || linii.some(x => !x)) return null;
    const harta = new Map(), erori = [], note = [], noduri = [], g = sursa && graf(sursa), dinSursa = new Set();
    if (g) for (const [k, e] of g.et) harta.set(norm(e), { eticheta: e, id: k });
    if (g) for (const [k, n] of g.numeLa) harta.set(norm(n), { eticheta: n, id: k });
    linii.forEach((x, i) => {
      const k = norm(x[1]);
      if (harta.get(k)?.linie) erori.push(L(`„${x[1]}” e scris de două ori`, `“${x[1]}” is written twice`));
      harta.set(k, { eticheta: x[1].trim(), id: 'linia' + i, linie: true });
    });
    linii.forEach((x, i) => {
      const n = { id: 'linia' + i, eticheta: x[1].trim(), nume: '' }, t = Numere.tastat(x[2], en());
      if (t.v !== null) { if (t.mii) note.push(L(`Am citit „${x[2]}” ca ${t.v}.`, `Read “${x[2]}” as ${t.v}.`)); noduri.push({ ...n, valoare: t.v }); return; }
      let f = x[2].replace(/^=/, '');
      for (const e of [...harta.values()].map(h => h.eticheta).sort((a, b) => b.length - a.length))
        f = f.split(/("(?:[^"]|"")*"|\[[^\]]*\])/).map((b, j) => j % 2 ? b : b.replace(new RegExp(`(?<![\\p{L}\\d_])${e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d_(])`, 'giu'), `[${e}]`)).join('');
      f = f.split(/("(?:[^"]|"")*"|\[[^\]]*\])/).map((b, j) => j % 2 ? b : b.replace(/(^|\s)(?:ori|x|times)(?=\s)/gi, '$1*').replace(/(^|\s)plus(?=\s)/gi, '$1+').replace(/(^|\s)minus(?=\s)/gi, '$1-').replace(/împărțit la|impartit la|divided by/gi, '/')).join('');
      if (!en()) { let d = 0; f = [...f].map((ch, j, a) => { if (ch === '(') d++; if (ch === ')') d--; return ch === ',' && !d && /\d/.test(a[j - 1] || '') && /\d/.test(a[j + 1] || '') ? '.' : ch; }).join(''); }
      f = Asistent.curata(f).formula.replace(/(\d+(?:\.\d+)?)\s*%/g, (m, q) => String(+(q / 100).toPrecision(12)));
      const parti = f.split(/("(?:[^"]|"")*"|\[[^\]]*\])/).filter(Boolean).map(b => {
        if (b[0] === '"') return b;
        if (b[0] === '[') { const h = harta.get(norm(b.slice(1, -1))); if (!h) { erori.push(L(`„${n.eticheta}”: nu știu ce e „${b.slice(1, -1)}”`, `“${n.eticheta}”: “${b.slice(1, -1)}” is unknown`)); return b; } if (!h.linie) dinSursa.add(h.id); return { ref: h.id }; }
        for (const w of b.matchAll(/[\p{L}_][\p{L}\d_.]*(?:\s+[\p{L}_][\p{L}\d_.]*)*(?!\s*\()/gu)) {
          if (/^\s*\(/.test(b.slice(w.index + w[0].length)) || /[\p{L}\d_]/u.test(b[w.index + w[0].length] || '') || /^(TRUE|FALSE)$/i.test(w[0])) continue;
          erori.push(L(`„${n.eticheta}”: nu știu ce e „${w[0]}”. Adaugă o linie „${w[0]} = …”`, `“${n.eticheta}”: “${w[0]}” is unknown. Add a line “${w[0]} = …”`));
        }
        return b;
      });
      noduri.push({ ...n, parti });
    });
    if (dinSursa.size) { const a = aduna(sursa, [...dinSursa]); noduri.unshift(...a.noduri); erori.push(...a.erori.map(e => `${e.eticheta}: ${e.mesaj}`)); }
    return { noduri, erori: [...new Set(erori)], note };
  }

  return { aduna, fisierNou, pentruFisier, lista, dinText };
})();
if (typeof window !== 'undefined') window.Formule = Formule;
if (typeof module !== 'undefined') module.exports = { Formule };
