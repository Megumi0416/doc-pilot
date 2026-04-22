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
    title: '大模型RAG应用开发之PDF解析工具对比',
    type: '网页',
    tags: ['正文提取', '广告过滤', '结构保留'],
    isNew: true,
  },
  {
    id: '2',
    title: '应用化学研究论文',
    type: '论文',
    tags: ['分子结构', '化学反应', '多栏识别'],
  },
  {
    id: '3',
    title: '医学临床研究论文',
    type: '论文',
    tags: ['旋转表', '少线表', '整页表格'],
  },
  {
    id: '4',
    title: '证券研究院报告',
    type: '报告',
    tags: ['少线表', '页眉页脚'],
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
