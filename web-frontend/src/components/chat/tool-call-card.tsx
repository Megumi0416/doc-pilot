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

function formatToolName(name: string): string {
  const normalized = name.trim()
  const labels: Record<string, string> = {
    terminal: '运行命令',
    execute_code: '执行代码',
    browser_navigate: '浏览网页',
    browser_click: '操作网页',
    browser_type: '输入内容',
    browser_screenshot: '查看页面',
    read_file: '读取文件',
    write_file: '写入文件',
    list_files: '查看文件',
  }

  return labels[normalized] ?? normalized.replace(/_/g, ' ')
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

function summaryLabel(tool: ToolCallItem): string {
  if (tool.status === 'error') return '工具调用失败'
  if (tool.status === 'complete') {
    return tool.source === 'progress' ? '已读取工具结果' : '已完成工具调用'
  }
  if (tool.status === 'pending') return '正在思考中'
  return tool.source === 'progress' ? '正在读取工具结果' : '正在调用工具'
}

function detailTitle(tool: ToolCallItem): string {
  const toolName = formatToolName(tool.name)
  return tool.source === 'progress' ? `${toolName}结果` : toolName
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
  const summary = summaryLabel(tool)
  const detail = detailTitle(tool)
  const preview = truncateText(detail, 40)
  const statusColor = STATUS_COLORS[tool.status] ?? 'bg-muted-foreground'

  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-card/70">
      <button
        className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted/60"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span className={`size-2 rounded-full ${statusColor}`} />
        {open ? (
          <ChevronDown size={14} className="shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight size={14} className="shrink-0 text-muted-foreground" />
        )}
        <span className="shrink-0 font-medium text-foreground">{summary}</span>
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{preview}</span>
        <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
          查看详情
        </span>
      </button>

      {open ? (
        <div className="space-y-3 border-t border-border/60 bg-muted/25 px-3 py-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{detail}</span>
            <span>{statusLabel(tool.status)}</span>
            <span>{tool.source === 'progress' ? '工具结果' : '工具调用'}</span>
          </div>
          {tool.preview ? (
            <p className="rounded-lg bg-background/70 px-3 py-2 text-sm leading-6 text-foreground">
              {tool.preview}
            </p>
          ) : null}
          {prettyArguments ? (
            <pre className="max-h-72 overflow-auto rounded-lg border border-border/60 bg-background/80 p-3 font-mono text-xs leading-5 text-muted-foreground">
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
