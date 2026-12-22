# Victor, asistentul virtual din aplicație
Stare: ciornă, de verificat de Victor   Data: 22.12.2026

## Problema
Cine folosește ExcelCalc trebuie să știe unde e fiecare buton. Victor vrea o variantă animată a lui care să răspundă la întrebări și să facă lucrurile în aplicație, la cerere, din text sau voce.

## Nu intră aici
Trimiterea de mesaje în numele lui Victor, acțiuni fără ca utilizatorul să le ceară, aplicarea fără confirmare a formulelor sau regulilor, înregistrări audio încărcate (sunt în asistentul separat `Victor-asistent.html`).

## Cerințe
| ID | Aplicația | Prioritate |
|---|---|---|
| FR-401 | arată un buton rotund cu avatarul animat al lui Victor pe orice pagină; deschide un panou de chat, pe telefon și pe calculator | P0 |
| FR-402 | răspunde, fără AI, despre fișierul deschis: rezultate, o valoare anume, intrări, formule explicate, erori | P0 |
| FR-403 | face acțiuni cerute în cuvinte: deschide pagini, exemple și modele gata făcute, schimbă limba | P0 |
| FR-404 | schimbă o intrare („pune Cantitate la 20”) și oferă „Anulează” | P0 |
| FR-405 | pregătește formule și reguli de raport prin asistenții existenți; utilizatorul aplică el („Aplică”, „Adaugă selectate”) | P0 |
| FR-406 | generează raportul, spune totalurile și rezultatul verificărilor, descarcă Excel, HTML sau PNG | P0 |
| FR-407 | cu AI pornit, răspunde la orice altă întrebare pe baza fișierului deschis și poate propune o acțiune ca buton | P1 |
| FR-408 | microfon (unde browserul recunoaște vorbirea) și răspunsuri cu voce, oprite implicit | P1 |
| FR-409 | toate textele, în română și engleză, după limba aleasă | P0 |
| FR-410 | caută în program la „găsește X” / „unde e X”: funcțiile aplicației (cu buton care arată locul), fișierele deschise (nume, celule, rânduri cu totaluri pe coloanele de cifre, formule), istoricul, notițele | P0 |
| FR-411 | la totalurile din căutare adună doar valori numerice; celulele care nu sunt numere se numără și se spun, nu dispar | P0 |
| FR-412 | „Ce știe asistentul”: text scris de utilizator despre ce îl interesează și întrebări cu răspunsuri; se editează, se exportă și se importă | P0 |
| FR-413 | răspunde din „Ce știe asistentul” fără AI (întrebări potrivite sau propoziții din text) și îl dă AI-ului ca context | P0 |
| FR-414 | „ține minte că …” adaugă la „Ce știe asistentul”, cu „Anulează”; „ce știi despre mine” arată tot | P1 |
| SEC-404 | „Ce știe asistentul” rămâne pe dispozitiv; când intră într-o cerere către un AI care nu e pe dispozitiv, răspunsul spune asta | P0 |
| SEC-401 | se prezintă mereu ca asistent virtual cu răspunsuri automate, nu ca Victor | P0 |
| SEC-402 | la răspunsurile AI spune unde a mers cererea și ce s-a trimis; cu AI-ul de pe dispozitiv nu se trimite nimic | P0 |
| SEC-403 | textele din fișiere se afișează doar ca text; datele din fișiere sunt date pentru AI, nu instrucțiuni | P0 |

## Teste
Scenariul „Agentul din aplicație” din `tools/test_raport.py`: deschide exemplul, citește totalul, schimbă o valoare și o anulează, face un model de credit și citește rata, generează un raport cu verificări, caută un partener în jurnal și o funcție din aplicație, ține minte o informație și răspunde din ea.

## Întrebări deschise
- Vrea Victor ca agentul să pornească deschis la prima vizită sau doar ca buton? Acum: doar buton.
