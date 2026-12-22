// Notite si probleme raportate, legate de un loc din pagina, cu captura facuta in browser. Nimic nu pleaca fara o actiune a utilizatorului.
const Notite = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = (ro, en) => typeof I18n !== 'undefined' && I18n.limba() === 'en' ? en : ro;
  const PAGINI = { acasa: ['Acasă', 'Home'], calcul: ['Calcul', 'Calculate'], rapoarte: ['Rapoarte', 'Reports'], fisiere: ['Fișiere', 'Files'], ai: ['Asistent AI', 'AI assistant'], ghid: ['Ghid', 'Guide'], despre: ['Despre', 'About'], '*': ['Antet', 'Header'] };
  const pagina = () => { const v = location.hash.slice(1).replace(/[^a-z]/g, ''); return { formule: 'calcul', descarcari: 'despre', raportare: 'despre' }[v] || (PAGINI[v] ? v : 'acasa'); };
  const numePagina = p => L(...(PAGINI[p] || [p, p]));
  const DEPOZIT = 'https://github.com/Vikthor-ASH/excelcalc/issues/new';
  let note = [], idb = null, nor = null, cur = null, alegere = null;

  // ---------- ultimele erori, pentru depanare ----------
  const erori = [];
  const prinde = m => { erori.push({ ora: new Date().toISOString(), mesaj: String(m).slice(0, 400) }); if (erori.length > 10) erori.shift(); };
  addEventListener('error', e => { if (e.message) prinde(`${e.message} (${String(e.filename || '').split('/').pop()}:${e.lineno}:${e.colno})`); });
  addEventListener('unhandledrejection', e => prinde(e.reason?.stack || e.reason?.message || e.reason));

  // ---------- pastrare: contul Claude daca exista, altfel browserul ----------
  const tx = (fel, fn) => new Promise((ok, nu) => { const t = idb.transaction('note', fel), r = fn(t.objectStore('note')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => nu(t.error); });
  const gata = (async () => {
    try { nor = await window.Istoric?.nor('notite'); } catch {}
    try {
      if (nor) { const s = await nor.col.orderBy('data', 'desc').limit(300).get(); note = s.docs.map(d => ({ id: d.id, ...d.data() })); }
      else {
        idb = await new Promise((ok, nu) => { const r = indexedDB.open('excelcalc-notite', 1); r.onupgradeneeded = () => r.result.createObjectStore('note', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => nu(r.error); });
        note = (await tx('readonly', s => s.getAll())).sort((a, b) => b.data.localeCompare(a.data));
      }
    } catch { idb = null; nor = null; }
    arata();
  })();
  const laBlob = u => fetch(u).then(r => r.blob());
  async function scrie(n) {
    const { pozaNoua, ...tot } = n;
    if (nor) {
      const { poza, ...d } = tot, vechi = d.asset;
      if (pozaNoua) { delete d.asset; if (poza) d.asset = (await nor.assets.upload(await laBlob(poza))).id; }
      await nor.col.doc(n.id).set(d);
      if (pozaNoua) { if (vechi) nor.assets.delete(vechi).catch(() => {}); if (d.asset) n.asset = d.asset; else delete n.asset; n.poza = ''; n.pozaNoua = false; }
    } else if (idb) await tx('readwrite', s => s.put(tot));
    else throw new Error(L('Notița se vede acum, dar nu poate fi păstrată aici. Descarcă raportul.', 'The note is visible now but cannot be kept here. Download the report.'));
  }
  async function sterge(n) {
    if (nor) { await nor.col.doc(n.id).delete(); if (n.asset) nor.assets.delete(n.asset).catch(() => {}); }
    else if (idb) await tx('readwrite', s => s.delete(n.id));
    note = note.filter(x => x !== n);
  }
  const poza = async n => n.poza || (n.asset ? new Promise(async ok => { try { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(''); f.readAsDataURL(await laBlob('/_blob/' + n.asset)); } catch { ok(''); } }) : '');

  // ---------- locul din pagina ----------
  const citat = s => '"' + String(s).replace(/["\\]/g, '\\$&') + '"';
  function selector(el) {
    const k = el.closest('[data-k],[data-al]') || el.querySelector?.(':scope > td > [data-al]');
    if (k?.dataset.al) return `tr:has([data-al=${citat(k.dataset.al)}])`;
    if (k?.dataset.k && k.closest('#intrari')) return `#intrari [data-k=${citat(k.dataset.k)}]`;
    const p = [];
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (e.id && !/^(in\d+)$/.test(e.id)) { p.unshift('#' + CSS.escape(e.id)); break; }
      p.unshift(`${e.tagName.toLowerCase()}:nth-child(${[...e.parentElement.children].indexOf(e) + 1})`);
    }
    return p.join(' > ');
  }
  const tinta = el => el.closest('.rez,.in,tr') || el.closest('button,a,input,select,textarea,label,summary,h1,h2,h3,h4,p,li,dt,dd,.card,article,section,header') || el;
  function loc(el) {
    const p = el.closest('header') ? '*' : pagina(), cuFisier = ['calcul', 'rapoarte'].includes(p) && window.ExcelCalc?.model();
    const t = (el.getAttribute('aria-label') || (el.tagName === 'INPUT' ? el.labels?.[0]?.innerText || el.placeholder : '') || el.innerText || el.id || '').replace(/\s+/g, ' ').trim()
      .replace(/(?<![\p{L}\d$])\d[\d.,]*/gu, '•');   // sumele nu ajung in raport prin descrierea locului; adresele de celule raman
    return { pagina: p, sel: selector(el), eticheta: t.length > 70 ? t.slice(0, 69) + '…' : t, fisier: cuFisier ? window.ExcelCalc.numeFisier() : '' };
  }
  const gaseste = l => { try { return document.querySelector(l.sel); } catch { return null; } };

  // ---------- captura: pagina vizibila, redesenata din HTML-ul ei ----------
  function instantaneu(el) {
    const w = innerWidth, h = innerHeight, r = el?.getBoundingClientRect(), corp = document.createElement('body');
    for (const x of document.body.children) {
      if (/^(SCRIPT|STYLE|DIALOG)$/.test(x.tagName) || x.closest('.nt') || x.hidden) continue;
      const c = x.cloneNode(true), a = x.querySelectorAll('input,textarea,select'), b = c.querySelectorAll('input,textarea,select');
      a.forEach((v, i) => {
        if (v.type === 'password') b[i].setAttribute('value', v.value ? '••••••••' : '');
        else if (v.type === 'checkbox' || v.type === 'radio') b[i].toggleAttribute('checked', v.checked);
        else if (v.tagName === 'SELECT') [...b[i].options].forEach((o, k) => o.toggleAttribute('selected', k === v.selectedIndex));
        else if (v.tagName === 'TEXTAREA') b[i].textContent = v.value;
        else if (v.type !== 'file') b[i].setAttribute('value', v.value);
      });
      c.querySelectorAll('script,style,[hidden]').forEach(s => s.remove());
      c.querySelectorAll('img').forEach(i => { if (!i.src.startsWith('data:')) i.removeAttribute('src'); });
      corp.append(c);
    }
    corp.style.cssText = `width:${document.documentElement.clientWidth}px;margin-top:${-scrollY}px`;
    const intunecat = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
    return { corp, w, h, r: r && { x: r.x, y: r.y, w: r.width, h: r.height }, stil: [...document.querySelectorAll('style')].map(s => s.textContent).join('\n'), vars: `${document.documentElement.getAttribute('style') || ''};color-scheme:${intunecat ? 'dark' : 'light'}`, fundal: getComputedStyle(document.body).backgroundColor };
  }
  async function deseneaza(s, ascunde) {
    const corp = s.corp.cloneNode(true);
    if (ascunde) {
      const x = document.createTreeWalker(corp, NodeFilter.SHOW_TEXT); let n; while ((n = x.nextNode())) n.nodeValue = n.nodeValue.replace(/\d/g, '•');
      corp.querySelectorAll('input[value]').forEach(i => i.setAttribute('value', i.getAttribute('value').replace(/\d/g, '•')));
    }
    const st = document.createElement('style'); st.textContent = s.stil + '\n*{animation:none!important;transition:none!important}'; corp.prepend(st);
    const x = new XMLSerializer().serializeToString(corp).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '');
    if (x.length > 6e6) throw new Error(L('Pagina e prea mare pentru o captură. Alege o imagine.', 'The page is too large for a screenshot. Choose an image.'));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}" style="${esc(s.vars)}"><foreignObject width="100%" height="100%">${x}</foreignObject></svg>`;
    const img = new Image();
    await new Promise((ok, nu) => { img.onload = ok; img.onerror = () => nu(new Error(L('Captura nu a reușit aici. Alege o imagine.', 'The screenshot did not work here. Choose an image.'))); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x && svg); });
    await img.decode?.().catch(() => {});
    const k = s.w < 700 ? 2 : 1, c = document.createElement('canvas'); c.width = s.w * k; c.height = s.h * k;
    const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = s.fundal; g.fillRect(0, 0, s.w, s.h); g.drawImage(img, 0, 0, s.w, s.h);
    if (s.r) { g.strokeStyle = '#e94fd4'; g.lineWidth = 4; g.strokeRect(s.r.x - 4, s.r.y - 4, s.r.w + 8, s.r.h + 8); }
    return c.toDataURL('image/jpeg', 0.85);
  }
  // o imagine aleasa sau lipita, micsorata la cel mult 1600 px
  async function dinImagine(f) {
    const u = URL.createObjectURL(f), i = new Image();
    try {
      await new Promise((ok, nu) => { i.onload = ok; i.onerror = () => nu(new Error(L('Fișierul ales nu e o imagine.', 'The chosen file is not an image.'))); i.src = u; });
      const k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = i.naturalWidth * k; c.height = i.naturalHeight * k;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85);
    } finally { URL.revokeObjectURL(u); }
  }

  // ---------- interfata ----------
  const IC = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5M8.5 8.5h7M8.5 12h4"/></svg>';
  const rad = document.createElement('div'); rad.className = 'nt'; rad.setAttribute('translate', 'no');
  rad.innerHTML = '<div id="ntPini"></div><button id="ntBtn" class="b-sky" aria-haspopup="menu"></button><div id="ntMeniu" role="menu" hidden></div><div id="ntAlege" role="status" hidden></div><dialog id="ntForm" aria-labelledby="ntTitlu"></dialog><dialog id="ntLista" aria-labelledby="ntLTitlu"></dialog>';
  document.body.append(rad);
  const deschiseN = () => note.filter(n => n.stare !== 'rezolvata');

  let cerutPini = 0;
  function pini() {
    if (cerutPini) return;
    cerutPini = requestAnimationFrame(() => {
      cerutPini = 0; const p = pagina(), f = window.ExcelCalc?.model() ? window.ExcelCalc.numeFisier() : '', pe = {}, lat = document.documentElement.clientWidth;
      $('ntPini').innerHTML = deschiseN().filter(n => (n.loc.pagina === p || n.loc.pagina === '*') && (!n.loc.fisier || n.loc.fisier === f)).map(n => {
        const r = gaseste(n.loc)?.getBoundingClientRect(); if (!r || !(r.width || r.height)) return '';
        const k = pe[n.loc.sel] = (pe[n.loc.sel] || 0) + 1;
        return `<button class="nt-pin ${n.tip}" data-n="${esc(n.id)}" style="left:${Math.max(2, Math.min(r.right - 14, lat - 32) - (k - 1) * 30) + scrollX}px;top:${Math.max(2, r.top + scrollY - 12)}px" title="${esc(n.text.slice(0, 120))}" aria-label="${esc((n.tip === 'problema' ? L('Problemă', 'Problem') : L('Notiță', 'Note')) + ': ' + n.text.slice(0, 80))}">${n.tip === 'problema' ? '!' : IC}</button>`;
      }).join('');
    });
  }
  function arata() {
    const n = deschiseN().length;
    $('ntBtn').innerHTML = `${IC}<span>${L('Notițe', 'Notes')}</span>${n ? `<b>${n}</b>` : ''}`;
    $('ntBtn').setAttribute('aria-label', L(`Notițe și probleme: ${n} deschise`, `Notes and problems: ${n} open`));
    pini(); if ($('ntLista').open) lista();
  }
  function meniu(x, y, tinta) {
    alegere = tinta; const m = $('ntMeniu');
    m.innerHTML = `<button role="menuitem" data-m="notita">${IC}${tinta ? L('Adaugă o notiță aici', 'Add a note here') : L('Adaugă o notiță', 'Add a note')}</button>
      <button role="menuitem" data-m="problema"><i>!</i>${tinta ? L('Raportează o problemă aici', 'Report a problem here') : L('Raportează o problemă', 'Report a problem')}</button>
      <button role="menuitem" data-m="lista">${L('Vezi notițele', 'See the notes')} (${note.length})</button>${tinta ? `<small>${L('Shift + click dreapta: meniul browserului', 'Shift + right-click: browser menu')}</small>` : ''}`;
    m.hidden = false; const r = m.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
    m.querySelector('button').focus({ preventScroll: true });
  }
  const inchideMeniu = () => { $('ntMeniu').hidden = true; };
  document.addEventListener('contextmenu', e => {
    const t = e.target;
    if (e.shiftKey || e.pointerType === 'touch' || e.pointerType === 'pen' || (!e.pointerType && matchMedia('(hover:none)').matches)) return;
    if (!(t instanceof Element) || t.closest('.nt,textarea,input[type=password],a[href^="http"]') || String(getSelection())) return;
    e.preventDefault(); meniu(e.clientX, e.clientY, t);
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest?.('#ntMeniu,#ntBtn')) inchideMeniu(); });
  addEventListener('scroll', inchideMeniu, { passive: true });
  $('ntBtn').addEventListener('click', () => { if (!$('ntMeniu').hidden) return inchideMeniu(); const r = $('ntBtn').getBoundingClientRect(); meniu(r.right - 300, r.top - 160, null); });
  $('ntMeniu').addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return; inchideMeniu();
    if (b.dataset.m === 'lista') return deschideLista();
    alegere ? formular(b.dataset.m, alegere) : alegeLocul(b.dataset.m);
  });
  // fara click dreapta: apesi butonul, apoi locul
  let opreste = null;
  function alegeLocul(tip) {
    opreste?.();
    const a = $('ntAlege'), nu = e => { if (!e.target.closest?.('.nt')) { e.preventDefault(); e.stopPropagation(); } };
    a.innerHTML = `<span>${L('Apasă pe locul despre care scrii.', 'Tap the place you want to write about.')}</span><button class="mic" data-tot>${L('Toată pagina', 'Whole page')}</button><button class="mic" data-nu>${L('Renunță', 'Cancel')}</button>`;
    a.hidden = false; document.documentElement.classList.add('nt-tinta');
    const click = e => {
      if (e.target.closest('[data-nu]')) return opreste();
      if (e.target.closest('[data-tot]')) { opreste(); return formular(tip, document.querySelector('.view:not([hidden])') || document.querySelector('main')); }
      if (e.target.closest('.nt')) return;
      nu(e); opreste(); formular(tip, e.target);
    };
    const tasta = e => { if (e.key === 'Escape') opreste(); };
    document.addEventListener('click', click, true); document.addEventListener('mousedown', nu, true); document.addEventListener('keydown', tasta);
    opreste = () => { document.removeEventListener('click', click, true); document.removeEventListener('mousedown', nu, true); document.removeEventListener('keydown', tasta); a.hidden = true; document.documentElement.classList.remove('nt-tinta'); opreste = null; };
  }

  function tehnic() {
    const m = window.ExcelCalc?.model();
    return { versiune: $('versiune')?.textContent || '', varianta: window.ExcelCalcAndroid ? 'Android' : window.claude ? 'Claude' : location.protocol === 'file:' ? 'offline' : 'site', browser: navigator.userAgent, ecran: `${innerWidth}×${innerHeight} @${devicePixelRatio}`, limba: document.documentElement.lang, internet: navigator.onLine, model: m ? `${m.foi.length} foi, ${m.formule.length} formule` : '', erori: erori.slice() };
  }
  const undeE = l => `${numePagina(l.pagina)}${l.eticheta ? ' · ' + l.eticheta : ''}${l.fisier ? ' · ' + l.fisier : ''}`;

  async function formular(tip, el0, n) {
    const el = el0 && tinta(el0);
    const inst = el && !n ? instantaneu(el) : null;
    cur = { n, inst, poza: n ? await poza(n) : '', loc: n ? n.loc : loc(el), tehnic: n ? n.tehnic : tehnic(), proprie: false };
    cur.veche = cur.poza;
    const d = $('ntForm');
    d.innerHTML = `<form method="dialog"><h2 id="ntTitlu">${n ? L('Modifică', 'Edit') : L('Scrie ce ai observat', 'Write what you noticed')}</h2>
      <p class="sub">${L('Loc', 'Place')}: ${esc(undeE(cur.loc))}</p>
      <div class="nt-tip"><label><input type="radio" name="ntTip" value="notita"${tip === 'notita' ? ' checked' : ''}> ${L('Notiță', 'Note')}</label><label><input type="radio" name="ntTip" value="problema"${tip === 'problema' ? ' checked' : ''}> ${L('Problemă', 'Problem')}</label></div>
      <label class="t" for="ntText">${L('Descriere', 'Description')}</label><textarea id="ntText" rows="4"></textarea>
      <div class="nt-poza"><img id="ntImg" alt="${L('Captura atașată', 'Attached screenshot')}" hidden><p class="sub" id="ntStare" role="status"></p>
      <label class="check" id="ntAscR"${inst ? '' : ' hidden'}><input type="checkbox" id="ntAsc" checked> ${L('Ascunde cifrele din captură. Numele și textele rămân vizibile.', 'Hide the numbers in the screenshot. Names and texts stay visible.')}</label>
      <div class="bara"><label class="btn sec2">${L('Alege altă imagine', 'Choose another image')}<input type="file" id="ntFis" accept="image/*" hidden></label><button type="button" class="mic del" id="ntFara">${L('Fără imagine', 'No image')}</button></div></div>
      <div class="bara nt-jos"><button type="submit" class="go" id="ntSalveaza">${L('Salvează', 'Save')}</button><button type="button" class="sec2" id="ntRenunta">${L('Renunță', 'Cancel')}</button></div></form>`;
    $('ntText').value = n ? n.text : ''; indiciu();
    d.showModal(); $('ntText').focus(); arataPoza();
    if (inst) captura();
  }
  const tipAles = () => $('ntForm').querySelector('[name=ntTip]:checked').value;
  const indiciu = () => { $('ntText').placeholder = tipAles() === 'problema' ? L('Ce ai făcut, ce te așteptai să se întâmple și ce s-a întâmplat', 'What you did, what you expected and what happened') : L('Ce vrei să ții minte despre acest loc', 'What you want to remember about this place'); };
  const arataPoza = () => { $('ntImg').hidden = !cur.poza; if (cur.poza) $('ntImg').src = cur.poza; $('ntFara').hidden = !cur.poza; };
  async function captura() {
    const c = cur; $('ntStare').textContent = L('Fac captura…', 'Taking the screenshot…');
    try { const p = await deseneaza(c.inst, $('ntAsc').checked); if (c === cur && !c.proprie) { c.poza = p; $('ntStare').textContent = ''; } }
    catch (e) { if (c === cur) { c.poza = ''; $('ntAscR').hidden = true; $('ntStare').textContent = e.name === 'SecurityError' ? L('Browserul nu permite captura. Alege o imagine.', 'The browser does not allow the screenshot. Choose an image.') : e.message; } }
    if (c === cur) arataPoza();
  }
  async function imagineProprie(f) {
    try { const p = await dinImagine(f); Object.assign(cur, { poza: p, proprie: true }); $('ntAscR').hidden = true; $('ntStare').textContent = L('Verifică imaginea: cifrele din ea nu sunt ascunse.', 'Check the image: its numbers are not hidden.'); arataPoza(); } catch (e) { $('ntStare').textContent = e.message; }
  }
  $('ntForm').addEventListener('change', e => { if (e.target.id === 'ntAsc') captura(); if (e.target.name === 'ntTip') indiciu(); if (e.target.id === 'ntFis' && e.target.files[0]) imagineProprie(e.target.files[0]); });
  $('ntForm').addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); imagineProprie(f); } });
  $('ntForm').addEventListener('click', e => { if (e.target.id === 'ntRenunta') $('ntForm').close(); if (e.target.id === 'ntFara') { cur.poza = ''; cur.proprie = true; $('ntAscR').hidden = true; $('ntStare').textContent = ''; arataPoza(); } });
  $('ntForm').addEventListener('submit', async e => {
    e.preventDefault(); const text = $('ntText').value.trim();
    if (!text) { $('ntStare').textContent = L('Scrie câteva cuvinte înainte să salvezi.', 'Write a few words before saving.'); $('ntText').focus(); return; }
    const n = cur.n || { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), data: new Date().toISOString(), stare: 'deschisa', loc: cur.loc, tehnic: cur.tehnic };
    Object.assign(n, { tip: tipAles(), text, pozaNoua: cur.poza !== cur.veche, poza: cur.poza });
    if (!cur.n) note.unshift(n);
    $('ntSalveaza').disabled = true;
    try { await scrie(n); $('ntForm').close(); } catch (err) { $('ntStare').textContent = err?.name === 'QuotaExceededError' ? L('Nu mai e loc. Șterge notițe vechi sau salvează fără imagine.', 'No space left. Delete old notes or save without the image.') : err.message || String(err); $('ntSalveaza').disabled = false; cur.n = n; }
    arata();
  });

  // ---------- lista ----------
  const dataN = d => new Date(d).toLocaleString(window.LOC ? LOC() : 'ro-RO', { dateStyle: 'short', timeStyle: 'short' });
  function lista() {
    const d = $('ntLista');
    d.innerHTML = `<div class="nt-cap"><h2 id="ntLTitlu">${L('Notițe și probleme', 'Notes and problems')}</h2><button class="mic" data-l="inchide">${L('Închide', 'Close')}</button></div>
      <p class="sub">${nor ? L('Sunt salvate în contul tău Claude.', 'They are saved in your Claude account.') : L('Rămân doar pe acest dispozitiv până le trimiți tu.', 'They stay on this device until you send them.')}</p>
      ${note.length ? `<div class="bara"><button class="go" data-l="raport">${L('Descarcă raportul de depanare', 'Download the debug report')}</button></div><p class="sub">${L('Raportul are notițele nerezolvate, capturile, versiunea, browserul și ultimele erori. Verifică-l înainte să îl trimiți.', 'The report has the unresolved notes, screenshots, version, browser and latest errors. Check it before you send it.')}</p>` : `<p>${L('Nu ai nicio notiță. Dă click dreapta pe orice loc din pagină sau folosește butonul „Notițe”.', 'You have no notes. Right-click any place on the page, or use the “Notes” button.')}</p>`}
      <p class="stare" id="ntLStare" role="status"></p>
      ${note.map(n => `<article class="nt-n${n.stare === 'rezolvata' ? ' gata' : ''}" data-n="${esc(n.id)}"><header><b class="nt-e ${n.tip}">${n.tip === 'problema' ? L('Problemă', 'Problem') : L('Notiță', 'Note')}</b>${n.stare === 'rezolvata' ? `<b class="nt-e">${L('Rezolvată', 'Resolved')}</b>` : ''}<small>${esc(dataN(n.data))} · ${esc(undeE(n.loc))}</small></header>
        <p>${esc(n.text)}</p>${n.poza || n.asset ? `<img loading="lazy" alt="${L('Captura atașată', 'Attached screenshot')}" src="${esc(n.poza || '/_blob/' + n.asset)}">` : ''}
        <div class="bara"><button class="mic" data-l="mergi">${L('Mergi la loc', 'Go to the place')}</button><button class="mic" data-l="modifica">${L('Modifică', 'Edit')}</button><button class="mic" data-l="stare">${n.stare === 'rezolvata' ? L('Redeschide', 'Reopen') : L('Marchează rezolvată', 'Mark resolved')}</button><button class="mic" data-l="unul">${L('Raport doar pentru ea', 'Report for this one')}</button>${n.tip === 'problema' ? `<a class="btn mic" target="_blank" rel="noopener" href="${esc(github(n))}">${L('Trimite pe GitHub', 'Send on GitHub')}</a>` : ''}<button class="mic del" data-l="sterge">${L('Șterge', 'Delete')}</button></div></article>`).join('')}
      ${note.some(n => n.tip === 'problema') ? `<p class="sub">${L('Pe GitHub raportarea e publică și ai nevoie de cont. Acolo pleacă doar textul tău și datele tehnice, fără captură și fără numele fișierului.', 'On GitHub the report is public and you need an account. Only your text and the technical details go there, without the screenshot or the file name.')}</p>` : ''}`;
  }
  const deschideLista = () => { lista(); if (!$('ntLista').open) $('ntLista').showModal(); };
  function mergi(n) {
    $('ntLista').close(); const l = n.loc;
    if (l.fisier) { const i = window.ExcelCalc.deschise().findIndex(d => d.nume === l.fisier); if (i >= 0) window.ExcelCalc.activeaza(i); }
    if (l.pagina !== '*') location.hash = l.pagina;
    setTimeout(() => {
      const el = gaseste(l); for (let p = el; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
      if (!el || !el.getClientRects().length) { deschideLista(); $('ntLStare').textContent = l.fisier ? L(`Deschide întâi ${l.fisier}, apoi încearcă din nou.`, `Open ${l.fisier} first, then try again.`) : L('Locul nu mai există în această versiune.', 'The place no longer exists in this version.'); return; }
      el.scrollIntoView({ block: 'center' }); el.classList.add('nt-aici'); setTimeout(() => el.classList.remove('nt-aici'), 2500); pini();
    }, 150);
  }
  $('ntLista').addEventListener('click', async e => {
    const b = e.target.closest('[data-l]'); if (!b) return;
    const a = b.dataset.l, n = note.find(x => x.id === b.closest('[data-n]')?.dataset.n), st = t => { $('ntLStare').textContent = t; };
    if (a === 'inchide') return $('ntLista').close();
    if (a === 'mergi') return mergi(n);
    if (a === 'modifica') { $('ntLista').close(); return formular(n.tip, null, n); }
    try {
      if (a === 'stare') { n.stare = n.stare === 'rezolvata' ? 'deschisa' : 'rezolvata'; await scrie(n); arata(); }
      if (a === 'sterge') { if (b.dataset.sigur) { await sterge(n); arata(); } else { b.dataset.sigur = 1; b.textContent = L('Sigur?', 'Sure?'); } }
      if (a === 'raport' || a === 'unul') {
        const l = n ? [n] : deschiseN(); if (!l.length) return st(L('Toate notițele sunt rezolvate.', 'All notes are resolved.'));
        const nume = `ExcelCalc-${L('raport-depanare', 'debug-report')}-${new Date().toISOString().slice(0, 10)}.html`;
        await window.ExcelCalc.descarca(nume, new TextEncoder().encode(await raport(l)), 'text/html');
        st(L(`Am descărcat ${nume}. Trimite-l cui repară problema.`, `Downloaded ${nume}. Send it to whoever fixes the problem.`));
      }
    } catch (err) { st(err.message || String(err)); }
  });
  $('ntPini').addEventListener('click', e => { const n = note.find(x => x.id === e.target.closest('[data-n]')?.dataset.n); if (n) formular(n.tip, null, n); });

  // ---------- raport si GitHub ----------
  async function raport(l) {
    const T = { versiune: L('Versiune', 'Version'), varianta: L('Varianta', 'Edition'), browser: 'Browser', ecran: L('Ecran', 'Screen'), limba: L('Limba', 'Language'), internet: 'Internet', model: L('Fișier deschis', 'Open file') };
    const p = [];
    for (const n of l) {
      const img = await poza(n), t = n.tehnic || {};
      p.push(`<article><h2>${esc(n.tip === 'problema' ? L('Problemă', 'Problem') : L('Notiță', 'Note'))}</h2><p class="t">${esc(n.text)}</p><table><tr><th>${L('Data', 'Date')}</th><td>${esc(dataN(n.data))}</td></tr><tr><th>${L('Loc', 'Place')}</th><td>${esc(undeE(n.loc))}<br><code>${esc(n.loc.sel)}</code></td></tr>${Object.keys(T).filter(k => t[k] !== undefined && t[k] !== '').map(k => `<tr><th>${T[k]}</th><td>${esc(t[k] === true ? L('da', 'yes') : t[k] === false ? L('nu', 'no') : t[k])}</td></tr>`).join('')}</table>${t.erori?.length ? `<h3>${L('Erori', 'Errors')}</h3><ul>${t.erori.map(x => `<li><code>${esc(x.ora)} ${esc(x.mesaj)}</code></li>`).join('')}</ul>` : ''}${img ? `<img alt="" src="${esc(img)}">` : ''}</article>`);
    }
    const json = JSON.stringify(l.map(({ poza, pozaNoua, asset, ...n }) => n), null, 1).replace(/</g, '\\u003c');
    return `<!DOCTYPE html><html lang="${L('ro', 'en')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ExcelCalc: ${L('raport de depanare', 'debug report')}</title><style>body{font:16px/1.55 system-ui,sans-serif;max-width:900px;margin:0 auto;padding:28px 20px;color:#2a0a40}article{border-top:2px solid #e2d8ea;padding:18px 0}h1{font-size:28px}h2{font-size:20px;margin:0}.t{white-space:pre-wrap;font-size:18px}th{text-align:left;vertical-align:top;padding:3px 18px 3px 0;white-space:nowrap}td{overflow-wrap:anywhere}img{max-width:100%;border:1px solid #ccc;margin-top:12px}</style></head><body><h1>ExcelCalc: ${L('raport de depanare', 'debug report')}</h1>${p.join('')}<script type="application/json" id="date">${json}<\/script></body></html>`;
  }
  function github(n) {
    const t = n.tehnic || {}, loc = n.loc.sel.replace(/"(?:[^"\\]|\\.)*"/g, '"…"');
    const corp = `${n.text}\n\n---\n${L('Pagina', 'Page')}: ${numePagina(n.loc.pagina)}\n${L('Loc', 'Place')}: \`${loc}\`\n${L('Versiune', 'Version')}: ${t.versiune} (${t.varianta})\nBrowser: ${t.browser}\n${L('Ecran', 'Screen')}: ${t.ecran}\n`;
    return `${DEPOZIT}?title=${encodeURIComponent(n.text.split('\n')[0].slice(0, 80))}&body=${encodeURIComponent(corp.slice(0, 5000))}`;
  }

  new MutationObserver(pini).observe(document.querySelector('main'), { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] });
  addEventListener('hashchange', () => { opreste?.(); inchideMeniu(); setTimeout(pini, 60); }); addEventListener('resize', pini);
  addEventListener('excelcalc:limba', arata);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') inchideMeniu(); });
  document.querySelectorAll('[data-nt]').forEach(b => b.addEventListener('click', () => b.dataset.nt === 'lista' ? deschideLista() : alegeLocul(b.dataset.nt)));
  arata();
  return { lista: () => note.map(n => ({ ...n })), raport, github, gata };
})();
window.Notite = Notite;
