import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { ChatMessage, UsageStats, CreditUsage } from "../agent-types"
import {
  getContextUsageSnapshot,
  getMessageResponseUsage,
} from "../context-usage"

type ContextUsageDialogProps = {
  message: ChatMessage | null
  onOpenChange: (open: boolean) => void
  open: boolean
}

type DetailRow = {
  label: string
  value?: number | string | null
}

function formatNumber(value?: number | null): string {
  if (value == null) return "-"
  return new Intl.NumberFormat("en-US").format(value)
}

function formatPercent(value?: number): string {
  if (value == null) return "-"
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value)}%`
}

function formatCredits(value?: number): string {
  if (value == null) return "-"
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 6 }).format(value)
}

function formatValue(value?: number | string | null): string {
  if (value == null || value === "") return "-"
  return typeof value === "number" ? formatNumber(value) : value
}

function renderRows(rows: DetailRow[]) {
  const visibleRows = rows.filter((row) => row.value != null && row.value !== "")
  if (visibleRows.length === 0) return <p className="context-detail-empty">暂无数据</p>

  return (
    <dl className="context-detail-list">
      {visibleRows.map((row) => (
        <div className="context-detail-row" key={row.label}>
          <dt>{row.label}</dt>
          <dd title={typeof row.value === "string" ? row.value : undefined}>
            {formatValue(row.value)}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function renderUsage(title: string, usage?: UsageStats | null) {
  return (
    <section className="context-detail-card">
      <h3>{title}</h3>
      {usage ? (
        renderRows([
          { label: "Prompt", value: usage.promptTokens },
          { label: "Completion", value: usage.completionTokens },
          { label: "Total", value: usage.totalTokens },
        ])
      ) : (
        <p className="context-detail-empty">暂无 token 数据</p>
      )}
    </section>
  )
}

function renderCreditUsage(title: string, usage?: CreditUsage | null, status?: string) {
  return (
    <section className="context-detail-card">
      <h3>{title}</h3>
      {usage?.totalCredits != null ? (
        renderRows([
          { label: "输入积分", value: formatCredits(usage.inputCredits) },
          { label: "输出积分", value: formatCredits(usage.outputCredits) },
          { label: "缓存读积分", value: formatCredits(usage.cacheReadCredits) },
          { label: "缓存写积分", value: formatCredits(usage.cacheWriteCredits) },
          { label: "总积分", value: formatCredits(usage.totalCredits) },
          { label: "状态", value: status === "COMPLETE" ? "完整" : "不完整" },
        ])
      ) : (
        <p className="context-detail-empty">暂无积分统计</p>
      )}
    </section>
  )
}

export function ContextUsageDialog({
  message,
  onOpenChange,
  open,
}: ContextUsageDialogProps) {
  const snapshot = getContextUsageSnapshot(message)
  const responseUsage = getMessageResponseUsage(message)

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="agent-context-dialog sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>上下文与模型用量</DialogTitle>
          <DialogDescription>
            {message?.responseId
              ? `Response ${message.responseId}`
              : "当前会话尚未关联 response.id"}
          </DialogDescription>
        </DialogHeader>

        <div className="context-dialog-body">
          <section className="context-detail-card context-detail-card-wide">
            <h3>上下文窗口</h3>
            {renderRows([
              { label: "已用", value: snapshot.usedTokens },
              { label: "窗口长度", value: snapshot.contextLength },
              { label: "占用比例", value: formatPercent(snapshot.usagePercent) },
            ])}
          </section>

          {renderUsage("本次 Response 用量", responseUsage)}

          {renderCreditUsage("本轮积分消耗", message?.turnCreditUsage, message?.creditUsageStatus)}
          {renderCreditUsage("会话累计积分", message?.conversationCreditUsage, message?.creditUsageStatus)}
        </div>
      </DialogContent>
    </Dialog>
  )
}
