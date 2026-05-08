import logoImg from '../../assets/LogoName.png';
import { glassStyle } from '../../styles/glass';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'var(--rover-bg)' }}
    >
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-6">
          <div className="flex items-center px-5 py-1.5" style={glassStyle}>
            <img src={logoImg} alt="Rover IQ" className="h-[25px]" />
          </div>
        </div>

        <div className="rounded-2xl px-6 py-7" style={glassStyle}>
          <h1
            className="text-[18px] font-semibold tracking-tight text-center"
            style={{ color: 'var(--rover-text)' }}
          >
            {title}
          </h1>
          {subtitle && (
            <p
              className="text-[12px] mt-1 text-center"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              {subtitle}
            </p>
          )}
          <div className="mt-6">{children}</div>
        </div>

        {footer && (
          <p
            className="text-[12px] text-center mt-5"
            style={{ color: 'var(--rover-text-tertiary)' }}
          >
            {footer}
          </p>
        )}
      </div>
    </div>
  );
}

export const inputStyle = {
  background: 'rgba(255, 255, 255, 0.05)',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  color: 'var(--rover-text)',
};
