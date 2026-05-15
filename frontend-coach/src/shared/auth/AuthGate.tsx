import { useState, type FormEvent, type ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import { isDevTrustedAdminEnabled } from './authStorage';

export function AuthGate({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (auth.loading) {
    return <div className="app-shell p-6 text-[#3f414a]">Loading Density Coach...</div>;
  }

  if (auth.user) {
    return <>{children}</>;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    const normalizedEmail = email.trim();
    try {
      if (mode === 'login') {
        await auth.signIn({ email: normalizedEmail, password });
      } else {
        await auth.signUp({ email: normalizedEmail, password, displayName: displayName.trim() || normalizedEmail });
      }
      if (window.location.pathname === '/login') {
        window.history.replaceState(null, '', '/today');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="app-shell flex min-h-screen items-center justify-center px-4 py-8">
      <form className="app-card w-full max-w-md" onSubmit={submit}>
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true" />
          <p className="text-xl font-black uppercase tracking-tight text-[#141722]">Density Coach</p>
        </div>
        <h1 className="mt-8 text-3xl font-black">{mode === 'login' ? 'Log in' : 'Create account'}</h1>
        <p className="mt-3 text-sm font-medium leading-6 text-[#3f414a]">Use your account to keep sessions, history, and next targets separated.</p>
        {import.meta.env.DEV && mode === 'login' && (
          <div className="mt-4 rounded-xl bg-[#f4f2f4] p-3 text-xs font-semibold text-[#3f414a]">
            Local admin: admin@densitycoach.local / ChangeMeAdmin123
          </div>
        )}
        <div className="mt-6 space-y-4">
          {mode === 'register' && (
            <label className="block text-sm font-black uppercase tracking-[0.1em] text-[#4f5058]">
              Display name
              <input
                className="mt-2 w-full rounded-xl border border-[#cbc6cd] px-3 py-3 text-base"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
            </label>
          )}
          <label className="block text-sm font-black uppercase tracking-[0.1em] text-[#4f5058]">
            Email
            <input
              className="mt-2 w-full rounded-xl border border-[#cbc6cd] px-3 py-3 text-base"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="block text-sm font-black uppercase tracking-[0.1em] text-[#4f5058]">
            Password
            <input
              className="mt-2 w-full rounded-xl border border-[#cbc6cd] px-3 py-3 text-base"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={8}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            {mode === 'register' && <span className="mt-1 block text-xs font-semibold text-slate-500">Use at least 8 characters.</span>}
          </label>
        </div>
        {error && <p className="mt-4 text-sm font-semibold text-rose-700">{error}</p>}
        <button
          className="primary-button mt-6 w-full"
          type="submit"
          disabled={submitting}
        >
          {submitting ? 'Working...' : mode === 'login' ? 'Log in' : 'Create account'}
        </button>
        <button
          className="mt-4 w-full text-sm font-black uppercase tracking-[0.08em] text-[#00796d]"
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login' ? 'Create a test account' : 'Use existing account'}
        </button>
        {mode === 'login' && isDevTrustedAdminEnabled() && (
          <button
            className="mt-3 w-full rounded-xl border border-[#8ee9de] bg-[#e7fbf8] px-4 py-3 text-sm font-black text-[#006f64]"
            type="button"
            onClick={() => {
              setError('');
              auth.continueAsDevTrustedAdmin();
              if (window.location.pathname === '/login') {
                window.history.replaceState(null, '', '/today');
              }
            }}
          >
            Continue as local dev admin
          </button>
        )}
        {mode === 'login' && (
          <details className="mt-4 rounded-xl border border-[#cbc6cd] bg-[#f4f2f4] p-3">
            <summary className="cursor-pointer text-sm font-black text-[#00796d]">Forgot password?</summary>
            <p className="mt-2 text-sm text-slate-600">
              For this private beta, ask an admin to reset your password from the Admin screen. Email reset links are not enabled yet.
            </p>
          </details>
        )}
      </form>
    </main>
  );
}
