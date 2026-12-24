// Reguli si rapoarte: date -> reguli -> organizare -> raport.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = { format: x => new Intl.NumberFormat(window.LOC ? LOC() : 'ro-RO', { maximumFractionDigits: 2 }).format(x) };
const fmt = v => typeof v === 'number' ? nf.format(v) : (v ?? '');
const F = Reguli.FUNCTII;
const CHEIE = 'excelcalc.raport';

let cfg = { titlu: 'Raport', foaie: '', antet: 0, reguli: [], grupare: ['', ''], agregari: [], sortare: { coloana: '', directie: 'asc' }, top: 0 };
let ultim = null, comentariu = '';
try { const c = JSON.parse(localStorage.getItem(CHEIE)); if (c && Array.isArray(c.reguli)) cfg = { ...cfg, ...c }; } catch {}
const pastreaza = () => { try { localStorage.setItem(CHEIE, JSON.stringify(cfg)); } catch {} };
const stare = t => { $('rStare').textContent = t; };

// ---------- datele ----------
function tabelDin(m, foaie, antet) {
  const val = m.hf.getSheetValues(m.hf.getSheetId(foaie)).map(r => r.map(v => v && typeof v === 'object' ? (v.value || '#ERR') : v));
  let h = Number(antet) - 1;
  if (!(h >= 0 && h < val.length)) h = Reguli.detecteazaAntet(val);
  const lat = Math.max(0, ...val.map(r => r.length));
  const antete = Reguli.anteteUnice(Array.from({ length: lat }, (_, i) => { const v = (val[h] || [])[i]; return v !== null && v !== undefined && String(v).trim() ? String(v).trim() : `Coloana ${i + 1}`; }));
  const randuri = val.slice(h + 1).filter(r => r.some(v => v !== null && v !== '')).map(r => antete.map((_, i) => r[i] ?? null));
  return { antete, randuri, antet: h + 1 };
}

function sursa() {
  const E = window.ExcelCalc;
  const m = E && E.model();
  if (!m) return null;
  const deschise = E.deschise ? E.deschise() : [];
  if (cfg.combina && deschise.length > 1) {
    cfg.selectie = cfg.selectie || {};
    const CF = typeof I18n !== 'undefined' && I18n.limba() === 'en' ? 'File' : 'Fișier';
    const antete = [CF], idx = new Map([[Reguli.norm(CF), 0]]), randuri = [], parti = [];
    for (const d of deschise) {
      const sel = cfg.selectie[d.nume] || (cfg.selectie[d.nume] = { inclus: true, foaie: '' });
      const foaie = d.model.foi.includes(sel.foaie) ? sel.foaie : (d.model.foi.find(f => Reguli.norm(f) === Reguli.norm(cfg.foaie)) || d.model.foi[0]);
      sel.foaie = foaie;
      if (!sel.inclus) { parti.push({ nume: d.nume, foi: d.model.foi, foaie, inclus: false, n: 0 }); continue; }
      const t = tabelDin(d.model, foaie, 0);
      const map = t.antete.map(a => { const k = Reguli.norm(a); if (!idx.has(k)) { idx.set(k, antete.length); antete.push(a); } return idx.get(k); });
      for (const r of t.randuri) { const row = []; row[0] = d.nume; r.forEach((v, i) => { row[map[i]] = v; }); randuri.push(row); }
      parti.push({ nume: d.nume, foi: d.model.foi, foaie, inclus: true, n: t.randuri.length, are: new Set(map) });
    }
    // coloane care lipsesc din unele fisiere: acolo raman goale, deci sumele ar iesi mai mici fara sa se vada
    const incluse = parti.filter(p => p.inclus), lipsuri = [];
    if (incluse.length > 1) antete.forEach((a, i) => {
      if (!i) return;
      const fara = incluse.filter(p => !p.are.has(i)).map(p => p.nume);
      if (fara.length) lipsuri.push({ coloana: a, fara });
    });
    return { combinat: true, parti, foi: [], antete, lipsuri, randuri: randuri.map(r => antete.map((_, i) => r[i] ?? null)) };
  }
  if (!m.foi.includes(cfg.foaie)) cfg.foaie = m.foi[0];
  const t = tabelDin(m, cfg.foaie, cfg.antet);
  cfg.antet = t.antet;
  return { foi: m.foi, antete: t.antete, randuri: t.randuri, parti: [] };
}

function coloaneDupaReguli(antete) {
  return antete.concat(cfg.reguli.filter(r => r.tip !== 'filtru' && r.nume).map(r => r.nume.trim()));
}

// ---------- desen ----------
const opt = (vals, sel, gol) => (gol !== undefined ? `<option value="">${esc(gol)}</option>` : '') + vals.map(v => `<option${v === sel ? ' selected' : ''}>${esc(v)}</option>`).join('');

