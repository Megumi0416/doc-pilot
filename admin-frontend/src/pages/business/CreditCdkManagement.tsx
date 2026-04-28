import { useCallback, useEffect, useMemo, useState } from 'react'
import { Ban, Copy, Download, Eye, Loader2, Plus, RefreshCw, Ticket } from 'lucide-react'
import { getCreditCdk } from '@/api/generated/credit-cdk/credit-cdk'
import type {
  CdkCodeVO,
  CdkDetailVO,
  CdkGenerateResultVO,
  GenerateCdkDTO,
} from '@/api/generated/model'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'

const creditCdkApi = getCreditCdk()

type StatusFilter = 'all' | 'unused' | 'used' | 'revoked'
type CreditsFilter = 'all' | '100' | '500'

interface GenerateFormState {
  credits: string
  count: string
  remark: string
}

const initialGenerateForm: GenerateFormState = {
  credits: '100',
  count: '10',
  remark: '',
}

function statusBadge(status?: string) {
  if (status === 'unused') {
    return <Badge className="bg-emerald-500 hover:bg-emerald-500">未使用</Badge>
  }
  if (status === 'used') {
    return <Badge variant="secondary">已使用</Badge>
  }
  if (status === 'revoked') {
    return <Badge variant="destructive">已作废</Badge>
  }
  return <Badge variant="outline">未知</Badge>
}

function formatDateTime(value?: string) {
  if (!value) return '-'
  return value.replace('T', ' ').slice(0, 19)
}

