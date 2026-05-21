import { FileText } from 'lucide-react'
import { Streamdown } from 'streamdown'
import type { ChatMessage, ToolCallItem, UsageStats } from '../types'
import { ToolCallCard } from './tool-call-card'

type MessageCardProps = {
  message: ChatMessage
  onDownloadFile?: (fileName: string) => void
}

const FILE_TAG_REGEX = /\[file\]([^\]]+)\[\/file\]/g

type AssistantInlineEntry = {
  content: string
  key: string
  fileName?: string // file tag 内联下载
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

function renderUsageStats(usage: UsageStats) {
  return (
    <div className="message-usage-line" aria-label="Token usage">
      <span>{`Prompt ${formatUsageValue(usage.promptTokens)}`}</span>
      <span>{`Completion ${formatUsageValue(usage.completionTokens)}`}</span>
      <span>{`Total ${formatUsageValue(usage.totalTokens)}`}</span>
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
    // Content before this split point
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
  const inlineEntries = buildAssistantInlineEntries(
    message.content,
    message.toolCalls,
  )

  if (inlineEntries.length === 0) {
    return (
      <div className="streamdown-shell">
        <Streamdown
          animated
          className="streamdown-body"
          isAnimating={message.streaming}
          mode={message.streaming ? 'streaming' : 'static'}
        >
          {message.content || (message.streaming ? '...' : '')}
        </Streamdown>
      </div>
    )
  }

  return (
    <div className="assistant-flow">
      {inlineEntries.map((entry) => (
        <div className="assistant-flow-block" key={`${message.id}-${entry.key}`}>
          {entry.fileName ? (
            <button
              className="file-tag-button"
              onClick={() => onDownloadFile?.(entry.fileName!)}
              type="button"
              title={`下载文件: ${entry.fileName}`}
            >
              <FileText size={14} />
              <span>{entry.fileName}</span>
            </button>
          ) : null}

          {entry.content.trim().length > 0 ? (
            <div className="streamdown-shell">
              <Streamdown
                animated
                className="streamdown-body"
                isAnimating={message.streaming}
                mode={message.streaming ? 'streaming' : 'static'}
              >
                {entry.content}
              </Streamdown>
            </div>
          ) : null}

          {entry.tools.length > 0 ? (
            <div className="tool-call-list inline-tool-call-list">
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

export function MessageCard({ message, onDownloadFile }: MessageCardProps) {
  const isAssistant = message.role === 'assistant'

  return (
    <section
      className={`message-block ${isAssistant ? 'assistant-block' : 'user-block'}`}
    >
      <header
        className={`message-meta ${isAssistant ? 'assistant-meta' : 'user-meta'}`}
      >
        <span className="message-time">{formatTime(message.createdAt)}</span>
        {message.model ? (
          <span className="message-model-tag">{message.model}</span>
        ) : null}
      </header>

      <div
        className={`message-content-shell ${isAssistant ? 'assistant-content-shell' : 'user-content-shell'}`}
      >
        {message.reasoning ? (
          <details className="reasoning-inline">
            <summary className="reasoning-summary">思考过程</summary>
            <p className="reasoning-body">{message.reasoning}</p>
          </details>
        ) : null}

        {isAssistant ? (
          renderAssistantContent(message, onDownloadFile)
        ) : (
          <div className="user-message-bubble">
            <div className="user-plain-text">{message.content}</div>
          </div>
        )}

        {message.error ? (
          <p className="message-error-line">{message.error}</p>
        ) : null}

        {isAssistant && message.usage ? renderUsageStats(message.usage) : null}
      </div>
    </section>
  )
}
