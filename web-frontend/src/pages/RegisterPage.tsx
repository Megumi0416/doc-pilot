import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AxiosError } from 'axios'
import { getWebAuthPublic } from '@/api/generated/web-auth-public/web-auth-public'
import { hasAuthSession, saveAuthSession } from '@/utils/auth-session'

const authApi = getWebAuthPublic()

const initialForm = {
  username: '',
  nickname: '',
  password: '',
  confirmPassword: '',
  email: '',
  phone: '',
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

  return '注册失败，请稍后再试'
}

export function RegisterPage() {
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

    if (form.password !== form.confirmPassword) {
      setMessage('两次输入的密码不一致')
      return
    }

    setIsSubmitting(true)
    setMessage('')

    try {
      const response = await authApi.registerWebUser({
        username: form.username.trim(),
        nickname: form.nickname.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        captchaKey,
        captchaCode: form.captchaCode.trim(),
      })

      if (response.code === 200 && response.data?.accessToken && response.data.refreshToken) {
        saveAuthSession(response.data)
        navigate('/', { replace: true })
        return
      }

      setMessage(response.message ?? '注册失败，请检查输入后重试')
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
    <main className="min-h-screen bg-[#f3ece4] text-[#16120f]">
      <div className="grid min-h-screen lg:grid-cols-[0.96fr_1.04fr]">
        <section className="relative overflow-hidden bg-[#17120f] px-6 py-8 text-[#f8f3ec] sm:px-10 lg:px-14 lg:py-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(222,156,88,0.2),_transparent_34%),radial-gradient(circle_at_bottom_left,_rgba(248,243,236,0.12),_transparent_32%),linear-gradient(155deg,_#17120f_0%,_#2b211b_52%,_#1a1411_100%)]" />
          <div className="relative flex h-full flex-col">
            <header className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f2d4b1] text-sm font-bold text-[#17120f] shadow-floating">
                  DP
                </span>
                <div>
                  <p className="font-display text-lg font-semibold">Doc Pilot</p>
                  <p className="text-sm text-[#d8cabc]">前台账号注册</p>
                </div>
              </div>
              <nav className="flex rounded-full border border-[#5b4f47] bg-white/5 p-1 text-sm">
                <Link
                  to="/login"
                  className="rounded-full px-4 py-2 font-medium text-[#cabaaa] transition hover:text-white"
                >
                  登录
                </Link>
                <span className="rounded-full bg-[#f8f3ec] px-4 py-2 font-semibold text-[#17120f]">注册</span>
              </nav>
            </header>

            <div className="mt-16 max-w-[620px] lg:mt-24">
              <p className="text-sm uppercase tracking-[0.32em] text-[#d7a571]">Create your workspace</p>
              <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] sm:text-5xl">
                注册完就直接登录，把账号创建和进入工作区合成一步。
              </h1>
              <p className="mt-6 max-w-[540px] text-base leading-7 text-[#d8cabc] sm:text-lg">
                后端当前注册成功后会自动签发 token，所以这个页面提交成功后不会停留在“注册完成”的中间态，而是直接带你进入前台首页。
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {[
                ['必填信息', '用户名、昵称、密码和验证码一次填完'],
                ['可选资料', '邮箱和手机号保留为后续账号联系信息'],
                ['结果体验', '注册成功后自动写入登录态并跳转首页'],
              ].map(([title, text]) => (
                <article key={title} className="rounded-3xl border border-[#5b4f47] bg-white/5 p-4 backdrop-blur-sm">
                  <p className="text-sm font-semibold text-[#f8f3ec]">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-[#cabaaa]">{text}</p>
                </article>
              ))}
            </div>

            <div className="mt-auto pt-10">
              <div className="flex flex-wrap items-center gap-3 text-sm text-[#cabaaa]">
                <span className="rounded-full bg-white/10 px-3 py-1">路由：`/register`</span>
                <span className="rounded-full bg-white/10 px-3 py-1">接口：`registerWebUser`</span>
                <span className="rounded-full bg-white/10 px-3 py-1">成功后自动登录</span>
              </div>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-[620px] rounded-[32px] border border-[#d8c8b6] bg-[#fffaf3] p-6 shadow-[0_30px_80px_rgba(60,35,17,0.12)] sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[#9f6a36]">Register</p>
                <h2 className="mt-2 font-display text-3xl font-bold text-[#1d1712]">创建前台账号</h2>
              </div>
              <div className="rounded-2xl bg-[#efe3d3] px-3 py-2 text-right">
                <p className="text-xs uppercase tracking-[0.18em] text-[#7a5432]">状态</p>
                <p className="mt-1 text-sm font-semibold text-[#1d1712]">
                  {isSubmitting ? '提交中' : isLoadingCaptcha ? '加载验证码' : '可注册'}
                </p>
              </div>
            </div>

            {location.search.includes('from=login') ? (
              <div className="mt-6 rounded-2xl border border-[#d6c0aa] bg-[#f8eee1] px-4 py-3 text-sm leading-6 text-[#76563a]">
                还没有账号也没关系，在这里注册后会直接进入工作区。
              </div>
            ) : null}

            {message ? (
              <div className="mt-6 rounded-2xl border border-[#e6c5b1] bg-[#fff0e7] px-4 py-3 text-sm leading-6 text-[#8b4521]">
                {message}
              </div>
            ) : null}

            <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-[#3b3129]">用户名</span>
                  <input
                    value={form.username}
                    onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))}
                    className="h-12 w-full rounded-2xl border border-[#d8c8b6] bg-white px-4 text-sm text-[#16130f] outline-none transition placeholder:text-[#a28f7d] focus:border-[#9f6a36] focus:ring-2 focus:ring-[#efd9bf]"
                    placeholder="如 alice"
                    autoComplete="username"
                    required
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-[#3b3129]">昵称</span>
                  <input
                    value={form.nickname}
                    onChange={(event) => setForm((current) => ({ ...current, nickname: event.target.value }))}
                    className="h-12 w-full rounded-2xl border border-[#d8c8b6] bg-white px-4 text-sm text-[#16130f] outline-none transition placeholder:text-[#a28f7d] focus:border-[#9f6a36] focus:ring-2 focus:ring-[#efd9bf]"
                    placeholder="显示给你的名称"
                    autoComplete="nickname"
                    required
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-[#3b3129]">密码</span>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                    className="h-12 w-full rounded-2xl border border-[#d8c8b6] bg-white px-4 text-sm text-[#16130f] outline-none transition placeholder:text-[#a28f7d] focus:border-[#9f6a36] focus:ring-2 focus:ring-[#efd9bf]"
                    placeholder="输入密码"
                    autoComplete="new-password"
                    required
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-[#3b3129]">确认密码</span>
                  <input
                    type="password"
                    value={form.confirmPassword}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, confirmPassword: event.target.value }))
                    }
                    className="h-12 w-full rounded-2xl border border-[#d8c8b6] bg-white px-4 text-sm text-[#16130f] outline-none transition placeholder:text-[#a28f7d] focus:border-[#9f6a36] focus:ring-2 focus:ring-[#efd9bf]"
                    placeholder="再输入一次密码"
                    autoComplete="new-password"
                    required
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-[#3b3129]">邮箱</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                    className="h-12 w-full rounded-2xl border border-[#d8c8b6] bg-white px-4 text-sm text-[#16130f] outline-none transition placeholder:text-[#a28f7d] focus:border-[#9f6a36] focus:ring-2 focus:ring-[#efd9bf]"
                    placeholder="可选"
                    autoComplete="email"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-[#3b3129]">手机号</span>
                  <input
                    value={form.phone}
                    onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                    className="h-12 w-full rounded-2xl border border-[#d8c8b6] bg-white px-4 text-sm text-[#16130f] outline-none transition placeholder:text-[#a28f7d] focus:border-[#9f6a36] focus:ring-2 focus:ring-[#efd9bf]"
                    placeholder="可选"
                    autoComplete="tel"
                  />
                </label>
              </div>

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
                      <img src={captchaImage} alt="注册验证码" className="h-full w-full object-cover" />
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
                {isSubmitting ? '正在创建账号...' : '注册并进入工作区'}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-[#f4eadc] px-4 py-3 text-sm leading-6 text-[#5d4d40]">
              <span>已经有账号？直接回到登录页即可。</span>
              <Link
                to="/login"
                className="font-semibold text-[#1d1712] underline decoration-[#9f6a36]/50 underline-offset-4"
              >
                去登录
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
