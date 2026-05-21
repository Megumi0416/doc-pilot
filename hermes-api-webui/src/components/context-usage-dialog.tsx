import { X } from 'lucide-react'
import type { ChatMessage } from '../types'

type ContextUsageDialogProps = {
  message: ChatMessage | null
  onClose: () => void
  open: boolean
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

function formatTokens(n: number | undefined | null): string {
  if (n == null || Number.isNaN(n)) return '暂无'
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

function formatCost(value: number | undefined | null): string {
  if (value == null || Number.isNaN(value)) return '暂无'
  if (value === 0) return '$0 (未计费)'
  return `$${value.toFixed(6)}`
}

function hasSessionUsage(msg: ChatMessage): boolean {
  const u = msg.usage
  if (!u) return false
  return (
    u.sessionTotalTokens != null ||
    u.sessionInputTokens != null ||
    u.sessionApiCallCount != null
  )
}

export function ContextUsageDialog({
  message,
  onClose,
  open,
}: ContextUsageDialogProps) {
  if (!open || !message?.usage) return null

  const usage = message.usage
  const hasContext = usage.contextWindow != null && usage.contextWindow > 0
  const hasSession = hasSessionUsage(message)

  if (!hasContext && !hasSession) return null

  const contextLength = usage.contextWindow ?? 0
  const contextUsed = usage.contextUsed ?? usage.promptTokens ?? 0
  const usagePct =
    usage.contextUsagePct ??
    (contextLength > 0 ? (contextUsed / contextLength) * 100 : null)
  const compressionCount = usage.compressionCount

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
            <p className="usage-dialog-eyebrow">上下文占用</p>
            <h2>上下文与模型用量详情</h2>
            <p className="usage-dialog-subtitle">
              {message.responseId || '暂无 response.id'}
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
          {hasContext ? (
            <section className="usage-detail-card">
              <h3>上下文窗口</h3>
              <dl className="usage-detail-list">
                <div className="usage-detail-row">
                  <dt>已用 / 总量</dt>
                  <dd>{`${formatTokens(contextUsed)} / ${formatTokens(contextLength)}`}</dd>
                </div>
                <div className="usage-detail-row">
                  <dt>占用比例</dt>
                  <dd>{formatPercent(usagePct)}</dd>
                </div>
                <div className="usage-detail-row">
                  <dt>压缩次数</dt>
                  <dd>{formatNumber(compressionCount)}</dd>
                </div>
              </dl>
            </section>
          ) : null}

          <section className="usage-detail-card">
            <h3>本次回复用量</h3>
            <dl className="usage-detail-list">
              <div className="usage-detail-row">
                <dt>实际输入 (含缓存)</dt>
                <dd>{formatNumber(usage.promptTokens)}</dd>
              </div>
              <div className="usage-detail-row">
                <dt>本次新增输入</dt>
                <dd>{formatTokens(usage.promptTokens - (usage.cacheReadTokens ?? 0))}</dd>
              </div>
              <div className="usage-detail-row">
                <dt>输出</dt>
                <dd>{formatNumber(usage.completionTokens)}</dd>
              </div>
              <div className="usage-detail-row">
                <dt>总量</dt>
                <dd>{formatNumber(usage.totalTokens)}</dd>
              </div>
              {usage.cacheReadTokens != null ? (
                <div className="usage-detail-row">
                  <dt>缓存读取</dt>
                  <dd>{formatTokens(usage.cacheReadTokens)}</dd>
                </div>
              ) : null}
              {usage.cacheWriteTokens != null ? (
                <div className="usage-detail-row">
                  <dt>缓存写入</dt>
                  <dd>{formatTokens(usage.cacheWriteTokens)}</dd>
                </div>
              ) : null}
              {usage.reasoningTokens != null ? (
                <div className="usage-detail-row">
                  <dt>推理 Token</dt>
                  <dd>{formatNumber(usage.reasoningTokens)}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          {hasSession ? (
            <section className="usage-detail-card">
              <h3>会话累计</h3>
              <dl className="usage-detail-list">
                <div className="usage-detail-row">
                  <dt>累计输入</dt>
                  <dd>{formatNumber(usage.sessionInputTokens)}</dd>
                </div>
                <div className="usage-detail-row">
                  <dt>累计输出</dt>
                  <dd>{formatNumber(usage.sessionOutputTokens)}</dd>
                </div>
                <div className="usage-detail-row">
                  <dt>累计总量</dt>
                  <dd>{formatNumber(usage.sessionTotalTokens)}</dd>
                </div>
                {usage.sessionCacheReadTokens != null ? (
                  <div className="usage-detail-row">
                    <dt>累计缓存读取</dt>
                    <dd>{formatTokens(usage.sessionCacheReadTokens)}</dd>
                  </div>
                ) : null}
                {usage.sessionCacheWriteTokens != null ? (
                  <div className="usage-detail-row">
                    <dt>累计缓存写入</dt>
                    <dd>{formatTokens(usage.sessionCacheWriteTokens)}</dd>
                  </div>
                ) : null}
                <div className="usage-detail-row">
                  <dt>API 调用次数</dt>
                  <dd>{formatNumber(usage.sessionApiCallCount)}</dd>
                </div>
                <div className="usage-detail-row">
                  <dt>估算费用</dt>
                  <dd>{formatCost(usage.sessionEstimatedCostUsd)}</dd>
                </div>
                {usage.sessionModel ? (
                  <div className="usage-detail-row">
                    <dt>实际模型</dt>
                    <dd>{usage.sessionModel}</dd>
                  </div>
                ) : null}
              </dl>
            </section>
          ) : null}

          <section className="usage-detail-card">
            <h3>回复信息</h3>
            <dl className="usage-detail-list">
              <div className="usage-detail-row">
                <dt>Response ID</dt>
                <dd>{message.responseId || '暂无'}</dd>
              </div>
              <div className="usage-detail-row">
                <dt>模型</dt>
                <dd>{message.model || '暂无'}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  )
}
