import { FileText } from 'lucide-react'
import { Streamdown } from 'streamdown'
import type {
  ChatFileBlock,
  ChatMessage,
  ToolCallItem,
  UsageStats,
  WebCreditUsageVO,
} from '@/types/chat'
import { formatCreditAmount } from '@/utils/credit-format'
import { ToolCallCard } from './tool-call-card'

type MessageCardProps = {
  message: ChatMessage
  onDownloadFile?: (fileName: string) => void
}

const FILE_TAG_REGEX = /\[file\]([^\]]+)\[\/file\]/g

type AssistantInlineEntry = {
  content: string
  key: string
  fileName?: string
  tools: ToolCallItem[]
}

function formatTime(value: number): string {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(value)
}

function formatUsageValue(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

function renderUsageStats(
  usage: UsageStats | undefined,
  creditUsage: WebCreditUsageVO | undefined,
) {
  const totalCredits = formatCreditAmount(creditUsage?.totalCredits, { fallback: '' })
  if (!usage && !totalCredits) return null

  return (
    <div
      className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] leading-5 text-muted-foreground/80"
      aria-label="Usage"
    >
      {totalCredits ? <span>{`积分 ${totalCredits}`}</span> : null}
      {usage ? (
        <>
          <span>{`Prompt ${formatUsageValue(usage.promptTokens)}`}</span>
          <span>{`Completion ${formatUsageValue(usage.completionTokens)}`}</span>
          <span>{`Total ${formatUsageValue(usage.totalTokens)}`}</span>
        </>
      ) : null}
    </div>
  )
}

type SplitPoint =
  | { kind: 'file-start'; pos: number; fileName: string; endPos: number }
  | { kind: 'tool'; pos: number; tools: ToolCallItem[] }

function buildAssistantInlineEntries(
  content: string,
  toolCalls: ToolCallItem[],
): AssistantInlineEntry[] {
  if (!content && toolCalls.length === 0) return []

  // Collect file tag positions
  const fileTags: Array<{ pos: number; fileName: string; endPos: number }> = []
  FILE_TAG_REGEX.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = FILE_TAG_REGEX.exec(content)) !== null) {
    fileTags.push({ pos: m.index, fileName: m[1]!, endPos: m.index + m[0].length })
  }

  // Group tool calls by anchor offset
  const toolMap = new Map<number, ToolCallItem[]>()
  for (const tool of toolCalls) {
    const offset = Math.max(0, Math.min(tool.anchorOffset ?? content.length, content.length))
    const list = toolMap.get(offset)
    if (list) {
      list.push(tool)
    } else {
      toolMap.set(offset, [tool])
    }
  }

  // Merge into sorted split points
  const points: SplitPoint[] = []
  for (const ft of fileTags) {
    points.push({ kind: 'file-start', pos: ft.pos, fileName: ft.fileName, endPos: ft.endPos })
  }
  for (const [pos, tools] of toolMap) {
    points.push({ kind: 'tool', pos, tools })
  }
  points.sort((a, b) => a.pos - b.pos)

  const entries: AssistantInlineEntry[] = []
  let cursor = 0

  for (const pt of points) {
    const text = content.slice(cursor, pt.pos)
    if (text.trim().length > 0) {
      entries.push({ content: text, key: `txt-${cursor}`, tools: [] })
    }

    if (pt.kind === 'file-start') {
      entries.push({ content: '', key: `file-${pt.pos}`, tools: [], fileName: pt.fileName })
      cursor = pt.endPos
    } else {
      entries.push({ content: '', key: `tool-${pt.pos}`, tools: pt.tools })
      cursor = pt.pos
    }
  }

  // Tail content
  const tail = content.slice(cursor)
  if (tail.trim().length > 0) {
    entries.push({ content: tail, key: `tail-${cursor}`, tools: [] })
  }

  return entries.filter(
    (entry) =>
      entry.content.trim().length > 0 || entry.tools.length > 0 || entry.fileName,
  )
}

