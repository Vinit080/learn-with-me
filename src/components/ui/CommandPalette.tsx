import { ArrowRight, FileSpreadsheet, Search, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NAV_ITEMS } from '@/app/navigation';
import { useActivePlan } from '@/hooks/useActivePlan';
import { useUiStore } from '@/stores/uiStore';

interface PaletteEntry {
  id: string;
  category: 'Route' | 'Node' | 'Task' | 'Resource';
  title: string;
  subtitle: string;
  action: () => void;
}

export function CommandPalette() {
  const open = useUiStore((s) => s.commandPaletteOpen);
  const setOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const navigate = useNavigate();
  const { nodes, tasks, resources } = useActivePlan();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useUiStore.getState().commandPaletteOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery('');
      setActiveIndex(0);
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      window.requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteEntry[] = [];

    for (const item of NAV_ITEMS) {
      list.push({
        id: `route-${item.id}`,
        category: 'Route',
        title: item.label,
        subtitle: item.description,
        action: () => {
          navigate(item.path);
          setOpen(false);
        },
      });
    }

    list.push({
      id: 'action-import',
      category: 'Route',
      title: 'Import Canonical XLSX Workbook',
      subtitle: 'Open Settings & Importer to validate and load Ascend plan',
      action: () => {
        navigate('/settings#import');
        setOpen(false);
      },
    });

    for (const node of nodes) {
      list.push({
        id: `node-${node.node_id}`,
        category: 'Node',
        title: node.title,
        subtitle: `${node.track.toUpperCase()} · ${node.kind} · ${node.node_id}`,
        action: () => {
          navigate(`/roadmap?node=${encodeURIComponent(node.node_id)}`);
          setOpen(false);
        },
      });
    }

    for (const task of tasks) {
      list.push({
        id: `task-${task.task_id}`,
        category: 'Task',
        title: task.title,
        subtitle: `${task.task_type} · ${task.scheduled_date} · ${task.task_id}`,
        action: () => {
          navigate(`/today?date=${encodeURIComponent(task.scheduled_date)}&task=${encodeURIComponent(task.task_id)}`);
          setOpen(false);
        },
      });
    }

    for (const res of resources) {
      list.push({
        id: `res-${res.resource_id}`,
        category: 'Resource',
        title: res.title,
        subtitle: `${res.type} · ${res.url}`,
        action: () => {
          window.open(res.url, '_blank', 'noopener,noreferrer');
          setOpen(false);
        },
      });
    }

    if (!q) return list.slice(0, 12);
    return list
      .filter(
        (entry) =>
          entry.title.toLowerCase().includes(q) ||
          entry.subtitle.toLowerCase().includes(q) ||
          entry.category.toLowerCase().includes(q),
      )
      .slice(0, 18);
  }, [query, nodes, tasks, resources, navigate, setOpen]);

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="max-w-xl"
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutsideDialog(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutsideDialog(e)) {
          setOpen(false);
        }
        pressedOutsideRef.current = false;
      }}
      onCancel={(e) => {
        e.preventDefault();
        setOpen(false);
      }}
      onClose={() => {
        if (open) setOpen(false);
      }}
    >
      <div className="flex flex-col">
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search aria-hidden="true" className="h-4 w-4 text-[var(--accent-jade)]" />
          <h1 id={titleId} className="visually-hidden">
            Command palette and local search
          </h1>
          <label htmlFor="command-palette-input" className="visually-hidden">
            Search pages, roadmap nodes, tasks, and resources
          </label>
          <input
            ref={inputRef}
            id="command-palette-input"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => (entries.length ? (prev + 1) % entries.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  entries.length ? (prev - 1 + entries.length) % entries.length : 0,
                );
              } else if (e.key === 'Enter' && entries[activeIndex]) {
                e.preventDefault();
                entries[activeIndex]!.action();
              }
            }}
            placeholder="Jump to view, node, task ID, or resource..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close command palette"
            onClick={() => setOpen(false)}
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {entries.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-[var(--text-muted)]">
              <FileSpreadsheet aria-hidden="true" className="h-6 w-6 text-[var(--text-muted)]" />
              <p>No matching routes or imported items for &ldquo;{query}&rdquo;.</p>
            </div>
          ) : (
            <ul className="space-y-1">
              {entries.map((entry, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={entry.action}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm ${
                        isSelected
                          ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--accent-jade)]'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent-jade)]">
                            {entry.category}
                          </span>
                          <span className="truncate font-medium">{entry.title}</span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                          {entry.subtitle}
                        </p>
                      </div>
                      <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-xs text-[var(--text-muted)]">
          <span>Use ↑/↓ to navigate, Enter to select</span>
          <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px]">
            Esc
          </kbd>
        </div>
      </div>
    </dialog>
  );
}
