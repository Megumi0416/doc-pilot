import { AlertTriangle, Ban, Copy, Download, Plus, RefreshCw, Ticket } from 'lucide-react'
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

const mockRows = [
  { id: 1, code: 'DP-AB**-****-**KM', credits: 100, status: 'unused', batchNo: 'B20260424123001', user: '-' },
  { id: 2, code: 'DP-QW**-****-**8N', credits: 500, status: 'used', batchNo: 'B20260424123001', user: 'alice' },
  { id: 3, code: 'DP-ZX**-****-**3H', credits: 100, status: 'revoked', batchNo: 'B20260423111520', user: '-' },
]

function statusBadge(status: string) {
  if (status === 'unused') {
    return <Badge className="bg-emerald-500 hover:bg-emerald-500">未使用</Badge>
  }
  if (status === 'used') {
    return <Badge variant="secondary">已使用</Badge>
  }
  return <Badge variant="destructive">已作废</Badge>
}

export default function CreditCdkManagement() {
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
        <Button disabled>
          <Plus className="mr-2 h-4 w-4" />
          生成 CDK
        </Button>
      </div>

      <Card className="border-amber-200 bg-amber-50/60 shadow-none">
        <CardContent className="flex items-start gap-3 p-5">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600" />
          <div className="space-y-1">
            <p className="font-medium text-amber-900">后台积分 API 还未生成到 admin-frontend</p>
            <p className="text-sm text-amber-800">
              这一页的结构和交互骨架已经落下，但真实数据接入需要你先在
              <span className="mx-1 font-medium">admin-frontend</span>
              里运行
              <span className="mx-1 font-medium">npm run generate:api</span>
              ，生成积分中心相关的客户端代码。
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <CardTitle>CDK 列表</CardTitle>
              <CardDescription>支持按 CDK 码、批次号、状态和积分额度筛选。</CardDescription>
            </div>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <Input placeholder="搜索 CDK 码 / 批次号" className="h-9 lg:w-64" />
              <Select defaultValue="all">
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
              <Select defaultValue="all-credits">
                <SelectTrigger className="h-9 lg:w-36">
                  <SelectValue placeholder="额度" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all-credits">全部额度</SelectItem>
                  <SelectItem value="100">100 积分</SelectItem>
                  <SelectItem value="500">500 积分</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" disabled>
                <RefreshCw className="mr-2 h-4 w-4" />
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
                  <TableHead className="text-center">CDK码</TableHead>
                  <TableHead className="text-center">额度</TableHead>
                  <TableHead className="text-center">状态</TableHead>
                  <TableHead className="text-center">批次号</TableHead>
                  <TableHead className="text-center">使用者</TableHead>
                  <TableHead className="text-center">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockRows.map((row, index) => (
                  <TableRow key={row.id} className={index % 2 === 0 ? 'bg-background' : 'bg-muted/20'}>
                    <TableCell className="text-center font-mono">{row.code}</TableCell>
                    <TableCell className="text-center">{row.credits}</TableCell>
                    <TableCell className="text-center">{statusBadge(row.status)}</TableCell>
                    <TableCell className="text-center">{row.batchNo}</TableCell>
                    <TableCell className="text-center">{row.user}</TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-2">
                        <Button variant="ghost" size="icon-sm" disabled title="复制CDK">
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon-sm" disabled title="作废">
                          <Ban className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-dashed bg-muted/20 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="font-medium">生成结果区预留</p>
              <p className="text-sm text-muted-foreground">
                API 生成完成后，这里会展示批次号、复制全部 CDK、导出 CSV 等操作。
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" disabled>
                <Copy className="mr-2 h-4 w-4" />
                复制全部 CDK
              </Button>
              <Button variant="outline" disabled>
                <Download className="mr-2 h-4 w-4" />
                导出 CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
