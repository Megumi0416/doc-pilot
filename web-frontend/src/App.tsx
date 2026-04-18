const heroImage =
  'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=2200&q=85'

const workspaceImage =
  'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1600&q=85'

const quickStats = [
  { value: '6 类', label: '输入资料' },
  { value: '0 元', label: '失败任务扣费' },
  { value: '1 条', label: '完整任务记录' },
]

const categories = ['Word 模板', '辅助资料', '字段校验', '结果归档']

const processSteps = [
  {
    label: '01',
    title: '上传目标文档',
    text: '把需要处理的 Word、参考模板和补充资料放进同一个任务。',
  },
  {
    label: '02',
    title: '写清处理要求',
    text: '用自然语言说明要补什么、改什么、保留什么。',
  },
  {
    label: '03',
    title: '跟随执行进度',
    text: '字段识别、内容填充、结果生成，每个阶段都有状态可查。',
  },
  {
    label: '04',
    title: '下载可用结果',
    text: '成功后归档结果和消耗记录，后续修改从同一条任务继续。',
  },
]

const capabilities = [
  'Word 模板解析',
  '多资料合并',
  '字段映射校验',
  '任务进度事件',
  '结果文件归档',
  '成功后结算',
]

const audiences = ['申报材料', '教学资料', '行政表单', '投标文档']

