# Notițe și raportarea problemelor
Stare: ciornă, de verificat de Victor   Data: 22.12.2026

## Problema
Cine găsește o problemă nu o poate nota pe loc, iar Victor nu primește destule detalii ca să o repare.

## Nu intră aici
Trimiterea automată către Victor și răspunsuri în aplicație. Cer un server; se reia odată cu sincronizarea.

## Cerințe
| ID | Aplicația | Prioritate |
|---|---|---|
| FR-301 | adaugă o notiță sau o problemă pe orice loc din orice pagină: click dreapta pe calculator, butonul „Notițe” oriunde | P0 |
| FR-302 | leagă notița de loc și arată acolo un semn; o notiță din Calcul sau Rapoarte apare doar la fișierul ei | P0 |
| FR-303 | face o captură a paginii, cu locul marcat, sau primește o imagine aleasă ori lipită | P0 |
| FR-304 | păstrează notițele după repornire; se modifică, se marchează rezolvate și se șterg | P0 |
| FR-305 | face un raport de depanare, un singur fișier HTML: textul, locul, captura, versiunea, browserul și ultimele erori | P0 |
| FR-306 | deschide pe GitHub o raportare completată, pe care utilizatorul o verifică și o trimite el | P1 |
| FR-307 | explică la Despre cum raportezi o problemă | P0 |
| SEC-301 | notițele rămân pe dispozitiv (în Claude, în contul utilizatorului) până le trimite el | P0 |
| SEC-302 | captura are cifrele ascunse, dacă utilizatorul nu cere altfel; cheia API nu apare niciodată | P0 |
| SEC-303 | textul pentru GitHub nu conține captura, numele fișierului sau etichete din el și spune că pagina e publică | P0 |

## Teste
Scenariul „Notițe și probleme” din `tools/test_raport.py`.

## Întrebări deschise
- Pe ce adresă vrea Victor să primească rapoartele? Până atunci: fișier sau GitHub.
