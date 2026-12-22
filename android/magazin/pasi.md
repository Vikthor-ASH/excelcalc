# Publicarea în Google Play

## O singură dată
1. Salvează `cheie-incarcare.jks` și parola într-un manager de parole. Nu se pun niciodată în repository.
2. În GitHub, la Settings → Secrets and variables → Actions, adaugă:
   - `ANDROID_KEYSTORE_B64`: conținutul fișierului `cheie-incarcare.b64.txt`
   - `ANDROID_PAROLA`: parola cheii
3. Deschide contul pe https://play.google.com/console și verifică identitatea.
4. Create app: nume, limba implicită română, App, Free. Prețul Free nu se mai poate schimba în Paid după publicare.
5. La semnare, lasă „Google-generated key”. Cheia ta rămâne cheia de încărcare.

## La fiecare versiune
1. În GitHub, la Actions → „Publică APK-ul”, deschide ultima rulare și descarcă `ExcelCalc-Google-Play`. În arhivă e fișierul `.aab`.
2. În Play Console: Test and release → Testing → Closed testing → Create new release, apoi încarcă fișierul.

## Pagina din magazin
Textele sunt în `texte.md`. Imaginile: `pictograma-512.png`, apoi bannerul și capturile din `ro/` și `en/`.
Se refac cu `tools/magazin.py`.

## Formularele din App content
Răspunsuri propuse pentru versiunea de acum. Se citesc și se confirmă de cel care publică.

| Formular | Răspuns |
|---|---|
| Privacy policy | https://vikthor-ash.github.io/excelcalc/confidentialitate.html |
| Ads | Nu |
| App access | Toate funcțiile sunt disponibile fără cont. Întrebările către Claude sau GPT cer cheia utilizatorului și sunt opționale |
| Content rating | Categoria utilitare/productivitate; fără violență, sex, jocuri de noroc, conținut între utilizatori |
| Target audience | 18 ani și peste |
| News app, Health, Government | Nu |
| Financial features | Nu oferă servicii financiare; doar calcule |

### Data safety
| Întrebare | Răspuns |
|---|---|
| Colectează sau partajează date? | Da, din cauza întrebărilor opționale către un AI online |
| Tip de date | Files and docs: colectat, opțional, scop App functionality |
| Partajat? | Nu, dacă transferul e pornit de utilizator și el se așteaptă la asta. Excepția e descrisă de Google; aplicarea ei aici e interpretarea noastră |
| Criptat pe drum? | Da, HTTPS |
| Se poate cere ștergerea? | Dezvoltatorul nu păstrează date. Ce păstrează furnizorul AI se șterge din contul de la furnizor |
| Are conturi? | Nu |

Când apare sincronizarea, se schimbă răspunsurile la Data safety și politica, iar aplicația trebuie să ofere ștergerea contului.

## Testul închis
Un cont personal nou are nevoie de cel puțin 12 testeri înscriși 14 zile la rând. Apoi se cere accesul la producție.
