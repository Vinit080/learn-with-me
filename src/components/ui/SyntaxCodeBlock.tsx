import { Fragment } from 'react';

const KEYWORDS = new Set([
  'public', 'private', 'protected', 'class', 'interface', 'extends', 'implements',
  'return', 'if', 'else', 'for', 'while', 'new', 'import', 'from', 'export',
  'const', 'let', 'var', 'function', 'async', 'await', 'try', 'catch', 'throw',
  'def', 'with', 'as', 'in', 'not', 'and', 'or', 'true', 'false', 'null', 'None',
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'GROUP', 'BY',
  'ORDER', 'HAVING', 'LIMIT', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET',
  'DELETE', 'CREATE', 'TABLE', 'INDEX', 'ON', 'OVER', 'PARTITION', 'AS', 'WITH',
  'BEGIN', 'COMMIT', 'ROLLBACK', 'COUNT', 'SUM', 'AVG', 'DENSE_RANK', 'COALESCE',
  'func', 'struct', 'val', 'fun', 'suspend',
]);

const TOKEN_RE =
  /(\/\/[^\n]*|--[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

export function SyntaxCodeBlock({ code }: { code: string }) {
  const lines = code.split('\n');

  return (
    <pre className="overflow-x-auto bg-[var(--bg-canvas)] p-4 font-mono text-xs leading-6 text-[var(--text-primary)]">
      <code>
        {lines.map((line, lineIdx) => {
          const parts: Array<{ text: string; cls: string }> = [];
          let last = 0;
          for (const match of line.matchAll(TOKEN_RE)) {
            const mIdx = match.index ?? 0;
            if (mIdx > last) {
              parts.push({ text: line.slice(last, mIdx), cls: '' });
            }
            const tok = match[0]!;
            let cls = '';
            if (tok.startsWith('//') || tok.startsWith('--') || tok.startsWith('#')) {
              cls = 'text-slate-400 italic';
            } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) {
              cls = 'text-amber-300';
            } else if (/^\d/.test(tok)) {
              cls = 'text-purple-300';
            } else if (KEYWORDS.has(tok) || KEYWORDS.has(tok.toUpperCase())) {
              cls = 'text-[var(--accent-jade)] font-semibold';
            } else if (/^[A-Z][A-Za-z0-9_]+$/.test(tok)) {
              cls = 'text-sky-300';
            }
            parts.push({ text: tok, cls });
            last = mIdx + tok.length;
          }
          if (last < line.length) {
            parts.push({ text: line.slice(last), cls: '' });
          }

          return (
            <div key={lineIdx} className="flex gap-4">
              <span
                aria-hidden="true"
                className="w-6 shrink-0 select-none text-right text-[11px] text-[var(--text-muted)] opacity-60"
              >
                {lineIdx + 1}
              </span>
              <span className="min-w-0 flex-1 whitespace-pre">
                {parts.map((p, idx) => (
                  <Fragment key={idx}>
                    {p.cls ? <span className={p.cls}>{p.text}</span> : p.text}
                  </Fragment>
                ))}
              </span>
            </div>
          );
        })}
      </code>
    </pre>
  );
}
