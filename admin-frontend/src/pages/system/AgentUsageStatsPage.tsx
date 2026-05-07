import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { TableSkeleton } from '@/components/skeletons'
import { useToast } from '@/hooks/use-toast'
import { RefreshCw, MessageSquare, Cpu, Coins, MessagesSquare, TrendingUp } from 'lucide-react'
import {
  ChartContainer, ChartTooltip, ChartTooltipContent,
} from '@/components/ui/chart'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { getAgentUsage } from '@/api/generated/agent-usage/agent-usage'
import { getAgentInstance } from '@/api/generated/agent-instance/agent-instance'
import type {
  AgentInstanceVO,
  AgentUsageOverviewVO,
  AgentUsageDailyTrendVO,
  AgentUsageByModelVO,
  AgentUsageByInstanceVO,
  AgentUsageDetailVO,
} from '@/api/generated/model'

const usageApi = getAgentUsage()
const instanceApi = getAgentInstance()

const OWNER_TYPES: Array<{ value: string; label: string }> = [
  { value: 'ADMIN', label: '管理员调试' },
  { value: 'USER', label: '业务用户' },
]

function formatDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function defaultDateRange(): { start: string; end: string } {
  const today = new Date()
  const start = new Date(today)
  start.setDate(today.getDate() - 29)
  return { start: formatDate(start), end: formatDate(today) }
}

function formatCredits(value?: string | number | null): string {
  if (value == null) return '0'
  const num = typeof value === 'string' ? Number(value) : value
  if (Number.isNaN(num)) return '0'
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })
}

function formatNumber(value?: number | null): string {
  return (value ?? 0).toLocaleString()
}

function formatDateTime(value?: string | null): string {
  if (!value) return '-'
  return value.replace('T', ' ').substring(0, 19)
}

