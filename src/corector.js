// Corectorul de scriere: diacritice lipsa, sedila veche (ş ţ), greseli de scriere, in romana si engleza.
// Nu atinge pagina si nu schimba nimic singur: intoarce problemele cu propuneri, iar aplicarea o cere omul.
// Primeste dictionarele deja incarcate ({ ro, en }, fiecare cu correct(w) si suggest(w)), ca sa mearga si in teste.
const Corector = (() => {
  const LITERE = /[\p{L}]+(?:['’-][\p{L}]+)*/gu;
  const ARE_DIACRITICE = /[ăâîșțşţ]/i;
  const VARIANTE = { a: ['a', 'ă', 'â'], i: ['i', 'î'], s: ['s', 'ș'], t: ['t', 'ț'], A: ['A', 'Ă', 'Â'], I: ['I', 'Î'], S: ['S', 'Ș'], T: ['T', 'Ț'] };
  const fara = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // zonele care nu se verifica: [etichete], adrese web, e-mailuri, formule cu = pana la primul spatiu dupa paranteze
  function zoneSarite(text) {
    const z = [];
    for (const re of [/\[[^\]]*\]/g, /\bhttps?:\/\/\S+|\bwww\.\S+/gi, /\S+@\S+\.\S+/g, /=[A-Z][A-Z0-9.]*\([^)]*\)/g]) {
      let m; while ((m = re.exec(text))) z.push([m.index, m.index + m[0].length]);
    }
    return z;
  }

  // toate formele cu diacritice ale unui cuvant (doar a, i, s, t se schimba); prea multe combinatii: nimic
  function variante(w) {
    let l = [''];
    for (const ch of w) {
      const opt = VARIANTE[ch] || [ch];
      if (l.length * opt.length > 512) return [];
      l = l.flatMap(p => opt.map(o => p + o));
    }
    return l.filter(x => x !== w);
  }
  const distanta = (a, b) => {
    a = a.toLowerCase(); b = b.toLowerCase();
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };

  function creeaza(dict) {
    const ro = dict.ro, en = dict.en, cache = new Map();
    const corect = (d, w) => !!d && d.correct(w);

    // judeca un cuvant; fara_diacritice = textul intreg nu are nicio diacritica (atunci si cuvintele corecte pot fi suspecte)
    function judeca(w, limba, faraDiacritice) {
      const k = limba + (faraDiacritice ? '1' : '0') + w;
      if (cache.has(k)) return cache.get(k);
      const r = judecaFaraCache(w, limba, faraDiacritice);
      if (cache.size > 20000) cache.clear();
      cache.set(k, r); return r;
    }
    function judecaFaraCache(w, limba, faraDiacritice) {
      if (/[şţŞŢ]/.test(w)) {
        const v = w.replace(/ş/g, 'ș').replace(/ţ/g, 'ț').replace(/Ş/g, 'Ș').replace(/Ţ/g, 'Ț');
        return corect(ro, v) ? { tip: 'cedila', sugestii: [v], sigur: true } : null;
      }
      // TOT CU MAJUSCULE: se judeca forma mica; acronimele necunoscute (SUMIF, EUR) raman
      if (w.length > 1 && w === w.toUpperCase()) {
        const mic = w.toLowerCase(), r = judeca(mic, limba, faraDiacritice);
        if (!r && !corect(ro, mic) && !corect(en, mic) && !variante(mic).some(v => corect(ro, v))) return null;
        return r && r.tip !== 'scriere' ? { ...r, sugestii: r.sugestii.map(s => s.toUpperCase()) } : null;
      }
      const prim = limba === 'en' ? en : ro, alt = limba === 'en' ? ro : en;
      if (limba !== 'en' && ro) {
        let vari = ARE_DIACRITICE.test(w) ? [] : variante(w).filter(v => corect(ro, v));
        if (corect(ro, w)) {
          // „trimit” → „trimiț”: o forma corecta care difera doar prin ultima litera s/t e aproape mereu cea dorita
          vari = vari.filter(v => !(v.slice(0, -1) === w.slice(0, -1) && /[șțȘȚ]$/.test(v)));
          // corect si asa; il propunem doar intr-un text scris fara nicio diacritica
          return faraDiacritice && vari.length ? { tip: 'diacritice', sugestii: [...vari, w], sigur: false } : null;
        }
        if (vari.length) return { tip: 'diacritice', sugestii: vari, sigur: vari.length === 1 && !corect(en, w) };
        if (corect(en, w)) return null;
      } else if (corect(prim, w) || corect(alt, w)) return null;
      // greseala de scriere
      const sug = (prim ? prim.suggest(w) : []).slice(0, 5);
      // nume proprii necunoscute (Dedeman, Alfa): marcate doar cand propunerea e foarte apropiata
      if (/^\p{Lu}/u.test(w) && !(sug.length && distanta(fara(sug[0]), fara(w)) <= 1)) return null;
      if (!sug.length && w.length < 4) return null;
      return { tip: 'scriere', sugestii: sug, sigur: false };
    }

    function verifica(text, o = {}) {
      text = String(text ?? '');
      const limba = o.limba === 'en' ? 'en' : 'ro', faraD = !ARE_DIACRITICE.test(text), sar = zoneSarite(text), out = [];
      let m; LITERE.lastIndex = 0;
      while ((m = LITERE.exec(text))) {
        const w = m[0], start = m.index, end = start + w.length;
        if (w.length < 2 || sar.some(([a, b]) => start >= a && start < b)) continue;
        if (/^\(/.test(text.slice(end)) && w === w.toUpperCase()) continue;       // functie: SUM(
        if (/[\d_]/.test(text[start - 1] || '') || /[\d_@]/.test(text[end] || '')) continue; // D9, a_b, nume@
        // un cuvant cu cratima se judeca intreg; daca nu e cunoscut, pe bucati
        const parti = w.includes('-') && !(corect(ro, w) || corect(en, w)) ? w.split('-') : [w];
        let poz = start;
        for (const p of parti) {
          const r = p.length > 1 ? judeca(p, limba, faraD) : null;
          if (r) out.push({ start: poz, end: poz + p.length, cuvant: p, ...r });
          poz += p.length + 1;
        }
      }
      return out;
    }
    return { verifica };
  }

  // aplica schimbarile alese ({ start, end, inlocuire }), de la coada la cap, ca pozitiile sa ramana bune
  function aplica(text, schimbari) {
    let t = String(text ?? '');
    for (const s of [...schimbari].sort((a, b) => b.start - a.start)) t = t.slice(0, s.start) + s.inlocuire + t.slice(s.end);
    return t;
  }
  return { creeaza, aplica, variante };
})();
if (typeof window !== 'undefined') window.Corector = Corector;
