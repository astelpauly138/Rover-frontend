import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ChevronRight } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';

export interface SearchSuggestion {
  id: string;
  label: string;
  sub?: string;
  to: string;
}

interface HeaderProps {
  title: string;
  search: string;
  onSearchChange: (value: string) => void;
  placeholder?: string;
  suggestions?: SearchSuggestion[];
}

export function Header({ title, search, onSearchChange, placeholder = 'Search', suggestions = [] }: HeaderProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleChange = (val: string) => {
    onSearchChange(val);
    setShowDropdown(val.trim().length >= 1);
  };

  const handleSelect = (to: string) => {
    setShowDropdown(false);
    onSearchChange('');
    navigate(to);
  };

  return (
    <div className="flex items-center justify-between px-6 py-4">
      <h2 className="text-[15px] font-medium" style={{ color: 'var(--rover-text)' }}>{title}</h2>
      <div className="relative" ref={dropdownRef}>
        <div
          style={{
            background: 'var(--rover-glass)',
            backdropFilter: 'blur(34px)',
            WebkitBackdropFilter: 'blur(34px)',
            borderRadius: '50px',
            border: '1px solid var(--rover-glass-border)',
          }}
        >
          <Search size={13} className="absolute left-3.5 top-[50%] -translate-y-1/2 z-10" style={{ color: 'var(--rover-text-tertiary)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => handleChange(e.target.value)}
            onFocus={() => search.trim().length >= 1 && suggestions.length > 0 && setShowDropdown(true)}
            placeholder={placeholder}
            className="w-56 pl-9 pr-12 py-[7px] bg-transparent rounded-[50px] text-[13px] focus:outline-none"
            style={{ color: 'var(--rover-text)', '--tw-placeholder-opacity': '1' } as React.CSSProperties}
          />
          <kbd className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-normal" style={{ color: 'var(--rover-text-tertiary)' }}>
            ⌘K
          </kbd>
        </div>

        {showDropdown && suggestions.length > 0 && (
          <div
            className="absolute top-full mt-2 right-0 w-72 rounded-2xl overflow-hidden z-50 max-h-64 overflow-y-auto"
            style={glassCardStyle}
          >
            {suggestions.slice(0, 8).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelect(s.to)}
                className="w-full flex items-center justify-between px-4 py-2.5 transition-colors text-left"
                style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-medium truncate" style={{ color: 'var(--rover-text)' }}>{s.label}</p>
                  {s.sub && (
                    <p className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)' }}>{s.sub}</p>
                  )}
                </div>
                <ChevronRight size={13} className="shrink-0 ml-2" style={{ color: 'var(--rover-text-tertiary)' }} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
