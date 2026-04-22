import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { handleOAuthCallback } from '@/utils/oauth'

export function OAuthCallbackPage() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('正在验证第三方登录...')

  useEffect(() => {
    let cancelled = false

    async function run() {
      try {
        await handleOAuthCallback()
        if (!cancelled) {
          navigate('/workspace', { replace: true })
        }
      } catch (error) {
        const nextMessage = error instanceof Error ? error.message : 'OAuth 登录失败'
        if (!cancelled) {
          setMessage(nextMessage)
          window.setTimeout(() => {
            navigate(`/auth?oauth_error=${encodeURIComponent(nextMessage)}`, { replace: true })
          }, 900)
        }
      }
    }

    void run()

    return () => {
      cancelled = true
    }
  }, [navigate])

  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-6">
      <div className="w-full max-w-md rounded-[28px] border border-espresso/10 bg-white px-8 py-10 text-center shadow-card">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-caramel/30 border-t-caramel" />
        <h1 className="mt-5 font-serif-display text-2xl font-bold text-espresso">
          正在完成登录
        </h1>
        <p className="mt-2 text-sm leading-6 text-soft-brown">{message}</p>
      </div>
    </main>
  )
}
