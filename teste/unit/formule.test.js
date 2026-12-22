const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { XLSX, HF, Numere, Sabloane, Formule, construiesteModel, simplu } = require('./incarca');
const deCelule = j => {   // { nume foaie: { A1: valoare sau '=formula' } }
  const wb = { SheetNames: [], Sheets: {}, Workbook: { Names: (j.nume || []).map(n => ({ Name: n.nume, Ref: n.ref })) } };
  for (const f of j.foi) {
    const ws = {}, r = { s: { r: 0, c: 0 }, e: { r: 0, c: 0 } };
    for (const [a, v] of f.celule) { if (v === null || v === '') continue; const p = XLSX.utils.decode_cell(a); r.e.r = Math.max(r.e.r, p.r); r.e.c = Math.max(r.e.c, p.c); ws[a] = typeof v === 'string' && v[0] === '=' ? { t: 'n', v: 0, f: v.slice(1) } : { t: typeof v === 'number' ? 'n' : 's', v }; }
    ws['!ref'] = XLSX.utils.encode_range(r); wb.SheetNames.push(f.nume); wb.Sheets[f.nume] = ws;
  }
  return construiesteModel(XLSX, HF, wb);
};
const foaie = (celule, nume) => deCelule({ foi: [{ nume: 'F', celule: Object.entries(celule) }], nume });
const val = (m, k) => { const i = k.lastIndexOf('!'), a = XLSX.utils.decode_cell(k.slice(i + 1)); const v = m.hf.getCellValue({ sheet: m.hf.getSheetId(k.slice(0, i)), row: a.r, col: a.c }); return v && typeof v === 'object' ? v.value : v; };
const pe = m => Object.fromEntries(m.formuleCurente().map(f => [f.eticheta, f.valoare]));
// scrie lista in tinta, ca scrieCelule din pagina
const scrie = (t, lista) => { for (const x of lista) { if (!t.hf.doesSheetExist(x.foaie)) t.hf.addSheet(x.foaie); const a = XLSX.utils.decode_cell(x.cel); t.hf.setCellContents({ sheet: t.hf.getSheetId(x.foaie), row: a.r, col: a.c }, x.text ?? x.val); } };
const factura = () => construiesteModel(XLSX, HF, Numere.citesteFisier(XLSX, fs.readFileSync(path.join(__dirname, '../../src/exemple/ro/factura-exemplu.xlsx'))));

