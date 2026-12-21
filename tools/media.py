#!/usr/bin/env python3
"""Regenereaza fisierele exemplu (RO + EN), capturile de ecran si tutorialul PDF in ambele limbi.

    python3 tools/media.py      (apoi python3 tools/build.py)

Ruleaza-l cand se schimba interfata. Cere Playwright + Chrome.
Rezultat: src/exemple/ro/*.xlsx, src/exemple/en/*.xlsx,
          src/tutorial/Tutorial ExcelCalc.pdf, src/tutorial/ExcelCalc Tutorial EN.pdf
"""
import base64, json, os, sys, tempfile
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import build  # noqa: E402

SRC = build.SRC
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')

P = {
  'upload': '<path d="M12 15V4m0 0L8 8m4-4 4 4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  'down': '<path d="M12 4v11m0 0-4-4m4 4 4-4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  'edit': '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  'calc': '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2M16 15v2"/>',
  'fx': '<path d="M14 4h-2a3 3 0 0 0-3 3v13M6 10h7"/><path d="M15 13l5 6M20 13l-5 6"/>',
  'rules': '<path d="M4 6h10M4 12h16M4 18h7"/><circle cx="18" cy="6" r="2"/><circle cx="15" cy="18" r="2"/>',
  'group': '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 17.5h7"/>',
  'chart': '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  'files': '<path d="M8 3h7l4 4v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M15 3v4h4M4 7v12a2 2 0 0 0 2 2h9"/>',
  'merge': '<path d="M6 4v5a5 5 0 0 0 5 5h7M18 4v5"/><path d="M15 11l3 3-3 3"/>',
  'conv': '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  'tag': '<path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  'search': '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  'spark': '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  'check': '<path d="M5 12l5 5L20 7"/>',
  'excel': '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8l8 8M16 8l-8 8"/>',
  'globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  'phone': '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
  'zip': '<path d="M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M10 3v2h2v2h-2v2h2v2h-2"/>',
  'lang': '<path d="M4 5h8M8 3v2M6 5c0 4 3 7 6 8M10 5c0 3-3 7-6 8"/><path d="M13 21l4-9 4 9M14.5 18h5"/>',
  'theme': '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="16" cy="10" r="1.3"/><path d="M12 21a3 3 0 0 1 0-6h2"/>',
  'wifi': '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/>',
  'tabs': '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 11h18M8 7V4h8v3"/>',
}


def ic(n, c='ic'):
    return f'<svg class="{c}" viewBox="0 0 24 24" aria-hidden="true">{P[n]}</svg>'


