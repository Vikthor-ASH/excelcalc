// Istoric de fisiere + convertor. Stocare: contul Claude (db + assets) daca exista, altfel IndexedDB in browser.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const FORMATE = {
  xlsx: { nume: 'Excel (.xlsx)', ext: 'xlsx', book: 'xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', culoare: '#1d8f4e' },
  xls:  { nume: 'Excel 97-2003 (.xls), doar valori', ext: 'xls', book: 'biff8', mime: 'application/vnd.ms-excel', culoare: '#2f6f4a' },
  ods:  { nume: 'OpenDocument (.ods), fără nume definite', ext: 'ods', book: 'ods', mime: 'application/vnd.oasis.opendocument.spreadsheet', culoare: '#2a7bd1' },
  csv:  { nume: 'CSV, prima foaie', ext: 'csv', text: true, mime: 'text/csv', culoare: '#c77d12' },
  txt:  { nume: 'Text cu tab-uri, prima foaie', ext: 'txt', text: true, mime: 'text/plain', culoare: '#6b7280' },
  html: { nume: 'Tabel HTML, prima foaie', ext: 'html', text: true, mime: 'text/html', culoare: '#d14a2a' },
  json: { nume: 'JSON, toate foile', ext: 'json', text: true, mime: 'application/json', culoare: '#8a4fd1' }
};
const ACTIUNI = {
  'Încărcat': '#3d8bfd', 'Modificat': '#ff5c8a', 'Convertit': '#f5a524', 'Generat AI': '#9b6bff', 'Creat': '#e94fd4', 'Raport': '#14b8a6'
};
const extDin = nume => { const m = /\.([a-z0-9]+)$/i.exec(nume || ''); const e = m ? m[1].toLowerCase() : 'xlsx'; return e === 'xlsm' ? 'xlsx' : e; };
const marime = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1).replace('.', ',') + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
const dataRo = iso => new Date(iso).toLocaleString(window.LOC ? LOC() : 'ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fara = nume => String(nume || 'fisier').replace(/\.[a-z0-9]+$/i, '');

// ---------- conversii ----------
function citeste(bytes, ext) {
  if (ext === 'json') {
    const j = JSON.parse(new TextDecoder().decode(bytes));
    const wb = XLSX.utils.book_new();
    if (j && j.excelcalc) return deserializeaza(j);
    for (const [n, rows] of Object.entries(j || {})) if (Array.isArray(rows)) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), n.slice(0, 31));
    if (!wb.SheetNames.length) throw new Error('JSON-ul nu are forma { "Foaie": [[...], ...] }.');
    return wb;
  }
  return Numere.citesteFisier(XLSX, bytes);
}

// trece workbook-ul prin motorul de calcul, ca valorile formulelor sa fie la zi
function cuValori(wb) {
  try {
    const m = construiesteModel(XLSX, HyperFormula, wb);
    return XLSX.read(m.exporta(), { type: 'array', cellFormula: true, sheetStubs: true });
  } catch { return wb; }
}

function scrie(wb, fmt) {
  const F = FORMATE[fmt];
  const ws = wb.Sheets[wb.SheetNames[0]];
  if (fmt === 'csv') return new TextEncoder().encode('\ufeff' + XLSX.utils.sheet_to_csv(ws));
  if (fmt === 'txt') return new TextEncoder().encode('\ufeff' + XLSX.utils.sheet_to_csv(ws, { FS: '\t' }));
  if (fmt === 'html') return new TextEncoder().encode(XLSX.utils.sheet_to_html(ws));
  if (fmt === 'json') {
    const o = {};
    for (const n of wb.SheetNames) o[n] = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: null });
    return new TextEncoder().encode(JSON.stringify(o, null, 2));
  }
  return new Uint8Array(XLSX.write(wb, { type: 'array', bookType: F.book }));
}

