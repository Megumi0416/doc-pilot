import { Link } from 'react-router-dom'
import logoImage from '../assets/logo.png'
import processingScreenshot from '../assets/文档处理中截图.png'
import workspaceScreenshot from '../assets/workspace简洁截图.png'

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
    title: '复杂需求理解',
    description: '不只识别文档内容，还能理解你的处理目标。Agent 会结合需求拆解任务，减少重复沟通和手工整理。',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
        <path d="M9.813 15.904 9 18.75l-2.844.813a1.125 1.125 0 000 2.124L9 22.5l.813 2.844a1.125 1.125 0 002.124 0L12.75 22.5l2.844-.813a1.125 1.125 0 000-2.124L12.75 18.75l-.813-2.846a1.125 1.125 0 00-2.124 0ZM18.25 7.5 18 8.25l-.75.25a.75.75 0 000 1.5l.75.25.25.75a.75.75 0 001.5 0l.25-.75.75-.25a.75.75 0 000-1.5l-.75-.25-.25-.75a.75.75 0 00-1.5 0ZM16.5 2.25l-.317.95-.95.317a.75.75 0 000 1.466l.95.317.317.95a.75.75 0 001.466 0l.317-.95.95-.317a.75.75 0 000-1.466l-.95-.317-.317-.95a.75.75 0 00-1.466 0Z" strokeLinecap="round" strokeLinejoin="round" />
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

const steps = [
  { step: '1', title: '上传文档', desc: '拖拽或选择文件，支持 PDF、Word、Excel 等主流格式' },
  { step: '2', title: '补充要求', desc: '描述你的处理需求，AI 会理解并生成任务计划' },
  { step: '3', title: '追踪进度', desc: '实时查看处理状态，每个环节透明可控' },
  { step: '4', title: '获取结果', desc: '下载处理完成的文档，或直接在线预览和编辑' },
]

const quickLabels = ['Agent 协助处理', '复杂文档拆解', '进度全程可见']