export default function CreditCdkManagement() {
  const { toast } = useToast()
  const [rows, setRows] = useState<CdkCodeVO[]>([])
  const [total, setTotal] = useState(0)
  const [current, setCurrent] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [loading, setLoading] = useState(false)

  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [creditsFilter, setCreditsFilter] = useState<CreditsFilter>('all')
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  const [generateOpen, setGenerateOpen] = useState(false)
  const [generateSubmitting, setGenerateSubmitting] = useState(false)
  const [generateForm, setGenerateForm] = useState<GenerateFormState>(initialGenerateForm)
  const [generateResult, setGenerateResult] = useState<CdkGenerateResultVO | null>(null)

  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detail, setDetail] = useState<CdkDetailVO | null>(null)

  const [revokeTarget, setRevokeTarget] = useState<CdkCodeVO | null>(null)
  const [revokeSubmitting, setRevokeSubmitting] = useState(false)
  const [batchRevokeOpen, setBatchRevokeOpen] = useState(false)
  const [batchRevokeSubmitting, setBatchRevokeSubmitting] = useState(false)

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds])
  const allSelectableIds = useMemo(
    () => rows.map((row) => row.id).filter((id): id is number => typeof id === 'number'),
    [rows]
  )

  const fetchRows = useCallback(async () => {
    setLoading(true)
    try {
      const response = await creditCdkApi.listCdkCodes({
        pageNum: current,
        pageSize,
        keyword: keyword || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
        credits: creditsFilter === 'all' ? undefined : Number(creditsFilter),
      })

      if (response.code === 200 && response.data) {
        setRows(response.data.records || [])
        setTotal(response.data.total || 0)
        setCurrent(response.data.current || 1)
        setPageSize(response.data.size || 10)
        setSelectedIds([])
      } else {
        toast({ title: '获取 CDK 列表失败', description: response.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: '获取 CDK 列表失败', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [creditsFilter, current, keyword, pageSize, statusFilter, toast])

  useEffect(() => {
    void fetchRows()
  }, [fetchRows])

  function toggleSelectAll(checked: boolean) {
    setSelectedIds(checked ? allSelectableIds : [])
  }

  function toggleRow(id: number, checked: boolean) {
    setSelectedIds((currentIds) =>
      checked ? [...currentIds, id] : currentIds.filter((currentId) => currentId !== id)
    )
  }

  async function handleGenerate() {
    const payload: GenerateCdkDTO = {
      credits: Number(generateForm.credits),
      count: Number(generateForm.count),
      remark: generateForm.remark.trim() || undefined,
    }

    if (!payload.credits || !payload.count) {
      toast({ title: '请填写完整的生成参数', variant: 'destructive' })
      return
    }

    setGenerateSubmitting(true)
    try {
      const response = await creditCdkApi.generateCdkCodes(payload)
      if (response.code === 200 && response.data) {
        setGenerateResult(response.data)
        toast({ title: 'CDK 生成成功' })
        await fetchRows()
      } else {
        toast({ title: 'CDK 生成失败', description: response.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: 'CDK 生成失败', variant: 'destructive' })
    } finally {
      setGenerateSubmitting(false)
    }
  }

  async function handleOpenDetail(id: number) {
    setDetailOpen(true)
    setDetailLoading(true)
    setDetail(null)

    try {
      const response = await creditCdkApi.getCdkDetail({ id })
      if (response.code === 200 && response.data) {
        setDetail(response.data)
      } else {
        toast({ title: '获取 CDK 详情失败', description: response.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: '获取 CDK 详情失败', variant: 'destructive' })
    } finally {
      setDetailLoading(false)
    }
  }

  async function handleRevokeSingle() {
    if (!revokeTarget?.id) return

    setRevokeSubmitting(true)
    try {
      const response = await creditCdkApi.revokeCdkCode({ id: revokeTarget.id })
      if (response.code === 200) {
        toast({ title: 'CDK 作废成功' })
        setRevokeTarget(null)
        await fetchRows()
      } else {
        toast({ title: 'CDK 作废失败', description: response.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: 'CDK 作废失败', variant: 'destructive' })
    } finally {
      setRevokeSubmitting(false)
    }
  }

  async function handleBatchRevoke() {
    if (selectedIds.length === 0) {
      toast({ title: '请先选择需要作废的 CDK', variant: 'destructive' })
      return
    }

    setBatchRevokeSubmitting(true)
    try {
      const response = await creditCdkApi.batchRevokeCdkCodes(selectedIds)
      if (response.code === 200) {
        toast({ title: '批量作废成功' })
        setBatchRevokeOpen(false)
        await fetchRows()
      } else {
        toast({ title: '批量作废失败', description: response.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: '批量作废失败', variant: 'destructive' })
    } finally {
      setBatchRevokeSubmitting(false)
    }
  }

  async function handleCopyCodes() {
    const codes = generateResult?.codes?.filter(Boolean) || []
    if (codes.length === 0) {
      toast({ title: '暂无可复制的 CDK', variant: 'destructive' })
      return
    }

    try {
      await navigator.clipboard.writeText(codes.join('\n'))
      toast({ title: '已复制全部 CDK' })
    } catch {
      toast({ title: '复制失败，请手动复制', variant: 'destructive' })
    }
  }

  function handleExportCsv() {
    const codes = generateResult?.codes?.filter(Boolean) || []
    if (codes.length === 0) {
      toast({ title: '暂无可导出的 CDK', variant: 'destructive' })
      return
    }

    const content = ['code', ...codes].join('\n')
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${generateResult?.batchNo || 'cdk'}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Ticket className="h-4 w-4" />
            <span className="text-sm">积分中心</span>
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">CDK 管理</h1>
          <p className="mt-1 text-muted-foreground">管理 CDK 激活码的生成、查看与作废流程。</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => setBatchRevokeOpen(true)}
            disabled={selectedIds.length === 0}
          >
            <Ban className="mr-2 h-4 w-4" />
            批量作废
          </Button>
          <Button
            onClick={() => {
              setGenerateOpen(true)
              setGenerateResult(null)
              setGenerateForm(initialGenerateForm)
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            生成 CDK
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <CardTitle>CDK 列表</CardTitle>
              <CardDescription>支持按 CDK 码、批次号、状态和积分额度筛选。</CardDescription>
            </div>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <Input
                placeholder="搜索 CDK 码 / 批次号"
                className="h-9 lg:w-64"
                value={keyword}
                onChange={(event) => {
                  setKeyword(event.target.value)
                  setCurrent(1)
                }}
                onKeyDown={(event) => event.key === 'Enter' && void fetchRows()}
              />
              <Select value={statusFilter} onValueChange={(value: StatusFilter) => {
                setStatusFilter(value)
                setCurrent(1)
              }}>
                <SelectTrigger className="h-9 lg:w-36">
                  <SelectValue placeholder="状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部状态</SelectItem>
                  <SelectItem value="unused">未使用</SelectItem>
                  <SelectItem value="used">已使用</SelectItem>
                  <SelectItem value="revoked">已作废</SelectItem>
                </SelectContent>
              </Select>
              <Select value={creditsFilter} onValueChange={(value: CreditsFilter) => {
                setCreditsFilter(value)
                setCurrent(1)
              }}>
                <SelectTrigger className="h-9 lg:w-36">
                  <SelectValue placeholder="额度" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部额度</SelectItem>
                  <SelectItem value="100">100 积分</SelectItem>
                  <SelectItem value="500">500 积分</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={() => void fetchRows()} disabled={loading}>
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                刷新
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-12 text-center">
                    <Checkbox
                      checked={allSelectableIds.length > 0 && selectedIds.length === allSelectableIds.length}
                      onCheckedChange={(checked) => toggleSelectAll(Boolean(checked))}
                      aria-label="全选"
                    />
                  </TableHead>
                  <TableHead className="text-center">CDK码</TableHead>
                  <TableHead className="text-center">额度</TableHead>
                  <TableHead className="text-center">状态</TableHead>
                  <TableHead className="text-center">批次号</TableHead>
                  <TableHead className="text-center">使用者</TableHead>
                  <TableHead className="text-center">创建时间</TableHead>
                  <TableHead className="w-36 text-center">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-12 text-center text-muted-foreground">
                      正在加载 CDK 列表...
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-12 text-center text-muted-foreground">
                      暂无数据
                    </TableCell>
                  </TableRow>
                ) : rows.map((row, index) => (
                  <TableRow key={row.id} className={index % 2 === 0 ? 'bg-background' : 'bg-muted/20'}>
                    <TableCell className="text-center">
                      <Checkbox
                        checked={row.id != null && selectedIdSet.has(row.id)}
                        onCheckedChange={(checked) => row.id != null && toggleRow(row.id, Boolean(checked))}
                        aria-label={`选择 ${row.code}`}
                      />
                    </TableCell>
                    <TableCell className="text-center font-mono">{row.code || '-'}</TableCell>
                    <TableCell className="text-center">{row.credits ?? '-'}</TableCell>
                    <TableCell className="text-center">{statusBadge(row.status)}</TableCell>
                    <TableCell className="text-center">{row.batchNo || '-'}</TableCell>
                    <TableCell className="text-center">{row.usedUsername || '-'}</TableCell>
                    <TableCell className="text-center">{formatDateTime(row.createTime)}</TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          title="查看详情"
                          onClick={() => row.id != null && void handleOpenDetail(row.id)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          title="作废"
                          onClick={() => setRevokeTarget(row)}
                          disabled={row.status === 'revoked'}
                        >
                          <Ban className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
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
                    <SelectItem value="10">10条/页</SelectItem>
                    <SelectItem value="20">20条/页</SelectItem>
                    <SelectItem value="50">50条/页</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" disabled={current <= 1} onClick={() => setCurrent((value) => value - 1)}>
                  上一页
                </Button>
                <Button variant="outline" size="sm" disabled={current >= totalPages} onClick={() => setCurrent((value) => value + 1)}>
                  下一页
                </Button>
              </div>
            </div>
          )}

          {generateResult && (
            <div className="flex flex-col gap-4 rounded-xl border border-dashed bg-muted/20 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="font-medium">最近一次生成结果</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  批次号 {generateResult.batchNo || '-'}，共生成 {generateResult.count || 0} 张，每张 {generateResult.credits || 0} 积分。
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => void handleCopyCodes()}>
                  <Copy className="mr-2 h-4 w-4" />
                  复制全部 CDK
                </Button>
                <Button variant="outline" onClick={handleExportCsv}>
                  <Download className="mr-2 h-4 w-4" />
                  导出 CSV
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>生成 CDK 激活码</DialogTitle>
            <DialogDescription>填写积分额度、生成数量和备注，系统会自动生成一批新的 CDK。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <label className="text-sm font-medium">积分额度</label>
              <Input
                value={generateForm.credits}
                onChange={(event) => setGenerateForm((currentState) => ({ ...currentState, credits: event.target.value }))}
                placeholder="请输入积分额度"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">生成数量</label>
              <Input
                value={generateForm.count}
                onChange={(event) => setGenerateForm((currentState) => ({ ...currentState, count: event.target.value }))}
                placeholder="请输入生成数量"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">备注</label>
              <Textarea
                value={generateForm.remark}
                onChange={(event) => setGenerateForm((currentState) => ({ ...currentState, remark: event.target.value }))}
                placeholder="可填写内测发放、活动批次等说明"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenerateOpen(false)}>取消</Button>
            <Button onClick={() => void handleGenerate()} disabled={generateSubmitting}>
              {generateSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              确认生成
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>CDK 详情</DialogTitle>
            <DialogDescription>查看完整的 CDK 信息与使用情况。</DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <div className="py-10 text-center text-muted-foreground">加载中...</div>
          ) : detail ? (
            <div className="grid gap-3 py-2 text-sm">
              <DetailItem label="CDK码" value={detail.code} mono />
              <DetailItem label="积分额度" value={detail.credits?.toString()} />
              <DetailItem label="状态" value={detail.status} />
              <DetailItem label="批次号" value={detail.batchNo} />
              <DetailItem label="使用者用户名" value={detail.usedUsername} />
              <DetailItem label="使用者昵称" value={detail.usedNickname} />
              <DetailItem label="使用时间" value={formatDateTime(detail.usedTime)} />
              <DetailItem label="创建者" value={detail.createdByName} />
              <DetailItem label="备注" value={detail.remark} />
            </div>
          ) : (
            <div className="py-10 text-center text-muted-foreground">暂无详情</div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(revokeTarget)} onOpenChange={(open) => !open && setRevokeTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>确认作废 CDK</DialogTitle>
            <DialogDescription>
              {revokeTarget?.status === 'used'
                ? '该 CDK 已被使用，作废后会执行对应的积分扣回逻辑。'
                : '该操作会把当前 CDK 标记为已作废。'}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border bg-muted/30 p-4 text-sm">
            <p>CDK：{revokeTarget?.code || '-'}</p>
            <p className="mt-1">批次号：{revokeTarget?.batchNo || '-'}</p>
            <p className="mt-1">状态：{revokeTarget?.status || '-'}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeTarget(null)}>取消</Button>
            <Button variant="destructive" onClick={() => void handleRevokeSingle()} disabled={revokeSubmitting}>
              {revokeSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              确认作废
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={batchRevokeOpen} onOpenChange={setBatchRevokeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>批量作废 CDK</DialogTitle>
            <DialogDescription>确认后将批量作废已选中的 {selectedIds.length} 个 CDK。</DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border bg-muted/30 p-4 text-sm">
            <p>已选择 {selectedIds.length} 个 CDK</p>
            <p className="mt-1 text-muted-foreground">批量作废后不可恢复，请确认操作范围无误。</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchRevokeOpen(false)}>取消</Button>
            <Button variant="destructive" onClick={() => void handleBatchRevoke()} disabled={batchRevokeSubmitting}>
              {batchRevokeSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              确认批量作废
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function DetailItem({
  label,
  value,
  mono = false,
}: {
  label: string
  value?: string | null
  mono?: boolean
}) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`mt-1 ${mono ? 'font-mono text-xs sm:text-sm' : 'font-medium'}`}>{value || '-'}</div>
    </div>
  )
}
