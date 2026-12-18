# Ascend — Personal Placement Preparation & Learning OS

Ascend is a local-first web application built for **Vinit Chakane** (B.E. IT fresher) to execute a structured placement preparation roadmap from **18 Dec 2026 to 30 Apr 2027** (target ₹12 LPA CTC; SDE I / Backend / Full-Stack roles).

Ascend stores work in **IndexedDB** via Dexie. Signed-in learners also sync saved work to Neon PostgreSQL. The offline-capable **PWA** can be published on **GitHub Pages**. Personal `.xlsx` workbooks are gitignored and never bundled into source control or build output.

---

## Start studying

Open **Weekly plan** and choose **Start placement plan**. The same card appears on first launch and in Settings. It uses the built-in curriculum in `src/content/roadmaps/placement.json` and weekly checkpoints in `weeklyGuide.ts`. No workbook upload is required. If the original 2027 workbook has already been imported, **Resume placement plan** selects that plan without rewriting it. Other plans remain available in Settings.

| Phase | Dates | Work to demonstrate |
| --- | --- | --- |
| Foundation | 18–31 Dec | Solve hashing problems, explain Java collections and run EOP locally |
| Core engineering | 1–31 Jan | Build tenant isolation, permissions, task workflows, audit logs and reports |
| Production engineering | 1–28 Feb | Test, containerize, deploy and benchmark EOP |
| Interview preparation | 1–31 Mar | Demonstrate Heimdall and RepoTracker, run timed assessments and prepare project stories |
| Placement execution | 1–30 Apr | Rehearse full interviews, revisit weak areas and follow up on applications |

Choose **Focus walkthrough** on Today or Weekly plan whenever you need a quick reset. Pick 10, 25 or 45 minutes, try a recall exercise, then open the next task. On lighter days it points you to Revision. The walkthrough does not record time or complete work for you.

The tracker uses 20 calendar weeks. Weeks 3 and 16 cross phase boundaries. Each week includes practice, a checkpoint, daily assignments and a link to Weekly Review. Complete assignments in the linked workspaces or Today. The task percentage tracks 572 tasks. Hours and distinct applications are counted separately. A rescheduled task moves to its new date, and a multi-day project counts once when its window begins.

### Study with others

Open **Learners** to rename your workspace, enroll a learner with a fresh copy of the same dated plan, or switch profiles. **Copy link** shares the enrollment page on the current host. Use the hosted app for a link that works on another device. A localhost address works only on your own machine.

### Sign in and keep existing work

1. On the original browser and app address, open **Learners**. If you have multiple local profiles, switch to your own first.
2. Choose **Create account** and confirm the email code, or sign in. The cloud workspace uses a separate database on this device.
3. For an empty account, choose **Copy local workspace to account**. The original profile is left untouched. Alternatively, start fresh from Today. If the original profile is on another browser or app address, use **Settings → Export JSON Backup** there and restore the file in the empty signed-in account.
4. Wait for **Synced**. Sign in on another device using the same account. **Learners → Sync now** refreshes on demand.

Each account syncs its plans, saved notes, task progress, reviews, flashcards, recorded attempts, sessions, project evidence, job applications and mock feedback. The sync unit is the complete database backup (8 MiB request limit). Local timers, unsaved editor drafts, reading position, theme settings and the device’s profile list stay on the device. After signing out, the original local profiles remain accessible to anyone using the same browser profile. Use separate browser profiles on shared computers.

After login the app checks the cloud on changes, reconnect, focus and once a minute while visible. If the connection drops while studying, edits remain in the account's local database. Reopening the account after a reload needs an online session check. A conflict pauses uploads and offers both versions. Selecting a version downloads the other as JSON before proceeding. Check that download if your browser blocks it. Restore replaces the entire active workspace and syncs that change to other devices.

### Neon deployment

- `neon.ts` declares managed Auth and the `study` function. The API validates the token with the branch JWKS and issuer, scopes SQL to the verified subject and compares workspace revisions before saving. Database credentials stay server-side.
- For the linked branch, run `neon deploy` then `npm run db:migrate` using the pulled, ignored `.env.local`. The additive SQL in `server/schema.sql` creates the private workspace table. Use a separate test branch for synthetic users. Configure trusted origins, email verification by OTP and SMTP in Neon for your domain.
- Public production URLs live in `src/services/cloud/endpoints.ts`. To test another branch set `VITE_NEON_AUTH_URL` and `VITE_NEON_SYNC_URL` in an ignored local environment file. Use only public URLs in Vite variables. For a new host, update the CORS origins in `server/api.ts` and trusted domains in Neon Auth.
- The Vite development server proxies these two services for local testing. On a local DNS failure only, it retries regional Neon hostname resolution through Google DNS over HTTPS with normal TLS verification. The static production build calls Neon directly.
- Publishing the frontend is separate from deploying the backend. The GitHub Pages workflow runs manually from the GitHub Actions tab.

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