# ---------------------------------------------------------------- texte
T = {
 'ro': dict(
  lang='ro', titlu='Tutorial ExcelCalc', h1='Ghid de folosire,<br>pas cu pas',
  intro='Încarci fișiere Excel, schimbi cifre și formule, aplici reguli de calcul pe unul sau mai multe fișiere, faci rapoarte și descarci rezultatul. Merge pe telefon și pe calculator, online și fără internet.',
  start=[('globe', 'Online', 'Deschide vikthor-ash.github.io/excelcalc în orice browser. Nimic de instalat.'),
         ('phone', 'Pe telefon', 'Deschide linkul, apoi „Adaugă pe ecranul principal”. Merge și offline.'),
         ('zip', 'Offline', 'Descarcă ExcelCalc-offline.zip, dezarhivează și deschide ExcelCalc.html.')],
  pachet_t='Ce e în pachetul offline',
  pachet=[('<b>ExcelCalc.html</b>: aplicația. Un singur fișier, merge fără internet.'),
          ('<b>Exemple/</b> (română) și <b>Examples/</b> (engleză): factură cu formule, două jurnale lunare, reguli scrise în Excel.'),
          ('<b>Tutorial ExcelCalc.pdf</b>: acest ghid. Varianta în engleză: <b>ExcelCalc Tutorial EN.pdf</b>. Același ghid e și în aplicație, la <b>Ghid</b>.'),
          ('<b>CITESTE-MA.txt</b> / <b>README.txt</b>: pornirea rapidă, pe scurt.')],
  ecran='Ecranul principal', ecran_lead='Sus ai meniul, limba, tema și butonul de încărcare. Tot ce încarci rămâne pe dispozitivul tău.',
  meniu=[('calc', '<b>Calcul</b>: fișierul deschis, intrările, rezultatele, toate formulele și asistentul de formule.'),
         ('chart', '<b>Rapoarte</b>: reguli pe rânduri, grupări, totaluri, rapoarte pe unul sau mai multe fișiere.'),
         ('files', '<b>Fișiere</b>: istoricul cu etichete, descărcări și convertorul între formate.'),
         ('spark', '<b>Asistent AI</b>: modele și reguli create din descriere (cere internet).'),
         ('check', '<b>Ghid</b>: tutorialul din aplicație, cu butoane „Încearcă acum”.'),
         ('upload', '<b>Încarcă Excel</b>: unul sau mai multe fișiere (.xlsx, .xls, .ods, .csv). Sau trage-le pe pagină.'),
         ('lang', '<b>RO / EN</b>: schimbi limba interfeței. Alegerea se păstrează.'),
         ('theme', '<b>Temă</b>: Velvet (mov–liliac) e implicită; mai ai 5 palete sau culoarea ta.'),
         ('tabs', '<b>File</b>: fiecare fișier deschis apare ca filă sub meniu; × îl închide.')],
  caz='Cazul', incearca='Fișiere de încercat:', aratare='Așa arată raportul',
  cazuri=[
   ('calc', 'Am un Excel cu formule și vreau să schimb cifrele', 'Facturi, oferte, calcule de impozit: câteva cifre dau un rezultat.',
    [('upload', 'Apasă <b>Încarcă Excel</b> sau trage fișierul pe pagină.'), ('edit', 'La <b>Calcul</b>, schimbă cifrele din <b>Intrări</b>. Cele modificate apar evidențiate.'),
     ('check', '<b>Rezultatele</b> se recalculează pe loc, cu diferența față de început.'), ('down', 'Apasă <b>Descarcă Excel recalculat</b>. Formulele rămân în fișier.')], ['factura'], 'calc'),
   ('fx', 'Vreau să adaug sau să modific o formulă, în cuvinte', 'Lipsește un calcul, s-a schimbat o cotă sau ai o formulă copiată din alt Excel.',
    [('upload', 'Încarcă fișierul și deschide <b>Calcul → Formule</b>.'), ('spark', 'La <b>Spune ce vrei</b> scrie, de exemplu, „Total EUR = Total de plata / 4,97” sau „în D12 pune Subtotal * 19%”. Poți lipi și o formulă din Excel, chiar cu „;” sau virgulă zecimală.'),
     ('check', 'Apasă <b>Propune</b>: vezi celula aleasă, formula curată și rezultatul. Apoi <b>Aplică</b>.'), ('fx', 'Sau apasă <b>Editează</b> pe o formulă existentă și modific-o direct.'), ('down', 'Descarcă fișierul. Formula nouă e în el.')], ['factura'], 'formula'),
   ('chart', 'Am un tabel cu date și vreau un raport', 'Jurnale, extrase, liste de facturi, vânzări: un rând pe fiecare înregistrare.',
    [('upload', 'Încarcă tabelul și mergi la <b>Rapoarte</b>.'), ('spark', 'La <b>Spune ce vrei</b> scrie câte o cerere pe rând: „luna din Data”, „TVA 21% pentru Valoare”, „doar rândurile unde Valoare &gt; 1000”, „grupează pe Luna, suma Valoare”.'),
     ('check', 'Apasă <b>Propune</b>: fiecare regulă e verificată pe primele rânduri. Bifează ce vrei și apasă <b>Adaugă selectate</b>.'), ('group', 'Poți ajusta manual <b>Regulile</b> și <b>Organizarea</b> (grupare, totaluri, sortare).'),
     ('down', 'Apasă <b>Generează raportul</b>: vezi verificările automate (toate rândurile citite, totalul de control, coloane lipsă). Descarcă <b>Excel</b>, <b>Raport HTML</b> (cu grafice, de tipărit ca PDF) sau <b>Imagine (PNG)</b>.')], ['noiembrie'], 'reguli'),
   ('merge', 'Am mai multe fișiere, de exemplu unul pe lună', 'Un singur raport din toate, sau câte un raport pentru fiecare fișier.',
    [('files', 'Încarcă toate fișierele odată (selectează-le cu Ctrl sau Shift).'), ('merge', 'La <b>Rapoarte → 1. Datele</b> alege <b>Combină fișierele deschise</b> și bifează ce intră.'),
     ('rules', 'Coloanele cu același nume se unesc. Coloana <b>Fișier</b> arată sursa fiecărui rând.'), ('chart', '<b>Generează raportul</b> pentru toate, sau <b>Un raport pentru fiecare fișier</b>.')], ['noiembrie', 'decembrie'], 'combina'),
   ('excel', 'Am logica de calcul scrisă într-un Excel', 'Ții regulile în Excel, le modifici acolo și le refolosești în fiecare lună.',
    [('excel', 'Deschide <b>reguli-exemplu.xlsx</b>. Foaia <b>Ajutor</b> explică fiecare rând.'), ('edit', 'În foaia <b>Reguli</b> completezi Tip, Nume, Formula, plus Titlu, Grupare, Totaluri, Sortare.'),
     ('upload', 'În aplicație: <b>Rapoarte → Încarcă reguli (Excel sau JSON)</b>.'), ('down', 'Le scoți oricând înapoi cu <b>Descarcă regulile (Excel)</b>.')], ['reguli'], None),
   ('conv', 'Vreau fișierul în alt format', 'CSV pentru un program, ODS pentru LibreOffice, JSON, XLS vechi.',
    [('files', 'Mergi la <b>Fișiere → Convertor</b>.'), ('upload', 'Alege <b>Alt fișier</b> sau <b>Modelul deschis acum</b>.'), ('conv', 'Alege formatul și apasă <b>Convertește și descarcă</b>.')], ['factura'], None),
   ('tag', 'Vreau să-mi găsesc fișierele mai târziu', 'Tot ce încarci, descarci, convertești sau generezi intră în istoric.',
    [('files', 'Mergi la <b>Fișiere → Istoric</b>.'), ('tag', 'Apasă <b>+ Etichetă</b> sub numele fișierului (client, lună, „de verificat”), apoi Enter.'),
     ('search', 'Filtrează: click pe o etichetă din legendă, sau caută după nume.'), ('down', 'Din rând: <b>Deschide</b>, <b>Descarcă</b>, <b>Convertește</b> sau <b>Șterge</b>.')], [], 'istoric'),
   ('spark', 'Vreau un model de calcul nou, fără să-l construiesc eu', 'Alegi un model gata făcut sau îl descrii în cuvinte. Merge și gratuit, fără cheie și fără abonament.',
    [('calc', 'La <b>Asistent AI</b>, apasă un <b>model gata făcut</b> (factură, balanță, salariu, PFA, amortizare, buget, credit, TVA…): se deschide instant, fără AI, pe orice dispozitiv.'), ('spark', 'Sau scrie ce vrei, de ex. „credit 200000 lei, dobândă 6,5%, 25 de ani”, și apasă <b>Generează modelul</b>: ExcelCalc adaptează modelul la cifrele tale.'),
     ('down', 'Pentru modele noi, AI gratuit: <b>AI-ul din Chrome</b> (pe calculator) sau <b>modelul din browser</b>, descărcat o singură dată (aprox. 1 GB), apoi merge și offline. Cu cheie API poți folosi și Claude sau GPT.'), ('check', 'Verifică întotdeauna cotele și regulile fiscale cu contabilul.')], [], 'ai'),
  ],
  fisiere={'factura': 'Exemple/factura-exemplu.xlsx', 'noiembrie': 'Exemple/jurnal-noiembrie.xlsx', 'decembrie': 'Exemple/jurnal-decembrie.xlsx', 'reguli': 'Exemple/reguli-exemplu.xlsx'},
  tabel_reguli=[('Tip', 'Nume', 'Formula'), ('Calcul', 'Luna', 'LEFT([Data],7)'), ('Calcul', 'TVA', 'ROUND([Valoare]*0.21,2)'), ('Calcul', 'Pondere din total', 'ROUND([Valoare]/SUM({Valoare})*100,2)'),
                ('Filtru', 'Fără sume zero', '[Valoare]&lt;&gt;0'), ('Grupare', 'Luna', 'Tip'), ('Totaluri', 'Suma Valoare', 'Suma TVA · Număr Valoare')],
  nota_conv='XLSX păstrează tot. ODS păstrează formulele, dar nu și numele definite. XLS, CSV, TXT și HTML conțin doar valori. CSV, TXT și HTML conțin doar prima foaie.',
  asis_t='Ce poți scrie asistentului', asis_lead='Asistentul înțelege română și engleză și merge fără internet. Folosește numele coloanelor sau etichetele din fișier; poți da click pe ele ca să le inserezi.',
  asis=[('Ce scrii', 'Ce face'), ('TVA 21% pentru Valoare și Cost', 'două coloane noi, TVA Valoare și TVA Cost'), ('luna din Data', 'coloana Luna, de forma 2026-11'),
        ('Net = Valoare fără TVA 21%', 'valoarea fără TVA'), ('dacă Cont începe cu 7 atunci Venit altfel Cheltuială', 'o coloană cu tipul fiecărui rând'),
        ('doar rândurile unde Valoare &gt; 1000', 'un filtru'), ('grupează pe Partener, suma Valoare, sortează descrescător', 'gruparea, totalul și ordinea raportului'),
        ('=ROUND(E2*0,19;2)', 'formula lipită, tradusă în ROUND([Valoare]*0.19,2)'), ('Total EUR = Total de plata / 4,97', 'în Calcul: o formulă nouă lângă eticheta găsită')],
  off_t='Fără internet merge', off=['încărcarea fișierelor de pe dispozitiv', 'calculul, formulele și asistentul de formule', 'regulile, rapoartele și exporturile', 'istoricul, etichetele și convertorul'],
  off_p='Modelele gata făcute merg fără internet. Modelul AI din browser merge offline după prima descărcare; Claude și GPT cer internet.',
  date_t='Limbă, culori și date', date=['<b>RO / EN</b> schimbă toată interfața; datele tale rămân cum sunt.', '<b>Temă</b>: 6 palete sau culoarea ta.',
        'Istoricul, etichetele și seturile de reguli se păstrează în browserul de pe acel dispozitiv.', 'Pentru alt dispozitiv: descarci fișierele și regulile (Excel sau JSON) și le încarci acolo.'],
  bune_t='Bune de știut',
  bune=['Motorul de calcul știe aproape 400 de funcții Excel. Formulele pe care nu le poate calcula apar evidențiate în lista de formule.',
        'Macro-urile VBA, legăturile către alte fișiere și array-urile dinamice nu sunt suportate.',
        'Fișierele descărcate păstrează formulele și valorile, dar nu formatarea (culori, lățimi de coloane).',
        'Versiunea online se actualizează singură; un ExcelCalc.html descărcat rămâne pe versiunea lui (o vezi la Despre).',
        'Dacă dai sau vinzi aplicația clienților, motorul de calcul (HyperFormula) cere licență comercială.'],
  versiune='Versiunea',
 ),
 'en': dict(
  lang='en', titlu='ExcelCalc Tutorial', h1='User guide,<br>step by step',
  intro='Upload Excel files, change numbers and formulas, apply calculation rules to one or more files, build reports and download the result. Works on phones and computers, online and without internet.',
  start=[('globe', 'Online', 'Open vikthor-ash.github.io/excelcalc in any browser. Nothing to install.'),
         ('phone', 'On your phone', 'Open the link, then “Add to Home Screen”. Works offline too.'),
         ('zip', 'Offline', 'Download ExcelCalc-offline.zip, unzip it and open ExcelCalc.html.')],
  pachet_t='What’s in the offline package',
  pachet=[('<b>ExcelCalc.html</b>: the app. A single file, works without internet.'),
          ('<b>Examples/</b> (English) and <b>Exemple/</b> (Romanian): an invoice with formulas, two monthly journals, rules written in Excel.'),
          ('<b>ExcelCalc Tutorial EN.pdf</b>: this guide. Romanian version: <b>Tutorial ExcelCalc.pdf</b>. The same guide is in the app, under <b>Guide</b>.'),
          ('<b>README.txt</b> / <b>CITESTE-MA.txt</b>: the quick start, in short.')],
  ecran='The main screen', ecran_lead='At the top: the menu, language, theme and upload button. Everything you upload stays on your device.',
  meniu=[('calc', '<b>Calculate</b>: the open file, its inputs, results, every formula and the formula assistant.'),
         ('chart', '<b>Reports</b>: row rules, grouping, totals, reports on one or more files.'),
         ('files', '<b>Files</b>: history with tags, downloads and the format converter.'),
         ('spark', '<b>AI assistant</b>: models and rules built from a description (needs internet).'),
         ('check', '<b>Guide</b>: the in-app tutorial, with “Try it now” buttons.'),
         ('upload', '<b>Upload Excel</b>: one or more files (.xlsx, .xls, .ods, .csv). Or drag them onto the page.'),
         ('lang', '<b>RO / EN</b>: switch the interface language. Your choice is remembered.'),
         ('theme', '<b>Theme</b>: Velvet (purple–lilac) is the default; 5 more palettes or your own color.'),
         ('tabs', '<b>Tabs</b>: each open file shows as a tab under the menu; × closes it.')],
  caz='Case', incearca='Files to try:', aratare='What the report looks like',
  cazuri=[
   ('calc', 'I have an Excel file with formulas and want to change the numbers', 'Invoices, quotes, tax calculations: a few numbers produce a result.',
    [('upload', 'Click <b>Upload Excel</b> or drag the file onto the page.'), ('edit', 'Under <b>Calculate</b>, change the numbers in <b>Inputs</b>. Changed ones are highlighted.'),
     ('check', 'The <b>Results</b> recalculate instantly, with the difference from the start.'), ('down', 'Click <b>Download recalculated Excel</b>. The formulas stay in the file.')], ['factura'], 'calc'),
   ('fx', 'I want to add or change a formula, in plain words', 'A calculation is missing, a rate changed, or you copied a formula from another workbook.',
    [('upload', 'Upload the file and open <b>Calculate → Formulas</b>.'), ('spark', 'Under <b>Say what you want</b>, write for example “Total EUR = Total due / 4.97” or “in D12 put Subtotal * 19%”. You can also paste a formula from Excel, even with “;” or decimal commas.'),
     ('check', 'Click <b>Suggest</b>: you see the chosen cell, the cleaned formula and the result. Then <b>Apply</b>.'), ('fx', 'Or click <b>Edit</b> on an existing formula and change it directly.'), ('down', 'Download the file. The new formula is in it.')], ['factura'], 'formula'),
   ('chart', 'I have a data table and want a report', 'Journals, statements, invoice lists, sales: one row per record.',
    [('upload', 'Upload the table and go to <b>Reports</b>.'), ('spark', 'Under <b>Say what you want</b>, write one request per line: “month from Date”, “VAT 21% for Amount”, “only rows where Amount &gt; 1000”, “group by Month, sum of Amount”.'),
     ('check', 'Click <b>Suggest</b>: each rule is checked on the first rows. Tick what you want and click <b>Add selected</b>.'), ('group', 'You can still adjust the <b>Rules</b> and <b>Organize</b> (grouping, totals, sorting) by hand.'),
     ('down', 'Click <b>Generate report</b>: you see the automatic checks (all rows read, control total, missing columns). Download <b>Excel</b>, the <b>HTML report</b> (with charts, to print as PDF) or an <b>Image (PNG)</b>.')], ['noiembrie'], 'reguli'),
   ('merge', 'I have several files, for example one per month', 'One report from all of them, or one report per file.',
    [('files', 'Upload all the files at once (select them with Ctrl or Shift).'), ('merge', 'Under <b>Reports → 1. Data</b>, choose <b>Combine open files</b> and tick the ones to include.'),
     ('rules', 'Columns with the same name are merged. The <b>File</b> column shows where each row came from.'), ('chart', '<b>Generate report</b> for all of them, or <b>One report per file</b>.')], ['noiembrie', 'decembrie'], 'combina'),
   ('excel', 'My calculation logic is written in an Excel file', 'Keep your rules in Excel, change them there and reuse them every month.',
    [('excel', 'Open <b>rules-example.xlsx</b>. The <b>Help</b> sheet explains every row.'), ('edit', 'In the <b>Rules</b> sheet, fill in Type, Name, Formula, plus Title, Group by, Totals, Sort.'),
     ('upload', 'In the app: <b>Reports → Load rules (Excel or JSON)</b>.'), ('down', 'Export them back any time with <b>Download rules (Excel)</b>.')], ['reguli'], None),
   ('conv', 'I need the file in another format', 'CSV for another program, ODS for LibreOffice, JSON, old XLS.',
    [('files', 'Go to <b>Files → Converter</b>.'), ('upload', 'Choose <b>Another file</b> or <b>The model open now</b>.'), ('conv', 'Pick the format and click <b>Convert and download</b>.')], ['factura'], None),
   ('tag', 'I want to find my files later', 'Everything you upload, download, convert or generate goes into the history.',
    [('files', 'Go to <b>Files → History</b>.'), ('tag', 'Click <b>+ Tag</b> under the file name (client, month, “to check”), then Enter.'),
     ('search', 'Filter: click a tag in the legend, or search by name.'), ('down', 'From the row: <b>Open</b>, <b>Download</b>, <b>Convert</b> or <b>Delete</b>.')], [], 'istoric'),
   ('spark', 'I want a new calculation model without building it myself', 'Pick a ready-made model or describe it in words. It also works for free, with no key and no subscription.',
    [('calc', 'Under <b>AI assistant</b>, click a <b>ready-made model</b> (invoice, trial balance, salary, sole trader tax, depreciation, budget, loan, VAT…): it opens instantly, with no AI, on any device.'), ('spark', 'Or write what you want, e.g. “loan 200000 at 6.5% interest for 25 years”, and click <b>Generate model</b>: ExcelCalc adapts the model to your numbers.'),
     ('down', 'For new kinds of models, free AI: <b>Chrome’s built-in AI</b> (on computers) or the <b>in-browser model</b>, downloaded once (about 1 GB), then it works offline too. With an API key you can also use Claude or GPT.'), ('check', 'Always check tax rates and rules with your accountant.')], [], 'ai'),
  ],
  fisiere={'factura': 'Examples/invoice-example.xlsx', 'noiembrie': 'Examples/journal-november.xlsx', 'decembrie': 'Examples/journal-december.xlsx', 'reguli': 'Examples/rules-example.xlsx'},
  tabel_reguli=[('Type', 'Name', 'Formula'), ('Calc', 'Month', 'LEFT([Date],7)'), ('Calc', 'VAT', 'ROUND([Amount]*0.21,2)'), ('Calc', 'Share of total', 'ROUND([Amount]/SUM({Amount})*100,2)'),
                ('Filter', 'No zero amounts', '[Amount]&lt;&gt;0'), ('Group by', 'Month', 'Kind'), ('Totals', 'Sum Amount', 'Sum VAT · Count Amount')],
  nota_conv='XLSX keeps everything. ODS keeps formulas but not defined names. XLS, CSV, TXT and HTML hold values only. CSV, TXT and HTML hold only the first sheet.',
  asis_t='What you can ask the assistant', asis_lead='The assistant understands English and Romanian and works without internet. Use the column names or the labels in your file; click them to insert them.',
  asis=[('What you write', 'What it does'), ('VAT 21% for Amount and Cost', 'two new columns, VAT Amount and VAT Cost'), ('month from Date', 'a Month column, like 2026-11'),
        ('Net = Amount without VAT 21%', 'the amount excluding VAT'), ('if Account starts with 7 then Revenue else Expense', 'a column with the kind of each row'),
        ('only rows where Amount &gt; 1000', 'a filter'), ('group by Partner, sum of Amount, sort descending', 'the report grouping, total and order'),
        ('=ROUND(E2*0,19;2)', 'the pasted formula, translated to ROUND([Amount]*0.19,2)'), ('Total EUR = Total due / 4.97', 'in Calculate: a new formula next to the matching label')],
  off_t='Works without internet', off=['uploading files from your device', 'calculation, formulas and the formula assistant', 'rules, reports and exports', 'history, tags and the converter'],
  off_p='Ready-made models work offline. The in-browser AI model works offline after the first download; Claude and GPT need internet.',
  date_t='Language, colors and data', date=['<b>RO / EN</b> switches the whole interface; your data stays as it is.', '<b>Theme</b>: 6 palettes or your own color.',
        'History, tags and rule sets are kept in the browser on that device.', 'For another device: download your files and rules (Excel or JSON) and upload them there.'],
  bune_t='Good to know',
  bune=['The engine knows almost 400 Excel functions. Formulas it cannot calculate are highlighted in the formula list.',
        'VBA macros, links to other files and dynamic arrays are not supported.',
        'Downloaded files keep formulas and values, but not formatting (colors, column widths).',
        'The online version updates itself; a downloaded ExcelCalc.html stays on its version (see About).',
        'If you give or sell the app to clients, the calculation engine (HyperFormula) needs a commercial license.'],
  versiune='Version',
 ),
}

