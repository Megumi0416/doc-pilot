import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { CheckCircle2Icon, Loader2Icon, RefreshCwIcon, SparklesIcon, TicketIcon, XCircleIcon } from 'lucide-react'
import { getWebCredit } from '@/api/generated/web-credit/web-credit'
import type {
  ActivateCdkDTO,
  CreditBalanceVO,
  CreditTransactionVO,
  WebUserVO,
} from '@/api/generated/model'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatCreditAmount } from '@/utils/credit-format'

const webCreditApi = getWebCredit()

interface WorkspaceContext {
  user?: WebUserVO
  onUserChange: (user: WebUserVO) => void
  credit?: CreditBalanceVO
  onCreditChange: (credit: CreditBalanceVO | undefined) => void
  refreshCreditBalance: () => void
}

function formatDateTime(value?: string) {
  if (!value) {
    return '--'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function normalizeCdkInput(value: string) {
  const compact = value.replace(/[^a-zA-Z2-9]/g, '').toUpperCase().slice(0, 14)
  if (!compact) {
    return ''
  }

  const prefix = compact.slice(0, 2)
  const body = compact.slice(2)
  const segments = []

  if (prefix) {
    segments.push(prefix)
  }
  if (body.slice(0, 4)) {
    segments.push(body.slice(0, 4))
  }
  if (body.slice(4, 8)) {
    segments.push(body.slice(4, 8))
  }
  if (body.slice(8, 12)) {
    segments.push(body.slice(8, 12))
  }

  return segments.join('-')
}

function transactionLabel(transaction: CreditTransactionVO) {
  if (transaction.type === 'recharge') {
    return 'CDK充值'
  }
  if (transaction.type === 'adjust') {
    return '管理员调整'
  }
  if (transaction.type === 'refund') {
    return '退款返还'
  }
  return transaction.description || '积分变动'
}

export function RechargePage() {
  const { credit, onCreditChange, refreshCreditBalance } = useOutletContext<WorkspaceContext>()
  const [code, setCode] = useState('')
  const [transactions, setTransactions] = useState<CreditTransactionVO[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const recentRechargeTransactions = useMemo(
    () =>
      transactions
        .filter((item) => (item.amount ?? 0) > 0 && ['recharge', 'adjust'].includes(item.type ?? ''))
        .slice(0, 5),
    [transactions]
  )

  async function loadRechargeData(showRefreshing = false) {
    if (showRefreshing) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }

    try {
      const [balanceResponse, transactionsResponse] = await Promise.all([
        webCreditApi.getCreditBalance(),
        webCreditApi.listMyTransactions({ pageNum: 1, pageSize: 20 }),
      ])

      if (balanceResponse.code === 200 && balanceResponse.data) {
        onCreditChange(balanceResponse.data)
      }

      if (transactionsResponse.code === 200 && transactionsResponse.data?.records) {
        setTransactions(transactionsResponse.data.records)
      } else {
        setTransactions([])
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '积分信息加载失败，请稍后重试')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    void loadRechargeData()
  }, [])

  async function handleRefresh() {
    setErrorMessage(null)
    setSuccessMessage(null)
    await loadRechargeData(true)
    refreshCreditBalance()
  }

  async function handleActivate() {
    const normalizedCode = normalizeCdkInput(code)
    if (!normalizedCode) {
      setErrorMessage('请输入激活码')
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      const payload: ActivateCdkDTO = {
        code: normalizedCode,
      }
      const response = await webCreditApi.activateCdk(payload)
      if (response.code !== 200 || !response.data) {
        throw new Error(response.message || '激活失败，请稍后重试')
      }

      onCreditChange({
        balance: response.data.balance,
        totalEarned: response.data.totalEarned,
        totalSpent: response.data.totalSpent,
      })
      setCode('')
      setSuccessMessage(
        response.message ||
          `激活成功，已充值${formatCreditAmount(response.data.creditedAmount, { fallback: '0.00' })}积分`,
      )
      await loadRechargeData(true)
      refreshCreditBalance()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '激活失败，请稍后重试')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col overflow-auto">
      <div className="mx-auto w-full max-w-4xl px-6 pb-14 pt-10 sm:px-10 lg:px-12">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.28em] text-amber-700">
              <SparklesIcon className="size-3.5" />
              Credit Center
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold text-foreground">积分充值</h1>
            <p className="mt-2 text-base text-muted-foreground">输入管理员发放的激活码，积分会即时到账。</p>
          </div>
          <Button variant="outline" onClick={() => void handleRefresh()} disabled={isRefreshing || isLoading}>
            {isRefreshing ? <Loader2Icon className="size-4 animate-spin" /> : <RefreshCwIcon className="size-4" />}
            {isRefreshing ? '刷新中...' : '刷新余额'}
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="overflow-hidden rounded-3xl border border-amber-200/70 bg-gradient-to-br from-amber-50 via-white to-orange-50 shadow-sm">
            <div className="px-6 pb-6 pt-7 sm:px-8">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-700">当前余额</p>
              <div className="mt-3 flex items-end gap-3">
                <span className="text-5xl font-semibold tracking-tight text-slate-900">
                  {isLoading ? '--' : formatCreditAmount(credit?.balance)}
                </span>
                <span className="pb-2 text-sm text-slate-600">积分</span>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/80 bg-white/70 px-4 py-4">
                  <p className="text-xs text-muted-foreground">累计获得</p>
                  <p className="mt-1 text-lg font-semibold text-foreground">{formatCreditAmount(credit?.totalEarned, { fallback: '0.00' })}</p>
                </div>
                <div className="rounded-2xl border border-white/80 bg-white/70 px-4 py-4">
                  <p className="text-xs text-muted-foreground">累计消费</p>
                  <p className="mt-1 text-lg font-semibold text-foreground">{formatCreditAmount(credit?.totalSpent, { fallback: '0.00' })}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-card shadow-sm">
            <div className="px-6 pb-6 pt-7 sm:px-8">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-accent text-foreground">
                  <TicketIcon className="size-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground">输入激活码</h2>
                  <p className="text-sm text-muted-foreground">支持自动转大写与分段格式化</p>
                </div>
              </div>

              <div className="space-y-4">
                <Input
                  value={code}
                  maxLength={17}
                  placeholder="DP-XXXX-XXXX-XXXX"
                  onChange={(event) => {
                    setCode(normalizeCdkInput(event.target.value))
                    setErrorMessage(null)
                    setSuccessMessage(null)
                  }}
                  className="h-12 rounded-2xl border-amber-200 bg-white px-4 text-base tracking-[0.18em] uppercase"
                />

                <Button className="h-11 w-full rounded-2xl" disabled={isSubmitting} onClick={() => void handleActivate()}>
                  {isSubmitting ? <Loader2Icon className="size-4 animate-spin" /> : <SparklesIcon className="size-4" />}
                  {isSubmitting ? '激活中...' : '激活充值'}
                </Button>

                <p className="text-sm leading-6 text-muted-foreground">
                  激活码由管理员发放，输入后积分会即时到账。更多充值方式会在后续版本开放。
                </p>

                {successMessage && (
                  <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    <CheckCircle2Icon className="mt-0.5 size-4 shrink-0" />
                    <span>{successMessage}</span>
                  </div>
                )}

                {errorMessage && (
                  <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    <XCircleIcon className="mt-0.5 size-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-3xl border border-border bg-card shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-5 sm:px-8">
            <div>
              <h2 className="text-xl font-semibold text-foreground">最近充值记录</h2>
              <p className="mt-1 text-sm text-muted-foreground">展示最近 5 条充值或管理员补发的积分记录</p>
            </div>
          </div>

          <div className="px-6 py-3 sm:px-8">
            {isLoading ? (
              <div className="py-10 text-sm text-muted-foreground">加载中...</div>
            ) : recentRechargeTransactions.length === 0 ? (
              <div className="py-10 text-sm text-muted-foreground">暂无充值记录</div>
            ) : (
              <div className="divide-y divide-border">
                {recentRechargeTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between gap-4 py-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{transactionLabel(transaction)}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(transaction.createTime)}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold text-emerald-600">
                        +{formatCreditAmount(transaction.amount, { fallback: '0.00' })}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">{transaction.referenceId || transaction.source || '--'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
