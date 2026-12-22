# Formule refolosite
Stare: ciornă, de verificat de Victor   Data: 22.12.2026

## Problema
Formulele dintr-un fișier rămâneau acolo. Pentru alt fișier trebuiau scrise din nou.

## Nu intră aici
Formatarea celulelor, macro-uri, formule care depind de poziție (INDIRECT, OFFSET, ROW) și căutări în tabele (VLOOKUP, SUMIF). Acestea sunt anunțate, nu copiate greșit.

## Cerințe
| ID | Aplicația | Prioritate |
|---|---|---|
| FR-201 | face un fișier nou din formulele alese, cu toate celulele de care depind și cu aceleași rezultate | P0 |
| FR-202 | adaugă formulele alese în alt fișier deschis, într-o foaie nouă, fără să schimbe ce există | P0 |
| FR-203 | leagă formulele de fișierul țintă după etichetă sau nume; la o etichetă care apare de mai multe ori nu ghicește, ci spune | P0 |
| FR-204 | spune ce formule nu se pot muta și de ce | P0 |
| FR-205 | exportă lista formulelor ca Excel: celula, eticheta, formula, formula cu etichete, valoarea | P1 |
| FR-206 | face un fișier nou din linii „Nume = formulă”, fără AI și fără internet; un nume necunoscut e anunțat | P0 |
| FR-207 | la cererea utilizatorului, AI-ul pornește de la formulele fișierului deschis | P1 |
| SEC-201 | la FR-207, AI-ul primește etichetele și formulele, fără cifrele din celule, iar pagina spune asta | P0 |

## Teste
`teste/unit/formule.test.js` și scenariul „Formule refolosite” din `tools/test_raport.py`.