function renderAssistantContent(
  message: ChatMessage,
  onDownloadFile?: (fileName: string) => void,
) {
  const inlineEntries = buildAssistantInlineEntries(message.content, message.toolCalls)
  const explicitFiles = message.files ?? []

  if (inlineEntries.length === 0) {
    return (
      <div>
        <Streamdown
          animated
          className="prose prose-sm max-w-none text-[15px] leading-7 text-foreground dark:prose-invert"
          isAnimating={message.streaming}
          mode={message.streaming ? 'streaming' : 'static'}
        >
          {message.content || (message.streaming ? '...' : '')}
        </Streamdown>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {explicitFiles.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {explicitFiles.map((file) => renderFileButton(file, onDownloadFile))}
        </div>
      ) : null}

      {inlineEntries.map((entry) => (
        <div key={`${message.id}-${entry.key}`} className="space-y-1">
          {entry.fileName && explicitFiles.length === 0
            ? renderFileButton({ displayName: entry.fileName, filename: entry.fileName }, onDownloadFile)
            : null}

          {entry.content.trim().length > 0 ? (
            <div>
              <Streamdown
                animated
                className="prose prose-sm max-w-none text-[15px] leading-7 text-foreground dark:prose-invert"
                isAnimating={message.streaming}
                mode={message.streaming ? 'streaming' : 'static'}
              >
                {entry.content}
              </Streamdown>
            </div>
          ) : null}

          {entry.tools.length > 0 ? (
            <div className="space-y-1">
              {entry.tools.map((tool) => (
                <ToolCallCard key={`${tool.source}-${tool.id}-${tool.streamIndex ?? ''}`} tool={tool} />
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  )
}

function renderFileButton(
  file: ChatFileBlock,
  onDownloadFile?: (fileName: string) => void,
) {
  return (
    <button
      className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-secondary/50 px-2.5 py-1 text-sm hover:bg-secondary transition-colors"
      key={file.filename}
      onClick={() => onDownloadFile?.(file.filename)}
      type="button"
      title={`下载文件: ${file.filename}`}
    >
      <FileText size={14} className="shrink-0 text-muted-foreground" />
      <span className="truncate">{file.displayName || file.filename}</span>
    </button>
  )
}

export function MessageCard({ message, onDownloadFile }: MessageCardProps) {
  const isAssistant = message.role === 'assistant'
  const meta = (
    <header
      className={`flex items-center gap-2 text-xs text-muted-foreground/80 ${
        isAssistant ? 'mb-2' : 'mt-2 justify-end pr-1'
      }`}
    >
      {isAssistant && message.model ? (
        <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] leading-4 text-muted-foreground">
          {message.model}
        </span>
      ) : null}
      <span>{formatTime(message.createdAt)}</span>
    </header>
  )

  return (
    <section
      className={
        isAssistant
          ? 'border-b border-border/40 py-5 last:border-b-0'
          : 'flex flex-col items-end py-5'
      }
    >
      {isAssistant ? meta : null}

      <div className={isAssistant ? 'max-w-none' : 'flex max-w-[78%] flex-col items-end sm:max-w-[720px]'}>
        {message.reasoning ? (
          <details className="mb-3 rounded-lg border border-border/60 bg-muted/20 [&[open]>summary]:mb-2">
            <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-muted-foreground select-none">思考过程</summary>
            <div className="px-3 pb-3 text-sm text-muted-foreground whitespace-pre-wrap border-t border-border/50 pt-2">
              {message.reasoning}
            </div>
          </details>
        ) : null}

        {isAssistant ? (
          renderAssistantContent(message, onDownloadFile)
        ) : (
          <div className="rounded-2xl rounded-tr-md bg-muted px-4 py-3 text-[15px] leading-6 text-foreground shadow-sm ring-1 ring-border/50">
            <div className="whitespace-pre-wrap">{message.content}</div>
          </div>
        )}

        {!isAssistant ? meta : null}

        {message.error ? (
          <p className="mt-2 text-sm text-destructive">{message.error}</p>
        ) : null}

        {isAssistant ? renderUsageStats(message.usage, message.turnCreditUsage) : null}
      </div>
    </section>
  )
}
