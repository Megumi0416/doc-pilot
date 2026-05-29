import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { ToolCallItem } from '@/types/chat'

type ToolCallCardProps = {
  tool: ToolCallItem
}

function truncateText(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value
  return `${value.slice(0, Math.max(0, maxLength - 3))}...`
}

function prettifyArguments(argumentsText: string): string {
  const trimmed = argumentsText.trim()
  if (!trimmed) return ''
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2)
  } catch {
    return trimmed
  }
}

function statusLabel(status: ToolCallItem['status']): string {
  switch (status) {
    case 'complete': return '已完成'
    case 'error': return '异常'
    case 'pending': return '等待中'
    default: return '运行中'
  }
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500',
  running: 'bg-blue-500',
  complete: 'bg-green-500',
  error: 'bg-red-500',
}

export function ToolCallCard({ tool }: ToolCallCardProps) {
  const [open, setOpen] = useState(false)
  const prettyArguments = prettifyArguments(tool.argumentsText)
  const summaryText = truncateText(
    [tool.name, tool.preview].filter(Boolean).join(' · ') || tool.name,
    25,
  )
  const statusColor = STATUS_COLORS[tool.status] ?? 'bg-muted-foreground'

  return (
    <div className="rounded-lg border border-border/50 overflow-hidden">
      <button
        className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-secondary/50 transition-colors text-left"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: statusColor.replace('bg-', '') }} />
        <span className={`h-2 w-2 rounded-full shrink-0 ${statusColor}`} />
        {open ? (
          <ChevronDown size={14} className="text-muted-foreground shrink-0" />
        ) : (
          <ChevronRight size={14} className="text-muted-foreground shrink-0" />
        )}
        <span className="font-mono text-xs text-muted-foreground truncate">
          {summaryText}
        </span>
      </button>

      {open ? (
        <div className="border-t border-border/50 px-3 py-3 space-y-2 bg-secondary/30">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{statusLabel(tool.status)}</span>
            <span className="text-muted-foreground/60">
              {tool.source === 'progress' ? '进度事件' : '工具调用'}
            </span>
          </div>
          {tool.preview ? (
            <p className="text-sm text-muted-foreground italic">{tool.preview}</p>
          ) : null}
          {prettyArguments ? (
            <pre className="text-xs overflow-auto bg-muted/50 rounded-md p-2 font-mono">
              <code>{prettyArguments}</code>
            </pre>
          ) : (
            <p className="text-xs text-muted-foreground">当前没有可展示的参数详情。</p>
          )}
        </div>
      ) : null}
    </div>
  )
}
