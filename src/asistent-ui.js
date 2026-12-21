// Asistentul din Calcul: "spune ce vrei" sau "lipeste o formula" -> propunere verificata -> Aplica.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = { format: x => new Intl.NumberFormat(window.LOC ? LOC() : 'ro-RO', { maximumFractionDigits: 4 }).format(x) };
const fmt = v => typeof v === 'number' ? nf.format(v) : (v ?? '');
const E = () => window.ExcelCalc;
let prop = null;

function foaieCurenta() { const m = E().model(); return ($('fxFoaie').value && m.foi.includes($('fxFoaie').value)) ? $('fxFoaie').value : m.foi[0]; }

function pozitieNoua(m, foaie) {
  const id = m.hf.getSheetId(foaie), vals = m.hf.getSheetValues(id);
  const cnt = {};
  for (const f of m.formule) if (f.cheie.startsWith(foaie + '!')) { const L = f.cheie.slice(foaie.length + 1).match(/^[A-Z]+/)[0]; cnt[L] = (cnt[L] || 0) + 1; }
  const col = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || 'B';
  return { cel: col + (vals.length + 1), etichetaCel: col !== 'A' ? 'A' + (vals.length + 1) : null };
}

function previzualizare(m, foaie, formula) {
  try {
    const v = m.hf.calculateFormula('=' + formula, m.hf.getSheetId(foaie));
    if (v && typeof v === 'object' && 'type' in v) return { eroare: `${v.value}${v.message ? ' – ' + v.message : ''}` };
    if (Array.isArray(v)) return { eroare: 'Formula întoarce mai multe valori; folosește o singură celulă.' };
    return { valoare: v };
  } catch (e) { return { eroare: e.message }; }
}

function construieste(text, sursa) {
  const m = E().model(), foaie = foaieCurenta();
  const harta = Asistent.etichete(m, foaie);
  const f = Asistent.frazaCalcul(text, harta);
  const r = Asistent.laCelule(f.expr, harta, foaie);
  let cel = f.celula, etCel = null;
  if (!cel) { const p = pozitieNoua(m, foaie); cel = p.cel; etCel = f.eticheta ? p.etichetaCel : null; }
  else if (f.eticheta) { const a = XLSX.utils.decode_cell(cel); if (a.c > 0) etCel = XLSX.utils.encode_cell({ r: a.r, c: a.c - 1 }); }
  const pv = r.erori.length ? { eroare: r.erori.join(' ') } : previzualizare(m, foaie, r.formula);
  return { foaie, cel, etCel, eticheta: f.eticheta, formula: r.formula, note: r.note, sursa, ...pv };
}

