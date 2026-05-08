import { Link, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

interface NavItemProps {
  to: string;
  icon: LucideIcon;
  label: string;
  exact?: boolean;
}

export function NavItem({ to, icon: Icon, label, exact }: NavItemProps) {
  const location = useLocation();
  const isActive = exact
    ? location.pathname === to
    : location.pathname.startsWith(to);

  return (
    <Link
      to={to}
      className="nav-item group flex flex-col items-center gap-1 py-1.5 px-1 rounded-2xl transition-all duration-200 w-[56px]"
      style={{ color: isActive ? '#ff6b35' : 'var(--rover-text-tertiary)' }}
    >
      <div
        className="nav-icon-circle w-9 h-9 flex items-center justify-center rounded-full transition-all duration-300"
        style={{
          background: isActive ? 'rgba(255, 107, 53, 0.15)' : undefined,
          boxShadow: isActive ? '0 0 12px rgba(255, 107, 53, 0.3)' : undefined,
        }}
      >
        <Icon size={17} strokeWidth={1.6} />
      </div>
      <span className="nav-label text-[9px] font-medium leading-[1.15] transition-colors duration-300 text-center px-0.5">{label}</span>
    </Link>
  );
}
