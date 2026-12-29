# BAYLINE — Product Data Sources

All manufacturer specifications were verified on **2026-12-21**:

- **Ferrari SF90 Stradale (F173, 2019–2024):**
  - https://www.ferrari.com/en-EN/auto/sf90-stradale
  - https://en.wikipedia.org/wiki/Ferrari_SF90_Stradale (dimensions & dry weight cross-check)
- **Porsche 911 Turbo S Cabriolet (992.1, 2020–2025):**
  - https://www.porsche.com/international/models/911/911-turbo-models/911-turbo-s-cabriolet/
  - https://www.stuttcars.com/porsche-911-turbo-s-992-2020/ (`Cd 0.33` baseline / `0.38` max downforce mode)
- **Lamborghini Revuelto (LB744, 2023–present):**
  - https://www.lamborghini.com/en-en/models/revuelto
  - https://en.wikipedia.org/wiki/Lamborghini_Revuelto (dimensions cross-check)
- **BMW i8 Coupé (I12, 2014–2018):**
  - https://en.wikipedia.org/wiki/BMW_i8 (dimensions, `1,485 kg` DIN, `Cd 0.26`)
- **BMW M2 Coupé (F87 N55, 2016–2018, 6MT):**
  - https://en.wikipedia.org/wiki/BMW_M2 (`370 PS`, `465 Nm`, `4.5 s` 6MT, `1,495 kg` DIN)
  - https://www.autoevolution.com/cars/bmw-m2-f87-2016.html (dimensions)
- **Maserati GT2 Stradale (2024–present):**
  - https://www.maserati.com/global/en/models/gt2-stradale (`640 PS`, `720 Nm`, `2.8 s`, `324 km/h`, `1,365 kg` dry / `1,475 kg` kerb, `500 kg` downforce @ `280 km/h`, dimensions)
- **Bugatti Chiron Pur Sport (2020–2024):**
  - https://www.bugatti.com/en/models/chiron-pur-sport (`2.3 s`, `1,500 PS`, `1,600 Nm`, `350 km/h` limited)

*Methodological note:* Published 0–100 km/h, weight (dry vs DIN vs EU kerb), and torque figures (ICE vs combined hybrid) vary by manufacturer test standard and are not strictly apples-to-apples comparable. Every unit qualifier is displayed explicitly in `src/data/cars.ts` and the UI.
