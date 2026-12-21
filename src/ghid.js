// Ghid: cazuri de folosire cu pictograme + fisiere exemplu de descarcat sau de incercat direct.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = {
  upload: '<path d="M12 15V4m0 0L8 8m4-4 4 4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  down: '<path d="M12 4v11m0 0-4-4m4 4 4-4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M16 15v2"/>',
  fx: '<path d="M14 4h-2a3 3 0 0 0-3 3v13M6 10h7"/><path d="M15 13l5 6M20 13l-5 6"/>',
  rules: '<path d="M4 6h10M4 12h16M4 18h7"/><circle cx="18" cy="6" r="2"/><circle cx="15" cy="18" r="2"/>',
  filter: '<path d="M4 5h16l-6 7v6l-4 2v-8z"/>',
  group: '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 17.5h7"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  files: '<path d="M8 3h7l4 4v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M15 3v4h4M4 7v12a2 2 0 0 0 2 2h9"/>',
  merge: '<path d="M6 4v5a5 5 0 0 0 5 5h7M18 4v5"/><path d="M15 11l3 3-3 3"/>',
  conv: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  tag: '<path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  spark: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  excel: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8l8 8M16 8l-8 8"/>'
};
const EN = () => typeof I18n !== 'undefined' && I18n.limba() === 'en';
const ic = (n, c = 'ic') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