function serializeaza(wb) {
  const S = {};
  for (const n of wb.SheetNames) {
    const ws = wb.Sheets[n], cells = {};
    for (const k of Object.keys(ws)) if (k[0] !== '!') { const c = ws[k]; cells[k] = { t: c.t, v: c.v, f: c.f }; }
    S[n] = { ref: ws['!ref'] || 'A1', cells };
  }
  return { excelcalc: 1, SheetNames: wb.SheetNames, Sheets: S, Names: (wb.Workbook && wb.Workbook.Names || []).map(x => ({ Name: x.Name, Ref: x.Ref })) };
}
function deserializeaza(j) {
  const wb = XLSX.utils.book_new();
  for (const n of j.SheetNames) {
    const s = j.Sheets[n], ws = { '!ref': s.ref };
    for (const [k, c] of Object.entries(s.cells)) { const x = { t: c.t, v: c.v }; if (c.f) x.f = c.f; ws[k] = x; }
    XLSX.utils.book_append_sheet(wb, ws, n);
  }
  wb.Workbook = { Names: j.Names || [] };
  return XLSX.read(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }), { type: 'array', cellFormula: true, sheetStubs: true });
}

// ---------- stocare ----------
let mod = 'pornire', db = null, assets = null, uid = null, idb = null, intrari = [];

function deschideIDB() {
  return new Promise((ok, nu) => {
    const r = indexedDB.open('excelcalc', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('meta', { keyPath: 'id' }); r.result.createObjectStore('date'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => nu(r.error);
  });
}
const tx = (st, fel, fn) => new Promise((ok, nu) => { const t = idb.transaction(st, fel); const r = fn(t); t.oncomplete = () => ok(r && r.result); t.onerror = () => nu(t.error); });
const col = () => db.doc(`data/users/${uid}/istoric`).collection('fisiere');

async function porneste() {
  try {
    if (window.claude && window.claude.use) {
      const [d, a, u] = await Promise.all(['db', 'assets', 'user'].map(n => window.claude.use(n).catch(() => null)));
      const id = u ? await u.id() : null;
      if (d && a && id) { db = d; assets = a; uid = id; mod = 'cont'; return; }
    }
  } catch {}
  try { idb = await deschideIDB(); mod = 'browser'; } catch { mod = 'fara'; }
}

async function incarcaLista() {
  if (mod === 'cont') {
    const s = await col().orderBy('data', 'desc').limit(300).get();
    intrari = s.docs.map(d => ({ id: d.id, ...d.data() }));
  } else if (mod === 'browser') {
    intrari = (await tx('meta', 'readonly', t => t.objectStore('meta').getAll())) || [];
    intrari.sort((a, b) => b.data.localeCompare(a.data));
  } else intrari = [];
}

async function adauga({ nume, actiune, bytes, wb, etichete }) {
  await gata;
  if (mod === 'fara' || mod === 'pornire') return;
  const format = extDin(nume);
  let info = {};
  try { const w = wb || citeste(bytes, format); info = { foi: w.SheetNames.length }; } catch {}
  const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), nume, format, actiune, data: new Date().toISOString(), marime: bytes.byteLength, etichete: (etichete || []).slice(0, 20), ...info };
  try {
    if (mod === 'cont') {
      let blob, stocat;
      if (FORMATE[format] && FORMATE[format].text) { blob = new Blob([bytes], { type: FORMATE[format].mime === 'text/html' ? 'text/plain' : FORMATE[format].mime }); stocat = 'raw'; }
      else { blob = new Blob([JSON.stringify(serializeaza(wb || citeste(bytes, format)))], { type: 'application/json' }); stocat = 'wb'; }
      const up = await assets.upload(blob);
      e.asset = up.id; e.stocat = stocat;
      await col().doc(e.id).set(e);
    } else {
      await tx(['meta', 'date'], 'readwrite', t => { t.objectStore('meta').put(e); t.objectStore('date').put(bytes, e.id); });
    }
    intrari.unshift(e);
    deseneaza();
  } catch (err) {
    stare(err && err.code === 'quota_exceeded' ? 'Spațiul pentru istoric e plin. Șterge câteva fișiere vechi.' : 'Fișierul nu a putut fi salvat în istoric.');
  }
}

