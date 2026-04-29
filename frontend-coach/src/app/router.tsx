import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { ActiveSessionPage } from '../features/active-session/pages/ActiveSessionPage';
import { HistoryPage } from '../features/history/pages/HistoryPage';
import { SessionSummaryPage } from '../features/sessions/pages/SessionSummaryPage';
import { TemplatesPage } from '../features/templates/pages/TemplatesPage';
import { TodayPage } from '../features/today/pages/TodayPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/today" replace /> },
      { path: 'today', element: <TodayPage /> },
      { path: 'templates', element: <TemplatesPage /> },
      { path: 'sessions/new', element: <ActiveSessionPage /> },
      { path: 'sessions/summary', element: <SessionSummaryPage /> },
      { path: 'history', element: <HistoryPage /> },
      { path: '*', element: <Navigate to="/today" replace /> },
    ],
  },
]);
