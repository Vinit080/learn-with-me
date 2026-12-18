# Ascend — Personal Placement Preparation & Learning OS

Ascend is a local-first web application built for **Vinit Chakane** (B.E. IT fresher) to execute a structured placement preparation roadmap from **18 Dec 2026 to 30 Apr 2027** (target ₹12 LPA CTC; SDE I / Backend / Full-Stack roles).

All plans, daily progress, study sessions, flashcards, notes, project evidence, job applications, and mock evaluations live locally inside browser **IndexedDB** (via Dexie), packaged as an offline-capable **PWA** for static **GitHub Pages** hosting. Personal `.xlsx` workbooks are gitignored and never bundled into source control or build output.

---

## Implemented Capabilities (Phases 1–8)

- **Phase 1 — Shell & Design System**: Charcoal (`#0B1015`) & navy slate (`#141E28`) dark-first palette with jade (`#27B78D`) and amber (`#F59E0B`) accents, CSS `color-scheme` + `light-dark()` Light/System support, skip links, `<dialog>` Command Palette (`Ctrl+K` / `Cmd+K`), `popover="manual"` Toast region, responsive sidebar & mobile bottom navigation, and zero fake baseline metrics.
- **Phase 2 — Canonical `.xlsx` Import & Persistence**: Web Worker SheetJS parser (`<= 10 MiB`), formula-cell rejection, XSS/script pattern rejection, HTTPS-only URL enforcement, `Asia/Kolkata` civil-date parsing, validation across all 8 lowercase sheets (`meta`, `days`, `nodes`, `edges`, `tasks`, `resources`, `sql_schema`, `schema`), Kahn's DAG cycle check, dry-run error preview, atomic Dexie upsert preserving progress & archived orphans, and versioned JSON backup/restore/reset.
- **Phase 3 — Interactive Roadmap & Scheduler**: Lazy-loaded React Flow + Dagre skill tree across 6 track lanes, filters, path highlighting, deliberate prerequisite override with reason, accessible List/Tree view, `Today` execution blocks, Week/Calendar drag/select rescheduler keeping original dates, catch-up planner preserving `light_review` rest days, reload-persistent timer, overlap-checked manual sessions, streak counter, and weekly reviews.
- **Phase 4 — Learning, Practice & Spaced Revision**: **179 authored lessons** (`120` CS + `13` DSA + `10` SQL + `20` System Design + `16` Project Milestones) rendered with strict `marked` + `DOMPurify` HTML sanitization, inline quiz, confidence rating, Java Monaco editor with tiered hints, real PostgreSQL WASM (`@electric-sql/pglite`) interactive SQL workspace seeded with the `39`-column SaaS schema, and SM-2 flashcard + civil-date review queue (`+1/+7/+21d`).
- **Phase 5 — Projects & Career**: EOP (`P01–P10`), Heimdall (`P11–P12`), RepoTracker (`P13–P14`), and Portfolio Polish (`P15–P16`) workspaces with architecture/ERD diagrams, acceptance checklists, GitHub/test/measured-benchmark logging, explicit milestone affirmation, ADR/Issue/Test logs, Kanban + sortable application pipeline (`draft` excluded, duplicates flagged), live Mock Interview timer/prompt cards/0–10 rubric averaging only scored dimensions, ₹12 LPA offer comparator, and due follow-up alerts with opt-in notifications.
- **Phase 6 — Analytics & Reporting**: Strict numerator/denominator KPIs (`0 / 300`, `0 / 100`, `0 / 120` CS lessons kept separate from module guides), Recharts weekly hours/activity trends vs schedule adherence, current stage snapshot bar chart, DSA pattern progress bars, 134-day heatmap, date/track filters, and Markdown progress report export.
- **Phase 7 — PWA, Quota & Security Hardening**: Service Worker registration (`clientsClaim: true`, update prompt UI, `CacheFirst` runtime caching for WASM/data), `beforeinstallprompt` install button + cross-browser manual fallback, `navigator.storage.estimate()` 80% warning & `QuotaExceededError` guards, `strict-origin-when-cross-origin` referrer meta, zero unsafe DOM sinks.
- **Phase 8 — E2E & Deployment Readiness**: Playwright E2E coverage (`desktop` & `mobile`) on `/ascend/` subpath validating import, reload persistence, Roadmap -> Learn, Projects affirmation, Career logging, Analytics live updates, keyboard navigation, and true offline navigation via Service Worker.

---

## Folder Layout

```text
src/
  app/                 # AppShell, HashRouter routes, navigation definitions
  components/ui/       # Accessible primitives (CommandPalette, ConfirmDialog, EmptyState, ToastRegion, ErrorBoundary)
  content/lessons/     # Authored 179 lessons, SQL seed DDL, Java DSA templates & hints
  features/
    import/            # WorkbookImportPanel, FirstRunImportCard
    planner/           # TodayPage, StudyTimerWidget, WeekCalendarView, WeeklyReviewPanel
    roadmap/           # RoadmapPage, RoadmapGraphCanvas, SkillNodeCard, NodeDetailDrawer
    learning/          # LearnPage, LessonReader
    practice/          # PracticePage, DsaWorkspace, SqlWorkspace
    revision/          # RevisionPage
    projects/          # ProjectsPage, ProjectArchitectureDiagram
    career/            # CareerPage, ApplicationPipelinePanel, MockInterviewPanel
    analytics/         # AnalyticsPage
    settings/          # Theme, reduced motion, importer, PWA/storage monitor, JSON backup/restore/reset
  domain/              # Civil dates (Asia/Kolkata), types, Zod schemas, roadmap/planner/career/analytics logic
  db/                  # AscendDatabase (20 IndexedDB tables) & domain repositories
  services/            # SheetJS Web Worker, Markdown sanitizer, lesson registry, backup & PWA quota services
  stores/              # Zustand UI & PWA state stores
  tests/               # Vitest + Testing Library + fake-indexeddb suites
e2e/                   # Playwright desktop & mobile E2E tests (synthetic workbook + offline verification)
docs/                  # Architecture, import contract, QA acceptance report & deployment runbook
```

---

## Commands

```bash
npm ci
npm run dev
npm run typecheck
npm run lint
npm run test
VITE_BASE_PATH=/ascend/ npm run build
npm run test:e2e
```

See [docs/ARCHITECTURE_AND_ACCEPTANCE.md](docs/ARCHITECTURE_AND_ACCEPTANCE.md) for architecture notes, canonical workbook import contract, GitHub Pages deployment instructions, and the full QA acceptance report.
