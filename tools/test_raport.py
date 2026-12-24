#!/usr/bin/env python3
"""Testeaza ExcelCalc ca un utilizator si scrie un raport HTML cu capturi de ecran.

    python3 tools/test_raport.py              # 30 si 100 de fisiere
    python3 tools/test_raport.py --mic        # doar 30 de fisiere (mai rapid)

Deschide aplicatia construita (ExcelCalc.html si site-ul local), incarca fisiere, aplica reguli,
genereaza rapoarte, face capturi la fiecare pas si compara sumele cu un calcul facut separat,
in Python, direct din fisierele Excel. Rezultatul: teste/raport-teste.html (un singur fisier).
Cere Playwright, Chrome si openpyxl.
"""
import base64, datetime, functools, glob, html as H, http.server, json, os, random, re, socketserver, sys, tempfile, threading, time
import openpyxl
from decimal import Decimal, ROUND_HALF_UP
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = 'file://' + os.path.join(ROOT, 'ExcelCalc.html')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
OUT = os.path.join(ROOT, 'teste', 'raport-teste.html')
REGULI = "new Uint8Array(Ghid.exemple('ro')[3].bytes)"   # reguli-exemplu.xlsx, generat de aplicatie

rezultate = []   # {titlu, ok, detalii[], verificari[(text, ok)], capturi[(eticheta, b64)], timp{}}


def jpg(page, el=None, clip=None, full=False):
    kw = dict(type='jpeg', quality=78)
    b = page.locator(el).first.screenshot(**kw) if el else page.screenshot(clip=clip, full_page=full, **kw)
    return base64.b64encode(b).decode()


def scenariu(titlu, descriere):
    def dec(fn):
        @functools.wraps(fn)
        def run(*a):
            r = {'titlu': titlu, 'descriere': descriere, 'verificari': [], 'capturi': [], 'timp': {}, 'detalii': [], 'eroare': None}
            t = time.time()
            try:
                fn(r, *a)
            except Exception as e:  # scenariul picat se vede in raport, restul continua
                r['eroare'] = f'{type(e).__name__}: {str(e)[:600]}'
            r['durata'] = time.time() - t
            r['ok'] = not r['eroare'] and all(ok for _, ok in r['verificari'])
            rezultate.append(r)
            print(('OK   ' if r['ok'] else 'PICA ') + titlu, flush=True)
        return run
    return dec


def verifica(r, text, ok):
    r['verificari'].append((text, bool(ok)))


def pagina(b, limba='ro', **kw):
    ctx = b.new_context(accept_downloads=True, **kw)
    ctx.add_init_script(f"localStorage.setItem('excelcalc.limba','{limba}')")
    pg = ctx.new_page()
    pg.erori = []
    pg.on('pageerror', lambda e: pg.erori.append(str(e)))
    pg.goto(APP); pg.wait_for_timeout(900)
    return ctx, pg


def nr(x):
    return f'{x:,.2f}'.replace(',', ' ').replace('.', ',').replace(' ', '.')


# ---------------------------------------------------------------- date de test
def genereaza_date(d, n_fis, n_rand):
    random.seed(7)
    for n in range(n_fis):
        wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Jurnal'
        ws.append(['Data', 'Cont', 'Descriere', 'Partener', 'Valoare'])
        for i in range(n_rand):
            c = random.choice(['707', '6022', '626', '6028', '623'])
            ws.append([f'2026-{n % 12 + 1:02d}-{i % 28 + 1:02d}', c, 'test', f'Partener {random.randint(1, 40)}', round(random.uniform(10, 5000), 2)])
        wb.save(os.path.join(d, f'jurnal-{n + 1:03d}.xlsx'))
    return sorted(glob.glob(os.path.join(d, '*.xlsx')))


def asteptat(fisiere):
    """Raportul calculat separat, direct din Excel: Luna x Tip -> suma Valoare, suma TVA, numar."""
    g = {}
    for f in fisiere:
        for d, cont, _, _, v in openpyxl.load_workbook(f, read_only=True).active.iter_rows(min_row=2, values_only=True):
            if not v:
                continue
            tip = 'Venit' if str(cont)[0] == '7' else 'Cheltuială' if str(cont)[0] == '6' else 'Altele'
            k = (str(d)[:7], tip)
            s = g.setdefault(k, [0.0, 0.0, 0])
            # ROUND din Excel: jumatatea se rotunjeste in sus, pe valoarea zecimala
            s[0] += v; s[1] += float((Decimal(str(v)) * Decimal('0.21')).quantize(Decimal('0.01'), ROUND_HALF_UP)); s[2] += 1
    return g


def compara(r, pg, exp):
    u = pg.evaluate('(() => { const u = Rapoarte.ultim(); return u.out.linii.filter(l => l.tip === "rand").map(l => l.celule); })()')
    got = {(c[0], c[1]): c[2:5] for c in u}
    rele = [k for k in exp if k not in got or abs(got[k][0] - exp[k][0]) > 0.01 or abs(got[k][1] - exp[k][1]) > 0.05 or got[k][2] != exp[k][2]]
    tv = sum(x[0] for x in exp.values()); tt = sum(x[1] for x in exp.values()); tn = sum(x[2] for x in exp.values())
    gv = sum(x[0] for x in got.values()); gt = sum(x[1] for x in got.values()); gn = sum(x[2] for x in got.values())
    verifica(r, f'{len(exp)} grupuri (lună × tip) identice cu calculul separat' + ('; diferite: ' + '; '.join(f'{k[0]} {k[1]}: aplicația {got.get(k)}, separat {[round(x, 2) for x in exp[k]]}' for k in rele[:2]) if rele else ''), not rele and len(got) == len(exp))
    verifica(r, f'Total Valoare: aplicația {nr(gv)}, calcul separat {nr(tv)}', abs(gv - tv) < 0.05)
    verifica(r, f'Total TVA: aplicația {nr(gt)}, calcul separat {nr(tt)}', abs(gt - tt) < 0.5)
    verifica(r, f'Număr de rânduri: aplicația {gn:,}, calcul separat {tn:,}'.replace(',', '.'), gn == tn)


def incarca(pg, fisiere):
    t = time.time()
    pg.set_input_files('#fisier', fisiere)
    pg.wait_for_function(f'ExcelCalc.deschise().length >= {len(fisiere)}', timeout=900000, polling=300)
    return time.time() - t


def raport_combinat(pg):
    pg.evaluate(f'Rapoarte.aplicaSet(Rapoarte.reguliDinExcel({REGULI}))')
    pg.evaluate('Rapoarte.combina(true)'); pg.evaluate("location.hash='rapoarte'"); pg.wait_for_timeout(300)
    t = time.time()
    pg.click('#rGen', timeout=900000)
    pg.wait_for_function("Rapoarte.ultim() && !document.getElementById('rGen').disabled", timeout=900000, polling=200)
    pg.wait_for_timeout(200)
    return time.time() - t


# ---------------------------------------------------------------- scenarii
@scenariu('Calcul pe un Excel cu formule', 'Factura exemplu: aplicația găsește intrările și rezultatele, apoi recalculează când schimbi o cifră.')
def s_calcul(r, b):
    ctx, pg = pagina(b, viewport={'width': 1200, 'height': 800})
    pg.click('#exemplu'); pg.wait_for_timeout(500)
    ies = {x['nume'] or x['eticheta']: x['valoare'] for x in pg.evaluate('ExcelCalc.model().iesiri()')}
    verifica(r, f'TVA = {ies.get("TVA")} (așteptat 903)', ies.get('TVA') == 903)
    verifica(r, f'Total de plată = {ies.get("TotalPlata")} (așteptat 5.203)', ies.get('TotalPlata') == 5203)
    r['capturi'].append(('Factura încărcată', jpg(pg, clip={'x': 0, 'y': 0, 'width': 1200, 'height': 640})))
    pg.fill('#in0', '20'); pg.dispatch_event('#in0', 'input'); pg.wait_for_timeout(400)
    ies = {x['nume'] or x['eticheta']: x['valoare'] for x in pg.evaluate('ExcelCalc.model().iesiri()')}
    verifica(r, f'Cantitatea 10 → 20: total = {ies.get("TotalPlata")} (așteptat 8.228)', ies.get('TotalPlata') == 8228)
    r['capturi'].append(('După schimbarea cantității', jpg(pg, clip={'x': 0, 'y': 0, 'width': 1200, 'height': 640})))
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()


