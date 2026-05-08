import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AuthShell, inputStyle } from './AuthShell';

export function LoginPage() {
  const { signIn, user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // If already logged in, redirect to where they came from (or /).
  useEffect(() => {
    if (!authLoading && user) {
      const redirectTo = (location.state as { from?: string } | null)?.from || '/';
      navigate(redirectTo, { replace: true });
    }
  }, [user, authLoading, navigate, location.state]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error: err } = await signIn(email.trim(), password);
    setSubmitting(false);
    if (err) {
      setError(err);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue to Rover IQ"
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-medium" style={{ color: '#5ab0ff' }}>
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 px-3 py-2 rounded-lg text-[12px]"
            style={{ background: 'rgba(255, 69, 58, 0.1)', color: '#ff453a' }}
          >
            <AlertCircle size={13} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="text-[11px] font-medium mb-1.5 block" style={{ color: 'var(--rover-text-tertiary)' }}>
            Email
          </label>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full px-3 py-2 rounded-lg text-[13px] focus:outline-none focus:ring-1"
            style={{ ...inputStyle, ['--tw-ring-color' as string]: 'rgba(90, 176, 255, 0.4)' }}
          />
        </div>

        <div>
          <label className="text-[11px] font-medium mb-1.5 block" style={{ color: 'var(--rover-text-tertiary)' }}>
            Password
          </label>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3 py-2 rounded-lg text-[13px] focus:outline-none focus:ring-1"
            style={{ ...inputStyle, ['--tw-ring-color' as string]: 'rgba(90, 176, 255, 0.4)' }}
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !email || !password}
          className="w-full mt-4 py-2.5 rounded-lg text-[13px] font-medium text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          style={{ background: 'var(--color-rover-accent, #ff6b35)' }}
        >
          {submitting && <Loader2 size={14} className="animate-spin" />}
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  );
}
