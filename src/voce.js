// Vocea asistentului: alege vocea sintetica potrivita limbii si citeste textul pe propozitii.
// Regula: o limba se citeste doar cu o voce a acelei limbi. Fara voce romaneasca, nu citim romana
// cu o voce englezeasca (iese stalcit); spunem omului cum isi adauga una.
const Voce = (() => {
  const prefix = l => (l === 'en' ? /^en([-_]|$)/i : /^ro([-_]|$)/i);
  // voci care suna natural: cele "Online (Natural)" din Edge, Google, cele "Enhanced/Premium" din Apple
  const scor = x => (/natural|neural/i.test(x.name) ? 40 : 0) + (/online/i.test(x.name) ? 10 : 0) + (/google/i.test(x.name) ? 25 : 0)
    + (/enhanced|premium|siri/i.test(x.name) ? 25 : 0) - (/espeak|compact/i.test(x.name) ? 30 : 0)
    + (/^(ro-RO|en-US)$/i.test(String(x.lang).replace('_', '-')) ? 5 : 0);

  function potrivite(voci, limba) {
    const re = prefix(limba);
    return (voci || []).filter(x => re.test(x.lang)).sort((a, b) => scor(b) - scor(a));
  }
  function alege(voci, limba, preferat) {
    const l = potrivite(voci, limba);
    return (preferat && l.find(x => x.voiceURI === preferat)) || l[0] || null;
  }
  // scoate formulele dintre paranteze si semnele care se citesc ciudat, apoi taie pe propozitii (max 220 de caractere)
  function bucati(text) {
    const t = String(text || '').replace(/\[[^\]]*\]/g, '').replace(/\s*\(=[^)]*\)/g, '').replace(/[•·→]/g, ', ').replace(/\s+/g, ' ').trim();
    const out = [];
    for (const p of t ? t.split(/(?<=[.!?…])\s+/) : []) {
      let s = p.trim();
      while (s.length > 220) { const i = Math.max(s.lastIndexOf(', ', 220), s.lastIndexOf(' ', 220), 120); out.push(s.slice(0, i).trim()); s = s.slice(i).replace(/^[,\s]+/, ''); }
      if (s) out.push(s);
    }
    return out;
  }

  // ---- in pagina
  let voci = [];
  const ss = () => (typeof speechSynthesis !== 'undefined' ? speechSynthesis : null);
  // Chrome da lista goala la inceput; asteptam evenimentul, cel mult 1,5 secunde
  function incarca() {
    const s = ss(); if (!s) return Promise.resolve([]);
    voci = s.getVoices(); if (voci.length) return Promise.resolve(voci);
    return new Promise(ok => {
      const gata = () => { voci = s.getVoices(); ok(voci); };
      s.addEventListener && s.addEventListener('voiceschanged', gata, { once: true });
      setTimeout(gata, 1500);
    });
  }
  if (ss() && ss().addEventListener) ss().addEventListener('voiceschanged', () => { voci = ss().getVoices(); });
  const lista = limba => potrivite(voci.length ? voci : (ss() ? ss().getVoices() : []), limba);

  // citeste textul; intoarce false daca nu exista voce pentru limba (atunci nu se aude nimic)
  async function spune(text, limba, o = {}) {
    const s = ss(); if (!s) return false;
    await incarca();
    const v = alege(voci, limba, o.preferat);
    if (!v) return false;
    s.cancel();
    const b = bucati(text);
    b.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p); u.voice = v; u.lang = v.lang; u.rate = o.viteza || 1; u.pitch = 1;
      if (i === 0 && o.start) u.onstart = o.start;
      if (i === b.length - 1) u.onend = u.onerror = () => o.gata && o.gata();
      s.speak(u);
    });
    if (!b.length && o.gata) o.gata();
    return true;
  }
  const opreste = () => { const s = ss(); if (s) s.cancel(); };
  return { alege, potrivite, bucati, incarca, lista, spune, opreste };
})();
if (typeof window !== 'undefined') window.Voce = Voce;
