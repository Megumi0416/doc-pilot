import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AxiosError } from 'axios'
import { getWebAuthPublic } from '@/api/generated/web-auth-public/web-auth-public'
import { hasAuthSession, saveAuthSession } from '@/utils/auth-session'

const authApi = getWebAuthPublic()

type AuthTab = 'login' | 'register'

function resolveCaptchaImage(image?: string) {
  if (!image) return ''
  return image.startsWith('data:') ? image : `data:image/png;base64,${image}`
}

function resolveErrorMessage(error: unknown, fallback: string) {
  if (error instanceof AxiosError) {
    return (error.response?.data as { message?: string } | undefined)?.message ?? error.message
  }
  return fallback
}

/* ------------------------------------------------------------------ */
/*  Login Form                                                         */
/* ------------------------------------------------------------------ */

function LoginForm({
  onSwitchTab,
  expired,
}: {
  onSwitchTab: () => void
  expired: boolean
}) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '', captchaCode: '' })
  const [captchaKey, setCaptchaKey] = useState('')
  const [captchaImage, setCaptchaImage] = useState('')
  const [message, setMessage] = useState('')
  const [isLoadingCaptcha, setIsLoadingCaptcha] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const refreshCaptcha = useCallback(async () => {
    setIsLoadingCaptcha(true)
    setMessage('')
    try {
      const res = await authApi.getWebCaptcha()
      if (res.code === 200 && res.data) {
        setCaptchaKey(res.data.captchaKey ?? '')
        setCaptchaImage(resolveCaptchaImage(res.data.captchaImage))
        return
      }
      setMessage(res.message ?? '验证码加载失败')
    } catch (e) {
      setMessage(resolveErrorMessage(e, '验证码加载失败'))
    } finally {
      setIsLoadingCaptcha(false)
    }
  }, [])

  useEffect(() => {
    void refreshCaptcha()
  }, [refreshCaptcha])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!captchaKey) {
      setMessage('验证码尚未准备好，请刷新后重试')
      return
    }
    setIsSubmitting(true)
    setMessage('')
    try {
      const res = await authApi.loginWebUser({
        username: form.username.trim(),
        password: form.password,
        captchaKey,
        captchaCode: form.captchaCode.trim(),
      })
      if (res.code === 200 && res.data?.accessToken && res.data.refreshToken) {
        saveAuthSession(res.data)
        navigate('/workspace', { replace: true })
        return
      }
      setMessage(res.message ?? '登录失败，请检查输入后重试')
      await refreshCaptcha()
      setForm((c) => ({ ...c, captchaCode: '' }))
    } catch (error) {
      setMessage(resolveErrorMessage(error, '登录失败，请稍后再试'))
      await refreshCaptcha()
      setForm((c) => ({ ...c, captchaCode: '' }))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div>
        <h2 className="font-serif-display text-3xl font-bold text-espresso">
          欢迎回来
        </h2>
        <p className="mt-2 text-sm text-soft-brown">
          登录你的 Doc Pilot 工作区
        </p>
      </div>

      {expired && (
        <div className="mt-5 rounded-2xl border border-caramel/20 bg-honey/10 px-4 py-3 text-sm text-walnut">
          登录状态已失效，请重新登录。
        </div>
      )}

      {message && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {message}
        </div>
      )}

      <form className="mt-6 flex flex-1 flex-col gap-5" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-walnut">用户名</span>
          <input
            value={form.username}
            onChange={(e) => setForm((c) => ({ ...c, username: e.target.value }))}
            className="h-12 w-full rounded-xl border border-espresso/10 bg-white px-4 text-sm text-espresso outline-none transition placeholder:text-warm-gray focus:border-caramel focus:ring-2 focus:ring-caramel/20"
            placeholder="输入用户名"
            autoComplete="username"
            required
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-walnut">密码</span>
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm((c) => ({ ...c, password: e.target.value }))}
            className="h-12 w-full rounded-xl border border-espresso/10 bg-white px-4 text-sm text-espresso outline-none transition placeholder:text-warm-gray focus:border-caramel focus:ring-2 focus:ring-caramel/20"
            placeholder="输入密码"
            autoComplete="current-password"
            required
          />
        </label>

        <div className="grid grid-cols-[1fr_140px] gap-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-walnut">验证码</span>
            <input
              value={form.captchaCode}
              onChange={(e) => setForm((c) => ({ ...c, captchaCode: e.target.value }))}
              className="h-12 w-full rounded-xl border border-espresso/10 bg-white px-4 text-sm uppercase tracking-widest text-espresso outline-none transition placeholder:text-warm-gray placeholder:normal-case placeholder:tracking-normal focus:border-caramel focus:ring-2 focus:ring-caramel/20"
              placeholder="图中字符"
              autoComplete="off"
              required
            />
          </label>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-sm font-medium text-walnut">图形码</span>
              <button
                type="button"
                onClick={() => void refreshCaptcha()}
                className="text-xs font-medium text-caramel transition hover:text-walnut"
              >
                刷新
              </button>
            </div>
            <button
              type="button"
              onClick={() => void refreshCaptcha()}
              className="grid h-12 w-full place-items-center overflow-hidden rounded-xl border border-dashed border-espresso/10 bg-white"
              aria-label="点击刷新验证码"
            >
              {captchaImage ? (
                <img src={captchaImage} alt="验证码" className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs text-warm-gray">加载中...</span>
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || isLoadingCaptcha}
          className="mt-auto inline-flex h-12 w-full items-center justify-center rounded-xl bg-espresso text-sm font-semibold text-cream transition-all duration-300 hover:bg-cocoa hover:shadow-card disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? '正在登录...' : '登录'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-soft-brown">
        还没有账号？{' '}
        <button
          type="button"
          onClick={onSwitchTab}
          className="font-semibold text-espresso underline decoration-caramel/40 underline-offset-4 transition hover:decoration-caramel"
        >
          立即注册
        </button>
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Register Form                                                      */
/* ------------------------------------------------------------------ */

function RegisterForm({ onSwitchTab }: { onSwitchTab: () => void }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    username: '',
    nickname: '',
    password: '',
    confirmPassword: '',
    email: '',
    phone: '',
    captchaCode: '',
  })
  const [captchaKey, setCaptchaKey] = useState('')
  const [captchaImage, setCaptchaImage] = useState('')
  const [message, setMessage] = useState('')
  const [isLoadingCaptcha, setIsLoadingCaptcha] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const refreshCaptcha = useCallback(async () => {
    setIsLoadingCaptcha(true)
    setMessage('')
    try {
      const res = await authApi.getWebCaptcha()
      if (res.code === 200 && res.data) {
        setCaptchaKey(res.data.captchaKey ?? '')
        setCaptchaImage(resolveCaptchaImage(res.data.captchaImage))
        return
      }
      setMessage(res.message ?? '验证码加载失败')
    } catch (e) {
      setMessage(resolveErrorMessage(e, '验证码加载失败'))
    } finally {
      setIsLoadingCaptcha(false)
    }
  }, [])

  useEffect(() => {
    void refreshCaptcha()
  }, [refreshCaptcha])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!captchaKey) {
      setMessage('验证码尚未准备好，请刷新后重试')
      return
    }
    if (form.password !== form.confirmPassword) {
      setMessage('两次输入的密码不一致')
      return
    }
    setIsSubmitting(true)
    setMessage('')
    try {
      const res = await authApi.registerWebUser({
        username: form.username.trim(),
        nickname: form.nickname.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        captchaKey,
        captchaCode: form.captchaCode.trim(),
      })
      if (res.code === 200 && res.data?.accessToken && res.data.refreshToken) {
        saveAuthSession(res.data)
        navigate('/workspace', { replace: true })
        return
      }
      setMessage(res.message ?? '注册失败，请检查输入后重试')
      await refreshCaptcha()
      setForm((c) => ({ ...c, captchaCode: '' }))
    } catch (error) {
      setMessage(resolveErrorMessage(error, '注册失败，请稍后再试'))
      await refreshCaptcha()
      setForm((c) => ({ ...c, captchaCode: '' }))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div>
        <h2 className="font-serif-display text-3xl font-bold text-espresso">
          创建账号
        </h2>
        <p className="mt-2 text-sm text-soft-brown">
          注册后直接进入你的工作区
        </p>
      </div>

      {message && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {message}
        </div>
      )}

      <form className="mt-6 flex flex-1 flex-col gap-4" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-walnut">用户名</span>
            <input
              value={form.username}
              onChange={(e) => setForm((c) => ({ ...c, username: e.target.value }))}
              className="h-11 w-full rounded-xl border border-espresso/10 bg-white px-4 text-sm text-espresso outline-none transition placeholder:text-warm-gray focus:border-caramel focus:ring-2 focus:ring-caramel/20"
              placeholder="如 alice"
              autoComplete="username"
              required
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-walnut">昵称</span>
            <input
              value={form.nickname}
              onChange={(e) => setForm((c) => ({ ...c, nickname: e.target.value }))}
              className="h-11 w-full rounded-xl border border-espresso/10 bg-white px-4 text-sm text-espresso outline-none transition placeholder:text-warm-gray focus:border-caramel focus:ring-2 focus:ring-caramel/20"
              placeholder="显示名称"
              autoComplete="nickname"
              required
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-walnut">密码</span>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm((c) => ({ ...c, password: e.target.value }))}
              className="h-11 w-full rounded-xl border border-espresso/10 bg-white px-4 text-sm text-espresso outline-none transition placeholder:text-warm-gray focus:border-caramel focus:ring-2 focus:ring-caramel/20"
              placeholder="设置密码"
              autoComplete="new-password"
              required
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-walnut">确认密码</span>
            <input
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setForm((c) => ({ ...c, confirmPassword: e.target.value }))}
              className="h-11 w-full rounded-xl border border-espresso/10 bg-white px-4 text-sm text-espresso outline-none transition placeholder:text-warm-gray focus:border-caramel focus:ring-2 focus:ring-caramel/20"
              placeholder="再次输入"
              autoComplete="new-password"
              required
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-walnut">
              邮箱 <span className="text-warm-gray">(可选)</span>
            </span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))}
              className="h-11 w-full rounded-xl border border-espresso/10 bg-white px-4 text-sm text-espresso outline-none transition placeholder:text-warm-gray focus:border-caramel focus:ring-2 focus:ring-caramel/20"
              placeholder="your@email.com"
              autoComplete="email"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-walnut">
              手机号 <span className="text-warm-gray">(可选)</span>
            </span>
            <input
              value={form.phone}
              onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))}
              className="h-11 w-full rounded-xl border border-espresso/10 bg-white px-4 text-sm text-espresso outline-none transition placeholder:text-warm-gray focus:border-caramel focus:ring-2 focus:ring-caramel/20"
              placeholder="手机号码"
              autoComplete="tel"
            />
          </label>
        </div>

        <div className="grid grid-cols-[1fr_140px] gap-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-walnut">验证码</span>
            <input
              value={form.captchaCode}
              onChange={(e) => setForm((c) => ({ ...c, captchaCode: e.target.value }))}
              className="h-11 w-full rounded-xl border border-espresso/10 bg-white px-4 text-sm uppercase tracking-widest text-espresso outline-none transition placeholder:text-warm-gray placeholder:normal-case placeholder:tracking-normal focus:border-caramel focus:ring-2 focus:ring-caramel/20"
              placeholder="图中字符"
              autoComplete="off"
              required
            />
          </label>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-sm font-medium text-walnut">图形码</span>
              <button
                type="button"
                onClick={() => void refreshCaptcha()}
                className="text-xs font-medium text-caramel transition hover:text-walnut"
              >
                刷新
              </button>
            </div>
            <button
              type="button"
              onClick={() => void refreshCaptcha()}
              className="grid h-11 w-full place-items-center overflow-hidden rounded-xl border border-dashed border-espresso/10 bg-white"
              aria-label="点击刷新验证码"
            >
              {captchaImage ? (
                <img src={captchaImage} alt="验证码" className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs text-warm-gray">加载中...</span>
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || isLoadingCaptcha}
          className="mt-auto inline-flex h-12 w-full items-center justify-center rounded-xl bg-espresso text-sm font-semibold text-cream transition-all duration-300 hover:bg-cocoa hover:shadow-card disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? '正在创建...' : '注册并进入工作区'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-soft-brown">
        已有账号？{' '}
        <button
          type="button"
          onClick={onSwitchTab}
          className="font-semibold text-espresso underline decoration-caramel/40 underline-offset-4 transition hover:decoration-caramel"
        >
          直接登录
        </button>
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Auth Page (combined)                                               */
/* ------------------------------------------------------------------ */

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialTab: AuthTab = searchParams.get('tab') === 'register' ? 'register' : 'login'
  const [activeTab, setActiveTab] = useState<AuthTab>(initialTab)
  const [isAnimating, setIsAnimating] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)
  const expired = searchParams.get('expired') === '1'

  if (hasAuthSession()) {
    return <Navigate to="/workspace" replace />
  }

  function switchTab(tab: AuthTab) {
    if (tab === activeTab || isAnimating) return
    const direction = tab === 'register' ? 'right' : 'left'
    setIsAnimating(true)

    // Update URL without navigation
    const newParams = new URLSearchParams(searchParams)
    if (tab === 'register') {
      newParams.set('tab', 'register')
    } else {
      newParams.delete('tab')
    }
    newParams.delete('expired')
    setSearchParams(newParams, { replace: true })

    // Animate out, swap, animate in
    const el = contentRef.current
    if (!el) {
      setActiveTab(tab)
      setIsAnimating(false)
      return
    }

    el.style.transition = 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
    el.style.transform = direction === 'right' ? 'translateX(-40px)' : 'translateX(40px)'
    el.style.opacity = '0'

    setTimeout(() => {
      setActiveTab(tab)
      el.style.transition = 'none'
      el.style.transform = direction === 'right' ? 'translateX(40px)' : 'translateX(-40px)'

      // Force reflow
      void el.offsetHeight

      el.style.transition = 'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.35s cubic-bezier(0.16, 1, 0.3, 1)'
      el.style.transform = 'translateX(0)'
      el.style.opacity = '1'

      setTimeout(() => {
        setIsAnimating(false)
      }, 350)
    }, 300)
  }

  return (
    <main className="grain-overlay relative flex min-h-screen bg-cream">
      {/* Left panel — branding */}
      <section className="relative hidden w-[48%] overflow-hidden bg-espresso lg:block">
        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(200,149,108,0.15),_transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_rgba(232,184,138,0.08),_transparent_50%)]" />

        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-cream/10 font-serif-display text-sm font-bold text-cream backdrop-blur-sm">
              D
            </div>
            <span className="font-serif-display text-xl font-semibold text-cream">Doc Pilot</span>
          </Link>

          {/* Center content */}
          <div className="max-w-[420px]">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-caramel">
              {activeTab === 'login' ? '欢迎回来' : '加入我们'}
            </p>
            <h1
              className="mt-5 font-serif-display text-4xl font-bold leading-[1.15] text-cream xl:text-5xl"
              style={{
                transition: 'opacity 0.4s ease',
              }}
            >
              {activeTab === 'login'
                ? '你的文档工作区，一直在等你。'
                : '开启智能文档处理的新方式。'}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-cream/50">
              {activeTab === 'login'
                ? '登录后继续你的文档任务，所有进度都已保存。'
                : '注册即刻获得完整的文档处理工作区，从上传到交付全流程自动化。'}
            </p>
          </div>

          {/* Bottom decorative elements */}
          <div className="flex items-end justify-between">
            <div className="space-y-3">
              {['文档解析', '任务追踪', '结果交付'].map((label, i) => (
                <div key={label} className="flex items-center gap-3">
                  <div className={`h-1.5 rounded-full transition-all duration-700 ${i === 0 ? 'w-12 bg-caramel/60' : i === 1 ? 'w-8 bg-caramel/30' : 'w-5 bg-caramel/15'}`} />
                  <span className="text-xs font-medium text-cream/30">{label}</span>
                </div>
              ))}
            </div>

            <p className="text-xs text-cream/20">
              &copy; {new Date().getFullYear()} Doc Pilot
            </p>
          </div>
        </div>
      </section>

      {/* Right panel — form */}
      <section className="flex flex-1 flex-col">
        {/* Mobile header */}
        <div className="flex items-center justify-between p-5 lg:hidden">
          <Link to="/" className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-espresso font-serif-display text-xs font-bold text-cream">
              D
            </div>
            <span className="font-serif-display text-base font-semibold text-espresso">Doc Pilot</span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-8 sm:px-10">
          <div className="w-full max-w-[480px]">
            {/* Tab switcher */}
            <div className="mb-8 flex rounded-2xl bg-linen p-1">
              <button
                type="button"
                onClick={() => switchTab('login')}
                className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${
                  activeTab === 'login'
                    ? 'bg-white text-espresso shadow-card'
                    : 'text-soft-brown hover:text-espresso'
                }`}
              >
                登录
              </button>
              <button
                type="button"
                onClick={() => switchTab('register')}
                className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${
                  activeTab === 'register'
                    ? 'bg-white text-espresso shadow-card'
                    : 'text-soft-brown hover:text-espresso'
                }`}
              >
                注册
              </button>
            </div>

            {/* Animated form container */}
            <div
              ref={contentRef}
              className="min-h-[480px]"
              style={{ willChange: 'transform, opacity' }}
            >
              {activeTab === 'login' ? (
                <LoginForm
                  onSwitchTab={() => switchTab('register')}
                  expired={expired}
                />
              ) : (
                <RegisterForm onSwitchTab={() => switchTab('login')} />
              )}
            </div>

            {/* Back to landing */}
            <div className="mt-6 text-center">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-sm text-warm-gray transition hover:text-espresso"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                  <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd" />
                </svg>
                返回首页
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
