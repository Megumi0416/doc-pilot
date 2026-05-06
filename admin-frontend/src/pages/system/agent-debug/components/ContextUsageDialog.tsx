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
  parseContextUsageReport,
  type ContextUsageReport,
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
  if (value == null) {
    return "-"
  }
  return new Intl.NumberFormat("en-US").format(value)
}

function formatPercent(value?: number): string {
  if (value == null) {
    return "-"
  }
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value)}%`
}

function formatCredits(value?: number): string {
  if (value == null) {
    return "-"
  }
  return new Intl.NumberFormat("zh-CN", {
    maximumFractionDigits: 6,
  }).format(value)
}

function formatValue(value?: number | string | null): string {
  if (value == null || value === "") {
    return "-"
  }
  return typeof value === "number" ? formatNumber(value) : value
}

function renderRows(rows: DetailRow[]) {
  const visibleRows = rows.filter((row) => row.value != null && row.value !== "")
  if (visibleRows.length === 0) {
    return <p className="context-detail-empty">暂无数据</p>
  }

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

function resolveReport(message: ChatMessage | null): ContextUsageReport | null {
  return parseContextUsageReport(message?.dashboardReportJson)
}

export function ContextUsageDialog({
  message,
  onOpenChange,
  open,
}: ContextUsageDialogProps) {
  const report = resolveReport(message)
  const snapshot = getContextUsageSnapshot(message)
  const responseUsage = getMessageResponseUsage(message)
  const liveSession = report?.session?.live
  const logicalSession = report?.session?.logical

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
              { label: "最近补全", value: report?.context?.lastCompletionTokens },
              { label: "压缩阈值", value: report?.context?.thresholdTokens },
              { label: "压缩次数", value: report?.context?.compressionCount },
            ])}
          </section>

          {renderUsage("本次 Response usage", responseUsage)}
          {renderUsage("Dashboard 本次模型调用", report?.snapshot?.usage)}
          {renderUsage("Dashboard 快照会话累计", report?.snapshot?.sessionUsage)}
          {renderCreditUsage("本轮积分消耗", message?.turnCreditUsage, message?.creditUsageStatus)}
          {renderCreditUsage("会话累计积分", message?.conversationCreditUsage, message?.creditUsageStatus)}

          <section className="context-detail-card">
            <h3>模型调用快照</h3>
            {renderRows([
              { label: "模型", value: report?.snapshot?.model ?? message?.model },
              { label: "响应模型", value: report?.snapshot?.responseModel },
              { label: "供应商", value: report?.snapshot?.provider },
              { label: "平台", value: report?.snapshot?.platform },
              { label: "API模式", value: report?.snapshot?.apiMode },
              { label: "Finish", value: report?.snapshot?.finishReason },
              { label: "API次数", value: report?.snapshot?.apiCallCount },
              { label: "耗时", value: report?.snapshot?.apiDuration },
              { label: "请求字符", value: report?.snapshot?.requestCharCount },
              { label: "近似输入", value: report?.snapshot?.approxInputTokens },
              { label: "消息数", value: report?.snapshot?.messageCount },
              { label: "工具调用", value: report?.snapshot?.assistantToolCallCount },
              { label: "Max tokens", value: report?.snapshot?.maxTokens },
            ])}
          </section>

          <section className="context-detail-card">
            <h3>Live Session</h3>
            {renderRows([
              { label: "Session ID", value: liveSession?.id },
              { label: "模型", value: liveSession?.model },
              { label: "输入", value: liveSession?.inputTokens },
              { label: "输出", value: liveSession?.outputTokens },
              { label: "总量", value: liveSession?.totalTokens },
              { label: "缓存读", value: liveSession?.cacheReadTokens },
              { label: "缓存写", value: liveSession?.cacheWriteTokens },
              { label: "推理", value: liveSession?.reasoningTokens },
              { label: "调用次数", value: liveSession?.apiCallCount },
              { label: "消息数", value: liveSession?.messageCount },
              { label: "工具调用", value: liveSession?.toolCallCount },
              { label: "费用状态", value: liveSession?.costStatus },
              { label: "费用来源", value: liveSession?.costSource },
              { label: "预估费用", value: liveSession?.estimatedCostUsd },
            ])}
          </section>

          <section className="context-detail-card">
            <h3>Logical Session</h3>
            {renderRows([
              { label: "Root Session", value: logicalSession?.rootSessionId },
              { label: "Tip Session", value: logicalSession?.tipSessionId },
              { label: "段数", value: logicalSession?.segmentCount },
              { label: "输入", value: logicalSession?.inputTokens },
              { label: "输出", value: logicalSession?.outputTokens },
              { label: "总量", value: logicalSession?.totalTokens },
              { label: "Session IDs", value: logicalSession?.sessionIds?.join(", ") },
            ])}
          </section>

          <section className="context-detail-card">
            <h3>Lookup</h3>
            {renderRows([
              { label: "Response ID", value: report?.lookup?.responseId ?? message?.responseId },
              { label: "状态", value: report?.response?.status ?? message?.responseStatus },
              { label: "类型", value: report?.lookup?.kind },
              { label: "会话", value: report?.lookup?.conversation },
              { label: "请求Session", value: report?.lookup?.requestedSessionId },
              { label: "解析Session", value: report?.lookup?.resolvedSessionId },
              {
                label: "跟随压缩",
                value:
                  report?.lookup?.followsCompression == null
                    ? undefined
                    : report.lookup.followsCompression
                      ? "是"
                      : "否",
              },
            ])}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  )
}
