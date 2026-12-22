#!/usr/bin/env python3
"""Face imaginile pentru Google Play in android/magazin/: pictograma, bannerul si capturile RO si EN, din aplicatia adevarata.

Cere Playwright, Pillow, Chrome si fontul: npm i @fontsource/hanken-grotesk (dosarul node_modules se da in FONTURI).
"""
import base64, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'android', 'magazin')
F = os.path.join(os.environ.get('FONTURI', 'node_modules'), '@fontsource/hanken-grotesk/files')
CSS = ''.join(f"@font-face{{font-family:'Hanken Grotesk';font-weight:{g};unicode-range:{u};src:url(data:font/woff2;base64,"
              + base64.b64encode(open(f'{F}/hanken-grotesk-{s}-{g}-normal.woff2', 'rb').read()).decode() + ") format('woff2')}"
              for g in (300, 400, 600, 700) for s, u in (('latin-ext', 'U+0100-02BA,U+1E00-1EFF'), ('latin', 'U+0000-00FF,U+0192,U+2000-206F,U+2190-2199,U+20AC')))
# capturile arata aplicatia ca pe telefon: puntea exista, dar nu are niciun fisier de dat
PUNTE = "window.ExcelCalcAndroid={fisier:()=>null,salveaza:()=>true};"
BANNER = '''<style>%s*{box-sizing:border-box}body{margin:0;width:1024px;height:500px;background:#2a0a40;color:#fff;font-family:'Hanken Grotesk';display:grid;grid-template-columns:1fr 440px;align-items:center;gap:40px;padding:0 72px}
h1{font-weight:700;font-size:76px;margin:0;letter-spacing:-.02em}p{font-weight:300;font-size:33px;line-height:1.25;margin:14px 0 0;color:#ecdfff}
.z{position:relative;padding:44px 0 0 44px}.s{position:absolute;left:0;top:0;width:112px;height:112px;border-radius:28px;background:#cfa8ff;color:#2a0a40;display:grid;place-items:center;font-size:66px;font-weight:700}
.f{background:#fff;color:#2a0a40;border-radius:20px;padding:26px 26px 20px;font-size:21px}.f div{display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #ddd2e6}.f div:first-child{padding-left:64px}
.f b{font-weight:400;border:2px solid #ddd2e6;border-radius:9px;padding:4px 14px}.f .m{border-color:#e94fd4}.f div:last-child{border:0;font-weight:600}.f div:last-child b{border:0;padding:0;font-size:50px;font-weight:300;line-height:1}</style>
<div><h1>ExcelCalc</h1><p>%s</p></div><div class="z"><span class="s">ƒ</span><div class="f"><div>%s<b class="m">40</b></div><div>%s<b>25</b></div><div>Total<b>1000</b></div></div></div>'''
L = {'ro': ('Formule recalculate pe loc, pe telefon', 'Ore', 'Preț pe oră'), 'en': ('Formulas recalculated on your phone', 'Hours', 'Price per hour')}


def salveaza(pg, p):   # Google cere PNG fara transparenta
    pg.screenshot(path=p); Image.open(p).convert('RGB').save(p)


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
        for lb, t in L.items():
            d = os.path.join(OUT, lb); os.makedirs(d, exist_ok=True)
            pg = b.new_page(viewport={'width': 1024, 'height': 500}); pg.set_content(BANNER % ((CSS,) + t)); pg.wait_for_timeout(400)
            salveaza(pg, f'{d}/banner-1024x500.png'); pg.close()
            c = b.new_context(viewport={'width': 412, 'height': 732}, device_scale_factor=1080 / 412, is_mobile=True, has_touch=True)
            c.add_init_script(f"localStorage.setItem('excelcalc.limba','{lb}');{PUNTE}")
            pg = c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e)))
            pg.goto('file://' + os.path.join(ROOT, 'ExcelCalc.html')); pg.add_style_tag(content=CSS + '*{scrollbar-width:none!important}'); pg.wait_for_timeout(1200)
            n = [0]

            def poza(sel=None, sus=0):
                if sel: pg.evaluate("([s,y])=>scrollTo(0,document.querySelector(s).getBoundingClientRect().top+scrollY-y)", [sel, sus])
                pg.wait_for_timeout(500); n[0] += 1; f = f'{d}/captura-{n[0]}.png'; salveaza(pg, f)
                i = Image.open(f); i.resize((1080, 1920), Image.LANCZOS).save(f) if i.size != (1080, 1920) else None
            poza()
            pg.evaluate("document.getElementById('exemplu').click()"); pg.wait_for_timeout(1200); poza('#v-calcul', 12); poza('#v-calcul .card:has(#iesiri)', 12)
            pg.reload(); pg.add_style_tag(content=CSS + '*{scrollbar-width:none!important}'); pg.wait_for_timeout(900)
            pg.evaluate("location.hash='ghid'"); pg.wait_for_timeout(400)
            pg.evaluate("document.querySelector('#caz-combina [data-try]').click()"); pg.wait_for_timeout(900)
            pg.evaluate("document.getElementById('rGen').click()"); pg.wait_for_timeout(1200); poza('#rRaportCard', 12)
            pg.evaluate("location.hash='acasa'"); pg.wait_for_timeout(400); poza('.meniu', 16)
            if er: sys.exit('Erori in pagina: ' + '; '.join(er))
            c.close()
        b.close()
    Image.open(os.path.join(ROOT, 'src/icons/maskable-512.png')).convert('RGBA').save(os.path.join(OUT, 'pictograma-512.png'))


main()