// ---------- fisiere exemplu ----------
const F = f => ({ t: 'n', v: 0, f });
const xlsx = wb => new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
const reciteste = wb => XLSX.read(xlsx(wb), { type: 'array', cellFormula: true, sheetStubs: true });
function exFactura() {
  const en = EN(), wb = XLSX.utils.book_new();
  const [sh1, sh2] = en ? ['Invoice', 'Summary'] : ['Factura', 'Sumar'];
  const L = en ? ['Item', 'Quantity', 'Unit price', 'Amount', 'Consulting', 'License', 'Support', 'Subtotal', 'VAT rate', 'VAT', 'Total due', 'Down payment 30%', 'Balance due', 'Down payment rate']
    : ['Produs', 'Cantitate', 'Pret unitar', 'Valoare', 'Consultanta', 'Licenta', 'Suport', 'Subtotal', 'Cota TVA', 'TVA', 'Total de plata', 'Avans 30%', 'Rest de plata', 'Procent avans'];
  const N = en ? ['VatRate', 'VAT', 'TotalDue'] : ['CotaTVA', 'TVA', 'TotalPlata'];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    L.slice(0, 4),
    [L[4], 10, 250, F('B2*C2')], [L[5], 1, 1200, F('B3*C3')], [L[6], 4, 150, F('B4*C4')], [],
    [L[7], null, null, F('SUM(D2:D4)')], [L[8], null, null, 0.21],
    [L[9], null, null, F(`ROUND(D6*${N[0]},2)`)], [L[10], null, null, F('D6+D8')]]), sh1);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    [L[11], F(`ROUND(${sh1}!D9*B3,2)`)], [L[12], F(`${sh1}!D9-B1`)], [L[13], 0.3]]), sh2);
  wb.Workbook = { Names: [{ Name: N[0], Ref: sh1 + '!$D$7' }, { Name: N[1], Ref: sh1 + '!$D$8' }, { Name: N[2], Ref: sh1 + '!$D$9' }] };
  return wb;
}
function exJurnal(luna, sem) {
  const en = EN();
  const parteneri = en ? ['Alpha Clients Ltd', 'Beta Corp', 'OMV Petrom', 'Digi', 'Dedeman', 'Gamma Clients Ltd'] : ['Client Alfa SRL', 'Client Beta SA', 'OMV Petrom', 'Digi', 'Dedeman', 'Client Gama SRL'];
  const D = en ? ['Services sold', 'Fuel', 'Internet and phone', 'Materials', 'Entertainment'] : ['Vanzare servicii', 'Combustibil', 'Internet si telefonie', 'Materiale', 'Protocol'];
  const conturi = [['707', D[0], 0], ['6022', D[1], 2], ['707', D[0], 1], ['626', D[2], 3], ['6028', D[3], 4], ['707', D[0], 5], ['623', D[4], 4]];
  const rows = [en ? ['Date', 'Account', 'Description', 'Partner', 'Amount'] : ['Data', 'Cont', 'Descriere', 'Partener', 'Valoare']];
  for (let i = 0; i < 10; i++) {
    const [cont, desc, p] = conturi[(i + sem) % conturi.length];
    const val = cont === '707' ? 2000 + ((i * 731 + sem * 97) % 4000) : 50 + ((i * 173 + sem * 41) % 900);
    rows.push([`${luna}-${String(2 + i * 3).padStart(2, '0')}`, cont, desc, parteneri[p], val]);
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), en ? 'Journal' : 'Jurnal');
  return wb;
}
function exReguliEn() {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    ['Type', 'Name', 'Formula'],
    ['Calc', 'Month', 'LEFT([Date],7)'],
    ['Calc', 'Kind', 'IF(LEFT([Account],1)="7","Revenue",IF(LEFT([Account],1)="6","Expense","Other"))'],
    ['Calc', 'VAT', 'ROUND([Amount]*0.21,2)'],
    ['Calc', 'Total with VAT', '[Amount]+[VAT]'],
    ['Calc', 'Share of total', 'ROUND([Amount]/SUM({Amount})*100,2)'],
    ['Filter', 'No zero amounts', '[Amount]<>0'],
    [],
    ['Title', 'Revenue and expenses by month'],
    ['Group by', 'Month', 'Kind'],
    ['Totals', 'Sum Amount', 'Sum VAT', 'Count Amount'],
    ['Sort', 'Month', 'asc'],
    ['Top', '']
  ]), 'Rules');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    ['How to fill in the Rules sheet'], [],
    ['Column A', 'Meaning'],
    ['Calc', 'A new column, calculated on every row. Name in column B, formula in column C.'],
    ['Filter', 'Keeps only the rows where the formula in column C is true.'],
    ['Title', 'The report title.'],
    ['Group by', 'One or two columns to group by (B and C).'],
    ['Totals', 'Sum / Count / Average / Min / Max + the column name, e.g. “Sum Amount”, one per cell.'],
    ['Sort', 'The column or total to sort by, then asc or desc.'],
    ['Top', 'A number, if you only want the first N groups.'], [],
    ['Formulas', '[Column] = the value on the current row; {Column} = the whole column; Excel functions in English (SUM, IF, ROUND, LEFT...).'],
    ['Order', 'Rules are applied top to bottom; a rule can use the columns calculated above it.']
  ]), 'Help');
  return wb;
}
function exReguli() {
  if (EN()) return exReguliEn();
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    ['Tip', 'Nume', 'Formula'],
    ['Calcul', 'Luna', 'LEFT([Data],7)'],
    ['Calcul', 'Tip', 'IF(LEFT([Cont],1)="7","Venit",IF(LEFT([Cont],1)="6","Cheltuială","Altele"))'],
    ['Calcul', 'TVA', 'ROUND([Valoare]*0.21,2)'],
    ['Calcul', 'Total cu TVA', '[Valoare]+[TVA]'],
    ['Calcul', 'Pondere din total', 'ROUND([Valoare]/SUM({Valoare})*100,2)'],
    ['Filtru', 'Fără sume zero', '[Valoare]<>0'],
    [],
    ['Titlu', 'Venituri și cheltuieli pe luni'],
    ['Grupare', 'Luna', 'Tip'],
    ['Totaluri', 'Suma Valoare', 'Suma TVA', 'Număr Valoare'],
    ['Sortare', 'Luna', 'asc'],
    ['Doar primele', '']
  ]), 'Reguli');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    ['Cum completezi foaia Reguli'], [],
    ['Coloana A', 'Ce înseamnă'],
    ['Calcul', 'O coloană nouă, calculată pe fiecare rând. Numele din coloana B, formula din coloana C.'],
    ['Filtru', 'Păstrează doar rândurile unde formula din coloana C e adevărată.'],
    ['Titlu', 'Titlul raportului.'],
    ['Grupare', 'Una sau două coloane după care se grupează (B și C).'],
    ['Totaluri', 'Suma / Număr / Media / Minim / Maxim + numele coloanei, ex. „Suma Valoare”, câte unul pe celulă.'],
    ['Sortare', 'Coloana sau totalul după care sortezi, apoi asc sau desc.'],
    ['Doar primele', 'Un număr, dacă vrei doar primele N grupuri.'], [],
    ['Formule', '[Coloana] = valoarea de pe rândul curent; {Coloana} = toată coloana; funcțiile Excel în engleză (SUM, IF, ROUND, LEFT...).'],
    ['Ordine', 'Regulile se aplică de sus în jos; o regulă poate folosi coloanele calculate mai sus.']
  ]), 'Ajutor');
  return wb;
}
const EXEMPLE_RO = {
  factura: { nume: 'factura-exemplu.xlsx', descr: 'Factură cu formule: valori pe linii, TVA, total, avans', en: 'Invoice with formulas: line amounts, VAT, total, down payment', fa: exFactura },
  noiembrie: { nume: 'jurnal-noiembrie.xlsx', descr: 'Jurnal de date, 10 înregistrări, noiembrie', en: 'Data journal, 10 records, November', fa: () => exJurnal('2026-11', 1) },
  decembrie: { nume: 'jurnal-decembrie.xlsx', descr: 'Jurnal de date, 10 înregistrări, decembrie', en: 'Data journal, 10 records, December', fa: () => exJurnal('2026-12', 4) },
  reguli: { nume: 'reguli-exemplu.xlsx', descr: 'Reguli de calcul și raport scrise în Excel, gata de încărcat', en: 'Calculation and report rules written in Excel, ready to load', fa: exReguli }
};
const NUME_EN = { factura: 'invoice-example.xlsx', noiembrie: 'journal-november.xlsx', decembrie: 'journal-december.xlsx', reguli: 'rules-example.xlsx' };
const EXEMPLE = new Proxy(EXEMPLE_RO, { get: (o, k) => o[k] && EN() ? { ...o[k], nume: NUME_EN[k], descr: o[k].en } : o[k] });
window.Ghid = {
  deschide: k => deschide(k),
  // fisierele exemplu, ca bytes, in limba ceruta (pentru build si pentru descarcare)
  exemple(limba) {
    const inainte = I18n.limba(), sw = limba && limba !== inainte;
    if (sw) I18n.seteaza(limba);
    try { return Object.keys(EXEMPLE_RO).map(k => ({ nume: EXEMPLE[k].nume, bytes: Array.from(xlsx(EXEMPLE[k].fa())) })); }
    finally { if (sw) I18n.seteaza(inainte); }
  }
};

