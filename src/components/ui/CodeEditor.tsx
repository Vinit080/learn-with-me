import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { java } from '@codemirror/lang-java';
import { javascript } from '@codemirror/lang-javascript';
import { sql } from '@codemirror/lang-sql';
import { bracketMatching, indentOnInput } from '@codemirror/language';
import { Compartment, EditorState } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorView, keymap, lineNumbers, placeholder as cmPlaceholder } from '@codemirror/view';
import { useEffect, useRef } from 'react';
import { useUiStore } from '@/stores/uiStore';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: 'java' | 'sql' | 'javascript';
  ariaLabel: string;
  placeholder?: string;
  onRunShortcut?: () => void;
}

export function CodeEditor({
  value,
  onChange,
  language,
  ariaLabel,
  placeholder,
  onRunShortcut,
}: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRunShortcut);
  const colorScheme = useUiStore((s) => s.colorScheme);
  const langCompartmentRef = useRef(new Compartment());
  const themeCompartmentRef = useRef(new Compartment());

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onRunRef.current = onRunShortcut;
  }, [onRunShortcut]);

  const getLangExt = (lang: 'java' | 'sql' | 'javascript') => {
    if (lang === 'java') return java();
    if (lang === 'sql') return sql();
    return javascript({ typescript: true });
  };

  const getThemeExt = (scheme: string) => {
    const prefersDark =
      scheme === 'dark' ||
      (scheme === 'light dark' &&
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches);

    const baseTheme = EditorView.theme({
      '&': {
        height: '100%',
        fontSize: '13px',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      },
      '.cm-scroller': {
        overflow: 'auto',
        lineHeight: '1.55',
      },
      '.cm-gutters': {
        backgroundColor: 'var(--bg-surface)',
        borderRight: '1px solid var(--border-subtle)',
        color: 'var(--text-muted)',
      },
      '.cm-content': {
        padding: '12px 0',
      },
      '&.cm-focused': {
        outline: 'none',
      },
    });

    return prefersDark ? [oneDark, baseTheme] : [baseTheme];
  };

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        history(),
        indentOnInput(),
        bracketMatching(),
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              onRunRef.current?.();
              return Boolean(onRunRef.current);
            },
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
        placeholder ? cmPlaceholder(placeholder) : [],
        langCompartmentRef.current.of(getLangExt(language)),
        themeCompartmentRef.current.of(getThemeExt(colorScheme)),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Mount once per component instance (parent keys on task/tab if resetting)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: [
        langCompartmentRef.current.reconfigure(getLangExt(language)),
        themeCompartmentRef.current.reconfigure(getThemeExt(colorScheme)),
      ],
    });
  }, [language, colorScheme]);

  return <div ref={containerRef} className="h-full w-full overflow-hidden" />;
}
