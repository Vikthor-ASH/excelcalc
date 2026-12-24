// Sugestii cat scrii: functii Excel cu explicatii, etichete din fisierul deschis, cereri gata scrise (prompturi).
// Doar date si potriviri; nu atinge pagina. Cotele si regulile fiscale nu sunt puse in cereri: le scrie omul.
const Sugestii = (() => {
  // [nume, sintaxa, romana, engleza]
  const FUNCTII = [
    ['SUM', 'SUM(zonă)', 'adună numerele', 'adds numbers'],
    ['SUMIF', 'SUMIF(zonă; criteriu; [de adunat])', 'adună doar unde se îndeplinește o condiție', 'adds where one condition is met'],
    ['SUMIFS', 'SUMIFS(de adunat; zonă1; criteriu1; …)', 'adună unde se îndeplinesc mai multe condiții', 'adds where several conditions are met'],
    ['SUMPRODUCT', 'SUMPRODUCT(zonă1; zonă2)', 'înmulțește pe rânduri și adună (ex. cantitate × preț)', 'multiplies row by row and adds (e.g. quantity × price)'],
    ['AVERAGE', 'AVERAGE(zonă)', 'media', 'average'],
    ['AVERAGEIF', 'AVERAGEIF(zonă; criteriu; [de mediat])', 'media doar unde se îndeplinește o condiție', 'average where a condition is met'],
    ['COUNT', 'COUNT(zonă)', 'numără celulele cu numere', 'counts cells with numbers'],
    ['COUNTA', 'COUNTA(zonă)', 'numără celulele care nu sunt goale', 'counts cells that are not empty'],
    ['COUNTIF', 'COUNTIF(zonă; criteriu)', 'numără unde se îndeplinește o condiție', 'counts where a condition is met'],
    ['COUNTIFS', 'COUNTIFS(zonă1; criteriu1; …)', 'numără unde se îndeplinesc mai multe condiții', 'counts where several conditions are met'],
    ['MIN', 'MIN(zonă)', 'cel mai mic număr', 'smallest number'],
    ['MAX', 'MAX(zonă)', 'cel mai mare număr', 'largest number'],
    ['ROUND', 'ROUND(număr; zecimale)', 'rotunjește (ca în Excel)', 'rounds (as in Excel)'],
    ['ROUNDUP', 'ROUNDUP(număr; zecimale)', 'rotunjește în sus', 'rounds up'],
    ['ROUNDDOWN', 'ROUNDDOWN(număr; zecimale)', 'rotunjește în jos', 'rounds down'],
    ['ABS', 'ABS(număr)', 'valoarea fără semn', 'value without sign'],
    ['IF', 'IF(condiție; dacă da; dacă nu)', 'alege după o condiție', 'chooses by a condition'],
    ['IFS', 'IFS(cond1; val1; cond2; val2; …)', 'prima condiție adevărată', 'first true condition'],
    ['IFERROR', 'IFERROR(valoare; dacă e eroare)', 'înlocuiește o eroare (ex. împărțire la zero)', 'replaces an error (e.g. division by zero)'],
    ['AND', 'AND(cond1; cond2; …)', 'adevărat dacă toate sunt adevărate', 'true if all are true'],
    ['OR', 'OR(cond1; cond2; …)', 'adevărat dacă măcar una e adevărată', 'true if any is true'],
    ['NOT', 'NOT(condiție)', 'inversează condiția', 'reverses the condition'],
    ['VLOOKUP', 'VLOOKUP(căutat; tabel; coloană; FALSE)', 'caută pe prima coloană și ia valoarea din coloana cerută', 'looks up in the first column and returns another column'],
    ['HLOOKUP', 'HLOOKUP(căutat; tabel; rând; FALSE)', 'caută pe primul rând', 'looks up in the first row'],
    ['XLOOKUP', 'XLOOKUP(căutat; unde caut; ce întorc)', 'caută oriunde și întoarce valoarea potrivită', 'looks up anywhere and returns the match'],
    ['INDEX', 'INDEX(zonă; rând; [coloană])', 'valoarea de la o poziție', 'value at a position'],
    ['MATCH', 'MATCH(căutat; zonă; 0)', 'poziția unei valori', 'position of a value'],
    ['PMT', 'PMT(dobândă pe lună; nr. rate; -suma)', 'rata unui credit', 'loan payment'],
    ['PV', 'PV(dobândă; nr. perioade; plată)', 'valoarea de azi a unor plăți', 'present value'],
    ['FV', 'FV(dobândă; nr. perioade; plată; [prezent])', 'valoarea viitoare', 'future value'],
    ['NPV', 'NPV(dobândă; fluxuri)', 'valoarea actualizată netă', 'net present value'],
    ['IRR', 'IRR(fluxuri)', 'rata internă de rentabilitate', 'internal rate of return'],
    ['TODAY', 'TODAY()', 'data de azi', 'today’s date'],
    ['DATE', 'DATE(an; lună; zi)', 'face o dată', 'makes a date'],
    ['YEAR', 'YEAR(dată)', 'anul din dată', 'year of a date'],
    ['MONTH', 'MONTH(dată)', 'luna din dată', 'month of a date'],
    ['DAY', 'DAY(dată)', 'ziua din dată', 'day of a date'],
    ['EOMONTH', 'EOMONTH(dată; luni)', 'ultima zi a lunii', 'last day of the month'],
    ['DATEDIF', 'DATEDIF(început; sfârșit; "D")', 'diferența dintre două date', 'difference between two dates'],
    ['NETWORKDAYS', 'NETWORKDAYS(început; sfârșit)', 'zile lucrătoare între două date', 'working days between two dates'],
    ['CONCATENATE', 'CONCATENATE(text1; text2; …)', 'lipește texte', 'joins texts'],
    ['TEXT', 'TEXT(valoare; "format")', 'scrie un număr ca text cu format', 'formats a number as text'],
    ['LEFT', 'LEFT(text; nr)', 'primele caractere', 'first characters'],
    ['RIGHT', 'RIGHT(text; nr)', 'ultimele caractere', 'last characters'],
    ['MID', 'MID(text; de la; nr)', 'caractere din mijloc', 'characters from the middle'],
    ['LEN', 'LEN(text)', 'lungimea textului', 'length of text'],
    ['TRIM', 'TRIM(text)', 'scoate spațiile în plus', 'removes extra spaces'],
    ['UPPER', 'UPPER(text)', 'litere mari', 'upper case'],
    ['LOWER', 'LOWER(text)', 'litere mici', 'lower case'],
    ['MOD', 'MOD(număr; împărțitor)', 'restul împărțirii', 'remainder'],
    ['POWER', 'POWER(număr; putere)', 'ridicare la putere', 'power'],
    ['SQRT', 'SQRT(număr)', 'radical', 'square root'],
    ['INT', 'INT(număr)', 'partea întreagă', 'integer part'],
  ];

  function functii(prefix, en) {
    const p = String(prefix || '').toUpperCase();
    if (!p) return [];
    return FUNCTII.filter(f => f[0].startsWith(p)).sort((a, b) => a[0].length - b[0].length || a[0].localeCompare(b[0])).slice(0, 8)
      .map(f => ({ tip: 'functie', text: f[0], insereaza: f[0] + '(', detalii: (en ? f[1].replace(/zonă/g, 'range').replace(/; /g, ', ') : f[1]) + ' · ' + (en ? f[3] : f[2]) }));
  }
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function etichete(lista, prefix) {
    const p = norm(prefix), vazut = new Set(), out = [];
    for (const e of lista) {
      const t = String(e.eticheta || '').trim(); if (!t || vazut.has(t)) continue;
      const n = norm(t); if (p && !n.includes(p)) continue;
      vazut.add(t); out.push({ tip: 'eticheta', text: t, insereaza: '[' + t + ']', detalii: (e.cheie || '') + (e.valoare !== undefined && e.valoare !== '' ? ' = ' + e.valoare : ''), start: p && n.startsWith(p) ? 0 : 1 });
    }
    return out.sort((a, b) => a.start - b.start).slice(0, 8);
  }

  // cereri gata scrise, pe campuri si teme; {E} se inlocuieste cu o eticheta din fisierul deschis
  const PROMPTURI = {
    axText: [
      ['Curs valutar', 'Currency', 'Total EUR = [{E}] / curs', 'Total EUR = [{E}] / rate'],
      ['Procent', 'Percent', 'Avans = [{E}] * 30%', 'Down payment = [{E}] * 30%'],
      ['Rotunjire', 'Rounding', '=ROUND([{E}]; 2)', '=ROUND([{E}], 2)'],
      ['Diferență', 'Difference', 'Rest = [{E}] - Avans', 'Balance = [{E}] - Down payment'],
      ['Condiție', 'Condition', 'Reducere = IF([{E}] > 1000; [{E}] * 5%; 0)', 'Discount = IF([{E}] > 1000, [{E}] * 5%, 0)'],
    ],
    cerere: [
      ['Contabilitate', 'Accounting', 'balanță de verificare pentru 8 conturi, cu solduri inițiale, rulaje debit și credit și solduri finale', 'trial balance for 8 accounts, with opening balances, debit and credit turnover and closing balances'],
      ['TVA', 'VAT', 'decont TVA lunar, cu cota de TVA ca intrare separată pe care o completez eu', 'monthly VAT return, with the VAT rate as a separate input that I fill in'],
      ['Facturare', 'Invoicing', 'factură cu 5 produse, cantitate, preț unitar, cota de TVA ca intrare, subtotal, TVA și total', 'invoice with 5 products, quantity, unit price, the VAT rate as an input, subtotal, VAT and total'],
      ['Credit', 'Loan', 'credit de 50.000 lei pe 5 ani, cu dobânda anuală ca intrare, rata lunară și totalul de plată', 'loan of 50,000 over 5 years, with the yearly interest as an input, monthly payment and total paid'],
      ['Ore lucrate', 'Hours worked', 'pontaj lunar: ore pe zi, tarif pe oră, total ore și total de facturat', 'monthly timesheet: hours per day, hourly rate, total hours and amount to invoice'],
      ['Buget', 'Budget', 'buget lunar cu venituri și cheltuieli pe categorii, total și economii', 'monthly budget with income and expenses by category, total and savings'],
    ],
    intrebare: [
      ['Înțelegere', 'Understanding', 'Explică pe scurt ce calculează fișierul și de ce intrări depinde rezultatul final.', 'Briefly explain what the file calculates and which inputs the final result depends on.'],
      ['Verificare', 'Checking', 'Sunt formule cu erori sau care par greșite? Spune celula și de ce.', 'Are there formulas with errors or that look wrong? Give the cell and why.'],
      ['Ce-ar fi dacă', 'What if', 'Ce se întâmplă cu [{E}] dacă dublez prima intrare?', 'What happens to [{E}] if I double the first input?'],
    ],
    rAIcerere: [
      ['Grupare', 'Grouping', 'grupează pe Luna, suma Valoare', 'group by Month, sum of Amount'],
      ['Dată', 'Date', 'luna din Data', 'month from Date'],
      ['Filtru', 'Filter', 'doar rândurile cu Valoare peste 1000', 'only rows with Amount over 1000'],
      ['TVA', 'VAT', 'calculează TVA din Valoare cu cota din coloana Cota', 'calculate VAT from Amount with the rate from the Rate column'],
      ['Top', 'Top', 'primii 10 clienți după suma Valoare', 'top 10 clients by sum of Amount'],
    ],
    agTxt: [
      ['Fișierul', 'The file', 'Ce rezultate am?', 'What are my results?'],
      ['Căutare', 'Search', 'găsește ', 'find '],
      ['Corectură', 'Proofreading', 'corectează: ', 'correct: '],
      ['Corectură', 'Proofreading', 'verifică textele din fișier', 'check the file’s texts'],
      ['Raport', 'Report', 'generează raportul', 'generate the report'],
      ['Formule', 'Formulas', 'explică formulele', 'explain the formulas'],
    ],
  };
  function prompturi(camp, en, eticheta, salvate) {
    const l = (PROMPTURI[camp] || []).map(([tr, te, r, e]) => ({ tip: 'prompt', tema: en ? te : tr, text: (en ? e : r) })).filter(p => eticheta || !p.text.includes('{E}'));
    for (const p of l) p.text = p.text.replace(/\{E\}/g, eticheta || '');
    return [...(salvate || []).filter(s => s.camp === camp).map(s => ({ tip: 'prompt', tema: en ? 'Saved' : 'Salvate', text: s.text, salvat: true })), ...l];
  }
  return { functii, etichete, prompturi, CAMPURI: Object.keys(PROMPTURI) };
})();
if (typeof window !== 'undefined') window.Sugestii = Sugestii;
