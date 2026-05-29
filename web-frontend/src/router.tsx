import { Navigate, Outlet, createBrowserRouter } from 'react-router-dom'
import { hasAuthSession } from './utils/auth-session'
import { LandingPage } from './pages/LandingPage'
import { AuthPage } from './pages/AuthPage'
import { OAuthCallbackPage } from './pages/OAuthCallbackPage'
import { WorkspaceHomePage } from './pages/WorkspaceHomePage'
import { WorkspaceChatPage } from './pages/WorkspaceChatPage'
import { ProfilePage } from './pages/ProfilePage'
import { RechargePage } from './pages/RechargePage'
import { WorkspaceLayout } from './components/workspace/WorkspaceLayout'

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
    path: '/auth/callback',
    element: <OAuthCallbackPage />,
  },
  {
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
        element: <WorkspaceLayout />,
        children: [
          { index: true, element: <WorkspaceHomePage /> },
          { path: 'chat', element: <WorkspaceChatPage /> },
          { path: 'chat/:id', element: <WorkspaceChatPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'recharge', element: <RechargePage /> },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
