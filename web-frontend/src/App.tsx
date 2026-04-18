const heroImage =
  'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=2200&q=85'

const workspaceImage =
  'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1400&q=85'

const steps = [
  {
    label: '01',
    title: '上传目标文档',
    text: '保留原始文件，补充模板、资料与自然语言要求。',
  },
  {
    label: '02',
    title: '跟随处理进度',
    text: '字段识别、内容填充、结果生成，每个阶段都有状态可查。',
  },
  {
    label: '03',
    title: '下载可用结果',
    text: '结果归档、消耗结算、历史任务沉淀，后续修改从同一条记录继续。',
  },
]

const capabilities = [
  'Word 模板分析',
  '多资料合并',
  '字段映射校验',
  '任务进度事件',
  '结果文件归档',
  '失败不扣费',
]

const audience = ['申报材料', '教学资料', '行政表单', '投标文件']

function App() {
  return (
    <main className="min-h-screen bg-paper font-body text-ink">
      <section className="relative min-h-[500px] overflow-hidden bg-ink text-paper sm:min-h-[560px] lg:min-h-[680px]">
        <img
          src={heroImage}
          alt="铺满纸张和文件夹的文档处理桌面"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-ink/[0.65]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(16,21,20,0.96),rgba(16,21,20,0.72),rgba(16,21,20,0.18))]" />

        <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
          <a href="#top" className="flex items-center gap-3" aria-label="Doc Pilot 首页">
            <span className="grid h-10 w-10 place-items-center rounded-lg border border-paper/[0.35] bg-paper text-sm font-black text-ink">
              DP
            </span>
            <span className="text-base font-semibold">Doc Pilot</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm text-paper/[0.78] md:flex">
            <a href="#flow" className="transition hover:text-paper">
              流程
            </a>
            <a href="#clarity" className="transition hover:text-paper">
              透明度
            </a>
            <a href="#start" className="transition hover:text-paper">
              开始处理
            </a>
          </nav>
        </header>

        <div
          id="top"
          className="relative z-10 mx-auto flex max-w-7xl flex-col justify-center px-5 pb-14 pt-10 sm:px-8 lg:px-10"
        >
          <div className="max-w-3xl animate-rise">
            <p className="mb-6 inline-flex rounded-lg border border-paper/30 bg-paper/10 px-4 py-2 text-sm text-paper/[0.82] backdrop-blur">
              面向外部用户的智能文档处理平台
            </p>
            <h1 className="font-display text-5xl leading-[0.98] tracking-normal text-paper sm:text-6xl lg:text-7xl">
              把难填的 Word 变成清楚的任务流。
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-paper/[0.82]">
              上传目标文档、模板与辅助资料，Doc Pilot 负责识别字段、填充内容、归档结果，并把每一步处理进度交代清楚。
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a
                href="#start"
                className="inline-flex h-12 items-center justify-center rounded-lg bg-signal px-6 text-sm font-bold text-white transition hover:bg-[#C84231]"
              >
                创建文档任务
              </a>
              <a
                href="#flow"
                className="inline-flex h-12 items-center justify-center rounded-lg border border-paper/[0.35] px-6 text-sm font-bold text-paper transition hover:bg-paper hover:text-ink"
              >
                查看处理流程
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-ink/10 bg-mineral py-3 text-sm font-semibold text-ink">
        <div className="overflow-hidden whitespace-nowrap">
          <div className="inline-flex min-w-full animate-ticker gap-8">
            {[...capabilities, ...capabilities].map((item, index) => (
              <span key={`${item}-${index}`} className="inline-flex items-center gap-8">
                {item}
                <span className="h-1.5 w-1.5 rounded-full bg-signal" />
              </span>
            ))}
          </div>
        </div>
      </section>

      <section id="flow" className="mx-auto grid max-w-7xl gap-10 px-5 py-[4.5rem] sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:px-10 lg:py-24">
        <div>
          <p className="text-sm font-bold uppercase text-fern">Document run</p>
          <h2 className="mt-4 max-w-xl font-display text-4xl leading-tight tracking-normal sm:text-5xl">
            从文件到结果，保持一条线。
          </h2>
          <p className="mt-5 max-w-xl text-base leading-8 text-ink/70">
            任务不再散落在聊天记录、临时文件夹和人工备注里。每一次上传、解析、填充、结算，都回到同一个任务记录。
          </p>
        </div>

        <div className="grid gap-4">
          {steps.map((step) => (
            <article
              key={step.label}
              className="grid min-h-32 grid-cols-[4rem_1fr] gap-5 rounded-lg border border-ink/[0.12] bg-white/70 p-5 shadow-editorial backdrop-blur"
            >
              <span className="font-display text-4xl text-signal">{step.label}</span>
              <div>
                <h3 className="text-xl font-bold">{step.title}</h3>
                <p className="mt-2 leading-7 text-ink/[0.68]">{step.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="clarity" className="bg-ink px-5 py-[4.5rem] text-paper sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="relative min-h-[440px] overflow-hidden rounded-lg border border-paper/[0.18]">
            <img
              src={workspaceImage}
              alt="打开笔记本电脑处理账单和文件"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-ink/[0.45]" />
            <div className="absolute left-8 right-8 top-8 rounded-lg border border-paper/20 bg-paper/90 p-5 text-ink shadow-editorial">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-bold text-steel">任务 #DP-2048</span>
                <span className="rounded-lg bg-fern px-3 py-1 text-xs font-bold text-white">处理中</span>
              </div>
              <div className="relative mt-5 h-32 overflow-hidden rounded-lg border border-ink/[0.12] bg-white">
                <div className="absolute inset-x-4 top-5 h-2 rounded-lg bg-mineral" />
                <div className="absolute inset-x-4 top-12 h-2 rounded-lg bg-mineral" />
                <div className="absolute inset-x-4 top-[4.75rem] h-2 rounded-lg bg-mineral" />
                <div className="absolute left-0 top-0 h-16 w-full animate-scan bg-[linear-gradient(180deg,rgba(224,79,58,0),rgba(224,79,58,0.24),rgba(224,79,58,0))]" />
              </div>
              <p className="mt-4 text-sm leading-6 text-ink/70">
                字段映射完成后进入内容填充，结果文件生成前不会结算。
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-sm font-bold uppercase text-[#89C89F]">Clear by design</p>
            <h2 className="mt-4 font-display text-4xl leading-tight tracking-normal sm:text-5xl">
              进度、结果、费用，都有落点。
            </h2>
            <p className="mt-5 text-base leading-8 text-paper/75">
              Doc Pilot 以任务为中心组织文档处理：失败任务不扣费，成功结果可追溯，历史记录可继续修改。
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {audience.map((item) => (
                <div key={item} className="rounded-lg border border-paper/[0.18] bg-paper/[0.08] p-4 text-sm font-semibold text-paper">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="start" className="mx-auto max-w-7xl px-5 py-[4.5rem] sm:px-8 lg:px-10 lg:py-24">
        <div className="grid gap-8 border-t border-ink/[0.12] pt-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-sm font-bold uppercase text-fern">Ready</p>
            <h2 className="mt-4 font-display text-4xl leading-tight tracking-normal sm:text-5xl">
              下一份文档，从一条任务开始。
            </h2>
          </div>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <p className="max-w-xl text-base leading-8 text-ink/70">
              先把目标 Word、模板和资料放进来，再写一句你真正想要的结果。系统会把后续处理交给任务流。
            </p>
            <a
              href="mailto:hello@docpilot.local"
              className="inline-flex h-12 shrink-0 items-center justify-center rounded-lg bg-ink px-6 text-sm font-bold text-paper transition hover:bg-steel"
            >
              预约前台内测
            </a>
          </div>
        </div>
      </section>
    </main>
  )
}

export default App
