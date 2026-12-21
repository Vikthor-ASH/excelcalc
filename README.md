<h1 align="center">ExcelCalc</h1>

<p align="center"><b>Formulele tale din Excel, calculate automat. Pe telefon, pe calculator, online și offline.</b></p>

<p align="center">
  <a href="https://vikthor-ash.github.io/excelcalc/"><b>▶ Deschide aplicația</b></a>
  &nbsp;·&nbsp;
  <a href="https://vikthor-ash.github.io/excelcalc/ExcelCalc-offline.zip">⬇ Descarcă versiunea offline (ZIP)</a>
  &nbsp;·&nbsp;
  <a href="https://vikthor-ash.github.io/excelcalc/Tutorial%20ExcelCalc.pdf">📘 Tutorial PDF</a>
</p>

<p align="center"><img src="src/icons/qr.png" width="160" alt="Cod QR: vikthor-ash.github.io/excelcalc"><br><sub>Scanează cu telefonul ca s-o deschizi</sub></p>

<!-- VERSIUNE -->
**Versiunea curentă: 1.3.0**, actualizată la 21.12.2026, 14:20.

- Asistent de formule în Calcul: scrii în cuvinte („Total EUR = Total de plata / 4,97”, „în D12 pune Subtotal * 19%”) sau lipești o formulă din Excel. Alege singur celula, verifică formula și arată rezultatul înainte să aplici.
- Asistent de reguli în Rapoarte: câte o cerere pe rând („TVA 21% pentru Valoare și Cost”, „luna din Data”, „doar rândurile unde Valoare > 1000”, „grupează pe Luna, suma Valoare”). Fiecare regulă e verificată pe primele rânduri.
- Formulele lipite sunt traduse automat: „;” și virgula zecimală, numele de funcții din alte limbi, adresele din Excel (E2 → [Valoare], E:E → {Valoare}).
- Merge offline. Când AI-ul e disponibil, butonul „Întreabă AI-ul” rezolvă cererile complicate și își corectează singur erorile.

Toate versiunile: [CHANGELOG.md](CHANGELOG.md)
<!-- /VERSIUNE -->

## Ce face

- **Calcul:** încarci un Excel, aplicația găsește intrările și rezultatele și recalculează pe loc. Poți adăuga sau modifica orice formulă.
- **Rapoarte:** reguli de calcul pe fiecare rând, filtre, grupări și totaluri, pe unul sau mai multe fișiere. Regulile se pot încărca din Excel.
- **Fișiere:** istoric cu etichete, re-descărcare și convertor (XLSX, XLS, ODS, CSV, TXT, HTML, JSON).
- **Asistent AI** (opțional, cere cheie API), **Ghid** cu exemple și **teme de culoare**.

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
  exemple/, tutorial/, icons/, claude/
tools/build.py        construiește site-ul, ExcelCalc.html, ZIP-ul, CHANGELOG.md și blocul de versiune de mai sus
```

Actualizare:
1. Modifici `src/`.
2. Adaugi o intrare la începutul `src/versiuni.json` (versiune, dată, ce s-a schimbat).
3. Rulezi `python3 tools/build.py`.
4. Faci commit, pui eticheta `vX.Y.Z` și dai push pe `main`. GitHub Pages publică în 1–2 minute.

Motor de calcul: HyperFormula (GPLv3; pentru uz comercial e nevoie de licență) și SheetJS.