CSS = """@page{size:A4;margin:15mm 15mm 15mm}
*{box-sizing:border-box}body{font:10.5pt/1.5 "Hanken Grotesk","Segoe UI",Arial,sans-serif;color:#2a0a40;margin:0}
.ic{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.ic.big{width:28px;height:28px}
.cover{height:266mm;display:flex;flex-direction:column;justify-content:center;page-break-after:always}
.logo{display:flex;align-items:center;gap:12px;font-weight:700;font-size:20pt}
.logo i{width:44px;height:44px;border-radius:10px;background:#cfa8ff;display:grid;place-items:center;font-style:normal;font-size:22pt;color:#2a0a40}
.cover h1{font-size:38pt;font-weight:300;line-height:1.05;margin:26px 0 12px}
.cover p{font-size:13pt;color:#5a3f73;max-width:150mm}
.ver{font-size:10pt!important;color:#8a6aa6!important}
.start{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:24px 0}
.start div{background:linear-gradient(150deg,#2a0a40,#4b1670);color:#fff;border-radius:14px;padding:16px}
.start .ic{width:32px;height:32px;color:#cfa8ff}
.start b{display:block;font-size:13pt;margin:8px 0 4px}
.start span{font-size:9.5pt;color:#e6d6fb}
.pachet{border:1.5px solid #e3d3f5;border-radius:14px;padding:12px 16px;font-size:10pt}
.pachet div{display:flex;gap:10px;align-items:center;padding:4px 0}
.pachet .ic{color:#b02fa3}
h2{font-size:16pt;margin:0;line-height:1.15}
h3{font-size:12.5pt;margin:16px 0 8px}
.sec>h2{font-size:20pt;margin-bottom:6px}
.lead{color:#5a3f73;margin:0 0 10px}
.shot{display:block;width:100%;border-radius:10px;border:1px solid #e3d3f5;margin-top:10px;break-inside:avoid}
.meniu{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:12px}
.meniu div{display:flex;gap:10px;align-items:flex-start;background:#f6effd;border-radius:10px;padding:7px 10px;font-size:9.5pt}
.meniu .ic{color:#e94fd4;margin-top:2px}
.caz{break-inside:avoid;page-break-inside:avoid;margin:0 0 12px;padding:12px 14px;border:1.5px solid #e3d3f5;border-radius:16px}
.ch{display:flex;gap:12px;align-items:center}
.ch small{color:#c033b4;font-weight:700;font-size:9pt}
.cic{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(135deg,#2a0a40,#8a2b9e);color:#fff;flex:none}
.cand{color:#5a3f73;font-size:10pt;margin:8px 0}
.pasi{list-style:none;padding:0;margin:0;display:grid;gap:6px;counter-reset:p}
.pasi li{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center;counter-increment:p}
.pi{position:relative;width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:#efe2fd;color:#2a0a40}
.pi .ic{width:16px;height:16px}
.pi::after{content:counter(p);position:absolute;top:-5px;right:-5px;width:15px;height:15px;border-radius:50%;background:#e94fd4;color:#fff;font-size:8pt;font-weight:700;display:grid;place-items:center}
.exl{font-size:9.5pt;margin:10px 0 0}
.exb{display:inline-flex;align-items:center;gap:4px;background:#e8f5ee;color:#1d6b3e;border-radius:6px;padding:1px 7px;margin:2px 4px 2px 0;font-weight:600}
.exb .ic{width:14px;height:14px}
table{width:100%;border-collapse:collapse;font-size:9.5pt;margin-top:8px}
th,td{border-bottom:1px solid #e3d3f5;padding:5px 7px;text-align:left;vertical-align:top}
th{background:#f6effd}
code{font-family:Consolas,monospace;font-size:9pt;background:#f6effd;padding:0 4px;border-radius:4px}
.nota{background:#fdeefb;border-left:4px solid #e94fd4;border-radius:8px;padding:8px 12px;font-size:9.5pt;margin-top:10px}
.doua{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px}
.box{background:#f6effd;border-radius:12px;padding:10px 14px;font-size:9.5pt}
.box h3{margin-top:0;display:flex;gap:8px;align-items:center}
.box li{margin:3px 0}
.pag{break-before:page}
.tel{display:grid;grid-template-columns:42mm 1fr;gap:14px;align-items:start}
.tel img{width:100%;border-radius:16px;border:1px solid #e3d3f5}
"""


