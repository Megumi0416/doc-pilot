import { Download, FileText } from "lucide-react"
import { math } from "@streamdown/math"
import { Streamdown } from "streamdown"
import "katex/dist/katex.min.css"
import "streamdown/styles.css"
import type { ChatMessage, ToolCallItem, CreditUsage } from "../agent-types"
import { getMessageResponseUsage } from "../context-usage"
import { extractAssistantFileLinks, getAgentFileDisplayInfo } from "../file-links"
import { ToolCallCard } from "./ToolCallCard"

type MessageCardProps = {
  message: ChatMessage
  onDownloadFile?: (fileName: string) => void
}

type AssistantInlineEntry = {
  content: string
  key: string
  fileName?: string
  tools: ToolCallItem[]
}

const FILE_TAG_REGEX = /\[file\]([^\]]+)\[\/file\]/g

const STREAMDOWN_PLUGINS = { math }
const STREAMDOWN_TRANSLATIONS = {
  copied: "已复制",
  copyCode: "复制代码",
  downloadFile: "下载文件",
}

function formatTime(value: number): string {
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(value)
}

function formatUsageValue(value: number): string {
  return new Intl.NumberFormat("en-US").format(value)
}

function formatCreditValue(value?: number): string {
  if (value == null) {
    return "-"
  }
  return new Intl.NumberFormat("zh-CN", {
    maximumFractionDigits: 6,
  }).format(value)
}

function hasCreditUsage(usage?: CreditUsage): boolean {
  return usage?.totalCredits != null
}

function renderResponseUsage(message: ChatMessage) {
  const usage = getMessageResponseUsage(message)
  const creditUsage = message.turnCreditUsage
  if (!usage && !hasCreditUsage(creditUsage)) {
    return null
  }

  return (
    <div className="message-response-usage" aria-label="Response token usage">
      {usage ? (
        <>
          <span>Prompt {formatUsageValue(usage.promptTokens)}</span>
          <span>Completion {formatUsageValue(usage.completionTokens)}</span>
          <span>Total {formatUsageValue(usage.totalTokens)}</span>
        </>
      ) : null}
      {hasCreditUsage(creditUsage) ? (
        <span>Credits {formatCreditValue(creditUsage?.totalCredits)}</span>
      ) : null}
      {message.creditUsageStatus && message.creditUsageStatus !== "COMPLETE" ? (
        <span>统计不完整</span>
      ) : null}
    </div>
  )
}

function toolCallKey(tool: ToolCallItem, index: number): string {
  return [
    tool.source,
    tool.id,
    tool.streamIndex ?? "x",
    tool.createdAt,
    index,
  ].join(":")
}

