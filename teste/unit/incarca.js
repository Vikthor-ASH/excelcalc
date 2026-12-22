// Incarca sursele din src/ ca in pagina (acelasi fel de variabile globale), fara browser.
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', '..', 'src');
const XLSX = require(path.join(SRC, 'lib', 'xlsx.full.min.js'));
const ctx = { console, setTimeout, clearTimeout, setInterval, clearInterval, TextEncoder, TextDecoder, performance, Intl };
ctx.window = ctx.self = ctx.globalThis = ctx;
vm.createContext(ctx);
const expune = { 'numere.js': 'Numere', 'reguli.js': 'Reguli', 'core.js': 'construiesteModel', 'raport-html.js': 'RaportHtml', 'asistent.js': 'Asistent', 'sabloane.js': 'Sabloane', 'formule.js': 'Formule', 'voce.js': 'Voce', 'corector.js': 'Corector', 'sugestii.js': 'Sugestii' };
for (const f of ['lib/hyperformula.full.min.js', 'hf-round.js', 'numere.js', 'reguli.js', 'core.js', 'raport-html.js', 'asistent.js', 'sabloane.js', 'formule.js', 'voce.js', 'vendor/nspell.js', 'corector.js', 'sugestii.js']) {
  const p = path.join(SRC, f);
  if (!fs.existsSync(p)) continue;
  vm.runInContext(fs.readFileSync(p, 'utf8') + (expune[f] ? `\n;window.${expune[f]} = ${expune[f]};` : ''), ctx, { filename: f });
}
const HF = ctx.HyperFormula.HyperFormula ? ctx.HyperFormula : { HyperFormula: ctx.HyperFormula };
// obiectele din vm au alt prototip; JSON le face comparabile cu deepEqual
const simplu = x => JSON.parse(JSON.stringify(x));
module.exports = { XLSX, HF, simplu, Numere: ctx.Numere, Reguli: ctx.Reguli, construiesteModel: ctx.construiesteModel, RaportHtml: ctx.RaportHtml, Asistent: ctx.Asistent, Sabloane: ctx.Sabloane, Formule: ctx.Formule, Voce: ctx.Voce, Corector: ctx.Corector, nspell: ctx.nspell, Sugestii: ctx.Sugestii };