def img(b64):
    return f'<img class="shot" src="data:image/jpeg;base64,{b64}" alt="">'


def tutorial_html(t, sh, vs):
    v = vs[0]
    o = [f'<!DOCTYPE html><html lang="{t["lang"]}"><head><meta charset="utf-8"><title>{t["titlu"]}</title><style>{CSS}</style></head><body>']
    o.append(f'<div class="cover"><div class="logo"><i>ƒ</i>ExcelCalc</div><h1>{t["h1"]}</h1><p>{t["intro"]}</p>'
             f'<p class="ver">{t["versiune"]} {v["versiune"]} · {build.data_ro(v["data"])} · vikthor-ash.github.io/excelcalc</p>'
             '<div class="start">' + ''.join(f'<div>{ic(i)}<b>{a}</b><span>{b}</span></div>' for i, a, b in t['start']) + '</div>'
             f'<div class="pachet"><b>{t["pachet_t"]}</b>' + ''.join(f'<div>{ic("check")}<span>{x}</span></div>' for x in t['pachet']) + '</div></div>')
    o.append(f'<section class="sec"><h2>{t["ecran"]}</h2><p class="lead">{t["ecran_lead"]}</p>{img(sh["main"])}'
             '<div class="meniu">' + ''.join(f'<div>{ic(i)}<span>{x}</span></div>' for i, x in t['meniu']) + '</div>'
             f'<div class="tel" style="margin-top:12px"><img src="data:image/jpeg;base64,{sh["phone"]}" alt=""><div class="box"><h3>{ic("phone")}{t["start"][1][1]}</h3><p>{t["start"][1][2]}</p>'
             f'<p>{t["start"][0][2]}</p></div></div></section>')
    for n, (icon, titlu, cand, pasi, ex, shot) in enumerate(t['cazuri'], 1):
        brk = ' pag' if n in (1, 3, 5, 7) else ''
        o.append(f'<section class="caz{brk}"><div class="ch"><span class="cic">{ic(icon, "ic big")}</span><div><small>{t["caz"]} {n}</small><h2>{titlu}</h2></div></div>'
                 f'<p class="cand">{cand}</p><ol class="pasi">' + ''.join(f'<li><span class="pi">{ic(i)}</span><span>{x}</span></li>' for i, x in pasi) + '</ol>')
        if ex:
            o.append(f'<p class="exl"><b>{t["incearca"]}</b> ' + ''.join(f'<span class="exb">{ic("excel")}{t["fisiere"][k]}</span>' for k in ex) + '</p>')
        if n == 5:
            r = t['tabel_reguli']
            o.append('<table><tr>' + ''.join(f'<th>{c}</th>' for c in r[0]) + '</tr>' + ''.join(
                '<tr>' + ''.join(f'<td>{c if i < 2 else "<code>" + c + "</code>"}</td>' if not (x[0] in ('Grupare', 'Totaluri', 'Group by', 'Totals') and i == 2) else f'<td>{c}</td>' for i, c in enumerate(x)) + '</tr>' for x in r[1:]) + '</table>')
        if n == 6:
            o.append(f'<div class="nota">{t["nota_conv"]}</div>')
        if shot:
            o.append(img(sh[shot]))
        o.append('</section>')
        if n == 3:
            o.append(f'<section class="caz"><h3 style="margin-top:0">{t["aratare"]}</h3>{img(sh["raport"])}</section>')
    a = t['asis']
    o.append(f'<section class="pag"><h2>{t["asis_t"]}</h2><p class="lead">{t["asis_lead"]}</p><table><tr><th>{a[0][0]}</th><th>{a[0][1]}</th></tr>'
             + ''.join(f'<tr><td><code>{x}</code></td><td>{y}</td></tr>' for x, y in a[1:]) + '</table>'
             f'<div class="doua"><div class="box"><h3>{ic("wifi")}{t["off_t"]}</h3><ul>' + ''.join(f'<li>{x}</li>' for x in t['off']) + f'</ul><p>{t["off_p"]}</p></div>'
             f'<div class="box"><h3>{ic("lang")}{t["date_t"]}</h3><ul>' + ''.join(f'<li>{x}</li>' for x in t['date']) + '</ul></div></div>'
             f'<h3>{t["bune_t"]}</h3><ul style="font-size:9.5pt">' + ''.join(f'<li>{x}</li>' for x in t['bune']) + '</ul></section>')
    o.append('</body></html>')
    return ''.join(o)


