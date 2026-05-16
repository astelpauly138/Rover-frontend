import { useEffect, useRef, useState } from 'react';
import { Search, ArrowRight, Loader2, Sparkles, ChevronRight } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import { useTheme } from '../../context/ThemeContext';
import {
  useRetrofitSuggestions,
  type RetrofitSuggestion,
} from '../../hooks/use-retrofit-suggestions';
import { LifecycleBadge } from './LifecycleBadge';
import type { LifecycleStatus } from '../../data/retrofit';

interface PartLookupProps {
  /** Submit a free-text query (raw input or selected suggestion). */
  onSubmit: (query: string) => void;
  /** True while the parent is awaiting /retrofit. Disables the input. */
  isAnalyzing: boolean;
  /** Hard-disable (e.g. backend not connected). */
  disabled?: boolean;
}

function asLifecycleStatus(lc: string): LifecycleStatus {
  return lc === 'active' || lc === 'end-of-life' || lc === 'discontinued' ? lc : 'active';
}

export function PartLookup({ onSubmit, isAnalyzing, disabled = false }: PartLookupProps) {
  const [query, setQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const { theme } = useTheme();
  const trimmed = query.trim();
  const inert = isAnalyzing || disabled;

  const dropdownStyle: React.CSSProperties = {
    background: theme === 'dark' ? '#1f1f1f' : '#ffffff',
    border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
    boxShadow:
      theme === 'dark' ? '0 8px 24px rgba(0, 0, 0, 0.5)' : '0 8px 24px rgba(0, 0, 0, 0.12)',
  };

  const suggestionsQuery = useRetrofitSuggestions(query);
  const suggestions: RetrofitSuggestion[] = suggestionsQuery.data ?? [];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const submit = (text: string) => {
    if (!text || inert) return;
    onSubmit(text);
    setQuery('');
    setShowDropdown(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit(trimmed);
  };

  const handleSelect = (s: RetrofitSuggestion) => {
    submit(s.manufacturer_part_number);
  };

  const dropdownVisible =
    showDropdown && trimmed.length >= 2 && !isAnalyzing && !disabled;

  return (
    <div className="rounded-2xl relative z-20" style={glassCardStyle}>
      <div className="px-5 py-4">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={14} className="text-rover-accent" />
          <h3 className="text-[13px] font-semibold" style={{ color: 'var(--rover-text)' }}>
            Ask Rover to analyze a part
          </h3>
        </div>
        <p className="text-[11px] mb-3" style={{ color: 'var(--rover-text-tertiary)' }}>
          Start typing a part number — pick a product from the suggestions and Rover will compare
          it against the closest replacement.
        </p>

        <form onSubmit={handleSubmit} className="relative" ref={formRef}>
          <div
            className="relative"
            style={{
              background: 'var(--rover-surface)',
              borderRadius: '12px',
              border: '1px solid var(--rover-glass-border)',
            }}
          >
            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--rover-text-tertiary)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => trimmed.length >= 2 && setShowDropdown(true)}
              placeholder='e.g. "EP9224-2037" or "KL1124"'
              disabled={inert}
              className="w-full pl-10 pr-28 py-2.5 bg-transparent rounded-xl text-[13px] focus:outline-none disabled:opacity-60"
              style={{ color: 'var(--rover-text)' }}
            />
            <button
              type="submit"
              disabled={!trimmed || inert}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-rover-accent hover:bg-rover-accent-hover text-white rounded-lg transition-colors text-[12px] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 size={12} className="animate-spin" />
                  Analyzing
                </>
              ) : (
                <>
                  Analyze
                  <ArrowRight size={12} />
                </>
              )}
            </button>
          </div>

          {dropdownVisible && (
            <div
              className="absolute top-full mt-1.5 w-full rounded-xl overflow-hidden z-50"
              style={dropdownStyle}
            >
              {suggestionsQuery.isFetching && suggestions.length === 0 && (
                <div
                  className="px-4 py-3 text-[12px] text-center"
                  style={{ color: 'var(--rover-text-tertiary)' }}
                >
                  Searching catalog…
                </div>
              )}

              {suggestions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelect(s)}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
                  style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[12px] font-mono font-semibold"
                        style={{ color: 'var(--rover-text)' }}
                      >
                        {s.manufacturer_part_number}
                      </span>
                      <LifecycleBadge status={asLifecycleStatus(s.lifecycle)} />
                    </div>
                    <p
                      className="text-[11px] mt-0.5 truncate"
                      style={{ color: 'var(--rover-text-tertiary)' }}
                    >
                      {s.name}
                    </p>
                  </div>
                  <ChevronRight
                    size={13}
                    className="shrink-0 ml-2"
                    style={{ color: 'var(--rover-text-tertiary)' }}
                  />
                </button>
              ))}

              {!suggestionsQuery.isFetching && suggestions.length === 0 && (
                <div
                  className="px-4 py-3 text-[12px] text-center"
                  style={{ color: 'var(--rover-text-tertiary)' }}
                >
                  No matches yet — press Analyze to send the raw query.
                </div>
              )}
            </div>
          )}
        </form>

      </div>
    </div>
  );
}
