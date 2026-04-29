import { Streamdown } from "streamdown"
import type { ChatMessage, ToolCallItem } from "../agent-types"
import { ToolCallCard } from "./ToolCallCard"

type MessageCardProps = {
  message: ChatMessage
}

type AssistantInlineEntry = {
  content: string
  key: string
  tools: ToolCallItem[]
}

function formatTime(value: number): string {
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(value)
}

function formatNumber(value?: number): string {
  if (value == null) {
    return "-"
  }
  return new Intl.NumberFormat("zh-CN").format(value)
}

function formatPercent(value?: number): string {
  if (value == null) {
    return "-"
  }
  return `${new Intl.NumberFormat("zh-CN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(value)}%`
}

function usageStatusText(status?: string): string {
  switch (status) {
    case "COMPLETE":
      return "Dashboard 已回填"
    case "FAILED":
      return "Dashboard 获取失败"
    case "PARTIAL":
      return "部分用量"
    case "STREAMING":
      return "流式返回"
    default:
      return status || ""
  }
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

  const entries: AssistantInlineEntry[] = []
  let cursor = 0
  let groupIndex = 0

  while (groupIndex < sortedTools.length) {
    const currentTool = sortedTools[groupIndex]
    const anchorOffset = Math.max(
      0,
      Math.min(currentTool?.anchorOffset ?? content.length, content.length),
    )
    const toolsAtOffset: ToolCallItem[] = []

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

function renderAssistantContent(message: ChatMessage) {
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
          mode={message.streaming ? "streaming" : "static"}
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
                mode={message.streaming ? "streaming" : "static"}
              >
                {entry.content}
              </Streamdown>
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

function renderUsagePanel(message: ChatMessage) {
  const statusLabel = usageStatusText(message.usageStatus)
  const hasUsage =
    message.responseId ||
    statusLabel ||
    message.usage ||
    message.conversationUsage ||
    message.cacheReadTokens != null ||
    message.cacheWriteTokens != null ||
    message.reasoningTokens != null ||
    message.contextLength != null ||
    message.contextUsagePercent != null

  if (!hasUsage) {
    return null
  }

  return (
    <div className="message-usage-panel">
      <div className="message-usage-head">
        {message.responseId ? (
          <span className="message-response-id" title={message.responseId}>
            {message.responseId}
          </span>
        ) : null}
        {message.responseStatus ? (
          <span className="message-usage-chip">{message.responseStatus}</span>
        ) : null}
        {statusLabel ? (
          <span className="message-usage-chip">{statusLabel}</span>
        ) : null}
      </div>

      {message.usage ? (
        <div className="message-usage-row">
          <span>本次</span>
          <strong>{formatNumber(message.usage.totalTokens)}</strong>
          <span>输入 {formatNumber(message.usage.promptTokens)}</span>
          <span>输出 {formatNumber(message.usage.completionTokens)}</span>
        </div>
      ) : null}

      {message.cacheReadTokens != null ||
      message.cacheWriteTokens != null ||
      message.reasoningTokens != null ? (
        <div className="message-usage-row">
          <span>细分</span>
          <span>缓存读 {formatNumber(message.cacheReadTokens)}</span>
          <span>缓存写 {formatNumber(message.cacheWriteTokens)}</span>
          <span>推理 {formatNumber(message.reasoningTokens)}</span>
        </div>
      ) : null}

      {message.conversationUsage ? (
        <div className="message-usage-row">
          <span>累计</span>
          <strong>{formatNumber(message.conversationUsage.totalTokens)}</strong>
          <span>输入 {formatNumber(message.conversationUsage.promptTokens)}</span>
          <span>输出 {formatNumber(message.conversationUsage.completionTokens)}</span>
          {message.conversationCacheReadTokens != null ? (
            <span>缓存读 {formatNumber(message.conversationCacheReadTokens)}</span>
          ) : null}
          {message.conversationCacheWriteTokens != null ? (
            <span>缓存写 {formatNumber(message.conversationCacheWriteTokens)}</span>
          ) : null}
        </div>
      ) : null}

      {message.contextLength != null || message.contextUsagePercent != null ? (
        <div className="message-usage-row">
          <span>上下文</span>
          <span>{formatNumber(message.contextLength)} tokens</span>
          <span>{formatPercent(message.contextUsagePercent)}</span>
        </div>
      ) : null}
    </div>
  )
}

export function MessageCard({ message }: MessageCardProps) {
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

        {isAssistant ? renderUsagePanel(message) : null}
      </div>
    </section>
  )
}