function aceleasiValori(m, ce) {
  const chei = m.formule.map(f => f.cheie), { noduri, erori } = Formule.aduna(m, chei);
  const n = deCelule(Formule.fisierNou(noduri, 't')), ord = [...noduri.filter(x => !x.parti), ...noduri.filter(x => x.parti)], foaieNoua = n.foi[0];
  ord.forEach((x, i) => { const a = val(m, x.id), b = val(n, `${foaieNoua}!B${i + 1}`); assert.ok(a === b || Math.abs(a - b) < 1e-9 || (a == null && b == null), `${ce} ${x.id}: ${a} fata de ${b}`); });
  assert.equal(ord.filter(x => x.parti).length + erori.length >= chei.length, true, ce);
  return erori;
}
test('FR-201 fisierul nou da aceleasi rezultate ca factura exemplu', () => { assert.deepEqual(simplu(aceleasiValori(factura(), 'factura')), []); });
test('FR-201 la fel pentru toate modelele gata facute; ce nu se muta e anuntat', () => {
  for (const s of Sabloane.lista()) for (const e of aceleasiValori(deCelule(Sabloane.genereaza(s.exemplu)), s.id)) assert.ok(e.mesaj, s.id);
});
test('FR-201 doar formula ceruta si celulele ei, cu sau fara cifre', () => {
  const m = foaie({ A1: 'Ore', B1: 40, A2: 'Pret', B2: 25, A3: 'Total', B3: '=B1*B2', A4: 'Alt', B4: '=B2+1' });
  const { noduri } = Formule.aduna(m, ['F!B3']);
  assert.deepEqual(simplu(Formule.fisierNou(noduri, 't').foi[0].celule), [['A1', 'Ore'], ['B1', 40], ['A2', 'Pret'], ['B2', 25], ['A3', 'Total'], ['B3', '=B1*B2']]);
  assert.deepEqual(simplu(Formule.fisierNou(noduri, 't', { gol: true }).foi[0].celule), [['A1', 'Ore'], ['A2', 'Pret'], ['A3', 'Total'], ['B3', '=B1*B2']]);
});
test('FR-202 FR-203 in alt fisier: se leaga dupa eticheta, ce lipseste se adauga, ce exista ramane', () => {
  const s = foaie({ A1: 'Ore', B1: 40, A2: 'Pret', B2: 25, A3: 'Total', B3: '=B1*B2', A4: 'Dublu', B4: '=B3*2' });
  const t = foaie({ A1: 'x', C5: 7, B5: 'ORE', A9: 'Total', B9: 1 });
  const p = Formule.pentruFisier(s, ['F!B3', 'F!B4'], t);
  assert.deepEqual(simplu(p.existente), [{ eticheta: 'Total', cheie: 'F!B9' }]);
  scrie(t, p.lista); assert.equal(val(t, 'Formule!B1'), 2); assert.equal(val(t, 'F!B9'), 1);
  const t2 = foaie({ B5: 'Ore', C5: 7 }), p2 = Formule.pentruFisier(s, ['F!B3'], t2);
  assert.deepEqual(simplu([p2.intrari, p2.legate]), [['Pret'], ['Ore']]); scrie(t2, p2.lista); assert.equal(val(t2, 'Formule!B2'), 175);
  const p3 = Formule.pentruFisier(s, ['F!B4'], t2); scrie(t2, p3.lista); assert.equal(val(t2, 'Formule!B3'), 350);
});
test('FR-203 eticheta care se repeta in tinta nu se ghiceste', () => {
  const s = foaie({ A1: 'Ore', B1: 40, A2: 'Dublu', B2: '=B1*2' }), t = foaie({ A1: 'Ore', B1: 1, A2: 'Ore', B2: 2 });
  const p = Formule.pentruFisier(s, ['F!B2'], t);
  assert.equal(p.lista.length, 0); assert.match(p.erori[0].mesaj, /„Ore”/);
});
test('FR-204 formulele legate de pozitie sau de tabele sunt anuntate', () => {
  const m = foaie({ A1: 'a', B1: 1, A2: 'b', B2: 2, A3: 'Cauta', B3: '=VLOOKUP("a",A1:B2,2,FALSE)', A4: 'Dep', B4: '=B3+1', A5: 'Er', B5: '=1/0', A6: 'Bun', B6: '=SUM(B1:B2)', A7: 'Rand', B7: '=ROW()' });
  const { noduri, erori } = Formule.aduna(m, m.formule.map(f => f.cheie));
  assert.deepEqual(simplu(erori.map(e => e.cheie)), ['F!B3', 'F!B4', 'F!B5', 'F!B7']); assert.ok(noduri.some(n => n.id === 'F!B6'));
});
test('FR-205 lista are formula scrisa cu etichete', () => {
  const l = Formule.lista(factura()), t = l.find(x => x.nume === 'TVA');
  assert.equal(t.cuEtichete.replace(/\s/g, ''), '=ROUND([Subtotal]*[CotaTVA],2)'.replace('CotaTVA', t.cuEtichete.match(/\*\s*\[([^\]]+)/)[1].replace(/\s/g, '')));
  assert.equal(t.valoare, 903);
});
test('FR-206 fisier nou din linii', () => {
  const x = Formule.dinText('Ore = 40\nPreț pe oră = 25,5\nSubtotal = Ore * Preț pe oră\nTVA = ROUND(Subtotal * 21%; 2)\nTotal = Subtotal plus TVA\nEUR = Total / 4,97');
  assert.deepEqual(simplu([x.erori, x.note]), [[], []]);
  const v = pe(deCelule(Formule.fisierNou(x.noduri, 't')));
  assert.equal(v.Subtotal, 1020); assert.equal(v.TVA, 214.2); assert.equal(v.Total, 1234.2); assert.ok(Math.abs(v.EUR - 1234.2 / 4.97) < 1e-9);
});
test('FR-206 ce nu e scris pe linii nu e luat drept formula, iar numele necunoscute sunt anuntate', () => {
  assert.equal(Formule.dinText('Factură cu 5 linii și TVA'), null);
  assert.equal(Formule.dinText('Ore = 40\nși un total'), null);
  assert.match(Formule.dinText('Total = Ore * Tarif orar\nOre = 4').erori[0], /„Tarif orar”/);
  assert.match(Formule.dinText('Total = D9 * 2').erori[0], /D9/);
  assert.match(Formule.dinText('A x = 1.234').note[0], /1234/);
});
test('FR-206 liniile pot folosi formulele fisierului deschis', () => {
  const s = foaie({ A1: 'Ore', B1: 40, A2: 'Total', B2: '=B1*3' }), x = Formule.dinText('Rest = Total - 20', s);
  assert.deepEqual(simplu(x.erori), []); assert.equal(pe(deCelule(Formule.fisierNou(x.noduri, 't'))).Rest, 100);
});
