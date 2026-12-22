const test = require('node:test'), assert = require('node:assert/strict');
const { XLSX, Numere } = require('./incarca');
const enc = s => new TextEncoder().encode(s);
const col = (wb, c) => { const ws = wb.Sheets[wb.SheetNames[0]], n = XLSX.utils.decode_range(ws['!ref']).e.r, l = []; for (let r = 1; r <= n; r++) l.push(ws[c + (r + 1)] && ws[c + (r + 1)].v); return l; };

test('FR-001 numere scrise ca text, format romanesc si englezesc', () => {
  for (const [t, v] of [['1.234,56', 1234.56], ['1 234,50', 1234.5], ['1\u00a0234,5', 1234.5], ['1,234.56', 1234.56], ['100,50', 100.5], ['100.50', 100.5],
    ['1.234.567', 1234567], ['-1.234,50', -1234.5], ['(1.234,50)', -1234.5], ['0,125', 0.125], ['0.125', 0.125], ['1234.567', 1234.567], ['12,5%', 0.125], ['401', 401], ['12,', 12], ['1e3', 1000]])
    assert.equal(Numere.numar(t), v, t);
});
test('FR-001 ce nu e numar ramane necunoscut', () => {
  for (const t of ['', ' ', 'abc', '01.12.2026', '2026-12-01', '1.23.456', '1,2,3', '#DIV/0!', '-', '.', ',', '%', 'Infinity', '0x10', '1 2', null, undefined, true])
    assert.equal(Numere.numar(t), null, String(t));
});
test('FR-002 1.234 e ambiguu: nu se ghiceste', () => {
  for (const t of ['1.234', '1,234', '401.001']) { assert.equal(Numere.numar(t), null, t); assert.equal(Numere.citeste(t).ambiguu, true, t); }
});
test('FR-003 CSV romanesc: sumele se citesc corect', () => {
  const wb = Numere.citesteFisier(XLSX, enc('Cont;Valoare\n401;1.234,56\n401;100,50\n401;1.234\n401;-1.234,50\n401;50\n'));
  assert.deepEqual(col(wb, 'B'), [1234.56, 100.5, 1234, -1234.5, 50]);
});
test('FR-003 CSV englezesc: sumele se citesc corect', () => {
  const wb = Numere.citesteFisier(XLSX, enc('Account,Amount\n401,"1,234.56"\n401,100.50\n401,"1,234"\n401,1.234\n'));
  assert.deepEqual(col(wb, 'B'), [1234.56, 100.5, 1234, 1.234]);
});
test('FR-002 CSV: contul 401.001 nu devine 401001, iar o coloana ambigua ramane text', () => {
  const wb = Numere.citesteFisier(XLSX, enc('Cont;Valoare;Alta\n401.001;100,50;1.234\n401.002;20,25;5.678\n'));
  assert.deepEqual(col(wb, 'A'), ['401.001', '401.002']);
  assert.deepEqual(col(wb, 'C'), ['1.234', '5.678']);
});
test('FR-003 CSV: datele si textele raman ca inainte', () => {
  const b = enc('Data;Text;Valoare\n2026-12-01;abc;1,50\n2026-12-02;d,e;2,50\n');
  const wb = Numere.citesteFisier(XLSX, b), vechi = XLSX.read(b, { type: 'array', cellFormula: true, sheetStubs: true });
  assert.deepEqual(col(wb, 'A'), col(vechi, 'A')); assert.deepEqual(col(wb, 'B'), ['abc', 'd,e']); assert.deepEqual(col(wb, 'C'), [1.5, 2.5]);
});
test('FR-003 tabel HTML (exportat ca .xls): sumele se citesc corect', () => {
  const wb = Numere.citesteFisier(XLSX, enc('<html><body><table><tr><td>Cont</td><td>Valoare</td></tr><tr><td>401</td><td>1.234,56</td></tr><tr><td>401</td><td>100,50</td></tr></table></body></html>'));
  assert.deepEqual(col(wb, 'B'), [1234.56, 100.5]);
});
test('FR-003 fisierele scrise de aplicatie se citesc inapoi la fel', () => {
  const ws = XLSX.utils.aoa_to_sheet([['V'], [100.5], [1234.56], [7]]), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'F');
  for (const b of [new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' })), enc('\ufeff' + XLSX.utils.sheet_to_csv(ws)), enc(XLSX.utils.sheet_to_html(ws))])
    assert.deepEqual(col(Numere.citesteFisier(XLSX, b), 'A'), [100.5, 1234.56, 7]);
});
test('FR-010 la tastare, separatorul de mii depinde de limba', () => {
  for (const [t, en, v] of [['1.234', false, 1234], ['4,975', false, 4.975], ['1.23', false, 1.23], ['-1.234', false, -1234], ['1,234', true, 1234], ['4.975', true, 4.975], ['1.234,56', false, 1234.56], ['0.125', false, 0.125]])
    assert.equal(Numere.tastat(t, en).v, v, `${t} ${en ? 'EN' : 'RO'}`);
  assert.equal(Numere.tastat('1.234', false).mii, true); assert.equal(Numere.tastat('4,975', false).mii, false);
});
test('FR-010 o valoare afisata si citita inapoi ramane aceeasi', () => {
  for (const v of [4.975, 1234, 1.234, -0.21, 1234.567, 1e-7, 1.5e-7, 1e21, 0]) for (const en of [false, true]) assert.equal(Numere.tastat(Numere.afisat(v, en), en).v, v, `${v} ${en}`);
  assert.equal(Numere.afisat(4.975, false), '4,975'); assert.equal(Numere.afisat('text 1.5', false), 'text 1.5'); assert.equal(Numere.afisat(null, false), '');
});