@scenariu('Formulă scrisă în cuvinte', 'Asistentul transformă „Total EUR = Total de plata / 4,97” într-o formulă Excel, alege celula și arată rezultatul.')
def s_formula(r, b):
    ctx, pg = pagina(b, viewport={'width': 1200, 'height': 900})
    pg.click('#exemplu'); pg.wait_for_timeout(500)
    pg.evaluate("document.getElementById('detFormule').open = true")
    pg.fill('#axText', 'Total EUR = Total de plata / 4,97'); pg.click('#axBtn'); pg.wait_for_timeout(500)
    txt = pg.inner_text('#axRez')
    verifica(r, 'Rezultat propus 1.046,8813 (5.203 / 4,97)', '1.046,88' in txt)
    r['capturi'].append(('Propunerea asistentului', jpg(pg, '#axCalc')))
    pg.locator('#axRez button', has_text='Aplică').first.click(); pg.wait_for_timeout(500)
    f = [x for x in pg.evaluate('ExcelCalc.model().formuleCurente()') if '4.97' in str(x.get('formula'))]
    verifica(r, f'Formula a intrat în fișier: {f[0]["formula"] if f else "lipsă"}', bool(f))
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()


@scenariu('Formule refolosite', 'Formulele facturii exemplu ajung într-un fișier nou și într-un alt fișier deschis, iar un fișier nou se scrie pe linii, fără AI.')
def s_refolosite(r, b):
    ctx, pg = pagina(b, viewport={'width': 1200, 'height': 900})
    d = tempfile.mkdtemp(); f = os.path.join(d, 'oferta.xlsx'); wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Oferta'
    for i, x in enumerate([('Subtotal', 1000), ('Avans', 50), ('Dublu', '=B1*2')], 1): ws.cell(i, 1, x[0]); ws.cell(i, 2, x[1])
    wb.save(f)
    val = lambda: {x['nume'] or x['eticheta']: x['valoare'] for x in pg.evaluate('ExcelCalc.model().formuleCurente()')}
    pg.click('#exemplu'); pg.wait_for_timeout(500); vechi = val()
    pg.evaluate("document.getElementById('detFormule').open = true")
    verifica(r, 'Cu un singur fișier deschis, spune cum adaugi altul', pg.is_visible('#refUnul') and not pg.is_visible('#refIn'))
    with pg.expect_download() as x: pg.click('#refLista')
    p = os.path.join(d, 'lista.xlsx'); x.value.save_as(p); L = [[c.value for c in q] for q in openpyxl.load_workbook(p).active.iter_rows()]
    verifica(r, f'Lista exportată are {len(L) - 1} formule, scrise și cu etichete', len(L) - 1 == len(vechi) and any('[' in str(q[4]) for q in L[1:]))
    r['capturi'].append(('Refolosirea formulelor', jpg(pg, '#refFormule')))
    pg.click('#refNou'); pg.wait_for_timeout(700); nou = val()
    verifica(r, f'Fișierul nou are aceleași rezultate (total {nou.get("TotalPlata")})', nou.get('TotalPlata') == vechi['TotalPlata'] == 5203 and sorted(map(str, nou.values())) == sorted(map(str, vechi.values())) and pg.evaluate('ExcelCalc.numeFisier()') == 'factura-exemplu-formule.xlsx')
    with pg.expect_download() as x: pg.click('#descarca')
    p = os.path.join(d, 'nou.xlsx'); x.value.save_as(p); q = openpyxl.load_workbook(p).active
    verifica(r, 'Fișierul nou descărcat conține formule, nu doar cifre', sum(str(c.value).startswith('=') for z in q.iter_rows() for c in z) == len(vechi))
    incarca(pg, [f]); pg.evaluate('ExcelCalc.activeaza(0)'); pg.wait_for_timeout(200); pg.evaluate("document.getElementById('detFormule').open = true")
    pg.locator('#tFormule tr', has_text='TVA').locator('input[data-al]').first.check(); pg.fill('#cauta', 'zzz'); pg.fill('#cauta', '')
    verifica(r, 'Bifa rămâne după căutare', pg.locator('#tFormule input:checked').count() == 1)
    pg.select_option('#refTinta', label='oferta.xlsx'); pg.click('#refAdauga'); pg.wait_for_timeout(600)
    msg = pg.inner_text('#msg'); of = val()
    verifica(r, f'În oferta.xlsx, TVA se leagă de subtotalul ei: {of.get("TVA")} (așteptat 210)', pg.evaluate('ExcelCalc.numeFisier()') == 'oferta.xlsx' and 210 in of.values() and of.get('Dublu') == 2000)
    verifica(r, f'Spune ce intrare a copiat: „{msg}”', 'Subtotal' in msg and 'de verificat' in msg)
    pg.evaluate("location.hash = 'ai'"); pg.wait_for_timeout(300)
    pg.select_option('#furnizor', 'sabloane'); pg.fill('#cerere', 'Ore = 40\nTotal = Ore * Tarif'); pg.click('#genereaza'); pg.wait_for_timeout(500)
    verifica(r, 'Un nume necunoscut e anunțat', 'Tarif' in pg.inner_text('#stareGen') and pg.is_visible('#v-ai'))
    r['capturi'].append(('Asistent AI', jpg(pg, '#v-ai .card')))
    pg.click('#exLinii'); pg.click('#genereaza'); pg.wait_for_timeout(600)
    verifica(r, f'Fișier nou din linii: total {val().get("Total")} (așteptat 900)', pg.is_visible('#v-calcul') and val().get('Total') == 900)
    pg.evaluate("location.hash = 'ai'"); pg.wait_for_timeout(300); pg.check('#cuFormule'); pg.fill('#cerere', 'Rest = Total - 100'); pg.click('#genereaza'); pg.wait_for_timeout(600)
    verifica(r, f'Pornind de la fișierul deschis: rest {val().get("Rest")} (așteptat 800)', val().get('Rest') == 800)
    # ce primeste AI-ul: etichete si formule, fara valorile din celule
    pg.evaluate("ExcelCalc.activeaza(0); location.hash = 'ai'"); pg.wait_for_timeout(300)
    trimis = []
    def raspuns(route):
        trimis.append(route.request.post_data or ''); route.fulfill(status=200, headers={'access-control-allow-origin': '*'}, content_type='application/json', body=json.dumps({'content': [{'type': 'text', 'text': json.dumps({'titlu': 'x', 'foi': [{'nume': 'A', 'celule': [['A1', 'a'], ['B1', 2], ['A2', 'b'], ['B2', '=B1*3']]}]})}]}))
    pg.route('https://api.anthropic.com/v1/messages', raspuns)
    pg.select_option('#furnizor', 'anthropic'); pg.fill('#cheie', 'test'); pg.check('#cuFormule'); pg.fill('#cerere', 'Adaugă o reducere'); pg.click('#genereaza'); pg.wait_for_timeout(900)
    m = json.loads(trimis[0])['messages'][0]['content'] if trimis else ''
    verifica(r, 'AI-ul primește formulele cu etichete, fără valorile din celule', '[Subtotal' in m and 'Adaugă o reducere' in m and not any(v in m for v in ('5203', '4300', '1200')))
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()