function deseneaza() {
  const s = sursa();
  $('rFara').hidden = !!s; $('rCu').hidden = !s;
  $('rTitlu').value = cfg.titlu || '';
  if (s) {
    const n = window.ExcelCalc.deschise ? window.ExcelCalc.deschise().length : 1;
    $('rMod').innerHTML = `<option value="unul">Doar fișierul activ (${esc(window.ExcelCalc.numeFisier())})</option>` + (n > 1 ? `<option value="toate"${cfg.combina ? ' selected' : ''}>Combină fișierele deschise (${n})</option>` : '');
    $('rModRand').hidden = n < 2;
    $('rFiecare').hidden = n < 2;
    $('rUnul').hidden = !!s.combinat; $('rCombo').hidden = !s.combinat;
    if (!s.combinat) { $('rFoaie').innerHTML = opt(s.foi, cfg.foaie); $('rAntet').value = cfg.antet; }
    else $('rCombo').innerHTML = s.parti.map((p, i) => `<div class="cf" data-n="${esc(p.nume)}"><label class="chk"><input type="checkbox"${p.inclus ? ' checked' : ''} data-k="inclus"> <b>${esc(p.nume)}</b></label>
      <select data-k="foaie" aria-label="Foaia din ${esc(p.nume)}" translate="no">${opt(p.foi, p.foaie)}</select><span class="dep">${p.inclus ? p.n + ' rânduri' : 'exclus'}</span></div>`).join('');
    const lip = (s.lipsuri || []).map(l => `Coloana „${esc(l.coloana)}” lipsește din ${l.fara.length} ${l.fara.length === 1 ? 'fișier' : 'fișiere'} (${esc(l.fara.slice(0, 3).join(', '))}${l.fara.length > 3 ? ` + încă ${l.fara.length - 3}` : ''}); acolo rămâne goală.`);
    $('rInfo').innerHTML = (lip.length ? `<div class="alerta">${lip.map(x => `<div>${x}</div>`).join('')}<div>Verifică dacă e aceeași coloană scrisă altfel și redenumește-o în fișier.</div></div>` : '') + `<b>${s.randuri.length}</b> rânduri de date${s.combinat ? ` din ${s.parti.filter(p => p.inclus).length} fișiere. Coloanele cu același nume se unesc, iar „Fișier” arată sursa fiecărui rând` : ''} · ${s.antete.map(a => `<span class="col" translate="no">${esc(a)}</span>`).join(' ')}`;
  }
  const cols = s ? coloaneDupaReguli(s.antete) : coloaneDupaReguli([]);
  // reguli
  $('rReguli').innerHTML = cfg.reguli.length ? cfg.reguli.map((r, i) => `<div class="regula ${r.tip === 'filtru' ? 'f' : ''}" data-i="${i}">
      <select data-k="tip" aria-label="Tipul regulii"><option value="calcul"${r.tip !== 'filtru' ? ' selected' : ''}>Calcul</option><option value="filtru"${r.tip === 'filtru' ? ' selected' : ''}>Filtru</option></select>
      <input data-k="nume" value="${esc(r.nume)}" placeholder="${r.tip === 'filtru' ? 'Nume filtru (opțional)' : 'Numele coloanei noi'}" aria-label="Nume">
      <input data-k="formula" class="formula" value="${esc(r.formula)}" placeholder="${r.tip === 'filtru' ? '[Valoare] > 0' : '[Cantitate] * [Pret]'}" aria-label="Formula" spellcheck="false">
      <span class="mut"><button class="mic" data-a="sus" aria-label="Mută mai sus">↑</button><button class="mic" data-a="jos" aria-label="Mută mai jos">↓</button><button class="mic del" data-a="x" aria-label="Șterge regula">✕</button></span>
    </div>`).join('') : '<p class="sub">Nicio regulă încă. Adaugă una sau las-o pe AI să le scrie.</p>';
  deseneazaOrg(cols);
  if ($('rAsCol')) $('rAsCol').innerHTML = cols.map(c => `<button class="chip" data-t="${esc(c)}">${esc(c)}</button>`).join('');
}

function deseneazaOrg(cols) {
  if (!cols) { const s = sursa(); cols = coloaneDupaReguli(s ? s.antete : []); }
  // organizare
  $('rG1').innerHTML = opt(cols, cfg.grupare[0], 'Fără grupare');
  $('rG2').innerHTML = opt(cols, cfg.grupare[1], 'Fără al doilea nivel');
  $('rAg').innerHTML = cfg.agregari.map((a, i) => `<div class="ag" data-i="${i}">
      <select data-k="functie" aria-label="Funcția">${Object.entries(F).map(([k, v]) => `<option value="${k}"${k === a.functie ? ' selected' : ''}>${v}</option>`).join('')}</select>
      <select data-k="coloana" aria-label="Coloana" translate="no">${opt(cols, a.coloana, 'Alege coloana')}</select>
      <button class="mic del" data-a="x" aria-label="Șterge totalul">✕</button></div>`).join('');
  const etAg = cfg.agregari.filter(a => a.coloana).map(a => `${F[a.functie || 'suma']} ${a.coloana}`);
  $('rSort').innerHTML = opt([...new Set(cols.concat(etAg))], cfg.sortare.coloana, 'Ordinea implicită');
  $('rDir').value = cfg.sortare.directie || 'asc';
  $('rTop').value = cfg.top || '';
  pastreaza();
}

// ---------- evenimente pas 1-3 ----------
$('rFoaie').addEventListener('change', e => { cfg.foaie = e.target.value; cfg.antet = 0; deseneaza(); });
$('rMod').addEventListener('change', e => { cfg.combina = e.target.value === 'toate'; deseneaza(); });
$('rCombo').addEventListener('change', e => {
  const r = e.target.closest('.cf'); if (!r) return;
  cfg.selectie = cfg.selectie || {};
  const sel = cfg.selectie[r.dataset.n] || (cfg.selectie[r.dataset.n] = { inclus: true, foaie: '' });
  if (e.target.dataset.k === 'inclus') sel.inclus = e.target.checked; else sel.foaie = e.target.value;
  deseneaza();
});
$('rMai').addEventListener('click', () => $('fisier').click());
$('rAntet').addEventListener('change', e => { cfg.antet = Math.max(1, Number(e.target.value) || 1); deseneaza(); });
$('rTitlu').addEventListener('input', e => { cfg.titlu = e.target.value; pastreaza(); });

$('rReguli').addEventListener('input', e => {
  const row = e.target.closest('.regula'); if (!row) return;
  cfg.reguli[row.dataset.i][e.target.dataset.k] = e.target.value; pastreaza();
});
$('rReguli').addEventListener('change', e => {
  if (e.target.dataset.k === 'tip') deseneaza();
  if (e.target.dataset.k === 'nume') deseneazaOrg();
});
$('rReguli').addEventListener('click', e => {
  const b = e.target.closest('button[data-a]'); if (!b) return;
  const i = Number(b.closest('.regula').dataset.i), R = cfg.reguli;
  if (b.dataset.a === 'x') R.splice(i, 1);
  if (b.dataset.a === 'sus' && i > 0) [R[i - 1], R[i]] = [R[i], R[i - 1]];
  if (b.dataset.a === 'jos' && i < R.length - 1) [R[i + 1], R[i]] = [R[i], R[i + 1]];
  deseneaza();
});
$('rAddCalc').addEventListener('click', () => { cfg.reguli.push({ tip: 'calcul', nume: '', formula: '' }); deseneaza(); $('rReguli').querySelector('.regula:last-child input[data-k=nume]')?.focus(); });
$('rAddFiltru').addEventListener('click', () => { cfg.reguli.push({ tip: 'filtru', nume: '', formula: '' }); deseneaza(); $('rReguli').querySelector('.regula:last-child input[data-k=formula]')?.focus(); });

$('rG1').addEventListener('change', e => { cfg.grupare[0] = e.target.value; if (!e.target.value) cfg.grupare[1] = ''; deseneaza(); });
$('rG2').addEventListener('change', e => { cfg.grupare[1] = e.target.value; deseneaza(); });
$('rAg').addEventListener('change', e => { const r = e.target.closest('.ag'); if (r) { cfg.agregari[r.dataset.i][e.target.dataset.k] = e.target.value; deseneaza(); } });
$('rAg').addEventListener('click', e => { const b = e.target.closest('button[data-a=x]'); if (b) { cfg.agregari.splice(Number(b.closest('.ag').dataset.i), 1); deseneaza(); } });
$('rAgAdd').addEventListener('click', () => { cfg.agregari.push({ functie: 'suma', coloana: '' }); deseneaza(); });
$('rSort').addEventListener('change', e => { cfg.sortare.coloana = e.target.value; pastreaza(); });
$('rDir').addEventListener('change', e => { cfg.sortare.directie = e.target.value; pastreaza(); });
$('rTop').addEventListener('change', e => { cfg.top = Math.max(0, Number(e.target.value) || 0); pastreaza(); });

