// Generator de modele fara AI: modele contabile gata facute, adaptate din cererea scrisa in cuvinte
// (numar de linii, conturi, luni, cote). Merge oriunde, instant, fara internet si fara cheie.
// Intoarce acelasi format ca AI-ul: { titlu, nota, foi: [{ nume, celule: [[adresa, valoare]] }], nume: [{ nume, ref }] }.
const Sabloane = (() => {
  const EN = () => typeof I18n !== 'undefined' && I18n.limba() === 'en';
  const L = (ro, en) => EN() ? en : ro;
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const col = c => { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
  // randuri -> celule: fiecare rand e un array; valorile null/undefined se sar
  const celule = (randuri, r0 = 1) => randuri.flatMap((r, i) => (r || []).map((v, c) => [col(c) + (r0 + i), v]).filter(([, v]) => v !== null && v !== undefined && v !== ''));
  const VERIF = () => L('Cotele, plafoanele și regulile fiscale sunt valori exemplu: verifică-le cu contabilul pentru anul curent, pentru că se schimbă.', 'Rates, caps and tax rules are example values: check them with your accountant for the current year, as they change.');
  const deN = (n, cuv) => `${n} ${n % 100 >= 20 || n % 100 === 0 && n > 0 ? 'de ' : ''}${cuv}`;
  const nr = (t, re, implicit, min, max) => { const m = re.exec(t); const v = m ? Number(String(m[1]).replace(',', '.')) : implicit; return Math.min(max, Math.max(min, isFinite(v) ? v : implicit)); };
  const procent = (t, cuvinte, implicit) => {
    const re = new RegExp(`(?:${cuvinte})\\D{0,25}?(\\d+(?:[.,]\\d+)?)\\s*%|(\\d+(?:[.,]\\d+)?)\\s*%\\s*(?:${cuvinte})`);
    const m = re.exec(t); return m ? Number(String(m[1] || m[2]).replace(',', '.')) / 100 : implicit;
  };

  // ---------------------------------------------------------------- sabloanele
  const S = [];

  S.push({ id: 'factura', ro: 'Factură cu TVA', en: 'Invoice with VAT', cuvinte: /factur|invoice|oferta|quote|deviz/,
    exemplu: () => L('Factură cu 5 linii și TVA 21%', 'Invoice with 5 lines and 21% VAT'),
    fa(t) {
      const n = nr(t, /(\d+)\s*(?:linii|randuri|produse|pozitii|lines|rows|items|products)/, 5, 1, 50);
      const tva = procent(t, 'tva|vat|cota|rate', 0.21);
      const prod = L(['Consultanță', 'Licență software', 'Suport lunar', 'Instruire', 'Transport', 'Materiale', 'Mentenanță', 'Configurare'], ['Consulting', 'Software license', 'Monthly support', 'Training', 'Shipping', 'Materials', 'Maintenance', 'Setup']);
      const r = [[L('Produs / serviciu', 'Item'), L('Cantitate', 'Quantity'), L('Preț unitar fără TVA', 'Unit price excl. VAT'), L('Valoare', 'Amount')]];
      for (let i = 0; i < n; i++) r.push([prod[i % prod.length] + (i >= prod.length ? ' ' + (i + 1) : ''), [10, 1, 4, 2, 1, 6, 3, 1][i % 8], [250, 1200, 150, 400, 80, 35, 300, 500][i % 8], `=ROUND(B${i + 2}*C${i + 2},2)`]);
      const s = n + 3;
      r.push([], [L('Subtotal', 'Subtotal'), null, null, `=SUM(D2:D${n + 1})`], [L('Cota TVA', 'VAT rate'), null, null, tva], [L('TVA', 'VAT'), null, null, `=ROUND(D${s}*D${s + 1},2)`], [L('Total de plată', 'Total due'), null, null, `=D${s}+D${s + 2}`]);
      const f = L('Factura', 'Invoice');
      return { titlu: L(`Factură cu ${n} linii`, `Invoice with ${n} lines`), nota: L('Schimbă cantitățile, prețurile și cota de TVA; totalurile se recalculează.', 'Change quantities, prices and the VAT rate; totals recalculate.') + ' ' + VERIF(),
        foi: [{ nume: f, celule: celule(r) }], nume: [{ nume: L('CotaTVA', 'VatRate'), ref: `${f}!$D$${s + 1}` }, { nume: L('TotalPlata', 'TotalDue'), ref: `${f}!$D$${s + 3}` }] };
    } });

  S.push({ id: 'balanta', ro: 'Balanță de verificare', en: 'Trial balance', cuvinte: /balant|trial balance|verificare|conturi|accounts/,
    exemplu: () => L('Balanță de verificare pentru 8 conturi', 'Trial balance for 8 accounts'),
    fa(t) {
      const lista = [...new Set((t.match(/\b\d{3,4}\b/g) || []).filter(x => !/^20\d\d$/.test(x)))];
      const PC = { 1012: ['Capital subscris vărsat', 'Paid-in capital'], 121: ['Profit sau pierdere', 'Profit or loss'], 401: ['Furnizori', 'Suppliers'], 411: ['Clienți', 'Customers'], 4423: ['TVA de plată', 'VAT payable'],
        4426: ['TVA deductibilă', 'Input VAT'], 4427: ['TVA colectată', 'Output VAT'], 5121: ['Conturi la bănci în lei', 'Bank accounts (RON)'], 5311: ['Casa în lei', 'Cash (RON)'], 607: ['Cheltuieli privind mărfurile', 'Cost of goods'],
        628: ['Alte cheltuieli cu serviciile', 'Other services'], 704: ['Venituri din servicii prestate', 'Service revenue'], 707: ['Venituri din vânzarea mărfurilor', 'Sales of goods'], 371: ['Mărfuri', 'Goods'], 421: ['Personal – salarii datorate', 'Salaries payable'] };
      const n = lista.length ? Math.min(lista.length, 40) : nr(t, /(\d+)\s*(?:conturi|accounts)/, 8, 2, 40);
      const implicit = ['1012', '371', '401', '411', '4426', '4427', '5121', '607', '628', '707', '704', '5311', '121', '4423', '421'];
      const conturi = (lista.length ? lista : implicit).slice(0, n);
      while (conturi.length < n) conturi.push(String(600 + conturi.length));
      // date exemplu echilibrate: fiecare suma apare o data pe debit si o data pe credit
      const si = conturi.map(() => [0, 0]), rl = conturi.map(() => [0, 0]);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, v = 1000 * (i + 2), w = 700 * (i + 3); si[i][0] += v; si[j][1] += v; rl[i][0] += w; rl[(i + 2) % n][1] += w; }
      const r = [[L('Cont', 'Account'), L('Denumire', 'Name'), L('Sold inițial debit', 'Opening debit'), L('Sold inițial credit', 'Opening credit'), L('Rulaj debit', 'Debit turnover'), L('Rulaj credit', 'Credit turnover'), L('Sold final debit', 'Closing debit'), L('Sold final credit', 'Closing credit')]];
      conturi.forEach((c, i) => { const k = i + 2; r.push([c, (PC[c] || [L('Cont ' + c, 'Account ' + c), 'Account ' + c])[EN() ? 1 : 0], si[i][0], si[i][1], rl[i][0], rl[i][1], `=MAX(C${k}-D${k}+E${k}-F${k},0)`, `=MAX(D${k}-C${k}+F${k}-E${k},0)`]); });
      const tr = n + 2;
      r.push([L('Total', 'Total'), null, `=SUM(C2:C${n + 1})`, `=SUM(D2:D${n + 1})`, `=SUM(E2:E${n + 1})`, `=SUM(F2:F${n + 1})`, `=SUM(G2:G${n + 1})`, `=SUM(H2:H${n + 1})`], [],
        [L('Verificare', 'Check'), `=IF(AND(ROUND(C${tr}-D${tr},2)=0,ROUND(E${tr}-F${tr},2)=0,ROUND(G${tr}-H${tr},2)=0),"${L('Echilibrată', 'Balanced')}","${L('Neechilibrată', 'Not balanced')}")`]);
      const f = L('Balanta', 'TrialBalance');
      return { titlu: L(`Balanță de verificare, ${n} conturi`, `Trial balance, ${n} accounts`), nota: L('Pune soldurile și rulajele tale; soldurile finale, totalurile și verificarea egalității se calculează singure. Conturile de tip bifuncțional pot avea sold pe ambele părți: verifică-le.', 'Enter your balances and turnovers; closing balances, totals and the balance check calculate themselves. Dual-nature accounts may have balances on both sides: check them.'),
        foi: [{ nume: f, celule: celule(r) }], nume: [{ nume: L('Verificare', 'Check'), ref: `${f}!$B$${tr + 2}` }] };
    } });

  S.push({ id: 'salariu', ro: 'Salariu brut → net', en: 'Gross → net salary', cuvinte: /salari|leafa|brut|net pay|payroll|gross/,
    exemplu: () => L('Salariu net din brut 8000 lei', 'Net salary from 8000 gross'),
    fa(t) {
      const brut = nr(t, /(\d{3,6}(?:[.,]\d+)?)\s*(?:lei|ron|brut|gross)?/, 8000, 0, 1e7);
      const r = [[L('Intrări', 'Inputs')], [L('Salariu brut', 'Gross salary'), brut], [L('Cota CAS (pensie)', 'Pension contribution rate'), 0.25], [L('Cota CASS (sănătate)', 'Health contribution rate'), 0.10],
        [L('Cota impozit pe venit', 'Income tax rate'), 0.10], [L('Deducere personală', 'Personal deduction'), 0], [L('Cota CAM (angajator)', 'Employer contribution rate'), 0.0225], [],
        [L('Rezultate', 'Results')], [L('CAS', 'Pension contribution'), '=ROUND(B2*B3,0)'], [L('CASS', 'Health contribution'), '=ROUND(B2*B4,0)'],
        [L('Baza de impozitare', 'Taxable base'), '=MAX(B2-B10-B11-B6,0)'], [L('Impozit pe venit', 'Income tax'), '=ROUND(B12*B5,0)'], [L('Salariu net', 'Net salary'), '=B2-B10-B11-B13'],
        [L('CAM', 'Employer contribution'), '=ROUND(B2*B7,0)'], [L('Cost total angajator', 'Total employer cost'), '=B2+B15']];
      const f = L('Salariu', 'Salary');
      return { titlu: L('Salariu brut → net', 'Gross → net salary'), nota: L('Deducerea personală depinde de salariu și de persoanele în întreținere; pune valoarea ta. Unele categorii au scutiri (IT, construcții, agricultură etc.).', 'The personal deduction depends on salary and dependants; enter yours. Some sectors have exemptions.') + ' ' + VERIF(),
        foi: [{ nume: f, celule: celule(r) }], nume: [{ nume: L('Brut', 'Gross'), ref: `${f}!$B$2` }, { nume: 'Net', ref: `${f}!$B$14` }, { nume: L('CostTotal', 'TotalCost'), ref: `${f}!$B$16` }] };
    } });

  S.push({ id: 'pfa', ro: 'Impozit PFA, sistem real', en: 'Sole trader tax (real system)', cuvinte: /\bpfa\b|impozit|sistem real|cas\b|cass|sole trader|self.employed|freelanc/,
    exemplu: () => L('Impozit PFA sistem real, venit 120000', 'Sole trader tax, income 120000'),
    fa(t) {
      const venit = nr(t, /(?:venit|venituri|income|incasari)\D{0,12}(\d{4,8})/, 120000, 0, 1e9);
      const ch = nr(t, /(?:cheltuieli|expenses|costs)\D{0,12}(\d{3,8})/, Math.round(venit * 0.2), 0, 1e9);
      const r = [[L('Intrări', 'Inputs')], [L('Venituri brute', 'Gross income'), venit], [L('Cheltuieli deductibile', 'Deductible expenses'), ch], [L('Salariu minim brut (anul de calcul)', 'Gross minimum wage (tax year)'), 4050],
        [L('Cota CAS', 'Pension rate'), 0.25], [L('Cota CASS', 'Health rate'), 0.10], [L('Cota impozit', 'Income tax rate'), 0.10],
        [L('CAS: prag 1 (nr. salarii minime)', 'Pension: threshold 1 (× min. wage)'), 12], [L('CAS: prag 2 (nr. salarii minime)', 'Pension: threshold 2 (× min. wage)'), 24],
        [L('CASS: bază minimă (nr. salarii minime)', 'Health: minimum base (× min. wage)'), 6], [L('CASS: bază maximă (nr. salarii minime)', 'Health: maximum base (× min. wage)'), 72], [],
        [L('Rezultate', 'Results')], [L('Venit net', 'Net income'), '=MAX(B2-B3,0)'],
        [L('Baza CAS', 'Pension base'), '=IF(B14>=B9*B4,B9*B4,IF(B14>=B8*B4,B8*B4,0))'], [L('CAS', 'Pension contribution'), '=ROUND(B15*B5,0)'],
        [L('Baza CASS', 'Health base'), '=MIN(MAX(B14,B10*B4),B11*B4)'], [L('CASS', 'Health contribution'), '=ROUND(B17*B6,0)'],
        [L('Venit impozabil', 'Taxable income'), '=MAX(B14-B16-B18,0)'], [L('Impozit pe venit', 'Income tax'), '=ROUND(B19*B7,0)'],
        [L('Total de plată la stat', 'Total payable to the state'), '=B16+B18+B20'], [L('Rămâne după taxe', 'Left after taxes'), '=B14-B21']];
      const f = 'PFA';
      return { titlu: L('Impozit PFA, sistem real', 'Sole trader tax, real system'), nota: L('Pragurile CAS/CASS și salariul minim sunt intrări separate. Regulile (praguri, deductibilitatea CAS/CASS din baza impozitului, plafoane) s-au schimbat des.', 'CAS/CASS thresholds and the minimum wage are separate inputs. These rules have changed often.') + ' ' + VERIF(),
        foi: [{ nume: f, celule: celule(r) }], nume: [{ nume: L('VenitNet', 'NetIncome'), ref: 'PFA!$B$14' }, { nume: L('TotalTaxe', 'TotalTaxes'), ref: 'PFA!$B$21' }] };
    } });

  S.push({ id: 'amortizare', ro: 'Amortizare liniară', en: 'Straight-line depreciation', cuvinte: /amortiz|deprecia|mijloc fix|fixed asset/,
    exemplu: () => L('Amortizare liniară 36 de luni, valoare 24000', 'Straight-line depreciation, 36 months, value 24000'),
    fa(t) {
      const luni = nr(t, /(\d+)\s*(?:de\s*)?(?:luni|months)/, 36, 1, 600);
      const ani = /(\d+)\s*(?:de\s*)?(?:ani|years)/.exec(t);
      const durata = ani ? Math.min(600, Number(ani[1]) * 12) : luni;
      const val = nr(t, /(?:valoare|value|cost|pret)\D{0,10}(\d{3,9})/, 24000, 1, 1e10);
      const plan = Math.min(durata, 120);
      const r = [[L('Valoare de intrare', 'Acquisition value'), val], [L('Durata (luni)', 'Useful life (months)'), durata], [L('Amortizare lunară', 'Monthly depreciation'), '=ROUND(B1/B2,2)'], [],
        [L('Luna', 'Month'), L('Amortizare', 'Depreciation'), L('Amortizare cumulată', 'Accumulated'), L('Valoare rămasă', 'Net book value')]];
      for (let i = 1; i <= plan; i++) { const k = i + 5; r.push([i, `=IF(A${k}<$B$2,$B$3,IF(A${k}=$B$2,ROUND($B$1-$B$3*($B$2-1),2),0))`, `=SUM(B$6:B${k})`, `=$B$1-C${k}`]); }
      const f = L('Amortizare', 'Depreciation');
      return { titlu: L(`Amortizare liniară, ${deN(durata, 'luni')}`, `Straight-line depreciation, ${durata} months`), nota: (plan < durata ? L(`Planul arată primele ${deN(plan, 'luni')}. `, `The plan shows the first ${plan} months. `) : '') + L('Ultima lună preia diferența din rotunjiri, ca valoarea rămasă să ajungă la zero. Durata normală de funcționare se ia din catalogul mijloacelor fixe.', 'The last month absorbs rounding so the net book value reaches zero.'),
        foi: [{ nume: f, celule: celule(r) }], nume: [{ nume: L('AmortizareLunara', 'MonthlyDepreciation'), ref: `${f}!$B$3` }] };
    } });

  S.push({ id: 'buget', ro: 'Buget lunar pe 12 luni', en: '12-month budget', cuvinte: /buget|budget|cheltuieli lunare|cash ?flow/,
    exemplu: () => L('Buget lunar pe 12 luni cu 6 categorii', '12-month budget with 6 categories'),
    fa(t) {
      const k = nr(t, /(\d+)\s*(?:categorii|categories|cheltuieli|expenses)/, 6, 1, 20);
      const luni = nr(t, /(\d+)\s*(?:luni|months)/, 12, 1, 36);
      const cat = L(['Chirie', 'Utilități', 'Transport', 'Mâncare', 'Abonamente', 'Diverse', 'Asigurări', 'Educație', 'Sănătate', 'Vacanțe'], ['Rent', 'Utilities', 'Transport', 'Food', 'Subscriptions', 'Other', 'Insurance', 'Education', 'Health', 'Holidays']);
      const LN = L(['Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun', 'Iul', 'Aug', 'Sep', 'Oct', 'Noi', 'Dec'], ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
      const ant = [L('Categorie', 'Category'), ...Array.from({ length: luni }, (_, i) => LN[i % 12] + (luni > 12 ? ' ' + (Math.floor(i / 12) + 1) : '')), L('Total', 'Total')];
      const C = i => col(i + 1), U = col(luni + 1);
      const r = [ant, [L('Venituri', 'Income'), ...Array.from({ length: luni }, (_, i) => 9000 + (i % 3) * 500), `=SUM(B2:${C(luni - 1)}2)`]];
      for (let j = 0; j < k; j++) r.push([cat[j % cat.length] + (j >= cat.length ? ' ' + (j + 1) : ''), ...Array.from({ length: luni }, (_, i) => [2500, 600, 400, 1800, 150, 300, 200, 250, 150, 500][j % 10] + ((i + j) % 4) * 25), `=SUM(B${j + 3}:${C(luni - 1)}${j + 3})`]);
      const e = k + 2, tc = e + 1;
      r.push([L('Total cheltuieli', 'Total expenses'), ...Array.from({ length: luni + 1 }, (_, i) => `=SUM(${C(i)}3:${C(i)}${e})`)],
        [L('Sold lunar', 'Monthly balance'), ...Array.from({ length: luni + 1 }, (_, i) => `=${C(i)}2-${C(i)}${tc}`)],
        [L('Sold cumulat', 'Cumulative balance'), ...Array.from({ length: luni }, (_, i) => `=SUM($B${tc + 1}:${C(i)}${tc + 1})`)]);
      const f = L('Buget', 'Budget');
      return { titlu: L(`Buget pe ${luni} luni, ${k} categorii`, `${luni}-month budget, ${k} categories`), nota: L('Pune sumele tale pe fiecare lună; totalurile și soldurile se calculează.', 'Enter your amounts for each month; totals and balances calculate.'),
        foi: [{ nume: f, celule: celule(r) }], nume: [{ nume: L('SoldAnual', 'YearBalance'), ref: `${f}!$${U}$${tc + 1}` }] };
    } });

  S.push({ id: 'curs', ro: 'Conversie valutară', en: 'Currency conversion', cuvinte: /curs|valut|euro|eur\b|usd|dolar|exchange|currency|convers/,
    exemplu: () => L('Conversie în lei cu cursul EUR 4,97', 'Convert to RON at EUR rate 4.97'),
    fa(t) {
      const curs = nr(t, /(?:curs|rate|la)\D{0,8}(\d+[.,]\d+)/, 4.97, 0.0001, 1e6);
      const n = nr(t, /(\d+)\s*(?:linii|sume|randuri|lines|amounts|rows)/, 6, 1, 100);
      const r = [[L('Curs (lei pentru 1 unitate)', 'Rate (RON per 1 unit)'), curs], [], [L('Descriere', 'Description'), L('Sumă în valută', 'Foreign amount'), L('Sumă în lei', 'Amount in RON')]];
      for (let i = 0; i < n; i++) r.push([L('Factura ', 'Invoice ') + (i + 1), [1200, 350, 980, 2500, 75, 610][i % 6], `=ROUND(B${i + 4}*$B$1,2)`]);
      r.push([L('Total', 'Total'), `=SUM(B4:B${n + 3})`, `=SUM(C4:C${n + 3})`]);
      const f = L('Conversie', 'Conversion');
      return { titlu: L('Conversie valutară', 'Currency conversion'), nota: L('Pune cursul BNR din ziua tranzacției; pentru facturi cu date diferite, adaugă o coloană de curs pe fiecare rând.', 'Use the official rate of the transaction date; for different dates, add a rate column per row.'),
        foi: [{ nume: f, celule: celule(r) }], nume: [{ nume: L('Curs', 'Rate'), ref: `${f}!$B$1` }, { nume: L('TotalLei', 'TotalRON'), ref: `${f}!$C$${n + 4}` }] };
    } });

  S.push({ id: 'credit', ro: 'Credit cu rate egale', en: 'Loan with equal payments', cuvinte: /credit|imprumut|rata|rate lunare|loan|mortgage|ipotec/,
    exemplu: () => L('Credit 100000 lei, dobândă 7%, 60 de luni', 'Loan 100000, 7% interest, 60 months'),
    fa(t) {
      const suma = nr(t, /(\d{4,9})/, 100000, 1, 1e10);
      const dob = procent(t, 'dobanda|dobinda|interest|dae', 0.07);
      const ani = /(\d+)\s*(?:de\s*)?(?:ani|years)/.exec(t);
      const luni = ani ? Math.min(480, Number(ani[1]) * 12) : nr(t, /(\d+)\s*(?:de\s*)?(?:luni|months)/, 60, 1, 480);
      const r = [[L('Suma împrumutată', 'Loan amount'), suma], [L('Dobânda anuală', 'Annual interest rate'), dob], [L('Număr de luni', 'Number of months'), luni],
        [L('Rata lunară', 'Monthly payment'), '=ROUND(PMT(B2/12,B3,-B1),2)'], [L('Total plătit', 'Total paid'), '=ROUND(B4*B3,2)'], [L('Total dobândă', 'Total interest'), '=B5-B1'], [],
        [L('Luna', 'Month'), L('Rată', 'Payment'), L('Dobândă', 'Interest'), L('Principal', 'Principal'), L('Sold rămas', 'Balance')]];
      for (let i = 1; i <= luni; i++) { const k = i + 8, prev = i === 1 ? '$B$1' : `E${k - 1}`; r.push([i, i === luni ? `=${prev}+C${k}` : '=$B$4', `=ROUND(${prev}*$B$2/12,2)`, `=B${k}-C${k}`, `=ROUND(${prev}-D${k},2)`]); }
      const f = 'Credit';
      return { titlu: L(`Credit ${suma} pe ${deN(luni, 'luni')}`, `Loan ${suma} over ${luni} months`), nota: L('Rată fixă (anuitate), dobândă fixă. Comisioanele și asigurările nu sunt incluse; ultima rată preia diferențele din rotunjiri.', 'Fixed payment (annuity) and fixed rate. Fees and insurance are not included; the last payment absorbs rounding.'),
        foi: [{ nume: f, celule: celule(r) }], nume: [{ nume: L('Rata', 'Payment'), ref: 'Credit!$B$4' }, { nume: L('TotalDobanda', 'TotalInterest'), ref: 'Credit!$B$6' }] };
    } });

  S.push({ id: 'tva', ro: 'Decont TVA lunar', en: 'Monthly VAT return', cuvinte: /decont|tva de plata|tva lunar|vat return|vat payable|deductibil|colectat/,
    exemplu: () => L('Decont TVA: colectată și deductibilă', 'VAT return: output and input VAT'),
    fa(t) {
      const cota = procent(t, 'tva|vat|cota', 0.21);
      const r = [[L('Cota TVA', 'VAT rate'), cota], [], [L('Vânzări (bază impozabilă)', 'Sales (taxable base)'), L('Valoare', 'Amount')], [L('Facturi emise', 'Invoices issued'), 85000], [L('Avansuri încasate', 'Advances received'), 5000], [L('Total bază vânzări', 'Total sales base'), '=SUM(B4:B5)'], [L('TVA colectată', 'Output VAT'), '=ROUND(B6*$B$1,2)'], [],
        [L('Achiziții (bază)', 'Purchases (base)'), L('Valoare', 'Amount')], [L('Mărfuri și materiale', 'Goods and materials'), 30000], [L('Servicii', 'Services'), 12000], [L('Mijloace fixe', 'Fixed assets'), 8000], [L('Total bază achiziții', 'Total purchases base'), '=SUM(B10:B12)'], [L('TVA deductibilă', 'Input VAT'), '=ROUND(B13*$B$1,2)'], [],
        [L('TVA de plată', 'VAT payable'), '=MAX(B7-B14,0)'], [L('TVA de recuperat', 'VAT refundable'), '=MAX(B14-B7,0)']];
      const f = 'TVA';
      return { titlu: L('Decont TVA lunar', 'Monthly VAT return'), nota: L('Model simplificat, cu o singură cotă. Cotele reduse, taxarea inversă și operațiunile scutite trebuie tratate separat.', 'Simplified model with one rate. Reduced rates, reverse charge and exempt supplies need separate handling.') + ' ' + VERIF(),
        foi: [{ nume: f, celule: celule(r) }], nume: [{ nume: L('TVAdePlata', 'VatPayable'), ref: 'TVA!$B$16' }, { nume: L('TVAdeRecuperat', 'VatRefundable'), ref: 'TVA!$B$17' }] };
    } });

  S.push({ id: 'ore', ro: 'Facturare pe ore', en: 'Hourly billing', cuvinte: /\bore\b|orar|pontaj|tarif|hourly|hours|timesheet|zile lucrate/,
    exemplu: () => L('Facturare pe ore, tarif 150 lei/oră, 8 ore pe zi', 'Hourly billing, 150/hour, 8 hours a day'),
    fa(t) {
      const tarif = nr(t, /(\d+(?:[.,]\d+)?)\s*(?:lei|ron|eur|€|\$)?\s*\/\s*(?:ora|h|hour)|(?:tarif|rate)\D{0,8}(\d+(?:[.,]\d+)?)/, 150, 0, 1e6);
      const pe = nr(t, /(\d+)\s*(?:ore|h|hours)\s*(?:pe|\/|a|per)\s*(?:zi|day)/, 8, 1, 24);
      const tva = procent(t, 'tva|vat', 0);
      const r = [[L('Tarif pe oră', 'Hourly rate'), tarif], [L('Ore pe zi (implicit)', 'Hours per day (default)'), pe], [L('Cota TVA (0 dacă nu ești plătitor)', 'VAT rate (0 if not registered)'), tva], [],
        [L('Data', 'Date'), L('Ore', 'Hours'), L('Valoare', 'Amount')]];
      const zile = [2, 3, 4, 5, 6, 9, 10, 11, 12, 13];
      zile.forEach((z, i) => { const k = i + 6; r.push([`2026-12-${String(z).padStart(2, '0')}`, '=$B$2', `=ROUND(B${k}*$B$1,2)`]); });
      const e = zile.length + 5;
      r.push([L('Total', 'Total'), `=SUM(B6:B${e})`, `=SUM(C6:C${e})`], [L('TVA', 'VAT'), null, `=ROUND(C${e + 1}*$B$3,2)`], [L('Total de facturat', 'Total to invoice'), null, `=C${e + 1}+C${e + 2}`]);
      const f = L('Ore', 'Hours');
      return { titlu: L('Facturare pe ore', 'Hourly billing'), nota: L('Pe fiecare zi poți scrie direct numărul de ore în locul formulei (de ex. 4 pentru o zi scurtă sau 8 pentru sâmbătă).', 'For each day you can type the hours instead of the formula.'),
        foi: [{ nume: f, celule: celule(r) }], nume: [{ nume: L('TotalFactura', 'InvoiceTotal'), ref: `${f}!$C$${e + 3}` }] };
    } });

  S.push({ id: 'economii', ro: 'Economii cu dobândă', en: 'Savings with interest', cuvinte: /economi|depozit|savings|deposit|dobanda compusa|compound/,
    exemplu: () => L('Depozit 20000 lei, dobândă 5%, 3 ani', 'Deposit 20000, 5% interest, 3 years'),
    fa(t) {
      const suma = nr(t, /(\d{3,9})/, 20000, 0, 1e10);
      const dob = procent(t, 'dobanda|interest|randament|yield', 0.05);
      const ani = nr(t, /(\d+)\s*(?:de\s*)?(?:ani|years)/, 3, 1, 50);
      const lunar = nr(t, /(?:lunar|monthly|pe luna|per month)\D{0,10}(\d{2,7})/, 0, 0, 1e8);
      const r = [[L('Sumă inițială', 'Initial amount'), suma], [L('Dobândă anuală', 'Annual interest'), dob], [L('Depunere lunară', 'Monthly deposit'), lunar], [L('Impozit pe dobândă', 'Tax on interest'), 0.10], [],
        [L('An', 'Year'), L('Sold la început', 'Opening balance'), L('Depuneri', 'Deposits'), L('Dobândă brută', 'Gross interest'), L('Impozit', 'Tax'), L('Sold la sfârșit', 'Closing balance')]];
      for (let i = 1; i <= ani; i++) { const k = i + 6, s0 = i === 1 ? '$B$1' : `F${k - 1}`; r.push([i, `=${s0}`, '=$B$3*12', `=ROUND(B${k}*$B$2+C${k}*$B$2/2,2)`, `=ROUND(D${k}*$B$4,2)`, `=B${k}+C${k}+D${k}-E${k}`]); }
      const f = L('Economii', 'Savings');
      return { titlu: L(`Economii pe ${ani} ani`, `Savings over ${ani} years`), nota: L('Dobânda pe depunerile din an e aproximată la jumătate de an. Impozitul pe dobândă e o intrare separată.', 'Interest on deposits made during the year is approximated at half a year.') + ' ' + VERIF(),
        foi: [{ nume: f, celule: celule(r) }], nume: [{ nume: L('SoldFinal', 'FinalBalance'), ref: `${f}!$F$${ani + 6}` }] };
    } });

  // ---------------------------------------------------------------- alegere
  function alege(cerere) {
    const t = norm(cerere);
    let best = null, scor = 0;
    for (const s of S) {
      const m = t.match(new RegExp(s.cuvinte.source, 'g'));
      const sc = (m ? m.length * 2 : 0) + (norm(s.ro).split(' ').concat(norm(s.en).split(' ')).filter(w => w.length > 3 && t.includes(w)).length);
      if (sc > scor) { scor = sc; best = s; }
    }
    return scor > 0 ? best : null;
  }

  function genereaza(cerere) {
    const s = alege(cerere);
    if (!s) return null;
    const j = s.fa(norm(cerere));
    return { ...j, sablon: s.id };
  }

  const lista = () => S.map(s => ({ id: s.id, titlu: EN() ? s.en : s.ro, exemplu: s.exemplu() }));
  return { genereaza, alege, lista };
})();
if (typeof window !== "undefined") window.Sabloane = Sabloane;
if (typeof module !== 'undefined') module.exports = { Sabloane };
