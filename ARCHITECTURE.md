# Architecture Overview

## Frontend (`src/`)
- **Data Layer**: `src/data/elements.ts` (118 elements), `src/data/scientificData.ts` (isotopes, radii, IE, EA, provenance, references), `src/data/molecules.ts` (18 3D molecules), `src/data/atomicModels.ts` (`s/p/d/f` orbital catalog & NIST emission lines), `src/data/i18n.ts` & `src/data/platformText.ts`.
- **Pure Computation**: `src/utils/chemistry.ts` (search query parsing, trends, unit normalization) and `src/utils/chemistryToolkit.ts` (nested/hydrate formula parser, exact `bigint` Gaussian equation balancer, oxidation state solver, unit converter, Aufbau/Hund box generator).
- **Zero-Dependency 3D Visualization**: `AtomicExplorer3D.tsx` and `MolecularExplorer.tsx` use high-DPI HTML5 Canvas 3D projection for reliable 60fps offline rendering in Android WebViews with no WebGL context loss.
- **State Persistence**: `src/hooks/useUserLibrary.ts` persists favorites, recent history, custom collections, spaced-repetition intervals (`srsMap`), completed lessons, daily challenges, and quiz history in `localStorage`.
- **Navigation**: 8 primary views (`table`, `grid`, `molecules`, `toolkit`, `compare`, `trends`, `learn`, `assistant`). Mobile bottom bar displays 5 spacious controls (`Table`, `Cards`, `Molecules`, `Toolkit`, `More` sheet). Theme and language controls live exclusively in `SettingsModal.tsx`.

## Backend (`server.ts`)
- Serves built SPA assets in production and Vite middleware in development on port `3000`.
- Exposes `/api/health` and `/api/assistant/ask`.
- `/api/assistant/ask` enforces per-IP rate limiting (20 req/min), 25-second timeout, strict request/MIME validation (`png`/`jpeg`/`webp`, ≤ 4 MB base64), verified element grounding, `store: false`, and keeps `GEMINI_API_KEY` strictly server-side.
