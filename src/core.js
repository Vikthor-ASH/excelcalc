// Motorul: citeste un workbook SheetJS in HyperFormula, gaseste intrarile/iesirile, recalculeaza.
// codurile de eroare din fisierele Excel; altceva (ex. #CYCLE!) se scrie ca #VALUE!
const CODURI = { '#NULL!': 0, '#DIV/0!': 7, '#VALUE!': 15, '#REF!': 23, '#NAME?': 29, '#NUM!': 36, '#N/A': 42 };
function construiesteModel(XLSX, HF, wb) {
  const hf = HF.HyperFormula.buildEmpty({ licenseKey: 'gpl-v3', maxRows: 1048576, maxColumns: 16384 });
  const foi = wb.SheetNames;
  const celule = {};          // "Foaie!A1" -> {foaie, r, c, f, v}
  const continut = {};

  for (const nume of foi) {
    hf.addSheet(nume);
    const ws = wb.Sheets[nume];
    const rows = [];
    if (ws['!ref']) {
      const rg = XLSX.utils.decode_range(ws['!ref']);
      for (let r = 0; r <= rg.e.r; r++) {
        const row = [];
        for (let c = 0; c <= rg.e.c; c++) {
          const cell = ws[XLSX.utils.encode_cell({ r, c })];
          let val = null;
          if (cell) {
            val = cell.f ? '=' + cell.f : cell.t === 'z' ? null : (cell.t === 'd' ? cell.w : cell.v);
            // apostroful tine textul text, ca in Excel; altfel contul „0401” ar deveni 401, iar „1.234” un numar
            if (!cell.f && cell.t === 's' && val) val = "'" + val;
            celule[`${nume}!${XLSX.utils.encode_cell({ r, c })}`] = { foaie: nume, r, c, f: cell.f || null };
          }
          row.push(val);
        }
        rows.push(row);
      }
    }
    continut[nume] = rows;
  }

  // Nume definite (Named Ranges) - inainte de formule
  const nume = [];                    // {nume, ref, cheie}
  for (const n of (wb.Workbook && wb.Workbook.Names) || []) {
    if (!n.Ref || n.Name.startsWith('_xlnm')) continue;
    try {
      hf.addNamedExpression(n.Name, '=' + n.Ref);
      const m = n.Ref.replace(/\$/g, '').match(/^(?:'([^']+)'|([^!]+))!([A-Z]+\d+)$/);
      nume.push({ nume: n.Name, ref: n.Ref, cheie: m ? `${m[1] || m[2]}!${m[3]}` : null });
    } catch (e) { /* nume nesuportat */ }
  }

  for (const f of foi) hf.setSheetContent(hf.getSheetId(f), continut[f]);

  const cheie = a => `${hf.getSheetName(a.sheet)}!${XLSX.utils.encode_cell({ r: a.row, c: a.col })}`;
  const numePeCelula = Object.fromEntries(nume.filter(n => n.cheie).map(n => [n.cheie, n.nume]));
  const celulaPeNume = Object.fromEntries(nume.filter(n => n.cheie).map(n => [n.nume.toLowerCase(), n.cheie]));

  const formule = Object.keys(celule).filter(k => celule[k].f);
  const folosite = new Set();
  const depinde = {};
  for (const k of formule) {
    const { foaie, r, c, f } = celule[k];
    const set = new Set();
    for (const p of hf.getCellPrecedents({ sheet: hf.getSheetId(foaie), row: r, col: c })) {
      if ('start' in p) {
        const n = (p.end.row - p.start.row + 1) * (p.end.col - p.start.col + 1);
        if (n > 100000) continue;
        for (let rr = p.start.row; rr <= p.end.row; rr++)
          for (let cc = p.start.col; cc <= p.end.col; cc++) set.add(cheie({ sheet: p.start.sheet, row: rr, col: cc }));
      } else if ('sheet' in p && p.sheet >= 0) set.add(cheie(p));
    }
    // nume folosite in formula
    for (const n of nume) if (n.cheie && new RegExp(`(^|[^\\w.])${n.nume}(?![\\w(])`, 'i').test(f)) set.add(n.cheie);
    depinde[k] = [...set];
    set.forEach(x => folosite.add(x));
  }

  const adresa = k => { const i = k.lastIndexOf('!'); const foaie = k.slice(0, i); const a = XLSX.utils.decode_cell(k.slice(i + 1)); return { sheet: hf.getSheetId(foaie), row: a.r, col: a.c }; };
  const valoare = k => hf.getCellValue(adresa(k));
  const eticheta = k => {
    const a = adresa(k);
    for (let c = a.col - 1; c >= 0; c--) {
      const v = hf.getCellValue({ sheet: a.sheet, row: a.row, col: c });
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
    return '';
  };
  const eFormula = k => hf.doesCellHaveFormula(adresa(k));

  const intrari = [...folosite].filter(k => !eFormula(k) && (typeof valoare(k) === 'number' || numePeCelula[k])).sort(cmp);
  const numerice = new Set(intrari.filter(k => typeof valoare(k) === 'number'));
  const iesiri = formule.filter(k => !folosite.has(k) || numePeCelula[k]).sort(cmp);

  function cmp(a, b) {
    const A = adresa(a), B = adresa(b);
    return A.sheet - B.sheet || A.row - B.row || A.col - B.col;
  }

  const info = k => {
    const v = valoare(k);
    const err = v && typeof v === 'object' && 'type' in v;
    return {
      cheie: k, nume: numePeCelula[k] || '', eticheta: eticheta(k),
      formula: eFormula(k) ? hf.getCellFormula(adresa(k)) : '',
      valoare: err ? v.value : v, eroare: err ? (v.message || v.type) : ''
    };
  };

  return {
    hf, foi, nume,
    formule: formule.sort(cmp).map(k => ({ ...info(k), depinde: depinde[k] })),
    intrari: () => {
      const l = intrari.map(info);
      const n = {};
      l.forEach(i => n[i.eticheta] = (n[i.eticheta] || 0) + 1);
      for (const i of l) if (n[i.eticheta] > 1) {       // ex. "Consultanta" pe mai multe coloane
        const a = adresa(i.cheie);
        for (let r = a.row - 1; r >= 0; r--) {
          const v = hf.getCellValue({ sheet: a.sheet, row: r, col: a.col });
          if (typeof v === 'string' && v.trim()) { i.eticheta = `${i.eticheta} · ${v.trim()}`; break; }
        }
      }
      return l;
    },
    iesiri: () => iesiri.map(info),
    formuleCurente: () => formule.map(k => ({ ...info(k), depinde: depinde[k] })),
    seteaza(cheieSauNume, v) {
      const k = celulaPeNume[String(cheieSauNume).toLowerCase()] || cheieSauNume;
      if (eFormula(k)) throw new Error(`${k} este formula, nu intrare`);
      const num = Numere.tastat(v, typeof I18n !== 'undefined' && I18n.limba() === 'en').v, inainte = valoare(k);
      hf.setCellContents(adresa(k), [[v === '' ? null : num ?? v]]);
      // la o intrare de cifre, un text necitibil ar disparea din sume fara urma: se pune la loc valoarea dinainte
      if (numerice.has(k) && typeof valoare(k) === 'string') {
        hf.setCellContents(adresa(k), [[inainte]]);
        throw new Error(typeof I18n !== 'undefined' && I18n.limba() === 'en' ? `“${v}” is not a number; the previous value is still used.` : `„${v}” nu e un număr; în calcul a rămas valoarea dinainte.`);
      }
    },
    // scrie valorile curente inapoi in workbook (formulele raman)
    exporta() {
      for (const k of Object.keys(celule)) {
        const { foaie, r, c } = celule[k];
        const cell = wb.Sheets[foaie][XLSX.utils.encode_cell({ r, c })];
        const v = valoare(k);
        if (v && typeof v === 'object') { cell.t = 'e'; cell.v = CODURI[v.value] ?? 15; delete cell.w; continue; }
        if (typeof v === 'number') { cell.t = 'n'; cell.v = v; }
        else if (typeof v === 'boolean') { cell.t = 'b'; cell.v = v; }
        else if (v != null) { cell.t = 's'; cell.v = String(v); }
        delete cell.w;
      }
      return XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    }
  };
}
if (typeof module !== 'undefined') module.exports = { construiesteModel };
