// Raportul complet, generat direct din pagina: verificari automate, grafice ca imagini (SVG),
// detalii pe fisiere, regulile aplicate. Plus o imagine PNG a raportului, de trimis pe telefon sau email.
// Primeste raportul calculat (Rapoarte.ultim()); nu face niciun calcul nou pe date in afara verificarilor.
const RaportHtml = (() => {
  const EN = () => typeof I18n !== 'undefined' && I18n.limba() === 'en';
  const L = (ro, en) => EN() ? en : ro;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loc = () => (window.LOC ? LOC() : 'ro-RO');
  const f2 = v => typeof v === 'number' ? new Intl.NumberFormat(loc(), { maximumFractionDigits: 2 }).format(v) : (v ?? '');
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  const VIOLET = ['#8a2b9e', '#e94fd4', '#5b3fd1', '#c77dff', '#3a0ca3', '#f28fd8'];

  // ---------- verificari ----------
  function verificari(u, cfg) {
    const { s, res, out } = u, v = [];
    const ok = (t) => v.push({ s: 'ok', t }), atent = (t) => v.push({ s: 'atent', t }), rau = (t) => v.push({ s: 'eroare', t });
    // 1. toate randurile citite
    if (s.combinat) {
      const inc = s.parti.filter(p => p.inclus), sum = inc.reduce((a, p) => a + p.n, 0);
      (sum === s.randuri.length ? ok : rau)(L(`Toate rândurile citite: ${f2(s.randuri.length)} din ${inc.length} fișiere (${inc.map(p => f2(p.n)).slice(0, 4).join(' + ')}${inc.length > 4 ? ' + …' : ''}).`,
        `All rows read: ${f2(s.randuri.length)} from ${inc.length} files (${inc.map(p => f2(p.n)).slice(0, 4).join(' + ')}${inc.length > 4 ? ' + …' : ''}).`));
      const ex = s.parti.filter(p => !p.inclus).length;
      if (ex) atent(L(`${ex} ${ex === 1 ? 'fișier deschis nu e inclus' : 'fișiere deschise nu sunt incluse'} în raport.`, `${ex} open ${ex === 1 ? 'file is' : 'files are'} not included in the report.`));
    } else ok(L(`Rânduri citite: ${f2(s.randuri.length)}.`, `Rows read: ${f2(s.randuri.length)}.`));
    // 2. coloane lipsa din unele fisiere
    for (const l of s.lipsuri || []) rau(L(`Coloana „${l.coloana}” lipsește din ${l.fara.length} ${l.fara.length === 1 ? 'fișier' : 'fișiere'} (${l.fara.slice(0, 3).join(', ')}${l.fara.length > 3 ? '…' : ''}); acolo e goală, deci totalurile ei sunt incomplete.`,
      `Column “${l.coloana}” is missing from ${l.fara.length} ${l.fara.length === 1 ? 'file' : 'files'} (${l.fara.slice(0, 3).join(', ')}${l.fara.length > 3 ? '…' : ''}); it is empty there, so its totals are incomplete.`));
    // 3. erori la reguli (fara cele de coloane lipsa, deja spuse)
    const lip = new Set((s.lipsuri || []).map(l => l.coloana));
    for (const e of res.erori.filter(e => !lip.has(e.regula))) rau(L(`Regula „${e.regula}”: ${e.mesaj}`, `Rule “${e.regula}”: ${e.mesaj}`));
    if (!res.erori.length) ok(L(`Toate cele ${cfg.reguli.filter(r => String(r.formula || '').trim()).length} reguli au mers fără erori.`, `All ${cfg.reguli.filter(r => String(r.formula || '').trim()).length} rules ran without errors.`));
    // 4. filtre
    const elim = res.pasi.filter(p => p.tip === 'filtru').reduce((a, p) => a + p.eliminate, 0);
    if (elim) atent(L(`Filtrele au scos ${f2(elim)} rânduri; în raport rămân ${f2(res.randuri.length)}.`, `Filters removed ${f2(elim)} rows; ${f2(res.randuri.length)} remain in the report.`));
    // 5. text in coloane de cifre + totaluri de control
    const total = out.linii.find(l => l.tip === 'total');
    for (const p of out.probleme || []) {
      if (p.convertite) atent(L(`Coloana „${p.coloana}”: ${f2(p.convertite)} ${p.convertite === 1 ? 'sumă scrisă ca text a fost citită ca număr' : 'sume scrise ca text au fost citite ca numere'}.`, `Column “${p.coloana}”: ${f2(p.convertite)} ${p.convertite === 1 ? 'amount written as text was' : 'amounts written as text were'} read as numbers.`));
      if (p.necitite) rau(L(`Coloana „${p.coloana}”: ${f2(p.necitite)} ${p.necitite === 1 ? 'valoare nu a intrat' : 'valori nu au intrat'} în total (ex. „${p.exemplu}”). Scrie-le ca numere în fișier; „1.234” poate însemna și 1234, și 1,234.`, `Column “${p.coloana}”: ${f2(p.necitite)} ${p.necitite === 1 ? 'value is' : 'values are'} not in the total (e.g. “${p.exemplu}”). Write them as numbers in the file; “1.234” can mean 1234 or 1.234.`));
    }
    const totalizate = new Set((cfg.agregari || []).filter(a => a && a.coloana && a.functie !== 'numar').map(a => norm(a.coloana)));
    s.antete.forEach((a, i) => {
      if (s.combinat && i === 0) return;
      let nr = 0, txt = 0, ex = '';
      for (const r of s.randuri) { const x = r[i]; if (typeof x === 'number') nr++; else if (x !== null && x !== undefined && String(x).trim() !== '') { txt++; if (!ex) ex = String(x); } }
      if (nr < 1 || nr < (nr + txt) * 0.6) return; // nu e coloana de cifre
      if (txt && !totalizate.has(norm(a))) atent(L(`Coloana „${a}” are ${f2(txt)} ${txt === 1 ? 'valoare scrisă ca text' : 'valori scrise ca text'} (ex. „${ex}”); verifică-le dacă le folosești în formule.`, `Column “${a}” has ${f2(txt)} ${txt === 1 ? 'value' : 'values'} written as text (e.g. “${ex}”); check them if formulas use them.`));
      const ri = res.antete.findIndex(h => norm(h) === norm(a));
      const pastrat = ri < 0 ? null : res.randuri.reduce((t, r) => t + (Reguli.numar(r[ri]) ?? 0), 0);
      const ci = out.coloane.findIndex(c => norm(c).endsWith(' ' + norm(a)) && /^(suma|sum|total)\b/i.test(norm(c)));
      if (total && ci >= 0 && pastrat !== null && typeof total.celule[ci] === 'number') {
        const dif = Math.abs(total.celule[ci] - pastrat);
        (dif < 0.005 ? ok : rau)(L(`Total de control „${a}”: suma rândurilor = ${f2(pastrat)}, totalul din raport = ${f2(total.celule[ci])}${dif < 0.005 ? ' (identice)' : ` (diferență ${f2(dif)})`}.`,
          `Control total “${a}”: sum of rows = ${f2(pastrat)}, report total = ${f2(total.celule[ci])}${dif < 0.005 ? ' (identical)' : ` (difference ${f2(dif)})`}.`));
      }
    });
    return v;
  }

  // ---------- grafice ca imagini (SVG) ----------
  function svgBare(items, titlu, latime = 760) {
    items = items.filter(g => typeof g.valoare === 'number').slice(0, 20);
    if (!items.length) return '';
    const max = Math.max(1, ...items.map(g => Math.abs(g.valoare))), rh = 30, top = titlu ? 34 : 6, le = 190, ve = 130, bw = latime - le - ve - 20;
    const h = top + items.length * rh + 8;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${latime} ${h}" width="100%" role="img" aria-label="${esc(titlu)}" style="max-width:${latime}px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif">`
      + (titlu ? `<text x="0" y="20" font-size="15" font-weight="700" fill="#2a0a40">${esc(titlu)}</text>` : '')
      + items.map((g, i) => {
        const y = top + i * rh, w = Math.max(2, Math.abs(g.valoare) / max * bw);
        const e = String(g.eticheta ?? ''); const et = e.length > 26 ? e.slice(0, 25) + '…' : e;
        return `<text x="${le - 10}" y="${y + 19}" font-size="13" text-anchor="end" fill="#4a2a63">${esc(et)}</text>`
          + `<rect x="${le}" y="${y + 6}" width="${bw}" height="18" rx="5" fill="#f1e6fd"/>`
          + `<rect x="${le}" y="${y + 6}" width="${w.toFixed(1)}" height="18" rx="5" fill="${g.valoare < 0 ? '#d1335b' : VIOLET[i % 2 ? 1 : 0]}"/>`
          + `<text x="${le + bw + 10}" y="${y + 19}" font-size="13" font-weight="600" fill="#2a0a40">${esc(f2(g.valoare))}</text>`;
      }).join('') + '</svg>';
  }

  function svgFelii(items, titlu) {
    items = items.filter(g => typeof g.valoare === 'number' && g.valoare > 0);
    if (items.length < 2 || items.length > 8) return ''; // la multe grupuri, placinta nu mai spune nimic
    const tot = items.reduce((a, g) => a + g.valoare, 0);
    const top = items.slice(0, 6), rest = tot - top.reduce((a, g) => a + g.valoare, 0);
    if (rest > 0.0001 * tot) top.push({ eticheta: L('Restul', 'Other'), valoare: rest });
    let a0 = -Math.PI / 2, svg = '';
    const cx = 110, cy = 120, r = 90;
    top.forEach((g, i) => {
      const a1 = a0 + g.valoare / tot * Math.PI * 2, mare = a1 - a0 > Math.PI ? 1 : 0;
      const p = (a) => `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
      svg += top.length === 1 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${VIOLET[i]}"/>` : `<path d="M${cx},${cy} L${p(a0)} A${r},${r} 0 ${mare} 1 ${p(a1)} Z" fill="${VIOLET[i % VIOLET.length]}" stroke="#fff" stroke-width="2"/>`;
      svg += `<rect x="240" y="${40 + i * 26}" width="14" height="14" rx="3" fill="${VIOLET[i % VIOLET.length]}"/><text x="262" y="${52 + i * 26}" font-size="13" fill="#2a0a40">${esc(String(g.eticheta).slice(0, 30))} · ${(g.valoare / tot * 100).toFixed(1)}%</text>`;
      a0 = a1;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 250" width="100%" role="img" aria-label="${esc(titlu)}" style="max-width:560px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif"><text x="0" y="18" font-size="15" font-weight="700" fill="#2a0a40">${esc(titlu)}</text><circle cx="${cx}" cy="${cy}" r="${r + 1}" fill="#fff"/>${svg}<circle cx="${cx}" cy="${cy}" r="42" fill="#fff"/></svg>`;
  }

  // totalurile pe fisiere (pentru rapoarte combinate)
  function peFisiere(u, cfg) {
    const { s, res } = u;
    if (!s.combinat) return null;
    const col = (cfg.agregari.find(a => a.coloana && (a.functie || 'suma') === 'suma') || {}).coloana
      || s.antete.find((a, i) => i > 0 && s.randuri.some(r => typeof r[i] === 'number'));
    const ci = col ? res.antete.findIndex(h => norm(h) === norm(col)) : -1;
    const m = new Map(s.parti.filter(p => p.inclus).map(p => [p.nume, { nume: p.nume, foaie: p.foaie, n: p.n, dupa: 0, suma: 0 }]));
    for (const r of res.randuri) { const x = m.get(r[0]); if (!x) continue; x.dupa++; if (ci >= 0 && typeof r[ci] === 'number') x.suma += r[ci]; }
    return { col: ci >= 0 ? col : null, linii: [...m.values()] };
  }

  // ---------- documentul HTML ----------
  function document_(u, cfg, comentariu, versiune) {
    const { s, res, out } = u;
    const titlu = cfg.titlu || L('Raport', 'Report');
    const total = out.linii.find(l => l.tip === 'total');
    const kpi = [[L('Rânduri citite', 'Rows read'), s.randuri.length], [L('Rânduri în raport', 'Rows in report'), res.randuri.length]];
    if (total) out.coloane.forEach((c, i) => { if (out.numeric[i] && typeof total.celule[i] === 'number') kpi.push([c, total.celule[i]]); });
    const ver = verificari(u, cfg), probleme = ver.filter(x => x.s === 'eroare').length, atentii = ver.filter(x => x.s === 'atent').length;
    const pf = peFisiere(u, cfg);
    const grafic = svgBare(out.grafic, `${out.eticheteGrafic} ${L('pe', 'by')} ${out.coloane[0]}`);
    const felii = svgFelii(out.grafic, L(`Împărțirea pe ${out.coloane[0]}`, `Split by ${out.coloane[0]}`));
    const grFis = pf && pf.col ? svgBare(pf.linii.map(x => ({ eticheta: x.nume.replace(/\.(xlsx|xlsm|xls|ods|csv)$/i, ''), valoare: x.suma })), L(`${pf.col} pe fișiere`, `${pf.col} by file`)) : '';
    const sursa = s.combinat ? L(`${s.parti.filter(p => p.inclus).length} fișiere`, `${s.parti.filter(p => p.inclus).length} files`) : u.fisier;
    const css = `:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#2a0a40;background:#f6f2fb}
.w{max-width:1100px;margin:0 auto;padding:0 20px}header{background:linear-gradient(135deg,#2a0a40,#4b1670);color:#fff;padding:30px 0 24px}header h1{margin:0 0 6px;font-weight:400;font-size:30px}header p{margin:0;color:#e6d6fb}
.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-top:20px}.k div{background:rgba(255,255,255,.1);border-radius:14px;padding:10px 14px}.k span{display:block;font-size:12px;color:#e6d6fb}.k b{font-size:21px;font-weight:600}
main{padding:22px 0 50px}section{background:#fff;border:1px solid #e3d3f5;border-radius:18px;padding:18px 20px;margin-top:18px;break-inside:avoid}h2{font-size:19px;margin:0 0 10px}
.st{display:inline-block;border-radius:99px;padding:2px 10px;font-size:12px;font-weight:700;color:#fff;margin-left:6px;vertical-align:middle}.st.ok{background:#1d8f4e}.st.atent{background:#c27c00}.st.eroare{background:#d1335b}
ul.v{list-style:none;padding:0;margin:0}ul.v li{padding:5px 0 5px 28px;position:relative;border-bottom:1px solid #f3ecfb}ul.v li:last-child{border:0}ul.v li:before{position:absolute;left:4px;font-weight:700}
li.ok:before{content:"✓";color:#1d8f4e}li.atent:before{content:"!";color:#c27c00;left:9px}li.eroare:before{content:"✗";color:#d1335b}
.gr{display:grid;gap:18px}.gr svg{display:block}table{border-collapse:collapse;width:100%;font-size:14px}th,td{border-bottom:1px solid #efe6fa;padding:7px 9px;text-align:left}th{background:#f6effd;position:sticky;top:0}
.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}tr.subtotal td{font-weight:600;background:#faf6fe}tr.total td{font-weight:700;border-top:2px solid #2a0a40}.sc{overflow-x:auto}
.c{background:#fdeefb;border-left:4px solid #e94fd4;border-radius:8px;padding:10px 14px}code{font-family:ui-monospace,Consolas,monospace;font-size:13px;background:#f6effd;padding:1px 5px;border-radius:4px}
footer{color:#8a6aa6;font-size:13px;padding:0 0 30px}@media print{body{background:#fff}section{border-color:#ccc}header{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;
    const linii = out.linii.slice(0, 5000);
    return `<!DOCTYPE html><html lang="${EN() ? 'en' : 'ro'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titlu)}</title><style>${css}</style></head><body>
<header><div class="w"><h1>${esc(titlu)}</h1><p>${L('Generat la', 'Generated on')} ${esc(u.cand.toLocaleString(loc()))} ${L('din', 'from')} ${esc(sursa)} · ExcelCalc ${esc(versiune || '')}</p>
<div class="k">${kpi.slice(0, 6).map(([e, v]) => `<div><span>${esc(e)}</span><b>${esc(f2(v))}</b></div>`).join('')}</div></div></header>
<main class="w">
<section><h2>${L('Verificări automate', 'Automatic checks')} <span class="st ${probleme ? 'eroare' : atentii ? 'atent' : 'ok'}">${probleme ? L(`${probleme} ${probleme === 1 ? 'problemă' : 'probleme'}`, `${probleme} ${probleme === 1 ? 'problem' : 'problems'}`) : atentii ? L('de verificat', 'to review') : L('totul în regulă', 'all good')}</span></h2>
<ul class="v">${ver.map(x => `<li class="${x.s}">${esc(x.t)}</li>`).join('')}</ul></section>
${comentariu ? `<section><h2>${L('Comentariu', 'Commentary')}</h2><div class="c">${esc(comentariu)}</div></section>` : ''}
${grafic || felii ? `<section><h2>${L('Grafice', 'Charts')}</h2><div class="gr">${grafic}${felii}</div></section>` : ''}
<section><h2>${L('Rezultatul', 'Result')}</h2><div class="sc"><table><thead><tr>${out.coloane.map((c, i) => `<th class="${out.numeric[i] ? 'n' : ''}">${esc(c)}</th>`).join('')}</tr></thead><tbody>
${linii.map(l => `<tr class="${l.tip}">${l.celule.map((v, i) => `<td class="${out.numeric[i] ? 'n' : ''}">${esc(f2(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
${out.linii.length > linii.length ? `<p>${L(`Primele ${f2(linii.length)} rânduri din ${f2(out.linii.length)}; exportul Excel le are pe toate.`, `First ${f2(linii.length)} rows of ${f2(out.linii.length)}; the Excel export has them all.`)}</p>` : ''}</section>
${pf ? `<section><h2>${L('Pe fișiere', 'By file')}</h2>${grFis ? `<div class="gr" style="margin-bottom:14px">${grFis}</div>` : ''}<div class="sc"><table><thead><tr><th>${L('Fișier', 'File')}</th><th>${L('Foaia', 'Sheet')}</th><th class="n">${L('Rânduri', 'Rows')}</th><th class="n">${L('După reguli', 'After rules')}</th>${pf.col ? `<th class="n">${esc(pf.col)}</th>` : ''}</tr></thead><tbody>
${pf.linii.map(x => `<tr><td>${esc(x.nume)}</td><td>${esc(x.foaie)}</td><td class="n">${f2(x.n)}</td><td class="n">${f2(x.dupa)}</td>${pf.col ? `<td class="n">${f2(x.suma)}</td>` : ''}</tr>`).join('')}</tbody></table></div></section>` : ''}
<section><h2>${L('Regulile aplicate', 'Rules applied')}</h2>${cfg.reguli.filter(r => String(r.formula || '').trim()).length ? `<div class="sc"><table><thead><tr><th>${L('Tip', 'Type')}</th><th>${L('Nume', 'Name')}</th><th>${L('Formula', 'Formula')}</th><th>${L('Efect', 'Effect')}</th></tr></thead><tbody>
${cfg.reguli.filter(r => String(r.formula || '').trim()).map(r => { const p = res.pasi.find(x => x.regula === (r.nume || '').trim()); return `<tr><td>${r.tip === 'filtru' ? L('Filtru', 'Filter') : L('Calcul', 'Calculation')}</td><td>${esc(r.nume)}</td><td><code>${esc(r.formula)}</code></td><td>${p && p.tip === 'filtru' ? L(`au rămas ${f2(p.randuri)} rânduri`, `${f2(p.randuri)} rows left`) : L('coloană nouă', 'new column')}</td></tr>`; }).join('')}</tbody></table></div>` : `<p>${L('Fără reguli: datele așa cum sunt în fișiere.', 'No rules: the data as it is in the files.')}</p>`}
${cfg.grupare.filter(Boolean).length ? `<p>${L('Grupare după', 'Grouped by')} <b>${cfg.grupare.filter(Boolean).map(esc).join(L(', apoi ', ', then '))}</b>${cfg.agregari.filter(a => a.coloana).length ? ` · ${L('totaluri', 'totals')}: ${out.coloane.slice(cfg.grupare.filter(Boolean).length).map(esc).join(', ')}` : ''}.</p>` : ''}</section>
</main><footer class="w">${L('Raport generat de ExcelCalc în browser; fișierele nu au părăsit dispozitivul. Verificările compară totalurile din raport cu suma rândurilor și semnalează coloanele lipsă, textul din coloanele de cifre și erorile din reguli.', 'Report generated by ExcelCalc in the browser; the files never left the device. The checks compare the report totals with the sum of the rows and flag missing columns, text in number columns and rule errors.')}</footer>
</body></html>`;
  }

  // ---------- imaginea PNG a raportului ----------
  function svgImagine(u, cfg) {
    const { s, res, out } = u, W = 1000;
    const total = out.linii.find(l => l.tip === 'total');
    const kpi = [[L('Rânduri', 'Rows'), res.randuri.length]];
    if (total) out.coloane.forEach((c, i) => { if (out.numeric[i] && typeof total.celule[i] === 'number') kpi.push([c, total.celule[i]]); });
    const k = kpi.slice(0, 4), ver = verificari(u, cfg), prob = ver.filter(x => x.s === 'eroare').length;
    const gr = svgBare(out.grafic.slice(0, 14), `${out.eticheteGrafic} ${L('pe', 'by')} ${out.coloane[0]}`, W - 80);
    const gh = gr ? Number(/viewBox="0 0 \d+ (\d+)"/.exec(gr)[1]) : 0;
    const H = 250 + gh + 60;
    const kw = (W - 80 - (k.length - 1) * 14) / k.length;
    const sursa = s.combinat ? L(`${s.parti.filter(p => p.inclus).length} fișiere`, `${s.parti.filter(p => p.inclus).length} files`) : u.fisier;
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a0a40"/><stop offset="1" stop-color="#4b1670"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="#f6f2fb"/><rect width="${W}" height="200" fill="url(#g)"/>
<text x="40" y="58" font-size="30" fill="#fff">${esc((cfg.titlu || L('Raport', 'Report')).slice(0, 50))}</text>
<text x="40" y="88" font-size="15" fill="#e6d6fb">${esc(`${u.cand.toLocaleString(loc())} · ${sursa} · ${prob ? L(`${prob} probleme`, `${prob} problems`) : L('verificări OK', 'checks OK')}`)}</text>
${k.map(([e, v], i) => `<rect x="${40 + i * (kw + 14)}" y="112" width="${kw}" height="66" rx="12" fill="#ffffff" fill-opacity=".1"/><text x="${54 + i * (kw + 14)}" y="136" font-size="12" fill="#e6d6fb">${esc(String(e).slice(0, 28))}</text><text x="${54 + i * (kw + 14)}" y="164" font-size="22" font-weight="600" fill="#fff">${esc(f2(v))}</text>`).join('')}
<g transform="translate(40,${226})">${gr.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>
<text x="40" y="${H - 22}" font-size="12" fill="#8a6aa6">ExcelCalc</text></svg>`, W, H };
  }

  function png(u, cfg) {
    const { svg, W, H } = svgImagine(u, cfg);
    return new Promise((ok, rau) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
        const x = c.getContext('2d'); x.scale(2, 2); x.drawImage(img, 0, 0);
        c.toBlob(b => b ? b.arrayBuffer().then(a => ok(new Uint8Array(a))) : rau(new Error(L('Imaginea nu s-a putut crea.', 'The image could not be created.'))), 'image/png');
      };
      img.onerror = () => rau(new Error(L('Imaginea nu s-a putut crea.', 'The image could not be created.')));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  return { verificari, document: document_, png, svgBare };
})();
window.RaportHtml = RaportHtml;
