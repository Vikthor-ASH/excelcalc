// Asistentul AI al paginii: Claude prin contul de claude.ai al celui care o deschide.
{
const $ = id => document.getElementById(id);
const SUGESTII = [
  ['Balanță de verificare', 'Balanță de verificare pentru 8 conturi din planul de conturi românesc (ex. 1012, 401, 411, 4423, 4426, 4427, 5121, 707), cu solduri inițiale debit/credit, rulaje debit/credit și solduri finale debit/credit calculate, plus totaluri și o celulă care verifică egalitatea totalurilor.'],
  ['Impozit PFA, sistem real', 'Calcul anual pentru un PFA în sistem real: venituri brute, cheltuieli deductibile, venit net, CAS, CASS și impozit pe venit, fiecare cotă și plafon ca intrare separată, și venitul rămas după taxe.'],
  ['Factură cu TVA', 'Factură cu 5 linii (produs, cantitate, preț unitar fără TVA), valoare pe linie, subtotal, cotă TVA ca intrare, TVA, total de plată.'],
  ['Amortizare liniară', 'Plan de amortizare liniară pentru un mijloc fix: valoare de intrare, durată în luni, data punerii în funcțiune; amortizarea lunară și valoarea rămasă pe 12 luni.'],
  ['Buget lunar', 'Buget lunar pe 12 luni cu venituri și 6 categorii de cheltuieli, totaluri lunare, sold lunar și sold cumulat.']
];

const SYS_MODEL = `Ești un asistent de contabilitate pentru România care construiește modele de calcul ca foi Excel.
Răspunde DOAR cu un obiect JSON valid, fără text în afara lui și fără blocuri de cod, de forma:
{"titlu":"...","nota":"ipotezele, cotele folosite și ce trebuie verificat","foi":[{"nume":"Balanta","celule":[["A1","Cont"],["B3",1000],["D3","=B3-C3"]]}],"nume":[{"nume":"CotaTVA","ref":"Factura!$B$10"}]}
Reguli:
- Formulele încep cu "=", folosesc numele englezești ale funcțiilor Excel (SUM, IF, ROUND, SUMIF...) și virgula ca separator de argumente.
- Numerele sunt valori JSON (punct zecimal), nu texte. Procentele ca zecimale (0.19).
- Numele foilor: fără spații și fără diacritice. Referințele între foi: Foaie!A1.
- Pune o etichetă text în stânga fiecărei valori sau un antet deasupra coloanelor unui tabel.
- Intrările sunt numere cu date exemplu realiste; tot ce se calculează este formulă.
- Dă nume definite (fără spații, fără diacritice) intrărilor și rezultatelor importante.
- Fără INDIRECT, OFFSET, macro-uri, array-uri dinamice sau legături externe. Maximum 400 de celule.
- Cotele și plafoanele fiscale sunt intrări separate, iar în "nota" spui că trebuie verificate cu contabilul, pentru că se schimbă.`;

const SYS_Q = `Ești un asistent de contabilitate pentru România. Răspunzi în română, concis și concret.
Primești modelul de calcul deschis de utilizator (intrări, rezultate și formule, cu valorile curente).
Bazează-te pe cifrele din model. Dacă o cifră sau o regulă nu e în model, spune asta în loc să o inventezi.
Pentru cote și reguli fiscale, amintește că trebuie verificate cu contabilul.`;


let sample = null;
const MESAJ = {
  not_granted: 'Nu ai permis paginii să folosească Claude. Reîncarcă pagina dacă vrei să încerci din nou.',
  sampling_disabled: 'Claude nu e disponibil pentru acest cont.',
  rate_limited: 'Ai atins limita de folosire. Încearcă din nou peste puțin timp.',
  session_expired: 'Sesiunea a expirat. Autentifică-te din nou în Claude.',
  refused: 'Claude a refuzat cererea. Reformulează-o.',
  invalid_json: 'Răspunsul nu a fost un model valid. Încearcă din nou sau cere un model mai mic.',
  prompt_too_large: 'Modelul e prea mare ca să fie trimis întreg. Încarcă un fișier mai mic.',
  cancelled: ''
};
const eroare = e => (e && MESAJ[e.code] !== undefined) ? MESAJ[e.code] : (e && e.message) || 'A apărut o eroare. Încearcă din nou.';
const nivel = () => $('nivel').value;

async function intreabaAI(sistem0, mesaj, json, onText) {
  const sistem = sistem0 + (typeof I18n !== 'undefined' && I18n.limba() === 'en' ? '\nWrite every human-readable text (names, labels, explanations, comments, answers) in English.' : '');
  if (!sample) throw { code: 'x', message: 'Asistentul AI merge doar când pagina e deschisă în Claude (claude.ai sau aplicația Claude).' };
  const input = sistem + '\n\n' + mesaj;
  if (json) return sample.json(input, { modelTier: nivel(), cache: false, onText });
  return (await sample(input, { modelTier: nivel(), cache: false, onText })).text;
}

function extrageJSON(t) {
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('AI-ul nu a răspuns cu un model valid. Încearcă din nou.');
  return JSON.parse(t.slice(a, b + 1));
}

function construiesteWorkbook(j) {
  const wb = XLSX.utils.book_new();
  const curat = n => String(n || 'Foaie').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]/g, '').slice(0, 31) || 'Foaie';
  for (const foaie of j.foi || []) {
    const ws = {}; let maxR = 0, maxC = 0;
    for (const [adr, val] of foaie.celule || []) {
      let a; try { a = XLSX.utils.decode_cell(String(adr).toUpperCase()); } catch { continue; }
      if (a.r < 0 || a.c < 0) continue;
      maxR = Math.max(maxR, a.r); maxC = Math.max(maxC, a.c);
      const k = XLSX.utils.encode_cell(a);
      if (typeof val === 'string' && val.startsWith('=')) ws[k] = { t: 'n', v: 0, f: val.slice(1) };
      else if (typeof val === 'number') ws[k] = { t: 'n', v: val };
      else if (typeof val === 'boolean') ws[k] = { t: 'b', v: val };
      else if (val != null && val !== '') ws[k] = { t: 's', v: String(val) };
    }
    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } });
    XLSX.utils.book_append_sheet(wb, ws, curat(foaie.nume));
  }
  if (!wb.SheetNames.length) throw new Error('Modelul primit nu are nicio foaie.');
  wb.Workbook = { Names: (j.nume || []).filter(n => n && n.nume && n.ref).map(n => ({ Name: curat(n.nume), Ref: String(n.ref) })) };
  return XLSX.read(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }), { type: 'array', cellFormula: true, sheetStubs: true });
}

