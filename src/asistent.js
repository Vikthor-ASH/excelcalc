// Asistent de formule: din cuvinte sau dintr-o formula lipita -> reguli corecte, fara lucru manual.
// Merge offline (interpretor propriu) si, cand exista, foloseste si AI-ul (window.AI).
const Asistent = (() => {
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const litera = c => { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
  const index = L => { let n = 0; for (const ch of L) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };

  // ---------- 1. curatarea unei formule lipite ----------
  // nume de functii din alte limbi ale Excel-ului (Excel in romana pastreaza de regula numele englezesti)
  const FN = { SUMA: 'SUM', 'SUMA.DACA': 'SUMIF', DACA: 'IF', MEDIE: 'AVERAGE', ROTUNJ: 'ROUND', ROTUNJIRE: 'ROUND', CONTOR: 'COUNT',
    'CONTOR.DACA': 'COUNTIF', MAXIM: 'MAX', MINIM: 'MIN', STANGA: 'LEFT', DREAPTA: 'RIGHT', SI: 'AND', SAU: 'OR', AZI: 'TODAY',
    'CAUTARE.V': 'VLOOKUP', SUMME: 'SUMME', WENN: 'IF', RUNDEN: 'ROUND', SOMME: 'SUM', SI_: 'IF' };
  function curata(text) {
    let f = String(text || '').trim().replace(/^[„"“]|[”"]$/g, '').replace(/[\u2212\u2013]/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
    if (f.startsWith('=')) f = f.slice(1);
    const note = [];
    const bucati = f.split(/("(?:[^"]|"")*")/);
    const areDouaPuncte = bucati.some((b, i) => i % 2 === 0 && b.includes(';'));
    const out = bucati.map((b, i) => {
      if (i % 2) return b;
      if (areDouaPuncte) b = b.replace(/(\d),(\d)/g, '$1.$2').replace(/;/g, ',');
      return b.replace(/\b([A-ZĂÂÎȘȚa-zăâîșț][A-Za-zĂÂÎȘȚăâîșț_.]*)\s*\(/g, (m, n) => {
        const k = norm(n).toUpperCase();
        if (FN[k] && FN[k] !== n.toUpperCase()) { note.push(`${n} → ${FN[k]}`); return FN[k] + '('; }
        return n.toUpperCase() === n ? m : n.toUpperCase() + '(';
      });
    }).join('');
    if (areDouaPuncte) note.unshift('separatorul „;” și virgula zecimală au fost convertite');
    return { formula: out, note };
  }

  // ---------- 2. formula Excel cu adrese -> formula pe coloane ----------
  // E2 -> [Valoare], E:E sau E2:E100 -> {Valoare}
  function laColoane(formula, antete) {
    const note = [], erori = [];
    const numeCol = L => { const i = index(L); return antete[i] ? antete[i] : null; };
    const bucati = formula.split(/("(?:[^"]|"")*")/);
    const out = bucati.map((b, k) => k % 2 ? b : b
      .replace(/(?<![\w.$\]])\$?([A-Z]{1,3})\$?\d*:\$?([A-Z]{1,3})\$?\d*(?![\w(])/g, (m, a, z) => {
        if (a !== z) { erori.push(`Zona ${m} cuprinde mai multe coloane.`); return m; }
        const n = numeCol(a); if (!n) { erori.push(`Coloana ${a} nu există în tabel.`); return m; }
        note.push(`${m} → {${n}}`); return `{${n}}`;
      })
      .replace(/(?<![\w.:\]{])(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\w(:])/g, (m, d1, L, d2, r) => {
        const n = numeCol(L); if (!n) { erori.push(`Coloana ${L} nu există în tabel.`); return m; }
        if (d2) { erori.push(`${m} e o celulă fixă din afara tabelului. Scrie direct valoarea ei în formulă.`); return m; }
        note.push(`${m} → [${n}]`); return `[${n}]`;
      })).join('');
    return { formula: out, note, erori };
  }

  // ---------- 3a. engleza -> cuvintele cheie romanesti (ca interpretorul sa inteleaga ambele limbi) ----------
  const EN = [
    ['starts with|begins with', 'incepe cu'], ['contains|includes', 'contine'],
    ['greater than or equal to|at least', 'cel putin'], ['less than or equal to|at most', 'cel mult'],
    ['is greater than|greater than|more than|bigger than|above|over', 'mai mare decat'], ['is less than|less than|smaller than|below|under', 'mai mic decat'],
    ['is not equal to|not equal to|is different from|different from|is not', 'diferit de'], ['is equal to|equal to|equals', 'egal cu'],
    ['without vat|excluding vat|excl\\.? vat|net of vat|ex vat', 'fara tva'], ['with vat|including vat|incl\\.? vat|gross', 'cu tva'], ['vat', 'tva'],
    ['share of total|percent of total|percentage of total|% of total', 'pondere'], ['discount', 'reducere'], ['increase|markup|mark up', 'majorare'], ['commission', 'comision'],
    ['difference between|difference', 'diferenta'], ['subtract', 'scade'], ['multiplied by|multiply|times', 'ori'], ['divided by|divide', 'impartit la'], ['ratio', 'raport'],
    ['average|mean', 'media'], ['sum of|total of|sum', 'suma'], ['count of|number of|count', 'numar'], ['minimum', 'minim'], ['maximum', 'maxim'],
    ['group by|group on|grouped by', 'grupeaza pe'], ['sort by|order by|sorted by', 'sorteaza dupa'], ['descending|desc', 'descrescator'], ['ascending|asc', 'crescator'],
    ['first', 'primele'], ['round', 'rotunjeste'], ['decimal places|decimals', 'zecimale'], ['exchange rate|rate', 'curs'],
    ['month', 'luna'], ['year', 'anul'], ['day', 'ziua'], ['quarter', 'trimestru'], ['concatenate|join|combine', 'concat'], ['absolute', 'absolut'], ['uppercase', 'majuscule'],
    ['only|keep', 'doar'], ['remove|exclude|drop|delete|ignore', 'elimina'], ['rows|lines', 'randurile'], ['where', 'unde'], ['empty|blank', 'gol'],
    ['if', 'daca'], ['then', 'atunci'], ['else|otherwise', 'altfel'], ['for', 'pentru'], ['from|of', 'din'], ['and', 'si'], ['add', 'aduna'],
    ['calculate|compute', 'calculeaza'], ['put', 'pune'], ['in cell', 'in celula'], ['named|called', 'numita']
  ].map(([en, ro]) => [new RegExp(`(^|[^\\p{L}\\d])(?:${en})(?=$|[^\\p{L}\\d])`, 'giu'), `$1${ro}`]);
  function enRo(text, protejate) {
    let t = String(text);
    const scut = [];
    const pune = x => { scut.push(x); return `\u0001${scut.length - 1}\u0002`; };
    t = t.replace(/"[^"]*"|„[^”]*”|\[[^\]]*\]|\{[^}]*\}/g, pune);
    for (const c of [...(protejate || [])].sort((a, b) => b.length - a.length)) {
      if (!c) continue;
      t = t.replace(new RegExp(`(^|[^\\p{L}\\d])(${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=$|[^\\p{L}\\d])`, 'giu'), (m, a, x) => a + pune(x));
    }
    for (const [re, r] of EN) t = t.replace(re, r);
    return t.replace(/\u0001(\d+)\u0002/g, (m, i) => scut[i]);
  }
  const NUME_EN = [[/^TVA$/, 'VAT'], [/^TVA (.+)$/, 'VAT $1'], [/^Luna$/, 'Month'], [/^Anul$/, 'Year'], [/^Ziua$/, 'Day'], [/^Trimestru$/, 'Quarter'], [/^Categorie$/, 'Category'],
    [/^Media$/, 'Average'], [/^(.+) fără TVA$/, '$1 excl. VAT'], [/^(.+) cu TVA$/, '$1 incl. VAT'], [/^Pondere (.+) %$/, '$1 share %'], [/^(.+) după reducere$/, '$1 after discount'],
    [/^(.+) majorat$/, '$1 increased'], [/^(.+) rotunjit$/, '$1 rounded'], [/^(.+) în valută$/, '$1 in currency'], [/^(.+) în lei$/, '$1 in RON'], [/^Calcul (\d+)$/, 'Calculation $1'],
    [/^Doar (.+)$/, 'Only $1'], [/^Fără (.+)$/, 'No $1'], [/^(.+) absolut$/, '$1 absolute'], [/^(.+) MAJUSCULE$/, '$1 UPPERCASE']];
  const enUI = () => typeof I18n !== 'undefined' && I18n.limba() === 'en';
  const numeLimba = n => { if (!enUI()) return n; for (const [re, r] of NUME_EN) if (re.test(n)) return n.replace(re, r); return n; };

  // ---------- 3. intelegerea textului (offline) ----------
  function gasesteColoane(text, coloane) {
    const t = ' ' + norm(text) + ' ';
    const gasite = [];
    for (const c of [...coloane].sort((a, b) => b.length - a.length)) {
      const n = norm(c);
      if (!n) continue;
      let i = t.indexOf(n);
      while (i >= 0) {
        const inainte = t[i - 1], dupa = t[i + n.length];
        if (!/[a-z0-9]/.test(inainte || ' ') && !/[a-z0-9]/.test(dupa || ' ') && !gasite.some(g => i < g.i + g.n && g.i < i + n.length)) { gasite.push({ c, i, n: n.length }); break; }
        i = t.indexOf(n, i + 1);
      }
    }
    // [Nume] sau "Nume" scrise explicit
    for (const m of String(text).matchAll(/[\[„"]([^\]”"]+)[\]”"]/g)) {
      const c = coloane.find(x => norm(x) === norm(m[1]));
      if (c && !gasite.some(g => g.c === c)) gasite.push({ c, i: t.indexOf(norm(m[1])), n: m[1].length });
    }
    return gasite.sort((a, b) => a.i - b.i).map(g => g.c);
  }
  const procent = t => { const m = norm(t).match(/(\d+(?:[.,]\d+)?)\s*(%|la suta|procent)/); return m ? Number(m[1].replace(',', '.')) / 100 : null; };
  const numar = t => { const m = norm(t).match(/(?:^|[^\w])(-?\d+(?:[.,]\d+)?)(?![\w%])/); return m ? Number(m[1].replace(',', '.')) : null; };
  const zecimale = t => { const m = norm(t).match(/(\d+)\s*zecimal/); return m ? Number(m[1]) : 2; };
  const valoareText = v => isFinite(Number(v)) && String(v).trim() !== '' ? String(Number(v)) : `"${String(v).replace(/"/g, '""')}"`;
  const OPS = [[/mai mare sau egal|>=|cel putin|minim/, '>='], [/mai mic sau egal|<=|cel mult|maxim/, '<='], [/mai mare|peste|>/, '>'], [/mai mic|sub|</, '<'],
               [/diferit|nu este|nu e|!=|<>/, '<>'], [/egal|este|=|e /, '=']];
  const op = t => { const n = norm(t); for (const [r, o] of OPS) if (r.test(n)) return o; return null; };

  // "Valoare > 1000", "Tip este Venit" -> { o: '>', v: '1000' }
  function conditie(fraza, c) {
    const f = String(fraza), i = norm(f).indexOf(norm(c));
    if (i < 0) return null;
    const rest = f.slice(i + c.length);
    const m = rest.match(/^\s*(?:care\s+)?(?:(>=|<=|<>|!=|>|<|=)|(este mai mare sau egal(?: cu)?|mai mare sau egal(?: cu)?|este mai mic sau egal(?: cu)?|mai mic sau egal(?: cu)?|este mai mare (?:decât|decat|ca)|mai mare (?:decât|decat|ca)|este mai mic (?:decât|decat|ca)|mai mic (?:decât|decat|ca)|peste|sub|cel puțin|cel putin|cel mult|diferit de|nu este|este egal cu|egal cu|este|e|de))\s*["„]?(.+?)["”]?\s*(?:atunci.*)?$/i);
    if (!m) return null;
    const o = m[1] ? (m[1] === '!=' ? '<>' : m[1]) : op(m[2]);
    return { o, v: m[3].replace(/\s+(atunci|=>|->).*$/i, '').trim() };
  }

  function numeNou(text, implicit) {
    const m = String(text).match(/(?:numit[aă]?|cu numele|coloana)\s+[„"]?([A-Za-zĂÂÎȘȚăâîșț0-9 _-]{2,30}?)[”"]?(?:\s*$|,|\.|\s+(?:din|ca|=|care))/i);
    return m ? m[1].trim() : implicit;
  }

  // o propozitie -> o regula
  function oRegula(fraza, coloane) {
    const t = norm(fraza);
    const C = gasesteColoane(fraza, coloane);
    const p = procent(fraza);
    // formula lipita sau scrisa direct
    const eq = fraza.match(/^\s*([A-Za-zĂÂÎȘȚăâîșț0-9 _-]{1,40}?)\s*=\s*(.+)$/);
    if (/^\s*=/.test(fraza) || (/[\[\]{}]/.test(fraza) && /[*+\/-]|\(/.test(fraza))) return null;
    if (eq && !/[<>!]$/.test(eq[1]) && /[\[\]*+\/-]|\(/.test(eq[2])) {
      const nume = eq[1].trim(), expr = eq[2].trim();
      let f = expr;
      for (const c of [...coloane].sort((a, b) => b.length - a.length)) f = f.replace(new RegExp(`(?<![\\[\\w])${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\]\\w])`, 'gi'), `[${c}]`);
      return { tip: 'calcul', nume, formula: curata(f).formula, explicatie: `${nume} = ${f}` };
    }
    // filtre
    if (/\b(doar|numai|pastreaza|filtr|exclude|elimina|scoate|fara randuri|ignora)\b/.test(t) && C.length) {
      const c = C[0];
      const negat = /\b(exclude|elimina|scoate|ignora)\b/.test(t);
      if (/\b(gol|goale|lipsa|necompletat)/.test(t)) return { tip: 'filtru', nume: negat ? `Fără ${c} gol` : `Doar ${c} gol`, formula: negat ? `[${c}]<>""` : `[${c}]=""`, explicatie: (negat ? 'Elimină' : 'Păstrează') + ` rândurile cu ${c} gol` };
      const inc = t.match(/incep[e]? cu\s+["„]?([^\s"”,.]+)/);
      if (inc) { const v = inc[1]; const f = `LEFT([${c}],${v.length})="${v}"`; return { tip: 'filtru', nume: `${negat ? 'Fără' : 'Doar'} ${c} ${v}…`, formula: negat ? `NOT(${f})` : f, explicatie: `${negat ? 'Elimină' : 'Păstrează'} rândurile unde ${c} începe cu ${v}` }; }
      const cont = t.match(/contine\s+["„]?([^"”,.]+?)["”]?(?:$|,|\.)/);
      if (cont) { const f = `ISNUMBER(SEARCH("${cont[1].trim()}",[${c}]))`; return { tip: 'filtru', nume: `${negat ? 'Fără' : 'Doar'} ${c} cu „${cont[1].trim()}”`, formula: negat ? `NOT(${f})` : f, explicatie: `${negat ? 'Elimină' : 'Păstrează'} rândurile unde ${c} conține „${cont[1].trim()}”` }; }
      const cd = conditie(fraza, c);
      let o = cd ? cd.o : '=';
      let v = cd ? cd.v : (/\bzero\b|\b0\b/.test(t) ? '0' : null);
      if (v === null) return null;
      if (/\bzero\b/.test(norm(v))) v = '0';
      if (negat && o === '=') o = '<>'; else if (negat) o = { '>': '<=', '<': '>=', '>=': '<', '<=': '>', '<>': '=' }[o] || o;
      return { tip: 'filtru', nume: `${c} ${o} ${v}`, formula: `[${c}]${o}${valoareText(v)}`, explicatie: `Păstrează rândurile unde ${c} ${o} ${v}` };
    }
    // TVA
    if (/\btva\b/.test(t) && C.length) {
      const c = C[0], cota = p ?? 0.21;
      if (/\b(fara|din pretul cu|extrage|inclus|contine)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${c} fără TVA`), formula: `ROUND([${c}]/${1 + cota},2)`, explicatie: `${c} fără TVA (cota ${Math.round(cota * 100)}%)` };
      if (/\b(cu tva|total|plus|adauga)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${c} cu TVA`), formula: `ROUND([${c}]*${1 + cota},2)`, explicatie: `${c} cu TVA (cota ${Math.round(cota * 100)}%)` };
      return { tip: 'calcul', nume: numeNou(fraza, C.length > 1 ? `TVA ${c}` : 'TVA'), formula: `ROUND([${c}]*${cota},2)`, explicatie: `TVA ${Math.round(cota * 100)}% din ${c}` };
    }
    // procent / pondere din total
    if (/\b(pondere|procent din total|% din total|cota parte|share)\b/.test(t) && C.length) {
      const c = C[0]; return { tip: 'calcul', nume: numeNou(fraza, `Pondere ${c} %`), formula: `IF(SUM({${c}})=0,0,ROUND([${c}]/SUM({${c}})*100,2))`, explicatie: `${c} ca procent din totalul coloanei` };
    }
    if (p !== null && C.length && /\b(din|procent|reducere|discount|majorare|crestere|scade|adauga|comision|cota)\b/.test(t)) {
      const c = C[0];
      if (/\b(reducere|discount|scade|minus)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${c} după reducere`), formula: `ROUND([${c}]*${1 - p},2)`, explicatie: `${c} minus ${p * 100}%` };
      if (/\b(majorare|crestere|adauga|plus)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${c} majorat`), formula: `ROUND([${c}]*${1 + p},2)`, explicatie: `${c} plus ${p * 100}%` };
      return { tip: 'calcul', nume: numeNou(fraza, `${p * 100}% din ${c}`), formula: `ROUND([${c}]*${p},2)`, explicatie: `${p * 100}% din ${c}` };
    }
    // luna / anul / ziua
    if (/\b(luna|anul|an|ziua|trimestru)\b/.test(t) && C.length) {
      const c = C[0];
      if (/trimestru/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, 'Trimestru'), formula: `IF(ISNUMBER([${c}]),"T"&ROUNDUP(MONTH([${c}])/3,0),"T"&ROUNDUP(VALUE(MID([${c}],6,2))/3,0))`, explicatie: `trimestrul din ${c}` };
      if (/\b(anul|an)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, 'Anul'), formula: `IF(ISNUMBER([${c}]),YEAR([${c}]),LEFT([${c}],4))`, explicatie: `anul din ${c}` };
      if (/\bziua\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, 'Ziua'), formula: `IF(ISNUMBER([${c}]),DAY([${c}]),VALUE(MID([${c}],9,2)))`, explicatie: `ziua din ${c}` };
      return { tip: 'calcul', nume: numeNou(fraza, 'Luna'), formula: `IF(ISNUMBER([${c}]),TEXT([${c}],"yyyy-mm"),LEFT([${c}],7))`, explicatie: `luna (an-lună) din ${c}` };
    }
    // daca ... atunci ... altfel
    const daca = fraza.match(/dac[aă]\s+(.+?)\s+(?:atunci|=>|->|,)\s*["„]?(.+?)["”]?\s*(?:,?\s*altfel\s*["„]?(.+?)["”]?)?\s*$/i);
    if (daca && C.length) {
      const c = C[0], cond = norm(daca[1]);
      let test;
      const inc = cond.match(/incep[e]? cu\s+["„]?([^\s"”]+)/);
      if (inc) test = `LEFT([${c}],${inc[1].length})="${inc[1]}"`;
      else if (/contine/.test(cond)) { const w = cond.split('contine')[1].trim().replace(/["„”]/g, ''); test = `ISNUMBER(SEARCH("${w}",[${c}]))`; }
      else { const cd = conditie(daca[1], c); if (!cd) return null; test = `[${c}]${cd.o}${valoareText(cd.v)}`; }
      const da = daca[2].trim(), nu = (daca[3] || '').trim();
      const vv = x => C.slice(1).find(k => norm(k) === norm(x)) ? `[${C.slice(1).find(k => norm(k) === norm(x))}]` : valoareText(x);
      return { tip: 'calcul', nume: numeNou(fraza, 'Categorie'), formula: `IF(${test},${vv(da)},${nu ? vv(nu) : '""'})`, explicatie: `dacă ${daca[1]} atunci ${da}${nu ? ', altfel ' + nu : ''}` };
    }
    // operatii intre coloane
    if (C.length >= 2) {
      const [a, b] = C;
      if (/\b(diferenta|scade|minus|fara)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${a} - ${b}`), formula: `[${a}]-[${b}]`, explicatie: `${a} minus ${b}` };
      if (/\b(inmulte|ori|produs|x)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${a} × ${b}`), formula: `[${a}]*[${b}]`, explicatie: `${a} înmulțit cu ${b}` };
      if (/\b(impart|raport|per|la)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${a} / ${b}`), formula: `IF(OR([${b}]="",[${b}]=0),0,[${a}]/[${b}])`, explicatie: `${a} împărțit la ${b} (0 dacă ${b} e 0)` };
      if (/\b(media|medie)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, 'Media'), formula: `AVERAGE(${C.map(c => `[${c}]`).join(',')})`, explicatie: `media dintre ${C.join(', ')}` };
      if (/\b(concat|lipeste|uneste|combina)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, C.join(' ')), formula: C.map(c => `[${c}]`).join('&" "&'), explicatie: `textul din ${C.join(', ')} unit` };
      if (/\b(aduna|suma|plus|total|adunat)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, 'Total'), formula: `SUM(${C.map(c => `[${c}]`).join(',')})`, explicatie: `suma dintre ${C.join(', ')}` };
    }
    if (C.length === 1) {
      const c = C[0], n = numar(fraza.replace(c, ''));
      if (/\b(rotunj)/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${c} rotunjit`), formula: `ROUND([${c}],${zecimale(t)})`, explicatie: `${c} rotunjit la ${zecimale(t)} zecimale` };
      if (/\b(curs|euro|eur|lei|ron|usd)\b/.test(t) && n) {
        const inLei = /\b(in lei|lei|ron)\b/.test(t) && !/\bin (euro|eur|usd)\b/.test(t);
        return { tip: 'calcul', nume: numeNou(fraza, inLei ? `${c} în lei` : `${c} în valută`), formula: inLei ? `ROUND([${c}]*${n},2)` : `ROUND([${c}]/${n},2)`, explicatie: `${c} ${inLei ? 'înmulțit' : 'împărțit'} la cursul ${n}` };
      }
      if (n !== null && /\b(inmulte|ori)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${c} × ${n}`), formula: `[${c}]*${n}`, explicatie: `${c} × ${n}` };
      if (n !== null && /\b(imparte|impartit)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${c} / ${n}`), formula: `[${c}]/${n}`, explicatie: `${c} / ${n}` };
      if (n !== null && /\b(adauga|plus|aduna)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${c} + ${n}`), formula: `[${c}]+${n}`, explicatie: `${c} + ${n}` };
      if (n !== null && /\b(scade|minus)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${c} - ${n}`), formula: `[${c}]-${n}`, explicatie: `${c} - ${n}` };
      if (/\b(absolut|pozitiv)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${c} absolut`), formula: `ABS([${c}])`, explicatie: `valoarea absolută a lui ${c}` };
      if (/\b(majuscul|litere mari)\b/.test(t)) return { tip: 'calcul', nume: numeNou(fraza, `${c} MAJUSCULE`), formula: `UPPER([${c}])`, explicatie: `${c} cu litere mari` };
      if (/\b(primele|primii)\s+(\d+)/.test(t)) { const k = t.match(/\b(primele|primii)\s+(\d+)/)[2]; return { tip: 'calcul', nume: numeNou(fraza, `${c} (primele ${k})`), formula: `LEFT([${c}],${k})`, explicatie: `primele ${k} caractere din ${c}` }; }
    }
    return null;
  }

  // organizare: "grupeaza pe Luna si Tip, suma Valoare si numar, sorteaza descrescator dupa Suma Valoare"
  function organizare(text, coloane) {
    const t = norm(text), o = {};
    const g = t.match(/grupeaz\w*\s+(?:pe|dupa|după)\s+(.+?)(?:[,.;]|\s+(?:cu|si fa|apoi suma|suma|numar|media|sorteaz)|$)/);
    if (g) o.grupare = gasesteColoane(g[1], coloane).slice(0, 2);
    const ag = [], tAg = t.replace(/sorteaz.*$/, '');
    const F = { suma: /\b(suma|totalul|total|adun)\w*\s+(?:pe\s+|din\s+|lui\s+)?/, numar: /\b(numar|numarul|cate|count)\w*\s+(?:de\s+)?/, medie: /\b(media|medie)\s+(?:pe\s+|lui\s+)?/, min: /\b(minim|minimul|cel mai mic)\s+/, max: /\b(maxim|maximul|cel mai mare)\s+/ };
    for (const [fn, r] of Object.entries(F)) {
      const re = new RegExp(r.source + '([a-z0-9 _%-]+?)(?=[,.;]|\\s+si\\s|\\s+(?:suma|numar|media|minim|maxim|sorteaz)|$)', 'g');
      for (const m of tAg.matchAll(re)) { const c = gasesteColoane(m[2] || m[1], coloane)[0]; if (c && !ag.some(x => x.functie === fn && x.coloana === c)) ag.push({ functie: fn, coloana: c }); }
    }
    if (ag.length) o.agregari = ag;
    const s = t.match(/sorteaz\w*\s+(?:(descrescator|crescator)\s+)?(?:dupa|după|pe)\s+(.+?)(?:\s+(descrescator|crescator))?(?:[,.;]|$)/);
    if (s) {
      const dir = (s[1] || s[3] || 'crescator') === 'descrescator' ? 'desc' : 'asc';
      const tinta = s[2].trim();
      const F2 = { suma: 'Suma', numar: 'Număr', medie: 'Media', min: 'Minim', max: 'Maxim' };
      const a = ag.find(x => norm(tinta).includes(norm(x.coloana)) && norm(tinta).includes(norm(F2[x.functie]).slice(0, 4)));
      o.sortare = { coloana: a ? `${F2[a.functie]} ${a.coloana}` : (gasesteColoane(tinta, coloane)[0] || ''), directie: dir };
    }
    const top = t.match(/\b(?:primele|top)\s+(\d+)/); if (top && /grup|top/.test(t)) o.top = Number(top[1]);
    return Object.keys(o).length ? o : null;
  }

  // textul utilizatorului -> propunere completa (offline)
  function interpreteaza(text, coloane) {
    const reguli = [], neintelese = [];
    let col = [...coloane];
    const pareFormula = l => /^\s*=/.test(l) || (/\b[A-Z]{1,3}\$?\d+\b/.test(l) && /\(/.test(l));
    const fraze = String(text).split(/\n+/).flatMap(l => pareFormula(l) ? [l] : l.split(/;\s*|\.\s+(?=[A-ZĂÂÎȘȚa-z])|,\s*(?:apoi|si apoi|și apoi)\s+/)).map(s => s.trim()).filter(Boolean);
    let org = null;
    for (const f0 of fraze) {
      let f = enRo(f0, col);
      // "month from Date" cand exista deja coloana Month: primul cuvant e cerere, nu coloana
      if (!/^\s*=/.test(f0) && !oRegula(f, col) && !organizare(f, col)) {
        const prim = norm(f0).split(/\s+/)[0];
        const alt = enRo(f0, col.filter(c => norm(c).split(/\s+/)[0] !== prim));
        if (alt !== f && (oRegula(alt, col) || organizare(alt, col))) f = alt;
      }
      if (/^\s*=|[\[{]|\b[A-Z]{1,3}\$?\d+\b/.test(f) && /[(*+\/-]/.test(f) && !/^\s*[A-Za-zĂÂÎȘȚăâîșț ]+\s*=\s*[^=]/.test(f) ) {
        const c = curata(f); const r = laColoane(c.formula, coloane);
        reguli.push({ tip: 'calcul', nume: 'Calcul ' + (reguli.length + 1), formula: r.formula, explicatie: 'formula lipită, adaptată la coloane' + (r.note.length ? ': ' + r.note.join(', ') : ''), erori: r.erori, note: c.note });
        continue;
      }
      if (/grupeaz|sorteaz|\btop\b/.test(norm(f))) { org = { ...(org || {}), ...organizare(f, col) }; continue; }
      // aceeasi operatie pe mai multe coloane: "TVA 21% pentru Valoare si Cost"
      const C = gasesteColoane(f, col);
      const r = oRegula(f, col);
      if (r && r.tip === 'calcul' && C.length > 1 && /\b(pentru|la|pe)\b/.test(norm(f)) && /( si |,)/.test(' ' + norm(f) + ' ') && !/\b(diferenta|inmulte|imparte|aduna|suma|media|concat|daca)\b/.test(norm(f)) && !/=/.test(f)) {
        for (const c of C) { const x = oRegula(f.replace(/\b(pentru|la|pe)\b.*$/i, `pentru ${c}`), [c, ...col.filter(k => k !== c)]); if (x) { x.nume = `${x.nume.replace(new RegExp(c, 'i'), '').trim() || x.nume} ${c}`.trim(); reguli.push(x); } }
        col = col.concat(reguli.map(x => x.nume)); continue;
      }
      if (r) { reguli.push(r); if (r.tip === 'calcul') col = col.concat(r.nume); continue; }
      const o = organizare(f, col);
      if (o) { org = { ...(org || {}), ...o }; continue; }
      neintelese.push(f0);
    }
    for (const r of reguli) if (!/=/.test(String(r.explicatie || '').slice(0, 3))) r.nume = numeLimba(r.nume);
    return { reguli, organizare: org, neintelese };
  }

  // ---------- 4. pentru foile de calcul (Calcul): etichete -> celule ----------
  function etichete(model, foaiePref) {
    const harta = new Map();
    for (const foaie of model.foi) {
      const id = model.hf.getSheetId(foaie);
      const vals = model.hf.getSheetValues(id);
      vals.forEach((row, r) => row.forEach((v, c) => {
        if (typeof v !== 'string' || !v.trim() || v.length > 60) return;
        for (let k = c + 1; k < Math.min(row.length, c + 8); k++) {
          const w = row[k];
          const formula = model.hf.doesCellHaveFormula({ sheet: id, row: r, col: k });
          if (typeof w === 'number' || formula) {
            const adr = litera(k) + (r + 1), cheie = norm(v);
            if (!harta.has(cheie) || foaie === foaiePref) harta.set(cheie, { foaie, adr, eticheta: v.trim() });
            break;
          }
          if (w !== null && w !== '' && typeof w === 'string') break;
        }
      }));
    }
    for (const n of model.nume || []) if (n.cheie) { const i = n.cheie.lastIndexOf('!'); harta.set(norm(n.nume), { foaie: n.cheie.slice(0, i), adr: n.cheie.slice(i + 1), eticheta: n.nume, definit: true }); }
    return harta;
  }
  // [Subtotal]*19% -> D6*0.19 (pe foaia data)
  function laCelule(text, harta, foaie) {
    let { formula, note } = curata(text);
    const erori = [];
    formula = formula.replace(/(\d+(?:\.\d+)?)\s*%/g, (m, n) => { note.push(`${m} → ${Number(n) / 100}`); return String(Number(n) / 100); });
    formula = formula.replace(/\[([^\]]+)\]/g, (m, n) => {
      const x = harta.get(norm(n));
      if (!x) { erori.push(`Nu găsesc eticheta „${n}”.`); return m; }
      const ref = x.definit ? x.eticheta : (x.foaie === foaie ? x.adr : `'${x.foaie}'!${x.adr}`.replace(/^'([A-Za-z_]\w*)'!/, '$1!'));
      note.push(`[${n}] → ${ref}`); return ref;
    });
    return { formula, note, erori };
  }
  // "TVA = Subtotal * 19%" sau "in D12 pune Total * 2" -> {celula?, eticheta?, formula}
  function frazaCalcul(text, harta) {
    let t = enRo(String(text).trim(), [...harta.values()].map(x => x.eticheta)), celula = null, eticheta = null;
    const inCel = t.match(/(?:^|\s)(?:în|in)\s+(?:celula\s+)?\$?([A-Z]{1,3})\$?(\d+)\b/i);
    if (inCel) { celula = (inCel[1] + inCel[2]).toUpperCase(); t = t.replace(inCel[0], '').replace(/^\s*(pune|scrie|calculeaza|calculează)\s*/i, '').trim(); }
    const eq = t.match(/^([A-Za-zĂÂÎȘȚăâîșț0-9 _%().-]{1,40}?)\s*=\s*(.+)$/);
    let expr = t;
    if (eq && !/^=/.test(t)) { eticheta = eq[1].trim(); expr = eq[2]; }
    expr = expr.replace(/^(pune|scrie|calculeaza|calculează)\s+/i, '');
    if (!/^=/.test(expr.trim())) {
      // etichete scrise fara paranteze -> [eticheta]
      const etich = [...harta.values()].map(x => x.eticheta).sort((a, b) => b.length - a.length);
      for (const e of etich) {
        const re = new RegExp(`(?<![\\[\\w])${e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\]\\w])`, 'gi');
        expr = expr.replace(re, `[${e}]`);
      }
      let d = 0; expr = [...expr].map((ch, i, a) => { if (ch === '(') d++; if (ch === ')') d--; return ch === ',' && d === 0 && /\d/.test(a[i - 1] || '') && /\d/.test(a[i + 1] || '') ? '.' : ch; }).join('');
      expr = expr.replace(/\bori\b|×|\bx\b/gi, '*').replace(/\bplus\b/gi, '+').replace(/\bminus\b/gi, '-').replace(/\bîmpărțit la\b|\bimpartit la\b/gi, '/');
    }
    return { celula, eticheta, expr };
  }

  return { curata, laColoane, interpreteaza, etichete, laCelule, frazaCalcul, norm, litera };
})();
if (typeof module !== 'undefined') module.exports = { Asistent };
