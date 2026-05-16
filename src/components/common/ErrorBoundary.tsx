import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  /** Fallback UI shown when a child throws. Either a node, or a render
   *  function that receives the caught error + a reset callback. */
  fallback:
    | ReactNode
    | ((args: { error: Error; reset: () => void }) => ReactNode);
  /** When this value changes, the boundary auto-clears its error state.
   *  Pass the current pathname to reset on route navigation. */
  resetKey?: string | number;
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Hook up to Sentry / similar monitoring here when we add it.
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      const { fallback } = this.props;
      return typeof fallback === 'function'
        ? fallback({ error: this.state.error, reset: this.reset })
        : fallback;
    }
    return this.props.children;
  }
}

/** Full-page fallback for catastrophic crashes — used at the root in App.tsx.
 *  Lives ABOVE BrowserRouter, so no <Link> here — just a hard reload. */
export function AppErrorScreen() {
  return (
    <div
      className="min-h-screen flex items-center justify-center px-6"
      style={{ background: 'var(--rover-bg, #0a0a0a)' }}
    >
      <div className="max-w-md text-center">
        <div className="w-12 h-12 mx-auto mb-4 rounded-2xl flex items-center justify-center bg-red-500/10 text-red-400">
          <AlertTriangle size={22} />
        </div>
        <h1
          className="text-[20px] font-semibold mb-2"
          style={{ color: 'var(--rover-text, #fff)' }}
        >
          Something went wrong
        </h1>
        <p
          className="text-[13px] mb-6"
          style={{ color: 'var(--rover-text-tertiary, #999)' }}
        >
          The app hit an unexpected error. Refreshing usually fixes it.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rover-accent hover:bg-rover-accent-hover text-white text-[13px] font-medium transition-colors"
        >
          <RefreshCw size={14} />
          Refresh the app
        </button>
      </div>
    </div>
  );
}

/** Per-page fallback — used in AppLayout around <Outlet>. Header/sidebar
 *  stay visible so the user can navigate away. */
export function PageErrorScreen({ reset }: { reset: () => void }) {
  return (
    <div className="px-6 py-12">
      <div className="max-w-md mx-auto text-center">
        <div className="w-10 h-10 mx-auto mb-3 rounded-xl flex items-center justify-center bg-red-500/10 text-red-400">
          <AlertTriangle size={18} />
        </div>
        <h2
          className="text-[16px] font-semibold mb-1"
          style={{ color: 'var(--rover-text)' }}
        >
          Something went wrong on this page
        </h2>
        <p
          className="text-[12px] mb-5"
          style={{ color: 'var(--rover-text-tertiary)' }}
        >
          Try again, or jump to another section using the sidebar.
        </p>
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={reset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rover-accent hover:bg-rover-accent-hover text-white text-[12px] font-medium transition-colors"
          >
            <RefreshCw size={12} />
            Try again
          </button>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors"
            style={{
              background: 'var(--rover-surface)',
              color: 'var(--rover-text-secondary)',
              border: '1px solid var(--rover-glass-border)',
            }}
          >
            <Home size={12} />
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
