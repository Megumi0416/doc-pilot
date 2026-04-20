import { Navigate, Outlet, createBrowserRouter } from 'react-router-dom'
import { hasAuthSession } from './utils/auth-session'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { WorkspaceHomePage } from './pages/WorkspaceHomePage'

function ProtectedRoute() {
  if (!hasAuthSession()) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <WorkspaceHomePage />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
