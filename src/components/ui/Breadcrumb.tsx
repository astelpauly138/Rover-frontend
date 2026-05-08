import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav className="flex items-center gap-1 text-[12px]">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight size={11} style={{ color: 'var(--rover-text-tertiary)' }} />}
          {item.to ? (
            <Link to={item.to} className="transition-colors" style={{ color: 'var(--rover-text-tertiary)' }}>
              {item.label}
            </Link>
          ) : (
            <span style={{ color: 'var(--rover-text-secondary)' }}>{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
