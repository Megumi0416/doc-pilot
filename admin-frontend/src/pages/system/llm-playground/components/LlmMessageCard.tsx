import { math } from "@streamdown/math"
import { Streamdown } from "streamdown"
import "katex/dist/katex.min.css"
import "streamdown/styles.css"
import type { LlmChatMessage, LlmToolCallItem } from "../llm-playground-types"
import { LlmToolCallCard } from "./LlmToolCallCard"

type MessageCardProps = {
  message: LlmChatMessage
}

type AssistantInlineEntry = {
  content: string
  key: string
  tools: LlmToolCallItem[]
}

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

function toolCallKey(tool: LlmToolCallItem, index: number): string {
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
  toolCalls: LlmToolCallItem[],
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

  const entries: AssistantInlineEntry[] = []
  let cursor = 0
  let groupIndex = 0

  while (groupIndex < sortedTools.length) {
    const currentTool = sortedTools[groupIndex]
    const anchorOffset = Math.max(
      0,
      Math.min(currentTool?.anchorOffset ?? content.length, content.length),
    )
    const toolsAtOffset: LlmToolCallItem[] = []

    while (groupIndex < sortedTools.length) {
      const nextTool = sortedTools[groupIndex]
      const nextOffset = Math.max(
        0,
        Math.min(nextTool?.anchorOffset ?? content.length, content.length),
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
      content: content.slice(cursor, anchorOffset),
      key: `entry-${cursor}-${anchorOffset}-${groupIndex}`,
      tools: toolsAtOffset,
    })
    cursor = anchorOffset
  }

  entries.push({
    content: content.slice(cursor),
    key: `tail-${cursor}-${content.length}`,
    tools: [],
  })

  return entries.filter(
    (entry) => entry.content.trim().length > 0 || entry.tools.length > 0,
  )
}

function renderAssistantContent(message: LlmChatMessage) {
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
      {inlineEntries.map((entry) => (
        <div className="assistant-flow-block" key={`${message.id}-${entry.key}`}>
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
                <LlmToolCallCard key={toolCallKey(tool, index)} tool={tool} />
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  )
}

export function LlmMessageCard({ message }: MessageCardProps) {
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
          renderAssistantContent(message)
        ) : (
          <div className="user-message-bubble">
            <div className="user-plain-text">{message.content}</div>
          </div>
        )}

        {message.error ? (
          <p className="message-error-line">{message.error}</p>
        ) : null}
      </div>
    </section>
  )
}
