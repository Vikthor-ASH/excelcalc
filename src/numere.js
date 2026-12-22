// Numere scrise ca text ("1.234,56", "1,234.56", "1 234,50", "12,5%"): singurul loc din aplicatie care le citeste.
// "1.234" poate fi o mie doua sute... sau 1,234. Nu se ghiceste: e marcat ambiguu si cine cheama decide.
const Numere = (() => {
  const RAU = { v: null, ambiguu: false, zecimal: null };
  // -> { v: numar sau null, ambiguu, zecimal: ',' | '.' | null (ce format dovedeste textul) }; la ambiguu, v e citirea cu zecimale
  function citeste(x) {
    if (typeof x === 'number') return { v: x, ambiguu: false, zecimal: null };
    if (typeof x !== 'string') return RAU;
    let s = x.replace(/[\s\u00a0\u202f]+/g, ' ').trim(), semn = 1, imp = 1, m;
    if ((m = /^\((.+)\)$/.exec(s))) { semn = -1; s = m[1].trim(); }
    if ((m = /^([-+\u2212]) ?(.+)$/.exec(s))) { if (m[1] !== '+') semn = -semn; s = m[2]; }
    if ((m = /^(.+?) ?%$/.exec(s))) { imp = 100; s = m[1]; }
    if (!/\d/.test(s)) return RAU;
    const gata = (t, zecimal, ambiguu = false) => { const n = Number(t); return isFinite(n) ? { v: imp === 100 ? Number((semn * n / 100).toPrecision(15)) : semn * n, ambiguu, zecimal } : RAU; };
    if (/^\d+$/.test(s) || /^\d+([.,]\d+)?e[-+]?\d+$/i.test(s)) return gata(s.replace(',', '.'), null);
    if (/^\d{1,3}( \d{3})+([.,]\d*)?$/.test(s)) return gata(s.replace(/ /g, '').replace(',', '.'), s.includes(',') ? ',' : s.includes('.') ? '.' : null);
    if (/^\d{1,3}(\.\d{3})+,\d*$/.test(s)) return gata(s.replace(/\./g, '').replace(',', '.'), ',');
    if (/^\d{1,3}(,\d{3})+\.\d*$/.test(s)) return gata(s.replace(/,/g, ''), '.');
    if (/^\d{1,3}(\.\d{3}){2,}$/.test(s)) return gata(s.replace(/\./g, ''), ',');
    if (/^\d{1,3}(,\d{3}){2,}$/.test(s)) return gata(s.replace(/,/g, ''), '.');
    if (/^\d*[.,]\d*$/.test(s)) return gata(s.replace(',', '.'), s.includes(',') ? ',' : '.', /^[1-9]\d{0,2}[.,]\d{3}$/.test(s));
    return RAU;
  }
  // numarul, sau null daca textul nu e numar ori e ambiguu
  const numar = x => { const r = citeste(x); return r.ambiguu ? null : r.v; };

  // Ce scrie omul intr-o casuta: punctul separa miile in romana, virgula in engleza. mii = textul era ambiguu si s-a citit cu mii
  function tastat(x, en) {
    const r = citeste(x), mii = r.ambiguu && r.zecimal === (en ? ',' : '.');
    return { v: mii ? citeste(x.replace(r.zecimal, '')).v : r.v, mii };
  }
  // perechea lui tastat: valoarea scrisa in casuta trebuie citita inapoi la fel (4.975 -> „4,975” in romana)
  const afisat = (v, en) => typeof v === 'number' && !en ? String(v).replace('.', ',') : String(v ?? '');

  // Citeste un fisier. SheetJS ia virgula drept separator de mii: intr-un CSV sau tabel HTML, "100,50" ar deveni 10050.
  // De aceea fisierele text se citesc si brut, iar sumele se refac din textul original, dupa formatul dovedit de coloana.
  function citesteFisier(XLSX, bytes) {
    const opt = { type: 'array', cellFormula: true, sheetStubs: true };
    const wb = XLSX.read(bytes, opt), b = new Uint8Array(bytes);
    if ((b[0] === 0x50 && b[1] === 0x4b) || (b[0] === 0xd0 && b[1] === 0xcf)) return wb; // xlsx, ods / xls: au deja numere
    const brut = XLSX.read(bytes, { ...opt, raw: true });
    for (const nume of wb.SheetNames) {
      const ws = wb.Sheets[nume], wr = brut.Sheets[nume];
      if (!wr || !wr['!ref']) continue;
      const pe = new Map(), fis = { ',': 0, '.': 0 };
      for (const k of Object.keys(wr)) {
        if (k[0] === '!' || wr[k].t !== 's' || !/[.,]/.test(wr[k].v)) continue;
        const r = citeste(wr[k].v);
        if (r.v === null) continue;
        const c = k.replace(/\d+$/, '');
        if (!pe.has(c)) pe.set(c, { ',': 0, '.': 0, l: [] });
        const p = pe.get(c); p.l.push([k, r]);
        if (!r.ambiguu) { p[r.zecimal]++; fis[r.zecimal]++; }
      }
      const format = p => p[','] && !p['.'] ? ',' : p['.'] && !p[','] ? '.' : null;
      for (const p of pe.values()) {
        const fc = format(p), ff = format(fis);
        for (const [k, r] of p.l) {
          let v = r.v;
          if (r.ambiguu) {
            const sep = wr[k].v.includes(',') ? ',' : '.';
            // un punct intr-un fisier cu virgula zecimala poate fi si cont analitic (401.001): fara dovada pe coloana, ramane text
            const f = fc || (sep === '.' && ff === ',' ? null : ff);
            v = f === null ? null : f === sep ? r.v : numar(wr[k].v.replace(sep, ''));
          }
          ws[k] = v === null ? { t: 's', v: wr[k].v } : { t: 'n', v };
        }
      }
    }
    return wb;
  }
  return { citeste, numar, tastat, afisat, citesteFisier };
})();
if (typeof module !== 'undefined') module.exports = { Numere };
