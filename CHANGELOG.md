# Istoricul versiunilor

## 1.4.0 · 21.12.2026, 14:45

- Temă nouă „Velvet”, mov și liliac, implicită (celelalte teme rămân în meniul Temă).
- Comutator RO / EN în antet: toată interfața, ghidul, mesajele și istoricul versiunilor trec în engleză. Alegerea se păstrează.
- Asistentul de formule și reguli înțelege și cereri în engleză („VAT 21% for Amount”, „group by Partner, sum of Amount”), și offline.
- Răspunsurile AI vin în limba aleasă.
- Linkul din Claude e reconstruit din aceeași sursă ca site-ul, deci are aceleași funcții și aceeași versiune.

## 1.3.0 · 21.12.2026, 14:20

- Asistent de formule în Calcul: scrii în cuvinte („Total EUR = Total de plata / 4,97”, „în D12 pune Subtotal * 19%”) sau lipești o formulă din Excel. Alege singur celula, verifică formula și arată rezultatul înainte să aplici.
- Asistent de reguli în Rapoarte: câte o cerere pe rând („TVA 21% pentru Valoare și Cost”, „luna din Data”, „doar rândurile unde Valoare > 1000”, „grupează pe Luna, suma Valoare”). Fiecare regulă e verificată pe primele rânduri.
- Formulele lipite sunt traduse automat: „;” și virgula zecimală, numele de funcții din alte limbi, adresele din Excel (E2 → [Valoare], E:E → {Valoare}).
- Merge offline. Când AI-ul e disponibil, butonul „Întreabă AI-ul” rezolvă cererile complicate și își corectează singur erorile.

## 1.2.0 · 21.12.2026, 14:07

- Istoricul versiunilor în aplicație (Despre), în README și în CHANGELOG.
- Cod QR pentru deschiderea rapidă de pe telefon.
- README cu linkul și pașii de folosire la vedere.

## 1.1.0 · 21.12.2026, 13:59

- Versiunea offline (ZIP) se descarcă direct din aplicație, de la Despre și Ghid.
- Codul sursă și scriptul de build în repository, ca site-ul, fișierul și ZIP-ul să fie mereu aceeași versiune.

## 1.0.0 · 21.12.2026, 13:51

- Prima versiune publicată: aplicație web instalabilă, merge offline pe telefon și calculator.
- Calcul cu formulele din Excel și editor de formule.
- Reguli și rapoarte pe unul sau mai multe fișiere, cu reguli încărcate din Excel.
- Istoric de fișiere cu etichete, convertor între formate, ghid cu exemple, asistent AI, teme de culoare.
