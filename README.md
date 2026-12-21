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
**Versiunea curentă: 1.5.0**, actualizată la 21.12.2026, 15:05.

- Tutorialul PDF refăcut, în română și în engleză, cu capturi noi în tema mov și o pagină nouă: „Ce poți scrie asistentului”.
- Fișierele exemplu există acum în ambele limbi (Exemple/ și Examples/). Ghidul și „Încearcă acum” le folosesc pe cele din limba aleasă.
- Cifrele și datele se afișează după limbă (1.046,88 în română, 1,046.88 în engleză).
- Regulile din Excel se pot scrie și cu cuvinte în engleză (Calc, Filter, Group by, Totals, Sum, Count).
- Pachetul offline are ambele tutoriale, ambele seturi de exemple, CITESTE-MA.txt și README.txt.
- Asistentul înțelege „month from Date” și când coloana Month există deja.

Toate versiunile: [CHANGELOG.md](CHANGELOG.md)
<!-- /VERSIUNE -->

## Ce face

- **Calcul:** încarci un Excel, aplicația găsește intrările și rezultatele și recalculează pe loc. Poți adăuga sau modifica orice formulă.
- **Rapoarte:** reguli de calcul pe fiecare rând, filtre, grupări și totaluri, pe unul sau mai multe fișiere. Regulile se pot încărca din Excel.
- **Fișiere:** istoric cu etichete, re-descărcare și convertor (XLSX, XLS, ODS, CSV, TXT, HTML, JSON).
- **Asistent de formule și reguli:** scrii în cuvinte, în română sau engleză, ori lipești o formulă din Excel; o transformă în formulă corectă, adaptată la coloanele tale. Merge și offline.
- **Asistent AI** (opțional, cere cheie API), **Ghid** cu exemple în ambele limbi, **RO / EN** și **teme de culoare** (implicit Velvet, mov–liliac).

Fișierele încărcate rămân pe dispozitiv și nu se trimit nicăieri.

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
4. Faci commit și dai push pe `main`. GitHub Pages publică în 1–2 minute.

Motor de calcul: HyperFormula (GPLv3; pentru uz comercial e nevoie de licență) și SheetJS.
