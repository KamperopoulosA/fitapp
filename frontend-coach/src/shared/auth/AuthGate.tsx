import { useState, type FormEvent, type ReactNode } from 'react';
import { NetworkError } from '../offline/workoutQueue';
import { useAuth } from './AuthProvider';
import { isDevTrustedAdminEnabled } from './authStorage';

type AuthMode = 'login' | 'register';

export function AuthGate({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (auth.loading) {
    return <div className="app-shell p-6 text-[var(--muted)]">Loading Density Coach...</div>;
  }

  if (auth.offlineLocked && auth.user) {
    return <OfflineUnlockScreen />;
  }

  if (auth.user && auth.offlinePinSetupRequired) {
    return <OfflinePinSetupScreen />;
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
      setError(authErrorMessage(err, mode, auth.offlineUnlockAvailable));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="app-shell flex min-h-screen items-center justify-center px-4 py-8">
      <form className="app-card w-full max-w-md" onSubmit={submit}>
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true" />
          <p className="text-xl font-black uppercase text-[var(--text)]">Density Coach</p>
        </div>
        <h1 className="mt-8 text-3xl font-black">{mode === 'login' ? 'Log in' : 'Create account'}</h1>
        <p className="mt-3 text-sm font-medium leading-6 text-[var(--muted)]">Use your account to keep sessions, history, and next targets separated.</p>
        {auth.syncBlockedNeedsLogin && (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm font-bold text-amber-900">
            Your session needs a fresh online login before queued data can sync. Saved workouts stay on this device.
          </p>
        )}
        {import.meta.env.DEV && mode === 'login' && (
          <div className="mt-4 rounded-lg bg-[var(--subtle)] p-3 text-xs font-semibold text-[var(--muted)]">
            Local admin: admin@densitycoach.local / ChangeMeAdmin123
          </div>
        )}
        <div className="mt-6 space-y-4">
          {mode === 'register' && (
            <label className="block text-sm font-black uppercase text-[var(--muted)]">
              Display name
              <input
                className="mt-2 w-full rounded-lg border border-[var(--border)] px-3 py-3 text-base"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
            </label>
          )}
          <label className="block text-sm font-black uppercase text-[var(--muted)]">
            Email
            <input
              className="mt-2 w-full rounded-lg border border-[var(--border)] px-3 py-3 text-base"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="block text-sm font-black uppercase text-[var(--muted)]">
            Password
            <input
              className="mt-2 w-full rounded-lg border border-[var(--border)] px-3 py-3 text-base"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={8}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            {mode === 'register' && <span className="mt-1 block text-xs font-semibold text-[var(--muted)]">Use at least 8 characters.</span>}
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
          className="mt-4 w-full text-sm font-black uppercase text-[var(--accent)]"
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login' ? 'Create a test account' : 'Use existing account'}
        </button>
        {mode === 'login' && isDevTrustedAdminEnabled() && (
          <button
            className="mt-3 w-full rounded-lg border border-[#8ee9de] bg-[var(--positive-bg)] px-4 py-3 text-sm font-black text-[var(--accent)]"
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
          <details className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--subtle)] p-3">
            <summary className="cursor-pointer text-sm font-black text-[var(--accent)]">Forgot password?</summary>
            <p className="mt-2 text-sm text-[var(--muted)]">
              For this private beta, ask an admin to reset your password from the Admin screen. Email reset links are not enabled yet.
            </p>
          </details>
        )}
      </form>
    </main>
  );
}

export function authErrorMessage(error: unknown, mode: AuthMode, offlineUnlockAvailable: boolean) {
  if (error instanceof NetworkError) {
    if (mode === 'register') {
      return 'Backend unavailable. Create account requires the backend, so reconnect and try again.';
    }
    return offlineUnlockAvailable
      ? 'Backend unavailable. Unlock offline or reconnect.'
      : 'Backend unavailable. Reconnect to log in on this device.';
  }
  return error instanceof Error ? error.message : 'Authentication failed';
}