function buildAssistantInlineEntries(
  content: string,
  toolCalls: ToolCallItem[],
): AssistantInlineEntry[] {
  if (!content && toolCalls.length === 0) {
    return []
  }

  // Collect explicit file tags and plain workspace paths.
  const fileTags: Array<{ pos: number; fileName: string; endPos: number }> = []
  FILE_TAG_REGEX.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = FILE_TAG_REGEX.exec(content)) !== null) {
    fileTags.push({ pos: m.index, fileName: m[1]!, endPos: m.index + m[0].length })
  }
  for (const fileLink of extractAssistantFileLinks(content)) {
    fileTags.push({
      pos: fileLink.start,
      fileName: fileLink.fileName,
      endPos: fileLink.end,
    })
  }

  // Build sorted tool offsets
  const sortedTools = [...toolCalls].sort((left, right) => {
    const leftOffset = left.anchorOffset ?? content.length
    const rightOffset = right.anchorOffset ?? content.length
    if (leftOffset !== rightOffset) return leftOffset - rightOffset
    return left.createdAt - right.createdAt
  })

  // Merge file tags and tools into a single sorted list of split points
  type SplitPoint = {
    pos: number
    endPos?: number
    fileName?: string
    tools?: ToolCallItem[]
  }
  const splitPoints: SplitPoint[] = []

  for (const ft of fileTags) {
    splitPoints.push({ pos: ft.pos, endPos: ft.endPos, fileName: ft.fileName })
  }
  for (const tool of sortedTools) {
    const offset = Math.max(0, Math.min(tool.anchorOffset ?? content.length, content.length))
    let group = splitPoints.find(p => p.pos === offset && p.tools)
    if (!group) {
      group = { pos: offset, tools: [] }
      splitPoints.push(group)
    }
    group.tools!.push(tool)
  }
  splitPoints.sort((a, b) => a.pos - b.pos)

  const entries: AssistantInlineEntry[] = []
  let cursor = 0

  for (const sp of splitPoints) {
    // Content before this split point
    if (sp.pos > cursor) {
      const text = content.slice(cursor, sp.pos)
      if (text.trim().length > 0) {
        entries.push({ content: text, key: `txt-${cursor}`, tools: [] })
      }
    }

    if (sp.fileName) {
      entries.push({ content: "", key: `file-${sp.pos}`, tools: [], fileName: sp.fileName })
      cursor = sp.endPos ?? sp.pos
    } else if (sp.tools && sp.tools.length > 0) {
      entries.push({ content: "", key: `tool-${sp.pos}`, tools: sp.tools })
      cursor = sp.pos
    }
  }

  // Tail content
  const tail = content.slice(cursor)
  if (tail.trim().length > 0) {
    entries.push({ content: tail, key: `tail-${cursor}`, tools: [] })
  }

  return entries.filter(
    (entry) => entry.content.trim().length > 0 || entry.tools.length > 0 || entry.fileName,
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
          lineNumbers={false}
          mode={message.streaming ? "streaming" : "static"}
          plugins={STREAMDOWN_PLUGINS}
          translations={STREAMDOWN_TRANSLATIONS}
        >
          {message.content || (message.streaming ? "..." : "")}
        </Streamdown>
      </div>
    )
  }

  return (
    <div className="assistant-flow">
      {inlineEntries.map((entry) => {
        const fileInfo = entry.fileName
          ? getAgentFileDisplayInfo(entry.fileName)
          : null

        return (
          <div className="assistant-flow-block" key={`${message.id}-${entry.key}`}>
            {entry.fileName && fileInfo ? (
              <button
                className="file-tag-button"
                onClick={() => onDownloadFile?.(entry.fileName!)}
                type="button"
                title={`下载文件: ${entry.fileName}`}
              >
                <span className="file-tag-icon" aria-hidden="true">
                  <FileText size={16} />
                </span>
                <span className="file-tag-copy">
                  <span className="file-tag-name">{fileInfo.displayName}</span>
                  {fileInfo.directoryPath ? (
                    <span className="file-tag-path">{fileInfo.directoryPath}</span>
                  ) : null}
                </span>
                <Download className="file-tag-download-icon" size={15} aria-hidden="true" />
              </button>
            ) : null}

            {entry.content.trim().length > 0 ? (
              <div className="streamdown-shell">
                <Streamdown
                  animated
                  className="streamdown-body"
                  isAnimating={message.streaming}
                  lineNumbers={false}
                  mode={message.streaming ? "streaming" : "static"}
                  plugins={STREAMDOWN_PLUGINS}
                  translations={STREAMDOWN_TRANSLATIONS}
                >
                  {entry.content}
                </Streamdown>
              </div>
            ) : null}

            {entry.tools.length > 0 ? (
              <div className="tool-call-list inline-tool-call-list">
                {entry.tools.map((tool, index) => (
                  <ToolCallCard key={toolCallKey(tool, index)} tool={tool} />
                ))}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

export function MessageCard({ message, onDownloadFile }: MessageCardProps) {
  const isAssistant = message.role === "assistant"

  return (
    <section
      className={`message-block ${isAssistant ? "assistant-block" : "user-block"}`}
    >
      <header
        className={`message-meta ${isAssistant ? "assistant-meta" : "user-meta"}`}
      >
        <span className="message-time">{formatTime(message.createdAt)}</span>
        {message.model ? (
          <span className="message-model-tag">{message.model}</span>
        ) : null}
      </header>

      <div
        className={`message-content-shell ${isAssistant ? "assistant-content-shell" : "user-content-shell"}`}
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

        {isAssistant ? renderResponseUsage(message) : null}
      </div>
    </section>
  )
}