$('genereaza').addEventListener('click', async () => {
  const cerere = $('cerere').value.trim();
  if (!cerere) { $('stareGen').textContent = 'Scrie ce model vrei.'; return; }
  $('notaModel').textContent = '';
  const linii = FormuleUI.dinLinii(cerere), sursa = FormuleUI.sursa();
  if (linii?.gata) { $('stareGen').textContent = linii.gata; return; }
  if (!sample && (linii || sursa)) { $('stareGen').textContent = linii ? linii.erori : FormuleUI.faraAI(); return; }
  $('genereaza').disabled = true;
  $('stareGen').textContent = 'AI-ul construiește modelul… durează de obicei 20–60 de secunde.';
  try {
    const j = await intreabaAI(SYS_MODEL, 'Cererea utilizatorului:\n' + FormuleUI.pentruAI(cerere), true,
      ({ text }) => { $('stareGen').textContent = `AI-ul scrie modelul… ${Math.round(text.length / 100) / 10} mii de caractere`; });
    const wb = construiesteWorkbook(j);
    const nume = (j.titlu ? String(j.titlu) : 'model-ai').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-') + '.xlsx';
    window.ExcelCalc.incarca(wb, nume);
    try { window.Istoric?.adauga({ nume, actiune: 'Generat AI', bytes: new Uint8Array(window.ExcelCalc.model().exporta()) }); } catch {}
    location.hash = 'calcul';
    $('notaModel').textContent = (j.titlu ? j.titlu + '\n\n' : '') + (j.nota || '');
    $('stareGen').textContent = 'Gata. Modelul e deschis la Calcul. Verifică-l la Formule înainte să te bazezi pe el.';
  } catch (e) {
    const x = !sursa && typeof Sabloane !== 'undefined' ? Sabloane.genereaza(cerere) : null;
    if (x) { deschideSablon(x); $('stareGen').textContent = `AI-ul nu a reușit (${eroare(e)}). Am deschis în schimb modelul gata făcut „${x.titlu}”.`; }
    else $('stareGen').textContent = eroare(e);
  }
  finally { $('genereaza').disabled = false; }
});