def jpg(page, el=None, clip=None, full=False):
    kw = dict(type='jpeg', quality=82)
    b = (page.locator(el).first.screenshot(**kw) if el else page.screenshot(clip=clip, full_page=full, **kw))
    return base64.b64encode(b).decode()


def capturi(b, url, limba):
    sh = {}
    ctx = b.new_context(viewport={'width': 1200, 'height': 760}, device_scale_factor=1.5)
    ctx.add_init_script(f"localStorage.setItem('excelcalc.limba','{limba}');localStorage.setItem('excelcalc.tema.v','2');")
    pg = ctx.new_page()
    pg.goto(url); pg.wait_for_timeout(900)
    sh['main'] = jpg(pg, clip={'x': 0, 'y': 0, 'width': 1200, 'height': 470})
    pg.click('#exemplu'); pg.wait_for_timeout(600)
    pg.evaluate('scrollTo(0,0)'); sh['calc'] = jpg(pg, clip={'x': 0, 'y': 0, 'width': 1200, 'height': 620})
    # asistentul de formule
    pg.evaluate("document.getElementById('detFormule').open=true")
    pg.fill('#axText', 'Total EUR = Total due / 4.97' if limba == 'en' else 'Total EUR = Total de plata / 4,97')
    pg.click('#axBtn'); pg.wait_for_timeout(500)
    sh['formula'] = jpg(pg, '#axCalc')
    # rapoarte: asistentul de reguli
    pg.evaluate("location.hash='ghid'"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('#caz-raport [data-try]').click()"); pg.wait_for_timeout(700)
    pg.evaluate("Rapoarte.aplicaSet({reguli:[],grupare:[],agregari:[],sortare:{},top:0,titlu:''})"); pg.wait_for_timeout(200)
    cer = ('month from Date\nVAT 21% for Amount\nif Account starts with 7 then Revenue else Expense\nonly rows where Amount > 1000\ngroup by Month, sum of Amount and sum of VAT'
           if limba == 'en' else 'luna din Data\nTVA 21% pentru Valoare\ndacă Cont începe cu 7 atunci Venit altfel Cheltuială\ndoar rândurile unde Valoare > 1000\ngrupează pe Luna, suma Valoare și suma TVA')
    pg.fill('#rAIcerere', cer); pg.click('#rAsBtn'); pg.wait_for_timeout(600)
    sh['reguli'] = jpg(pg, '.aibox')
    # raportul complet, din setul de reguli exemplu
    pg.evaluate("location.hash='ghid'"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('#caz-raport [data-try]').click()"); pg.wait_for_timeout(700)
    pg.click('#rGen'); pg.wait_for_timeout(800)
    sh['raport'] = jpg(pg, '#rRaportCard')
    pg.evaluate("location.hash='ghid'"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('#caz-combina [data-try]').click()"); pg.wait_for_timeout(800)
    pg.click('#rGen'); pg.wait_for_timeout(800)
    sh['combina'] = jpg(pg, '#rRaportCard')
    # istoric cu etichete
    pg.evaluate("location.hash='fisiere'"); pg.wait_for_timeout(500)
    pg.evaluate("""async l => { const ex = Ghid.exemple(l), et = l === 'en' ? [['client Alpha', 'november'], ['december'], ['to check'], ['rules']] : [['client Alfa', 'noiembrie'], ['decembrie'], ['de verificat'], ['reguli']];
      for (let i = ex.length - 1; i >= 0; i--) await Istoric.adauga({ nume: ex[i].nume, actiune: 'Încărcat', bytes: new Uint8Array(ex[i].bytes), etichete: et[i] }); }""", limba)
    pg.evaluate("location.hash='calcul'"); pg.wait_for_timeout(200); pg.evaluate("location.hash='fisiere'"); pg.wait_for_timeout(600)
    sh['istoric'] = jpg(pg, '#v-fisiere .card:has(#tIst)')
    pg.evaluate("location.hash='ai'"); pg.wait_for_timeout(400)
    sh['ai'] = jpg(pg, clip={'x': 0, 'y': 0, 'width': 1200, 'height': 640})
    ctx.close()
    # telefon
    ctx = b.new_context(viewport={'width': 390, 'height': 700}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.add_init_script(f"localStorage.setItem('excelcalc.limba','{limba}');localStorage.setItem('excelcalc.tema.v','2');")
    pg = ctx.new_page(); pg.goto(url); pg.wait_for_timeout(800)
    pg.click('#exemplu'); pg.wait_for_timeout(600); pg.evaluate('scrollTo(0,0)')
    sh['phone'] = jpg(pg)
    ctx.close()
    return sh


def main():
    vs = json.loads(build.citeste('versiuni.json'))
    tmp = tempfile.mkdtemp()
    app = os.path.join(tmp, 'ExcelCalc.html')
    with open(app, 'w', encoding='utf-8') as f:
        f.write(build.standalone(vs))
    url = 'file://' + app
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME)
        pg = b.new_page(); pg.goto(url); pg.wait_for_timeout(800)
        for limba in ('ro', 'en'):
            d = os.path.join(SRC, 'exemple', limba); os.makedirs(d, exist_ok=True)
            for x in os.listdir(d):
                os.remove(os.path.join(d, x))
            for e in pg.evaluate('l => Ghid.exemple(l)', limba):
                with open(os.path.join(d, e['nume']), 'wb') as f:
                    f.write(bytes(e['bytes']))
        pg.close()
        for limba, nume in (('ro', build.PDF), ('en', build.PDF_EN)):
            sh = capturi(b, url, limba)
            h = tutorial_html(T[limba], sh, vs)
            hp = os.path.join(tmp, f'tutorial-{limba}.html')
            with open(hp, 'w', encoding='utf-8') as f:
                f.write(h)
            if limba == 'ro':
                with open(os.path.join(SRC, 'tutorial', 'tutorial.html'), 'w', encoding='utf-8') as f:
                    f.write(h)
            pg = b.new_page(); pg.goto('file://' + hp); pg.wait_for_timeout(500)
            pg.pdf(path=os.path.join(SRC, 'tutorial', nume), format='A4', print_background=True, prefer_css_page_size=True)
            pg.close()
            print('PDF', nume)
        b.close()


if __name__ == '__main__':
    main()
