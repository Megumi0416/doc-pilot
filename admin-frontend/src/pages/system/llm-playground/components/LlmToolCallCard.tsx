import { useState } from "react"
import type { LlmToolCallItem } from "../llm-playground-types"

type ToolCallCardProps = {
  tool: LlmToolCallItem
}

function truncateText(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value
  return `${value.slice(0, Math.max(0, maxLength - 3))}...`
}

function prettifyArguments(argumentsText: string): string {
  const trimmed = argumentsText.trim()
  if (!trimmed) return ""

  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2)
  } catch {
    return trimmed
  }
}

function statusLabel(status: LlmToolCallItem["status"]): string {
  switch (status) {
    case "complete":
      return "已完成"
    case "error":
      return "异常"
    case "pending":
      return "等待中"
    default:
      return "运行中"
  }
}

export function LlmToolCallCard({ tool }: ToolCallCardProps) {
  const [open, setOpen] = useState(false)
  const prettyArguments = prettifyArguments(tool.argumentsText)
  const summaryText = truncateText(
    [tool.name, tool.preview].filter(Boolean).join(" · ") || tool.name,
    25,
  )

  return (
    <div className={`tool-call-inline ${open ? "is-open" : ""}`}>
      <button
        className="tool-call-summary"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span className="tool-call-summary-main">
          <span className="tool-call-dot" data-status={tool.status} />
          <span className="tool-call-label">{summaryText}</span>
        </span>
      </button>

      {open ? (
        <div className="tool-call-detail">
          <div className="tool-call-status-line">
            <span>{statusLabel(tool.status)}</span>
            <span>{tool.source === "progress" ? "进度事件" : "工具调用"}</span>
          </div>
          {tool.preview ? <p className="tool-call-preview">{tool.preview}</p> : null}
          {prettyArguments ? (
            <pre className="tool-call-code">
              <code>{prettyArguments}</code>
            </pre>
          ) : (
            <p className="tool-call-empty">当前没有可展示的参数详情。</p>
          )}
        </div>
      ) : null}
    </div>
  )
}