export function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-cream">
      <nav className="fixed left-0 right-0 top-0 z-50 border-b border-espresso/5 bg-cream/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <img
              src={logoImage}
              alt="Doc Pilot logo"
              className="h-10 w-10 rounded-2xl object-cover shadow-[0_14px_40px_-24px_rgba(11,87,240,0.85)] ring-1 ring-[#0b57f0]/10"
            />
            <div className="flex flex-col">
              <span className="font-serif-display text-lg font-semibold tracking-tight text-espresso">
                Doc Pilot
              </span>
              <span className="text-[11px] uppercase tracking-[0.24em] text-[#0b57f0]/70">
                Document Workflow
              </span>
            </div>
          </div>

          <div className="hidden items-center gap-8 text-sm font-medium text-soft-brown md:flex">
            <a href="#features" className="transition hover:text-espresso">功能</a>
            <a href="#how-it-works" className="transition hover:text-espresso">工作流程</a>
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

      <section className="grain-overlay relative overflow-hidden pb-24 pt-32 lg:pb-28 lg:pt-40">
        <div className="pointer-events-none absolute -right-16 top-0 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,_rgba(11,87,240,0.18),_transparent_72%)] blur-3xl" />
        <div className="pointer-events-none absolute left-[-120px] top-20 h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,_rgba(34,197,255,0.18),_transparent_70%)] blur-3xl" />
        <div className="pointer-events-none absolute bottom-[-120px] right-[10%] h-[320px] w-[320px] rounded-full bg-gradient-to-tr from-caramel/15 to-transparent blur-3xl" />

        <div className="relative mx-auto grid max-w-[1280px] items-center gap-14 px-6 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:px-10">
          <div className="text-center lg:text-left">
            <div className="animate-fade-up inline-flex items-center gap-3 rounded-full border border-[#0b57f0]/10 bg-white/80 px-4 py-1.5 text-sm shadow-[0_12px_40px_-28px_rgba(11,87,240,0.8)] backdrop-blur">
              <img src={logoImage} alt="" aria-hidden="true" className="h-6 w-6 rounded-full object-cover" />
              <span className="font-medium text-walnut">Agent 驱动的智能文档工作台</span>
            </div>

            <h1 className="animate-fade-up stagger-1 mt-8 font-serif-display text-5xl font-bold leading-[1.05] tracking-tight text-espresso sm:text-6xl lg:text-7xl">
              让 Agent 协助你处理
              <br />
              <span className="relative inline-block text-[#0b57f0]">
                复杂又枯燥的文档工作
                <span className="absolute -bottom-2 left-0 right-0 h-3 rounded-full bg-[#8fdcff]/35 sm:h-4" />
              </span>
            </h1>

            <p className="animate-fade-up stagger-2 mx-auto mt-6 max-w-[620px] text-lg leading-relaxed text-soft-brown lg:mx-0 lg:text-xl">
              上传文档、描述需求、追踪进度、获取结果。
              <br className="hidden sm:block" />
              Doc Pilot 将繁琐的文档处理变成一条清晰的自动化流水线。
            </p>

            <div className="animate-fade-up stagger-3 mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start">
              <Link
                to="/auth?tab=register"
                className="group inline-flex h-12 items-center gap-2 rounded-2xl bg-espresso px-8 text-base font-semibold text-cream shadow-floating transition-all duration-300 hover:bg-cocoa hover:shadow-glow"
              >
                免费创建工作区
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1">
                  <path fillRule="evenodd" d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z" clipRule="evenodd" />
                </svg>
              </Link>
              <a
                href="#features"
                className="inline-flex h-12 items-center rounded-2xl border border-espresso/15 px-8 text-base font-medium text-walnut transition hover:border-espresso/30 hover:text-espresso"
              >
                了解核心能力
              </a>
            </div>

            <div className="animate-fade-up stagger-4 mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              {quickLabels.map((label) => (
                <span
                  key={label}
                  className="rounded-full border border-espresso/8 bg-white/70 px-4 py-2 text-sm font-medium text-soft-brown backdrop-blur"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          <div className="animate-fade-up stagger-5 relative mx-auto w-full max-w-[720px] lg:mx-0">
            <div className="absolute left-8 top-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,_rgba(34,197,255,0.22),_transparent_70%)] blur-3xl" />
            <div className="absolute right-4 top-1/3 h-52 w-52 rounded-full bg-[radial-gradient(circle,_rgba(11,87,240,0.18),_transparent_68%)] blur-3xl" />

            <div className="relative z-10 rounded-[36px] border border-white/80 bg-white/75 p-3 shadow-[0_40px_120px_-45px_rgba(10,23,49,0.45)] backdrop-blur">
              <div className="absolute left-7 top-6 inline-flex items-center gap-2 rounded-full border border-espresso/8 bg-white/85 px-3 py-1 text-xs font-medium text-walnut shadow-[0_12px_30px_-24px_rgba(17,24,39,0.7)]">
                <span className="h-2 w-2 rounded-full bg-[#0b57f0]" />
                工作区总览
              </div>
              <img
                src={workspaceScreenshot}
                alt="Doc Pilot 工作区首页截图"
                className="w-full rounded-[28px] border border-[#e8dfd5] shadow-[0_24px_70px_-45px_rgba(17,24,39,0.35)]"
              />
            </div>

            <div className="relative z-20 ml-auto -mt-14 w-[82%] max-w-[420px] rounded-[32px] border border-white/80 bg-white/90 p-3 shadow-[0_28px_80px_-40px_rgba(17,25,40,0.5)] backdrop-blur md:-mt-24 md:rotate-[4deg]">
              <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-[#fff3f1] px-3 py-1 text-xs font-medium text-[#b45c39]">
                <span className="h-2 w-2 rounded-full bg-[#ff9c73]" />
                AI 解析进度
              </div>
              <img
                src={processingScreenshot}
                alt="Doc Pilot 文档解析过程截图"
                className="w-full rounded-[24px] border border-[#efe3da] shadow-[0_20px_60px_-42px_rgba(17,24,39,0.38)]"
              />
            </div>

            <div className="absolute -left-3 top-16 hidden w-44 rounded-3xl border border-white/70 bg-[#0b57f0] p-4 text-white shadow-[0_24px_80px_-45px_rgba(11,87,240,0.85)] sm:block">
              <p className="text-[11px] uppercase tracking-[0.24em] text-white/70">Brand</p>
              <div className="mt-3 flex items-center gap-3">
                <img src={logoImage} alt="" aria-hidden="true" className="h-10 w-10 rounded-2xl object-cover" />
                <div>
                  <p className="font-semibold">Doc Pilot</p>
                  <p className="text-xs text-white/70">Smart workflow</p>
                </div>
              </div>
            </div>

            <div className="absolute -right-2 bottom-24 hidden w-52 rounded-3xl border border-espresso/6 bg-white/85 p-4 backdrop-blur lg:block">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#0b57f0]">Workflow</p>
              <p className="mt-2 text-sm font-semibold text-espresso">上传、理解、处理、输出</p>
              <p className="mt-1 text-xs leading-5 text-soft-brown">
                用一个工作区承接 Agent 处理文档的完整链路。
              </p>
            </div>
          </div>
        </div>
      </section>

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

      <section id="how-it-works" className="grain-overlay relative overflow-hidden bg-espresso py-24 text-cream lg:py-32">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[600px] w-[800px] -translate-x-1/2 bg-gradient-to-b from-caramel/8 to-transparent blur-3xl" />

        <div className="relative mx-auto max-w-[1280px] px-6 lg:px-10">
          <div className="mx-auto max-w-[640px] text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-caramel">工作流程</p>
            <h2 className="mt-4 font-serif-display text-4xl font-bold tracking-tight lg:text-5xl">
              四步完成，简单直接
            </h2>
            <p className="mt-4 text-base leading-relaxed text-cream/60">
              不需要复杂的配置和学习成本。上传、描述、追踪、获取，就这么简单。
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

      <section className="pb-24 pt-24 lg:pb-32">
        <div className="mx-auto max-w-[1280px] px-6 lg:px-10">
          <div className="grain-overlay relative overflow-hidden rounded-4xl bg-espresso p-10 text-center text-cream lg:p-20">
            <div className="pointer-events-none absolute -left-20 -top-20 h-[300px] w-[300px] rounded-full bg-caramel/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -right-20 h-[300px] w-[300px] rounded-full bg-[#0b57f0]/12 blur-3xl" />

            <div className="relative">
              <img
                src={logoImage}
                alt="Doc Pilot logo"
                className="mx-auto h-16 w-16 rounded-[22px] object-cover shadow-[0_18px_50px_-28px_rgba(34,197,255,0.8)]"
              />
              <h2 className="mt-8 font-serif-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                准备好把文档工作
                <br className="hidden sm:block" />
                变成顺滑流程了吗？
              </h2>
              <p className="mx-auto mt-5 max-w-[520px] text-base leading-relaxed text-cream/60">
                免费创建你的工作区，体验从文档上传到结果交付的完整链路，也让真实产品界面替你完成第一次说服。
              </p>
              <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                <Link
                  to="/auth?tab=register"
                  className="group inline-flex h-12 items-center gap-2 rounded-2xl bg-cream px-8 text-base font-semibold text-espresso transition-all duration-300 hover:bg-white hover:shadow-glow"
                >
                  免费开始使用
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1">
                    <path fillRule="evenodd" d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z" clipRule="evenodd" />
                  </svg>
                </Link>
                <Link
                  to="/auth"
                  className="inline-flex h-12 items-center rounded-2xl border border-cream/20 px-8 text-base font-medium text-cream/80 transition hover:border-cream/40 hover:text-cream"
                >
                  已有账号？登录
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-espresso/6 py-10">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-6 sm:flex-row lg:px-10">
          <div className="flex items-center gap-3">
            <img src={logoImage} alt="Doc Pilot logo" className="h-9 w-9 rounded-2xl object-cover" />
            <div>
              <p className="text-sm font-medium text-espresso">Doc Pilot</p>
              <p className="text-xs uppercase tracking-[0.2em] text-warm-gray">Document Workflow</p>
            </div>
          </div>
          <p className="text-sm text-warm-gray">&copy; {new Date().getFullYear()} Doc Pilot. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
