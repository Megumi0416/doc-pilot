import type { WebLoginVO, WebUserVO } from '@/api/generated/model'

export interface AuthSession {
  accessToken: string
  refreshToken: string
  user?: WebUserVO
}

const STORAGE_KEY = 'docpilot.web.auth'

function isBrowser() {
  return typeof window !== 'undefined'
}

export function getAuthSession(): AuthSession | null {
  if (!isBrowser()) {
    return null
  }

  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return null
  }

  try {
    const parsed = JSON.parse(raw) as Partial<AuthSession>
    if (!parsed.accessToken || !parsed.refreshToken) {
      return null
    }

    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      user: parsed.user,
    }
  } catch {
    return null
  }
}

export function hasAuthSession() {
  return Boolean(getAuthSession()?.accessToken)
}

export function saveAuthSession(loginData: WebLoginVO) {
  if (!isBrowser() || !loginData.accessToken || !loginData.refreshToken) {
    return
  }

  const session: AuthSession = {
    accessToken: loginData.accessToken,
    refreshToken: loginData.refreshToken,
    user: loginData.user,
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

export function updateSessionUser(user: WebUserVO) {
  const session = getAuthSession()
  if (!session || !isBrowser()) {
    return
  }

  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...session,
      user,
    } satisfies AuthSession),
  )
}

export function clearAuthSession() {
  if (!isBrowser()) {
    return
  }

  window.localStorage.removeItem(STORAGE_KEY)
}
