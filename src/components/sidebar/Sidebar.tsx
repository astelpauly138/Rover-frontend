import { Home, Package, Wrench, FolderKanban } from 'lucide-react';
import { NavItem } from './NavItem';
import { UserMenu } from './UserMenu';
import logoIcon from '../../assets/Logo.png';

export function Sidebar() {
  return (
    <div className="fixed left-3 top-3 bottom-3 z-40 w-[72px] flex">
      <aside
        className="w-full flex flex-col items-center py-5 gap-5"
        style={{
          background: 'var(--rover-glass)',
          backdropFilter: 'blur(34px)',
          WebkitBackdropFilter: 'blur(34px)',
          borderRadius: '50px',
          border: '1px solid var(--rover-glass-border)',
        }}
      >
        <img src={logoIcon} alt="Rover IQ" className="w-10 h-10 object-contain" />

        <nav className="flex-1 flex flex-col items-center gap-3">
          <NavItem to="/" icon={Home} label="Home" exact />
          <NavItem to="/inventory" icon={Package} label="Inventory" />
          <NavItem to="/retrofit" icon={Wrench} label="Retrofit Studio" />
          <NavItem to="/project-studio" icon={FolderKanban} label="Project Studio" />
        </nav>

        <UserMenu />
      </aside>
    </div>
  );
}
