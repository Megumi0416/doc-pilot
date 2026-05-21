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
  tools: ToolCallItem[]
  fileTags: string[]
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

function buildAssistantInlineEntries(
  content: string,
  toolCalls: ToolCallItem[],
): AssistantInlineEntry[] {
  if (!content && toolCalls.length === 0) {
    return []
  }

  const sortedTools = [...toolCalls].sort((left, right) => {
    const leftOffset = left.anchorOffset ?? content.length
    const rightOffset = right.anchorOffset ?? content.length
    if (leftOffset !== rightOffset) return leftOffset - rightOffset
    return left.createdAt - right.createdAt
  })

  // Extract file tags from content
  const fileTags: string[] = []
  const contentWithoutFiles = content.replace(FILE_TAG_REGEX, (match, fileName) => {
    fileTags.push(fileName)
    return ''
  })

  const entries: AssistantInlineEntry[] = []
  let cursor = 0
  let groupIndex = 0

  while (groupIndex < sortedTools.length) {
    const currentTool = sortedTools[groupIndex]
    const anchorOffset = Math.max(
      0,
      Math.min(currentTool?.anchorOffset ?? contentWithoutFiles.length, contentWithoutFiles.length),
    )
    const toolsAtOffset: ToolCallItem[] = []

    while (groupIndex < sortedTools.length) {
      const nextTool = sortedTools[groupIndex]
      const nextOffset = Math.max(
        0,
        Math.min(nextTool?.anchorOffset ?? contentWithoutFiles.length, contentWithoutFiles.length),
      )

      if (nextOffset !== anchorOffset) {
        break
      }

      if (nextTool) {
        toolsAtOffset.push(nextTool)
      }
      groupIndex += 1
    }

    entries.push({
      content: contentWithoutFiles.slice(cursor, anchorOffset),
      key: `entry-${cursor}-${anchorOffset}-${groupIndex}`,
      tools: toolsAtOffset,
      fileTags: [],
    })
    cursor = anchorOffset
  }

  entries.push({
    content: contentWithoutFiles.slice(cursor),
    key: `tail-${cursor}-${contentWithoutFiles.length}`,
    tools: [],
    fileTags: [],
  })

  // Attach file tags to the first entry that has content
  if (fileTags.length > 0 && entries.length > 0) {
    entries[0] = { ...entries[0], fileTags }
  }

  return entries.filter(
    (entry) => entry.content.trim().length > 0 || entry.tools.length > 0 || entry.fileTags.length > 0,
  )
}

function renderAssistantContent(message: ChatMessage, onDownloadFile?: (fileName: string) => void) {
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

          {entry.fileTags.length > 0 ? (
            <div className="file-tag-list">
              {entry.fileTags.map((fileName) => (
                <button
                  className="file-tag-button"
                  key={`file-${fileName}`}
                  onClick={() => onDownloadFile?.(fileName)}
                  type="button"
                  title={`下载文件: ${fileName}`}
                >
                  <FileText size={14} />
                  <span>{fileName}</span>
                </button>
              ))}
            </div>
          ) : null}

          {entry.tools.length > 0 ? (
            <div className="tool-call-list inline-tool-call-list">
              {entry.tools.map((tool) => (
                <ToolCallCard key={tool.id} tool={tool} />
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
