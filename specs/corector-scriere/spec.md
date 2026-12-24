# Corector de scriere, sugestii de formule și prompturi, voce naturală
Stare: verificată (PR #15), implementată fără FR-612 și FR-613   Data: 22.12.2026

## Problema
Textele scrise în aplicație și cele din fișiere au des greșeli și lipsesc diacriticele (în factura exemplu: „Total de plata”, „Pret unitar”, „Consultanta”). Utilizatorul vrea ca aplicația să le găsească și să propună corectura, în română și în engleză, peste tot. Vrea și sugestii cât scrie: formule, etichete din fișier și cereri gata scrise (prompturi). Vocea asistentului sună robotic. Corectura 1.12.1 (ramura `fix/vocea`) a rezolvat citirea românei cu o voce englezească, dar vocile de sistem rămân robotice pe multe dispozitive.

## Nu intră aici
Corectură fără acordul utilizatorului. Schimbarea numerelor, a formulelor sau a datelor din celule. Reformularea textelor (stil, ton). Trimiterea textelor la un serviciu de corectură de pe internet.

## Cerințe
| ID | Aplicația | Prioritate |
|---|---|---|
| FR-601 | găsește cuvintele fără diacritice și propune forma corectă, în română („plata” → „plată”), fără internet | P0 |
| FR-602 | când un cuvânt are mai multe forme corecte („fata” → „fată”, „fața”, „fata”), arată variantele și nu alege singură | P0 |
| FR-603 | găsește greșelile de scriere în română și în engleză, după limba textului, și propune până la 5 corecturi | P0 |
| FR-604 | lucrează în toate câmpurile de text ale aplicației: chatul agentului, „Spune ce vrei” la formule, cererile către AI, regulile și titlurile de raport, notițele, etichetele din istoric | P0 |
| FR-605 | arată greșeala subliniată și lista de corecturi la apăsare; „Corectează tot” arată întâi toate schimbările și le aplică doar cu „Aplică” | P0 |
| FR-606 | „Verifică textele din fișier”: listează etichetele și textele din celule cu greșeli, cu foaia și celula; corectura se aplică doar pe cele bifate și ajunge doar în fișierul descărcat | P0 |
| FR-607 | când o etichetă corectată e folosită în formule scrise cu etichete („[Total de plata]”), schimbă și formulele, și spune câte | P0 |
| FR-608 | corectează și textul rapoartelor generate (titluri, nume de grupuri), cu aceeași previzualizare | P1 |
| FR-609 | cât scrii o formulă sau o cerere: sugerează funcții Excel cu explicația lor (=SU → SUM, SUMIF…), etichete din fișierul deschis între paranteze drepte și cereri gata scrise | P0 |
| FR-610 | „Prompturi”: o listă de cereri gata scrise, pe teme (TVA, curs valutar, rate, avans, totaluri pe grupuri), plus cererile salvate de utilizator; se exportă și se importă | P1 |
| FR-611 | agentul înțelege „corectează textul …” și „verifică diacriticele din fișier” și deschide aceleași ecrane | P1 |
| FR-612 | voce naturală pe dispozitiv: un model de voce românească și unul englezesc care rulează în browser, descărcate o singură dată la cererea utilizatorului (cu mărimea scrisă înainte), apoi fără internet; fără model, rămâne vocea de sistem din 1.12.1 | P1 |
| FR-613 | gura avatarului se mișcă după sunetul vocii naturale | P2 |
| FR-614 | toate textele noi, în română și engleză | P0 |
| SEC-601 | textul verificat nu pleacă de pe dispozitiv; dicționarele și vocea se descarcă, textul nu se trimite | P0 |
| SEC-602 | nicio corectură nu se face pe tăcute: fiecare schimbare se vede înainte și are „Anulează” | P0 |
| SEC-603 | sugestiile și textele din fișiere intră în pagină doar ca text (`textContent` sau `esc()`) | P0 |

## Cum ar merge
- **Dicționare:** Hunspell `ro_RO` (proiectul rospell, licență GPL/LGPL/MPL) și `en_US` (SCOWL), citite cu `nspell` (MIT). Se încarcă la prima folosire și rămân în cache pentru lucru fără internet. Mărimea exactă se măsoară la implementare.
- **Diacritice:** din dicționar se face o hartă de la forma fără diacritice la formele cu diacritice. O singură formă înseamnă o propunere. Mai multe forme înseamnă o alegere (FR-602).
- **Limba textului:** după limba aplicației, apoi după cuvintele recunoscute. Un cuvânt pe care nu-l recunoaște niciun dicționar e marcat, nu schimbat.
- **Logica** stă în `src/corector.js`, fără legătură cu pagina, la fel ca `core.js` și `reguli.js`. Interfața doar afișează. Citirea fișierelor rămâne în `numere.js`.
- **Voce naturală:** Piper rulat în browser (`piper-tts-web`, MIT; fonetizarea folosește espeak-ng, GPLv3, compatibil cu licența aplicației). Vocea românească `ro_RO-mihai-medium` are 63 MB, plus o voce englezească de aceeași mărime. Pe telefon e o descărcare mare, deci se cere voie înainte.

## Teste de acceptare
- AT-601 (FR-601): „Total de plata” → propune „Total de plată”; „Pret unitar” → „Preț unitar”.
- AT-602 (FR-602): „fata” → arată trei variante și nu schimbă nimic până nu alege omul.
- AT-603 (FR-603): „recieve” în engleză → „receive”; „sumă” nu e marcat în română.
- AT-604 (FR-606, FR-607): în factura exemplu, se corectează eticheta „Total de plata”, iar fișierul descărcat are eticheta nouă și aceleași valori calculate. Fișierul original nu se schimbă.
- AT-605 (FR-609): „=SU” în „Spune ce vrei” arată SUM, SUMIF, SUMPRODUCT cu explicații; „[Tot” arată „[Total de plata]”.
- AT-606 (SEC-601): în timpul verificării nu pleacă nicio cerere cu textul, verificat în test.
- AT-607 (FR-612): fără model descărcat, vocea e cea din 1.12.1. După descărcare, merge și fără internet.

## Riscuri
- Dicționarul românesc poate fi mare pentru telefon. Se descarcă doar la prima folosire.
- Fără context, harta de diacritice nu poate ști „fata” sau „fată”. De aceea omul alege (FR-602). Cu AI-ul de pe dispozitiv pornit, s-ar putea propune varianta din context, tot ca propunere.
- Licența datelor vocii „mihai” trebuie verificată în fișierul ei MODEL_CARD înainte de lansare.

## Decizii
1. Corecturile din fișiere intră în fișierul deschis în aplicație și ajung pe disc doar prin descărcare; istoricul primește fișierul la descărcare, ca până acum. Originalul nu se schimbă.
2. Vocea naturală (FR-612, FR-613) vine într-o versiune separată, după corector.
3. Un cuvânt cu o singură formă corectă cu diacritice e bifat din start („si” → „și”, „in” → „în”); unul corect în mai multe feluri rămâne nebifat (FR-602).
4. Numele proprii necunoscute (ex. „Dedeman”) nu sunt marcate decât dacă dicționarul are un cuvânt la o literă distanță.
5. Corectura textelor din rapoartele generate (FR-608) nu e încă făcută; titlurile și numele de grupuri vin din fișier și din reguli, care se verifică.
