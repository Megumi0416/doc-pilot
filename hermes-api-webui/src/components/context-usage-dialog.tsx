import { X } from 'lucide-react'
import type { ChatMessage, UsageStats } from '../types'

type ContextUsageDialogProps = {
  message: ChatMessage | null
  onClose: () => void
  open: boolean
}

type DetailEntry = {
  label: string
  value: string
}

function formatNumber(value: number | undefined | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '暂无'
  }

  return new Intl.NumberFormat('en-US').format(value)
}

function formatPercent(value: number | undefined | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '暂无'
  }

  return `${value.toFixed(value >= 10 ? 1 : 2)}%`
}

function formatCost(value: number | undefined): string {
  if (value === undefined || Number.isNaN(value)) {
    return '暂无'
  }

  return `$${value.toFixed(6)}`
}

function formatTimestamp(value: number | undefined | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '暂无'
  }

  const timestampMs = value > 1e12 ? value : value * 1000
  return new Intl.DateTimeFormat('zh-CN', {
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    month: 'numeric',
    second: '2-digit',
  }).format(timestampMs)
}

function renderUsage(entriesTitle: string, usage: UsageStats | undefined) {
  if (!usage) {
    return (
      <section className="usage-detail-card">
        <h3>{entriesTitle}</h3>
        <p className="usage-detail-empty">暂无可展示的 token 数据。</p>
      </section>
    )
  }

  const items: DetailEntry[] = [
    { label: '输入', value: formatNumber(usage.promptTokens) },
    { label: '输出', value: formatNumber(usage.completionTokens) },
    { label: '总量', value: formatNumber(usage.totalTokens) },
  ]

  return (
    <section className="usage-detail-card">
      <h3>{entriesTitle}</h3>
      <dl className="usage-detail-list">
        {items.map((item) => (
          <div className="usage-detail-row" key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function renderDetailCard(title: string, items: DetailEntry[]) {
  return (
    <section className="usage-detail-card">
      <h3>{title}</h3>
      <dl className="usage-detail-list">
        {items.map((item) => (
          <div className="usage-detail-row" key={`${title}-${item.label}`}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function ContextUsageDialog({
  message,
  onClose,
  open,
}: ContextUsageDialogProps) {
  if (!open || !message?.contextUsage) {
    return null
  }

  const report = message.contextUsage
  const responseUsage = report.response?.usage ?? message.usage
  const liveSession = report.session.live
  const logicalSession = report.session.logical
  const snapshot = report.snapshot

  const responseItems: DetailEntry[] = [
    { label: 'Response ID', value: message.responseId || report.response?.id || '暂无' },
    { label: '状态', value: report.response?.status || '暂无' },
    { label: '模型', value: message.model || snapshot?.responseModel || snapshot?.model || '暂无' },
  ]

  const contextItems: DetailEntry[] = [
    {
      label: '当前占用',
      value: `${formatNumber(report.context.lastPromptTokens)} / ${formatNumber(report.context.contextLength)}`,
    },
    { label: '占用比例', value: formatPercent(report.context.usagePercent) },
    { label: '压缩阈值', value: formatNumber(report.context.thresholdTokens) },
    { label: '最近输出', value: formatNumber(report.context.lastCompletionTokens) },
    { label: '压缩次数', value: formatNumber(report.context.compressionCount) },
  ]

  const liveSessionItems: DetailEntry[] = [
    { label: 'Session ID', value: liveSession?.id || '暂无' },
    { label: '累计输入', value: formatNumber(liveSession?.inputTokens) },
    { label: '累计输出', value: formatNumber(liveSession?.outputTokens) },
    { label: '累计总量', value: formatNumber(liveSession?.totalTokens) },
    { label: 'API 调用', value: formatNumber(liveSession?.apiCallCount) },
    { label: '消息数', value: formatNumber(liveSession?.messageCount) },
    { label: '工具调用', value: formatNumber(liveSession?.toolCallCount) },
    { label: '缓存读取', value: formatNumber(liveSession?.cacheReadTokens) },
    { label: '缓存写入', value: formatNumber(liveSession?.cacheWriteTokens) },
    { label: '推理 Token', value: formatNumber(liveSession?.reasoningTokens) },
    { label: '估算费用', value: formatCost(liveSession?.estimatedCostUsd) },
    { label: '计费状态', value: liveSession?.costStatus || '暂无' },
    { label: '计费来源', value: liveSession?.costSource || '暂无' },
  ]

  const logicalSessionItems: DetailEntry[] = [
    {
      label: '段数',
      value: formatNumber(logicalSession?.segmentCount ?? logicalSession?.sessionIds.length),
    },
    { label: '根 Session', value: logicalSession?.rootSessionId || '暂无' },
    { label: '当前 Session', value: logicalSession?.tipSessionId || '暂无' },
    { label: '累计输入', value: formatNumber(logicalSession?.inputTokens) },
    { label: '累计输出', value: formatNumber(logicalSession?.outputTokens) },
    { label: '累计总量', value: formatNumber(logicalSession?.totalTokens) },
  ]

  const snapshotItems: DetailEntry[] = [
    { label: '快照时间', value: formatTimestamp(snapshot?.capturedAt) },
    { label: '平台', value: snapshot?.platform || '暂无' },
    { label: 'Provider', value: snapshot?.provider || '暂无' },
    { label: 'API 模式', value: snapshot?.apiMode || '暂无' },
    { label: '响应模型', value: snapshot?.responseModel || snapshot?.model || '暂无' },
    { label: 'Finish Reason', value: snapshot?.finishReason || '暂无' },
    { label: '近似输入', value: formatNumber(snapshot?.approxInputTokens) },
    { label: '字符数', value: formatNumber(snapshot?.requestCharCount) },
    { label: '最大输出', value: formatNumber(snapshot?.maxTokens) },
    { label: 'Base URL', value: snapshot?.baseUrl || '暂无' },
    {
      label: '压缩跟随',
      value: report.lookup?.followsCompression ? '是' : '否',
    },
    {
      label: '解析 Session',
      value: report.lookup?.resolvedSessionId || report.lookup?.requestedSessionId || '暂无',
    },
  ]

  return (
    <div className="usage-dialog-backdrop" onClick={onClose} role="presentation">
      <div
        aria-modal="true"
        className="usage-dialog"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="usage-dialog-header">
          <div>
            <p className="usage-dialog-eyebrow">Dashboard API</p>
            <h2>上下文与模型使用详情</h2>
            <p className="usage-dialog-subtitle">
              {message.responseId || report.response?.id || '暂无 response.id'}
            </p>
          </div>
          <button
            aria-label="关闭上下文详情"
            className="icon-button"
            onClick={onClose}
            type="button"
          >
            <X size={18} />
          </button>
        </header>

        <div className="usage-dialog-body">
          {renderUsage('本次回复用量', responseUsage)}
          {renderUsage('快照最近一次调用', snapshot?.usage)}
          {renderUsage('快照会话累计', snapshot?.sessionUsage)}
          {renderDetailCard('回复信息', responseItems)}
          {renderDetailCard('上下文压力', contextItems)}
          {renderDetailCard('当前 Live Session', liveSessionItems)}
          {renderDetailCard('逻辑会话累计', logicalSessionItems)}
          {renderDetailCard('快照与链路', snapshotItems)}
        </div>
      </div>
    </div>
  )
}
