import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ChatMessage } from '@/types/chat'

type ContextUsageDialogProps = {
  message: ChatMessage | null
  onOpenChange: (open: boolean) => void
  open: boolean
}

function formatNumber(value?: number): string {
  if (value == null) return '—'
  return new Intl.NumberFormat('en-US').format(value)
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
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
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

export function ContextUsageDialog({ message, onOpenChange, open }: ContextUsageDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>上下文与用量详情</DialogTitle>
          <DialogDescription>
            {message?.responseId ? `Response ID: ${message.responseId}` : '暂无 Response ID'}
          </DialogDescription>
        </DialogHeader>

        {message?.usage && (
          <div className="space-y-4">
            {message.usage.contextWindow != null && (
              <section>
                <h3 className="font-medium text-sm mb-2">上下文窗口</h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  <dt className="text-muted-foreground">总容量</dt>
                  <dd>{formatNumber(message.usage.contextWindow)}</dd>
                  <dt className="text-muted-foreground">已使用</dt>
                  <dd>{formatNumber(message.usage.contextUsed)}</dd>
                  <dt className="text-muted-foreground">使用率</dt>
                  <dd>{message.usage.contextUsagePct != null ? `${message.usage.contextUsagePct.toFixed(2)}%` : '—'}</dd>
                  {message.usage.compressionCount != null && (
                    <>
                      <dt className="text-muted-foreground">压缩次数</dt>
                      <dd>{formatNumber(message.usage.compressionCount)}</dd>
                    </>
                  )}
                </dl>
              </section>
            )}

            {renderUsage('本轮 Token 用量', {
              promptTokens: message.usage.promptTokens,
              completionTokens: message.usage.completionTokens,
              totalTokens: message.usage.totalTokens,
              cacheReadTokens: message.usage.cacheReadTokens,
              cacheWriteTokens: message.usage.cacheWriteTokens,
              reasoningTokens: message.usage.reasoningTokens,
            })}
          </div>
        )}

        {!message?.usage && (
          <p className="text-sm text-muted-foreground text-center py-8">
            暂无用量数据。完成流式对话后此处将展示详细信息。
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
