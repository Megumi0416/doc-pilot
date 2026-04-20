import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AxiosError } from 'axios'
import { getWebAuthPublic } from '@/api/generated/web-auth-public/web-auth-public'
import { hasAuthSession, saveAuthSession } from '@/utils/auth-session'

const authApi = getWebAuthPublic()

const initialForm = {
  username: '',
  password: '',
  captchaCode: '',
}

function resolveCaptchaImage(image?: string) {
  if (!image) {
    return ''
  }

  return image.startsWith('data:') ? image : `data:image/png;base64,${image}`
}

function resolveErrorMessage(error: unknown) {
  if (error instanceof AxiosError) {
    return (error.response?.data as { message?: string } | undefined)?.message ?? error.message
  }

  return '登录失败，请稍后再试'
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState(initialForm)
  const [captchaKey, setCaptchaKey] = useState('')
  const [captchaImage, setCaptchaImage] = useState('')
  const [message, setMessage] = useState('')
  const [isLoadingCaptcha, setIsLoadingCaptcha] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    void refreshCaptcha()
  }, [])

  if (hasAuthSession()) {
    return <Navigate to="/" replace />
  }

  async function refreshCaptcha() {
    setIsLoadingCaptcha(true)
    setMessage('')

    try {
      const response = await authApi.getWebCaptcha()
      if (response.code === 200 && response.data) {
        setCaptchaKey(response.data.captchaKey ?? '')
        setCaptchaImage(resolveCaptchaImage(response.data.captchaImage))
        return
      }

      setMessage(response.message ?? '验证码加载失败')
    } catch (error) {
      setMessage(resolveErrorMessage(error))
    } finally {
      setIsLoadingCaptcha(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!captchaKey) {
      setMessage('验证码尚未准备好，请刷新后重试')
      return
    }

    setIsSubmitting(true)
    setMessage('')

    try {
      const response = await authApi.loginWebUser({
        username: form.username.trim(),
        password: form.password,
        captchaKey,
        captchaCode: form.captchaCode.trim(),
      })

      if (response.code === 200 && response.data?.accessToken && response.data.refreshToken) {
        saveAuthSession(response.data)
        navigate('/', { replace: true })
        return
      }

      setMessage(response.message ?? '登录失败，请检查输入后重试')
      await refreshCaptcha()
      setForm((current) => ({ ...current, captchaCode: '' }))
    } catch (error) {
      setMessage(resolveErrorMessage(error))
      await refreshCaptcha()
      setForm((current) => ({ ...current, captchaCode: '' }))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f4efe7] text-[#16130f]">
      <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
        <section className="relative overflow-hidden bg-[#1e1814] px-6 py-8 text-[#f7f2ea] sm:px-10 lg:px-14 lg:py-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(196,129,74,0.28),_transparent_36%),radial-gradient(circle_at_bottom_right,_rgba(244,239,231,0.12),_transparent_30%),linear-gradient(135deg,_#1e1814_0%,_#2e241d_55%,_#17120f_100%)]" />
          <div className="relative flex h-full flex-col">
            <header className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f6d9b8] text-sm font-bold text-[#1e1814] shadow-floating">
                  DP
                </span>
                <div>
                  <p className="font-display text-lg font-semibold">Doc Pilot</p>
                  <p className="text-sm text-[#d7cbbd]">文档任务工作台</p>
                </div>
              </div>
              <nav className="flex rounded-full border border-[#5e5148] bg-white/5 p-1 text-sm">
                <span className="rounded-full bg-[#f7f2ea] px-4 py-2 font-semibold text-[#1e1814]">登录</span>
                <Link
                  to="/register?from=login"
                  className="rounded-full px-4 py-2 font-medium text-[#c8bbad] transition hover:text-white"
                >
                  注册
                </Link>
              </nav>
            </header>

            <div className="mt-14 max-w-[620px] lg:mt-24">
              <p className="text-sm uppercase tracking-[0.32em] text-[#d0a678]">Sign in to continue</p>
              <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] sm:text-5xl">
                把登录页做成一块清楚、可直接联调的工作面板。
              </h1>
              <p className="mt-6 max-w-[520px] text-base leading-7 text-[#d7cbbd] sm:text-lg">
                使用后端刚生成的 web auth API，支持验证码刷新、登录结果提示和 token 持久化。你登录成功后，会直接进入前台工作区首页。
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {[
                ['验证码', '图形验证码实时刷新，避免重复提交'],
                ['路由', '独立 /login 页面与受保护首页'],
                ['联调', '登录态写入本地并自动带上 Authorization'],
              ].map(([title, text]) => (
                <article key={title} className="rounded-3xl border border-[#5e5148] bg-white/5 p-4 backdrop-blur-sm">
                  <p className="text-sm font-semibold text-[#f7f2ea]">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-[#c8bbad]">{text}</p>
                </article>
              ))}
            </div>

            <div className="mt-auto pt-10">
              <div className="flex flex-wrap items-center gap-3 text-sm text-[#c8bbad]">
                <span className="rounded-full bg-white/10 px-3 py-1">默认入口：`/login`</span>
                <span className="rounded-full bg-white/10 px-3 py-1">登录后跳转：`/`</span>
                <span className="rounded-full bg-white/10 px-3 py-1">开发端口：7001</span>
              </div>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-[520px] rounded-[32px] border border-[#d8c8b6] bg-[#fffaf3] p-6 shadow-[0_30px_80px_rgba(60,35,17,0.12)] sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[#9f6a36]">Account</p>
                <h2 className="mt-2 font-display text-3xl font-bold text-[#1d1712]">登录前台账号</h2>
              </div>
              <div className="rounded-2xl bg-[#efe3d3] px-3 py-2 text-right">
                <p className="text-xs uppercase tracking-[0.18em] text-[#7a5432]">状态</p>
                <p className="mt-1 text-sm font-semibold text-[#1d1712]">
                  {isSubmitting ? '提交中' : isLoadingCaptcha ? '加载验证码' : '可登录'}
                </p>
              </div>
            </div>

            {location.search.includes('expired=1') ? (
              <div className="mt-6 rounded-2xl border border-[#e5c08b] bg-[#fff1db] px-4 py-3 text-sm leading-6 text-[#7a4c1d]">
                登录状态已失效，请重新登录。
              </div>
            ) : null}

            {message ? (
              <div className="mt-6 rounded-2xl border border-[#e6c5b1] bg-[#fff0e7] px-4 py-3 text-sm leading-6 text-[#8b4521]">
                {message}
              </div>
            ) : null}

            <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-[#3b3129]">用户名</span>
                <input
                  value={form.username}
                  onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))}
                  className="h-12 w-full rounded-2xl border border-[#d8c8b6] bg-white px-4 text-sm text-[#16130f] outline-none transition placeholder:text-[#a28f7d] focus:border-[#9f6a36] focus:ring-2 focus:ring-[#efd9bf]"
                  placeholder="输入用户名"
                  autoComplete="username"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-[#3b3129]">密码</span>
                <input
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                  className="h-12 w-full rounded-2xl border border-[#d8c8b6] bg-white px-4 text-sm text-[#16130f] outline-none transition placeholder:text-[#a28f7d] focus:border-[#9f6a36] focus:ring-2 focus:ring-[#efd9bf]"
                  placeholder="输入密码"
                  autoComplete="current-password"
                  required
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-[#3b3129]">验证码</span>
                  <input
                    value={form.captchaCode}
                    onChange={(event) => setForm((current) => ({ ...current, captchaCode: event.target.value }))}
                    className="h-12 w-full rounded-2xl border border-[#d8c8b6] bg-white px-4 text-sm uppercase tracking-[0.18em] text-[#16130f] outline-none transition placeholder:text-[#a28f7d] focus:border-[#9f6a36] focus:ring-2 focus:ring-[#efd9bf]"
                    placeholder="输入图中字符"
                    autoComplete="off"
                    required
                  />
                </label>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#3b3129]">图形验证码</span>
                    <button
                      type="button"
                      onClick={() => void refreshCaptcha()}
                      className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9f6a36] transition hover:text-[#6f4825]"
                    >
                      刷新
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => void refreshCaptcha()}
                    className="grid h-12 w-full place-items-center overflow-hidden rounded-2xl border border-dashed border-[#ccb49f] bg-white"
                    aria-label="点击刷新验证码"
                  >
                    {captchaImage ? (
                      <img src={captchaImage} alt="登录验证码" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-sm text-[#8f7a67]">加载中...</span>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isLoadingCaptcha}
                className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-[#1d1712] px-5 text-sm font-semibold text-[#fffaf3] transition hover:bg-[#352920] disabled:cursor-not-allowed disabled:bg-[#7d736b]"
              >
                {isSubmitting ? '正在登录...' : '登录并进入工作区'}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-[#f4eadc] px-4 py-3 text-sm leading-6 text-[#5d4d40]">
              <span>还没有前台账号？现在可以直接去注册。</span>
              <Link
                to="/register?from=login"
                className="font-semibold text-[#1d1712] underline decoration-[#9f6a36]/50 underline-offset-4"
              >
                创建账号
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
