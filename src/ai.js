// Asistentul AI: Anthropic sau OpenAI, cu cheia utilizatorului.
{
const $ = id => document.getElementById(id);
const LS = { get: k => { try { return localStorage.getItem('excelcalc.' + k); } catch { return null; } },
             set: (k, v) => { try { v == null ? localStorage.removeItem('excelcalc.' + k) : localStorage.setItem('excelcalc.' + k, v); } catch {} } };

const IMPLICIT = { anthropic: 'claude-sonnet-5-5', openai: '' };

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

function furnizor() { return $('furnizor').value; }

function incarcaSetari() {
  const f = LS.get('furnizor') || 'anthropic';
  $('furnizor').value = f;
  $('tineMinte').checked = LS.get('tineMinte') === '1';
  $('cheie').value = $('tineMinte').checked ? (LS.get('cheie.' + f) || '') : '';
  populeazaModele(JSON.parse(LS.get('modele.' + f) || '[]'), LS.get('model.' + f) || IMPLICIT[f]);
}

function populeazaModele(lista, ales) {
  const ids = [...new Set([ales, ...lista].filter(Boolean))];
  const sel = $('modelAI');
  sel.innerHTML = '';
  for (const id of ids) { const o = document.createElement('option'); o.value = o.textContent = id; sel.append(o); }
  if (!ids.length) { const o = document.createElement('option'); o.value = ''; o.textContent = 'Apasă „Încarcă lista”'; sel.append(o); }
  sel.value = ales || ids[0] || '';
}

function salveaza() {
  const f = furnizor();
  LS.set('furnizor', f);
  LS.set('model.' + f, $('modelAI').value || null);
  LS.set('tineMinte', $('tineMinte').checked ? '1' : null);
  for (const p of ['anthropic', 'openai']) if (!$('tineMinte').checked) LS.set('cheie.' + p, null);
  if ($('tineMinte').checked) LS.set('cheie.' + f, $('cheie').value.trim() || null);
}

$('furnizor').addEventListener('change', () => {
  const f = furnizor();
  LS.set('furnizor', f);
  $('cheie').value = $('tineMinte').checked ? (LS.get('cheie.' + f) || '') : '';
  populeazaModele(JSON.parse(LS.get('modele.' + f) || '[]'), LS.get('model.' + f) || IMPLICIT[f]);
  $('stareSet').textContent = '';
});
for (const id of ['cheie', 'modelAI', 'tineMinte']) $(id).addEventListener('change', salveaza);

function cere() {
  const cheie = $('cheie').value.trim();
  if (!cheie) throw new Error('Pune cheia API în Setări AI.');
  return cheie;
}

async function apel(url, opt) {
  let r;
  try { r = await fetch(url, opt); }
  catch { throw new Error('Nu m-am putut conecta la furnizor. Verifică internetul.'); }
  const t = await r.text();
  let d; try { d = JSON.parse(t); } catch { d = {}; }
  if (!r.ok) throw new Error((d.error && (d.error.message || d.error.type)) || `Eroare ${r.status}`);
  return d;
}

const antetAnthropic = cheie => ({ 'x-api-key': cheie, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true', 'content-type': 'application/json' });

$('listaModele').addEventListener('click', async () => {
  $('stareSet').textContent = 'Caut modelele disponibile…';
  try {
    const cheie = cere(), f = furnizor();
    let ids;
    if (f === 'anthropic') {
      const d = await apel('https://api.anthropic.com/v1/models?limit=100', { headers: antetAnthropic(cheie) });
      ids = d.data.map(m => m.id);
    } else {
      const d = await apel('https://api.openai.com/v1/models', { headers: { Authorization: 'Bearer ' + cheie } });
      ids = d.data.map(m => m.id).filter(id => /^(gpt|o\d)/.test(id) && !/(audio|realtime|image|tts|transcribe|search|embedding|instruct)/.test(id)).sort().reverse();
    }
    LS.set('modele.' + f, JSON.stringify(ids));
    const ales = ids.includes($('modelAI').value) ? $('modelAI').value : ids[0];
    populeazaModele(ids, ales);
    salveaza();
    $('stareSet').textContent = `Cheia merge. ${ids.length} modele disponibile.`;
  } catch (e) { $('stareSet').textContent = e.message; }
});

async function intreabaAI(sistem0, mesaj, maxTok) {
  const sistem = sistem0 + (typeof I18n !== 'undefined' && I18n.limba() === 'en' ? '\nWrite every human-readable text (names, labels, explanations, comments, answers) in English.' : '');
  const cheie = cere(), f = furnizor(), model = $('modelAI').value;
  if (!model) throw new Error('Alege un model în Setări AI (apasă „Încarcă lista”).');
  if (f === 'anthropic') {
    const d = await apel('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: antetAnthropic(cheie),
      body: JSON.stringify({ model, max_tokens: maxTok, system: sistem, messages: [{ role: 'user', content: mesaj }] })
    });
    return d.content.filter(c => c.type === 'text').map(c => c.text).join('');
  }
  const d = await apel('https://api.openai.com/v1/responses', {
    method: 'POST', headers: { Authorization: 'Bearer ' + cheie, 'content-type': 'application/json' },
    body: JSON.stringify({ model, instructions: sistem, input: mesaj, max_output_tokens: maxTok })
  });
  return (d.output || []).filter(o => o.type === 'message').flatMap(o => o.content || [])
    .filter(c => c.type === 'output_text').map(c => c.text).join('');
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
  $('genereaza').disabled = true; $('notaModel').textContent = '';
  $('stareGen').textContent = 'AI-ul construiește modelul… durează de obicei 20–60 de secunde.';
  try {
    const t = await intreabaAI(SYS_MODEL, cerere, 16000);
    const j = extrageJSON(t);
    const wb = construiesteWorkbook(j);
    const nume = (j.titlu ? String(j.titlu) : 'model-ai').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-') + '.xlsx';
    window.ExcelCalc.incarca(wb, nume);
    try { window.Istoric?.adauga({ nume, actiune: 'Generat AI', bytes: new Uint8Array(window.ExcelCalc.model().exporta()) }); } catch {}
    location.hash = 'calcul';
    $('notaModel').textContent = (j.titlu ? j.titlu + '\n\n' : '') + (j.nota || '');
    $('stareGen').textContent = 'Gata. Modelul e deschis la Calcul. Verifică-l la Formule înainte să te bazezi pe el.';
  } catch (e) { $('stareGen').textContent = e.message; }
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
    $('raspuns').textContent = await intreabaAI(SYS_Q, `Modelul:\n${ctx}\n\nÎntrebarea: ${q}`, 4000);
    $('stareQ').textContent = '';
  } catch (e) { $('stareQ').textContent = e.message; }
  finally { $('intreaba').disabled = false; }
});

window.AI = { disponibil: () => !!$('cheie').value.trim() && !!$('modelAI').value, motiv: () => 'Pune cheia API și alege modelul în Asistent AI → Setări AI.', intreaba: async (s, m, json) => { const t = await intreabaAI(s, m, json ? 8000 : 3000); return json ? extrageJSON(t) : t; } };
$('sugestii').innerHTML = SUGESTII.map((s, i) => `<button data-i="${i}">${s[0]}</button>`).join('');
$('sugestii').addEventListener('click', e => { const b = e.target.closest('button'); if (b) $('cerere').value = SUGESTII[b.dataset.i][1]; });

incarcaSetari();
}
