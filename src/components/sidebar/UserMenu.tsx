import { useState, useRef, useEffect } from 'react';
import {
  Settings,
  BarChart3,
  CreditCard,
  LogOut,
  Check,
  Sun,
  Moon,
  Monitor,
  Zap,
  ChevronRight,
  DollarSign,
  Building2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useCurrency, currencyInfo, type Currency } from '../../context/CurrencyContext';
import { useAuth } from '../../context/AuthContext';
import { useChatUsage } from '../../hooks/queries/use-chat-usage';

type ThemePreference = 'light' | 'dark' | 'system';
type View = 'main' | 'theme' | 'settings';


export function UserMenu() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>('main');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { preference, theme, setPreference } = useTheme();
  const { currency, setCurrency } = useCurrency();
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const usage = useChatUsage();

  const handleLogout = async () => {
    setOpen(false);
    await signOut();
    navigate('/login', { replace: true });
  };

  const initial = (profile?.full_name || user?.email || 'U')[0]!.toUpperCase();
  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User';
  const isAdmin = profile?.role === 'admin';
  const planLabel = isAdmin ? 'Admin' : profile?.plan === 'premium' ? 'Premium' : 'Free';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setView('main');
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const themeOptions: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'Match system', icon: Monitor },
  ];

  const currencyOptions: Currency[] = ['USD', 'EUR', 'AED'];

  const usagePercent = usage.unlimited
    ? 0
    : usage.limit > 0
      ? Math.min(100, Math.round((usage.used / usage.limit) * 100))
      : 0;

  const solidBgStyle: React.CSSProperties = {
    background: theme === 'dark' ? '#1f1f1f' : '#ffffff',
    border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
    boxShadow: theme === 'dark'
      ? '0 8px 24px rgba(0, 0, 0, 0.5)'
      : '0 8px 24px rgba(0, 0, 0, 0.12)',
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        onClick={() => { setOpen((v) => !v); setView('main'); }}
        className="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105"
        style={{
          background: open ? 'rgba(255, 107, 53, 0.2)' : 'var(--rover-glass)',
          boxShadow: open ? '0 0 12px rgba(255, 107, 53, 0.4)' : undefined,
        }}
        aria-label="User menu"
        aria-expanded={open}
      >
        <span className="text-[10px] font-medium" style={{ color: open ? '#ff6b35' : 'var(--rover-text-tertiary)' }}>
          {initial}
        </span>
      </button>

      {open && (
        <div
          className="absolute left-full bottom-0 ml-3 w-[260px] rounded-2xl overflow-hidden z-50 py-1"
          style={{ ...solidBgStyle, borderRadius: '16px' }}
        >
          {view === 'main' && (
            <>
              <div className="px-4 pt-3 pb-2.5 border-b" style={{ borderColor: 'var(--rover-glass-border)' }}>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className="text-[12px] font-medium truncate"
                      style={{ color: 'var(--rover-text)' }}
                    >
                      {displayName}
                    </p>
                    <p
                      className="text-[11px] truncate"
                      style={{ color: 'var(--rover-text-tertiary)' }}
                    >
                      {user?.email ?? ''}
                    </p>
                  </div>
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                    style={{
                      background: isAdmin
                        ? 'rgba(48, 209, 88, 0.15)'
                        : profile?.plan === 'premium'
                          ? 'rgba(255, 107, 53, 0.15)'
                          : 'rgba(90, 176, 255, 0.12)',
                      color: isAdmin
                        ? '#30d158'
                        : profile?.plan === 'premium'
                          ? '#ff6b35'
                          : '#5ab0ff',
                    }}
                  >
                    {planLabel}
                  </span>
                </div>

                <div className="mt-2.5">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <Zap size={10} className="text-rover-accent" />
                      <span className="text-[10px] font-medium" style={{ color: 'var(--rover-text-secondary)' }}>
                        Rover tokens today
                      </span>
                    </div>
                    <span className="text-[10px] tabular-nums" style={{ color: 'var(--rover-text-tertiary)' }}>
                      {usage.unlimited
                        ? 'Unlimited'
                        : `${usage.used.toLocaleString()} / ${usage.limit.toLocaleString()}`}
                    </span>
                  </div>
                  <div
                    className="h-1 rounded-full overflow-hidden"
                    style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${usagePercent}%`,
                        background: 'linear-gradient(90deg, #ff6b35, #ff8555)',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="py-1">
                <MenuItem
                  icon={Settings}
                  label="Settings"
                  hasChevron
                  onClick={() => setView('settings')}
                />
                <MenuItem
                  icon={BarChart3}
                  label="Analytics"
                  onClick={() => {
                    setOpen(false);
                    navigate('/analytics');
                  }}
                />
              </div>

              <div className="py-1 border-t" style={{ borderColor: 'var(--rover-glass-border)' }}>
                <MenuItem icon={CreditCard} label="View all plans" />
              </div>

              <div className="py-1 border-t" style={{ borderColor: 'var(--rover-glass-border)' }}>
                <MenuItem icon={LogOut} label="Log out" onClick={handleLogout} />
              </div>

              <div
                className="mt-1 pt-2 pb-2 px-4 flex items-center justify-between border-t"
                style={{ borderColor: 'var(--rover-glass-border)' }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center"
                    style={{ background: 'var(--rover-surface)' }}
                  >
                    <span className="text-[9px] font-medium" style={{ color: 'var(--rover-text-tertiary)' }}>A</span>
                  </div>
                  <span className="text-[11px]" style={{ color: 'var(--rover-text-secondary)' }}>Analytica</span>
                </div>
                <button
                  onClick={() => setView('theme')}
                  className="w-6 h-6 rounded-full flex items-center justify-center transition-colors hover:bg-white/[0.08]"
                  aria-label="Theme settings"
                >
                  {theme === 'dark' ? (
                    <Sun size={12} style={{ color: 'var(--rover-text-tertiary)' }} />
                  ) : (
                    <Moon size={12} style={{ color: 'var(--rover-text-tertiary)' }} />
                  )}
                </button>
              </div>
            </>
          )}

          {view === 'theme' && (
            <SubView title="Theme" onBack={() => setView('main')}>
              {themeOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setPreference(opt.value)}
                  className="w-full flex items-center justify-between px-4 py-2 transition-colors hover:bg-white/[0.06] text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <opt.icon size={14} style={{ color: 'var(--rover-text-secondary)' }} />
                    <span className="text-[13px]" style={{ color: 'var(--rover-text)' }}>
                      {opt.label}
                    </span>
                  </div>
                  {preference === opt.value && (
                    <Check size={13} style={{ color: 'var(--rover-text-secondary)' }} />
                  )}
                </button>
              ))}
            </SubView>
          )}

          {view === 'settings' && (
            <SubView title="Settings" onBack={() => setView('main')}>
              <button
                onClick={() => {
                  setOpen(false);
                  setView('main');
                  navigate('/settings/company-profile');
                }}
                className="w-full flex items-center justify-between px-4 py-2 transition-colors hover:bg-white/[0.06] text-left"
              >
                <div className="flex items-center gap-2.5">
                  <Building2 size={14} style={{ color: 'var(--rover-text-secondary)' }} />
                  <span className="text-[13px]" style={{ color: 'var(--rover-text)' }}>
                    Company Profile
                  </span>
                </div>
                <ChevronRight size={12} style={{ color: 'var(--rover-text-tertiary)' }} />
              </button>

              <div
                className="px-4 pt-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest border-t mt-1"
                style={{ color: 'var(--rover-text-tertiary)', borderColor: 'var(--rover-glass-border)' }}
              >
                Display Currency
              </div>
              {currencyOptions.map((code) => {
                const info = currencyInfo[code];
                return (
                  <button
                    key={code}
                    onClick={() => setCurrency(code)}
                    className="w-full flex items-center justify-between px-4 py-2 transition-colors hover:bg-white/[0.06] text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center"
                        style={{ background: 'var(--rover-surface)' }}
                      >
                        <DollarSign size={11} style={{ color: 'var(--rover-text-secondary)' }} />
                      </div>
                      <div>
                        <span className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>
                          {info.code}
                        </span>
                        <span className="text-[11px] ml-1.5" style={{ color: 'var(--rover-text-tertiary)' }}>
                          {info.label}
                        </span>
                      </div>
                    </div>
                    {currency === code && (
                      <Check size={13} style={{ color: 'var(--rover-text-secondary)' }} />
                    )}
                  </button>
                );
              })}
            </SubView>
          )}
        </div>
      )}
    </div>
  );
}

interface SubViewProps {
  title: string;
  onBack: () => void;
  children: React.ReactNode;
}

function SubView({ title, onBack, children }: SubViewProps) {
  return (
    <>
      <div
        className="px-4 py-2 text-[10px] font-semibold uppercase tracking-widest"
        style={{ color: 'var(--rover-text-tertiary)' }}
      >
        {title}
      </div>
      <div className="py-1">{children}</div>
      <div
        className="mt-1 pt-2 px-4 border-t"
        style={{ borderColor: 'var(--rover-glass-border)' }}
      >
        <button
          onClick={onBack}
          className="w-full text-[11px] text-left py-1.5 transition-colors"
          style={{ color: 'var(--rover-text-tertiary)' }}
        >
          ← Back
        </button>
      </div>
    </>
  );
}

interface MenuItemProps {
  icon: typeof Sun;
  label: string;
  shortcut?: string;
  hasChevron?: boolean;
  onClick?: () => void;
}

function MenuItem({ icon: Icon, label, shortcut, hasChevron, onClick }: MenuItemProps) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-between px-4 py-2 transition-colors hover:bg-white/[0.06] text-left"
    >
      <div className="flex items-center gap-2.5">
        <Icon size={14} style={{ color: 'var(--rover-text-secondary)' }} />
        <span className="text-[13px]" style={{ color: 'var(--rover-text)' }}>
          {label}
        </span>
      </div>
      {shortcut && (
        <span className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)' }}>
          {shortcut}
        </span>
      )}
      {hasChevron && (
        <ChevronRight size={12} style={{ color: 'var(--rover-text-tertiary)' }} />
      )}
    </button>
  );
}
