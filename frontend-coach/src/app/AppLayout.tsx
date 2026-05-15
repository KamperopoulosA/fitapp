import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../shared/auth/AuthProvider';
import { useOfflineSync } from '../shared/offline/useOfflineSync';

const navItems = [
  { to: '/today', label: 'Today' },
  { to: '/templates', label: 'Templates' },
  { to: '/history', label: 'History' },
];

export function AppLayout() {
  const offlineSync = useOfflineSync();
  const auth = useAuth();
  const visibleNavItems = auth.user?.role === 'ADMIN' ? [...navItems, { to: '/admin', label: 'Admin' }] : navItems;

  return (
    <div className="app-shell">
      <header className="sticky top-0 z-30 border-b border-[#cbc6cd] bg-[#fbf7f8]/95 backdrop-blur">
        <div className="app-container py-4 sm:py-5">
          <div className="flex items-center justify-between gap-4">
            <div className="brand-lockup">
              <span className="brand-mark" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.22em] text-[#00796d] md:hidden">
                  Density Coach
                </p>
                <h1 className="text-2xl font-black uppercase leading-none tracking-tight text-[#141722] sm:text-4xl">
                  Density Coach
                </h1>
              </div>
            </div>
            <p className="hidden max-w-xl text-sm font-medium text-[#3f414a] lg:block">
              Template to active session, summary, next target, and history. Nothing extra in the way.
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
                      'min-h-11 rounded-xl px-4 py-3 text-sm font-black transition',
                      isActive
                        ? 'bg-black text-white'
                        : 'text-[#3f414a] hover:bg-[#f2eff1] hover:text-[#141722]',
                    ].join(' ')
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="flex flex-wrap justify-end gap-2">
              {auth.devTrusted && (
                <span className="min-h-10 w-fit rounded-xl border border-[#8ee9de] bg-[#e7fbf8] px-3 py-2 text-xs font-black text-[#006f64]">
                  Local dev mode
                </span>
              )}
              <button
                className="min-h-10 w-fit rounded-xl border border-[#cbc6cd] bg-white px-3 py-2 text-xs font-black text-[#3f414a]"
                type="button"
                onClick={() => void offlineSync.syncNow()}
              >
                {offlineSync.status}
                {offlineSync.queuedCount > 0 ? ` (${offlineSync.queuedCount})` : ''}
              </button>
              {auth.devTrusted && (
                <button
                  className="min-h-10 w-fit rounded-xl border border-[#8ee9de] bg-white px-3 py-2 text-xs font-black text-[#006f64]"
                  type="button"
                  onClick={auth.connectRealAccount}
                >
                  Connect real account
                </button>
              )}
              <button
                className="min-h-10 w-fit rounded-xl border border-[#cbc6cd] bg-white px-3 py-2 text-xs font-black text-[#3f414a]"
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
        <div className="mx-auto flex max-w-md gap-1">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `bottom-tab ${isActive ? 'bottom-tab-active' : ''}`}
            >
              <span className="text-lg leading-none">{navIcon(item.label)}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

function navIcon(label: string) {
  if (label === 'Today') return 'T';
  if (label === 'Templates') return 'P';
  if (label === 'History') return 'H';
  return 'A';
}
