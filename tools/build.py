#!/usr/bin/env python3
"""Construieste toate versiunile ExcelCalc din src/, ca sa fie mereu sincronizate.

    python3 tools/build.py

Rezultat (in radacina repository-ului, servita de GitHub Pages):
  index.html             aplicatia web instalabila (PWA), merge si offline
  sw.js                  service worker-ul pentru offline (cache nou la fiecare versiune)
  manifest.webmanifest   datele pentru instalare pe telefon / calculator
  ExcelCalc.html         aplicatia intr-un singur fisier, de descarcat
  ExcelCalc-offline.zip  pachetul offline: aplicatia + Exemple + tutorial PDF + CITESTE-MA
  Exemple/, icons/, Tutorial ExcelCalc.pdf
"""
import datetime, hashlib, html as H, json, os, re, shutil, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
PDF = 'Tutorial ExcelCalc.pdf'
PDF_EN = 'ExcelCalc Tutorial EN.pdf'


def citeste(p):
    with open(os.path.join(SRC, p), encoding='utf-8') as f:
        return f.read()


def istoric_html(vs):
    f = [f'<div class="v"><h4>{H.escape(v["versiune"])} <small>{H.escape(data_ro(v["data"]))}</small></h4><ul>'
         + ''.join(f'<li>{H.escape(x)}</li>' for x in v['schimbari']) + '</ul></div>' for v in vs]
    return ''.join(f[:4]) + '<details><summary>Versiunile mai vechi</summary>' + ''.join(f[4:]) + '</details>'


def data_ro(d):
    return datetime.datetime.strptime(d, '%Y-%m-%d %H:%M').strftime('%d.%m.%Y, %H:%M')


def standalone(vs):
    s = (citeste('portabil.src.html').replace('__VERSIUNE__', vs[0]['versiune'])
         .replace('__DATA__', data_ro(vs[0]['data'])).replace('__ISTORIC__', istoric_html(vs)))

    cl_en = {x: y for v in vs for x, y in zip(v['schimbari'], v.get('en', []))}

    def inl(m):
        c = citeste(m.group(1))
        if m.group(1) == 'i18n-en.js':
            c = c.replace('/*__CHANGELOG_EN__*/', 'Object.assign(window.I18N_EN, ' + json.dumps(cl_en, ensure_ascii=False) + ');')
        assert '</script' not in c.lower(), m.group(1)
        return '<script>/* ' + m.group(1) + ' */\n' + c.replace('<!--', '<\\!--') + '\n</script>'
    return re.sub(r'<script src="([\w/.\-]+\.js)"></script>', inl, s)


def pwa(html):
    head = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#2a0a40">\n'
            '<link rel="icon" href="icons/icon-192.png">\n<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n'
            '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
            '<meta name="apple-mobile-web-app-title" content="ExcelCalc">\n')
    html = html.replace('<title>ExcelCalc</title>', '<title>ExcelCalc</title>\n' + head, 1)
    reg = ("<script>\nif ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) "
           "addEventListener('load', async () => {\n"
           "  const avea = !!navigator.serviceWorker.controller;\n"
           "  const r = await navigator.serviceWorker.register('sw.js').catch(() => null); if (!r) return;\n"
           "  // versiunea noua se cauta la revenirea in aplicatie si la 15 minute; pagina nu se reincarca fara acord\n"
           "  const cauta = () => { if (!document.hidden) r.update().catch(() => {}); };\n"
           "  document.addEventListener('visibilitychange', cauta); setInterval(cauta, 15 * 60000);\n"
           "  navigator.serviceWorker.addEventListener('controllerchange', () => {\n"
           "    if (!avea || document.getElementById('versiuneNoua')) return;\n"
           "    const en = I18n.limba() === 'en', d = document.createElement('div'), b = document.createElement('button');\n"
           "    d.id = 'versiuneNoua'; d.setAttribute('role', 'status'); d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99;display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 16px;border-radius:12px;background:#2a0a40;color:#fff;box-shadow:0 6px 24px #0006';\n"
           "    d.append(en ? 'A new version is ready. Download open work first.' : 'E gata o versiune nouă. Descarcă întâi lucrul deschis.');\n"
           "    b.textContent = en ? 'Update' : 'Actualizează'; b.className = 'btn'; b.onclick = () => location.reload(); d.append(b); document.body.append(d);\n"
           "  });\n});\n</script>\n")
    i = html.rfind('</body>')
    return html[:i] + reg + html[i:]


