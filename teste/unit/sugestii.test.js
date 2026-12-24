const test = require('node:test'), assert = require('node:assert/strict');
const { Sugestii, simplu } = require('./incarca');
test('AT-605 FR-609 =SU arata SUM, SUMIF, SUMPRODUCT, cu explicatii', () => {
  const l = simplu(Sugestii.functii('su')).map(f => f.text);
  for (const f of ['SUM', 'SUMIF', 'SUMPRODUCT']) assert.ok(l.includes(f), f);
  assert.equal(l[0], 'SUM');
  assert.match(simplu(Sugestii.functii('SUMIF'))[0].detalii, /condiți/);
  assert.match(simplu(Sugestii.functii('SUMIF', true))[0].detalii, /condition/);
});
test('AT-605 FR-609 [Tot arata etichetele din fisier, inclusiv fara diacritice', () => {
  const m = [{ eticheta: 'Total de plată', cheie: 'Factura!D9', valoare: 5203 }, { eticheta: 'TVA', cheie: 'Factura!D8' }, { eticheta: 'Rest de plată', cheie: 'Sumar!B2' }];
  assert.deepEqual(simplu(Sugestii.etichete(m, 'Tot')).map(e => e.insereaza), ['[Total de plată]']);
  assert.deepEqual(simplu(Sugestii.etichete(m, 'plata')).map(e => e.text), ['Total de plată', 'Rest de plată']);
});
test('FR-610 prompturi pe campuri; cele salvate primele; fara cote fiscale presupuse', () => {
  const l = simplu(Sugestii.prompturi('cerere', false, '', [{ camp: 'cerere', text: 'al meu' }, { camp: 'alt', text: 'x' }]));
  assert.equal(l[0].text, 'al meu'); assert.ok(!l.some(p => p.text === 'x'));
  for (const c of Sugestii.CAMPURI) for (const en of [false, true]) for (const p of simplu(Sugestii.prompturi(c, en, 'Total'))) assert.doesNotMatch(p.text, /TVA \d|VAT \d|\d+ ?% TVA/i, p.text);
  assert.ok(simplu(Sugestii.prompturi('axText', false, 'Total de plată')).some(p => p.text.includes('[Total de plată]')));
});