// ---------- raportul ----------
function genereaza() {
  const s = sursa();
  if (!s) { stare('Încarcă întâi un fișier cu date.'); return; }
  const reguli = cfg.reguli.filter(r => String(r.formula || '').trim());
  const res = Reguli.aplica(HyperFormula, s.antete, s.randuri, reguli);
  for (const l of s.lipsuri || []) res.erori.push({ regula: l.coloana, mesaj: `Coloana „${l.coloana}” lipsește din ${l.fara.length} ${l.fara.length === 1 ? 'fișier' : 'fișiere'} (${l.fara.slice(0, 3).join(', ')}${l.fara.length > 3 ? ` + încă ${l.fara.length - 3}` : ''}); acolo rămâne goală.` });
  let out;
  try { out = Reguli.grupeaza(res.antete, res.randuri, { ...cfg, grupare: cfg.grupare.filter(Boolean) }); }
  catch (e) { stare(e.message); return; }
  ultim = { s, res, out, cand: new Date(), fisier: s.combinat ? (n => n.length > 4 ? `${n.slice(0, 3).join(', ')} + încă ${n.length - 3} fișiere` : n.join(', '))(s.parti.filter(p => p.inclus).map(p => p.nume)) : window.ExcelCalc.numeFisier(), foaie: s.combinat ? s.parti.filter(p => p.inclus).map(p => p.foaie).filter((v, i, a) => a.indexOf(v) === i).join(', ') : cfg.foaie };
  comentariu = '';
  $('rRaport').innerHTML = continutRaport(ultim);
  $('rRaportCard').hidden = false;
  $('rRaportCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  stare(res.erori.length ? `Raport generat, cu ${res.erori.length} ${res.erori.length === 1 ? 'problemă' : 'probleme'} la reguli.` : 'Raport generat.');
}

function continutRaport(u, cuComentariu) {
  const { s, res, out } = u;
  const total = out.linii.find(l => l.tip === 'total');
  const kpi = [['Rânduri inițiale', s.randuri.length], ['Rânduri după reguli', res.randuri.length]];
  if (total) out.coloane.forEach((c, i) => { if (out.numeric[i] && typeof total.celule[i] === 'number') kpi.push([c, total.celule[i]]); });
  const max = Math.max(1, ...out.grafic.map(g => Math.abs(g.valoare)));
  const bare = out.grafic.slice(0, 12);
  return `<div class="rp">
    <h2 class="rp-t">${esc(cfg.titlu || 'Raport')}</h2>
    <p class="rp-m">Generat la ${esc(u.cand.toLocaleString(window.LOC ? LOC() : 'ro-RO'))} din ${esc(u.fisier)}, ${u.s.combinat ? 'foile' : 'foaia'} ${esc(u.foaie)}</p>
    <div class="rp-k">${kpi.slice(0, 6).map(([e, v]) => `<div><span>${esc(e)}</span><b>${esc(fmt(v))}</b></div>`).join('')}</div>
    ${typeof RaportHtml !== 'undefined' ? `<div class="rp-v"><h3>Verificări automate</h3><ul translate="no">${RaportHtml.verificari(u, cfg).map(x => `<li class="${x.s}">${esc(x.t)}</li>`).join('')}</ul></div>` : ''}
    ${res.erori.length && typeof RaportHtml === 'undefined' ? `<div class="alerta"><b>Probleme la reguli:</b><ul>${res.erori.map(e => `<li><b>${esc(e.regula)}</b>: ${esc(e.mesaj)}</li>`).join('')}</ul></div>` : ''}
    ${cuComentariu && comentariu ? `<div class="rp-c"><h3>Comentariu</h3><p>${esc(comentariu)}</p></div>` : ''}
    ${bare.length ? `<h3>${esc(out.eticheteGrafic)} pe ${esc(out.coloane[0])}</h3><div class="rp-g" translate="no">${bare.map(g => `<div class="rb"><span class="be">${esc(g.eticheta)}</span><span class="bt"><i style="width:${(Math.abs(g.valoare) / max * 100).toFixed(1)}%"></i></span><span class="bv">${esc(fmt(g.valoare))}</span></div>`).join('')}</div>` : ''}
    <div class="scroll" translate="no"><table class="rp-tab"><thead><tr>${out.coloane.map((c, i) => `<th class="${out.numeric[i] ? 'n' : ''}">${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${out.linii.slice(0, 2000).map(l => `<tr class="${l.tip}">${l.celule.map((v, i) => `<td class="${out.numeric[i] ? 'n' : ''}">${esc(fmt(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${out.linii.length > 2000 ? `<p class="rp-m">Afișez primele 2000 de rânduri din ${out.linii.length}. Exportul Excel le conține pe toate.</p>` : ''}
    <h3>Pașii aplicați</h3>
    <ol class="rp-p">${res.pasi.length ? res.pasi.map(p => `<li>${p.tip === 'filtru' ? 'Filtru' : 'Coloană'} <b>${esc(p.regula)}</b>${p.tip === 'filtru' ? `: au rămas ${p.randuri} rânduri (${p.eliminate} eliminate)` : ''}</li>`).join('') : '<li>Fără reguli: datele așa cum sunt în fișier.</li>'}
    ${cfg.grupare.filter(Boolean).length ? `<li>Grupare după ${cfg.grupare.filter(Boolean).map(esc).join(', apoi ')}</li>` : ''}</ol>
  </div>`;
}

$('rGen').addEventListener('click', () => {
  stare('Se calculează raportul…'); $('rGen').disabled = true;
  // lasa pagina sa afiseze mesajul inainte de calculul lung
  setTimeout(() => { try { genereaza(); } finally { $('rGen').disabled = false; } }, 30);
});

// ---------- asistentul: din cuvinte sau formula lipita -> reguli verificate ----------
let propuneri = null;
const ASIS = () => typeof Asistent !== 'undefined';
function verifica(lista) {
  const s = sursa(); if (!s) return lista;
  const prob = s.randuri.slice(0, 6), baza = cfg.reguli.filter(r => String(r.formula || '').trim());
  const acc = [];
  for (const r of lista) {
    const res = Reguli.aplica(HyperFormula, s.antete, prob, [...baza, ...acc, r]);
    const er = res.erori.find(e => e.regula === r.nume) || (r.erori && r.erori.length ? { mesaj: r.erori.join(' ') } : null);
    const ci = res.antete.indexOf(r.nume);
    r.eroare = er ? er.mesaj : '';
    r.exemplu = r.tip === 'filtru' ? `păstrează ${res.randuri.length} din ${prob.length} rânduri de probă` : res.randuri.slice(0, 3).map(x => fmtv(x[ci])).join(' · ');
    r.ales = !r.eroare;
    acc.push(r);
  }
  return lista;
}
const fmtv = v => typeof v === 'number' ? nf.format(v) : (v === null || v === undefined || v === '' ? '—' : String(v));
function deseneazaProp() {
  if (!propuneri) { $('rAsRez').innerHTML = ''; return; }
  const { reguli, organizare, neintelese, sursaP } = propuneri;
  const F2 = { suma: 'Suma', numar: 'Număr', medie: 'Media', min: 'Minim', max: 'Maxim' };
  $('rAsRez').innerHTML = (reguli.length ? reguli.map((r, i) => `<div class="rprop${r.eroare ? ' err' : ''}"><label><input type="checkbox" data-i="${i}"${r.ales ? ' checked' : ''}> ${r.tip === 'filtru' ? 'Filtru' : 'Coloană'}: ${esc(r.nume)}</label>
      <code>${esc(r.formula)}</code><small>${esc(r.explicatie || '')}${r.note && r.note.length ? ' · am adaptat: ' + esc(r.note.join(', ')) : ''}</small>
      <div class="pv">${r.eroare ? `<b>Problemă:</b> ${esc(r.eroare)}` : `Probă: ${esc(r.exemplu)}`}</div></div>`).join('') : '') +
    (organizare ? `<div class="rprop"><label><input type="checkbox" id="rAsOrg" checked> Organizare</label><small>${[
      organizare.grupare && organizare.grupare.length ? 'grupare după ' + organizare.grupare.map(esc).join(', ') : '',
      organizare.agregari && organizare.agregari.length ? 'totaluri: ' + organizare.agregari.map(a => esc(F2[a.functie] + ' ' + a.coloana)).join(', ') : '',
      organizare.sortare && organizare.sortare.coloana ? `sortare după ${esc(organizare.sortare.coloana)} ${organizare.sortare.directie === 'desc' ? 'descrescător' : 'crescător'}` : '',
      organizare.top ? `doar primele ${organizare.top}` : ''].filter(Boolean).join(' · ')}</small></div>` : '') +
    (neintelese.length ? `<p class="sub" style="margin-top:8px"><b>Nu am înțeles:</b> ${neintelese.map(esc).join(' · ')}.${aiDisponibil() ? ' Încearcă „Întreabă AI-ul”.' : ' Reformulează cu numele exacte ale coloanelor.'}</p>` : '') +
    ((reguli.length || organizare) ? `<div class="bara"><button class="go" id="rAsAplica">Adaugă selectate</button><button class="mic del" id="rAsRenunt">Renunță</button><span class="dep">${esc(sursaP)}</span></div>` : '');
}
function coloaneActuale() { const s = sursa(); return s ? coloaneDupaReguli(s.antete) : []; }

$('rAsBtn').addEventListener('click', () => {
  const t = $('rAIcerere').value.trim();
  if (!sursa()) { $('rAIstare').textContent = 'Încarcă întâi un fișier cu date.'; return; }
  if (!t) { $('rAIstare').textContent = 'Scrie ce vrei sau lipește o formulă.'; return; }
  const r = Asistent.interpreteaza(t, coloaneActuale());
  propuneri = { reguli: verifica(r.reguli), organizare: r.organizare, neintelese: r.neintelese, sursaP: 'interpretat offline' };
  $('rAIstare').textContent = r.reguli.length || r.organizare ? 'Verifică propunerile, apoi apasă „Adaugă selectate”.' : '';
  deseneazaProp();
});

const SYS_AS = `Transformi cereri în reguli pentru un tabel de date contabile (România).
Răspunde DOAR cu JSON: {"reguli":[{"tip":"calcul"|"filtru","nume":"...","formula":"...","explicatie":"..."}],"organizare":{"grupare":[],"agregari":[{"functie":"suma|numar|medie|min|max","coloana":"..."}],"sortare":{"coloana":"","directie":"asc|desc"},"top":0} sau null}
Formulele sunt formule Excel fără „=”, funcții în engleză, virgulă ca separator. [Coloană] = valoarea de pe rândul curent, {Coloană} = toată coloana. Folosește exact numele coloanelor primite (sau ale coloanelor calculate definite mai sus în listă).`;
async function aiPropune(t, eroriPrec) {
  const s = sursa();
  const ctx = JSON.stringify({ coloane: coloaneActuale(), exemple: s.randuri.slice(0, 5) });
  const j = await window.AI.intreaba(SYS_AS, `Tabelul: ${ctx}\nCererea: ${t}` + (eroriPrec ? `\nÎncercarea anterioară a avut erorile: ${eroriPrec}. Corectează-le.` : ''), true);
  const reguli = (j && Array.isArray(j.reguli) ? j.reguli : []).filter(r => r && r.formula).map(r => {
    const c = Asistent.curata(String(r.formula)); const l = Asistent.laColoane(c.formula, s.antete);
    return { tip: r.tip === 'filtru' ? 'filtru' : 'calcul', nume: String(r.nume || 'Calcul'), formula: l.formula, explicatie: String(r.explicatie || ''), note: [...c.note, ...l.note] };
  });
  return { reguli: verifica(reguli), organizare: j && j.organizare && typeof j.organizare === 'object' ? j.organizare : null };
}
$('rAsAI').addEventListener('click', async () => {
  const t = $('rAIcerere').value.trim();
  if (!sursa() || !t) { $('rAIstare').textContent = !t ? 'Scrie ce vrei.' : 'Încarcă întâi un fișier cu date.'; return; }
  if (!aiDisponibil()) { $('rAIstare').textContent = (window.AI?.motiv?.() || 'Asistentul AI nu e disponibil aici.') + ' „Propune” merge și fără AI.'; return; }
  $('rAsAI').disabled = true; $('rAIstare').textContent = 'AI-ul scrie regulile…';
  try {
    let r = await aiPropune(t);
    const er = r.reguli.filter(x => x.eroare).map(x => `${x.nume}: ${x.eroare}`).join('; ');
    if (er) { $('rAIstare').textContent = 'Corectez o eroare…'; r = await aiPropune(t, er); }
    propuneri = { ...r, neintelese: [], sursaP: 'propus de AI' };
    $('rAIstare').textContent = 'Verifică propunerile, apoi apasă „Adaugă selectate”.';
    deseneazaProp();
  } catch (e) { $('rAIstare').textContent = (e && e.message) || 'AI-ul nu a reușit.'; }
  finally { $('rAsAI').disabled = false; }
});
$('rAsRez').addEventListener('change', e => { const i = e.target.dataset.i; if (i !== undefined) propuneri.reguli[i].ales = e.target.checked; });
$('rAsRez').addEventListener('click', e => {
  const id = e.target.closest('button')?.id;
  if (id === 'rAsRenunt') { propuneri = null; deseneazaProp(); $('rAIstare').textContent = ''; }
  if (id === 'rAsAplica') {
    const alese = propuneri.reguli.filter(r => r.ales);
    cfg.reguli.push(...alese.map(r => ({ tip: r.tip, nume: r.nume, formula: r.formula })));
    const o = propuneri.organizare;
    if (o && $('rAsOrg')?.checked) {
      if (o.grupare && o.grupare.length) cfg.grupare = [o.grupare[0] || '', o.grupare[1] || ''];
      if (o.agregari && o.agregari.length) cfg.agregari = o.agregari.filter(a => a.coloana).map(a => ({ coloana: a.coloana, functie: F[a.functie] ? a.functie : 'suma' }));
      if (o.sortare && o.sortare.coloana) cfg.sortare = { coloana: o.sortare.coloana, directie: o.sortare.directie === 'desc' ? 'desc' : 'asc' };
      if (o.top) cfg.top = Number(o.top) || 0;
    }
    propuneri = null; deseneazaProp(); deseneaza();
    $('rAIstare').textContent = `Am adăugat ${alese.length} ${alese.length === 1 ? 'regulă' : 'reguli'}${o && $('rAsOrg') ? ' și organizarea' : ''}. Apasă „Generează raportul”.`;
    $('rAIcerere').value = '';
  }
});
$('rAIcerere').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('rAsBtn').click(); } });
$('rAsCol').addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  const ta = $('rAIcerere'), p = ta.selectionStart ?? ta.value.length;
  ta.value = ta.value.slice(0, p) + b.dataset.t + ta.value.slice(ta.selectionEnd ?? p); ta.focus();
});

// formula scrisa de mana: traduce ; , virgula zecimala, adrese E2 -> [Coloana]
$('rReguli').addEventListener('focusout', e => {
  if (e.target.dataset.k !== 'formula' || !ASIS()) return;
  const v = e.target.value.trim(); if (!v) return;
  const s = sursa(); if (!s) return;
  const c = Asistent.curata(v), l = Asistent.laColoane(c.formula, s.antete);
  if (l.formula !== v) {
    const i = e.target.closest('.regula').dataset.i;
    cfg.reguli[i].formula = l.formula; e.target.value = l.formula; pastreaza();
    stare(`Am adaptat formula: ${[...c.note, ...l.note].join(', ')}${l.erori.length ? '. ' + l.erori.join(' ') : ''}`);
  }
});
$('rFiecare').addEventListener('click', async () => {
  const lista = window.ExcelCalc.deschise ? window.ExcelCalc.deschise() : [];
  if (lista.length < 2) { stare('Deschide cel puțin două fișiere.'); return; }
  const reguli = cfg.reguli.filter(r => String(r.formula || '').trim());
  const wb = XLSX.utils.book_new(), sumar = [typeof I18n !== 'undefined' && I18n.limba() === 'en' ? ['File', 'Sheet', 'Rows', 'After rules', 'Problems'] : ['Fișier', 'Foaia', 'Rânduri', 'După reguli', 'Probleme']], nume = new Set();
  let n = 0;
  for (const d of lista) {
    const sel = (cfg.selectie || {})[d.nume];
    if (cfg.combina && sel && !sel.inclus) continue;
    const foaie = sel && d.model.foi.includes(sel.foaie) ? sel.foaie : (d.model.foi.find(f => Reguli.norm(f) === Reguli.norm(cfg.foaie)) || d.model.foi[0]);
    const t = tabelDin(d.model, foaie, 0);
    const res = Reguli.aplica(HyperFormula, t.antete, t.randuri, reguli);
    let out;
    try { out = Reguli.grupeaza(res.antete, res.randuri, { ...cfg, grupare: cfg.grupare.filter(Boolean) }); }
    catch (e) { sumar.push([d.nume, foaie, t.randuri.length, '', e.message]); continue; }
    let sh = d.nume.replace(/\.[a-z0-9]+$/i, '').replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 28) || 'Fisier';
    while (nume.has(sh)) sh = sh.slice(0, 25) + '~' + (++n);
    nume.add(sh);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([[cfg.titlu || 'Raport'], [`${d.nume}, foaia ${foaie}`], [], out.coloane, ...out.linii.map(l => l.celule)]), sh);
    sumar.push([d.nume, foaie, t.randuri.length, res.randuri.length, [...res.erori.map(e => `${e.regula}: ${e.mesaj}`), ...out.probleme.filter(p => p.necitite).map(p => typeof I18n !== 'undefined' && I18n.limba() === 'en' ? `${p.coloana}: ${p.necitite} values not in the total (e.g. ${p.exemplu})` : `${p.coloana}: ${p.necitite} valori nu au intrat în total (ex. ${p.exemplu})`)].join('; ')]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sumar), 'Sumar');
  wb.SheetNames.unshift(wb.SheetNames.pop());
  XLSX.utils.book_append_sheet(wb, reguliCaFoaie(), 'Reguli');
  const bytes = new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
  const fis = slug(cfg.titlu) + '-pe-fisiere.xlsx';
  try {
    await window.ExcelCalc.descarca(fis, bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    window.Istoric?.adauga({ nume: fis, actiune: 'Raport', bytes, wb });
    stare(`Am făcut câte un raport pentru ${sumar.length - 1} fișiere, într-un singur Excel cu o foaie pentru fiecare.`);
  } catch (e) { stare(e.message || 'Descărcarea nu a reușit.'); }
});

const slug = t => String(t || 'raport').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-') || 'raport';

$('rXls').addEventListener('click', async () => {
  if (!ultim) return;
  const { res, out, s } = ultim;
  const wb = XLSX.utils.book_new();
  const r = [[cfg.titlu || 'Raport'], [`Generat la ${ultim.cand.toLocaleString(window.LOC ? LOC() : 'ro-RO')} din ${ultim.fisier}, foaia ${ultim.foaie}`], [], out.coloane, ...out.linii.map(l => l.celule)];
  if (comentariu) r.push([], ['Comentariu'], [comentariu]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(r), 'Raport');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([res.antete, ...res.randuri]), 'Date prelucrate');
  XLSX.utils.book_append_sheet(wb, reguliCaFoaie(), 'Reguli');
  const bytes = new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
  const nume = slug(cfg.titlu) + '.xlsx';
  try {
    await window.ExcelCalc.descarca(nume, bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    window.Istoric?.adauga({ nume, actiune: 'Raport', bytes, wb });
    stare('Raportul Excel a fost descărcat și pus în istoric.');
  } catch (e) { stare(e.message || 'Descărcarea nu a reușit.'); }
});

$('rHtml').addEventListener('click', async () => {
  if (!ultim) return;
  const doc = RaportHtml.document(ultim, cfg, comentariu, (document.getElementById('versiune') || {}).textContent);
  const nume = slug(cfg.titlu) + '.html';
  try {
    await window.ExcelCalc.descarca(nume, new TextEncoder().encode(doc), 'text/html');
    stare('Raportul HTML a fost descărcat: verificări, grafice, rezultat, pe fișiere și reguli. Îl poți deschide în browser și tipări ca PDF.');
  } catch (e) { stare(e.message || 'Descărcarea nu a reușit.'); }
});

$('rPng').addEventListener('click', async () => {
  if (!ultim) return;
  try {
    const b = await RaportHtml.png(ultim, cfg);
    await window.ExcelCalc.descarca(slug(cfg.titlu) + '.png', b, 'image/png');
    stare('Imaginea raportului a fost descărcată.');
  } catch (e) { stare(e.message || 'Descărcarea nu a reușit.'); }
});

$('rCopy').addEventListener('click', async () => {
  if (!ultim) return;
  const t = [ultim.out.coloane, ...ultim.out.linii.map(l => l.celule)].map(r => r.map(v => v ?? '').join('\t')).join('\n');
  try { await navigator.clipboard.writeText(t); stare('Tabelul e în clipboard, gata de lipit în Excel.'); } catch { stare('Browserul nu a permis copierea.'); }
});

// ---------- AI ----------
const SYS_REGULI = `Configurezi reguli de calcul și rapoarte pentru un tabel de date contabile (România).
Primești coloanele, câteva rânduri exemplu și cererea utilizatorului. Răspunde DOAR cu JSON valid:
{"titlu":"...","reguli":[{"tip":"calcul","nume":"TVA","formula":"ROUND([Valoare]*0.21,2)"},{"tip":"filtru","nume":"Doar cheltuieli","formula":"LEFT([Cont],1)=\\"6\\""}],"grupare":["Luna",""],"agregari":[{"coloana":"Valoare","functie":"suma"}],"sortare":{"coloana":"Suma Valoare","directie":"desc"},"top":0}
Reguli de scriere:
- Formulele sunt formule Excel (funcții în engleză, virgulă ca separator). [Nume coloană] = valoarea de pe rândul curent; {Nume coloană} = toată coloana, ex. [Valoare]/SUM({Valoare}).
- Folosește exact numele coloanelor primite sau ale coloanelor calculate definite mai sus în listă.
- Regulile se aplică în ordine; un filtru păstrează rândurile unde formula e adevărată.
- "grupare" are cel mult 2 coloane (șir gol dacă nu). "functie" este una din: suma, numar, medie, min, max.
- "sortare.coloana" poate fi o coloană de grupare sau eticheta unui total: "Suma Valoare", "Număr Valoare", "Media Valoare", "Minim Valoare", "Maxim Valoare".
- Cotele fiscale le pui ca numere în formule și le menționezi în titlu sau le explici prin nume clare.`;
const SYS_COM = `Ești un contabil care scrie un comentariu scurt (4-8 propoziții, în română) la un raport. Spune ce reiese din cifre: totaluri, cele mai mari poziții, diferențe între grupuri, lucruri neobișnuite. Folosește doar cifrele primite și nu inventa altele.`;

function aiDisponibil() { return window.AI && window.AI.disponibil && window.AI.disponibil(); }

$('rAIbtn').addEventListener('click', async () => {
  const cerere = $('rAIcerere').value.trim(), s = sursa();
  if (!cerere) { $('rAIstare').textContent = 'Descrie ce reguli și ce raport vrei.'; return; }
  if (!s) { $('rAIstare').textContent = 'Încarcă întâi un fișier cu date.'; return; }
  if (!aiDisponibil()) { $('rAIstare').textContent = window.AI?.motiv?.() || 'Asistentul AI nu e disponibil aici.'; return; }
  $('rAIbtn').disabled = true; $('rAIstare').textContent = 'AI-ul scrie regulile… de obicei 10–40 de secunde.';
  try {
    const ctx = JSON.stringify({ coloane: s.antete, exemple: s.randuri.slice(0, 6) });
    const j = await window.AI.intreaba(SYS_REGULI, `Tabelul:\n${ctx}\n\nCererea: ${cerere}`, true);
    if (!j || !Array.isArray(j.reguli)) throw new Error('AI-ul nu a trimis reguli valide. Încearcă din nou.');
    cfg.titlu = j.titlu || cfg.titlu;
    cfg.reguli = j.reguli.filter(r => r && r.formula).map(r => ({ tip: r.tip === 'filtru' ? 'filtru' : 'calcul', nume: String(r.nume || ''), formula: String(r.formula) }));
    const g = Array.isArray(j.grupare) ? j.grupare : [];
    cfg.grupare = [g[0] || '', g[1] || ''];
    cfg.agregari = (Array.isArray(j.agregari) ? j.agregari : []).filter(a => a && a.coloana).map(a => ({ coloana: String(a.coloana), functie: F[a.functie] ? a.functie : 'suma' }));
    cfg.sortare = { coloana: (j.sortare && j.sortare.coloana) || '', directie: j.sortare && j.sortare.directie === 'desc' ? 'desc' : 'asc' };
    cfg.top = Number(j.top) || 0;
    deseneaza();
    $('rAIstare').textContent = `Gata: ${cfg.reguli.length} ${cfg.reguli.length === 1 ? 'regulă' : 'reguli'}. Verifică-le, apoi apasă „Generează raportul”.`;
  } catch (e) { $('rAIstare').textContent = (e && e.message) || 'AI-ul nu a reușit. Încearcă din nou.'; }
  finally { $('rAIbtn').disabled = false; }
});

$('rAIcom').addEventListener('click', async () => {
  if (!ultim) return;
  if (!aiDisponibil()) { stare(window.AI?.motiv?.() || 'Asistentul AI nu e disponibil aici.'); return; }
  $('rAIcom').disabled = true; stare('AI-ul scrie comentariul…');
  try {
    const { out, res, s } = ultim;
    const ctx = JSON.stringify({ titlu: cfg.titlu, randuriInitiale: s.randuri.length, randuriDupaReguli: res.randuri.length, coloane: out.coloane, linii: out.linii.slice(0, 150).map(l => [l.tip, ...l.celule]) });
    comentariu = String(await window.AI.intreaba(SYS_COM, ctx, false) || '').trim();
    $('rRaport').innerHTML = continutRaport(ultim, true);
    stare('Comentariul a fost adăugat în raport și va apărea și în exporturi.');
  } catch (e) { stare((e && e.message) || 'AI-ul nu a reușit.'); }
  finally { $('rAIcom').disabled = false; }
});

// ---------- seturi de reguli ----------
let sDb = null, sUid = null, seturi = [];
const colSet = () => sDb.doc(`data/users/${sUid}/seturi`).collection('lista');
const SALVAT = () => ({ titlu: cfg.titlu, reguli: cfg.reguli, grupare: cfg.grupare, agregari: cfg.agregari, sortare: cfg.sortare, top: cfg.top });

async function listeaza() {
  try {
    if (sDb) seturi = (await colSet().orderBy('data', 'desc').limit(200).get()).docs.map(d => ({ id: d.id, ...d.data() }));
    else seturi = JSON.parse(localStorage.getItem('excelcalc.seturi') || '[]');
  } catch { seturi = []; }
  $('rSeturi').innerHTML = seturi.length ? seturi.map(x => `<option value="${esc(x.id)}">${esc(x.nume)}</option>`).join('') : '<option value="">Niciun set salvat</option>';
}
async function salveazaSet(nume) {
  const x = { id: Date.now().toString(36), nume, data: new Date().toISOString(), cfg: JSON.stringify(SALVAT()) };
  if (sDb) await colSet().doc(x.id).set(x);
  else { const l = JSON.parse(localStorage.getItem('excelcalc.seturi') || '[]'); l.unshift(x); localStorage.setItem('excelcalc.seturi', JSON.stringify(l)); }
  await listeaza(); $('rSeturi').value = x.id;
}
function aplicaSet(c) {
  const o = typeof c === 'string' ? JSON.parse(c) : c;
  if (!o || !Array.isArray(o.reguli)) throw new Error('Fișierul nu conține un set de reguli ExcelCalc.');
  cfg = { ...cfg, titlu: o.titlu || cfg.titlu, reguli: o.reguli.map(r => ({ tip: r.tip === 'filtru' ? 'filtru' : 'calcul', nume: String(r.nume || ''), formula: String(r.formula || '') })),
    grupare: [o.grupare?.[0] || '', o.grupare?.[1] || ''], agregari: (o.agregari || []).map(a => ({ coloana: String(a.coloana || ''), functie: F[a.functie] ? a.functie : 'suma' })),
    sortare: { coloana: o.sortare?.coloana || '', directie: o.sortare?.directie === 'desc' ? 'desc' : 'asc' }, top: Number(o.top) || 0 };
  deseneaza();
}

$('rSetSalv').addEventListener('click', async () => {
  const n = $('rSetNume').value.trim() || cfg.titlu || 'Set de reguli';
  try { await salveazaSet(n); $('rSetNume').value = ''; $('rSetStare').textContent = `Am salvat „${n}”.`; }
  catch { $('rSetStare').textContent = 'Setul nu a putut fi salvat.'; }
});
$('rSetInc').addEventListener('click', () => {
  const x = seturi.find(s => s.id === $('rSeturi').value); if (!x) return;
  try { aplicaSet(x.cfg); $('rSetStare').textContent = `Am încărcat „${x.nume}”.`; } catch (e) { $('rSetStare').textContent = e.message; }
});
$('rSetSterge').addEventListener('click', async e => {
  const b = e.currentTarget, x = seturi.find(s => s.id === $('rSeturi').value); if (!x) return;
  if (b.dataset.sigur !== '1') { b.dataset.sigur = '1'; b.textContent = 'Sigur?'; setTimeout(() => { b.dataset.sigur = ''; b.textContent = 'Șterge'; }, 3000); return; }
  b.dataset.sigur = ''; b.textContent = 'Șterge';
  try {
    if (sDb) await colSet().doc(x.id).delete();
    else localStorage.setItem('excelcalc.seturi', JSON.stringify(seturi.filter(s => s.id !== x.id)));
    await listeaza(); $('rSetStare').textContent = `Am șters „${x.nume}”.`;
  } catch { $('rSetStare').textContent = 'Nu am putut șterge setul.'; }
});
$('rExport').addEventListener('click', async () => {
  const bytes = new TextEncoder().encode(JSON.stringify({ excelcalcReguli: 1, ...SALVAT() }, null, 2));
  try { await window.ExcelCalc.descarca(slug(cfg.titlu) + '-reguli.json', bytes, 'application/json'); $('rSetStare').textContent = 'Regulile au fost descărcate ca fișier JSON.'; }
  catch (e) { $('rSetStare').textContent = e.message || 'Descărcarea nu a reușit.'; }
});
function reguliDinExcel(bytes) {
  const wb = XLSX.read(bytes, { type: 'array' });
  const nume = wb.SheetNames.find(n => ['reguli', 'rules'].includes(Reguli.norm(n))) || wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[nume], { header: 1, defval: '' });
  const o = { reguli: [], grupare: [], agregari: [], sortare: {}, top: 0 };
  const FEN = { suma: ['sum', 'total'], numar: ['count', 'number'], medie: ['average', 'avg', 'mean'], min: ['min', 'minimum'], max: ['max', 'maximum'] };
  const fnDin = et => { const n = Reguli.norm(et); for (const k of Object.keys(F)) for (const w of [F[k], ...FEN[k]]) if (n.startsWith(Reguli.norm(w) + ' ')) return { k, l: n.indexOf(' ') }; return null; };
  for (const r of rows) {
    const t = Reguli.norm(r[0]);
    if (['calcul', 'coloana calculata', 'formula', 'coloana', 'calc', 'calculation', 'column', 'calculated column'].includes(t) && String(r[2]).trim()) o.reguli.push({ tip: 'calcul', nume: String(r[1]), formula: String(r[2]) });
    else if ((t === 'filtru' || t === 'filter') && String(r[2]).trim()) o.reguli.push({ tip: 'filtru', nume: String(r[1]), formula: String(r[2]) });
    else if (['grupare', 'group by', 'group', 'grouping'].includes(t)) o.grupare = r.slice(1, 3).map(String).filter(Boolean);
    else if (t === 'totaluri' || t === 'totals') o.agregari = r.slice(1).map(String).filter(Boolean).map(et => { const f = fnDin(et); return f ? { functie: f.k, coloana: et.trim().slice(f.l).trim() } : { functie: 'suma', coloana: et }; });
    else if (t === 'sortare' || t === 'sort' || t === 'sort by') o.sortare = { coloana: String(r[1] || ''), directie: /^desc/i.test(Reguli.norm(r[2])) ? 'desc' : 'asc' };
    else if (t === 'titlu' || t === 'title') o.titlu = String(r[1] || '');
    else if (['doar primele', 'top', 'only first', 'first'].includes(t)) o.top = Number(r[1]) || 0;
  }
  if (!o.reguli.length && !o.grupare.length && !o.agregari.length) throw new Error('Fișierul nu conține reguli ExcelCalc. Folosește modelul „Descarcă regulile (Excel)” ca exemplu.');
  return o;
}
function reguliCaFoaie() {
  return XLSX.utils.aoa_to_sheet([['Tip', 'Nume', 'Formula'], ...cfg.reguli.map(x => [x.tip === 'filtru' ? 'Filtru' : 'Calcul', x.nume, x.formula]), [],
    ['Titlu', cfg.titlu || ''], ['Grupare', ...cfg.grupare.filter(Boolean)], ['Totaluri', ...cfg.agregari.filter(a => a.coloana).map(a => `${F[a.functie]} ${a.coloana}`)],
    ['Sortare', cfg.sortare.coloana || '', cfg.sortare.directie === 'desc' ? 'desc' : 'asc'], ['Doar primele', cfg.top || '']]);
}
$('rImport').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    if (/\.(xlsx|xlsm|xls|ods)$/i.test(f.name)) aplicaSet(reguliDinExcel(new Uint8Array(await f.arrayBuffer())));
    else aplicaSet(await f.text());
    $('rSetStare').textContent = `Am încărcat ${cfg.reguli.length} ${cfg.reguli.length === 1 ? 'regulă' : 'reguli'} din ${f.name}.`;
  } catch (err) { $('rSetStare').textContent = err && /^Fișierul/.test(err.message) ? err.message : 'Fișierul nu conține reguli valide (JSON sau Excel).'; }
  e.target.value = '';
});
$('rExportX').addEventListener('click', async () => {
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, reguliCaFoaie(), 'Reguli');
  const bytes = new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
  try { await window.ExcelCalc.descarca(slug(cfg.titlu) + '-reguli.xlsx', bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); $('rSetStare').textContent = 'Regulile au fost descărcate ca Excel. Le poți modifica acolo și le încarci înapoi.'; }
  catch (e) { $('rSetStare').textContent = e.message || 'Descărcarea nu a reușit.'; }
});

// ---------- exemplu ----------
function incarcaExemplu() {
  const parteneri = ['Client Alfa SRL', 'Client Beta SA', 'OMV Petrom', 'Digi', 'Dedeman', 'Client Gama SRL'];
  const conturi = [['707', 'Vânzare servicii', 0], ['707', 'Vânzare servicii', 1], ['6022', 'Combustibil', 2], ['626', 'Internet și telefonie', 3], ['6028', 'Materiale', 4], ['707', 'Vânzare servicii', 5], ['623', 'Protocol', 4]];
  const rows = [['Data', 'Cont', 'Descriere', 'Partener', 'Valoare']];
  let k = 0;
  for (const luna of ['2026-10', '2026-11', '2026-12']) for (let i = 0; i < 8; i++) {
    const [cont, desc, p] = conturi[(i + k) % conturi.length];
    const zi = String(2 + i * 3).padStart(2, '0');
    const val = cont === '707' ? 2500 + ((i * 731 + k * 97) % 4000) : 60 + ((i * 173 + k * 41) % 900);
    rows.push([`${luna}-${zi}`, cont, desc, parteneri[p], val]); k++;
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Jurnal');
  window.ExcelCalc.incarca(XLSX.read(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }), { type: 'array', cellFormula: true, sheetStubs: true }), 'jurnal-exemplu.xlsx');
  cfg = { titlu: 'Venituri și cheltuieli pe luni', foaie: 'Jurnal', antet: 1,
    reguli: [
      { tip: 'calcul', nume: 'Luna', formula: 'LEFT([Data],7)' },
      { tip: 'calcul', nume: 'Tip', formula: 'IF(LEFT([Cont],1)="7","Venit",IF(LEFT([Cont],1)="6","Cheltuială","Altele"))' },
      { tip: 'calcul', nume: 'TVA', formula: 'ROUND([Valoare]*0.21,2)' },
      { tip: 'calcul', nume: 'Total cu TVA', formula: '[Valoare]+[TVA]' },
      { tip: 'filtru', nume: 'Fără sume zero', formula: '[Valoare]<>0' }],
    grupare: ['Luna', 'Tip'], agregari: [{ coloana: 'Valoare', functie: 'suma' }, { coloana: 'TVA', functie: 'suma' }, { coloana: 'Valoare', functie: 'numar' }],
    sortare: { coloana: '', directie: 'asc' }, top: 0 };
  location.hash = 'rapoarte';
  deseneaza();
  stare('Am încărcat un jurnal exemplu cu reguli. Apasă „Generează raportul”.');
}
$('rExemplu').addEventListener('click', incarcaExemplu);
$('rExemplu2').addEventListener('click', incarcaExemplu);

// cand se corecteaza textul unui antet de coloana, regulile care il folosesc trec pe numele nou; intoarce cate locuri s-au schimbat
function redenumesteColoane(harta) {
  let n = 0;
  const vechi = Object.keys(harta).filter(k => harta[k] !== k);
  if (!vechi.length) return 0;
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const inParanteze = new RegExp('\\[(' + vechi.map(esc).join('|') + ')\\]', 'g');
  const umbla = o => {
    if (Array.isArray(o)) { o.forEach((v, i) => { if (typeof v === 'string') { const r = schimba(v); if (r !== v) { o[i] = r; n++; } } else if (v && typeof v === 'object') umbla(v); }); return; }
    for (const k in o) { const v = o[k]; if (typeof v === 'string') { const r = schimba(v); if (r !== v) { o[k] = r; n++; } } else if (v && typeof v === 'object') umbla(v); }
  };
  const schimba = v => Object.prototype.hasOwnProperty.call(harta, v) ? harta[v] : v.replace(inParanteze, (m, x) => '[' + harta[x] + ']');
  umbla(cfg);
  if (n) { pastreaza(); deseneaza(); }
  return n;
}
window.Rapoarte = { redenumesteColoane, ultim: () => ultim, cfg: () => cfg, aplicaSet: o => aplicaSet(o), reguliDinExcel: b => reguliDinExcel(b), combina: (v, doar) => { cfg.combina = !!v; cfg.foaie = ''; cfg.antet = 0; if (doar) { cfg.selectie = {}; for (const d of window.ExcelCalc.deschise()) cfg.selectie[d.nume] = { inclus: doar.includes(d.nume), foaie: '' }; } deseneaza(); } };
addEventListener('hashchange', () => { if (location.hash === '#rapoarte') deseneaza(); });
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', deseneaza); else deseneaza();
(async () => {
  try {
    if (window.claude && window.claude.use) {
      const [d, u] = await Promise.all(['db', 'user'].map(n => window.claude.use(n).catch(() => null)));
      const id = u ? await u.id() : null;
      if (d && id) { sDb = d; sUid = id; }
    }
  } catch {}
  $('rUndeSet').textContent = sDb ? 'Seturile se salvează în contul tău Claude.' : 'Seturile se salvează în acest browser. Pentru alt calculator, folosește „Descarcă regulile”.';
  await listeaza();
})();
}