$('intreaba').addEventListener('click', async () => {
  const q = $('intrebare').value.trim();
  const m = window.ExcelCalc.model();
  if (!q) { $('stareQ').textContent = 'Scrie întrebarea.'; return; }
  if (!m) { $('stareQ').textContent = 'Încarcă întâi un Excel sau generează un model.'; return; }
  $('intreaba').disabled = true; $('raspuns').textContent = ''; $('stareQ').textContent = 'Se gândește…';
  try {
    const scurt = o => ({ celula: o.cheie, nume: o.nume || undefined, eticheta: o.eticheta || undefined, formula: o.formula || undefined, valoare: o.valoare, eroare: o.eroare || undefined });
    const ctx = JSON.stringify({ intrari: m.intrari().map(scurt), rezultate: m.iesiri().map(scurt), formule: m.formuleCurente().slice(0, 500).map(scurt) });
    $('raspuns').textContent = await intreabaAI(SYS_Q, `Modelul:\n${ctx}\n\nÎntrebarea: ${q}`, false,
      ({ text }) => { $('stareQ').textContent = ''; $('raspuns').textContent = text; });
    $('stareQ').textContent = '';
  } catch (e) { if (e && e.text) $('raspuns').textContent = e.text; $('stareQ').textContent = eroare(e); }
  finally { $('intreaba').disabled = false; }
});

window.AI = { deschide: (j, a) => deschideSablon(j, a), disponibil: () => !!sample, motiv: () => 'Asistentul AI merge doar când pagina e deschisă în Claude.', intreaba: (s, m, json) => intreabaAI(s, m, json) };
// modele gata facute: instant, fara AI (acelasi generator ca pe site)
function deschideSablon(x, actiune = 'Încărcat') {
  const wb = construiesteWorkbook(x);
  const nume = String(x.titlu).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-') + '.xlsx';
  window.ExcelCalc.incarca(wb, nume);
  try { window.Istoric?.adauga({ nume, actiune, bytes: new Uint8Array(window.ExcelCalc.model().exporta()) }); } catch {}
  location.hash = 'calcul';
  $('notaModel').textContent = actiune === 'Creat' ? '' : x.titlu + '\n\n' + (x.nota || '');
}
function deseneazaSugestii() {
  $('sugestii').innerHTML = typeof Sabloane === 'undefined' ? SUGESTII.map((s, i) => `<button data-i="${i}">${s[0]}</button>`).join('')
    : Sabloane.lista().map(x => `<button data-s="${x.id}" title="${x.exemplu.replace(/"/g, '&quot;')}">${x.titlu}</button>`).join('');
}
deseneazaSugestii();
addEventListener('excelcalc:limba', deseneazaSugestii);
$('sugestii').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.s) { const x = Sabloane.lista().find(y => y.id === b.dataset.s); $('cerere').value = x.exemplu; deschideSablon(Sabloane.genereaza(x.exemplu)); $('stareGen').textContent = 'Gata: model gata făcut, deschis la Calcul.'; }
  else $('cerere').value = SUGESTII[b.dataset.i][1];
});
try { const n = localStorage.getItem('excelcalc.nivel'); if (n) $('nivel').value = n; } catch {}
$('nivel').addEventListener('change', () => { try { localStorage.setItem('excelcalc.nivel', nivel()); } catch {} });

(async () => {
  try { sample = await window.claude?.use?.('sample'); } catch { sample = null; }
  $('stareSet').textContent = sample ? 'Gata de folosire.' : 'Asistentul AI nu e disponibil aici. Deschide pagina în Claude (claude.ai sau aplicația Claude).';
})();
}