async function bytesDin(e) {
  if (mod === 'cont') {
    const r = await fetch('/_blob/' + e.asset);
    if (!r.ok) throw new Error('Fișierul nu mai poate fi citit.');
    if (e.stocat === 'raw') return new Uint8Array(await r.arrayBuffer());
    const wb = deserializeaza(await r.json());
    return FORMATE[e.format] && !FORMATE[e.format].text ? scrie(wb, e.format) : scrie(wb, 'xlsx');
  }
  const b = await tx('date', 'readonly', t => t.objectStore('date').get(e.id));
  if (!b) throw new Error('Fișierul nu mai e în browser.');
  return new Uint8Array(b);
}

async function sterge(e) {
  if (mod === 'cont') { await col().doc(e.id).delete(); if (e.asset) await assets.delete(e.asset).catch(() => {}); }
  else await tx(['meta', 'date'], 'readwrite', t => { t.objectStore('meta').delete(e.id); t.objectStore('date').delete(e.id); });
  intrari = intrari.filter(x => x.id !== e.id);
  deseneaza();
}

// ---------- interfata ----------
const stare = t => { $('stareIst').textContent = t; };
const optiuni = () => Object.entries(FORMATE).map(([k, f]) => `<option value="${k}">${esc(f.nume)}</option>`).join('');
const badge = fmt => `<span class="fmt" style="--c:${(FORMATE[fmt] || { culoare: '#64748b' }).culoare}">${esc(String(fmt).toUpperCase())}</span>`;
const chip = a => `<span class="act" style="--c:${ACTIUNI[a] || '#64748b'}">${esc(a)}</span>`;

const PAL = ['#3d8bfd', '#ff5c8a', '#14b8a6', '#f5a524', '#9b6bff', '#22a06b', '#e2553d', '#0ea5e9', '#c026d3', '#64748b'];
const culoareEt = t => { let h = 0; for (const c of String(t).toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PAL[h % PAL.length]; };
const toateEt = () => { const m = new Map(); for (const e of intrari) for (const t of e.etichete || []) m.set(t, (m.get(t) || 0) + 1); return [...m].sort((a, b) => a[0].localeCompare(b[0], 'ro')); };
const et = (t, x) => `<span class="tag" style="--c:${culoareEt(t)}">${esc(t)}${x ? `<button class="tag-x" data-et="${esc(t)}" aria-label="Scoate eticheta ${esc(t)}">×</button>` : ''}</span>`;
let editId = null;

function legenda() {
  const L = toateEt(), fEt = $('filtruEt').value;
  $('legenda').innerHTML = '<span class="lt">Acțiuni</span>' + Object.keys(ACTIUNI).map(chip).join('') +
    '<span class="lt">Formate</span>' + Object.keys(FORMATE).map(badge).join('') +
    (L.length ? '<span class="lt">Etichete</span>' + L.map(([t, n]) => `<button class="tag tag-f${t === fEt ? ' on' : ''}" style="--c:${culoareEt(t)}" data-filtru="${esc(t)}" aria-pressed="${t === fEt}">${esc(t)} <small>${n}</small></button>`).join('') : '');
  $('filtruEt').innerHTML = '<option value="">Toate etichetele</option>' + L.map(([t, n]) => `<option value="${esc(t)}"${t === fEt ? ' selected' : ''}>${esc(t)} (${n})</option>`).join('');
  $('sugEt').innerHTML = L.map(([t]) => `<option value="${esc(t)}">`).join('');
}

function deseneaza() {
  legenda();
  const f = $('filtruAct').value, fEt = $('filtruEt').value, q = $('cautaIst').value.trim().toLowerCase();
  const l = intrari.filter(e => (!f || e.actiune === f) && (!fEt || (e.etichete || []).includes(fEt)) && (!q || e.nume.toLowerCase().includes(q) || (e.etichete || []).some(t => t.toLowerCase().includes(q))));
  $('nrIst').textContent = intrari.length ? `${intrari.length} ${intrari.length === 1 ? 'fișier' : 'fișiere'}` : '';
  $('tIst').innerHTML = l.length ? l.map(e => `<tr data-id="${esc(e.id)}">
    <td class="num">${esc(dataRo(e.data))}</td>
    <td><b translate="no">${esc(e.nume)}</b>${e.foi ? `<div class="dep">${e.foi} ${e.foi === 1 ? 'foaie' : 'foi'}</div>` : ''}
      <div class="tags" translate="no">${(e.etichete || []).map(t => et(t, true)).join('')}${editId === e.id
        ? `<input class="tag-in" list="sugEt" placeholder="Etichetă nouă, apoi Enter" aria-label="Etichetă nouă pentru ${esc(e.nume)}" maxlength="30">`
        : `<button class="tag-add" data-a="eticheta" aria-label="Adaugă etichetă la ${esc(e.nume)}">+ Etichetă</button>`}</div></td>
    <td>${badge(e.format)}</td><td>${chip(e.actiune)}</td><td class="num">${esc(marime(e.marime || 0))}</td>
    <td><div class="ia">
      <button class="mic" data-a="deschide" title="Deschide în calculator">Deschide</button>
      <button class="mic" data-a="descarca" title="Descarcă">Descarcă</button>
      <span class="conv"><select aria-label="Format nou">${optiuni()}</select><button class="mic" data-a="converteste">Convertește</button></span>
      <button class="mic del" data-a="sterge" aria-label="Șterge ${esc(e.nume)}">Șterge</button>
    </div></td></tr>`).join('')
    : `<tr><td colspan="6" class="gol">${intrari.length ? 'Nimic pentru filtrul ales.' : 'Încă nu ai fișiere. Încarcă un Excel, generează un model cu AI sau convertește un fișier, și apar aici.'}</td></tr>`;
  const inp = $('tIst').querySelector('.tag-in'); if (inp) inp.focus();
}

async function seteazaEtichete(e, lista) {
  const vechi = e.etichete || [];
  e.etichete = lista;
  try {
    if (mod === 'cont') await col().doc(e.id).update({ etichete: lista });
    else if (mod === 'browser') await tx('meta', 'readwrite', t => t.objectStore('meta').put(e));
  } catch { e.etichete = vechi; stare('Eticheta nu a putut fi salvată.'); }
  deseneaza();
}
function adaugaEticheta(e, text) {
  const t = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 30);
  editId = null;
  if (!t || (e.etichete || []).some(x => x.toLowerCase() === t.toLowerCase())) { deseneaza(); return; }
  seteazaEtichete(e, [...(e.etichete || []), t]);
}

