# ExcelCalc
Aplicație web care recalculează fișiere Excel și face rapoarte contabile. Rulează în browser, pe telefon și pe calculator, și fără internet. Repository-ul și site-ul sunt publice.

## Comenzi
- Teste rapide: `node --test "teste/unit/*.test.js"`
- Construire: `python3 tools/build.py`
- Teste în browser: `python3 tools/test_raport.py --mic` (cere Playwright, openpyxl și Chrome)

## Cum se lucrează
- O funcție nouă începe cu cerința în `specs/`, verificată de Victor. O corectură mică are nevoie doar de o descriere clară.
- Ramură `feature/nume` sau `fix/nume`, apoi pull request. `main` se publică singur pe site, deci nu se dă push direct pe el.
- Întâi un test care pică, apoi cea mai mică schimbare care îl face să treacă.
- Un commit = o schimbare, cu testul ei: `feat:`, `fix:`, `docs:`, `test:`, `chore:`, `ci:`.
- La o schimbare vizibilă: intrare nouă în `src/versiuni.json` (RO și EN), apoi `tools/build.py`, iar fișierele construite intră în commit.
- Merge-ul îl face Victor.

## Structură
- Se modifică doar `src/` și `tools/`. `index.html`, `ExcelCalc.html`, `sw.js`, `CHANGELOG.md`, `Exemple/` și ZIP-ul sunt generate.
- `src/numere.js` e singurul loc care transformă text în număr și care citește fișierele încărcate.
- `src/core.js` (calcul) și `src/reguli.js` (reguli, grupări, totaluri) nu ating pagina. Interfața le cheamă și afișează rezultatul.
- `android/` e doar învelișul pentru telefon: arată site-ul și face legătura cu fișierele. Calculele nu se scriu acolo.
- Un text nou din interfață are și traducere în `src/i18n-en.js`.

## Niciodată
- O valoare necitibilă nu dispare dintr-un total: se anunță. Necunoscut nu înseamnă zero.
- Un text ambiguu („1.234”) nu se ghicește pe tăcute.
- Date din fișierele utilizatorului nu se trimit nicăieri fără o acțiune a lui, iar textele din aplicație spun exact ce se trimite.
- Text din fișiere nu intră în `innerHTML` fără `esc()`.
- Chei, parole sau fișiere reale de contabilitate în repository.
- „Testat” pentru ceva netestat.

## Când nu e clar
O singură întrebare clară. Cotele și regulile fiscale nu se presupun.
