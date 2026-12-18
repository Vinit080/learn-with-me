# Ascend — Architecture, Import Contract & Acceptance Report

## 1. System Architecture & Data Flow

- **Presentation & Routing**: React 19 + TypeScript (strict) + Vite + Tailwind CSS v4. All routes (`today`, `roadmap`, `learn`, `practice`, `revision`, `projects`, `career`, `analytics`, `settings`) are lazy-loaded under `HashRouter` for full static subpath portability (`/` or `/ascend/`).
- **Local-First Storage (`AscendDatabase`, Dexie 4)**: 20 IndexedDB tables separate **canonical syllabus records** (`plans`, `days`, `nodes`, `edges`, `tasks`, `resources`, `sqlSchema`, `lessonContent`) from **user telemetry & workspace state** (`taskProgress`, `attempts`, `studySessions`, `reviews`, `flashcards`, `notes`, `projectEvidence`, `applications`, `mockFeedback`, `prerequisiteOverrides`, `preferences`, `importHistory`).
- **Pure Domain Layer**: Location-agnostic `Asia/Kolkata` civil dates (`YYYY-MM-DD`, never midnight-timestamp equality), DAG validation & descendant deduplication, streak/adherence math, application deduplication, rubric averaging across scored dimensions only, and zero-safe numerator/denominator analytics.
- **In-Browser SQL Practice**: Lazy-loaded `@electric-sql/pglite` executes real PostgreSQL queries against a deterministic 7-table, 39-column SaaS schema completely offline in WASM.

---

## 2. Canonical Workbook Import Contract

Workbooks (`.xlsx`, max `10 MiB`) are parsed off the main thread in `workbookWorker.ts` (`SheetJS`) and validated strictly before any Dexie transaction:

1. **Required Lowercase Sheets (`8`)**: `meta`, `days`, `nodes`, `edges`, `tasks`, `resources`, `sql_schema`, `schema`.
2. **Security Checks**: Formula cells (`cell.f`) rejected; XSS/script injection patterns (`<script`, `javascript:`, inline `on*=`) rejected; external links require `https://`.
3. **Referential & Temporal Integrity**:
   - `schema_version` must equal `1.0.0`.
   - Every `date`, `start_date`, `scheduled_date`, and `due_date` parses strictly (civil `YYYY-MM-DD` or Excel 1900 serial rejecting bogus serial `60`).
   - `days` covers consecutive calendar dates from `meta.start_date` to `meta.end_date` matching `meta.days_count`.
   - Sum of `days.dsa_target`, `days.sql_target`, `days.application_target` and task counts match `meta` targets.
   - `nodes` hierarchy parent chain is acyclic; `edges` DAG is verified acyclic via Kahn's topological sort.
4. **Canonical Privacy**: Real user `.xlsx` workbooks (`*.xlsx` in `.gitignore`) stay untracked on local disk and are never bundled into `src/` or `dist/`.

---

## 3. Feature-by-Feature Acceptance Summary (Phases 1–8)

| Phase | Scope | Verification Evidence | Status |
| :--- | :--- | :--- | :--- |
| Phase 1 | App shell, Dark/Light/System themes, Command Palette, Toast region, accessibility, empty first-run state | `src/tests/shell.test.tsx` | Verified |
| Phase 2 | Web Worker `.xlsx` parser, 8-sheet schema + DAG validator, atomic Dexie upsert, JSON backup/restore/reset, canonical seed check | `src/tests/date.test.ts`, `src/tests/importer.test.ts`, `src/tests/canonicalSeed.test.ts` | Verified |
| Phase 3 | Interactive React Flow + Dagre roadmap, filters, prerequisite override, List/Tree view, Today blocks, Week drag/select rescheduler, persistent timer & session overlap checks | `src/tests/phase3.test.ts`, `src/tests/phase3-ui.test.tsx` | Verified |
| Phase 4 | 179 authored lessons, DOMPurify Markdown sanitization, Java Monaco hints/timer, real PGlite PostgreSQL SQL workspace, SM-2 flashcards + post-Apr-30 spaced queue | `src/tests/phase4.test.ts`, `src/tests/phase4-ui.test.tsx` | Verified |
| Phase 5 | Projects workbench (EOP/Heimdall/RepoTracker), architecture/ERD SVG, explicit affirmation gating, Career Kanban + sortable table, draft/duplicate exclusion, mock rubric averaging, follow-up reminders | `src/tests/phase5.test.ts`, `src/tests/phase5-ui.test.tsx` | Verified |
| Phase 6 | Zero-safe KPIs, unique DSA deduplication, CS vs module separation, completion vs schedule trends, live Recharts charts, heatmap, Markdown report export | `src/tests/phase6.test.ts`, `src/tests/phase6-ui.test.tsx` | Verified |
| Phase 7 | Workbox PWA (`clientsClaim`, WASM runtime cache, update prompt), `beforeinstallprompt` + fallback guidance, `navigator.storage.estimate()` 80% warning & `QuotaExceededError` handling | `src/tests/phase7.test.ts`, Chromium offline SW E2E | Verified |
| Phase 8 | Desktop + mobile E2E suite on `/ascend/`, keyboard & reload checks, docs, final build check | `e2e/ascend.spec.ts` | Verified |

---

## 4. GitHub Pages Deployment Runbook

Deployment uses `.github/workflows/deploy.yml` configured with manual `workflow_dispatch`:

1. Ensure GitHub Pages source is set to **GitHub Actions** under repository Settings -> Pages.
2. Trigger **Deploy Ascend to GitHub Pages** manually from the GitHub Actions tab (`workflow_dispatch`).
3. CI runs `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` with `GITHUB_REPOSITORY` resolving `/ascend/` (or `/` for `.github.io` repos), then uploads and deploys `dist/`.
4. On Windows local builds, point `TEMP`/`TMP` to `.vite\tmp` if OS temp permissions are restricted when generating Workbox `dist/sw.js`.

---

## 5. Open Backlog (Out of Static Local-First Scope)

- Optional encrypted cloud sync / WebDAV backup target (currently local IndexedDB + manual JSON export/import only).
- Optional remote Docker code-execution sandbox for Java automated test judging (currently Ascend pairs local Monaco editing with honest user self-rating & attempt logs rather than fabricating judge outcomes).
- Optional automated Playwright step in GitHub Actions if browser CI runtime budget is desired alongside unit/integration gates.
