# Temele de sărbători: Crăciun și Anul Nou
Stare: Crăciun verificată (PR #17); Anul Nou ciornă, de verificat de Victor (în același pull request cu implementarea)   Data: 24.12.2026

## Problema
Victor vrea ca aplicația să aibă acum o temă de Crăciun, iar după Crăciun una de Anul Nou. Când alege altă temă, toate decorațiunile trebuie să dispară, inclusiv de pe avatar.

## Nu intră aici
Schimbări la calcule, la rapoarte sau la fișierele descărcate. Muzică sau sunete. Colinde.

## Cerințe
| ID | Aplicația | Prioritate |
|---|---|---|
| FR-701 | are paleta „Crăciun” (verde brad, auriu, roșu) printre celelalte teme | P0 |
| FR-702 | între 1 și 27 decembrie pornește singură pe „Crăciun”, iar între 28 decembrie și 7 ianuarie pe „Anul Nou”, dacă omul nu și-a ales altă temă în perioada aceea | P0 |
| FR-703 | tema salvată înainte nu se pierde: după 7 ianuarie revine singură | P0 |
| FR-704 | doar cu „Crăciun”: ninsoare în bara de sus, ghirlandă de luminițe, căciulă pe logo și pe avatarul lui Victor, urare în bara de sus, „Crăciun fericit!” la începutul agentului | P0 |
| FR-705 | ninsoarea se poate opri din panoul „Temă”; cu „mai puțină animație” cerută de sistem, fulgii nu se mișcă | P0 |
| FR-706 | urarea se poate ascunde și rămâne ascunsă tot sezonul | P1 |
| FR-707 | texte în română și engleză | P0 |
| FR-708 | paleta „Anul Nou” (bleumarin de miezul nopții, auriu, albastru), cu confetti în loc de ninsoare, beteală aurie și argintie, pălărie de petrecere pe logo și pe avatar, urarea „La mulți ani, <anul>!” | P0 |
| FR-709 | când alegi altă temă, decorațiunile dispar imediat de peste tot: bara de sus, logo, avatarul din panou și imaginea de pe butonul agentului | P0 |

## Teste de acceptare
- AT-701 (FR-702, FR-704): pe 24 decembrie, fără alegere în sezon, pagina are tema „Crăciun”, urarea și căciula pe avatar.
- AT-702 (FR-702): după ce alegi „Velvet” și reîncarci, rămâne „Velvet”.
- AT-703 (FR-703): pe 10 ianuarie, cu „Ocean” salvat, pagina e pe „Ocean”, fără decorațiuni.
- AT-704 (FR-705): debifat „Ninsoare”, fulgii dispar și rămân dispăruți după reîncărcare.
- AT-705 (FR-709): pe 24 decembrie, alegi „Velvet” fără să reîncarci pagina: căciula nu mai e pe avatar, pe butonul agentului sau pe logo.
- AT-706 (FR-702, FR-708): pe 30 decembrie, chiar dacă de Crăciun ai ales „Velvet”, pornește „Anul Nou”, cu pălărie de petrecere și „La mulți ani, 2027!”; pe 5 ianuarie la fel.
