import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/sidebar/Sidebar';
import { AppHeader } from '../components/ui/AppHeader';
import { ErrorBoundary, PageErrorScreen } from '../components/common/ErrorBoundary';

export function AppLayout() {
  const location = useLocation();
  return (
    <div className="min-h-screen" style={{ background: 'var(--rover-bg)' }}>
      <Sidebar />
      <main className="ml-[90px]">
        <AppHeader />
        {/* Per-page safety net. Resets automatically when the user navigates
            to a different path, so a stuck error never blocks the rest of
            the app. Header and sidebar live outside the boundary so they
            stay usable when a page crashes. */}
        <ErrorBoundary
          resetKey={location.pathname}
          fallback={({ reset }) => <PageErrorScreen reset={reset} />}
        >
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}
