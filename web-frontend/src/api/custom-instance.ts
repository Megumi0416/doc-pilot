import Axios, {
  AxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from 'axios'
import { clearAuthSession, getAuthSession, saveAuthSession } from '@/utils/auth-session'

const WEB_REFRESH_TOKEN_URL = '/api/v1/public/auth/refresh'
const REFRESHABLE_STATUS = new Set([401, 403])

export const AXIOS_INSTANCE = Axios.create({
  baseURL: '',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

AXIOS_INSTANCE.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof FormData !== 'undefined' && config.data instanceof FormData && config.headers) {
      config.headers.delete?.('Content-Type')
      config.headers.delete?.('content-type')
      config.headers.set?.('Content-Type', undefined)
    }

    const session = getAuthSession()
    if (session?.accessToken && config.headers && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${session.accessToken}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

let isRefreshing = false
let pendingRequests: Array<{
  resolve: (token: string) => void
  reject: (error: unknown) => void
}> = []

function onRefreshed(newToken: string) {
  pendingRequests.forEach(({ resolve }) => resolve(newToken))
  pendingRequests = []
}

function onRefreshFailed(error: unknown) {
  pendingRequests.forEach(({ reject }) => reject(error))
  pendingRequests = []
}

function redirectToExpiredAuth() {
  clearAuthSession()

  if (typeof window !== 'undefined' && window.location.pathname !== '/auth') {
    window.location.replace('/auth?expired=1')
  }
}

function isWebProtectedApi(url?: string) {
  return Boolean(url?.startsWith('/api/v1/') && !url.startsWith('/api/v1/public/'))
}

AXIOS_INSTANCE.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }
    const status = error.response?.status

    if (!status || !REFRESHABLE_STATUS.has(status)) {
      return Promise.reject(error)
    }

    if (originalRequest.url === WEB_REFRESH_TOKEN_URL) {
      redirectToExpiredAuth()
      return Promise.reject(error)
    }

    if (!isWebProtectedApi(originalRequest.url)) {
      return Promise.reject(error)
    }

    if (originalRequest._retry) {
      redirectToExpiredAuth()
      return Promise.reject(error)
    }

    const session = getAuthSession()
    if (!session?.refreshToken) {
      redirectToExpiredAuth()
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingRequests.push({
          resolve: (newToken: string) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`
            originalRequest._retry = true
            resolve(AXIOS_INSTANCE(originalRequest))
          },
          reject,
        })
      })
    }

    isRefreshing = true
    originalRequest._retry = true

    try {
      const res = await AXIOS_INSTANCE.post(WEB_REFRESH_TOKEN_URL, {
        refreshToken: session.refreshToken,
      })

      const data = res.data
      if (data.code === 200 && data.data?.accessToken && data.data.refreshToken) {
        saveAuthSession(data.data)
        originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`
        onRefreshed(data.data.accessToken)
        return AXIOS_INSTANCE(originalRequest)
      }

      onRefreshFailed(error)
      redirectToExpiredAuth()
      return Promise.reject(error)
    } catch (refreshError) {
      onRefreshFailed(refreshError)
      redirectToExpiredAuth()
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)

export const customInstance = <T>(
  config: AxiosRequestConfig,
  options?: AxiosRequestConfig,
): Promise<T> => {
  const { responseType, ...restConfig } = config
  const mergedConfig: AxiosRequestConfig = {
    ...restConfig,
    ...options,
  }

  // Let the browser set the multipart boundary automatically for FormData uploads.
  if (typeof FormData !== 'undefined' && mergedConfig.data instanceof FormData) {
    if (mergedConfig.headers && 'Content-Type' in mergedConfig.headers) {
      delete (mergedConfig.headers as Record<string, unknown>)['Content-Type']
    }
  }

  return AXIOS_INSTANCE({
    ...mergedConfig,
  }).then(({ data }) => data)
}

export type ErrorType<Error> = AxiosError<Error>
export type BodyType<BodyData> = BodyData
