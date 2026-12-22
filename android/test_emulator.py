#!/usr/bin/env python3
"""Testeaza APK-ul pe un telefon emulat, fara internet: pornire, deschiderea unui Excel, salvare, istoric dupa repornire.

Vorbeste direct cu pagina din aplicatie (DevTools). Merge doar pe emulator: pe un telefon obisnuit conexiunea e inchisa.
"""
import json, os, re, subprocess, sys, time, urllib.request
import websocket

AICI = os.path.dirname(os.path.abspath(__file__))
PACHET, ACT = 'ro.excelcalc.app', 'ro.excelcalc.app/.MainActivity'
XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
os.makedirs(os.path.join(AICI, 'rezultate'), exist_ok=True)


def adb(*a, bin=False):
    r = subprocess.run(['adb', *a], capture_output=True, timeout=90)
    return r.stdout if bin else r.stdout.decode(errors='replace').strip()


def ecran(n):
    with open(os.path.join(AICI, 'rezultate', n + '.png'), 'wb') as f:
        f.write(adb('exec-out', 'screencap', '-p', bin=True))


def js(expr):
    pid = adb('shell', 'pidof', PACHET)
    if not pid:
        raise RuntimeError('aplicatia nu ruleaza')
    adb('forward', 'tcp:9333', f'localabstract:webview_devtools_remote_{pid}')
    p = json.load(urllib.request.urlopen('http://127.0.0.1:9333/json', timeout=10))
    w = websocket.create_connection(next(x for x in p if x['type'] == 'page')['webSocketDebuggerUrl'], timeout=20, suppress_origin=True)
    try:
        w.send(json.dumps({'id': 1, 'method': 'Runtime.evaluate', 'params': {'expression': expr, 'returnByValue': True, 'awaitPromise': True}}))
        while True:
            m = json.loads(w.recv())
            if m.get('id') == 1:
                if 'exceptionDetails' in m['result']:
                    raise RuntimeError(m['result']['exceptionDetails'].get('exception', {}).get('description', 'eroare JS'))
                return m['result']['result'].get('value')
    finally:
        w.close()


def asteapta(ce, fn, sec=60):
    t, ultim = time.time(), None
    while time.time() - t < sec:
        try:
            v = fn()
            if v:
                print(f'OK   {ce} ({time.time() - t:.0f} s)', flush=True)
                return v
            ultim = repr(v)
        except Exception as e:
            ultim = f'{type(e).__name__}: {e}'
        time.sleep(0.5)
    ecran('esec')
    print(f'PICA {ce}. Ultimul raspuns: {ultim}')
    print('--- de ce s-a inchis aplicatia\n' + adb('shell', 'dumpsys activity exit-info ' + PACHET)[:2500])
    print('--- jurnal\n' + '\n'.join(l for l in adb('logcat', '-d').splitlines() if re.search(r'ro\.excelcalc\.app|FATAL|AndroidRuntime: ', l) and 'sandboxed' not in l)[-5000:])
    sys.exit(1)


def id_fisier():
    m = re.search(r'_id=(\d+), _display_name=factura-exemplu\.xlsx', adb('shell', 'content query --uri content://media/external/file --projection _id:_display_name'))
    return m and m[1]


adb('install', '-r', os.path.join(AICI, 'app/build/outputs/apk/release/app-release.apk'))
adb('push', os.path.join(AICI, '../src/exemple/ro/factura-exemplu.xlsx'), '/sdcard/Download/factura-exemplu.xlsx')
adb('shell', 'content call --uri content://media --method scan_volume --arg external_primary')
fid = asteapta('fisierul de proba e pe telefon', id_fisier)
adb('shell', 'svc wifi disable'); adb('shell', 'svc data disable')
asteapta('internetul e oprit', lambda: 'Active default network: none' in adb('shell', 'dumpsys connectivity'))
versiune = json.load(open(os.path.join(AICI, '../src/versiuni.json'), encoding='utf-8'))[0]['versiune']

for tura in range(1, int(os.environ.get('TURE', 6)) + 1):
    print(f'--- tura {tura}', flush=True)
    adb('shell', 'pm clear ' + PACHET); adb('shell', 'rm -rf /sdcard/Download/ExcelCalc')
    deschide = f'am start -a android.intent.action.VIEW -d content://media/external/file/{fid} -t {XLSX} --grant-read-uri-permission -n {ACT}'
    if tura % 2:   # aplicatia e deja deschisa
        adb('shell', 'am start -W -n ' + ACT)
        asteapta('porneste fara internet, versiunea ' + versiune, lambda: js("document.readyState === 'complete' && document.getElementById('versiune').textContent") == versiune)
        ecran('1-pornire')
    adb('shell', deschide)   # la turele pare, fisierul porneste aplicatia
    asteapta('deschide fisierul din telefon', lambda: 'factura-exemplu.xlsx' in js("document.getElementById('numeFisier').textContent"))
    asteapta('calculeaza formulele', lambda: js("ExcelCalc.model().iesiri().length > 0 && ExcelCalc.model().iesiri().every(o => !o.eroare)"))
    ecran('2-fisier-deschis')
    js("document.getElementById('descarca').click()")
    asteapta('salveaza in Descarcari', lambda: 'factura-exemplu-recalculat.xlsx' in adb('shell', 'ls /sdcard/Download/ExcelCalc'))
    time.sleep(1); ecran('3-salvat')
    asteapta('scrie in istoric', lambda: js("new Promise(r => { const q = indexedDB.open('excelcalc'); q.onsuccess = () => { const g = q.result.transaction('meta').objectStore('meta').count(); g.onsuccess = () => { q.result.close(); r(g.result > 0); }; }; })"))

adb('shell', 'am force-stop ' + PACHET)
adb('shell', 'am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d excelcalc://deschide')
asteapta('se deschide din butonul de pe site, pe Acasa', lambda: js("!document.getElementById('v-acasa').hidden && !document.getElementById('acInAplicatie').hidden && document.getElementById('acAndroid').hidden"))
asteapta('istoricul ramane dupa repornire', lambda: js("document.getElementById('tIst').querySelectorAll('tr[data-id]').length > 0"))
print('Toate verificarile au trecut.')
