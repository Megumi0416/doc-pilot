import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeftRight, RefreshCw, Search } from 'lucide-react'
import { getCreditTransactions } from '@/api/generated/credit-transactions/credit-transactions'
import type { CreditTransactionAdminVO } from '@/api/generated/model'
import { TableSkeleton } from '@/components/skeletons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'

const creditTransactionsApi = getCreditTransactions()

type TypeFilter = 'all' | 'recharge' | 'consume' | 'refund' | 'adjust'
type SourceFilter = 'all' | 'cdk' | 'stripe' | 'admin' | 'system'

const typeLabelMap: Record<string, string> = {
  recharge: '充值',
  consume: '消费',
  refund: '退款',
  adjust: '管理员调整',
}

const typeBadgeClassMap: Record<string, string> = {
  recharge: 'bg-emerald-500 hover:bg-emerald-500',
  consume: 'bg-sky-500 hover:bg-sky-500',
  refund: 'bg-amber-500 hover:bg-amber-500',
  adjust: 'bg-violet-500 hover:bg-violet-500',
}

const sourceLabelMap: Record<string, string> = {
  cdk: 'CDK',
  stripe: 'Stripe',
  admin: '管理员',
  system: '系统',
}

const sourceBadgeClassMap: Record<string, string> = {
  cdk: 'bg-slate-900 hover:bg-slate-900',
  stripe: 'bg-blue-600 hover:bg-blue-600',
  admin: 'bg-orange-500 hover:bg-orange-500',
  system: 'bg-zinc-500 hover:bg-zinc-500',
}

function formatDateTime(value?: string) {
  if (!value) return '-'
  return value.replace('T', ' ').slice(0, 19)
}

function AmountCell({ amount }: { amount?: number }) {
  const numeric = amount ?? 0
  const sign = numeric > 0 ? '+' : ''
  const color = numeric > 0 ? 'text-emerald-600' : numeric < 0 ? 'text-rose-600' : 'text-muted-foreground'

  return <span className={`font-semibold ${color}`}>{sign}{numeric}</span>
}

