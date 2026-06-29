import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ChatMessage, CreditValue, WebCreditUsageVO } from '@/types/chat'

type ContextUsageDialogProps = {
  message: ChatMessage | null
  onOpenChange: (open: boolean) => void
  open: boolean
}

function formatNumber(value?: number): string {
  if (value == null) return '—'
  return new Intl.NumberFormat('en-US').format(value)
}

function formatCreditValue(value?: CreditValue): string {
  if (value == null) return '—'
  const numericValue = typeof value === 'number' ? value : Number(value)

  if (Number.isFinite(numericValue)) {
    return new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 4,
    }).format(numericValue)
  }

  return String(value)
}

function hasCreditUsage(usage?: WebCreditUsageVO): boolean {
  return Boolean(
    usage &&
      (
        usage.inputCredits != null ||
        usage.outputCredits != null ||
        usage.cacheReadCredits != null ||
        usage.cacheWriteCredits != null ||
        usage.totalCredits != null
      ),
  )
}

function renderUsage(label: string, usage: {
  promptTokens?: number
  completionTokens?: number
  totalTokens?: number
  cacheReadTokens?: number
  cacheWriteTokens?: number
  reasoningTokens?: number
} | null | undefined) {
  if (!usage) return null
  return (
    <section>
      <h3 className="font-medium text-sm mb-2">{label}</h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        <dt className="text-muted-foreground">输入 Token</dt>
        <dd>{formatNumber(usage.promptTokens)}</dd>
        <dt className="text-muted-foreground">输出 Token</dt>
        <dd>{formatNumber(usage.completionTokens)}</dd>
        <dt className="text-muted-foreground">总计</dt>
        <dd>{formatNumber(usage.totalTokens)}</dd>
        {usage.cacheReadTokens != null && (
          <>
            <dt className="text-muted-foreground">缓存读取</dt>
            <dd>{formatNumber(usage.cacheReadTokens)}</dd>
          </>
        )}
        {usage.cacheWriteTokens != null && (
          <>
            <dt className="text-muted-foreground">缓存写入</dt>
            <dd>{formatNumber(usage.cacheWriteTokens)}</dd>
          </>
        )}
        {usage.reasoningTokens != null && (
          <>
            <dt className="text-muted-foreground">推理</dt>
            <dd>{formatNumber(usage.reasoningTokens)}</dd>
          </>
        )}
      </dl>
    </section>
  )
}

function renderCreditUsage(label: string, usage?: WebCreditUsageVO) {
  if (!hasCreditUsage(usage)) return null
  return (
    <section>
      <h3 className="font-medium text-sm mb-2">{label}</h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        <dt className="text-muted-foreground">输入</dt>
        <dd>{formatCreditValue(usage?.inputCredits)}</dd>
        <dt className="text-muted-foreground">输出</dt>
        <dd>{formatCreditValue(usage?.outputCredits)}</dd>
        <dt className="text-muted-foreground">缓存读取</dt>
        <dd>{formatCreditValue(usage?.cacheReadCredits)}</dd>
        <dt className="text-muted-foreground">缓存写入</dt>
        <dd>{formatCreditValue(usage?.cacheWriteCredits)}</dd>
        <dt className="text-muted-foreground">总计</dt>
        <dd>{formatCreditValue(usage?.totalCredits)}</dd>
      </dl>
    </section>
  )
}

export function ContextUsageDialog({ message, onOpenChange, open }: ContextUsageDialogProps) {
  const usage = message?.usage
  const turnCreditUsage = message?.turnCreditUsage
  const conversationCreditUsage = message?.conversationCreditUsage
  const hasUsageData = Boolean(
    usage ||
      hasCreditUsage(turnCreditUsage) ||
      hasCreditUsage(conversationCreditUsage),
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>上下文与用量详情</DialogTitle>
          <DialogDescription>
            {message?.responseId
              ? `Response ID: ${message.responseId}`
              : message?.creditUsageStatus
                ? `积分状态: ${message.creditUsageStatus}`
                : '暂无 Response ID'}
          </DialogDescription>
        </DialogHeader>

        {hasUsageData && (
          <div className="flex flex-col gap-4">
            {usage?.contextWindow != null && (
              <section>
                <h3 className="font-medium text-sm mb-2">上下文窗口</h3>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                  <dt className="text-muted-foreground">总容量</dt>
                  <dd>{formatNumber(usage.contextWindow)}</dd>
                  <dt className="text-muted-foreground">已使用</dt>
                  <dd>{formatNumber(usage.contextUsed)}</dd>
                  <dt className="text-muted-foreground">使用率</dt>
                  <dd>{usage.contextUsagePct != null ? `${usage.contextUsagePct.toFixed(2)}%` : '—'}</dd>
                  {usage.compressionCount != null && (
                    <>
                      <dt className="text-muted-foreground">压缩次数</dt>
                      <dd>{formatNumber(usage.compressionCount)}</dd>
                    </>
                  )}
                </dl>
              </section>
            )}

            {usage
              ? renderUsage('本轮 Token 用量', {
                  promptTokens: usage.promptTokens,
                  completionTokens: usage.completionTokens,
                  totalTokens: usage.totalTokens,
                  cacheReadTokens: usage.cacheReadTokens,
                  cacheWriteTokens: usage.cacheWriteTokens,
                  reasoningTokens: usage.reasoningTokens,
                })
              : null}

            {renderCreditUsage('本轮积分', turnCreditUsage)}
            {renderCreditUsage('会话累计积分', conversationCreditUsage)}
          </div>
        )}

        {!hasUsageData && (
          <p className="text-sm text-muted-foreground text-center py-8">
            暂无用量数据。完成流式对话后此处将展示详细信息。
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
