import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, ArrowRight, Package, Building2, Layers, Bot, Newspaper, ChevronRight, X, ExternalLink } from 'lucide-react';
import { useNews } from '../../hooks/queries/use-news';
import { useHomeStats, useCategoryNames, useProductSearch, useManufacturers } from '../../hooks/queries/use-home-stats';
import { glassStyle, glassCardStyle } from '../../styles/glass';


export function HomePage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const newsQuery = useNews();
  const statsQuery = useHomeStats();
  const categoryNamesQuery = useCategoryNames();
  const { data: manufacturers } = useManufacturers();
  const searchQuery = useProductSearch(debouncedSearch);

  const news = newsQuery.data ?? [];
  const stats = statsQuery.data;
  const categoryNames = categoryNamesQuery.data ?? [];
  const suggestions = searchQuery.data ?? [];

  // Debounce: update debouncedSearch 300ms after user stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (val: string) => {
    setSearch(val);
    setNotFound(false);
    setShowDropdown(val.trim().length >= 2);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!search.trim()) return;
    if (suggestions.length > 0) {
      navigate(`/inventory/product/${suggestions[0].id}`);
      setShowDropdown(false);
    } else {
      setNotFound(true);
      setShowDropdown(false);
    }
  };

  const handleSelect = (productId: string) => {
    setShowDropdown(false);
    navigate(`/inventory/product/${productId}`);
  };

  return (
    <div className="h-[calc(100vh-70px)] flex flex-col px-6 py-3 overflow-hidden">
      {/* Hero Search — prominent */}
      <div className="text-center pt-8 pb-6">
        <h1 className="text-[36px] font-bold tracking-tight leading-tight" style={{ color: 'var(--rover-text)' }}>
          Find any part, instantly.
        </h1>
        <p className="text-[14px] mt-2" style={{ color: 'var(--rover-text-tertiary)' }}>
          Search across {stats?.vendor_count ?? 0} vendors and {stats?.product_count ?? 0}+ industrial automation products
        </p>

        <form onSubmit={handleSearch} className="mt-6 flex justify-center">
          <div className="relative w-full max-w-xl" ref={dropdownRef}>
            <div className="rounded-[50px]" style={glassStyle}>
              <Search size={16} className="absolute left-5 top-[16px] z-10" style={{ color: 'var(--rover-text-tertiary)' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => handleInputChange(e.target.value)}
                onFocus={() => search.trim().length >= 2 && setShowDropdown(true)}
                placeholder="Search by part number, name, or keyword..."
                className="w-full pl-12 pr-14 py-4 bg-transparent rounded-[50px] text-[14px] focus:outline-none relative z-10"
                style={{ color: 'var(--rover-text)' }}
              />
              <button
                type="submit"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 bg-rover-accent hover:bg-rover-accent-hover rounded-full flex items-center justify-center transition-colors z-10"
              >
                <ArrowRight size={16} className="text-white" />
              </button>
            </div>

            {showDropdown && suggestions.length > 0 && (
              <div className="absolute top-full mt-2 w-full rounded-2xl overflow-hidden z-50" style={glassCardStyle}>
                {suggestions.map((p) => {
                  const mfr = manufacturers?.find((m) => m.id === p.manufacturer_id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelect(p.id)}
                      className="w-full flex items-center justify-between px-4 py-2.5 transition-colors text-left"
                      style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium truncate" style={{ color: 'var(--rover-text)' }}>{p.name}</p>
                        <p className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)' }}>{p.manufacturer_part_number}{mfr ? ` · ${mfr.name}` : ''}</p>
                      </div>
                      <ChevronRight size={13} style={{ color: 'var(--rover-text-tertiary)' }} />
                    </button>
                  );
                })}
              </div>
            )}

            {showDropdown && search.trim().length >= 2 && suggestions.length === 0 && !searchQuery.isLoading && (
              <div className="absolute top-full mt-2 w-full rounded-2xl overflow-hidden z-50 px-4 py-3" style={glassCardStyle}>
                <p className="text-[12px] text-center" style={{ color: 'var(--rover-text-tertiary)' }}>No products found for "{search}"</p>
              </div>
            )}
          </div>
        </form>

        {notFound && (
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-400/10 text-red-400 text-[12px]">
            <span>Product details not available for "{search}"</span>
            <button onClick={() => { setNotFound(false); setSearch(''); }} className="hover:text-red-300 transition-colors">
              <X size={13} />
            </button>
          </div>
        )}

        {!notFound && categoryNames.length > 0 && (
          <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
            {categoryNames.map((cat) => (
              <Link
                key={cat.id}
                to={`/inventory/category/${cat.id}`}
                className="px-3.5 py-[5px] rounded-full text-[12px] transition-all"
                style={{ background: 'var(--rover-surface)', color: 'var(--rover-text-tertiary)' }}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        {[
          { to: '/inventory?view=all', icon: Package, count: stats?.product_count ?? 0, label: 'Products' },
          { to: '/inventory?view=vendor', icon: Building2, count: stats?.vendor_count ?? 0, label: 'Vendors' },
          { to: '/inventory?view=category', icon: Layers, count: stats?.category_count ?? 0, label: 'Categories' },
        ].map((stat) => (
          <Link key={stat.label} to={stat.to} className="rounded-2xl px-4 py-2.5 transition-all" style={glassCardStyle}>
            <div className="flex items-center gap-2.5">
              <stat.icon size={14} className="text-rover-accent" />
              <div>
                <p className="text-[16px] font-semibold leading-none" style={{ color: 'var(--rover-text)' }}>{stat.count}</p>
                <p className="text-[10px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>{stat.label}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Bottom: Ask Rover + News */}
      <div className="flex-1 grid grid-cols-[1fr_280px] gap-3 min-h-0">
        <div className="flex flex-col gap-2 min-h-0">
          <HomeAskRoverMini />
        </div>

        <div className="flex flex-col min-h-0">
          <div className="flex items-center gap-2 mb-2">
            <Newspaper size={12} style={{ color: 'var(--rover-text-tertiary)' }} />
            <h2 className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--rover-text-tertiary)' }}>Industry News</h2>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {news.map((item) => (
              <div key={item.id} className="rounded-xl px-3.5 py-2 transition-all cursor-default" style={glassCardStyle}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[12px] font-medium truncate" style={{ color: 'var(--rover-text)' }}>{item.title}</h3>
                  <span className="text-[9px] shrink-0" style={{ color: 'var(--rover-text-tertiary)', opacity: 0.6 }}>{item.source}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function HomeAskRoverMini() {
  const [input, setInput] = useState('');
  const navigate = useNavigate();

  // The Home mini is a launcher: typing here opens the full /chat page and
  // lets it create the session + send the first message.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    navigate('/chat', { state: { initialMessage: text } });
  };

  const handleOpenChat = () => navigate('/chat');

  return (
    <div className="rounded-xl overflow-hidden shrink-0" style={glassCardStyle}>
      <div
        className="px-3 py-2 flex items-center justify-between gap-2"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full bg-[rgba(255,107,53,0.12)] flex items-center justify-center">
            <Bot size={10} className="text-rover-accent" />
          </div>
          <span className="text-[11px] font-medium" style={{ color: 'var(--rover-text-secondary)' }}>
            Ask Rover
          </span>
        </div>
        <button
          type="button"
          onClick={handleOpenChat}
          className="flex items-center gap-1 text-[10px] hover:text-rover-accent transition-colors"
          style={{ color: 'var(--rover-text-tertiary)' }}
        >
          Open chat
          <ExternalLink size={9} />
        </button>
      </div>
      <div className="px-3 py-2">
        <form onSubmit={handleSubmit} className="flex gap-1.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. What PLC supports PROFINET?"
            className="flex-1 px-3 py-[4px] rounded-full text-[10px] focus:outline-none transition-all"
            style={{ background: 'var(--rover-surface)', color: 'var(--rover-text)' }}
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="w-5 h-5 bg-rover-accent rounded-full flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ArrowRight size={10} className="text-white" />
          </button>
        </form>
      </div>
    </div>
  );
}
