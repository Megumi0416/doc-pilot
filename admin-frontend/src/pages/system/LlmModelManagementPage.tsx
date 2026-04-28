import { useCallback, useEffect, useMemo, useState } from "react"
import { DatabaseZap, Layers3, RefreshCw, Search, Sparkles, Waypoints } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { listManagedLlmModelConfigs } from "./llm-management/llm-api"
import type {
  LlmModelConfigProtocolType,
  LlmModelConfigRecord,
  LlmModelConfigStatusFilter,
} from "./llm-management/llm-types"

const STATUS_FILTER_OPTIONS: Array<{ label: string; value: LlmModelConfigStatusFilter }> = [
  { label: "全部状态", value: "ALL" },
  { label: "已启用", value: "ENABLED" },
  { label: "已停用", value: "DISABLED" },
]

const PROTOCOL_FILTER_OPTIONS: Array<{ label: string; value: LlmModelConfigProtocolType | "ALL" }> = [
  { label: "全部协议", value: "ALL" },
  { label: "Chat Completions", value: "CHAT_COMPLETIONS" },
  { label: "Responses", value: "RESPONSES" },
]

type LlmOverview = {
  totalCount: number
  enabledCount: number
  providerCount: number
  discoveredCount: number
}

const EMPTY_OVERVIEW: LlmOverview = {
  discoveredCount: 0,
  enabledCount: 0,
  providerCount: 0,
  totalCount: 0,
}

function buildOverview(records: LlmModelConfigRecord[]): LlmOverview {
  return {
    discoveredCount: records.filter((record) => Boolean(record.lastDiscoveredAt)).length,
    enabledCount: records.filter((record) => record.enabled).length,
    providerCount: new Set(records.map((record) => record.provider).filter(Boolean)).size,
    totalCount: records.length,
  }
}

export default function LlmModelManagementPage() {
  const { toast } = useToast()
  const [records, setRecords] = useState<LlmModelConfigRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState("")
  const [provider, setProvider] = useState("")
  const [statusFilter, setStatusFilter] = useState<LlmModelConfigStatusFilter>("ALL")
  const [protocolFilter, setProtocolFilter] = useState<LlmModelConfigProtocolType | "ALL">("ALL")

  const filterParams = useMemo(() => ({
    enabled: statusFilter,
    keyword: keyword.trim() || undefined,
    protocolType: protocolFilter === "ALL" ? undefined : protocolFilter,
    provider: provider.trim() || undefined,
  }), [keyword, protocolFilter, provider, statusFilter])

  const overview = useMemo(() => buildOverview(records), [records])

  const loadPageData = useCallback(async () => {
    setLoading(true)
    try {
      setRecords(await listManagedLlmModelConfigs(filterParams))
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "加载模型管理页失败",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [filterParams, toast])

  useEffect(() => {
    void loadPageData()
  }, [loadPageData])

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">模型管理</h1>
          <p className="mt-1 text-muted-foreground">
            统一维护大模型配置，后续会在这里补齐列表操作、创建弹窗和连接调试。
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button disabled={loading} onClick={() => void loadPageData()} variant="outline">
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            刷新数据
          </Button>
          <Button disabled>
            <Sparkles className="mr-2 h-4 w-4" />
            新增模型
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>模型总数</CardDescription>
            <CardTitle className="text-3xl">{overview.totalCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">当前筛选条件下的模型配置总量</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>已启用模型</CardDescription>
            <CardTitle className="text-3xl text-emerald-600">{overview.enabledCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">可被后续 playground 直接选择的配置数</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>提供商数量</CardDescription>
            <CardTitle className="text-3xl">{overview.providerCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">覆盖到的提供商种类数量</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>已发现模型</CardDescription>
            <CardTitle className="text-3xl text-sky-600">{overview.discoveredCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">已有最近模型发现时间记录的配置数</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>筛选与预览</CardTitle>
              <CardDescription>先把模型配置中心的数据加载、概览和筛选链路打通</CardDescription>
            </div>
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative min-w-72">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="搜索展示名称、模型名、提供商或 Base URL"
                  value={keyword}
                />
              </div>
              <Input
                className="w-40"
                onChange={(event) => setProvider(event.target.value)}
                placeholder="筛选提供商"
                value={provider}
              />
              <Select
                onValueChange={(value) => setProtocolFilter(value as LlmModelConfigProtocolType | "ALL")}
                value={protocolFilter}
              >
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="协议类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PROTOCOL_FILTER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select
                onValueChange={(value) => setStatusFilter(value as LlmModelConfigStatusFilter)}
                value={statusFilter}
              >
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="启用状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {STATUS_FILTER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border bg-muted/20 p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-sky-100 p-2 text-sky-700">
                <DatabaseZap className="h-4 w-4" />
              </div>
              <div>
                <div className="font-medium">当前结果集</div>
                <div className="text-sm text-muted-foreground">
                  {loading ? "正在加载模型配置..." : `已加载 ${records.length} 条配置`}
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-xl border bg-muted/20 p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-100 p-2 text-amber-700">
                <Layers3 className="h-4 w-4" />
              </div>
              <div>
                <div className="font-medium">下一步列表区</div>
                <div className="text-sm text-muted-foreground">
                  下一步会把表格、启停按钮和删除动作接进来
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-xl border bg-muted/20 p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                <Waypoints className="h-4 w-4" />
              </div>
              <div>
                <div className="font-medium">下一步弹窗区</div>
                <div className="text-sm text-muted-foreground">
                  新增/编辑表单、模型发现和连接检测会紧接着补上
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