@scenariu('Notițe și probleme', 'Click dreapta pe un loc, scrii ce ai observat, captura se atașează, notița rămâne după reîncărcare și se descarcă raportul.')
def s_notite(r, b):
    ctx, pg = pagina(b, viewport={'width': 1200, 'height': 900})
    pg.click('#exemplu'); pg.wait_for_timeout(500)
    lipsa = []
    for v in ['acasa', 'calcul', 'rapoarte', 'fisiere', 'ai', 'ghid', 'despre']:
        pg.evaluate(f"location.hash='{v}'"); pg.wait_for_timeout(200)
        t = pg.locator(f'#v-{v} h2:visible, #v-{v} h1:visible').first; t.scroll_into_view_if_needed(); pg.wait_for_timeout(150); t.click(button='right')
        if not pg.is_visible('#ntMeniu'): lipsa.append(v)
        pg.keyboard.press('Escape')
    verifica(r, 'Click dreapta deschide meniul pe fiecare pagină' + (f'; lipsă: {lipsa}' if lipsa else ''), not lipsa)
    pg.evaluate("location.hash='ai'"); pg.wait_for_timeout(200); pg.select_option('#furnizor', 'anthropic'); pg.fill('#cheie', 'sk-secret-123')
    pg.evaluate("setTimeout(() => { throw new Error('eroare de proba') }, 0)"); pg.wait_for_timeout(100); pg.erori.clear()
    pg.locator('#v-ai h2').last.click(button='right'); pg.click('[data-m=problema]'); pg.wait_for_selector('#ntImg:visible', timeout=8000)
    r['capturi'].append(('Formularul', jpg(pg)))
    pg.click('#ntSalveaza'); verifica(r, 'Fără text nu se salvează', pg.is_visible('#ntForm'))
    pg.fill('#ntText', 'Nu merge <b>AI</b>'); pg.click('#ntSalveaza'); pg.wait_for_timeout(300)
    pg.evaluate("location.hash='calcul'"); pg.wait_for_timeout(300)
    pg.locator('#iesiri .rez', has_text='TVA').first.click(button='right'); pg.click('[data-m=notita]'); pg.wait_for_selector('#ntImg:visible', timeout=8000)
    ascuns = pg.get_attribute('#ntImg', 'src'); pg.uncheck('#ntAsc'); pg.wait_for_timeout(900); arata = pg.get_attribute('#ntImg', 'src')
    pix = pg.evaluate("""async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let k = 0; k < d.length; k += 4004) s.add(d[k] + ',' + d[k + 1] + ',' + d[k + 2]); return [i.width, i.height, s.size]; }""", ascuns)
    verifica(r, f'Captura are {pix[0]} × {pix[1]} px și conținut', pix[0] == 1200 and pix[1] == 900 and pix[2] > 20)
    verifica(r, 'Cifrele se ascund sau se arată, după bifă', ascuns != arata)
    r['capturi'].append(('Captura cu cifrele ascunse', ascuns.split(',')[1])); pg.check('#ntAsc'); pg.wait_for_timeout(900)
    pg.fill('#ntText', 'De verificat cu contabila'); pg.click('#ntSalveaza'); pg.wait_for_timeout(400)
    verifica(r, 'Semnul apare lângă loc', pg.locator('.nt-pin:visible').count() == 1); r['capturi'].append(('Semnul din pagină', jpg(pg)))
    pg.reload(); pg.wait_for_timeout(900)
    verifica(r, 'După reîncărcare sunt 2 notițe, iar cea din factură nu apare fără fișierul ei', pg.evaluate('Notite.lista().length') == 2 and pg.locator('.nt-pin:visible').count() == 0)
    pg.click('#exemplu') if pg.is_visible('#exemplu') else pg.evaluate("document.getElementById('exemplu').click()"); pg.wait_for_timeout(600)
    pg.click('#ntBtn'); pg.click('[data-m=lista]'); r['capturi'].append(('Lista', jpg(pg)))
    pg.locator('.nt-n', has_text='contabila').locator('[data-l=mergi]').click(); pg.wait_for_timeout(500)
    verifica(r, '„Mergi la loc” găsește rezultatul', pg.locator('.nt-aici', has_text='TVA').count() == 1)
    pg.click('#ntBtn'); pg.click('[data-m=lista]')
    with pg.expect_download() as x: pg.click('[data-l=raport]')
    p = os.path.join(tempfile.mkdtemp(), 'r.html'); x.value.save_as(p); h = open(p, encoding='utf-8').read(); j = json.loads(h.split('id="date">')[1].split('</script>')[0])
    verifica(r, 'Raportul are textul, eroarea, versiunea și 2 capturi', len(j) == 2 and 'eroare de proba' in h and j[0]['tehnic']['versiune'] in h and h.count('data:image/jpeg') == 2 and '&lt;b&gt;AI&lt;/b&gt;' in h)
    verifica(r, 'Cheia API nu apare în raport, nici suma ascunsă în captură', 'sk-secret' not in h and '903' not in j[0]['loc']['eticheta'] and 'TVA' in j[0]['loc']['eticheta'])
    u = pg.locator('.nt-n a[href*="github.com"]').first.get_attribute('href')
    verifica(r, 'Raportarea GitHub are textul și versiunea, fără numele fișierului sau captură', 'Nu%20merge' in u and 'factura' not in u and 'data%3Aimage' not in u and pg.locator('.nt-n a[href*="github.com"]').count() == 1)
    pg.locator('.nt-n', has_text='contabila').locator('[data-l=stare]').click(); pg.wait_for_timeout(200)
    b1 = pg.locator('.nt-n', has_text='Nu merge').locator('[data-l=sterge]'); b1.click(); b1.click(); pg.wait_for_timeout(300)
    verifica(r, 'Rezolvată și ștearsă', [n['stare'] for n in pg.evaluate('Notite.lista()')] == ['rezolvata']); pg.click('[data-l=inchide]')
    verifica(r, 'Fără erori în pagină', not pg.erori); ctx.close()
    ctx, pg = pagina(b, viewport={'width': 390, 'height': 780}, is_mobile=True, has_touch=True)
    pg.tap('#ntBtn'); pg.tap('[data-m=problema]'); pg.locator('.meniu a').first.tap(); pg.wait_for_selector('#ntImg:visible', timeout=8000)
    verifica(r, 'Pe telefon: butonul, apoi locul; linkul apăsat nu se deschide', pg.is_visible('#ntForm') and pg.is_visible('#v-acasa'))
    r['capturi'].append(('Pe telefon', jpg(pg))); verifica(r, 'Fără erori pe telefon', not pg.erori); ctx.close()
    # varianta din Claude, cu un cont simulat: captura ramane atasata si dupa ce notita e rezolvata
    ctx = b.new_context(viewport={'width': 1200, 'height': 860}); ctx.add_init_script("""window.B = {}; window.X = []; let u = 0;
      const col = p => ({ doc: i => ({ set: async d => { B[p + '/' + i] = structuredClone(d); }, delete: async () => { delete B[p + '/' + i]; } }), orderBy: () => ({ limit: () => ({ get: async () => ({ docs: [] }) }) }) });
      const S = { db: { doc: p => ({ collection: n => col(p + '/' + n) }) }, assets: { upload: async () => ({ id: 'a' + ++u }), delete: async i => { X.push(i); } }, user: { id: async () => 'u' } };
      window.claude = { use: async n => S[n] || null }; localStorage.setItem('excelcalc.limba', 'ro');""")
    pg = ctx.new_page(); pg.goto('file://' + os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dist-claude', 'index.html')); pg.wait_for_timeout(1200)
    cont = lambda: pg.evaluate("Object.entries(B).filter(([k]) => k.includes('/notite/')).map(([, v]) => [v.asset, v.stare])")
    pg.locator('#gol h1').click(button='right'); pg.click('[data-m=problema]'); pg.wait_for_selector('#ntImg:visible', timeout=8000); pg.fill('#ntText', 'x'); pg.click('#ntSalveaza'); pg.wait_for_timeout(400)
    pg.click('#ntBtn'); pg.click('[data-m=lista]'); pg.click('[data-l=stare]'); pg.wait_for_timeout(200)
    verifica(r, 'În contul Claude, notița rezolvată își păstrează captura', cont() == [['a1', 'rezolvata']] and pg.evaluate('X') == [])
    pg.click('[data-l=sterge]'); pg.click('[data-l=sterge]'); pg.wait_for_timeout(200); verifica(r, 'Ștergerea scoate și captura din cont', cont() == [] and pg.evaluate('X') == ['a1']); ctx.close()


def s_multe(n_fis, fisiere, b):
    @scenariu(f'{n_fis} fișiere × 1.000 de rânduri, cu logica de calcul încărcată din Excel',
              f'Se încarcă {n_fis} fișiere deodată, apoi regulile din reguli-exemplu.xlsx (lună, tip, TVA, total cu TVA, pondere din total, filtru, grupare pe lună și tip). Sumele din raport se compară cu un calcul făcut separat, direct din fișierele Excel.')
    def run(r, b):
        ctx, pg = pagina(b, viewport={'width': 1280, 'height': 860})
        r['timp']['încărcare'] = incarca(pg, fisiere)
        r['capturi'].append(('Fișierele deschise', jpg(pg, clip={'x': 0, 'y': 0, 'width': 1280, 'height': 160})))
        r['timp']['raport combinat'] = raport_combinat(pg)
        compara(r, pg, asteptat(fisiere))
        r['capturi'].append(('Raportul combinat', jpg(pg, '#rRaportCard')))
        if n_fis <= 30:
            t = time.time()
            with pg.expect_download(timeout=900000) as d:
                pg.click('#rFiecare')
            p = os.path.join(tempfile.mkdtemp(), d.value.suggested_filename); d.value.save_as(p)
            r['timp']['un raport pe fiecare fișier'] = time.time() - t
            foi = openpyxl.load_workbook(p, read_only=True).sheetnames
            verifica(r, f'„Un raport pentru fiecare fișier”: {len(foi)} foi (Sumar, Reguli și câte una pentru fiecare din cele {n_fis} fișiere)', len(foi) == n_fis + 2 and 'Sumar' in foi and 'Reguli' in foi)
        verifica(r, 'Fără erori în pagină', not pg.erori)
        ctx.close()
    run(b)


@scenariu('Modele gata făcute, fără AI', 'Fiecare model gata făcut din Asistent AI se deschide, se calculează fără erori de formulă, iar câteva rezultate se compară cu valori calculate de mână.')
def s_sabloane(r, b):
    ctx, pg = pagina(b, viewport={'width': 1200, 'height': 860})
    pg.evaluate("location.hash='ai'"); pg.wait_for_timeout(1200)
    ids = pg.evaluate("Sabloane.lista().map(x => x.id)")
    rele = []
    for i in ids:
        pg.evaluate("location.hash='ai'"); pg.wait_for_timeout(150)
        pg.click(f'#sugestii button[data-s="{i}"]'); pg.wait_for_timeout(500)
        err = pg.evaluate("ExcelCalc.model().formuleCurente().filter(f => f.eroare).length")
        if err: rele.append(f'{i}: {err} erori')
    verifica(r, f'{len(ids)} modele gata făcute, toate fără erori de formulă' + (f' ({"; ".join(rele)})' if rele else ''), not rele and len(ids) >= 10)
    def gen(q):
        pg.evaluate("location.hash='ai'"); pg.wait_for_timeout(150); pg.fill('#cerere', q); pg.click('#genereaza'); pg.wait_for_timeout(700)
        return {x['nume'] or x['eticheta']: x['valoare'] for x in pg.evaluate('ExcelCalc.model().iesiri()')}
    o = gen('salariu net din brut 10000')
    verifica(r, f'Salariu brut 10.000: net {o.get("Net")} (de mână: 10.000 − 2.500 CAS − 1.000 CASS − 650 impozit = 5.850)', o.get('Net') == 5850)
    o = gen('credit 100000 lei, dobândă 7%, 60 de luni')
    verifica(r, f'Credit 100.000, 7%, 60 de luni: rata {o.get("Rata")} (formula anuității: 1.980,12)', abs((o.get('Rata') or 0) - 1980.12) < 0.01)
    o = gen('balanță de verificare pentru conturile 401, 411, 5121, 707 și 4427')
    verifica(r, f'Balanța pe 5 conturi alese: „{o.get("Verificare")}”', o.get('Verificare') == 'Echilibrată')
    r['capturi'].append(('Model gata făcut deschis', jpg(pg, clip={'x': 0, 'y': 0, 'width': 1200, 'height': 640})))
    pg.evaluate("location.hash='ai'"); pg.wait_for_timeout(300)
    r['capturi'].append(('Asistent AI: modele gata făcute și AI gratuit', jpg(pg, clip={'x': 0, 'y': 0, 'width': 1200, 'height': 760})))
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()


@scenariu('Un fișier are altă denumire de coloană', 'Într-unul din fișiere coloana „Valoare” se numește „Suma”. Aplicația trebuie să avertizeze, nu să dea sume mai mici fără să spună.')
def s_lipsa(r, b, fisiere):
    d = tempfile.mkdtemp(); alt = os.path.join(d, 'jurnal-cu-alt-nume.xlsx')
    wb = openpyxl.load_workbook(fisiere[0]); wb.active['E1'] = 'Suma'; wb.save(alt)
    ctx, pg = pagina(b, viewport={'width': 1280, 'height': 860})
    incarca(pg, fisiere[1:5] + [alt])
    raport_combinat(pg)
    info = pg.inner_text('#rInfo'); rap = pg.inner_text('#rRaport')
    verifica(r, 'Avertisment înainte de raport: „Coloana „Valoare” lipsește din 1 fișier”', 'Valoare” lipsește din 1 fișier' in info)
    verifica(r, 'Avertismentul apare și în raport, la „Verificări automate”', 'lipsește din 1 fișier' in rap)
    r['capturi'].append(('Avertismentul', jpg(pg, '#rInfo')))
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()


@scenariu('Sume scrise românește', 'Un CSV și un tabel cu „1.234,56” și „100,50”, plus o intrare tastată cu punct și virgulă: totalurile trebuie să fie corecte, iar ce nu se poate citi trebuie spus.')
def s_romaneste(r, b):
    d = tempfile.mkdtemp(); csv = os.path.join(d, 'jurnal.csv'); tab = os.path.join(d, 'text.xlsx'); calc = os.path.join(d, 'calc.xlsx')
    open(csv, 'w', encoding='utf-8').write('Cont;Valoare\n401;1.234,56\n401;100,50\n707;-1.000,06\n')
    wb = openpyxl.Workbook(); ws = wb.active
    for x in (['Cont', 'Valoare', 'Valoare'], ['a', '1.234,56', 1], ['a', 100, 2], ['a', '1.234', 3]): ws.append(x)
    wb.save(tab)
    wb = openpyxl.Workbook(); ws = wb.active; ws.append(['Preț', 4.975]); ws.append(['Total', '=B1*2']); wb.save(calc)
    ctx, pg = pagina(b, viewport={'width': 1280, 'height': 860})
    raport = '''() => { const g = document.getElementById.bind(document), s = (id, v) => { g(id).value = v; g(id).dispatchEvent(new Event('change', { bubbles: true })); };
      s('rG1', 'Cont'); if (!document.querySelector('#rAg .ag')) g('rAgAdd').click(); const c = document.querySelector('#rAg select[data-k=coloana]'); c.value = 'Valoare'; c.dispatchEvent(new Event('change', { bubbles: true })); g('rGen').click(); }'''
    def total():
        return pg.evaluate('Rapoarte.ultim().out.linii.at(-1).celule.at(-1)')
    incarca(pg, [csv]); pg.evaluate("location.hash = 'rapoarte'"); pg.wait_for_timeout(300); pg.evaluate(raport); pg.wait_for_timeout(700)
    t = total(); verifica(r, f'CSV: 1.234,56 + 100,50 - 1.000,06 = 335,00; aplicația: {nr(t)}', abs(t - 335) < 0.001)
    incarca(pg, [tab]); pg.evaluate("location.hash = 'rapoarte'"); pg.wait_for_timeout(300); pg.evaluate(raport); pg.wait_for_timeout(700)
    t = total(); rap = pg.inner_text('#rRaport')
    verifica(r, f'Excel cu sume scrise ca text: total {nr(t)} (1.234,56 + 100)', abs(t - 1334.56) < 0.001)
    verifica(r, 'Valoarea ambiguă „1.234” e anunțată în raport, nu ignorată pe tăcute', '1 valoare nu a intrat în total' in rap)
    verifica(r, 'Coloana cu nume repetat apare separat, ca „Valoare (2)”', 'Valoare (2)' in pg.inner_text('#rG1'))
    r['capturi'].append(('Verificările din raport', jpg(pg, '#rRaport')))
    incarca(pg, [calc]); pg.evaluate("location.hash = 'calcul'"); pg.wait_for_timeout(300)
    rez = lambda: pg.evaluate('window.ExcelCalc.model().iesiri()[0].valoare')
    verifica(r, 'Un curs din Excel (4,975) apare cu virgulă', pg.input_value('#intrari input') == '4,975')
    pg.fill('#intrari input', '4,976'); verifica(r, 'Cursul modificat în 4,976 rămâne cu zecimale', abs(rez() - 9.952) < 1e-9)
    pg.click('#reset'); verifica(r, 'Resetarea pune la loc 4,975, nu 4975', abs(rez() - 9.95) < 1e-9)
    pg.fill('#intrari input', '1.234,56'); pg.wait_for_timeout(200)
    v = pg.evaluate('window.ExcelCalc.model().iesiri()[0].valoare'); verifica(r, f'Intrare tastată „1.234,56”: rezultatul e {nr(v)}', abs(v - 2469.12) < 0.001)
    pg.fill('#intrari input', '1.234'); verifica(r, 'La „1.234” aplicația spune cum l-a citit', 'ca 1234' in pg.inner_text('#msg') and abs(rez() - 2468) < 1e-9)
    pg.fill('#intrari input', 'abc'); verifica(r, 'La un text, apare mesaj și rămâne valoarea dinainte', 'nu e un număr' in pg.inner_text('#msg') and abs(pg.evaluate('window.ExcelCalc.model().iesiri()[0].valoare') - 2468) < 1e-9)
    pg.click('[data-limba=en]'); pg.wait_for_timeout(300); pg.fill('#intrari input', '4.975'); verifica(r, 'În engleză, 4.975 e cu zecimale', abs(rez() - 9.95) < 1e-9)
    pg.click('[data-limba=ro]'); pg.wait_for_timeout(300); verifica(r, 'La schimbarea limbii, caseta arată 4,975', pg.input_value('#intrari input') == '4,975')
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()


@scenariu('Pagina Acasă', 'Se deschide prima, explică aplicația și are câte un buton care deschide fiecare secțiune. Butoanele pentru Android apar doar unde au sens.')
def s_acasa(r, b):
    ctx, pg = pagina(b, viewport={'width': 1280, 'height': 860})
    verifica(r, 'Aplicația pornește pe Acasă', pg.is_visible('#v-acasa') and pg.is_visible('#gol'))
    r['capturi'].append(('Legenda', jpg(pg, '#v-acasa')))
    gresite, texte = [], {}
    for v in ['calcul', 'rapoarte', 'fisiere', 'ai', 'ghid', 'descarcari', 'despre']:
        pg.click('.logo'); pg.wait_for_timeout(150)
        if not pg.is_visible('#v-acasa'): gresite.append('logo după ' + v)
        texte['acasa'] = pg.inner_text('body')
        pg.click(f'.meniu a[href="#{v}"]'); pg.wait_for_timeout(200); texte[v] = pg.inner_text('body')
        ce = {'calcul': '#calculGol', 'descarcari': '#descarcari'}.get(v, f'#v-{v}')
        if pg.is_visible('#v-acasa') or pg.is_visible('#gol') or not pg.is_visible(ce): gresite.append(v)
    verifica(r, 'Logo-ul duce pe Acasă și fiecare buton deschide pagina lui' + (f'; greșite: {gresite}' if gresite else ''), not gresite)
    verifica(r, 'Acasă, Calcul și Despre au conținut diferit', len({texte['acasa'], texte['calcul'], texte['despre']}) == 3)
    verifica(r, 'La Despre sunt descărcarea APK-ului și linkul pentru iPhone', pg.is_visible('#apkDescarca') and pg.is_visible('#descarcari a[href="https://vikthor-ash.github.io/excelcalc/"]') and not pg.is_visible('#apkDeschide'))
    verifica(r, 'La Despre e linkul către politica de confidențialitate', pg.locator('#bineDeStiut a[href$="/confidentialitate.html"]').count() == 1)
    nv = len(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/versiuni.json'), encoding='utf-8')))
    verifica(r, f'Istoricul de la Despre are toate cele {nv} versiuni', pg.locator('#istoricVersiuni .v').count() == nv)
    pg.click('.logo'); pg.wait_for_timeout(150); pg.evaluate('scrollTo(0, 2000)'); pg.click('.meniu [data-sari=p-semne]', force=True); pg.wait_for_timeout(900)
    verifica(r, 'Meniul duce la legenda semnelor', pg.evaluate("document.getElementById('p-semne').getBoundingClientRect().top") < 500)
    pg.click('#p-ghid summary'); verifica(r, 'Descrierea unei pagini se deschide', pg.is_visible('#p-ghid dl'))
    pg.evaluate("document.querySelector('.logo').click()"); pg.wait_for_timeout(200); verifica(r, 'Logo-ul duce sus și când ești deja pe Acasă', pg.evaluate('scrollY') == 0)
    f = os.path.join(tempfile.mkdtemp(), 'a.xlsx'); wb = openpyxl.Workbook(); wb.active['A1'] = 5; wb.active['A2'] = '=A1*2'; wb.save(f)
    incarca(pg, [f]); verifica(r, 'Un fișier încărcat din Acasă deschide Calcul', pg.is_visible('#v-calcul'))
    verifica(r, 'Fără erori în pagină', not pg.erori); ctx.close()
    ctx, pg = pagina(b, viewport={'width': 390, 'height': 780}, user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/140 Mobile')
    pg.evaluate("location.hash = 'descarcari'"); pg.wait_for_timeout(300)
    verifica(r, 'Pe un telefon Android apare și „Deschide aplicația”', pg.is_visible('#apkDeschide'))
    r['capturi'].append(('Pe telefon', jpg(pg, '#descarcari'))); ctx.close()


@scenariu('Raport HTML și imagine, generate din pagină', 'Butoanele „Raport HTML” și „Imagine (PNG)” din Rapoarte: raportul descărcat trebuie să conțină verificările, graficul, rezultatul și detaliile pe fișiere.')
def s_html(r, b, fisiere):
    ctx, pg = pagina(b, viewport={'width': 1280, 'height': 860})
    incarca(pg, fisiere[:12]); raport_combinat(pg)
    d = tempfile.mkdtemp()
    with pg.expect_download() as x:
        pg.click('#rHtml')
    ph = os.path.join(d, 'raport.html'); x.value.save_as(ph)
    with pg.expect_download() as x:
        pg.click('#rPng')
    pp = os.path.join(d, 'raport.png'); x.value.save_as(pp)
    h = open(ph, encoding='utf-8').read()
    verifica(r, 'Raportul HTML are verificările automate, cu totalul de control identic', 'Verificări automate' in h and '(identice)' in h)
    verifica(r, 'Raportul HTML are graficul (imagine SVG), tabelul cu subtotaluri și secțiunea „Pe fișiere” cu cele 12 fișiere', '<svg' in h and 'Subtotal' in h and 'Pe fișiere' in h and h.count('jurnal-0') >= 12)
    verifica(r, f'Imaginea PNG are {os.path.getsize(pp) // 1024} KB', open(pp, 'rb').read(8) == b'\x89PNG\r\n\x1a\n' and os.path.getsize(pp) > 20000)
    v = b.new_page(viewport={'width': 1100, 'height': 900}); v.goto('file://' + ph); v.wait_for_timeout(400)
    r['capturi'].append(('Raportul HTML descărcat (începutul)', jpg(v, clip={'x': 0, 'y': 0, 'width': 1100, 'height': 900}))); v.close()
    v = b.new_page(viewport={'width': 1000, 'height': 700}); v.goto('file://' + pp); v.wait_for_timeout(300)
    r['capturi'].append(('Imaginea PNG descărcată', jpg(v))); v.close()
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()


@scenariu('Interfața în engleză', 'Comutatorul RO / EN: nu trebuie să rămână text românesc în interfață, iar exemplele și raportul trebuie să fie în engleză.')
def s_en(r, b):
    ctx, pg = pagina(b, 'en', viewport={'width': 1280, 'height': 860})
    RAMAS = r'''() => { const out = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => { const p = n.parentElement;
      if (!p || p.closest('[translate="no"],script,style,textarea,svg,code')) return 2; const q = p.getBoundingClientRect(); if (p.closest('[hidden]') || !(q.width || q.height)) return 2; return 1; } });
      let n; while ((n = w.nextNode())) { const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (/[ăâîșțĂÂÎȘȚ]|\b(și|sau|din|pentru|fișier|apasă|rânduri)\b/i.test(t)) out.add(t); } return [...out]; }'''
    ramas = set()
    for h in ['acasa', 'calcul', 'rapoarte', 'fisiere', 'ai', 'ghid', 'despre']:
        pg.evaluate(f"location.hash='{h}'"); pg.wait_for_timeout(300); ramas |= set(pg.evaluate(RAMAS))
    pg.evaluate("location.hash='ghid'"); pg.wait_for_timeout(200)
    pg.click('#caz-combina [data-try]'); pg.wait_for_timeout(700); pg.click('#rGen'); pg.wait_for_timeout(800)
    ramas |= set(pg.evaluate(RAMAS))
    verifica(r, 'Titlurile din raport și de la Calcul sunt în engleză', 'Automatic checks' in pg.inner_text('#rRaport'))
    pg.evaluate("document.getElementById('exemplu').click()"); pg.wait_for_timeout(900)
    verifica(r, 'Numele foilor de la Calcul au „Sheet”', pg.inner_text('#intrari .foaie').startswith('Sheet ')); pg.evaluate("location.hash='rapoarte'"); pg.wait_for_timeout(300)
    verifica(r, 'Niciun text românesc rămas' + (f': {sorted(ramas)[:4]}' if ramas else ''), not ramas)
    rap = pg.inner_text('#rRaport')
    verifica(r, 'Raportul exemplu e în engleză („Revenue and expenses by month”, cifre 34,028)', 'Revenue and expenses by month' in rap and '34,028' in rap)
    r['capturi'].append(('Raport în engleză', jpg(pg, '#rRaportCard')))
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()


@scenariu('Pe telefon', 'Ecran de telefon (390 × 780): totul încape pe lățime, fără derulare laterală.')
def s_telefon(r, b):
    ctx, pg = pagina(b, viewport={'width': 390, 'height': 780}, device_scale_factor=2, is_mobile=True, has_touch=True)
    late = []
    for h in ['calcul', 'rapoarte', 'fisiere', 'ghid']:
        if h == 'calcul':
            pg.click('#exemplu'); pg.wait_for_timeout(400)
        pg.evaluate(f"location.hash='{h}'"); pg.wait_for_timeout(300)
        if pg.evaluate('document.documentElement.scrollWidth > innerWidth + 1'):
            late.append(h)
    pg.evaluate("location.hash='calcul'; scrollTo(0,0)"); pg.wait_for_timeout(300)
    verifica(r, 'Nicio pagină mai lată decât ecranul' + (f': {late}' if late else ''), not late)
    r['capturi'].append(('Telefon', jpg(pg)))
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()


@scenariu('Fără internet (aplicația instalată)', 'Site-ul se deschide o dată cu internet, apoi internetul se oprește și pagina se reîncarcă.')
def s_offline(r, b):
    class Liniste(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Liniste, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_address[1]}/'
    try:
        ctx = b.new_context(viewport={'width': 1200, 'height': 700})
        ctx.add_init_script("localStorage.setItem('excelcalc.limba','ro')")
        pg = ctx.new_page(); pg.goto(url)
        pg.wait_for_function('navigator.serviceWorker && navigator.serviceWorker.controller', timeout=60000)
        pg.wait_for_timeout(1500)
        ctx.set_offline(True)
        pg.reload(); pg.wait_for_timeout(1200)
        verifica(r, 'Pagina se deschide fără internet', pg.locator('#exemplu').count() == 1)
        pg.click('#exemplu'); pg.wait_for_timeout(500)
        verifica(r, 'Calculul merge fără internet (total 5.203)', any(x['valoare'] == 5203 for x in pg.evaluate('ExcelCalc.model().iesiri()')))
        r['capturi'].append(('Fără internet', jpg(pg, clip={'x': 0, 'y': 0, 'width': 1200, 'height': 560})))
        ctx.close()
    finally:
        srv.shutdown()


# ---------------------------------------------------------------- raportul HTML
def scrie_raport(info):
    ok = sum(r['ok'] for r in rezultate); n = len(rezultate)
    nv = sum(len(r['verificari']) for r in rezultate); okv = sum(o for r in rezultate for _, o in r['verificari'])
    esc = H.escape
    css = """:root{--sea:#2a0a40;--sky:#cfa8ff;--pink:#e94fd4;--ok:#1d8f4e;--ko:#d1335b}*{box-sizing:border-box}
body{margin:0;font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#2a0a40;background:#f6f2fb}
header{background:linear-gradient(135deg,#2a0a40,#4b1670);color:#fff;padding:34px 20px 28px}
.w{max-width:1100px;margin:0 auto;padding:0 20px}
header h1{margin:0 0 6px;font-weight:400;font-size:32px}header p{margin:0;color:#e6d6fb}
.sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:22px 0 0}
.sum div{background:rgba(255,255,255,.1);border-radius:14px;padding:12px 14px}.sum b{display:block;font-size:24px;color:#fff}.sum span{color:#e6d6fb;font-size:13px}
main{padding:26px 0 60px}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 1px 0 #e3d3f5}
th,td{text-align:left;padding:10px 14px;border-bottom:1px solid #efe6fa;vertical-align:top}th{background:#efe2fd;font-size:13px}
.st{font-weight:700;white-space:nowrap}.st.ok{color:var(--ok)}.st.ko{color:var(--ko)}
section{background:#fff;border-radius:18px;padding:20px 22px;margin-top:22px;border:1px solid #e3d3f5}
section h2{margin:0 0 4px;font-size:20px;display:flex;gap:10px;align-items:center}.tag{font-size:12px;border-radius:99px;padding:2px 10px;color:#fff}.tag.ok{background:var(--ok)}.tag.ko{background:var(--ko)}
.d{color:#5a3f73;margin:0 0 12px}ul.v{list-style:none;padding:0;margin:0 0 12px}ul.v li{padding:4px 0 4px 28px;position:relative}
ul.v li:before{content:"✓";position:absolute;left:4px;font-weight:700;color:var(--ok)}ul.v li.ko:before{content:"✗";color:var(--ko)}
.timp{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}.timp span{background:#f6effd;border-radius:8px;padding:3px 10px;font-size:13px}
.err{background:#fdeef3;border-left:4px solid var(--ko);padding:8px 12px;border-radius:8px;font-family:ui-monospace,monospace;font-size:12px;white-space:pre-wrap}
figure{margin:12px 0 0}figure img{max-width:100%;border-radius:10px;border:1px solid #e3d3f5;display:block}figure.tel img{max-width:300px}figcaption{font-size:13px;color:#8a6aa6;margin-top:4px}
.mediu{font-size:13px;color:#5a3f73;margin-top:22px}
@media (max-width:600px){header h1{font-size:25px}th,td{padding:8px}}"""
    rows = ''.join(f'<tr><td><a href="#s{i}">{esc(r["titlu"])}</a></td><td class="st {"ok" if r["ok"] else "ko"}">{"Trecut" if r["ok"] else "Picat"}</td>'
                   f'<td>{sum(o for _, o in r["verificari"])} / {len(r["verificari"])}</td><td>{r["durata"]:.1f} s</td></tr>' for i, r in enumerate(rezultate))
    sec = ''
    for i, r in enumerate(rezultate):
        sec += (f'<section id="s{i}"><h2>{esc(r["titlu"])} <span class="tag {"ok" if r["ok"] else "ko"}">{"Trecut" if r["ok"] else "Picat"}</span></h2><p class="d">{esc(r["descriere"])}</p>'
                + (('<div class="timp">' + ''.join(f'<span>{esc(k)}: <b>{v:.1f} s</b></span>' for k, v in r['timp'].items()) + '</div>') if r['timp'] else '')
                + '<ul class="v">' + ''.join(f'<li class="{"ok" if o else "ko"}">{esc(t)}</li>' for t, o in r['verificari']) + '</ul>'
                + (f'<div class="err">{esc(r["eroare"])}</div>' if r['eroare'] else '')
                + ''.join(f'<figure class="{"tel" if e == "Telefon" else ""}"><img src="data:image/jpeg;base64,{c}" alt="{esc(e)}" loading="lazy"><figcaption>{esc(e)}</figcaption></figure>' for e, c in r['capturi'])
                + '</section>')
    h = f"""<!DOCTYPE html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ExcelCalc · raport de teste {esc(info['versiune'])}</title><style>{css}</style></head><body>
<header><div class="w"><h1>ExcelCalc · raport de teste</h1><p>Versiunea {esc(info['versiune'])} · rulat la {esc(info['cand'])} · {esc(info['browser'])}</p>
<div class="sum"><div><b>{ok} / {n}</b><span>scenarii trecute</span></div><div><b>{okv} / {nv}</b><span>verificări trecute</span></div>
<div><b>{esc(info['volum'])}</b><span>cel mai mare volum testat</span></div><div><b>{info['durata']:.0f} s</b><span>durata totală</span></div></div></div></header>
<main class="w"><table><tr><th>Scenariu</th><th>Rezultat</th><th>Verificări</th><th>Durată</th></tr>{rows}</table>{sec}
<p class="mediu">Cum se verifică sumele: aceleași fișiere Excel sunt citite separat, în Python (openpyxl), iar totalurile pe lună și tip se calculează independent de aplicație, apoi se compară cu raportul ei.
Datele de test sunt generate la fiecare rulare (aceleași de fiecare dată). Rulat automat în Chrome, fără interfață vizibilă; timpii pe un telefon sau pe un calculator mai vechi vor fi mai mari.
Scriptul: <code>tools/test_raport.py</code>.</p></main></body></html>"""
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(h)
    return ok, n


@scenariu('Agentul din aplicație (Victor, asistentul virtual)', 'Butonul rotund din dreapta jos: răspunde despre fișierul deschis și face acțiuni în aplicație, fără AI (FR-401..FR-406).')
def s_agent(r, b):
    ctx, pg = pagina(b, viewport={'width': 1280, 'height': 860})
    pg.click('#agBtn'); pg.wait_for_timeout(300)
    def ask(q, w=1200):
        pg.fill('#agTxt', q); pg.click('#agGo'); pg.wait_for_timeout(w)
        return pg.query_selector_all('.ag-m.bot')[-1].inner_text()
    verifica(r, 'Se prezintă ca asistent virtual, nu ca Victor (SEC-401)', 'asistentul virtual' in pg.inner_text('#agMsgs'))
    ask('deschide factura exemplu'); verifica(r, '„deschide factura exemplu” deschide fișierul', 'factura-exemplu' in pg.evaluate('ExcelCalc.numeFisier()'))
    a = ask('cât e totalul de plată?'); verifica(r, f'„cât e totalul de plată?” → {a.splitlines()[0]}', '5.203' in a)
    a = ask('pune cantitate consultanta la 20'); verifica(r, '„pune cantitate consultanta la 20” → total 8.228', '8.228' in a)
    pg.query_selector_all('.ag-m.bot')[-1].query_selector('.ag-act button').click(); pg.wait_for_timeout(400)
    verifica(r, 'Butonul „Anulează” pune valoarea înapoi (total 5.203)', any(x['valoare'] == 5203 for x in pg.evaluate('ExcelCalc.model().iesiri()')))
    ask('fă un model de credit 100000 lei dobândă 7% 60 de luni', 1500); a = ask('cât e rata lunară?')
    verifica(r, f'Model de credit din cuvinte, apoi „cât e rata lunară?” → {a.splitlines()[0]}', '1.980,12' in a)
    pg.evaluate("location.hash='ghid'"); pg.wait_for_timeout(200); pg.click('#caz-raport [data-try]'); pg.wait_for_timeout(900)
    a = ask('generează raportul', 2500); verifica(r, '„generează raportul” → totaluri și verificări în regulă', 'Suma Valoare' in a and 'în regulă' in a)
    pg.evaluate("Ghid.deschide('noiembrie')"); pg.wait_for_timeout(700)
    a = ask('găsește Dedeman'); verifica(r, f'„găsește Dedeman” → {a.splitlines()[0]}', '2 rânduri' in a and '666' in a)
    a = ask('unde e convertorul?'); verifica(r, '„unde e convertorul?” găsește Convertorul de formate, cu buton „Arată”', 'Convertorul' in a and 'Arată' in a)
    ask('ține minte că clientul meu principal este Alfa SRL'); a = ask('cine e clientul meu principal?')
    verifica(r, f'„ține minte…”, apoi „cine e clientul meu principal?” → {a.splitlines()[0]}', 'Alfa SRL' in a)
    r['capturi'].append(('Agentul în aplicație', jpg(pg, clip={'x': 0, 'y': 0, 'width': 1280, 'height': 860})))
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()


@scenariu('Corector și sugestii (diacritice, greșeli, formule, prompturi)', 'Corectorul în câmpuri și în textele fișierului, sugestiile de funcții și etichete, fără ca textul să plece din pagină; apoi fără internet.')
def s_corector(r, b):
    class Liniste(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Liniste, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_address[1]}/'
    try:
        ctx = b.new_context(viewport={'width': 1280, 'height': 860})
        ctx.add_init_script("localStorage.setItem('excelcalc.limba','ro')")
        pg = ctx.new_page(); pg.erori = []; cereri = []
        pg.on('pageerror', lambda e: pg.erori.append(str(e)))
        ctx.on('request', lambda q: cereri.append((q.url, q.post_data or '')))
        pg.goto(url); pg.wait_for_function('navigator.serviceWorker && navigator.serviceWorker.controller', timeout=60000)
        pg.click('#agBtn'); pg.fill('#agTxt', 'Am primit plata si o sa trimit factura maine'); pg.focus('#agTxt'); pg.keyboard.type(' ')
        pg.wait_for_selector('.cr-chip:not([hidden])', timeout=30000); pg.click('.cr-chip'); pg.wait_for_selector('.cr-pop:not([hidden])')
        rand = pg.eval_on_selector_all('.cr-pop .cr-r', "rs => rs.map(r => [r.querySelector('.cr-w').textContent, r.querySelector('input').checked, [...r.querySelectorAll('option')].map(o => o.value)])")
        dupa = {w: (c, o) for w, c, o in rand}
        verifica(r, 'Câmp de text: „si” → „și” și „maine” → „mâine” bifate (sigure); „plata” are variante de ales, nebifate (FR-601, FR-602)',
                 dupa.get('si', (0,))[0] and dupa.get('maine', (0,))[0] and not dupa.get('plata', (1,))[0] and 'plată' in dupa.get('plata', (0, []))[1])
        pg.click('.cr-pop button.p'); pg.wait_for_timeout(200)
        verifica(r, 'Aplică schimbă doar ce e bifat, apoi „Anulează” pune textul înapoi (SEC-602)', pg.input_value('#agTxt').startswith('Am primit plata și o sa trimit factura mâine'))
        pg.click('.cr-chip'); pg.wait_for_timeout(200)
        verifica(r, '„Anulează” → textul inițial', pg.input_value('#agTxt').startswith('Am primit plata si o sa'))
        pg.fill('#agTxt', 'corectează: o sa trimit factura maine si gata'); pg.click('#agGo'); pg.wait_for_timeout(1500)
        a = pg.query_selector_all('.ag-m.bot')[-1].inner_text()
        verifica(r, f'Agentul: „corectează: …” → {a.splitlines()[1] if len(a.splitlines()) > 1 else a}', 'mâine și gata' in a)
        pg.click('#agX'); pg.evaluate("Ghid.deschide('factura')"); pg.wait_for_timeout(1200)
        pg.click('#crFisier'); pg.wait_for_selector('dialog.cr-dlg .cr-r', timeout=20000)
        lst = pg.eval_on_selector_all('dialog.cr-dlg .cr-r', "rs => rs.map(r => r.querySelector('.cr-w').textContent + '|' + r.querySelector('.cr-loc').textContent)")
        verifica(r, f'„Verifică textele din fișier” găsește {len(lst)} probleme, cu foaia și celula (ex. {lst[0]})', any(x.startswith('Pret|Factura!C1') for x in lst) and any(x.startswith('plata|Factura!A9') for x in lst))
        pg.evaluate("""() => { for (const r of document.querySelectorAll('dialog.cr-dlg .cr-r')) if (r.querySelector('.cr-w').textContent === 'plata') r.querySelector('input').checked = true; }""")
        r['capturi'].append(('Verifică textele din fișier', jpg(pg, 'dialog.cr-dlg')))
        pg.click('dialog.cr-dlg button.p'); pg.wait_for_timeout(1200)
        rez = pg.evaluate("ExcelCalc.model().iesiri().map(x => [x.eticheta, x.valoare])")
        verifica(r, f'După Aplică: {rez}. Etichetele sunt corectate, valorile la fel (AT-604)', ['Total de plată', 5203] in rez and ['Rest de plată', 3642.1] in rez)
        pg.evaluate("document.querySelector('dialog.cr-dlg').close()")
        pg.evaluate("document.getElementById('detFormule').open = true"); pg.click('#axText'); pg.keyboard.type('Total EUR = [Tot'); pg.wait_for_timeout(200)
        et = pg.eval_on_selector_all('.sg-pop .sg-i b', 'e => e.map(x => x.textContent)')
        pg.keyboard.press('Enter'); pg.keyboard.type(' / 4,97 + SU'); pg.wait_for_timeout(200)
        fn = pg.eval_on_selector_all('.sg-pop .sg-i b', 'e => e.map(x => x.textContent)')
        verifica(r, f'Sugestii: „[Tot” → {et[:2]}; „SU” → {fn[:3]} (AT-605)', '[Total de plată]' in et and {'SUM', 'SUMIF', 'SUMPRODUCT'} <= set(fn))
        verifica(r, f'Câmpul după alegere: {pg.input_value("#axText")}', pg.input_value('#axText').startswith('Total EUR = [Total de plată] / 4,97'))
        trimise = [u for u, d in cereri if any(w in (u + d) for w in ('maine', 'plata si', 'Pret'))]
        verifica(r, f'Niciun text verificat nu a plecat din pagină; s-au descărcat doar dicționarele ({sum("dict-" in u for u, _ in cereri)} fișiere) (AT-606, SEC-601)', not trimise)
        ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(1200)
        pg.click('#agBtn'); pg.fill('#agTxt', 'factura maine'); pg.focus('#agTxt'); pg.keyboard.type(' ')
        pg.wait_for_selector('.cr-chip:not([hidden])', timeout=30000)
        verifica(r, 'Fără internet, după prima folosire, corectorul merge (dicționarele din cache)', 'sugest' in pg.inner_text('.cr-chip'))
        verifica(r, 'Fără erori în pagină', not pg.erori)
        ctx.close()
        # fisierul ExcelCalc.html (fara server): dictionarele vin de pe site; aici site-ul e simulat cu fisierele construite
        ctx = b.new_context(); ctx.add_init_script("localStorage.setItem('excelcalc.limba','ro')")
        ctx.route('https://vikthor-ash.github.io/excelcalc/lib/**', lambda rt: rt.fulfill(path=os.path.join(ROOT, 'lib', rt.request.url.rsplit('/', 1)[1])))
        pg = ctx.new_page(); pg.goto(APP); pg.wait_for_timeout(800)
        pg.click('#agBtn'); pg.fill('#agTxt', 'Pret unitar'); pg.focus('#agTxt'); pg.keyboard.type(' ')
        pg.wait_for_selector('.cr-chip:not([hidden])', timeout=30000)
        verifica(r, 'ExcelCalc.html deschis din fișier: corectorul ia dicționarele de pe site și merge', 'sugest' in pg.inner_text('.cr-chip'))
        ctx.close()
    finally:
        srv.shutdown()


@scenariu('Temele de Crăciun și de Anul Nou', 'Pornesc singure în perioada lor, cu decorațiuni care dispar de peste tot când alegi altă temă; după 7 ianuarie revine tema de dinainte.')
def s_craciun(r, b):
    # pe un server local: la fisierele deschise direct, Chromium poate pierde ce s-a scris in localStorage la o reincarcare rapida
    class Liniste(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Liniste, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        _craciun(r, b, f'http://127.0.0.1:{srv.server_address[1]}/ExcelCalc.html')
    finally:
        srv.shutdown()


def _craciun(r, b, U):
    ziua = lambda a, l, z: "const D=Date; Date = class extends D { constructor(...a){ super(...(a.length?a:[%d,%d,%d,12])); } static now(){ return new D(%d,%d,%d,12).getTime(); } };" % (a, l, z, a, l, z)
    btn = "decodeURIComponent(document.querySelector('#agBtn img').src)"
    def reincarca(pg):
        pg.reload(); pg.wait_for_function("document.readyState === 'complete' && !!document.getElementById('sbUrare') && !!document.querySelector('#agBtn img')"); pg.wait_for_timeout(300)
    ctx = b.new_context(viewport={'width': 1280, 'height': 800})
    ctx.add_init_script("localStorage.setItem('excelcalc.limba','ro');" + ziua(2026, 11, 24))
    pg = ctx.new_page(); pg.erori = []; pg.on('pageerror', lambda e: pg.erori.append(str(e)))
    pg.goto(U + '#acasa'); pg.wait_for_timeout(900)
    verifica(r, 'Pe 24 decembrie, tema „Crăciun” pornește singură (AT-701)', pg.evaluate('document.documentElement.dataset.sezon') == 'craciun')
    verifica(r, 'Urarea „Crăciun fericit!” apare în bara de sus', 'Crăciun fericit' in pg.inner_text('#sbUrare'))
    verifica(r, 'Butonul agentului are căciulă, nu pălărie de petrecere', 'av-caciula' in pg.evaluate(btn) and 'av-petrecere' not in pg.evaluate(btn))
    pg.click('#agBtn'); pg.wait_for_timeout(500)
    verifica(r, 'Avatarul are căciulă și agentul urează „Crăciun fericit!”', pg.is_visible('#agAv .av-caciula') and 'Crăciun fericit' in pg.inner_text('#agMsgs'))
    r['capturi'].append(('Tema de Crăciun', jpg(pg, clip={'x': 0, 'y': 0, 'width': 1280, 'height': 800})))
    pg.click('#agX'); pg.click('#tema summary'); pg.uncheck('#sbAnim'); reincarca(pg)
    verifica(r, 'Debifat „Ninsoare”, fulgii rămân opriți după reîncărcare (AT-704)', pg.evaluate('document.documentElement.dataset.zapada') == 'nu' and not pg.is_visible('.sb-cade'))
    pg.click('#tema summary'); pg.click('#palete button[data-n="Velvet"]'); pg.wait_for_timeout(300)
    logo = pg.evaluate("getComputedStyle(document.querySelector('.logo i'), '::after').content")
    verifica(r, 'Aleasă „Velvet”, fără reîncărcare: căciula dispare de pe avatar, de pe butonul lui și de pe logo, urarea dispare (AT-705)',
             'av-caciula' not in pg.evaluate(btn) and not pg.is_visible('#sbUrare') and logo == 'none' and pg.evaluate("getComputedStyle(document.querySelector('#agAv .av-caciula')).display") == 'none')
    reincarca(pg)
    verifica(r, '„Velvet” rămâne după reîncărcare (AT-702)', pg.evaluate('document.documentElement.dataset.sezon') == '')
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()
    # 30 decembrie, cu Velvet ales de Craciun: perioada de Anul Nou e alta, deci porneste tema ei
    ctx = b.new_context(viewport={'width': 1280, 'height': 800})
    ctx.add_init_script("localStorage.setItem('excelcalc.limba','ro');localStorage.setItem('excelcalc.tema.v','2');localStorage.setItem('excelcalc.tema.aleasaIn','craciun-2026');localStorage.setItem('excelcalc.tema', JSON.stringify({nume:'Velvet',sea:'#2a0a40',sky:'#cfa8ff',pink:'#e94fd4'}));" + ziua(2026, 11, 30))
    pg = ctx.new_page(); pg.erori = []; pg.on('pageerror', lambda e: pg.erori.append(str(e)))
    pg.goto(U + '#acasa'); pg.wait_for_function("!!document.querySelector('#agBtn img')"); pg.wait_for_timeout(400)
    verifica(r, 'Pe 30 decembrie pornește singură tema „Anul Nou”, cu urarea „La mulți ani, 2027!” (AT-706)', pg.evaluate('document.documentElement.dataset.sezon') == 'anulnou' and 'La mulți ani, 2027' in pg.inner_text('#sbUrare'))
    verifica(r, 'Butonul și avatarul au pălărie de petrecere, fără căciulă; în panou scrie „Confetti”', 'av-petrecere' in pg.evaluate(btn) and 'av-caciula' not in pg.evaluate(btn) and pg.is_visible('.ag-btn') and 'Confetti' in pg.text_content('#sbAnimRand'))
    pg.click('#agBtn'); pg.wait_for_timeout(500)
    verifica(r, 'Agentul urează „La mulți ani!”', pg.is_visible('#agAv .av-petrecere') and not pg.is_visible('#agAv .av-caciula') and 'La mulți ani' in pg.inner_text('#agMsgs'))
    pg.click('#agX'); pg.click('#tema summary'); pg.check('#sbAnim'); pg.wait_for_timeout(300)
    r['capturi'].append(('Tema de Anul Nou', jpg(pg, clip={'x': 0, 'y': 0, 'width': 1280, 'height': 800})))
    verifica(r, 'Fără erori în pagină', not pg.erori)
    ctx.close()
    ctx = b.new_context(viewport={'width': 1280, 'height': 800})
    ctx.add_init_script("localStorage.setItem('excelcalc.limba','ro');localStorage.setItem('excelcalc.tema.v','2');localStorage.setItem('excelcalc.tema', JSON.stringify({nume:'Ocean',sea:'#0a2540',sky:'#8fd3ff',pink:'#ff5c8a'}));" + ziua(2027, 0, 5))
    pg = ctx.new_page(); pg.goto(U + '#acasa'); pg.wait_for_timeout(700)
    verifica(r, 'Pe 5 ianuarie: tot „Anul Nou”, urarea pentru 2027', pg.evaluate('document.documentElement.dataset.sezon') == 'anulnou' and 'La mulți ani, 2027' in pg.inner_text('#sbUrare'))
    ctx.close()
    ctx = b.new_context(viewport={'width': 1280, 'height': 800})
    ctx.add_init_script("localStorage.setItem('excelcalc.tema.v','2');localStorage.setItem('excelcalc.tema', JSON.stringify({nume:'Ocean',sea:'#0a2540',sky:'#8fd3ff',pink:'#ff5c8a'}));" + ziua(2027, 0, 10))
    pg = ctx.new_page(); pg.goto(U + '#acasa'); pg.wait_for_timeout(700)
    verifica(r, 'Pe 10 ianuarie, cu „Ocean” salvat dinainte: „Ocean”, fără decorațiuni și fără pălărie pe buton (AT-703)', pg.evaluate('document.documentElement.dataset.sezon') == '' and pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--sea').trim()") == '#0a2540' and 'av-caciula' not in pg.evaluate(btn) and 'av-petrecere' not in pg.evaluate(btn))
    ctx.close()

def main():
    mic = '--mic' in sys.argv
    t0 = time.time()
    versiune = json.load(open(os.path.join(ROOT, 'src', 'versiuni.json'), encoding='utf-8'))[0]['versiune']
    d = tempfile.mkdtemp()
    print('Generez datele de test...', flush=True)
    fis = genereaza_date(d, 30 if mic else 100, 1000)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME)
        s_calcul(b)
        s_formula(b)
        s_refolosite(b)
        s_notite(b)
        s_multe(30, fis[:30], b)
        if not mic:
            s_multe(100, fis[:100], b)
        s_sabloane(b)
        s_agent(b)
        s_corector(b)
        s_lipsa(b, fis)
        s_romaneste(b)
        s_acasa(b)
        s_craciun(b)
        s_html(b, fis)
        s_en(b)
        s_telefon(b)
        s_offline(b)
        browser = 'Chrome ' + b.version
        b.close()
    ok, n = scrie_raport({'versiune': versiune, 'cand': datetime.datetime.now().strftime('%d.%m.%Y, %H:%M'), 'browser': browser,
                          'volum': '30.000 rânduri' if mic else '100.000 rânduri', 'durata': time.time() - t0})
    print(f'{ok}/{n} scenarii trecute -> {OUT}')
    sys.exit(0 if ok == n else 1)


if __name__ == '__main__':
    main()
