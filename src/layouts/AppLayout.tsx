import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/sidebar/Sidebar';
import { AppHeader } from '../components/ui/AppHeader';

export function AppLayout() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--rover-bg)' }}>
      <Sidebar />
      <main className="ml-[90px]">
        <AppHeader />
        <Outlet />
      </main>
    </div>
  );
}
