const test = require('node:test'), assert = require('node:assert/strict');
const { XLSX, HF, Reguli, construiesteModel, RaportHtml, simplu } = require('./incarca');
const grup = (rows, fn = 'suma') => Reguli.grupeaza(['C', 'V'], rows, { grupare: ['C'], agregari: [{ coloana: 'V', functie: fn }] });
const total = o => o.linii.at(-1).celule.at(-1);
const model = () => {
  const ws = { A1: { t: 's', v: 'Pret' }, B1: { t: 'n', v: 100 }, B2: { t: 'n', v: 2 }, B3: { t: 'n', f: 'SUM(B1:B2)', v: 102 }, B4: { t: 'n', f: 'B1/B5', v: 0 }, B5: { t: 'n', v: 0 }, '!ref': 'A1:B5' };
  const m = construiesteModel(XLSX, HF, { SheetNames: ['F'], Sheets: { F: ws } });
  return { m, suma: () => m.hf.getCellValue({ sheet: 0, row: 2, col: 1 }) };
};

test('FR-004 intrare scrisa romaneste intra in calcul', () => {
  const { m, suma } = model();
  for (const [t, v] of [['1.234,56', 1236.56], ['1 234,5', 1236.5], ['1234,56', 1236.56], ['12%', 2.12], ['12,5%', 2.125]]) { m.seteaza('F!B1', t); assert.equal(suma(), v, t); }
});
test('FR-004 intrare necitibila: eroare, iar valoarea dinainte ramane', () => {
  const { m, suma } = model();
  assert.throws(() => m.seteaza('F!B1', 'abc'), /abc/); assert.equal(suma(), 102);
  m.seteaza('F!B1', ''); assert.equal(suma(), 2);
});
test('FR-005 sumele citesc textele clare si spun ce nu au putut citi', () => {
  const o = grup([['a', '1.234,56'], ['a', 100], ['a', '1.234'], ['a', '#DIV/0!'], ['a', null]]);
  assert.equal(total(o), 1334.56);
  assert.deepEqual(simplu(o.probleme), [{ coloana: 'V', convertite: 1, necitite: 2, exemplu: '1.234' }]);
});
test('FR-005 verificarile automate arata valorile lasate pe dinafara', () => {
  const rows = [['a', '1.234'], ['a', 'x'], ['a', 5]], cfg = { reguli: [], grupare: ['C'], agregari: [{ coloana: 'V', functie: 'suma' }] };
  const v = RaportHtml.verificari({ s: { antete: ['C', 'V'], randuri: rows }, res: { antete: ['C', 'V'], randuri: rows, erori: [], pasi: [] }, out: Reguli.grupeaza(['C', 'V'], rows, cfg) }, cfg);
  assert.ok(v.some(x => x.s === 'eroare' && x.t.includes('„V”') && x.t.includes('1.234')), JSON.stringify(v));
});
test('FR-005 totalul de control nu da alarma falsa la texte citite corect', () => {
  const rows = [['a', '100,50'], ['a', 5], ['a', 6]], cfg = { reguli: [], grupare: ['C'], agregari: [{ coloana: 'V', functie: 'suma' }] };
  const v = RaportHtml.verificari({ s: { antete: ['C', 'V'], randuri: rows }, res: { antete: ['C', 'V'], randuri: rows, erori: [], pasi: [] }, out: Reguli.grupeaza(['C', 'V'], rows, cfg) }, cfg);
  assert.ok(!v.some(x => x.s === 'eroare'), JSON.stringify(v));
});
test('FR-006 filtrul pastreaza doar randurile unde formula e adevarata, nu si pe cele cu eroare', () => {
  const r = Reguli.aplica(HF, ['V', 'W'], [[1, 0], [1, 1], [-1, 1]], [{ tip: 'filtru', nume: 'F', formula: '[V]/[W]>0' }]);
  assert.deepEqual(simplu(r.randuri), [[1, 1]]); assert.equal(r.erori.length, 1);
});
test('FR-007 coloane cu acelasi nume: raman separate, cu nume diferite', () => {
  assert.deepEqual(simplu(Reguli.anteteUnice(['Cont', 'Valoare', 'valoare', 'Valoare (2)', 'Valoare'])), ['Cont', 'Valoare', 'valoare (3)', 'Valoare (2)', 'Valoare (4)']);
});
test('NFR-001 minim si maxim pe 200.000 de randuri', () => {
  const rows = Array.from({ length: 200000 }, (_, i) => ['a', i]);
  assert.equal(total(grup(rows, 'min')), 0); assert.equal(total(grup(rows, 'max')), 199999);
});
test('FR-008 exportul pastreaza tipul erorii', () => {
  const o = XLSX.read(model().m.exporta(), { type: 'array' });
  assert.equal(o.Sheets.F.B4.w, '#DIV/0!');
});
test('FR-009 celulele text raman text, in calcul si la export', () => {
  const ws = { A1: { t: 's', v: '0401' }, A2: { t: 's', v: '1.234' }, A3: { t: 's', v: '=abc' }, A4: { t: 's', v: "'x" }, A5: { t: 'n', v: 5 }, B1: { t: 'n', f: 'SUM(A1:A5)', v: 5 }, B2: { t: 'n', f: 'LEFT(A1,2)', v: 0 }, '!ref': 'A1:B5' };
  const m = construiesteModel(XLSX, HF, { SheetNames: ['F'], Sheets: { F: ws } });
  assert.deepEqual(simplu(m.hf.getSheetValues(0).map(r => r[0])), ['0401', '1.234', '=abc', "'x", 5]);
  assert.equal(m.hf.getCellValue({ sheet: 0, row: 0, col: 1 }), 5); // ca in Excel: SUM sare peste text
  assert.equal(m.hf.getCellValue({ sheet: 0, row: 1, col: 1 }), '04');
  const o = XLSX.read(m.exporta(), { type: 'array' }).Sheets.F;
  assert.deepEqual([o.A1.v, o.A2.v, o.A3.v], ['0401', '1.234', '=abc']);
});
