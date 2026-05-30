import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { NotFoundPage } from './NotFoundPage';
import { RouteErrorPage } from './RouteErrorPage';
import { ActiveSessionPage } from '../features/active-session/pages/ActiveSessionPage';
import { HistoryPage } from '../features/history/pages/HistoryPage';
import { ExerciseTimelinePage } from '../features/history/pages/ExerciseTimelinePage';
import { SessionTimelinePage } from '../features/history/pages/SessionTimelinePage';
import { SessionSummaryPage } from '../features/sessions/pages/SessionSummaryPage';
import { TemplatesPage } from '../features/templates/pages/TemplatesPage';
import { TodayPage } from '../features/today/pages/TodayPage';
import { AdminPage } from '../features/admin/AdminPage';
import { CoachPage } from '../features/coach/pages/CoachPage';
import { ExerciseDetailPage } from '../features/exercises/pages/ExerciseDetailPage';
import { ExercisesPage } from '../features/exercises/pages/ExercisesPage';
import { LogPage } from '../features/log/pages/LogPage';
import { ProgressPage } from '../features/progress/pages/ProgressPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to="/today" replace /> },
      { path: 'login', element: <Navigate to="/today" replace />, errorElement: <RouteErrorPage /> },
      { path: 'today', element: <TodayPage />, errorElement: <RouteErrorPage /> },
      { path: 'log', element: <LogPage />, errorElement: <RouteErrorPage /> },
      { path: 'templates', element: <TemplatesPage />, errorElement: <RouteErrorPage /> },
      { path: 'routines', element: <TemplatesPage />, errorElement: <RouteErrorPage /> },
      { path: 'exercises', element: <ExercisesPage />, errorElement: <RouteErrorPage /> },
      { path: 'exercises/:exerciseId', element: <ExerciseDetailPage />, errorElement: <RouteErrorPage /> },
      { path: 'progress', element: <ProgressPage />, errorElement: <RouteErrorPage /> },
      { path: 'coach', element: <CoachPage />, errorElement: <RouteErrorPage /> },
      { path: 'sessions/new', element: <ActiveSessionPage />, errorElement: <RouteErrorPage /> },
      { path: 'sessions/summary', element: <SessionSummaryPage />, errorElement: <RouteErrorPage /> },
      { path: 'history', element: <HistoryPage />, errorElement: <RouteErrorPage /> },
      { path: 'history/exercises/:exerciseId', element: <ExerciseTimelinePage />, errorElement: <RouteErrorPage /> },
      { path: 'history/sessions/:sessionId/timeline', element: <SessionTimelinePage />, errorElement: <RouteErrorPage /> },
      { path: 'admin', element: <AdminPage />, errorElement: <RouteErrorPage /> },
      { path: '*', element: <NotFoundPage />, errorElement: <RouteErrorPage /> },
    ],
  },
]);
