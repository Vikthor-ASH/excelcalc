<h1 align="center">ExcelCalc</h1>

<p align="center"><b>Formulele tale din Excel, calculate automat. Pe telefon, pe calculator, online și offline.</b></p>

<p align="center">
  <a href="https://vikthor-ash.github.io/excelcalc/"><b>▶ Deschide aplicația</b></a>
  &nbsp;·&nbsp;
  <a href="https://vikthor-ash.github.io/excelcalc/ExcelCalc-offline.zip">⬇ Descarcă versiunea offline (ZIP)</a>
  &nbsp;·&nbsp;
  <a href="https://vikthor-ash.github.io/excelcalc/Tutorial%20ExcelCalc.pdf">📘 Tutorial PDF (RO)</a>
  &nbsp;·&nbsp;
  <a href="https://vikthor-ash.github.io/excelcalc/ExcelCalc%20Tutorial%20EN.pdf">📗 Tutorial PDF (EN)</a>
</p>

<p align="center"><sub>Interfață în română și engleză (butonul <b>RO / EN</b> din aplicație) · Romanian and English interface (<b>RO / EN</b> button in the app)</sub></p>

<p align="center"><img src="src/icons/qr.png" width="160" alt="Cod QR: vikthor-ash.github.io/excelcalc"><br><sub>Scanează cu telefonul ca s-o deschizi</sub></p>

<!-- VERSIUNE -->
**Versiunea curentă: 1.7.1**, actualizată la 22.12.2026, 10:40.

- Corectat: în fișierele CSV, TXT și HTML, sumele scrise românește se citesc corect. Înainte, „100,50” devenea 10.050, iar „1.234,56” devenea 1,23.
- Corectat: o intrare tastată ca „1.234,56” intră în calcul. Un text care nu e număr dă un mesaj și lasă valoarea dinainte.
- Rapoartele adună și sumele scrise ca text și spun câte valori nu au putut fi citite. „1.234” nu se mai ghicește.
- Filtrele nu mai păstrează rândurile unde formula dă eroare, iar coloanele cu același nume apar separat, de exemplu „Valoare (2)”.
- Celulele text rămân text, ca în Excel: contul „0401” nu mai devine 401 în calcul sau în fișierul exportat.
- Minim și Maxim merg și pe sute de mii de rânduri. Excelul exportat păstrează tipul erorii.
- Textul despre date spune clar ce primește un AI online.

Toate versiunile: [CHANGELOG.md](CHANGELOG.md)
<!-- /VERSIUNE -->

## Ce face

- **Calcul:** încarci un Excel, aplicația găsește intrările și rezultatele și recalculează pe loc. Poți adăuga sau modifica orice formulă.
- **Rapoarte:** reguli de calcul pe fiecare rând, filtre, grupări și totaluri, pe unul sau mai multe fișiere (testat cu 100 de fișiere și 100.000 de rânduri). Regulile se pot încărca din Excel. Raportul se descarcă ca Excel, **Raport HTML** (verificări automate, grafice, totaluri pe fișiere) sau **Imagine (PNG)**.
- **Fișiere:** istoric cu etichete, re-descărcare și convertor (XLSX, XLS, ODS, CSV, TXT, HTML, JSON).
- **Asistent de formule și reguli:** scrii în cuvinte, în română sau engleză, ori lipești o formulă din Excel; o transformă în formulă corectă, adaptată la coloanele tale. Merge și offline.
- **Modele gata făcute** (factură, balanță, salariu, PFA, amortizare, buget, credit, TVA…) și **AI gratuit** fără cheie: AI-ul din Chrome sau un model care rulează în browser (descărcat o dată, apoi offline). Claude/GPT opțional, cu cheie proprie.
- **Asistent AI**, **Ghid** cu exemple în ambele limbi, **RO / EN** și **teme de culoare** (implicit Velvet, mov–liliac).

Calculele rulează pe dispozitiv, iar fișierele rămân acolo. Excepție: dacă întrebi un AI online (Claude sau GPT), acesta primește întrebarea și datele de care are nevoie (valori, formule sau câteva rânduri exemplu). AI-ul din Chrome și modelul din browser rulează local.

## Cum o folosești

| Dispozitiv | Online, fără instalare | Instalată (merge și offline) |
|---|---|---|
| iPhone / iPad | deschizi linkul în Safari | Share → **Add to Home Screen** |
| Android | deschizi linkul în Chrome | ⋮ → **Instalează aplicația** |
| Calculator | linkul, în orice browser | Chrome / Edge → iconița de instalare din bara de adrese |
| Fără internet deloc | — | descarci **ExcelCalc-offline.zip**, dezarhivezi, dublu-click pe `ExcelCalc.html` |

Varianta instalată se actualizează singură când o deschizi cu internet. Un `ExcelCalc.html` descărcat rămâne pe versiunea lui: versiunea curentă se vede în aplicație, la **Despre**.

## Pentru dezvoltare

```
src/                  codul sursă (aici se fac modificările)
  versiuni.json       istoricul versiunilor: se adaugă o intrare la fiecare actualizare
  portabil.src.html   pagina
  *.js                logica: core (motor), reguli, rapoarte, istoric, ghid, ai
  lib/                SheetJS și HyperFormula
  i18n.js, i18n-en.js  comutatorul RO / EN și traducerea în engleză
  exemple/ro, exemple/en, tutorial/, icons/, claude/
tools/build.py        construiește site-ul, ExcelCalc.html, ZIP-ul, varianta pentru Claude, CHANGELOG.md și blocul de versiune de mai sus
tools/media.py        regenerează fișierele exemplu și tutorialele PDF (RO + EN) cu capturi noi; rulează-l când se schimbă interfața
```

Actualizare:
1. Modifici `src/`.
2. Adaugi o intrare la începutul `src/versiuni.json` (versiune, dată, ce s-a schimbat).
3. Rulezi `python3 tools/build.py` (și `python3 tools/media.py` înainte, dacă s-a schimbat interfața).
4. Faci commit pe o ramură nouă și deschizi un pull request. După ce testele trec și îl aprobi (merge în `main`), GitHub Pages publică în 1–2 minute.

Teste rapide pentru calcule: `node --test "teste/unit/*.test.js"` (Node 22, fără instalări). GitHub le rulează la fiecare pull request, împreună cu testele în browser.

Regulile proiectului sunt în [CLAUDE.md](CLAUDE.md), iar cerințele în [specs/calcul-corect/spec.md](specs/calcul-corect/spec.md).

Teste în browser: `python3 tools/test_raport.py` rulează aplicația ca un utilizator, face capturi și compară sumele cu un calcul separat. Ultimul rezultat: [teste/raport-teste.html](https://vikthor-ash.github.io/excelcalc/teste/raport-teste.html).

Motor de calcul: HyperFormula (GPLv3; pentru uz comercial e nevoie de licență) și SheetJS.
