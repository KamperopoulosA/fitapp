import { NavLink, Outlet } from 'react-router-dom';

const navItems = [
  { to: '/today', label: 'Today' },
  { to: '/templates', label: 'Templates' },
  { to: '/history', label: 'History' },
];

export function AppLayout() {
  return (
    <div className="min-h-screen bg-[#f6f2eb] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Density Coach</p>
              <h1 className="text-2xl font-bold text-slate-950">Train the next exact target</h1>
            </div>
            <p className="max-w-xl text-sm text-slate-600">
              Template to active session, summary, next target, and history. Nothing extra in the way.
            </p>
          </div>
          <nav className="flex gap-2 overflow-x-auto">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  [
                    'rounded-md px-3 py-2 text-sm font-semibold transition',
                    isActive
                      ? 'bg-slate-950 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950',
                  ].join(' ')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}