function App() {
  return (
    <main className="min-h-screen bg-paper font-body text-ink">
      <section className="relative min-h-[520px] overflow-hidden bg-ink text-paper lg:min-h-[650px]">
        <img
          src={heroImage}
          alt="桌面上铺开的文件、便签和办公文档"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-ink/70" />

        <header className="relative z-10 mx-auto flex max-w-[1136px] items-center justify-between px-5 py-4 sm:px-8 lg:px-0">
          <a href="#top" className="flex items-center gap-3" aria-label="Doc Pilot 首页">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-paper text-sm font-bold text-ink shadow-card">
              DP
            </span>
            <span className="text-base font-semibold">Doc Pilot</span>
          </a>

          <nav className="hidden items-center gap-2 text-sm font-medium md:flex" aria-label="主导航">
            <a className="rounded-lg bg-paper px-4 py-2 text-ink transition hover:bg-hover" href="#process">
              流程
            </a>
            <a className="rounded-lg bg-chip px-4 py-2 text-ink transition hover:bg-hover" href="#clarity">
              透明度
            </a>
            <a className="rounded-lg bg-chip px-4 py-2 text-ink transition hover:bg-hover" href="#start">
              内测
            </a>
          </nav>
        </header>

        <div
          id="top"
          className="relative z-10 mx-auto flex max-w-[1136px] flex-col justify-center px-5 pb-14 pt-8 sm:px-8 lg:px-0 lg:pt-16"
        >
          <div className="max-w-[680px]">
            <div className="mb-6 flex flex-wrap gap-2" aria-label="文档处理范围">
              {categories.map((item, index) => (
                <span
                  key={item}
                  className={`rounded-lg px-4 py-2 text-sm font-medium ${
                    index === 0 ? 'bg-paper text-ink' : 'bg-paper/15 text-paper'
                  }`}
                >
                  {item}
                </span>
              ))}
            </div>

            <h1 className="font-display text-4xl font-bold leading-[1.12] text-paper sm:text-5xl lg:text-[52px]">
              把难填的 Word，变成清楚的任务流。
            </h1>
            <p className="mt-6 max-w-[620px] text-base leading-7 text-paper/85 sm:text-lg">
              上传目标文档、模板和辅助资料，Doc Pilot 负责识别字段、补全内容、生成结果，并把进度和费用说清楚。
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="#start"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-paper px-5 py-3 text-sm font-semibold text-ink transition hover:bg-hover"
              >
                创建文档任务
              </a>
              <a
                href="#process"
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-paper bg-ink px-5 py-3 text-sm font-semibold text-paper transition hover:bg-paper hover:text-ink"
              >
                查看处理流程
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-ink bg-paper">
        <div className="mx-auto grid max-w-[1136px] grid-cols-1 divide-y divide-ink px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8 lg:px-0">
          {quickStats.map((stat) => (
            <div key={stat.label} className="py-5 sm:px-5 first:sm:pl-0 last:sm:pr-0">
              <p className="font-display text-3xl font-bold leading-tight">{stat.value}</p>
              <p className="mt-1 text-sm font-medium text-body">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1136px] px-5 py-16 sm:px-8 lg:px-0 lg:py-20">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-body">Document work</p>
            <h2 className="mt-3 max-w-[620px] font-display text-3xl font-bold leading-tight sm:text-4xl">
              从文件到结果，保持一条线。
            </h2>
          </div>
          <p className="max-w-[420px] text-base leading-7 text-body">
            任务不再散落在聊天记录、临时文件夹和人工备注里。上传、解析、填充、结算，都回到同一条记录。
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {capabilities.map((item) => (
            <article key={item} className="rounded-lg bg-paper p-5 shadow-card">
              <h3 className="text-xl font-bold leading-snug">{item}</h3>
              <p className="mt-3 text-sm leading-6 text-body">
                面向真实材料处理，保留输入、状态和结果之间的关系。
              </p>
            </article>
          ))}
        </div>
      </section>

      <section id="process" className="border-y border-ink bg-chip">
        <div className="mx-auto grid max-w-[1136px] gap-8 px-5 py-16 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:px-0 lg:py-20">
          <div>
            <p className="text-sm font-semibold text-body">Process</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl">
              普通用户也能看懂每一步。
            </h2>
            <p className="mt-5 text-base leading-7 text-body">
              你只需要交付文件和要求，系统负责把复杂处理拆成可追踪的阶段。
            </p>
          </div>

          <div className="grid gap-3">
            {processSteps.map((step) => (
              <article
                key={step.label}
                className="grid gap-4 rounded-lg bg-paper p-5 shadow-card sm:grid-cols-[4.5rem_1fr]"
              >
                <span className="font-display text-3xl font-bold leading-none">{step.label}</span>
                <div>
                  <h3 className="text-xl font-bold leading-snug">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-body">{step.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="clarity" className="bg-ink text-paper">
        <div className="mx-auto grid max-w-[1136px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:px-0 lg:py-20">
          <div className="min-h-[360px] overflow-hidden rounded-lg bg-paper lg:min-h-[500px]">
            <img
              src={workspaceImage}
              alt="打开笔记本电脑处理表单和文档"
              className="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-sm font-semibold text-muted">Clear by design</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl">
              进度、结果、费用，都有落点。
            </h2>
            <p className="mt-5 text-base leading-7 text-paper/75">
              Doc Pilot 以任务为中心组织文档处理：失败任务不扣费，成功结果可追溯，历史记录可继续修改。
            </p>

            <div className="mt-8 grid grid-cols-2 gap-3">
              {audiences.map((item) => (
                <div key={item} className="rounded-lg border border-paper/30 p-4 text-sm font-semibold">
                  {item}
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-lg bg-paper p-5 text-ink">
              <div className="flex items-center justify-between gap-4 border-b border-ink pb-4">
                <span className="text-sm font-bold">任务 #DP-2048</span>
                <span className="rounded-lg bg-ink px-3 py-1 text-xs font-semibold text-paper">处理中</span>
              </div>
              <div className="mt-4 grid gap-3 text-sm text-body">
                <div className="flex items-center justify-between gap-4">
                  <span>字段映射</span>
                  <span className="font-semibold text-ink">完成</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span>内容填充</span>
                  <span className="font-semibold text-ink">进行中</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span>结果归档</span>
                  <span className="font-semibold text-ink">等待</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="start" className="mx-auto max-w-[1136px] px-5 py-16 sm:px-8 lg:px-0 lg:py-20">
        <div className="grid gap-8 border-t border-ink pt-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-sm font-semibold text-body">Ready</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl">
              下一份文档，从一条任务开始。
            </h2>
          </div>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <p className="max-w-[520px] text-base leading-7 text-body">
              先把目标 Word、模板和资料放进来，再写一句你真正想要的结果。后续处理、下载和继续修改，都从同一条任务进入。
            </p>
            <a
              href="mailto:hello@docpilot.local"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-ink px-5 py-3 text-sm font-semibold text-paper transition hover:bg-body"
            >
              预约前台内测
            </a>
          </div>
        </div>
      </section>

      <footer className="bg-ink text-paper">
        <div className="mx-auto grid max-w-[1136px] gap-8 px-5 py-10 sm:grid-cols-[1.2fr_0.8fr_0.8fr] sm:px-8 lg:px-0">
          <div>
            <p className="font-display text-xl font-bold">Doc Pilot</p>
            <p className="mt-3 max-w-[360px] text-sm leading-6 text-muted">
              面向外部用户的智能文档处理平台，聚焦 Word 填写、修改、整理与结果生成。
            </p>
          </div>
          <div>
            <p className="text-sm font-bold">产品</p>
            <div className="mt-3 grid gap-2 text-sm text-muted">
              <a className="hover:text-paper" href="#process">
                处理流程
              </a>
              <a className="hover:text-paper" href="#clarity">
                透明结算
              </a>
            </div>
          </div>
          <div>
            <p className="text-sm font-bold">联系</p>
            <div className="mt-3 grid gap-2 text-sm text-muted">
              <a className="hover:text-paper" href="mailto:hello@docpilot.local">
                hello@docpilot.local
              </a>
              <span>© 2026 Doc Pilot</span>
            </div>
          </div>
        </div>
      </footer>
    </main>
  )
}

export default App
