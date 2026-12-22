// Motorul de reguli: coloane calculate si filtre (formule Excel cu nume de coloane), apoi grupare si totaluri.
// [Coloana] = valoarea de pe randul curent; {Coloana} = toata coloana (ex. SUM({Valoare})).
const Reguli = (() => {
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  const litera = c => { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
  const eroare = v => v && typeof v === 'object' && 'type' in v;
  const curat = v => eroare(v) ? (v.value || '#' + v.type) : v;
  const adevarat = v => v === true || (typeof v === 'number' && v !== 0) || (typeof v === 'string' && v !== '' && norm(v) !== 'false' && v !== '0');

  function traduce(formula, index, n, rand, afis) {
    let f = String(formula || '').trim();
    if (!f) throw new Error('Formula e goală.');
    if (f[0] !== '=') f = '=' + f;
    const gaseste = nume => {
      const i = index.get(norm(nume));
      if (i === undefined) throw new Error(`Nu există coloana „${nume}”. Coloanele disponibile: ${afis.filter(Boolean).join(', ') || 'niciuna'}.`);
      return litera(i);
    };
    // nu atinge textele dintre ghilimele
    return f.split(/("(?:[^"]|"")*")/).map((bucata, k) => k % 2 ? bucata :
      bucata.replace(/\{([^}]+)\}/g, (_, nm) => { const L = gaseste(nm); return `$${L}$1:$${L}$${Math.max(n, 1)}`; })
            .replace(/\[([^\]]+)\]/g, (_, nm) => gaseste(nm) + (rand + 1))).join('');
  }

  // evalueaza un lot de formule (coloane noi) pe toate randurile
  function evalueaza(HF, antete, randuri, formule) {
    const n = randuri.length, c0 = antete.length;
    const index = new Map(antete.map((a, i) => [norm(a), i]));
    const afis = [...antete];
    const date = randuri.map(r => antete.map((_, i) => {
      const v = r[i];
      if (v === undefined || v === '') return null;
      return typeof v === 'string' && /^[=+\-@']/.test(v) ? "'" + v : v;
    }));
    const erori = [];
    // functiile pe coloane intregi (SUM({Valoare}), MAX({X})...) se calculeaza o singura data, in celule ajutatoare
    // sub date, nu pe fiecare rand: altfel timpul creste cu patratul numarului de randuri
    const ajut = [];
    const scoateTotaluri = f => {
      let g = String(f || ''), m;
      const re = /\b([A-Za-z][A-Za-z0-9.]*)\(([^()\[\]"]*\{[^}]+\}[^()\[\]"]*)\)/;
      while ((m = re.exec(g))) { ajut.push({ expr: m[0], celula: null }); g = g.slice(0, m.index) + `§${ajut.length - 1}§` + g.slice(m.index + m[0].length); }
      return g;
    };
    formule.forEach((fr, j) => {
      const k0 = ajut.length, fr2 = scoateTotaluri(fr.formula);
      try {
        for (let k = k0; k < ajut.length; k++) { ajut[k].celula = `$A$${n + 1 + k}`; ajut[k].f = traduce(ajut[k].expr.replace(/§(\d+)§/g, (_, x) => ajut[x].celula), index, n, 0, afis); }
      } catch (e) { erori.push({ regula: fr.nume, mesaj: e.message }); for (let i = 0; i < n; i++) date[i][c0 + j] = null; if (fr.nume) { index.set(norm(fr.nume), c0 + j); afis.push(fr.nume); } return; }
      for (let i = 0; i < n; i++) {
        let f;
        try { f = traduce(fr2, index, n, i, afis).replace(/§(\d+)§/g, (_, x) => ajut[x].celula); }
        catch (e) { erori.push({ regula: fr.nume, mesaj: e.message }); f = null; }
        date[i][c0 + j] = f;
        if (f === null) { for (let k = i + 1; k < n; k++) date[k][c0 + j] = null; break; }
      }
      if (fr.nume) { index.set(norm(fr.nume), c0 + j); afis.push(fr.nume); }
    });
    if (!n) return { valori: [], erori, rele: [] };
    for (const a of ajut) { const r = new Array(c0 + formule.length).fill(null); r[0] = a.f; date.push(r); }
    const hf = HF.HyperFormula.buildFromArray(date, { licenseKey: 'gpl-v3', maxRows: 1048576, maxColumns: 16384 });
    const valori = hf.getSheetValues(0).slice(0, n);
    while (valori.length < n) valori.push([]);
    hf.destroy();
    formule.forEach((fr, j) => {
      const e = valori.find(r => eroare(r[c0 + j]));
      if (e && !erori.some(x => x.regula === fr.nume)) erori.push({ regula: fr.nume, mesaj: `Unele rânduri dau eroare: ${e[c0 + j].value}${e[c0 + j].message ? ' – ' + e[c0 + j].message : ''}` });
    });
    return { valori: valori.map(r => formule.map((_, j) => curat(r[c0 + j]) ?? null)), erori, rele: valori.map(r => formule.some((_, j) => eroare(r[c0 + j]))) };
  }

  function aplica(HF, antete, randuri, reguli) {
    let A = [...antete], R = randuri.map(r => A.map((_, i) => r[i] ?? null));
    const erori = [], pasi = [];
    let lot = [];
    const golesteLot = () => {
      if (!lot.length) return;
      const { valori, erori: e } = evalueaza(HF, A, R, lot);
      erori.push(...e);
      R = R.map((r, i) => r.concat(valori[i] || lot.map(() => null)));
      A = A.concat(lot.map(l => l.nume));
      lot.forEach(l => pasi.push({ regula: l.nume, tip: 'calcul', randuri: R.length }));
      lot = [];
    };
    for (const r of reguli || []) {
      if (!r || !r.formula) continue;
      if (r.tip === 'filtru') {
        golesteLot();
        const { valori, erori: e, rele } = evalueaza(HF, A, R, [{ nume: r.nume || 'Filtru', formula: r.formula }]);
        erori.push(...e);
        const inainte = R.length;
        R = R.filter((_, i) => !rele[i] && adevarat(valori[i] && valori[i][0]));
        pasi.push({ regula: r.nume || 'Filtru', tip: 'filtru', randuri: R.length, eliminate: inainte - R.length });
      } else {
        const nume = String(r.nume || '').trim() || `Calcul ${A.length + lot.length + 1}`;
        lot.push({ nume, formula: r.formula });
      }
    }
    golesteLot();
    return { antete: A, randuri: R, erori, pasi };
  }

  // ---------- grupare ----------
  const FUNCTII = { suma: 'Suma', numar: 'Număr', medie: 'Media', min: 'Minim', max: 'Maxim' };
  const numar = v => Numere.numar(v);
  function agregat(rows, idx, fn) {
    if (fn === 'numar') return rows.filter(r => r[idx] !== null && r[idx] !== '').length;
    const xs = rows.map(r => numar(r[idx])).filter(x => x !== null);
    if (!xs.length) return null;
    if (fn === 'suma') return xs.reduce((a, b) => a + b, 0);
    if (fn === 'medie') return xs.reduce((a, b) => a + b, 0) / xs.length;
    if (fn === 'min') return xs.reduce((a, b) => b < a ? b : a);
    if (fn === 'max') return xs.reduce((a, b) => b > a ? b : a);
    return null;
  }
  const cmp = (a, b) => {
    const x = numar(a), y = numar(b);
    if (x !== null && y !== null) return x - y;
    if (a == null) return 1; if (b == null) return -1;
    return String(a).localeCompare(String(b), 'ro', { numeric: true });
  };

  function grupeaza(antete, randuri, cfg) {
    const ix = nume => { const i = antete.findIndex(a => norm(a) === norm(nume)); if (i < 0) throw new Error(`Nu există coloana „${nume}”.`); return i; };
    const G = (cfg.grupare || []).filter(Boolean).map(ix);
    const AG = (cfg.agregari || []).filter(a => a && a.coloana).map(a => ({ i: ix(a.coloana), fn: a.functie || 'suma', eticheta: `${FUNCTII[a.functie || 'suma']} ${a.coloana}` }));
    const top = Math.max(0, Number(cfg.top) || 0);
    const dir = cfg.sortare && cfg.sortare.directie === 'desc' ? -1 : 1;
    const valAg = rows => AG.map(a => agregat(rows, a.i, a.fn));

    if (!G.length) {
      let rows = [...randuri];
      if (cfg.sortare && cfg.sortare.coloana) { const s = ix(cfg.sortare.coloana); rows.sort((a, b) => dir * cmp(a[s], b[s])); }
      if (top) rows = rows.slice(0, top);
      const linii = rows.map(r => ({ tip: 'rand', celule: r }));
      if (AG.length) {
        const tot = antete.map(() => null);
        AG.forEach(a => { tot[a.i] = agregat(randuri, a.i, a.fn); });
        linii.push({ tip: 'total', celule: tot, eticheta: 'Total' });
      }
      return { coloane: antete, linii, grafic: [], probleme: problemeLa(randuri, AG, antete), numeric: antete.map((_, i) => randuri.some(r => typeof r[i] === 'number')) };
    }

    const coloane = G.map(i => antete[i]).concat(AG.map(a => a.eticheta));
    const sortIdx = (() => {
      if (!cfg.sortare || !cfg.sortare.coloana) return { tip: 'cheie' };
      const c = norm(cfg.sortare.coloana);
      const a = AG.findIndex(x => norm(x.eticheta) === c || norm(antete[x.i]) === c);
      return a >= 0 ? { tip: 'ag', i: a } : { tip: 'cheie' };
    })();
    const grupuri = (rows, gi) => {
      const m = new Map();
      for (const r of rows) { const k = r[gi] ?? '(gol)'; if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
      const l = [...m].map(([cheie, rs]) => ({ cheie, rs, v: valAg(rs) }));
      l.sort((a, b) => sortIdx.tip === 'ag' ? dir * cmp(a.v[sortIdx.i], b.v[sortIdx.i]) : dir * cmp(a.cheie, b.cheie));
      return l;
    };
    const linii = [];
    let nivel1 = grupuri(randuri, G[0]);
    if (top) nivel1 = nivel1.slice(0, top);
    for (const g of nivel1) {
      if (G.length > 1) {
        for (const h of grupuri(g.rs, G[1])) linii.push({ tip: 'rand', celule: [g.cheie, h.cheie, ...h.v] });
        linii.push({ tip: 'subtotal', celule: [g.cheie, 'Subtotal', ...g.v] });
      } else linii.push({ tip: 'rand', celule: [g.cheie, ...g.v] });
    }
    const randuriIncluse = nivel1.flatMap(g => g.rs);
    linii.push({ tip: 'total', celule: ['Total', ...G.slice(1).map(() => ''), ...valAg(randuriIncluse)] });
    const grafic = AG.length ? nivel1.map(g => ({ eticheta: String(g.cheie), valoare: numar(g.v[0]) || 0 })) : [];
    return { coloane, linii, grafic, probleme: problemeLa(randuriIncluse, AG, antete), eticheteGrafic: AG.length ? AG[0].eticheta : '', numeric: coloane.map((_, i) => i >= G.length) };
  }

  // ce nu a intrat in calcul, pe coloanele totalizate: se spune, nu se ascunde
  function problemeLa(randuri, AG, antete) {
    const l = [], vazute = new Set();
    for (const a of AG) {
      if (a.fn === 'numar' || vazute.has(a.i)) continue;
      vazute.add(a.i);
      let convertite = 0, necitite = 0, exemplu = '';
      for (const r of randuri) {
        const v = r[a.i];
        if (typeof v === 'number' || v === null || v === undefined || String(v).trim() === '') continue;
        if (numar(v) !== null) convertite++; else { necitite++; if (!exemplu) exemplu = String(v); }
      }
      if (convertite || necitite) l.push({ coloana: antete[a.i], convertite, necitite, exemplu });
    }
    return l;
  }

  // doua coloane cu acelasi nume ar fi folosite una in formule si alta in totaluri: a doua primeste „(2)”
  function anteteUnice(antete) {
    const toate = new Set(antete.map(norm)), folosite = new Set();
    return antete.map(a => {
      let n = a;
      if (folosite.has(norm(a))) { let k = 2; do n = `${a} (${k++})`; while (toate.has(norm(n)) || folosite.has(norm(n))); }
      folosite.add(norm(n));
      return n;
    });
  }

  // gaseste randul de antet: primul rand cu cel putin 2 texte si fara numere majoritare
  function detecteazaAntet(valori) {
    for (let r = 0; r < Math.min(valori.length, 20); r++) {
      const row = valori[r] || [];
      const t = row.filter(v => typeof v === 'string' && v.trim()).length;
      const nonGol = row.filter(v => v !== null && v !== '').length;
      if (t >= 2 && t >= nonGol * 0.6) return r;
    }
    return 0;
  }

  return { aplica, grupeaza, detecteazaAntet, anteteUnice, numar, FUNCTII, norm };
})();
if (typeof module !== 'undefined') module.exports = { Reguli };