export default function AgentUsageStatsPage() {
  const { toast } = useToast()
  const initialRange = useMemo(defaultDateRange, [])
  const [startDate, setStartDate] = useState(initialRange.start)
  const [endDate, setEndDate] = useState(initialRange.end)
  const [ownerType, setOwnerType] = useState<string>('ADMIN')
  const [agentInstanceId, setAgentInstanceId] = useState<string>('')
  const [model, setModel] = useState<string>('')

  const [instances, setInstances] = useState<AgentInstanceVO[]>([])
  const [overview, setOverview] = useState<AgentUsageOverviewVO | null>(null)
  const [trend, setTrend] = useState<AgentUsageDailyTrendVO[]>([])
  const [byModel, setByModel] = useState<AgentUsageByModelVO[]>([])
  const [byInstance, setByInstance] = useState<AgentUsageByInstanceVO[]>([])
  const [details, setDetails] = useState<AgentUsageDetailVO[]>([])
  const [detailsTotal, setDetailsTotal] = useState(0)
  const [pageNum, setPageNum] = useState(1)
  const [pageSize] = useState(20)

  const [loadingOverview, setLoadingOverview] = useState(false)
  const [loadingTrend, setLoadingTrend] = useState(false)
  const [loadingByModel, setLoadingByModel] = useState(false)
  const [loadingByInstance, setLoadingByInstance] = useState(false)
  const [loadingDetails, setLoadingDetails] = useState(false)

  useEffect(() => {
    instanceApi.listAgentInstances({ enabled: true })
      .then(res => {
        if (res.code === 200 && res.data) setInstances(res.data)
      })
      .catch(() => {})
  }, [])

  const buildParams = useCallback(() => ({
    startDate,
    endDate,
    ownerType: ownerType || undefined,
    agentInstanceId: agentInstanceId ? Number(agentInstanceId) : undefined,
    model: model || undefined,
  }), [startDate, endDate, ownerType, agentInstanceId, model])

  const fetchOverview = useCallback(async () => {
    setLoadingOverview(true)
    try {
      const res = await usageApi.getAgentUsageOverview(buildParams())
      if (res.code === 200 && res.data) setOverview(res.data)
    } catch {
      toast({ title: '获取概览失败', variant: 'destructive' })
    } finally {
      setLoadingOverview(false)
    }
  }, [buildParams, toast])

  const fetchTrend = useCallback(async () => {
    setLoadingTrend(true)
    try {
      const res = await usageApi.getAgentUsageDailyTrend(buildParams())
      if (res.code === 200 && res.data) setTrend(res.data)
    } catch {
      toast({ title: '获取趋势失败', variant: 'destructive' })
    } finally {
      setLoadingTrend(false)
    }
  }, [buildParams, toast])

  const fetchByModel = useCallback(async () => {
    setLoadingByModel(true)
    try {
      const { model: _ignored, ...params } = buildParams()
      const res = await usageApi.getAgentUsageByModel(params)
      if (res.code === 200 && res.data) setByModel(res.data)
    } catch {
      toast({ title: '获取模型聚合失败', variant: 'destructive' })
    } finally {
      setLoadingByModel(false)
    }
  }, [buildParams, toast])

  const fetchByInstance = useCallback(async () => {
    setLoadingByInstance(true)
    try {
      const { agentInstanceId: _ignored, ...params } = buildParams()
      const res = await usageApi.getAgentUsageByInstance(params)
      if (res.code === 200 && res.data) setByInstance(res.data)
    } catch {
      toast({ title: '获取实例聚合失败', variant: 'destructive' })
    } finally {
      setLoadingByInstance(false)
    }
  }, [buildParams, toast])

  const fetchDetails = useCallback(async () => {
    setLoadingDetails(true)
    try {
      const res = await usageApi.listAgentUsageDetails({ ...buildParams(), pageNum, pageSize })
      if (res.code === 200 && res.data) {
        setDetails(res.data.records ?? [])
        setDetailsTotal(Number(res.data.total ?? 0))
      }
    } catch {
      toast({ title: '获取明细失败', variant: 'destructive' })
    } finally {
      setLoadingDetails(false)
    }
  }, [buildParams, pageNum, pageSize, toast])

  const refreshAll = useCallback(() => {
    fetchOverview()
    fetchTrend()
    fetchByModel()
    fetchByInstance()
    setPageNum(1)
    fetchDetails()
  }, [fetchOverview, fetchTrend, fetchByModel, fetchByInstance, fetchDetails])

  useEffect(() => { refreshAll() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchDetails() }, [fetchDetails])

  const totalPages = Math.max(1, Math.ceil(detailsTotal / pageSize))
  const loadingAny = loadingOverview || loadingTrend || loadingByModel || loadingByInstance || loadingDetails

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Agent 调试用量</h1>
        <p className="text-muted-foreground mt-1">查看 Agent 调试 / 业务消耗的 Token 与积分统计</p>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">起始日期</p>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 w-40" />
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">结束日期</p>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 w-40" />
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">归属类型</p>
              <Select value={ownerType} onValueChange={setOwnerType}>
                <SelectTrigger className="w-36 h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {OWNER_TYPES.map(o => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Agent 实例</p>
              <Select value={agentInstanceId || 'all'} onValueChange={(v) => setAgentInstanceId(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-48 h-9"><SelectValue placeholder="全部" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部实例</SelectItem>
                  {instances.map(it => (
                    <SelectItem key={it.id} value={String(it.id)}>{it.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">模型</p>
              <Input value={model} onChange={(e) => setModel(e.target.value)} placeholder="精确匹配" className="h-9 w-48" />
            </div>
            <Button onClick={refreshAll} disabled={loadingAny}>
              <RefreshCw className={`w-4 h-4 mr-1.5 ${loadingAny ? 'animate-spin' : ''}`} />应用筛选
            </Button>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <OverviewCard title="对话数" loading={loadingOverview} value={formatNumber(overview?.conversationCount)} icon={MessagesSquare} sub="窗口内不同会话数" />
        <OverviewCard title="消息数" loading={loadingOverview} value={formatNumber(overview?.messageCount)} icon={MessageSquare} sub="助手响应轮次" />
        <OverviewCard title="Token 总量" loading={loadingOverview} value={formatNumber(overview?.totalTokens)} icon={Cpu} sub={`输入 ${formatNumber(overview?.totalInputTokens)} / 输出 ${formatNumber(overview?.totalOutputTokens)}`} />
        <OverviewCard title="积分消耗" loading={loadingOverview} value={formatCredits(overview?.totalCredits as unknown as string)} icon={Coins} sub="按当时费率结算" />
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">每日趋势</CardTitle>
              <CardDescription>所选窗口内每日 Token 与积分消耗</CardDescription>
            </div>
            <TrendingUp className="size-4 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent className="p-6 pt-0">
          {loadingTrend ? (
            <Skeleton className="h-[280px] w-full rounded" />
          ) : (
            <ChartContainer
              config={{
                totalTokens: { label: 'Token', color: 'hsl(var(--chart-1))' },
                totalCredits: { label: '积分', color: 'hsl(var(--chart-2))' },
              }}
              className="h-[280px] w-full"
            >
              <AreaChart data={trend.map(t => ({ ...t, totalCredits: Number(t.totalCredits ?? 0) }))}>
                <defs>
                  <linearGradient id="usageGradTokens" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-totalTokens)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-totalTokens)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="usageGradCredits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-totalCredits)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-totalCredits)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                <YAxis yAxisId="left" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} allowDecimals={false} />
                <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area yAxisId="left" type="monotone" dataKey="totalTokens" stroke="var(--color-totalTokens)" strokeWidth={2} fill="url(#usageGradTokens)" />
                <Area yAxisId="right" type="monotone" dataKey="totalCredits" stroke="var(--color-totalCredits)" strokeWidth={2} fill="url(#usageGradCredits)" />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">按模型聚合</CardTitle>
            <CardDescription>按 model 分组的 Token / 积分</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>模型</TableHead>
                  <TableHead className="text-right">消息数</TableHead>
                  <TableHead className="text-right">Token</TableHead>
                  <TableHead className="text-right">积分</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingByModel ? (
                  <TableRow><TableCell colSpan={4} className="p-0"><TableSkeleton rows={5} cols={4} /></TableCell></TableRow>
                ) : byModel.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">暂无数据</TableCell></TableRow>
                ) : byModel.map((row) => (
                  <TableRow key={row.model ?? 'unknown'}>
                    <TableCell className="font-mono text-xs">{row.model ?? '-'}</TableCell>
                    <TableCell className="text-right">{formatNumber(row.messageCount)}</TableCell>
                    <TableCell className="text-right">{formatNumber(row.totalTokens)}</TableCell>
                    <TableCell className="text-right">{formatCredits(row.totalCredits as unknown as string)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">按 Agent 实例聚合</CardTitle>
            <CardDescription>按实例分组的 Token / 积分</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>实例</TableHead>
                  <TableHead className="text-right">消息数</TableHead>
                  <TableHead className="text-right">Token</TableHead>
                  <TableHead className="text-right">积分</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingByInstance ? (
                  <TableRow><TableCell colSpan={4} className="p-0"><TableSkeleton rows={5} cols={4} /></TableCell></TableRow>
                ) : byInstance.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">暂无数据</TableCell></TableRow>
                ) : byInstance.map((row) => (
                  <TableRow key={row.agentInstanceId ?? 'unknown'}>
                    <TableCell>{row.agentInstanceName ?? `#${row.agentInstanceId ?? '-'}`}</TableCell>
                    <TableCell className="text-right">{formatNumber(row.messageCount)}</TableCell>
                    <TableCell className="text-right">{formatNumber(row.totalTokens)}</TableCell>
                    <TableCell className="text-right">{formatCredits(row.totalCredits as unknown as string)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">明细</CardTitle>
          <CardDescription>按响应记录展示，最新优先</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-44">时间</TableHead>
                <TableHead>实例</TableHead>
                <TableHead>模型</TableHead>
                <TableHead className="text-right">输入Token</TableHead>
                <TableHead className="text-right">输出Token</TableHead>
                <TableHead className="text-right">总Token</TableHead>
                <TableHead className="text-right">积分</TableHead>
                <TableHead className="w-24">状态</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingDetails ? (
                <TableRow><TableCell colSpan={8} className="p-0"><TableSkeleton rows={8} cols={8} /></TableCell></TableRow>
              ) : details.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">暂无数据</TableCell></TableRow>
              ) : details.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-xs whitespace-nowrap">{formatDateTime(row.createTime as unknown as string)}</TableCell>
                  <TableCell className="text-xs">{row.agentInstanceNameSnapshot ?? `#${row.agentInstanceId ?? '-'}`}</TableCell>
                  <TableCell className="font-mono text-xs">{row.model ?? '-'}</TableCell>
                  <TableCell className="text-right">{formatNumber(row.inputTokens)}</TableCell>
                  <TableCell className="text-right">{formatNumber(row.outputTokens)}</TableCell>
                  <TableCell className="text-right">{formatNumber(row.totalTokens)}</TableCell>
                  <TableCell className="text-right">{formatCredits(row.totalCredits as unknown as string)}</TableCell>
                  <TableCell>
                    <Badge variant={row.usageStatus === 'COMPLETE' ? 'default' : 'secondary'} className="text-[10px]">
                      {row.usageStatus ?? '-'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex items-center justify-between p-4 border-t">
            <p className="text-xs text-muted-foreground">共 {detailsTotal} 条</p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={pageNum <= 1 || loadingDetails} onClick={() => setPageNum(p => Math.max(1, p - 1))}>上一页</Button>
              <span className="text-xs text-muted-foreground">{pageNum} / {totalPages}</span>
              <Button variant="outline" size="sm" disabled={pageNum >= totalPages || loadingDetails} onClick={() => setPageNum(p => Math.min(totalPages, p + 1))}>下一页</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function OverviewCard({
  title, loading, value, icon: Icon, sub,
}: {
  title: string
  loading: boolean
  value: string
  icon: typeof MessageSquare
  sub: string
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1 min-w-0">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            {loading ? (
              <>
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-3 w-28 mt-1" />
              </>
            ) : (
              <>
                <p className="text-3xl font-bold truncate">{value}</p>
                <p className="text-xs text-muted-foreground truncate">{sub}</p>
              </>
            )}
          </div>
          <div className="rounded-full bg-primary/10 p-3 shrink-0">
            <Icon className="size-6 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
