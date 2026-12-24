const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { Corector, nspell, simplu } = require('./incarca');
const V = path.join(__dirname, '..', '..', 'src', 'vendor');
const dict = l => nspell(fs.readFileSync(path.join(V, `dict-${l}.aff`), 'utf8'), fs.readFileSync(path.join(V, `dict-${l}.dic`), 'utf8'));
const c = Corector.creeaza({ ro: dict('ro'), en: dict('en') });
const gaseste = (text, cuv, o) => simplu(c.verifica(text, o)).find(p => p.cuvant === cuv);

test('AT-601 FR-601 propune diacriticele lipsa', () => {
  const p = gaseste('Total de plata', 'plata');
  assert.ok(p, 'plata e marcat'); assert.equal(p.tip, 'diacritice'); assert.equal(p.sugestii[0], 'plată');
  const q = gaseste('Pret unitar', 'Pret');
  assert.deepEqual([q.tip, q.sugestii, q.sigur], ['diacritice', ['Preț'], true]);
  assert.equal(gaseste('Taxa si TVA', 'si').sugestii[0], 'și');
});
test('AT-602 FR-602 mai multe forme: arata variantele, nu alege', () => {
  const p = gaseste('fata', 'fata');
  assert.equal(p.sigur, false);
  for (const v of ['fată', 'fața', 'fata']) assert.ok(p.sugestii.includes(v), v);
});
test('FR-601 sedila veche devine virgula', () => {
  const p = gaseste('şi aşa', 'şi');
  assert.deepEqual([p.tip, p.sugestii[0], p.sigur], ['cedila', 'și', true]);
});
test('AT-603 FR-603 greseli de scriere in engleza si romana; cuvintele corecte raman', () => {
  assert.equal(gaseste('I recieve it', 'recieve', { limba: 'en' }).sugestii[0], 'receive');
  assert.equal(gaseste('Contabilitte lunară', 'Contabilitte').tip, 'scriere');
  assert.equal(simplu(c.verifica('Suma totală pentru factură și TVA.')).length, 0);
  assert.equal(simplu(c.verifica('The invoice total is ready.', { limba: 'en' })).length, 0);
});
test('FR-603 nu marcheaza formule, celule, acronime, etichete, adrese', () => {
  assert.equal(simplu(c.verifica('=ROUND(D9;2) si SUMIF')).filter(p => p.cuvant !== 'si').length, 0);
  assert.equal(simplu(c.verifica('Total EUR = [Total de plata] / 4,97')).length, 0);
  assert.equal(simplu(c.verifica('vezi https://exemplu.ro/pagina si mail@firma.ro')).filter(p => p.cuvant !== 'si').length, 0);
});
test('SEC-602 aplica doar schimbarile alese, de la coada la cap', () => {
  const t = 'Pret si plata';
  const s = simplu(c.verifica(t)).map(p => ({ start: p.start, end: p.end, inlocuire: p.sugestii[0] }));
  assert.equal(Corector.aplica(t, s), 'Preț și plată');
  assert.equal(Corector.aplica(t, s.slice(0, 1)), 'Preț si plata');
});
test('FR-601 "in" propune "în"; nume proprii necunoscute nu sunt marcate', () => {
  const i = gaseste('scadenta in 30 de zile', 'in'); assert.deepEqual([i.sugestii[0], i.sigur], ['în', true]);
  assert.equal(gaseste('Dedeman Cluj', 'Dedeman'), undefined);
  assert.equal(gaseste('o sa trimit', 'trimit'), undefined);
});