function OfflinePinSetupScreen() {
  const auth = useAuth();
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (pin !== confirmPin) {
      setError('PINs do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await auth.setupOfflinePin(pin);
      if (window.location.pathname === '/login') {
        window.history.replaceState(null, '', '/today');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not enable offline unlock.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="app-shell flex min-h-screen items-center justify-center px-4 py-8">
      <form className="app-card w-full max-w-md" onSubmit={submit}>
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true" />
          <p className="text-xl font-black uppercase text-[var(--text)]">Density Coach</p>
        </div>
        <h1 className="mt-8 text-3xl font-black">Set offline PIN</h1>
        <p className="mt-3 text-sm font-medium leading-6 text-[var(--muted)]">
          This device can keep workouts usable when the backend is down. Choose a 4-8 digit PIN for local unlock.
        </p>
        <div className="mt-6 space-y-4">
          <label className="block text-sm font-black uppercase text-[var(--muted)]">
            Offline PIN
            <input
              className="mt-2 w-full rounded-lg border border-[var(--border)] px-3 py-3 text-base"
              inputMode="numeric"
              maxLength={8}
              minLength={4}
              pattern="[0-9]{4,8}"
              type="password"
              value={pin}
              onChange={(event) => setPin(event.target.value)}
              required
            />
          </label>
          <label className="block text-sm font-black uppercase text-[var(--muted)]">
            Confirm PIN
            <input
              className="mt-2 w-full rounded-lg border border-[var(--border)] px-3 py-3 text-base"
              inputMode="numeric"
              maxLength={8}
              minLength={4}
              pattern="[0-9]{4,8}"
              type="password"
              value={confirmPin}
              onChange={(event) => setConfirmPin(event.target.value)}
              required
            />
          </label>
        </div>
        {error && <p className="mt-4 text-sm font-semibold text-rose-700">{error}</p>}
        <button className="primary-button mt-6 w-full" type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : 'Enable offline unlock'}
        </button>
        <button
          className="mt-4 w-full text-sm font-black uppercase text-[var(--accent)]"
          type="button"
          onClick={auth.signOut}
        >
          Sign out instead
        </button>
      </form>
    </main>
  );
}

function OfflineUnlockScreen() {
  const auth = useAuth();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await auth.unlockOffline(pin);
      if (window.location.pathname === '/login') {
        window.history.replaceState(null, '', '/today');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Offline unlock failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="app-shell flex min-h-screen items-center justify-center px-4 py-8">
      <form className="app-card w-full max-w-md" onSubmit={submit}>
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true" />
          <p className="text-xl font-black uppercase text-[var(--text)]">Density Coach</p>
        </div>
        <h1 className="mt-8 text-3xl font-black">Unlock offline</h1>
        <p className="mt-3 text-sm font-medium leading-6 text-[var(--muted)]">
          Backend unavailable. Unlock {auth.user?.email ?? 'this cached account'} locally and sync workouts when connection returns.
        </p>
        <label className="mt-6 block text-sm font-black uppercase text-[var(--muted)]">
          Offline PIN
          <input
            className="mt-2 w-full rounded-lg border border-[var(--border)] px-3 py-3 text-base"
            inputMode="numeric"
            maxLength={8}
            minLength={4}
            pattern="[0-9]{4,8}"
            type="password"
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            required
          />
        </label>
        {error && <p className="mt-4 text-sm font-semibold text-rose-700">{error}</p>}
        <button className="primary-button mt-6 w-full" type="submit" disabled={submitting}>
          {submitting ? 'Unlocking...' : 'Unlock offline'}
        </button>
        <button
          className="mt-4 w-full text-sm font-black uppercase text-[var(--accent)]"
          type="button"
          onClick={auth.signOut}
        >
          Sign out and use online login
        </button>
      </form>
    </main>
  );
}
