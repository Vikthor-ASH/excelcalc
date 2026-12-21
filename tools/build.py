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


def citeste(p):
    with open(os.path.join(SRC, p), encoding='utf-8') as f:
        return f.read()


def istoric_html(vs):
    return ''.join(f'<h4>{H.escape(v["versiune"])} <small>· {H.escape(data_ro(v["data"]))}</small></h4><ul>'
                   + ''.join(f'<li>{H.escape(x)}</li>' for x in v['schimbari']) + '</ul>' for v in vs[:6])


def data_ro(d):
    return datetime.datetime.strptime(d, '%Y-%m-%d %H:%M').strftime('%d.%m.%Y, %H:%M')


def standalone(vs):
    s = (citeste('portabil.src.html').replace('__VERSIUNE__', vs[0]['versiune'])
         .replace('__DATA__', data_ro(vs[0]['data'])).replace('__ISTORIC__', istoric_html(vs)))

    def inl(m):
        c = citeste(m.group(1))
        assert '</script' not in c.lower(), m.group(1)
        return '<script>/* ' + m.group(1) + ' */\n' + c.replace('<!--', '<\\!--') + '\n</script>'
    return re.sub(r'<script src="([\w/.\-]+\.js)"></script>', inl, s)


def pwa(html):
    head = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#0a2540">\n'
            '<link rel="icon" href="icons/icon-192.png">\n<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n'
            '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
            '<meta name="apple-mobile-web-app-title" content="ExcelCalc">\n')
    html = html.replace('<title>ExcelCalc</title>', '<title>ExcelCalc</title>\n' + head, 1)
    reg = ("<script>\nif ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) "
           "addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));\n</script>\n")
    i = html.rfind('</body>')
    return html[:i] + reg + html[i:]


def main():
    vs = json.loads(citeste('versiuni.json'))
    single = standalone(vs)
    versiune = vs[0]['versiune'] + '-' + hashlib.sha1(single.encode()).hexdigest()[:6]
    with open(os.path.join(ROOT, 'ExcelCalc.html'), 'w', encoding='utf-8') as f:
        f.write(single)
    with open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(pwa(single))

    for d in ('Exemple', 'icons'):
        shutil.rmtree(os.path.join(ROOT, d), ignore_errors=True)
    shutil.copytree(os.path.join(SRC, 'exemple'), os.path.join(ROOT, 'Exemple'))
    shutil.copytree(os.path.join(SRC, 'icons'), os.path.join(ROOT, 'icons'))
    shutil.copy(os.path.join(SRC, 'tutorial', PDF), os.path.join(ROOT, PDF))

    manifest = {"name": "ExcelCalc", "short_name": "ExcelCalc",
                "description": "Calcule, formule, reguli și rapoarte din fișiere Excel. Merge și offline.",
                "start_url": "./", "scope": "./", "display": "standalone",
                "background_color": "#0a2540", "theme_color": "#0a2540", "lang": "ro",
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
        zf.write(os.path.join(SRC, 'CITESTE-MA.txt'), 'ExcelCalc/CITESTE-MA.txt')
        for e in sorted(os.listdir(os.path.join(ROOT, 'Exemple'))):
            zf.write(os.path.join(ROOT, 'Exemple', e), 'ExcelCalc/Exemple/' + e)

    fisiere = ['./', 'index.html', 'manifest.webmanifest', 'ExcelCalc-offline.zip', PDF.replace(' ', '%20')]
    fisiere += ['icons/' + i for i in sorted(os.listdir(os.path.join(ROOT, 'icons')))]
    fisiere += ['Exemple/' + e for e in sorted(os.listdir(os.path.join(ROOT, 'Exemple')))]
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


if __name__ == '__main__':
    main()