async function descarcaEx(k) {
  const e = EXEMPLE[k];
  try { await window.ExcelCalc.descarca(e.nume, xlsx(e.fa()), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); stare(`Descărcat: ${e.nume}`); }
  catch (err) { stare(err.message || 'Descărcarea nu a reușit.'); }
}
const deschide = k => window.ExcelCalc.incarca(reciteste(EXEMPLE[k].fa()), EXEMPLE[k].nume);
const stare = t => { $('gStare').textContent = t; };

const INCEARCA = {
  calcul() { deschide('factura'); location.hash = 'calcul'; },
  formula() {
    deschide('factura'); location.hash = 'calcul';
    setTimeout(() => { $('detFormule').open = true; $('axText').value = EN() ? 'Total EUR = Total due / 4.97' : 'Total EUR = Total de plata / 4,97'; $('axCalc').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('axBtn').click(); }, 120);
  },
  raport() { deschide('noiembrie'); window.Rapoarte.aplicaSet(window.Rapoarte.reguliDinExcel(xlsx(exReguli()))); window.Rapoarte.combina(false); location.hash = 'rapoarte'; },
  combina() { deschide('noiembrie'); deschide('decembrie'); window.Rapoarte.aplicaSet(window.Rapoarte.reguliDinExcel(xlsx(exReguli()))); window.Rapoarte.combina(true, [EXEMPLE.noiembrie.nume, EXEMPLE.decembrie.nume]); location.hash = 'rapoarte'; },
  reguli() { deschide('noiembrie'); window.Rapoarte.aplicaSet(window.Rapoarte.reguliDinExcel(xlsx(exReguli()))); location.hash = 'rapoarte'; },
  convert() { deschide('factura'); location.hash = 'fisiere'; setTimeout(() => { $('convSursa').value = 'deschis'; $('convSursa').dispatchEvent(new Event('change')); }, 50); },
  istoric() { location.hash = 'fisiere'; },
  ai() { location.hash = 'ai'; }
};

