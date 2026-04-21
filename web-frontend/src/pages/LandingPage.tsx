import { Link } from 'react-router-dom'

const features = [
  {
    tag: '01',
    title: '智能文档解析',
    description: '上传任意格式文档，AI 自动识别结构、提取关键信息，将非结构化内容转化为可操作的任务流。',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
        <path d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    tag: '02',
    title: '任务流追踪',
    description: '从文档到交付，每一步都清晰可见。实时状态面板让你掌控全局，不再遗漏任何环节。',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
        <path d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    tag: '03',
    title: '团队协作空间',
    description: '邀请团队成员共同处理文档任务，评论、标注、分配，所有协作在一个工作区内完成。',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
        <path d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    tag: '04',
    title: '安全与合规',
    description: '企业级数据加密，细粒度权限控制。你的文档数据始终在你的掌控之中，满足严格的合规要求。',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
        <path d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
]

const stats = [
  { value: '99.9%', label: '服务可用性' },
  { value: '<200ms', label: '平均响应时间' },
  { value: '256-bit', label: '数据加密标准' },
]

const steps = [
  { step: '1', title: '上传文档', desc: '拖拽或选择文件，支持 PDF、Word、Excel 等主流格式' },
  { step: '2', title: '补充要求', desc: '描述你的处理需求，AI 会理解并生成任务计划' },
  { step: '3', title: '追踪进度', desc: '实时查看处理状态，每个环节透明可控' },
  { step: '4', title: '获取结果', desc: '下载处理完成的文档，或直接在线预览和编辑' },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-cream">
      {/* Navigation */}
      <nav className="fixed left-0 right-0 top-0 z-50 border-b border-espresso/5 bg-cream/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-espresso font-serif-display text-sm font-bold text-cream">
              D
            </div>
            <span className="font-serif-display text-lg font-semibold tracking-tight text-espresso">
              Doc Pilot
            </span>
          </div>

          <div className="hidden items-center gap-8 text-sm font-medium text-soft-brown md:flex">
            <a href="#features" className="transition hover:text-espresso">功能</a>
            <a href="#how-it-works" className="transition hover:text-espresso">工作流程</a>
            <a href="#stats" className="transition hover:text-espresso">可靠性</a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/auth"
              className="hidden rounded-xl px-4 py-2 text-sm font-medium text-soft-brown transition hover:text-espresso sm:inline-flex"
            >
              登录
            </Link>
            <Link
              to="/auth?tab=register"
              className="inline-flex h-10 items-center rounded-xl bg-espresso px-5 text-sm font-semibold text-cream transition hover:bg-cocoa"
            >
              免费开始
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="grain-overlay relative overflow-hidden pb-20 pt-32 lg:pb-32 lg:pt-44">
        {/* Background decorations */}
        <div className="pointer-events-none absolute -right-32 -top-32 h-[500px] w-[500px] rounded-full bg-gradient-to-br from-caramel/10 to-transparent blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-[400px] w-[400px] rounded-full bg-gradient-to-tr from-honey/8 to-transparent blur-3xl" />

        <div className="relative mx-auto max-w-[1280px] px-6 lg:px-10">
          <div className="mx-auto max-w-[860px] text-center">
            {/* Badge */}
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-caramel/20 bg-linen px-4 py-1.5 text-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-caramel" />
              <span className="font-medium text-walnut">智能文档处理平台</span>
            </div>

            {/* Headline */}
            <h1 className="animate-fade-up stagger-1 mt-8 font-serif-display text-5xl font-bold leading-[1.1] tracking-tight text-espresso sm:text-6xl lg:text-7xl">
              让文档工作
              <br />
              <span className="relative inline-block">
                <span className="relative z-10">自动流转</span>
                <span className="absolute -bottom-1 left-0 right-0 h-3 bg-honey/30 sm:h-4" />
              </span>
            </h1>

            {/* Subtitle */}
            <p className="animate-fade-up stagger-2 mx-auto mt-6 max-w-[600px] text-lg leading-relaxed text-soft-brown lg:text-xl">
              上传文档、描述需求、追踪进度、获取结果。
              <br className="hidden sm:block" />
              Doc Pilot 将繁琐的文档处理变成一条清晰的自动化流水线。
            </p>

            {/* CTA */}
            <div className="animate-fade-up stagger-3 mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link
                to="/auth?tab=register"
                className="group inline-flex h-13 items-center gap-2 rounded-2xl bg-espresso px-8 py-3.5 text-base font-semibold text-cream shadow-floating transition-all duration-300 hover:bg-cocoa hover:shadow-glow"
              >
                免费创建工作区
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1">
                  <path fillRule="evenodd" d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z" clipRule="evenodd" />
                </svg>
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex h-13 items-center rounded-2xl border border-espresso/15 px-8 py-3.5 text-base font-medium text-walnut transition hover:border-espresso/30 hover:text-espresso"
              >
                了解工作流程
              </a>
            </div>
          </div>

          {/* Hero Visual — Abstract document illustration */}
          <div className="animate-fade-up stagger-5 relative mx-auto mt-20 max-w-[960px]">
            <div className="relative overflow-hidden rounded-3xl border border-espresso/8 bg-white p-1 shadow-floating">
              <div className="rounded-[20px] bg-gradient-to-b from-linen to-cream p-8 sm:p-12">
                {/* Mock workspace UI */}
                <div className="flex items-center gap-3 border-b border-espresso/8 pb-6">
                  <div className="h-3 w-3 rounded-full bg-caramel/40" />
                  <div className="h-3 w-3 rounded-full bg-honey/40" />
                  <div className="h-3 w-3 rounded-full bg-parchment" />
                  <div className="ml-4 h-5 w-48 rounded-lg bg-espresso/5" />
                </div>
                <div className="mt-8 grid gap-6 sm:grid-cols-3">
                  {['文档解析中...', '任务已生成', '等待审核'].map((label, i) => (
                    <div key={label} className={`animate-fade-up stagger-${i + 5} rounded-2xl border border-espresso/6 bg-white p-5 shadow-card`}>
                      <div className="flex items-center justify-between">
                        <div className={`h-2 w-2 rounded-full ${i === 0 ? 'animate-pulse bg-caramel' : i === 1 ? 'bg-green-500' : 'bg-warm-gray'}`} />
                        <span className="text-xs font-medium text-warm-gray">{`0${i + 1}`}</span>
                      </div>
                      <p className="mt-4 text-sm font-semibold text-espresso">{label}</p>
                      <div className="mt-3 space-y-2">
                        <div className="h-2 w-full rounded-full bg-espresso/5" />
                        <div className="h-2 w-3/4 rounded-full bg-espresso/5" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {/* Floating accent */}
            <div className="animate-float absolute -right-4 -top-4 grid h-16 w-16 place-items-center rounded-2xl bg-espresso text-cream shadow-floating">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-7 w-7">
                <path d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative py-24 lg:py-32">
        <div className="mx-auto max-w-[1280px] px-6 lg:px-10">
          <div className="mx-auto max-w-[640px] text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-caramel">核心能力</p>
            <h2 className="mt-4 font-serif-display text-4xl font-bold tracking-tight text-espresso lg:text-5xl">
              为文档工作而生的每一个细节
            </h2>
            <p className="mt-4 text-base leading-relaxed text-soft-brown">
              不只是工具，而是一套完整的文档处理工作流。从上传到交付，每个环节都经过精心设计。
            </p>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:gap-8">
            {features.map((feature) => (
              <article
                key={feature.tag}
                className="group relative overflow-hidden rounded-3xl border border-espresso/6 bg-white p-8 transition-all duration-500 hover:border-caramel/20 hover:shadow-card-hover lg:p-10"
              >
                <div className="absolute -right-6 -top-6 font-serif-display text-[120px] font-bold leading-none text-espresso/[0.02] transition-all duration-500 group-hover:text-caramel/[0.06]">
                  {feature.tag}
                </div>
                <div className="relative">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-linen text-walnut transition-colors duration-300 group-hover:bg-espresso group-hover:text-cream">
                    {feature.icon}
                  </div>
                  <h3 className="mt-6 font-serif-display text-xl font-bold text-espresso">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-soft-brown">{feature.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="grain-overlay relative overflow-hidden bg-espresso py-24 text-cream lg:py-32">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[600px] w-[800px] -translate-x-1/2 bg-gradient-to-b from-caramel/8 to-transparent blur-3xl" />

        <div className="relative mx-auto max-w-[1280px] px-6 lg:px-10">
          <div className="mx-auto max-w-[640px] text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-caramel">工作流程</p>
            <h2 className="mt-4 font-serif-display text-4xl font-bold tracking-tight lg:text-5xl">
              四步完成，简单直接
            </h2>
            <p className="mt-4 text-base leading-relaxed text-cream/60">
              不需要复杂的配置和学习成本。上传、描述、追踪、获取 — 就这么简单。
            </p>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((item) => (
              <div key={item.step} className="group relative rounded-3xl border border-cream/8 bg-cream/[0.03] p-6 backdrop-blur-sm transition-all duration-500 hover:border-caramel/30 hover:bg-cream/[0.06]">
                <span className="font-serif-display text-4xl font-bold text-caramel/30 transition-colors duration-300 group-hover:text-caramel/60">
                  {item.step}
                </span>
                <h3 className="mt-4 font-serif-display text-lg font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-cream/50">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section id="stats" className="py-24 lg:py-32">
        <div className="mx-auto max-w-[1280px] px-6 lg:px-10">
          <div className="overflow-hidden rounded-4xl border border-espresso/6 bg-white p-10 shadow-card lg:p-16">
            <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.2fr]">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-caramel">可靠性</p>
                <h2 className="mt-4 font-serif-display text-3xl font-bold tracking-tight text-espresso lg:text-4xl">
                  企业级基础设施，为你的文档保驾护航
                </h2>
                <p className="mt-4 text-sm leading-7 text-soft-brown">
                  我们深知文档数据的重要性。从传输加密到存储安全，从服务可用性到响应速度，每一项指标都经过严格把控。
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-3">
                {stats.map((stat) => (
                  <div key={stat.label} className="rounded-3xl bg-linen p-6 text-center">
                    <p className="font-serif-display text-3xl font-bold text-espresso lg:text-4xl">{stat.value}</p>
                    <p className="mt-2 text-sm font-medium text-soft-brown">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="pb-24 lg:pb-32">
        <div className="mx-auto max-w-[1280px] px-6 lg:px-10">
          <div className="grain-overlay relative overflow-hidden rounded-4xl bg-espresso p-10 text-center text-cream lg:p-20">
            <div className="pointer-events-none absolute -left-20 -top-20 h-[300px] w-[300px] rounded-full bg-caramel/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -right-20 h-[300px] w-[300px] rounded-full bg-honey/8 blur-3xl" />

            <div className="relative">
              <h2 className="font-serif-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                准备好让文档工作
                <br className="hidden sm:block" />
                变得更简单了吗？
              </h2>
              <p className="mx-auto mt-5 max-w-[480px] text-base leading-relaxed text-cream/60">
                免费创建你的工作区，体验从文档上传到结果交付的全流程自动化。
              </p>
              <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                <Link
                  to="/auth?tab=register"
                  className="group inline-flex h-13 items-center gap-2 rounded-2xl bg-cream px-8 py-3.5 text-base font-semibold text-espresso transition-all duration-300 hover:bg-white hover:shadow-glow"
                >
                  免费开始使用
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1">
                    <path fillRule="evenodd" d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z" clipRule="evenodd" />
                  </svg>
                </Link>
                <Link
                  to="/auth"
                  className="inline-flex h-13 items-center rounded-2xl border border-cream/20 px-8 py-3.5 text-base font-medium text-cream/80 transition hover:border-cream/40 hover:text-cream"
                >
                  已有账号？登录
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-espresso/6 py-10">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-6 sm:flex-row lg:px-10">
          <div className="flex items-center gap-2">
            <div className="grid h-7 w-7 place-items-center rounded-lg bg-espresso font-serif-display text-xs font-bold text-cream">
              D
            </div>
            <span className="text-sm font-medium text-soft-brown">Doc Pilot</span>
          </div>
          <p className="text-sm text-warm-gray">&copy; {new Date().getFullYear()} Doc Pilot. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