$('tIst').addEventListener('keydown', ev => {
  if (!ev.target.classList.contains('tag-in')) return;
  const e = intrari.find(x => x.id === ev.target.closest('tr').dataset.id);
  if (ev.key === 'Enter') { ev.preventDefault(); adaugaEticheta(e, ev.target.value); }
  if (ev.key === 'Escape') { editId = null; deseneaza(); }
});
$('tIst').addEventListener('focusout', ev => {
  if (!ev.target.classList.contains('tag-in')) return;
  const e = intrari.find(x => x.id === ev.target.closest('tr')?.dataset.id);
  if (e && editId === e.id) adaugaEticheta(e, ev.target.value);
});
$('legenda').addEventListener('click', ev => {
  const b = ev.target.closest('[data-filtru]'); if (!b) return;
  $('filtruEt').value = $('filtruEt').value === b.dataset.filtru ? '' : b.dataset.filtru;
  deseneaza();
});

async function convertesteSiDescarca(bytes, ext, numeSursa, fmt, etichete) {
  const wb = cuValori(citeste(bytes, ext));
  const out = scrie(wb, fmt);
  const nume = fara(numeSursa) + '.' + FORMATE[fmt].ext;
  await window.ExcelCalc.descarca(nume, out, FORMATE[fmt].mime);
  await adauga({ nume, actiune: 'Convertit', bytes: out, wb: FORMATE[fmt].text ? null : wb, etichete });
  return nume;
}