const CAZURI = [
  { id: 'calcul', icon: 'calc', titlu: 'Am un Excel cu formule și vreau să schimb cifrele', cand: 'Facturi, oferte, calcule de impozit, orice foaie unde câteva cifre dau un rezultat.',
    pasi: [['upload', 'Apasă <b>Încarcă Excel</b> sus sau trage fișierul pe pagină.'], ['edit', 'La <b>Calcul</b>, schimbă cifrele din <b>Intrări</b>.'], ['check', 'Rezultatele se recalculează pe loc, cu diferența față de valorile inițiale.'], ['down', 'Apasă <b>Descarcă Excel recalculat</b>.']], ex: ['factura'] },
  { id: 'formula', icon: 'fx', titlu: 'Vreau să adaug sau să modific o formulă', cand: 'Lipsește un calcul, o cotă s-a schimbat sau vrei un rezultat în plus.',
    pasi: [['upload', 'Încarcă fișierul.'], ['spark', 'La <b>Calcul → Formule</b>, scrie la <b>Spune ce vrei</b>, de exemplu „Total EUR = Total de plata / 4,97”, sau lipește o formulă din Excel (merge și cu „;”).'], ['check', 'Apasă <b>Propune</b>: vezi celula, formula și rezultatul. Apoi <b>Aplică</b>.'], ['fx', 'Sau apasă <b>Editează</b> pe o formulă existentă și modific-o direct.'], ['down', 'Descarcă fișierul. Formula nouă e în el.']], ex: ['factura'] },
  { id: 'raport', icon: 'chart', titlu: 'Am un tabel cu date și vreau un raport', cand: 'Jurnale, extrase, liste de facturi, vânzări: un rând pe fiecare înregistrare.',
    pasi: [['upload', 'Încarcă tabelul.'], ['spark', 'La <b>Rapoarte</b>, scrie la <b>Spune ce vrei</b>, câte o cerere pe rând („luna din Data”, „TVA 21% pentru Valoare”, „doar rândurile unde Valoare > 1000”) și apasă <b>Propune</b> → <b>Adaugă selectate</b>.'], ['group', 'La <b>Organizare</b>, alege gruparea și totalurile.'], ['chart', 'Apasă <b>Generează raportul</b>.'], ['down', 'Descarcă raportul ca <b>Excel</b> sau <b>HTML</b> (pentru PDF).']], ex: ['noiembrie'] },
  { id: 'combina', icon: 'merge', titlu: 'Am mai multe fișiere, de exemplu unul pe lună', cand: 'Vrei un singur raport din toate, sau câte un raport pentru fiecare.',
    pasi: [['files', 'Încarcă toate fișierele odată (selectează-le cu Ctrl sau Shift).'], ['merge', 'La <b>Rapoarte</b>, alege <b>Combină fișierele deschise</b> și bifează ce intră.'], ['rules', 'Regulile se aplică pe toate. Coloana <b>Fișier</b> arată sursa fiecărui rând.'], ['chart', '<b>Generează raportul</b> sau <b>Un raport pentru fiecare fișier</b>.']], ex: ['noiembrie', 'decembrie'] },
  { id: 'reguli', icon: 'excel', titlu: 'Am deja logica de calcul într-un Excel', cand: 'Vrei să scrii sau să păstrezi regulile în Excel și să le refolosești lunar.',
    pasi: [['down', 'Descarcă <b>reguli-exemplu.xlsx</b> și uită-te cum e scris.'], ['edit', 'Completează în Excel coloanele <b>Tip, Nume, Formula</b>, plus Grupare și Totaluri.'], ['upload', 'La <b>Rapoarte</b>, apasă <b>Încarcă reguli (Excel sau JSON)</b>.'], ['chart', 'Generează raportul pe orice fișier cu aceleași coloane.']], ex: ['reguli', 'noiembrie'] },
  { id: 'convert', icon: 'conv', titlu: 'Vreau fișierul în alt format', cand: 'Ai nevoie de CSV pentru un program, ODS pentru LibreOffice sau JSON.',
    pasi: [['files', 'Mergi la <b>Fișiere → Convertor</b>.'], ['upload', 'Alege fișierul, sau modelul deschis acum.'], ['conv', 'Alege formatul nou și apasă <b>Convertește și descarcă</b>.']], ex: ['factura'] },
  { id: 'istoric', icon: 'tag', titlu: 'Vreau să-mi găsesc fișierele mai târziu', cand: 'Tot ce încarci, modifici, convertești sau generezi rămâne în istoric.',
    pasi: [['files', 'Mergi la <b>Fișiere → Istoric</b>.'], ['tag', 'Pune <b>etichete</b> (client, lună, „de verificat”).'], ['search', 'Filtrează după etichetă sau caută după nume.'], ['down', '<b>Deschide</b>, <b>Descarcă</b> sau <b>Convertește</b> din rând.']], ex: [] },
  { id: 'ai', icon: 'spark', titlu: 'Vreau ca AI-ul să facă treaba', cand: 'Descrii în cuvinte ce vrei, iar AI-ul construiește modelul sau regulile.',
    pasi: [['spark', 'La <b>Asistent AI</b>: descrie modelul (ex. „balanță de verificare”) și apasă <b>Generează</b>.'], ['rules', 'La <b>Rapoarte</b>: <b>Scrie regulile cu AI</b> pornind de la o descriere.'], ['chart', 'În raport: <b>Comentariu AI</b> explică cifrele.'], ['check', 'Verifică întotdeauna cotele și regulile cu contabilul.']], ex: [] }
];

