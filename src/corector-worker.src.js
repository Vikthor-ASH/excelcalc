// Corectorul in fundal (lib/corector-worker.js = nspell + corector.js + acest fisier), ca pagina sa nu inghete
// cat se incarca dictionarul romanesc. Dictionarele se iau de langa acest fisier; textul nu pleaca nicaieri.
let gata = null;
function pregateste() {
  if (!gata) gata = (async () => {
    const ia = async f => { const r = await fetch(new URL(f, self.location.href)); if (!r.ok) throw new Error(f + ': ' + r.status); return r.text(); };
    const [ra, rd, ea, ed] = await Promise.all(['dict-ro.aff', 'dict-ro.dic', 'dict-en.aff', 'dict-en.dic'].map(ia));
    return Corector.creeaza({ ro: nspell(ra, rd), en: nspell(ea, ed) });
  })();
  return gata;
}
self.onmessage = async e => {
  const { id, texte, limba } = e.data;
  try { const c = await pregateste(); self.postMessage({ id, rez: texte.map(t => c.verifica(t, { limba })) }); }
  catch (err) { gata = null; self.postMessage({ id, eroare: String(err && err.message || err) }); }
};