$('tIst').addEventListener('click', async ev => {
  const x = ev.target.closest('.tag-x');
  if (x) { const e = intrari.find(y => y.id === x.closest('tr').dataset.id); if (e) seteazaEtichete(e, (e.etichete || []).filter(t => t !== x.dataset.et)); return; }
  const b = ev.target.closest('button[data-a]'); if (!b) return;
  const e = intrari.find(x => x.id === b.closest('tr').dataset.id); if (!e) return;
  if (b.dataset.a === 'eticheta') { editId = e.id; deseneaza(); return; }
  const a = b.dataset.a;
  if (a === 'sterge') {
    if (b.dataset.sigur !== '1') { b.dataset.sigur = '1'; b.textContent = 'Sigur?'; setTimeout(() => { b.dataset.sigur = ''; b.textContent = 'Șterge'; }, 3000); return; }
    try { await sterge(e); stare(`Am șters ${e.nume}.`); } catch { stare('Nu am putut șterge fișierul.'); }
    return;
  }
  b.disabled = true;
  try {
    const bytes = await bytesDin(e);
    if (a === 'descarca') { await window.ExcelCalc.descarca(e.nume, bytes, (FORMATE[e.format] || {}).mime); stare(`Descărcat: ${e.nume}`); }
    if (a === 'deschide') { window.ExcelCalc.incarca(citeste(bytes, e.format), e.nume); location.hash = 'calcul'; }
    if (a === 'converteste') {
      const fmt = b.previousElementSibling.value;
      stare(`Convertit în ${FORMATE[fmt].nume}: ${await convertesteSiDescarca(bytes, e.format, e.nume, fmt, e.etichete)}`);
    }
  } catch (err) { stare(err && err.message ? err.message : 'Operația nu a reușit.'); }
  finally { b.disabled = false; }
});

$('filtruAct').addEventListener('change', deseneaza);
$('filtruEt').addEventListener('change', deseneaza);
$('cautaIst').addEventListener('input', deseneaza);

$('convFisier').addEventListener('change', ev => {
  const f = ev.target.files[0];
  $('convNume').textContent = f ? `${f.name} · ${marime(f.size)}` : 'Niciun fișier ales';
});
$('convBtn').addEventListener('click', async () => {
  const f = $('convFisier').files[0], fmt = $('convFormat').value, m = window.ExcelCalc.model();
  const sursa = $('convSursa').value;
  $('convBtn').disabled = true;
  try {
    if (sursa === 'deschis') {
      if (!m) throw new Error('Nu ai niciun model deschis. Încarcă un fișier sau alege „Alt fișier”.');
      const bytes = new Uint8Array(m.exporta());
      stare(`Convertit: ${await convertesteSiDescarca(bytes, 'xlsx', window.ExcelCalc.numeFisier(), fmt)}`);
    } else {
      if (!f) throw new Error('Alege fișierul de convertit.');
      const bytes = new Uint8Array(await f.arrayBuffer());
      await adauga({ nume: f.name, actiune: 'Încărcat', bytes });
      stare(`Convertit: ${await convertesteSiDescarca(bytes, extDin(f.name), f.name, fmt)}`);
      $('convFisier').value = ''; $('convNume').textContent = 'Niciun fișier ales';
    }
  } catch (err) { stare(err && err.message ? err.message : 'Conversia nu a reușit.'); }
  finally { $('convBtn').disabled = false; }
});
$('convSursa').addEventListener('change', () => { $('convAlt').hidden = $('convSursa').value !== 'alt'; });

$('convFormat').innerHTML = optiuni();
$('filtruAct').innerHTML = '<option value="">Toate acțiunile</option>' + Object.keys(ACTIUNI).map(a => `<option>${esc(a)}</option>`).join('');
deseneaza();

const gata = porneste();
// contul Claude, pentru alte date ale aceluiasi utilizator (notite)
window.Istoric = { adauga, lista: () => intrari.map(e => ({ id: e.id, nume: e.nume, format: e.format, actiune: e.actiune, data: e.data, etichete: (e.etichete || []).slice() })), nor: async nume => { await gata; return mod === 'cont' ? { col: db.doc(`data/users/${uid}/${nume}`).collection('lista'), assets } : null; } };
(async () => {
  await gata;
  $('undeIst').textContent = mod === 'cont' ? 'Istoricul e salvat în contul tău Claude: îl vezi pe telefon și pe PC. E privat, doar tu îl vezi.'
    : mod === 'browser' ? 'Istoricul e salvat doar în acest browser, pe acest dispozitiv.'
    : 'Istoricul nu poate fi salvat aici. Conversiile funcționează, dar nu se păstrează.';
  try { await incarcaLista(); } catch { stare('Nu am putut citi istoricul.'); }
  deseneaza();
})();
}
