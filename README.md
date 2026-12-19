# Interactive Periodic Table — Chemistry Learning Platform

An offline-first, 12-language chemistry education platform covering all 118 IUPAC elements with full Arabic RTL support, interactive 3D atomic orbitals and molecules, an exact 10-tool Chemistry Toolkit, guided lessons, spaced-repetition flashcards, and an optional server-grounded AI Chemistry Assistant.

## Key Features
- **Interactive Periodic Table & Index Cards**: All 118 elements with state/category/property range filters, configurable tile metrics (`mass`, `EN`, `radius`, `IE`, `EA`, `block`, `state`), color modes (`category`, `block`, `occurrence`, `radioactivity`), favorites, collections, and JSON/CSV/text export.
- **3D Atomic Structure Explorer**: Zero-dependency HTML5 Canvas viewer switching between 2D Bohr shell diagrams and 3D quantum-mechanical orbital clouds (`s`, `p`, `d`, `f`) plus packed nucleus/shell views with isotope selection and NIST excited-state notes.
- **Molecular Explorer**: 18 inorganic & organic compounds with interactive 3D ball-and-stick and space-filling views, bond angles, polarity, hybridization, and live calculated molar masses.
- **Chemistry Toolkit (Offline)**: Exact rational Gaussian-elimination equation balancer, molar mass calculator, mole calculator, stoichiometry/limiting-reagent solver, molarity & dilution, gas laws, unit converter, Aufbau/Hund orbital box builder, oxidation number solver, and trends shortcut.
- **Learning Center**: Guided lessons, daily challenge, spaced-repetition flashcards, 5 quiz modes across 3 difficulties (multiple-choice or fill-in-the-blank, optional 90s timer), score history, and achievement badges.
- **Optional AI Chemistry Tutor**: Server-proxied Gemini integration grounded in verified element data with education-level & mode selectors, optional diagram image upload (PNG/JPEG/WebP ≤ 4 MB), rate limiting, timeouts, and device-local conversation history.
- **Settings**: Light/Dark theme, 12 languages (including Arabic RTL), startup destination (with resume last session), and top/bottom/left/right navigation placement live exclusively inside **Settings**.

## Local Development
```bash
npm install
npm run dev
```

Run data & math verification:
```bash
npx tsx scripts/verify-data-integrity.ts
```

Typecheck and production build:
```bash
npm run lint
npm run build
```

## Android Build
The native Android project lives in `/android/` (Kotlin/Compose) and builds via `.github/workflows/build-apk.yml`. Optional packaged web/Capacitor builds can point `VITE_API_BASE_URL` at a deployed HTTPS backend for the AI Tutor without ever embedding `GEMINI_API_KEY` in the client bundle.

## Limitations
- Native Kotlin/Compose code under `/android/` is maintained separately from the upgraded React web UI.
- The AI Chemistry Assistant requires an active backend server with `GEMINI_API_KEY` configured; all periodic table, 3D viewer, toolkit, and learning features run fully offline.