export default function CreditTransactions() {
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const initialUserId = searchParams.get('userId') || ''
  const [username, setUsername] = useState('')
  const [userIdFilter, setUserIdFilter] = useState(initialUserId)
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all')

  const [rows, setRows] = useState<CreditTransactionAdminVO[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [current, setCurrent] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  const fetchTransactions = useCallback(async () => {
    setLoading(true)
    try {
      const response = await creditTransactionsApi.listCreditTransactions({
        pageNum: current,
        pageSize,
        userId: userIdFilter ? Number(userIdFilter) : undefined,
        username: username || undefined,
        type: typeFilter === 'all' ? undefined : typeFilter,
        source: sourceFilter === 'all' ? undefined : sourceFilter,
      })

      if (response.code === 200 && response.data) {
        setRows(response.data.records || [])
        setTotal(response.data.total || 0)
        setCurrent(response.data.current || 1)
        setPageSize(response.data.size || 20)
      } else {
        toast({ title: '获取积分流水失败', description: response.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: '获取积分流水失败', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [current, pageSize, sourceFilter, toast, typeFilter, userIdFilter, username])

  useEffect(() => {
    void fetchTransactions()
  }, [fetchTransactions])

  useEffect(() => {
    if (userIdFilter) {
      setSearchParams({ userId: userIdFilter })
    } else {
      setSearchParams((currentParams) => {
        const nextParams = new URLSearchParams(currentParams)
        nextParams.delete('userId')
        return nextParams
      })
    }
  }, [setSearchParams, userIdFilter])

  const hasActiveFilter = useMemo(
    () => Boolean(userIdFilter || username || typeFilter !== 'all' || sourceFilter !== 'all'),
    [sourceFilter, typeFilter, userIdFilter, username]
  )

  function resetFilters() {
    setUsername('')
    setUserIdFilter('')
    setTypeFilter('all')
    setSourceFilter('all')
    setCurrent(1)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <ArrowLeftRight className="h-4 w-4" />
          <span className="text-sm">积分中心</span>
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">积分流水</h1>
        <p className="mt-1 text-muted-foreground">查看所有用户的积分变动记录，并支持按用户、类型、来源筛选。</p>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <CardTitle>流水列表</CardTitle>
              <CardDescription>
                {userIdFilter ? `当前已按用户 ID ${userIdFilter} 预筛选。` : '支持用户名模糊搜索和 URL 预筛选。'}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => void fetchTransactions()} disabled={loading}>
                <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                刷新
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 lg:grid-cols-[1.2fr_0.9fr_0.8fr_0.8fr_auto]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="搜索用户名"
                className="pl-9"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value)
                  setCurrent(1)
                }}
                onKeyDown={(event) => event.key === 'Enter' && void fetchTransactions()}
              />
            </div>
            <Input
              placeholder="用户ID"
              value={userIdFilter}
              onChange={(event) => {
                setUserIdFilter(event.target.value.replace(/\D/g, ''))
                setCurrent(1)
              }}
            />
            <Select value={typeFilter} onValueChange={(value: TypeFilter) => {
              setTypeFilter(value)
              setCurrent(1)
            }}>
              <SelectTrigger>
                <SelectValue placeholder="类型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部类型</SelectItem>
                <SelectItem value="recharge">充值</SelectItem>
                <SelectItem value="consume">消费</SelectItem>
                <SelectItem value="refund">退款</SelectItem>
                <SelectItem value="adjust">管理员调整</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sourceFilter} onValueChange={(value: SourceFilter) => {
              setSourceFilter(value)
              setCurrent(1)
            }}>
              <SelectTrigger>
                <SelectValue placeholder="来源" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部来源</SelectItem>
                <SelectItem value="cdk">CDK</SelectItem>
                <SelectItem value="stripe">Stripe</SelectItem>
                <SelectItem value="admin">管理员</SelectItem>
                <SelectItem value="system">系统</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={resetFilters} disabled={!hasActiveFilter}>
              重置
            </Button>
          </div>

          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="text-center">用户</TableHead>
                  <TableHead className="text-center">类型</TableHead>
                  <TableHead className="text-center">数量</TableHead>
                  <TableHead className="text-center">变动前</TableHead>
                  <TableHead className="text-center">变动后</TableHead>
                  <TableHead className="text-center">来源</TableHead>
                  <TableHead className="text-center">描述</TableHead>
                  <TableHead className="text-center">操作人</TableHead>
                  <TableHead className="text-center">时间</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="p-0">
                      <TableSkeleton rows={8} cols={9} />
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="py-12 text-center text-muted-foreground">
                      暂无数据
                    </TableCell>
                  </TableRow>
                ) : rows.map((row, index) => (
                  <TableRow key={row.id} className={index % 2 === 0 ? 'bg-background' : 'bg-muted/20'}>
                    <TableCell className="text-center">
                      <div className="space-y-0.5">
                        <div className="font-medium">{row.username || '-'}</div>
                        <div className="text-xs text-muted-foreground">{row.nickname || '-'}</div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className={`${typeBadgeClassMap[row.type || ''] || 'bg-slate-500'} text-white`}>
                        {typeLabelMap[row.type || ''] || row.type || '未知'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <AmountCell amount={row.amount} />
                    </TableCell>
                    <TableCell className="text-center">{row.balanceBefore ?? '-'}</TableCell>
                    <TableCell className="text-center">{row.balanceAfter ?? '-'}</TableCell>
                    <TableCell className="text-center">
                      <Badge className={`${sourceBadgeClassMap[row.source || ''] || 'bg-zinc-500'} text-white`}>
                        {sourceLabelMap[row.source || ''] || row.source || '未知'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">{row.description || '-'}</TableCell>
                    <TableCell className="text-center">{row.operatorName || '-'}</TableCell>
                    <TableCell className="text-center">{formatDateTime(row.createTime)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {total > 0 && (
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                共 {total} 条，第 {current}/{totalPages} 页
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={String(pageSize)}
                  onValueChange={(value) => {
                    setPageSize(Number(value))
                    setCurrent(1)
                  }}
                >
                  <SelectTrigger className="h-8 w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="20">20条/页</SelectItem>
                    <SelectItem value="50">50条/页</SelectItem>
                    <SelectItem value="100">100条/页</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" disabled={current <= 1} onClick={() => setCurrent((value) => value - 1)}>
                  上一页
                </Button>
                <span className="px-2 text-sm">{current} / {totalPages}</span>
                <Button variant="outline" size="sm" disabled={current >= totalPages} onClick={() => setCurrent((value) => value + 1)}>
                  下一页
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
