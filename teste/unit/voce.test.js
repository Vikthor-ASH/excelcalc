const test = require('node:test'), assert = require('node:assert/strict');
const { Voce, simplu } = require('./incarca');
const v = (name, lang, local = true) => ({ name, lang, voiceURI: name, localService: local });
const windowsEdge = [
  v('Microsoft David - English (United States)', 'en-US'),
  v('Microsoft Andrei - Romanian (Romania)', 'ro-RO'),
  v('Microsoft Emil Online (Natural) - Romanian (Romania)', 'ro-RO', false),
  v('Microsoft Aria Online (Natural) - English (United States)', 'en-US', false),
];
const doarEngleza = [v('Google US English', 'en-US', false), v('Microsoft David - English (United States)', 'en-US')];

test('FR-501 alege vocea romaneasca naturala, nu pe cea robotica', () => {
  assert.equal(Voce.alege(windowsEdge, 'ro').name, 'Microsoft Emil Online (Natural) - Romanian (Romania)');
  assert.equal(Voce.alege(windowsEdge, 'en').name, 'Microsoft Aria Online (Natural) - English (United States)');
});
test('FR-502 fara voce romaneasca nu citeste romana cu voce englezeasca', () => {
  assert.equal(Voce.alege(doarEngleza, 'ro'), null);
  assert.equal(Voce.alege([], 'ro'), null);
});
test('FR-503 vocea aleasa de om are prioritate, daca e pe limba potrivita', () => {
  assert.equal(Voce.alege(windowsEdge, 'ro', 'Microsoft Andrei - Romanian (Romania)').name, 'Microsoft Andrei - Romanian (Romania)');
  assert.equal(Voce.alege(windowsEdge, 'ro', 'Microsoft David - English (United States)').name, 'Microsoft Emil Online (Natural) - Romanian (Romania)');
});
test('FR-504 textul citit e curatat de formule si impartit pe propozitii', () => {
  assert.deepEqual(simplu(Voce.bucati('Total de plată = 5.203 (=D6+D8). Gata!')), ['Total de plată = 5.203.', 'Gata!']);
  assert.ok(Voce.bucati('a'.repeat(500)).every(b => b.length <= 220));
});
