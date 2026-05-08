import { useState } from 'react';
import { Code2, Sparkles, Bell, Check } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';

export function LogicConverterComingSoon() {
  const [notifyEnabled, setNotifyEnabled] = useState(false);

  return (
    <div
      className="rounded-2xl overflow-hidden relative"
      style={glassCardStyle}
    >
      {/* Decorative gradient overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-30"
        style={{
          background:
            'radial-gradient(circle at 30% 0%, rgba(255, 107, 53, 0.15) 0%, transparent 50%), radial-gradient(circle at 80% 100%, rgba(255, 107, 53, 0.08) 0%, transparent 50%)',
        }}
      />

      <div className="relative px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rover-accent/10 flex items-center justify-center shrink-0 relative">
            <Code2 size={18} className="text-rover-accent" />
            <div className="absolute -top-1 -right-1">
              <Sparkles size={9} className="text-rover-accent" />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[13px] font-semibold" style={{ color: 'var(--rover-text)' }}>
                Logic Converter
              </h3>
              <span
                className="text-[9px] uppercase tracking-widest font-bold px-2 py-[2px] rounded-full"
                style={{
                  background: 'linear-gradient(90deg, #ff6b35, #ff8555)',
                  color: '#ffffff',
                }}
              >
                Coming Soon
              </span>
            </div>
            <p className="text-[12px] mt-1 leading-relaxed" style={{ color: 'var(--rover-text-secondary)' }}>
              Auto-convert ladder logic, STL, and function blocks between vendor platforms.
              Siemens ↔ Rockwell ↔ Mitsubishi with AI-assisted semantic mapping.
            </p>
          </div>
        </div>

        {/* Notify Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Bell size={12} style={{ color: notifyEnabled ? '#ff6b35' : 'var(--rover-text-tertiary)' }} />
            <span
              className="text-[11px] font-medium transition-colors"
              style={{ color: notifyEnabled ? 'var(--rover-text)' : 'var(--rover-text-tertiary)' }}
            >
              {notifyEnabled ? 'Notifying you' : 'Notify me'}
            </span>
          </div>

          <button
            role="switch"
            aria-checked={notifyEnabled}
            onClick={() => setNotifyEnabled((v) => !v)}
            className="relative w-10 h-5 rounded-full transition-all duration-300 shrink-0"
            style={{
              background: notifyEnabled
                ? 'linear-gradient(90deg, #ff6b35, #ff8555)'
                : 'var(--rover-surface)',
              boxShadow: notifyEnabled ? '0 0 12px rgba(255, 107, 53, 0.4)' : undefined,
            }}
          >
            <span
              className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-md transition-transform duration-300 flex items-center justify-center"
              style={{
                transform: notifyEnabled ? 'translateX(20px)' : 'translateX(0)',
              }}
            >
              {notifyEnabled && <Check size={9} className="text-rover-accent" strokeWidth={3} />}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
