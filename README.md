# Bestånd – fastighetsportal (demo)

Klickbar demo av en portal för fastighetsbolag:

- **Karta** över beståndet i Ängelholm på flygbild (MapLibre GL JS). Fastigheterna markeras med tomtgräns och etikett, och områdesknapparna filtrerar.
- **Fastighet**: planritning per våningsplan med lägenheternas status (uthyrd, felanmälan, vakant, uppsagd), ekonomi, öppna felanmälningar och underhållsplan.
- **Lägenhet**: hyresgästens kontaktuppgifter, hyresavier och leverantörsfakturor kopplade till lägenheten (via felanmälan eller underhåll), ärenden och ny felanmälan.
- **3D**: planlösningen i 3D med rum, möbler och fönster (three.js).
- **Fakturor att hantera**: förfallna avier och fakturor som väntar på attest i hela beståndet, med länk till lägenheten.

All data är påhittad exempeldata (`data.js`). Telefonnumren tillhör serien 070-174 06 xx som Post- och telestyrelsen reserverat för fiktiva nummer.

## Kör lokalt

Öppna `index.html` via en enkel webbserver, till exempel `python3 -m http.server`.

## Karta

På en vanlig webbplats laddas Esris världsbild live (World Imagery, kräver attribution). Om den inte går att nå visas två inbyggda flygbilder över centrala Ängelholm. För en skarp tjänst bör Lantmäteriets ortofoto användas.

## Publicering

Varje push till `main` publiceras automatiskt på GitHub Pages via `.github/workflows/pages.yml`.
