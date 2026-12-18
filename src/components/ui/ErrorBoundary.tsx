import { AlertTriangle, RotateCw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected UI error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Ascend UI ErrorBoundary caught error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-8 max-w-xl rounded-xl border border-[var(--accent-danger)] bg-[var(--bg-surface)] p-6"
        >
          <div className="flex items-center gap-3 text-[var(--accent-danger)]">
            <AlertTriangle aria-hidden="true" className="h-5 w-5" />
            <h2 className="text-base font-semibold">Something went wrong in this view</h2>
          </div>
          <p className="mt-2 text-sm text-[var(--text-muted)]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-sm font-semibold text-[var(--accent-jade-fg)]"
          >
            <RotateCw aria-hidden="true" className="h-4 w-4" />
            Retry view
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
