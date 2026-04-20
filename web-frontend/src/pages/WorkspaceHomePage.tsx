import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AxiosError } from 'axios'
import { getWebAuth } from '@/api/generated/web-auth/web-auth'
import type { WebUserVO } from '@/api/generated/model'
import { clearAuthSession, getAuthSession, updateSessionUser } from '@/utils/auth-session'

const webAuthApi = getWebAuth()

function resolveErrorMessage(error: unknown) {
  if (error instanceof AxiosError) {
    return (error.response?.data as { message?: string } | undefined)?.message ?? error.message
  }

  return '请求失败，请稍后再试'
}

export function WorkspaceHomePage() {
  const navigate = useNavigate()
  const session = getAuthSession()
  const [user, setUser] = useState<WebUserVO | undefined>(session?.user)
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  useEffect(() => {
    let active = true

    async function loadCurrentUser() {
      setIsLoading(true)
      setMessage('')

      try {
        const response = await webAuthApi.getCurrentWebUser()
        if (!active) {
          return
        }

        if (response.code === 200 && response.data) {
          setUser(response.data)
          updateSessionUser(response.data)
        } else {
          setMessage(response.message ?? '当前用户信息获取失败')
        }
      } catch (error) {
        if (!active) {
          return
        }

        setMessage(resolveErrorMessage(error))
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadCurrentUser()

    return () => {
      active = false
    }
  }, [])

  async function handleLogout() {
    setIsLoggingOut(true)

    try {
      await webAuthApi.logoutWebUser()
    } catch {
      // Ignore logout request failure and clear local session anyway.
    } finally {
      clearAuthSession()
      navigate('/login', { replace: true })
      setIsLoggingOut(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f6efe6] px-5 py-6 text-[#17120d] sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
        <header className="rounded-[28px] bg-[#1d1712] px-6 py-5 text-[#fbf7f0] shadow-[0_28px_70px_rgba(23,18,13,0.18)] sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-[#d6b28e]">Doc Pilot Workspace</p>
              <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
                前台登录页已经接通，后续页面可以直接在这里展开。
              </h1>
              <p className="mt-4 max-w-[720px] text-sm leading-7 text-[#d2c5b7] sm:text-base">
                当前页面使用 `/api/v1/auth/me` 做登录后自检，也已经连上 `/api/v1/auth/logout`。
                这让我们后面继续做用户中心、任务列表或注册页时，不需要再重搭登录态基础。
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut}
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-[#5d5148] px-5 text-sm font-semibold text-[#fbf7f0] transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoggingOut ? '退出中...' : '退出登录'}
            </button>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <article className="rounded-[28px] border border-[#dfcfbd] bg-[#fffaf4] p-6 shadow-card sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#9f6a36]">Current user</p>
                <h2 className="mt-2 font-display text-2xl font-bold">登录结果检查</h2>
              </div>
              <span className="rounded-full bg-[#f3e3cf] px-3 py-1 text-xs font-semibold text-[#6f4825]">
                {isLoading ? 'Loading' : 'Ready'}
              </span>
            </div>

            {message ? (
              <div className="mt-6 rounded-2xl border border-[#e6c5b1] bg-[#fff0e7] px-4 py-3 text-sm leading-6 text-[#8b4521]">
                {message}
              </div>
            ) : null}

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                ['用户名', user?.username ?? '未返回'],
                ['昵称', user?.nickname ?? '未设置'],
                ['邮箱', user?.email ?? '未设置'],
                ['手机号', user?.phone ?? '未设置'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-3xl bg-[#f6efe6] p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#85634b]">{label}</p>
                  <p className="mt-3 text-lg font-semibold text-[#17120d]">{value}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-[28px] border border-[#d9ccb9] bg-[linear-gradient(160deg,#fff7ef_0%,#f3e8d9_100%)] p-6 shadow-card sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#9f6a36]">Next step</p>
            <h2 className="mt-2 font-display text-2xl font-bold">路由和认证基础已经具备</h2>

            <div className="mt-6 space-y-4">
              {[
                '访问 /login 可以进入正式登录页并获取验证码',
                '登录成功后 token 已写入本地存储，并由 Axios 自动注入 Authorization',
                '未登录访问 / 会自动跳回 /login',
                '当前首页已使用 generated auth API 获取当前用户信息',
              ].map((item, index) => (
                <div key={item} className="flex items-start gap-3 rounded-2xl bg-white/70 px-4 py-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1d1712] text-xs font-bold text-[#fffaf4]">
                    {index + 1}
                  </span>
                  <p className="text-sm leading-6 text-[#41362d]">{item}</p>
                </div>
              ))}
            </div>
          </article>
        </section>
      </div>
    </main>
  )
}