def main():
    vs = json.loads(citeste('versiuni.json'))
    single = standalone(vs)
    claude(single)
    versiune = vs[0]['versiune'] + '-' + hashlib.sha1(single.encode()).hexdigest()[:6]
    with open(os.path.join(ROOT, 'ExcelCalc.html'), 'w', encoding='utf-8') as f:
        f.write(single)
    with open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(pwa(single))

    for d in ('Exemple', 'Examples', 'icons'):
        shutil.rmtree(os.path.join(ROOT, d), ignore_errors=True)
    shutil.copytree(os.path.join(SRC, 'exemple', 'ro'), os.path.join(ROOT, 'Exemple'))
    shutil.copytree(os.path.join(SRC, 'exemple', 'en'), os.path.join(ROOT, 'Examples'))
    shutil.copy(os.path.join(SRC, 'tutorial', PDF_EN), os.path.join(ROOT, PDF_EN))
    # motorul pentru modelul AI din browser: nu intra in HTML (6 MB), se incarca doar cand e folosit
    os.makedirs(os.path.join(ROOT, 'lib'), exist_ok=True)
    for f in os.listdir(os.path.join(SRC, 'vendor')):
        shutil.copy(os.path.join(SRC, 'vendor', f), os.path.join(ROOT, 'lib', f.replace('web-llm.js', 'web-llm.js')))
    # corectorul in fundal: nspell + corector.js + mesajele; dictionarele stau langa el, in lib/
    with open(os.path.join(ROOT, 'lib', 'corector-worker.js'), 'w', encoding='utf-8') as f:
        f.write('// generat de tools/build.py din src/vendor/nspell.js, src/corector.js si src/corector-worker.src.js\n'
                + citeste('vendor/nspell.js') + '\n' + citeste('corector.js') + '\n' + citeste('corector-worker.src.js'))
    shutil.copytree(os.path.join(SRC, 'icons'), os.path.join(ROOT, 'icons'))
    shutil.copy(os.path.join(SRC, 'confidentialitate.html'), os.path.join(ROOT, 'confidentialitate.html'))
    shutil.copy(os.path.join(SRC, 'tutorial', PDF), os.path.join(ROOT, PDF))

    manifest = {"name": "ExcelCalc", "short_name": "ExcelCalc",
                "description": "Calcule, formule, reguli și rapoarte din fișiere Excel. Merge și offline.",
                "start_url": "./", "scope": "./", "display": "standalone",
                "background_color": "#2a0a40", "theme_color": "#2a0a40", "lang": "ro",
                "icons": [{"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
                          {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
                          {"src": "icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
    with open(os.path.join(ROOT, 'manifest.webmanifest'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)

    # pachetul offline
    z = os.path.join(ROOT, 'ExcelCalc-offline.zip')
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
        zf.write(os.path.join(ROOT, 'ExcelCalc.html'), 'ExcelCalc/ExcelCalc.html')
        zf.write(os.path.join(ROOT, PDF), 'ExcelCalc/' + PDF)
        zf.write(os.path.join(ROOT, PDF_EN), 'ExcelCalc/' + PDF_EN)
        zf.write(os.path.join(SRC, 'CITESTE-MA.txt'), 'ExcelCalc/CITESTE-MA.txt')
        zf.write(os.path.join(ROOT, 'LICENSE'), 'ExcelCalc/LICENSE')
        zf.write(os.path.join(SRC, 'LICENTE.txt'), 'ExcelCalc/LICENTE.txt')
        zf.write(os.path.join(SRC, 'README.txt'), 'ExcelCalc/README.txt')
        for d in ('Exemple', 'Examples'):
            for e in sorted(os.listdir(os.path.join(ROOT, d))):
                zf.write(os.path.join(ROOT, d, e), f'ExcelCalc/{d}/' + e)

    fisiere = ['./', 'index.html', 'manifest.webmanifest', 'ExcelCalc-offline.zip', PDF.replace(' ', '%20'), PDF_EN.replace(' ', '%20')]
    fisiere += ['icons/' + i for i in sorted(os.listdir(os.path.join(ROOT, 'icons')))]
    for d in ('Exemple', 'Examples'):
        fisiere += [d + '/' + e for e in sorted(os.listdir(os.path.join(ROOT, d)))]
    sw = f"""// ExcelCalc {versiune}: merge offline. Fiecare versiune are cache-ul ei.
const CACHE = 'excelcalc-{versiune}';
const FISIERE = {json.dumps(fisiere)};
self.addEventListener('install', e => {{ e.waitUntil(caches.open(CACHE).then(c => c.addAll(FISIERE)).then(() => self.skipWaiting())); }});
self.addEventListener('activate', e => {{ e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); }});
self.addEventListener('fetch', e => {{
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // AI si fonturi: direct la retea
  if (e.request.mode === 'navigate') {{ // pagina: intai reteaua, ca sa vina versiunea noua; fara internet, din cache
    e.respondWith(fetch(e.request).then(r => {{ const c = r.clone(); caches.open(CACHE).then(x => x.put('./', c)); return r; }})
      .catch(() => caches.match('./').then(r => r || caches.match('index.html'))));
    return;
  }}
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => {{ const c = n.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return n; }})));
}});
"""
    with open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8') as f:
        f.write(sw)
    open(os.path.join(ROOT, '.nojekyll'), 'w').close()

    # CHANGELOG.md si blocul de versiune din README
    cl = '# Istoricul versiunilor\n\n' + '\n'.join(
        f"## {v['versiune']} · {data_ro(v['data'])}\n\n" + '\n'.join('- ' + x for x in v['schimbari']) + '\n' for v in vs)
    with open(os.path.join(ROOT, 'CHANGELOG.md'), 'w', encoding='utf-8') as f:
        f.write(cl)
    rp = os.path.join(ROOT, 'README.md')
    r = open(rp, encoding='utf-8').read()
    bloc = (f"<!-- VERSIUNE -->\n**Versiunea curentă: {vs[0]['versiune']}**, actualizată la {data_ro(vs[0]['data'])}.\n\n"
            + '\n'.join('- ' + x for x in vs[0]['schimbari']) + '\n\nToate versiunile: [CHANGELOG.md](CHANGELOG.md)\n<!-- /VERSIUNE -->')
    r = re.sub(r'<!-- VERSIUNE -->.*?<!-- /VERSIUNE -->', lambda m: bloc, r, flags=re.S)
    with open(rp, 'w', encoding='utf-8') as f:
        f.write(r)
    print('Versiune', vs[0]['versiune'], '| tag: v' + vs[0]['versiune'])


def claude(single):
    """Varianta pentru linkul din Claude: AI prin contul Claude, descarcari prin Claude, fara service worker."""
    import base64
    h = single
    i = h.index('<script>/* ai.js */'); j = h.index('</script>', i) + 9
    c = citeste('claude/ai-claude.js')
    h = h[:i] + '<script>/* claude/ai-claude.js */\n' + c.replace('<!--', '<\\!--') + '\n</script>' + h[j:]
    a = h.index('      <div class="card">\n        <h2>Setări AI</h2>'); b = h.index('    </div>\n  </section>', a)
    h = h[:a] + """      <div class="card">
        <h2>Claude, din contul tău</h2>
        <p class="sub">Asistentul folosește Claude prin contul tău de claude.ai, deci nu ai nevoie de cheie API. La prima folosire, Claude îți cere permisiunea. Consumul intră în limitele contului tău.</p>
        <label class="t" for="nivel">Model</label>
        <select id="nivel"><option value="default">Echilibrat (recomandat)</option><option value="complex">Cel mai capabil, pentru modele complicate</option></select>
        <div class="stare" id="stareSet" role="status"></div>
      </div>
""" + h[b:]
    a = h.index('function descarcaFisier(nume, bytes, mime) {'); b = h.index('\n}\n', a) + 3
    h = h[:a] + """let downloads = null;
(async () => { try { downloads = await window.claude?.use?.('downloads'); } catch {} })();
async function descarcaFisier(nume, bytes, mime) {
  if (!downloads) throw new Error('Descărcarea nu e disponibilă aici.');
  await downloads.save({ filename: nume, data: bytes });
}
""" + h[b:]
    site = 'https://vikthor-ash.github.io/excelcalc/'
    h = h.replace('href="ExcelCalc-offline.zip"', f'href="{site}ExcelCalc-offline.zip"').replace('href="Tutorial%20ExcelCalc.pdf"', f'href="{site}Tutorial%20ExcelCalc.pdf"').replace('data-href-en="ExcelCalc%20Tutorial%20EN.pdf"', f'data-href-en="{site}ExcelCalc%20Tutorial%20EN.pdf"')
    qr = base64.b64encode(open(os.path.join(SRC, 'icons', 'qr.png'), 'rb').read()).decode()
    h = h.replace('src="icons/qr.png"', f'src="data:image/png;base64,{qr}"')
    h = h.replace('<meta name="x-search"', '<meta name="claude:search"')
    h = h.replace('\ufffd', '\\ufffd')  # caractere de inlocuire din tabelele SheetJS, scrise ca escape JS
    os.makedirs(os.path.join(ROOT, 'dist-claude'), exist_ok=True)
    with open(os.path.join(ROOT, 'dist-claude', 'index.html'), 'w', encoding='utf-8') as f:
        f.write(h)


if __name__ == '__main__':
    main()
