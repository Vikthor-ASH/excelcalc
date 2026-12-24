# Tema de Crăciun
Stare: ciornă, de verificat de Victor (în același pull request cu implementarea)   Data: 24.12.2026

## Problema
Victor vrea ca aplicația să aibă acum o temă de Crăciun.

## Nu intră aici
Schimbări la calcule, la rapoarte sau la fișierele descărcate. Muzică sau sunete. Colinde.

## Cerințe
| ID | Aplicația | Prioritate |
|---|---|---|
| FR-701 | are paleta „Crăciun” (verde brad, auriu, roșu) printre celelalte teme | P0 |
| FR-702 | între 1 decembrie și 7 ianuarie pornește singură pe „Crăciun”, dacă omul nu și-a ales altă temă în sezonul acela | P0 |
| FR-703 | tema salvată înainte nu se pierde: după 7 ianuarie revine singură | P0 |
| FR-704 | doar cu „Crăciun”: ninsoare în bara de sus, ghirlandă de luminițe, căciulă pe logo și pe avatarul lui Victor, urare în bara de sus, „Crăciun fericit!” la începutul agentului | P0 |
| FR-705 | ninsoarea se poate opri din panoul „Temă”; cu „mai puțină animație” cerută de sistem, fulgii nu se mișcă | P0 |
| FR-706 | urarea se poate ascunde și rămâne ascunsă tot sezonul | P1 |
| FR-707 | texte în română și engleză | P0 |

## Teste de acceptare
- AT-701 (FR-702, FR-704): pe 24 decembrie, fără alegere în sezon, pagina are tema „Crăciun”, urarea și căciula pe avatar.
- AT-702 (FR-702): după ce alegi „Velvet” și reîncarci, rămâne „Velvet”.
- AT-703 (FR-703): pe 10 ianuarie, cu „Ocean” salvat, pagina e pe „Ocean”, fără decorațiuni.
- AT-704 (FR-705): debifat „Ninsoare”, fulgii dispar și rămân dispăruți după reîncărcare.