function deseneaza() {
$('gCazuri').innerHTML = CAZURI.map((c, i) => `<article class="caz" id="caz-${c.id}">
  <div class="ch"><span class="cic">${ic(c.icon, 'ic big')}</span><div><small>Cazul ${i + 1}</small><h3>${esc(c.titlu)}</h3></div></div>
  <p class="cand">${esc(c.cand)}</p>
  <ol class="pasi">${c.pasi.map(([icn, t]) => `<li><span class="pi">${ic(icn)}</span><span>${t}</span></li>`).join('')}</ol>
  <div class="gacts">${c.ex.map(k => `<button class="sec2" data-dl="${k}">${ic('down')}<span translate="no">${esc(EXEMPLE[k].nume)}</span></button>`).join('')}
    <button class="go" data-try="${c.id}">${ic('check')}Încearcă acum</button></div>
</article>`).join('');
$('gExemple').innerHTML = Object.keys(EXEMPLE_RO).map(k => [k, EXEMPLE[k]]).map(([k, e]) => `<div class="exf"><span class="exi">${ic('excel')}</span><div><b translate="no">${esc(e.nume)}</b><small>${esc(e.descr)}</small></div><button class="sec2" data-dl="${k}" aria-label="Descarcă ${esc(e.nume)}">${ic('down')}Descarcă</button></div>`).join('');
}
deseneaza();
addEventListener('excelcalc:limba', deseneaza);

document.getElementById('v-ghid').addEventListener('click', e => {
  const d = e.target.closest('[data-dl]'); if (d) { descarcaEx(d.dataset.dl); return; }
  const t = e.target.closest('[data-try]'); if (t) { try { INCEARCA[t.dataset.try](); } catch (err) { stare('Exemplul nu a putut fi deschis: ' + err.message); } }
});
$('gToate').addEventListener('click', async () => { for (const k of Object.keys(EXEMPLE)) await descarcaEx(k); stare('Am descărcat toate exemplele.'); });
}
