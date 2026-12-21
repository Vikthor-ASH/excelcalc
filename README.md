# ExcelCalc

Aplicație pentru fișiere Excel: calcul cu formulele din fișier, editor de formule, reguli și rapoarte pe unul sau mai multe fișiere, istoric cu etichete, convertor între formate și asistent AI opțional.

**Deschide:** https://vikthor-ash.github.io/excelcalc/

## Cum o folosești

| Unde | Cum |
|---|---|
| Online, fără instalare | Deschizi linkul în orice browser: iPhone, Android, Windows, Mac, Linux. |
| Instalată (iPhone) | Safari → Share → Add to Home Screen. |
| Instalată (Android) | Chrome → ⋮ → Instalează aplicația. |
| Instalată (calculator) | Chrome sau Edge → iconița de instalare din bara de adrese. |
| Descărcată, fără internet | `ExcelCalc-offline.zip` → dezarhivezi → dublu-click pe `ExcelCalc.html`. |

Varianta instalată merge offline după prima deschidere și se actualizează singură când o deschizi cu internet. Fișierul descărcat nu se actualizează singur: descarci din nou zip-ul.

Fișierele încărcate rămân pe dispozitiv și nu se trimit nicăieri. Istoricul, etichetele și seturile de reguli se păstrează separat pe fiecare dispozitiv.

## Structura

```
src/                  codul sursă (aici se fac modificările)
  portabil.src.html   pagina
  *.js                logica: core (motor), reguli, rapoarte, istoric, ghid, ai
  lib/                SheetJS și HyperFormula
  exemple/            fișierele exemplu
  tutorial/           tutorialul (HTML și PDF)
  claude/             varianta pentru linkul din Claude
tools/build.py        construiește tot ce e mai jos, dintr-o singură comandă
index.html, sw.js, manifest.webmanifest, icons/   site-ul (PWA)
ExcelCalc.html, ExcelCalc-offline.zip             versiunea de descărcat
```

## Actualizare

1. Modifici fișierele din `src/`.
2. Rulezi `python3 tools/build.py`. Se refac site-ul, `ExcelCalc.html` și `ExcelCalc-offline.zip`, cu aceeași versiune.
3. Faci commit și push pe `main`. GitHub Pages publică în 1–2 minute.

Motor de calcul: HyperFormula (GPLv3; pentru uz comercial e nevoie de licență) și SheetJS.
