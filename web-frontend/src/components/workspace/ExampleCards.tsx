import { FileTextIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'

interface ExampleItem {
  id: string
  title: string
  type: string
  tags: string[]
  isNew?: boolean
}

const EXAMPLES: ExampleItem[] = [
  {
    id: '1',
    title: '医疗器械产品说明书智能解析',
    type: '文档',
    tags: ['表格提取', '结构化输出', '多语言'],
    isNew: true,
  },
  {
    id: '2',
    title: '法律合同关键条款审查',
    type: '文档',
    tags: ['条款定位', '风险标注', '摘要生成'],
  },
  {
    id: '3',
    title: '学术论文核心观点提取',
    type: '文档',
    tags: ['图表识别', '参考文献', '公式解析'],
  },
  {
    id: '4',
    title: '财务报告数据分析助手',
    type: '文档',
    tags: ['表格识别', '数据比对', '趋势分析'],
  },
]

export function ExampleCards() {
  return (
    <div className="w-full">
      <div className="mb-5 flex items-center gap-2">
        <FileTextIcon className="size-5 text-muted-foreground" />
        <h2 className="text-lg font-semibold text-foreground">示例</h2>
      </div>

      <ScrollArea className="w-full">
        <div className="flex gap-5 pb-4">
          {EXAMPLES.map((example) => (
            <button
              key={example.id}
              className="group flex w-[240px] shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-ring/50 hover:shadow-card"
            >
              <div className="relative flex h-[150px] items-center justify-center bg-muted/40">
                <div className="flex size-16 items-center justify-center rounded-lg bg-background shadow-sm">
                  <FileTextIcon className="size-8 text-muted-foreground/60" />
                </div>
                {example.isNew && (
                  <span className="absolute right-2.5 top-2.5 rounded-md bg-primary px-2 py-0.5 text-[10px] font-bold tracking-wide text-primary-foreground">
                    NEW
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col gap-2.5 p-3.5">
                <div className="flex items-start gap-2">
                  {example.type && (
                    <Badge variant="secondary" className="shrink-0 text-[10px]">
                      {example.type}
                    </Badge>
                  )}
                  <p className="line-clamp-2 text-left text-sm font-medium text-foreground">
                    {example.title}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {example.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className="text-[10px] text-muted-foreground"
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}
