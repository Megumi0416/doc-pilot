import { Navigate, Outlet, createBrowserRouter } from 'react-router-dom'
import { hasAuthSession } from './utils/auth-session'
import { LandingPage } from './pages/LandingPage'
import { AuthPage } from './pages/AuthPage'
import { WorkspaceHomePage } from './pages/WorkspaceHomePage'

function ProtectedRoute() {
  if (!hasAuthSession()) {
    return <Navigate to="/auth" replace />
  }

  return <Outlet />
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/auth',
    element: <AuthPage />,
  },
  {
    // Keep old routes as redirects for compatibility
    path: '/login',
    element: <Navigate to="/auth" replace />,
  },
  {
    path: '/register',
    element: <Navigate to="/auth?tab=register" replace />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/workspace',
        element: <WorkspaceHomePage />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