function deseneaza() {
  if (!prop) { $('axRez').innerHTML = ''; return; }
  const p = prop;
  $('axRez').innerHTML = `<div class="axp${p.eroare ? ' err' : ''}">
    <div class="axg">
      <label>Foaia<select id="axFoaie" translate="no">${E().model().foi.map(n => `<option${n === p.foaie ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label>Celula<input id="axCel" value="${esc(p.cel)}" spellcheck="false"></label>
      <label>Etichetă (opțional)<input id="axEt" value="${esc(p.eticheta || '')}" placeholder="ex. Total EUR"></label>
      <label class="lat">Formula<input id="axF" value="${esc('=' + p.formula)}" spellcheck="false"></label>
    </div>
    <p class="axv">${p.eroare ? `<b>Nu merge încă:</b> ${esc(p.eroare)}` : `Rezultat: <b>${esc(fmt(p.valoare))}</b>`}
      <small>${esc(p.sursa)}${p.note && p.note.length ? ' · am adaptat: ' + esc(p.note.join(', ')) : ''}${p.etCel && p.eticheta ? ` · eticheta merge în ${esc(p.etCel)}` : ''}</small></p>
    <div class="bara"><button class="go" id="axAplica"${p.eroare ? ' disabled' : ''}>Aplică</button><button class="sec2" id="axVerif">Verifică din nou</button><button class="mic del" id="axRenunt">Renunță</button></div>
  </div>`;
}

function recitesteFormular() {
  const m = E().model();
  prop.foaie = $('axFoaie').value; prop.cel = $('axCel').value.trim().toUpperCase().replace(/\$/g, '');
  prop.eticheta = $('axEt').value.trim();
  const r = Asistent.laCelule($('axF').value, Asistent.etichete(m, prop.foaie), prop.foaie);
  prop.formula = r.formula; prop.note = r.note;
  const a = /^[A-Z]{1,3}[1-9]\d*$/.test(prop.cel) ? XLSX.utils.decode_cell(prop.cel) : null;
  prop.etCel = prop.eticheta && a && a.c > 0 ? XLSX.utils.encode_cell({ r: a.r, c: a.c - 1 }) : null;
  Object.assign(prop, { eroare: undefined, valoare: undefined }, !a ? { eroare: 'Celula trebuie scrisă ca în Excel, de exemplu D12.' } : r.erori.length ? { eroare: r.erori.join(' ') } : previzualizare(m, prop.foaie, prop.formula));
  deseneaza();
}

const SYS = `Ești un asistent care scrie formule Excel pentru o foaie de calcul contabilă (România).
Primești etichetele din fișier cu celula și valoarea lor, și cererea utilizatorului.
Răspunde DOAR cu JSON: {"eticheta":"nume scurt pentru rezultat sau gol","celula":"adresa unde se pune (ex. D12) sau gol dacă nu a spus","formula":"formula Excel FĂRĂ semnul =, funcții în engleză, virgulă ca separator, punct zecimal","explicatie":"o propoziție"}.
În formulă poți folosi adresele celulelor (D9, Sumar!B3) sau etichetele între paranteze drepte, exact ca în listă: [Total de plata]. Nu inventa celule care nu sunt în listă.`;

async function intreabaAI(text, eroarePrec) {
  if (!(window.AI && window.AI.disponibil && window.AI.disponibil())) throw new Error(window.AI?.motiv?.() || 'Asistentul AI nu e disponibil aici. Varianta offline funcționează în continuare.');
  const m = E().model(), foaie = foaieCurenta();
  const L = [...Asistent.etichete(m, foaie).values()].map(x => {
    let v; try { v = m.hf.getCellValue({ sheet: m.hf.getSheetId(x.foaie), ...(() => { const a = XLSX.utils.decode_cell(x.adr); return { row: a.r, col: a.c }; })() }); } catch { v = null; }
    return { eticheta: x.eticheta, celula: `${x.foaie}!${x.adr}`, valoare: v && typeof v === 'object' ? null : v };
  }).slice(0, 300);
  const msg = `Foaia activă: ${foaie}. Foi: ${m.foi.join(', ')}.\nEtichete: ${JSON.stringify(L)}\nCererea: ${text}` + (eroarePrec ? `\n\nÎncercarea anterioară a dat eroarea: ${eroarePrec}. Corecteaz-o.` : '');
  const j = await window.AI.intreaba(SYS, msg, true);
  if (!j || !j.formula) throw new Error('AI-ul nu a trimis o formulă.');
  const t = `${j.celula ? 'în ' + j.celula + ' ' : ''}${j.eticheta ? j.eticheta + ' = ' : ''}=${String(j.formula).replace(/^=/, '')}`;
  return { p: construieste(t, 'propus de AI' + (j.explicatie ? ': ' + j.explicatie : '')), j };
}

$('axBtn').addEventListener('click', () => {
  const t = $('axText').value.trim();
  if (!E().model()) { $('axStare').textContent = 'Încarcă întâi un fișier.'; return; }
  if (!t) { $('axStare').textContent = 'Scrie ce vrei să calculezi sau lipește o formulă.'; return; }
  prop = construieste(t, 'interpretat offline');
  $('axStare').textContent = prop.eroare && window.AI?.disponibil?.() ? 'Varianta offline nu a reușit. Poți încerca „Întreabă AI-ul”.' : '';
  deseneaza();
});
$('axAI').addEventListener('click', async () => {
  const t = $('axText').value.trim();
  if (!E().model() || !t) { $('axStare').textContent = !t ? 'Scrie ce vrei să calculezi.' : 'Încarcă întâi un fișier.'; return; }
  $('axAI').disabled = true; $('axStare').textContent = 'AI-ul scrie formula…';
  try {
    let { p } = await intreabaAI(t);
    if (p.eroare) { $('axStare').textContent = 'Prima variantă avea o eroare, o corectez…'; ({ p } = await intreabaAI(t, p.eroare)); }
    prop = p; $('axStare').textContent = ''; deseneaza();
  } catch (e) { $('axStare').textContent = e.message || 'AI-ul nu a reușit.'; }
  finally { $('axAI').disabled = false; }
});
$('axRez').addEventListener('click', e => {
  const id = e.target.closest('button')?.id;
  if (id === 'axRenunt') { prop = null; deseneaza(); $('axStare').textContent = ''; }
  if (id === 'axVerif') recitesteFormular();
  if (id === 'axAplica') {
    recitesteFormular(); if (prop.eroare) return;
    const lista = [{ foaie: prop.foaie, cel: prop.cel, text: '=' + prop.formula }];
    if (prop.eticheta && prop.etCel) lista.unshift({ foaie: prop.foaie, cel: prop.etCel, text: prop.eticheta });
    try {
      E().scrieCelule(lista);
      $('axStare').textContent = `Gata: ${prop.foaie}!${prop.cel} = ${fmt(prop.valoare)}${prop.eticheta ? ` (${prop.eticheta})` : ''}. Descarcă fișierul ca să păstrezi modificarea.`;
      prop = null; deseneaza(); $('axText').value = '';
    } catch (err) { $('axStare').textContent = err.message; }
  }
});
$('axRez').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); recitesteFormular(); } });
$('axText').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('axBtn').click(); } });

// etichetele disponibile, ca sugestii pe care dai click
function etichete() {
  const m = E() && E().model();
  if (!m) { $('axChips').innerHTML = ''; return; }
  const L = [...new Map([...Asistent.etichete(m, foaieCurenta()).values()].map(x => [x.eticheta, x])).values()].slice(0, 40);
  $('axChips').innerHTML = L.map(x => `<button class="chip" data-t="${esc(x.eticheta)}" title="${esc(x.foaie + '!' + x.adr)}">${esc(x.eticheta)}</button>`).join('');
}
$('axChips').addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  const ta = $('axText'), s = ta.selectionStart ?? ta.value.length;
  ta.value = ta.value.slice(0, s) + b.dataset.t + ta.value.slice(ta.selectionEnd ?? s); ta.focus();
});
$('detFormule').addEventListener('toggle', etichete);
addEventListener('hashchange', () => setTimeout(etichete, 50));
new MutationObserver(etichete).observe($('numeFisier'), { childList: true, characterData: true, subtree: true });
}
