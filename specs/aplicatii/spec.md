# Aplicații pe telefon și calculator, date sincronizate
Stare: planul a fost acceptat de Victor (22.12.2026); locul datelor sincronizate e o întrebare deschisă

## Problema
ExcelCalc trebuie deschis ca aplicație pe Android, iPhone și Windows, să fie mereu la zi, iar ce adaugi pe un dispozitiv să apară și pe celelalte.

## Nu intră aici
App Store, Google Play, editarea aceluiași fișier de două persoane simultan.

## Cerințe
| ID | Aplicația | Prioritate | Etapa |
|---|---|---|---|
| FR-101 | se instalează pe Android dintr-un APK (Android 10 sau mai nou) | P0 | 1 |
| FR-102 | ia singură versiunea nouă; dacă e deschisă, anunță și nu reîncarcă fără acord | P0 | 1 |
| FR-103 | merge fără internet, inclusiv la prima pornire | P0 | 1 |
| FR-104 | deschide un fișier ales din telefon cu „Deschide cu” sau „Trimite” | P0 | 1 |
| FR-105 | salvează în Descărcări și oferă deschiderea sau trimiterea fișierului | P0 | 1 |
| FR-106 | se instalează pe Windows dintr-un EXE | P1 | 3 |
| FR-107 | pe iPhone rămâne aplicația web, pusă pe ecranul principal | P0 | există |
| FR-108 | are o pagină Acasă de prezentare, cu imagine, meniu cu pictograme, descrierea fiecărei pagini și legendă; conținutul ei nu se repetă pe Calcul sau Despre | P0 | 1 |
| FR-109 | aplicația Android se descarcă și se deschide de la Despre, secțiunea Descărcări, unde e și linkul pentru iPhone; tot acolo e istoricul tuturor versiunilor | P0 | 1 |
| FR-113 | se publică în Google Play dintr-un pachet AAB semnat cu cheia fixă; textele și imaginile magazinului stau în `android/magazin/` | P1 | 1 |
| FR-114 | are o politică de confidențialitate publică, în română și engleză, cu link din aplicație | P0 | 1 |
| FR-115 | este gratuită: fără plăți, abonamente sau reclame; codul e public, sub GPLv3, cu link din aplicație | P0 | 1 |
| FR-110 | sincronizează istoricul și seturile de reguli, în câteva secunde când ambele dispozitive au internet | P0 | 2 |
| FR-111 | fără internet, ține schimbările pe dispozitiv și le trimite la reconectare | P0 | 2 |
| FR-112 | dacă același lucru s-a schimbat în două locuri, păstrează ambele variante și spune asta | P0 | 2 |
| SEC-101 | sincronizarea e oprită până o pornește utilizatorul; nimeni nu vede datele altuia | P0 | 2 |
| SEC-102 | cheile AI nu se sincronizează niciodată | P0 | 2 |
| SEC-103 | puntea cu telefonul există doar pentru site-ul aplicației; orice alt link se deschide în browser | P0 | 1 |

## Teste
Etapa 1: `android/test_emulator.py`, pe un telefon Android emulat, fără internet (FR-101, FR-103, FR-104, FR-105).

## Întrebări deschise
- Unde stau datele sincronizate: în contul Claude sau într-un serviciu separat?
