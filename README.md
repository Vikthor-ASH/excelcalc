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
**Versiunea curentă: 1.13.0**, actualizată la 22.12.2026, 22:00.

- Corector de scriere în română și engleză, fără internet după prima folosire: când scrii într-un câmp, apare jos în dreapta numărul de sugestii (diacritice lipsă, ș și ț cu sedilă, greșeli de scriere).
- Nu schimbă nimic singur: cele sigure („si” → „și”) sunt bifate, iar unde un cuvânt e corect în mai multe feluri („plata” sau „plată”) alegi tu. După Aplică ai „Anulează”.
- La Calcul, „Verifică textele din fișier” găsește greșelile din etichete și celule, cu foaia și celula. Corectura intră în fișierul deschis (rezultatele rămân aceleași) și în regulile de raport care foloseau vechile nume; originalul de pe disc nu se schimbă.
- Sugestii cât scrii o formulă sau o cerere: funcții Excel cu explicații („SU” → SUM, SUMIF…), etichetele din fișier după „[”, și butonul „Prompturi”, cu cereri gata scrise și cele salvate de tine (se exportă și se importă).
- Asistentul înțelege „corectează: …”, „verifică textele din fișier” și „oprește/pornește corectorul”. Textul verificat nu pleacă de pe dispozitiv; de pe internet vin doar dicționarele (aprox. 2,8 MB, o singură dată).

Toate versiunile: [CHANGELOG.md](CHANGELOG.md)
<!-- /VERSIUNE -->

## Ce face

Pagina **Acasă** are cuprinsul și explică fiecare pagină și semnele folosite. Linkurile pentru telefon și calculator sunt la **Despre**, în Descărcări. APK-ul pentru Android: [ExcelCalc.apk](https://github.com/Vikthor-ASH/excelcalc/releases/latest/download/ExcelCalc.apk) (de probă).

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

Aplicația Android e în `android/`: arată site-ul, deci se actualizează odată cu el. GitHub construiește APK-ul și îl testează pe un telefon emulat (acțiunea **Android**).

Teste rapide pentru calcule: `node --test "teste/unit/*.test.js"` (Node 22, fără instalări). GitHub le rulează la fiecare pull request, împreună cu testele în browser.

Regulile proiectului sunt în [CLAUDE.md](CLAUDE.md), iar cerințele în [specs/calcul-corect/spec.md](specs/calcul-corect/spec.md).

Teste în browser: `python3 tools/test_raport.py` rulează aplicația ca un utilizator, face capturi și compară sumele cu un calcul separat. Ultimul rezultat: [teste/raport-teste.html](https://vikthor-ash.github.io/excelcalc/teste/raport-teste.html).

## Licență
ExcelCalc e gratuit și cu cod deschis, sub [GPLv3](LICENSE). Cine îl dă mai departe dă și codul sursă, sub aceeași licență. Bibliotecile folosite: [src/LICENTE.txt](src/LICENTE.txt).
