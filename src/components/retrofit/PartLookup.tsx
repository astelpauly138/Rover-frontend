import { useState, useRef, useEffect } from 'react';
import { Search, ArrowRight, Loader2, Sparkles, AlertCircle, X, ChevronRight } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import { useTheme } from '../../context/ThemeContext';
import type { BOMItem } from '../../data/retrofit';
import { LifecycleBadge } from './LifecycleBadge';

// BOM items are now user-uploaded and persisted in Supabase via `useBomItems`.
// Until that flow exists, PartLookup operates over an empty list — UI stays
// functional but the search will surface no matches.
const mockBOMData: BOMItem[] = [];

interface PartLookupProps {
  onPartFound: (item: BOMItem) => void;
  onPartMissing: (query: string) => void;
}

export function PartLookup({ onPartFound, onPartMissing }: PartLookupProps) {
  const [query, setQuery] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [notFound, setNotFound] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const wrapperRef = useRef<HTMLFormElement>(null);

  const { theme } = useTheme();

  const dropdownStyle: React.CSSProperties = {
    background: theme === 'dark' ? '#1f1f1f' : '#ffffff',
    border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
    boxShadow: theme === 'dark' ? '0 8px 24px rgba(0, 0, 0, 0.5)' : '0 8px 24px rgba(0, 0, 0, 0.12)',
  };

  const trimmed = query.trim().toLowerCase();
  const suggestions =
    trimmed.length >= 2
      ? mockBOMData
          .filter(
            (item) =>
              item.originalPartNumber.toLowerCase().includes(trimmed) ||
              item.originalName.toLowerCase().includes(trimmed) ||
              item.manufacturer.toLowerCase().includes(trimmed),
          )
          .slice(0, 5)
      : [];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const executeAnalysis = (item: BOMItem) => {
    setAnalyzing(true);
    setShowSuggestions(false);
    // Simulate Rover running the analysis pipeline (3s for mock data)
    setTimeout(() => {
      setAnalyzing(false);
      onPartFound(item);
    }, 3000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed || analyzing) return;

    // Exact match first
    const exact = mockBOMData.find(
      (i) =>
        i.originalPartNumber.toLowerCase() === trimmed ||
        i.recommendedPartNumber?.toLowerCase() === trimmed,
    );
    if (exact) {
      executeAnalysis(exact);
      return;
    }

    // Partial match — take the top suggestion
    if (suggestions.length > 0) {
      executeAnalysis(suggestions[0]!);
      return;
    }

    // Nothing matched
    setNotFound(query.trim());
    onPartMissing(query.trim());
  };

  const handleSelect = (item: BOMItem) => {
    // Just populate the input — don't auto-analyze
    setQuery(item.originalPartNumber);
    setShowSuggestions(false);
    setNotFound(null);
  };

  const handleInputChange = (val: string) => {
    setQuery(val);
    setNotFound(null);
    setShowSuggestions(val.trim().length >= 2);
  };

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
          Enter a model number or product name — Rover will check lifecycle status, find replacements, and calculate ROI instantly.
        </p>

        <form onSubmit={handleSubmit} className="relative" ref={wrapperRef}>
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
              onChange={(e) => handleInputChange(e.target.value)}
              onFocus={() => trimmed.length >= 2 && setShowSuggestions(true)}
              placeholder="e.g. 6ES7 315-2AG10-0AB0 or SIMATIC S7-300"
              disabled={analyzing}
              className="w-full pl-10 pr-28 py-2.5 bg-transparent rounded-xl text-[13px] focus:outline-none disabled:opacity-60"
              style={{ color: 'var(--rover-text)' }}
            />
            <button
              type="submit"
              disabled={!trimmed || analyzing}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-rover-accent hover:bg-rover-accent-hover text-white rounded-lg transition-colors text-[12px] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {analyzing ? (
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

          {/* Suggestions dropdown */}
          {showSuggestions && suggestions.length > 0 && !analyzing && (
            <div
              className="absolute top-full mt-1.5 w-full rounded-xl overflow-hidden z-50"
              style={dropdownStyle}
            >
              {suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
                  style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[12px] font-mono"
                        style={{ color: 'var(--rover-text)' }}
                      >
                        {item.originalPartNumber}
                      </span>
                      <LifecycleBadge status={item.lifecycle} />
                    </div>
                    <p
                      className="text-[11px] mt-0.5 truncate"
                      style={{ color: 'var(--rover-text-tertiary)' }}
                    >
                      {item.originalName} · {item.manufacturer}
                    </p>
                  </div>
                  <ChevronRight
                    size={13}
                    className="shrink-0 ml-2"
                    style={{ color: 'var(--rover-text-tertiary)' }}
                  />
                </button>
              ))}
            </div>
          )}

          {/* Empty-dropdown (no matches while typing) */}
          {showSuggestions &&
            trimmed.length >= 2 &&
            suggestions.length === 0 &&
            !analyzing && (
              <div
                className="absolute top-full mt-1.5 w-full rounded-xl overflow-hidden z-50 px-4 py-3"
                style={dropdownStyle}
              >
                <p
                  className="text-[12px] text-center"
                  style={{ color: 'var(--rover-text-tertiary)' }}
                >
                  No matching parts. Press Analyze to check our full catalog.
                </p>
              </div>
            )}
        </form>

        {/* Analyzing progress */}
        {analyzing && (
          <div className="mt-3 flex items-center gap-2 text-[11px]" style={{ color: 'var(--rover-text-secondary)' }}>
            <Loader2 size={11} className="animate-spin text-rover-accent" />
            <span>Rover is checking lifecycle status, compatibility, and ROI metrics...</span>
          </div>
        )}

        {/* Not found message */}
        {notFound && !analyzing && (
          <div className="mt-3 flex items-start justify-between gap-3 px-3 py-2.5 rounded-xl bg-red-400/10">
            <div className="flex items-start gap-2">
              <AlertCircle size={13} className="text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-[12px] font-medium text-red-400">
                  Part not in our database
                </p>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
                  "{notFound}" wasn't found. Try uploading a BOM file below or adjust your query.
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setNotFound(null);
                setQuery('');
              }}
              className="text-red-400 hover:text-red-300 shrink-0"
            >
              <X size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
