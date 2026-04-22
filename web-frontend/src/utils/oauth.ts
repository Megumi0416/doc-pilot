import { getWebOauthPublic } from '@/api/generated/web-oauth-public/web-oauth-public'
import { saveAuthSession } from '@/utils/auth-session'
import { getSupabaseClient } from '@/lib/supabase'

const oauthApi = getWebOauthPublic()

export type OAuthProvider = 'github' | 'google'

function normalizeOAuthError(error: unknown, provider: OAuthProvider) {
  const fallbackMessage = provider === 'google' ? 'Google 登录发起失败' : 'GitHub 登录发起失败'
  const message = error instanceof Error ? error.message : fallbackMessage

  if (message.includes('provider is not enabled')) {
    return provider === 'google'
      ? 'Supabase 尚未启用 Google Provider，请先在 Dashboard 完成配置'
      : 'Supabase 尚未启用 GitHub Provider，请先在 Dashboard 完成配置'
  }

  return message
}

export async function startOAuthLogin(provider: OAuthProvider) {
  const supabase = getSupabaseClient()
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  })

  if (error) {
    throw new Error(normalizeOAuthError(error, provider))
  }
}

export async function handleOAuthCallback() {
  const supabase = getSupabaseClient()
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error) {
    throw new Error(error.message)
  }

  if (!session?.access_token) {
    throw new Error('未获取到 OAuth 会话')
  }

  const provider = session.user.app_metadata.provider
  if (provider !== 'github' && provider !== 'google') {
    throw new Error('暂不支持当前 OAuth 提供商')
  }

  const res = await oauthApi.oauthLogin({
    provider,
    supabaseAccessToken: session.access_token,
  })

  if (res.code !== 200 || !res.data?.accessToken || !res.data.refreshToken) {
    throw new Error(res.message ?? 'OAuth 登录失败')
  }

  saveAuthSession(res.data)
  await supabase.auth.signOut()
}
