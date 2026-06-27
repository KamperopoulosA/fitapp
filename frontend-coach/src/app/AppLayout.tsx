import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../shared/auth/AuthProvider';
import { useOfflineSync } from '../shared/offline/useOfflineSync';

const navItems = [
  { to: '/today', label: 'Today', icon: 'T' },
  { to: '/log', label: 'Log', icon: 'L' },
  { to: '/routines', label: 'Routines', icon: 'R' },
  { to: '/exercises', label: 'Exercises', icon: 'E' },
  { to: '/progress', label: 'Progress', icon: 'P' },
  { to: '/coach', label: 'Coach', icon: 'C' },
  { to: '/history', label: 'History', icon: 'H' },
];

export function AppLayout() {
  const offlineSync = useOfflineSync();
  const auth = useAuth();
  const visibleNavItems = auth.user?.role === 'ADMIN' ? [...navItems, { to: '/admin', label: 'Admin', icon: 'A' }] : navItems;
  const syncDetail = offlineSync.queuedCount > 0
    ? `${offlineSync.queuedCount} queued`
    : offlineSync.lastSyncAt
      ? `Last ${new Date(offlineSync.lastSyncAt).toLocaleTimeString()}`
      : 'Ready';

  return (
    <div className="app-shell">
      <header className="sticky top-0 z-30 border-b border-[#d9dde2] bg-[#f8faf8]/95 backdrop-blur">
        <div className="app-container py-4 sm:py-5">
          <div className="flex items-center justify-between gap-4">
            <div className="brand-lockup">
              <span className="brand-mark" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.22em] text-[#0f8b7e] md:hidden">
                  Private Coach
                </p>
                <h1 className="text-2xl font-black uppercase leading-none tracking-tight text-[#111318] sm:text-4xl">
                  Density Coach
                </h1>
              </div>
            </div>
            <p className="hidden max-w-xl text-sm font-bold text-[#4d5358] lg:block">
              Log faster, track progression, and keep AI advice behind the rules engine.
            </p>
          </div>

          <div className="mt-4 hidden items-center justify-between gap-3 md:flex">
            <nav className="flex gap-2 overflow-x-auto pb-1">
              {visibleNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    [
                      'inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-3 text-sm font-black transition',
                      isActive
                        ? 'bg-[#111318] text-white'
                        : 'text-[#4d5358] hover:bg-white hover:text-[#111318]',
                    ].join(' ')
                  }
                >
                  <span aria-hidden="true" className="text-base leading-none">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="flex flex-wrap justify-end gap-2">
              {auth.devTrusted && (
                <span className="min-h-10 w-fit rounded-lg border border-[#8ee9de] bg-[#e7fbf8] px-3 py-2 text-xs font-black text-[#006f64]">
                  Local dev mode
                </span>
              )}
              <button
                className="min-h-10 w-fit rounded-lg border border-[#d9dde2] bg-white px-3 py-2 text-left text-xs font-black text-[#30323b]"
                type="button"
                onClick={() => void offlineSync.syncNow()}
                title={offlineSync.lastError ? `Last sync error: ${offlineSync.lastError}` : offlineSync.lastSyncAt ? `Last sync: ${offlineSync.lastSyncAt}` : 'Sync Center'}
              >
                <span className="block max-w-44 truncate">Sync Center: {offlineSync.status}</span>
                <span className="block max-w-44 truncate text-[10px] text-[#686a73]">{syncDetail}</span>
              </button>
              {auth.devTrusted && (
                <button
                  className="min-h-10 w-fit rounded-lg border border-[#8ee9de] bg-white px-3 py-2 text-xs font-black text-[#006f64]"
                  type="button"
                  onClick={auth.connectRealAccount}
                >
                  Connect real account
                </button>
              )}
              <button
                className="min-h-10 w-fit rounded-lg border border-[#d9dde2] bg-white px-3 py-2 text-xs font-black text-[#30323b]"
                type="button"
                onClick={auth.signOut}
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="app-container overflow-x-hidden pb-28 pt-6 md:pb-10 md:pt-8">
        <Outlet />
      </main>

      <nav className="bottom-tabbar">
        <div className="mx-auto flex max-w-xl gap-1 overflow-x-auto">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `bottom-tab ${isActive ? 'bottom-tab-active' : ''}`}
            >
              <span className="text-lg leading-none" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
