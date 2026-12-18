# Ascend Architecture (Phases 1 & 2)

## Design Choices

1. **Local-First IndexedDB Persistence (Dexie)**:
   - Canonical plan tables (`plans`, `days`, `nodes`, `edges`, `tasks`, `resources`, `sqlSchema`) are strictly separated from mutable user state (`taskProgress`, `attempts`, `studySessions`, `reviews`, `flashcards`, `notes`, `projectEvidence`, `applications`, `mockFeedback`, `prerequisiteOverrides`, `preferences`).
   - All plan records are keyed by `plan_id` and stable IDs (`[plan_id+date]`, `[plan_id+node_id]`, `[plan_id+task_id]`), enabling idempotent upserts and multi-plan isolation without resetting user progress.

2. **Location-Agnostic `Asia/Kolkata` Civil Dates**:
   - `src/domain/date.ts` operates exclusively on `YYYY-MM-DD` strings and pure Gregorian day-number arithmetic.
   - Excel 1900 serial dates are converted via `excelSerialToIsoDate` without local `Date` midnight timestamps, preventing UTC/IST drift and rejecting Excel's nonexistent `1900-02-29` (serial `60`).

3. **Safe Workbook Parsing & Validation Pipeline**:
   - `src/services/workbook/workbookWorker.ts` runs SheetJS parsing off the main thread (`raw` values only, `cellHTML: false`, `cellDates: false`, `cellFormula: true` to explicitly detect and reject formulas).
   - `src/services/workbook/validateWorkbook.ts` enforces case-sensitive headers, Zod enums, HTTPS-only URLs, malicious script/HTML pattern rejection, parent tree cycle detection, Kahn's algorithm DAG validation, contiguous calendar checks, and per-day/meta target count parity.

4. **Static Subpath & PWA Support**:
   - `HashRouter` guarantees zero server-side rewrite requirements on GitHub Pages (`/ascend/` or `/`).
   - `vite.config.ts` binds Vite `base` and `vite-plugin-pwa` manifest `start_url`/`scope` and `navigateFallback` to `VITE_BASE_PATH` or `GITHUB_REPOSITORY`.
