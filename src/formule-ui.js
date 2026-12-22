// Formule refolosite in Asistent AI: comun pentru site (ai.js) si pentru varianta din Claude (claude/ai-claude.js).
const FormuleUI = (() => {
  const $ = id => document.getElementById(id);
  const L = (ro, en) => typeof I18n !== 'undefined' && I18n.limba() === 'en' ? en : ro;
  const titluLiber = t => { const d = window.ExcelCalc.deschise().map(x => x.nume); let n = t, i = 2; while (d.includes(n + '.xlsx')) n = `${t}-${i++}`; return n; };
  const sursa = () => $('cuFormule').checked ? window.ExcelCalc.model() : null;
  // formule scrise pe linii -> fisier nou, fara AI; { gata } daca s-a deschis, { erori } daca lipseste ceva, null daca e o descriere
  function dinLinii(cerere) {
    const x = Formule.dinText(cerere, sursa());
    if (!x || x.erori.length) return x && { erori: x.erori.slice(0, 4).join('. ') + '.' };
    window.AI.deschide({ ...Formule.fisierNou(x.noduri, titluLiber(L('formule-noi', 'new-formulas'))), nota: x.note.join(' ') }, 'Creat');
    return { gata: [L('Gata: fișier nou, deschis la Calcul.', 'Done: a new file, open under Calculate.'), ...x.note].join(' ') };
  }
  // ce primeste AI-ul cand porneste de la fisierul deschis: etichete si formule, fara valorile din celule
  const pentruAI = cerere => !sursa() ? cerere : cerere + '\n\nPornește de la formulele de mai jos, din fișierul deschis. Între paranteze drepte sunt etichete de celule; în modelul nou folosește adrese de celule. Păstrează logica lor și schimbă doar ce cere utilizatorul.\n'
    + Formule.lista(sursa()).slice(0, 200).map(x => `${x.eticheta}: ${x.cuEtichete || x.formula}`).join('\n');
  const faraAI = () => L('Pentru o descriere în cuvinte e nevoie de un AI (Setări AI). Fără AI, scrie câte o linie pentru fiecare calcul: „Rest = Total - Avans”.', 'A description in words needs an AI (AI settings). Without AI, write one line per calculation: “Balance = Total - Advance”.');

  $('exLinii').addEventListener('click', () => {
    $('cerere').value = L('Ore = 40\nTarif = 25\nSubtotal = Ore * Tarif\nReducere = Subtotal * 10%\nTotal = Subtotal - Reducere', 'Hours = 40\nRate = 25\nSubtotal = Hours * Rate\nDiscount = Subtotal * 10%\nTotal = Subtotal - Discount');
    $('cerere').focus();
  });
  function arataSursa() {
    const m = window.ExcelCalc?.model(), are = !!m && m.formule.length > 0;
    $('blocFormule').hidden = !are; if (!are) $('cuFormule').checked = false;
    $('numeFormule').textContent = are ? window.ExcelCalc.numeFisier() : '';
  }
  new MutationObserver(arataSursa).observe($('numeFisier'), { childList: true, characterData: true, subtree: true });
  return { sursa, dinLinii, pentruAI, faraAI };
})();
