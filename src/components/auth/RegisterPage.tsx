import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AuthShell, inputStyle } from './AuthShell';

export function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    const result = await signUp({
      email: email.trim(),
      password,
      fullName: fullName.trim(),
      company: company.trim() || undefined,
      phone: phone.trim() || undefined,
    });
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    if (result.needsVerification) {
      setNeedsVerification(true);
    } else {
      navigate('/', { replace: true });
    }
  };

  if (needsVerification) {
    return (
      <AuthShell
        title="Check your email"
        subtitle={`We sent a verification link to ${email}`}
        footer={
          <>
            Already verified?{' '}
            <Link to="/login" className="font-medium" style={{ color: '#5ab0ff' }}>
              Sign in
            </Link>
          </>
        }
      >
        <div
          className="flex items-start gap-2 px-3 py-3 rounded-lg text-[12px]"
          style={{ background: 'rgba(48, 209, 88, 0.1)', color: '#30d158' }}
        >
          <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
          <span>
            Click the link in the email to activate your account. Your free plan is ready to go.
          </span>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start with the free plan — upgrade anytime"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium" style={{ color: '#5ab0ff' }}>
            Sign in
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

        <Field label="Full name" required>
          <input
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="auth-input"
            style={inputStyle}
          />
        </Field>

        <Field label="Email" required>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="auth-input"
            style={inputStyle}
          />
        </Field>

        <Field label="Password" required hint="At least 8 characters">
          <input
            type="password"
            required
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-input"
            style={inputStyle}
          />
        </Field>

        <Field label="Company">
          <input
            type="text"
            autoComplete="organization"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="auth-input"
            style={inputStyle}
          />
        </Field>

        <Field label="Phone">
          <input
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="auth-input"
            style={inputStyle}
          />
        </Field>

        <button
          type="submit"
          disabled={submitting || !fullName || !email || !password}
          className="w-full mt-4 py-2.5 rounded-lg text-[13px] font-medium text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          style={{ background: 'var(--color-rover-accent, #ff6b35)' }}
        >
          {submitting && <Loader2 size={14} className="animate-spin" />}
          {submitting ? 'Creating account…' : 'Create account'}
        </button>

        <p className="text-[10px] text-center mt-2" style={{ color: 'var(--rover-text-tertiary)' }}>
          By creating an account you agree to the Terms and Privacy Policy.
        </p>
      </form>

      <style>{`
        .auth-input {
          width: 100%;
          padding: 0.5rem 0.75rem;
          border-radius: 0.5rem;
          font-size: 13px;
        }
        .auth-input:focus { outline: none; box-shadow: 0 0 0 1px rgba(90, 176, 255, 0.4); }
      `}</style>
    </AuthShell>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <label className="text-[11px] font-medium" style={{ color: 'var(--rover-text-tertiary)' }}>
          {label}
          {!required && <span className="ml-1 opacity-60">(optional)</span>}
        </label>
        {hint && (
          <span className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)', opacity: 0.7 }}>
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
