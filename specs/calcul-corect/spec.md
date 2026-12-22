# Calcul corect
Stare: ciornă, de verificat de Victor   Data: 22.12.2026

## Problema
Fișierele românești scriu sumele ca `1.234,56`. Aplicația le citea greșit sau le lăsa pe dinafara totalului fără să spună.

## Nu intră aici
Cotele fiscale, formatul datelor calendaristice, valute scrise lângă sumă (`100 lei` e anunțat ca necitit).

## Cerințe
| ID | Aplicația | Prioritate |
|---|---|---|
| FR-001 | citește numere scrise ca text în format românesc și englezesc | P0 |
| FR-002 | nu ghicește un text ambiguu (`1.234`), decât dacă fișierul dovedește formatul | P0 |
| FR-003 | citește corect sumele din CSV, TXT și tabele HTML | P0 |
| FR-004 | folosește în calcul o intrare scrisă românește; la un text necitibil dă mesaj și păstrează valoarea dinainte | P0 |
| FR-005 | spune în raport câte valori nu au intrat în total, cu un exemplu | P0 |
| FR-006 | păstrează la filtrare doar rândurile unde formula e adevărată | P0 |
| FR-007 | ține separat coloanele cu același nume | P1 |
| FR-008 | păstrează tipul erorii în Excelul exportat | P2 |
| FR-009 | lasă text celulele text din Excel (contul `0401` rămâne `0401`), în calcul și la export | P0 |
| FR-010 | citește `1.234` tastat ca 1234 în română (`1,234` în engleză), spune asta și afișează valorile în același format | P0 |
| NFR-001 | calculează minim și maxim pe 200.000 de rânduri | P1 |

## Teste
Fiecare cerință are un test cu ID-ul ei în `teste/unit/`. Scenariul „Sume scrise românește” din `tools/test_raport.py` le verifică în browser.

## Întrebări deschise
Niciuna.
