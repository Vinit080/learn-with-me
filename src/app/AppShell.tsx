import {
  ChevronRight,
  Download,
  FileSpreadsheet,
  Menu,
  RefreshCw,
  Search,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  MOBILE_OVERFLOW_NAV,
  MOBILE_PRIMARY_NAV,
  NAV_ITEMS,
} from '@/app/navigation';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { ToastRegion } from '@/components/ui/ToastRegion';
import { useSyncStatus } from '@/services/cloud/session';
import { account, learnerName } from '@/db/learners';
import { formatCivilDateDisplay, getTodayKolkataIsoDate } from '@/domain/date';
import { useActivePlan } from '@/hooks/useActivePlan';
import { usePwaStore } from '@/stores/pwaStore';
import { useUiStore } from '@/stores/uiStore';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const location = useLocation();
  const sync = useSyncStatus();
  const { activePlan, loading } = useActivePlan();
  const setCommandPaletteOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const mobileMoreOpen = useUiStore((s) => s.mobileMoreOpen);
  const setMobileMoreOpen = useUiStore((s) => s.setMobileMoreOpen);
  const installPrompt = usePwaStore((s) => s.installPrompt);
  const triggerInstall = usePwaStore((s) => s.triggerInstall);
  const needRefresh = usePwaStore((s) => s.needRefresh);
  const applyUpdate = usePwaStore((s) => s.applyUpdate);

  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const overflowPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    setMobileMoreOpen(false);
  }, [location.pathname, setMobileMoreOpen]);

  const currentNav = useMemo(
    () => NAV_ITEMS.find((item) => location.pathname.startsWith(item.path)) ?? NAV_ITEMS[0]!,
    [location.pathname],
  );

  const todayDisplay = useMemo(
    () => formatCivilDateDisplay(getTodayKolkataIsoDate()),
    [],
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] md:flex-row">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] md:flex">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <Link to="/today" className="flex items-center gap-3 no-underline">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--accent-jade)]/40 bg-[var(--bg-canvas)] text-[var(--accent-jade)]">
              <Sparkles aria-hidden="true" className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-[var(--text-primary)]">
                ASCEND
              </span>
              <span className="block font-mono text-[11px] text-[var(--text-muted)]">
                Placement preparation
              </span>
            </div>
          </Link>
        </div>

        <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <NavLink
                    to={item.path}
                    className={({ isActive }) =>
                      `tactile-transition flex items-center gap-3 rounded-lg border px-3 py-2 text-sm font-medium no-underline ${
                        isActive
                          ? 'border-[var(--accent-jade)]/45 bg-[var(--accent-jade-soft)] text-[var(--text-primary)]'
                          : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          aria-hidden="true"
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-[var(--accent-jade)]' : 'text-[var(--text-muted)]'
                          }`}
                        />
                        <span className="flex-1">{item.label}</span>
                        {isActive ? (
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full bg-[var(--accent-jade)]"
                          />
                        ) : null}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-4">
          {loading ? (
            <p className="font-mono text-xs text-[var(--text-muted)]">Loading workspace…</p>
          ) : activePlan ? (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {activePlan.plan_title}
              </p>
              <p className="mt-1 font-mono text-[11px] text-[var(--accent-jade)]">
                {activePlan.start_date} → {activePlan.end_date}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                {activePlan.days_count}d · {activePlan.dsa_language}
              </p>
            </div>
          ) : (
            <Link
              to="/settings#import"
              className="flex items-center justify-center gap-2 rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-amber-text)] no-underline hover:opacity-95"
            >
              <FileSpreadsheet aria-hidden="true" className="h-4 w-4" />
              Import Seed XLSX
            </Link>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="font-bold tracking-tight text-[var(--accent-jade)] md:hidden">
                ASCEND
              </span>
              <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1.5 text-sm">
                <Link
                  to="/today"
                  className="text-[var(--text-muted)] no-underline hover:text-[var(--text-primary)]"
                >
                  Ascend
                </Link>
                <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                <span className="font-semibold text-[var(--text-primary)]">
                  {currentNav.label}
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-2.5">
              <Link to="/learners" aria-label={account ? `Account, ${account.email}` : `Switch learner, ${learnerName()}`} className="max-w-32 truncate rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-jade)] no-underline hover:bg-[var(--bg-hover)]">
                {account ? (sync.problem ? "Sync paused" : sync.message) : learnerName()}
              </Link>
              {!account && <Link to="/learners" className="text-xs font-semibold text-[var(--accent-jade)] no-underline">Sign in</Link>}
              {needRefresh && applyUpdate ? (
                <button
                  type="button"
                  onClick={() => void applyUpdate()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-jade)] px-2.5 py-1 text-xs font-semibold text-slate-950 hover:brightness-110"
                >
                  <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                  Update Ready
                </button>
              ) : null}

              {installPrompt ? (
                <button
                  type="button"
                  onClick={() => void triggerInstall()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-jade)]/50 bg-[var(--accent-jade-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-jade)] hover:brightness-110"
                >
                  <Download aria-hidden="true" className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Install App</span>
                </button>
              ) : null}

              {isOffline ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-amber-text)]">
                  <WifiOff aria-hidden="true" className="h-3.5 w-3.5" />
                  Offline
                </span>
              ) : null}

              <span className="hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--text-muted)] sm:inline-block">
                IST · {todayDisplay}
              </span>

              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                aria-label="Open search and command palette (Ctrl+K)"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                <Search aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden sm:inline rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  Ctrl K
                </kbd>
              </button>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            {sync.problem && location.pathname !== '/learners' && (
              <Link to="/learners" className="mb-4 block rounded-lg bg-[var(--accent-amber-soft)] p-3 text-sm text-[var(--accent-amber-text)]">
                {sync.message} Open account settings →
              </Link>
            )}
            <ErrorBoundary>{children}</ErrorBoundary>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] md:hidden"
      >
        <ul className="grid grid-cols-5">
          {MOBILE_PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium no-underline ${
                      isActive ? 'text-[var(--accent-jade)]' : 'text-[var(--text-muted)]'
                    }`
                  }
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  <span>{item.shortLabel}</span>
                </NavLink>
              </li>
            );
          })}
          <li className="relative">
            <button
              type="button"
              aria-expanded={mobileMoreOpen}
              aria-controls="mobile-overflow-menu"
              onClick={() => setMobileMoreOpen(!mobileMoreOpen)}
              className="flex w-full flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium text-[var(--text-muted)]"
            >
              {mobileMoreOpen ? (
                <X aria-hidden="true" className="h-4 w-4 text-[var(--accent-jade)]" />
              ) : (
                <Menu aria-hidden="true" className="h-4 w-4" />
              )}
              <span>More</span>
            </button>
          </li>
        </ul>

        {mobileMoreOpen ? (
          <div
            ref={overflowPopoverRef}
            id="mobile-overflow-menu"
            className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3"
          >
            <ul className="grid grid-cols-2 gap-2">
              {MOBILE_OVERFLOW_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <NavLink
                      to={item.path}
                      className={({ isActive }) =>
                        `flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium no-underline ${
                          isActive
                            ? 'border-[var(--accent-jade)]/50 bg-[var(--accent-jade-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        }`
                      }
                    >
                      <Icon aria-hidden="true" className="h-4 w-4 text-[var(--accent-jade)]" />
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </nav>

      <CommandPalette />
      <ToastRegion />
    </div>
  );
}
