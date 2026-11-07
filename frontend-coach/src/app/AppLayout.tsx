import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { CalendarDays, Dumbbell, TrendingUp, Sparkles, UserRound, CloudCheck, CloudOff, RefreshCw, TriangleAlert } from 'lucide-react';
import { useOfflineSync } from '../shared/offline/useOfflineSync';

const navItems = [
  { to: '/today', label: 'Today', Icon: CalendarDays }, { to: '/train', label: 'Train', Icon: Dumbbell },
  { to: '/progress', label: 'Progress', Icon: TrendingUp }, { to: '/coach', label: 'Coach', Icon: Sparkles },
  { to: '/profile', label: 'Profile', Icon: UserRound },
];
export function AppLayout() {
  const { pathname } = useLocation();
  const workout = pathname === '/train/session' || pathname === '/sessions/new';
  const sync = useOfflineSync();
  const issue = sync.status === 'Conflict' || sync.status === 'Sync failed' || sync.status === 'Needs login';
  const SyncIcon = issue ? TriangleAlert : sync.status === 'Syncing' ? RefreshCw : sync.status === 'Synced' ? CloudCheck : CloudOff;
  return <div className={`app-shell ${workout ? 'workout-mode' : ''}`}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="app-header">
      <div className="app-container header-row">
        <NavLink to="/today" className="brand-lockup"><Dumbbell size={22} aria-hidden="true" />Density Coach</NavLink>
        {!workout && <nav className="desktop-nav" aria-label="Primary navigation">{navItems.map(({ to, label, Icon }) => <NavLink key={to} to={to}
          end={to === '/today'} className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}><Icon size={18} aria-hidden="true" />{label}</NavLink>)}</nav>}
        <NavLink to="/profile?tab=sync" className={`sync-link ${issue ? 'sync-link-warning' : ''}`} aria-label={`Sync Center: ${sync.status} (${sync.queuedCount} queued)`} title={sync.lastError ?? sync.status}>
          <SyncIcon size={18} aria-hidden="true" /><span>{issue || !sync.queuedCount || sync.status === 'Syncing' ? sync.status : `${sync.queuedCount} saved on device`}</span></NavLink>
      </div>
    </header>
    <main id="main-content" tabIndex={-1} className="app-container app-main"><Outlet /></main>
    {!workout && <nav className="bottom-tabbar" aria-label="Primary navigation"><div className="mx-auto grid max-w-xl grid-cols-5 gap-1">
      {navItems.map(({ to, label, Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `bottom-tab min-w-0 ${isActive ? 'bottom-tab-active' : ''}`}>
        <Icon size={21} aria-hidden="true" /><span>{label}</span></NavLink>)}</div></nav>}
  </div>;
}
