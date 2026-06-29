import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Activity,
  Bot,
  LayoutGrid,
  List,
  MessageSquareCode,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import {
  checkAllManagedAgentInstances,
  checkManagedAgentInstance,
  createManagedAgentInstance,
  deleteManagedAgentInstance,
  getManagedAgentInstanceDetail,
  getManagedAgentOverview,
  listManagedAgentInstances,
  updateManagedAgentInstance,
  updateManagedAgentInstanceEnabled,
} from "./agent-management/agent-api"
import type {
  AgentEnabledFilter,
  AgentHealthStatus,
  AgentInstanceCheckResult,
  AgentInstanceFormValues,
  AgentInstanceRecord,
  AgentInstanceViewMode,
} from "./agent-management/agent-types"
import { EMPTY_AGENT_FORM, EMPTY_AGENT_OVERVIEW } from "./agent-management/agent-types"

const HEALTH_FILTER_OPTIONS: Array<{ label: string; value: AgentHealthStatus | "ALL" }> = [
  { label: "全部状态", value: "ALL" },
  { label: "在线", value: "ONLINE" },
  { label: "离线", value: "OFFLINE" },
  { label: "错误", value: "ERROR" },
  { label: "未检测", value: "UNKNOWN" },
]

const ENABLED_FILTER_OPTIONS: Array<{ label: string; value: AgentEnabledFilter }> = [
  { label: "全部实例", value: "ALL" },
  { label: "已启用", value: "ENABLED" },
  { label: "已停用", value: "DISABLED" },
]

function formatDateTime(value?: string) {
  if (!value) {
    return "未检测"
  }
  const timestamp = Date.parse(value)
  if (Number.isNaN(timestamp)) {
    return value
  }
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    month: "numeric",
    day: "numeric",
  }).format(timestamp)
}

function healthBadge(instance: Pick<AgentInstanceRecord, "enabled" | "healthStatus">) {
  switch (instance.healthStatus) {
    case "ONLINE":
      return <Badge className="bg-emerald-500 text-white">在线</Badge>
    case "OFFLINE":
      return <Badge variant="destructive">离线</Badge>
    case "ERROR":
      return <Badge variant="destructive">错误</Badge>
    default:
      return <Badge variant="outline">未检测</Badge>
  }
}

function enabledModelName(instance: AgentInstanceRecord) {
  return instance.modelName || instance.defaultModel || ""
}

export default function AgentManagementPage() {
  const { toast } = useToast()
  const navigate = useNavigate()
  const [overview, setOverview] = useState(EMPTY_AGENT_OVERVIEW)
  const [instances, setInstances] = useState<AgentInstanceRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [viewMode, setViewMode] = useState<AgentInstanceViewMode>("list")
  const [keyword, setKeyword] = useState("")
  const [healthFilter, setHealthFilter] = useState<AgentHealthStatus | "ALL">("ALL")
  const [enabledFilter, setEnabledFilter] = useState<AgentEnabledFilter>("ALL")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AgentInstanceRecord | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingMask, setEditingMask] = useState("")
  const [formValues, setFormValues] = useState<AgentInstanceFormValues>(EMPTY_AGENT_FORM)
  const [saving, setSaving] = useState(false)
  const [checkingAll, setCheckingAll] = useState(false)
  const [checkingIds, setCheckingIds] = useState<number[]>([])

  const filteredParams = useMemo(() => ({
    enabled:
      enabledFilter === "ALL"
        ? undefined
        : enabledFilter === "ENABLED",
    healthStatus: healthFilter === "ALL" ? undefined : healthFilter,
    keyword: keyword.trim() || undefined,
  }), [enabledFilter, healthFilter, keyword])

  const loadPageData = useCallback(async () => {
    setLoading(true)
    try {
      const [nextOverview, nextInstances] = await Promise.all([
        getManagedAgentOverview(),
        listManagedAgentInstances(filteredParams),
      ])
      setOverview(nextOverview)
      setInstances(nextInstances)
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "加载 Agent 管理页失败",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [filteredParams, toast])

  useEffect(() => {
    void loadPageData()
  }, [loadPageData])

  function updateForm<K extends keyof AgentInstanceFormValues>(key: K, value: AgentInstanceFormValues[K]) {
    setFormValues((current) => ({
      ...current,
      [key]: value,
    }))
  }

  function openCreateDialog() {
    setEditingId(null)
    setEditingMask("")
    setFormValues(EMPTY_AGENT_FORM)
    setDialogOpen(true)
  }

  async function openEditDialog(id: number) {
    setSaving(true)
    try {
      const detail = await getManagedAgentInstanceDetail(id)
      setEditingId(id)
      setEditingMask(detail.apiKeyMask || "")
      setFormValues({
        apiKey: "",
        baseUrl: detail.baseUrl,
        code: detail.code,
        workspacePath: (detail as any).workspacePath || "",
        systemPrompt: detail.systemPrompt || "",
        inputCreditPer1kTokens: detail.inputCreditPer1kTokens ?? 0,
        outputCreditPer1kTokens: detail.outputCreditPer1kTokens ?? 0,
        cacheReadCreditPer1kTokens: detail.cacheReadCreditPer1kTokens ?? 0,
        cacheWriteCreditPer1kTokens: detail.cacheWriteCreditPer1kTokens ?? 0,
        description: detail.description || "",
        enabled: detail.enabled,
        webEnabled: detail.webEnabled,
        webDefault: detail.webDefault,
        name: detail.name,
        sortOrder: detail.sortOrder,
      })
      setDialogOpen(true)
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "加载实例详情失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleSave() {
    if (!formValues.name.trim()) {
      toast({ title: "请填写实例名称", variant: "destructive" })
      return
    }
    if (!formValues.code.trim()) {
      toast({ title: "请填写实例编码", variant: "destructive" })
      return
    }
    if (!formValues.baseUrl.trim()) {
      toast({ title: "请填写 Hermes API 地址", variant: "destructive" })
      return
    }
    if (!editingId && !formValues.apiKey.trim()) {
      toast({ title: "新增实例时必须填写 API Key", variant: "destructive" })
      return
    }

    setSaving(true)
    try {
      if (editingId) {
        await updateManagedAgentInstance(editingId, formValues)
        toast({ title: "Agent 实例更新成功" })
      } else {
        await createManagedAgentInstance(formValues)
        toast({ title: "Agent 实例创建成功" })
      }
      setDialogOpen(false)
      await loadPageData()
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: editingId ? "更新实例失败" : "创建实例失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return
    }
    setSaving(true)
    try {
      await deleteManagedAgentInstance(deleteTarget.id)
      toast({ title: "Agent 实例已删除" })
      setDeleteTarget(null)
      await loadPageData()
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "删除实例失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleEnabled(instance: AgentInstanceRecord, nextEnabled: boolean) {
    try {
      await updateManagedAgentInstanceEnabled(instance.id, nextEnabled)
      toast({ title: nextEnabled ? "实例已启用" : "实例已停用" })
      await loadPageData()
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "更新启用状态失败",
        variant: "destructive",
      })
    }
  }

  async function handleCheckInstance(id: number) {
    setCheckingIds((current) => [...current, id])
    try {
      const result = await checkManagedAgentInstance(id)
      setInstances((current) => current.map((instance) => (
        instance.id === id
          ? {
              ...instance,
              healthStatus: result.healthStatus,
              lastHealthCheckedAt: result.checkedAt,
              lastHealthLatencyMs: result.latencyMs,
              lastHealthMessage: result.message,
            }
          : instance
      )))
      setOverview(await getManagedAgentOverview())
      toast({ title: `${result.name} 检测完成` })
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "健康检测失败",
        variant: "destructive",
      })
    } finally {
      setCheckingIds((current) => current.filter((item) => item !== id))
    }
  }

  async function handleCheckAll() {
    setCheckingAll(true)
    try {
      const results = await checkAllManagedAgentInstances()
      const resultMap = new Map<number, AgentInstanceCheckResult>(
        results.map((result) => [result.id, result]),
      )
      setInstances((current) => current.map((instance) => {
        const result = resultMap.get(instance.id)
        if (!result) {
          return instance
        }
        return {
          ...instance,
          healthStatus: result.healthStatus,
          lastHealthCheckedAt: result.checkedAt,
          lastHealthLatencyMs: result.latencyMs,
          lastHealthMessage: result.message,
        }
      }))
      setOverview(await getManagedAgentOverview())
      toast({ title: `已刷新 ${results.length} 个实例的健康状态` })
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "批量检测失败",
        variant: "destructive",
      })
    } finally {
      setCheckingAll(false)
    }
  }

  function goToDebug(instanceId: number) {
    navigate(`/agent/agent-debug?instanceId=${instanceId}`)
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Agent管理</h1>
          <p className="mt-1 text-muted-foreground">
            统一维护 Hermes Agent 实例，并为调试台提供可选择的运行目标。
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button disabled={checkingAll} onClick={handleCheckAll} variant="outline">
            <RefreshCw className={`mr-2 h-4 w-4 ${checkingAll ? "animate-spin" : ""}`} />
            刷新健康状态
          </Button>
          <Button onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" />
            新增 Agent
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Agent总数</CardDescription>
            <CardTitle className="text-3xl">{overview.totalCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">已登记的 Hermes 实例总量</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>健康Agent数</CardDescription>
            <CardTitle className="text-3xl text-emerald-600">{overview.healthyCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">已启用且最近检测在线的实例</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>异常Agent数</CardDescription>
            <CardTitle className="text-3xl text-rose-600">{overview.abnormalCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">最近检测为离线或错误的实例</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>今日会话数</CardDescription>
            <CardTitle className="text-3xl">{overview.todayConversationCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            今日消息数 {overview.todayMessageCount}，平均延迟 {overview.averageLatencyMs}ms
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>实例列表</CardTitle>
              <CardDescription>支持关键词、健康状态和启用状态筛选</CardDescription>
            </div>
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative min-w-72">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="搜索名称、编码或 Base URL"
                  value={keyword}
                />
              </div>
              <Select onValueChange={(value) => setHealthFilter(value as AgentHealthStatus | "ALL")} value={healthFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="健康状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {HEALTH_FILTER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select onValueChange={(value) => setEnabledFilter(value as AgentEnabledFilter)} value={enabledFilter}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="启用状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {ENABLED_FILTER_OPTIONS.map((option) => (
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
        <CardContent>
          <Tabs onValueChange={(value) => setViewMode(value as AgentInstanceViewMode)} value={viewMode}>
            <div className="mb-4 flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                共 {instances.length} 个实例
                {loading ? "，正在加载..." : ""}
              </div>
              <TabsList>
                <TabsTrigger value="list">
                  <List className="mr-2 h-4 w-4" />
                  列表
                </TabsTrigger>
                <TabsTrigger value="grid">
                  <LayoutGrid className="mr-2 h-4 w-4" />
                  卡片
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="list">
              <div className="overflow-x-auto rounded-lg border">
                <Table className="min-w-[680px] table-fixed">
                  <colgroup>
                    <col />
                    <col className="w-[20rem]" />
                    <col className="w-[12rem]" />
                    <col className="w-[12rem]" />
                  </colgroup>
                  <TableHeader>
                    <TableRow>
                      <TableHead>实例与连接</TableHead>
                      <TableHead>运行状态</TableHead>
                      <TableHead>今日与检测</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {instances.length === 0 ? (
                      <TableRow>
                        <TableCell className="py-12 text-center text-muted-foreground" colSpan={4}>
                          {loading ? "正在加载实例..." : "当前没有符合条件的 Agent 实例"}
                        </TableCell>
                      </TableRow>
                    ) : instances.map((instance) => (
                      <TableRow key={instance.id}>
                        <TableCell className="min-w-0">
                          <div className="flex min-w-0 flex-col gap-1.5">
                            <span className="truncate font-medium" title={instance.name}>{instance.name}</span>
                            <span className="truncate font-mono text-xs text-muted-foreground" title={instance.code}>{instance.code}</span>
                            <span className="truncate font-mono text-xs" title={instance.baseUrl}>{instance.baseUrl}</span>
                          </div>
                        </TableCell>
                        <TableCell className="min-w-0">
                          <div className="flex min-w-0 flex-col gap-2">
                            <div className="flex items-center gap-2">
                              {healthBadge(instance)}
                              {instance.webEnabled ? (
                                <Badge variant={instance.webDefault ? "default" : "outline"}>
                                  {instance.webDefault ? "前台默认" : "前台可用"}
                                </Badge>
                              ) : null}
                              <Switch
                                checked={instance.enabled}
                                onCheckedChange={(checked) => void handleToggleEnabled(instance, checked)}
                              />
                            </div>
                            <span className="truncate text-sm text-muted-foreground" title={enabledModelName(instance) || undefined}>
                              启用模型：{enabledModelName(instance) || "未设置"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="min-w-0">
                          <div className="flex min-w-0 flex-col gap-1 text-sm">
                            <span>{instance.todayConversationCount} 个会话</span>
                            <span className="text-muted-foreground">{instance.todayMessageCount} 条消息</span>
                            <span className="truncate" title={formatDateTime(instance.lastHealthCheckedAt)}>
                              {formatDateTime(instance.lastHealthCheckedAt)}
                            </span>
                            <span className="text-muted-foreground">
                              {instance.lastHealthLatencyMs != null ? `${instance.lastHealthLatencyMs}ms` : "无延迟数据"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="min-w-0">
                          <div className="flex justify-end gap-2">
                            <Button
                              aria-label={`调试 ${instance.name}`}
                              onClick={() => goToDebug(instance.id)}
                              size="icon"
                              title="调试"
                              variant="outline"
                            >
                              <MessageSquareCode className="h-4 w-4" />
                            </Button>
                            <Button
                              aria-label={`检测 ${instance.name}`}
                              disabled={checkingIds.includes(instance.id)}
                              onClick={() => void handleCheckInstance(instance.id)}
                              size="icon"
                              title="检测"
                              variant="outline"
                            >
                              <Activity className={`h-4 w-4 ${checkingIds.includes(instance.id) ? "animate-spin" : ""}`} />
                            </Button>
                            <Button aria-label={`编辑 ${instance.name}`} onClick={() => void openEditDialog(instance.id)} size="icon" title="编辑" variant="ghost">
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button aria-label={`删除 ${instance.name}`} onClick={() => setDeleteTarget(instance)} size="icon" title="删除" variant="ghost">
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="grid">
              {instances.length === 0 ? (
                <div className="rounded-lg border border-dashed py-16 text-center text-muted-foreground">
                  {loading ? "正在加载实例..." : "当前没有符合条件的 Agent 实例"}
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {instances.map((instance) => (
                    <Card key={instance.id}>
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <CardTitle className="flex items-center gap-2">
                              <Bot className="h-4 w-4" />
                              {instance.name}
                            </CardTitle>
                            <CardDescription className="font-mono text-xs">{instance.code}</CardDescription>
                          </div>
                          {healthBadge(instance)}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2 text-sm">
                          <div
                            className="truncate font-mono text-xs text-muted-foreground"
                            title={instance.baseUrl}
                          >
                            {instance.baseUrl}
                          </div>
                          <div className="truncate" title={enabledModelName(instance) || undefined}>
                            启用模型：{enabledModelName(instance) || "未设置"}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {instance.webEnabled ? (
                              <Badge variant={instance.webDefault ? "default" : "outline"}>
                                {instance.webDefault ? "前台默认" : "前台可用"}
                              </Badge>
                            ) : (
                              <Badge variant="secondary">仅后台</Badge>
                            )}
                          </div>
                          <div>今日会话：{instance.todayConversationCount} / 消息：{instance.todayMessageCount}</div>
                          <div>最近检测：{formatDateTime(instance.lastHealthCheckedAt)}</div>
                          <div className="text-muted-foreground">
                            延迟：{instance.lastHealthLatencyMs != null ? `${instance.lastHealthLatencyMs}ms` : "无延迟数据"}
                          </div>
                        </div>

                        <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                          <div className="flex items-center gap-2 text-sm">
                            {instance.enabled ? <Power className="h-4 w-4 text-emerald-600" /> : <PowerOff className="h-4 w-4 text-muted-foreground" />}
                            {instance.enabled ? "已启用" : "已停用"}
                          </div>
                          <Switch
                            checked={instance.enabled}
                            onCheckedChange={(checked) => void handleToggleEnabled(instance, checked)}
                          />
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button onClick={() => goToDebug(instance.id)} size="sm">
                            <MessageSquareCode className="mr-2 h-4 w-4" />
                            去调试
                          </Button>
                          <Button
                            disabled={checkingIds.includes(instance.id)}
                            onClick={() => void handleCheckInstance(instance.id)}
                            size="sm"
                            variant="outline"
                          >
                            <RefreshCw className={`mr-2 h-4 w-4 ${checkingIds.includes(instance.id) ? "animate-spin" : ""}`} />
                            检测
                          </Button>
                          <Button onClick={() => void openEditDialog(instance.id)} size="sm" variant="outline">
                            <Pencil className="mr-2 h-4 w-4" />
                            编辑
                          </Button>
                          <Button onClick={() => setDeleteTarget(instance)} size="sm" variant="outline">
                            <Trash2 className="mr-2 h-4 w-4 text-destructive" />
                            删除
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog onOpenChange={setDialogOpen} open={dialogOpen}>
        <DialogContent className="flex max-h-[88vh] flex-col gap-3 p-5 sm:max-w-3xl lg:max-w-4xl">
          <DialogHeader className="shrink-0 gap-1 pr-6">
            <DialogTitle className="text-base">{editingId ? "编辑 Agent 实例" : "新增 Agent 实例"}</DialogTitle>
            <DialogDescription className="text-xs">
              {editingId
                ? "编辑时 API Key 可留空，表示继续使用当前密钥。"
                : "登记 Hermes Agent 实例后，调试台即可直接选择使用。"}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] md:grid-cols-2 [&::-webkit-scrollbar]:hidden">
            <div className="grid gap-1.5">
              <Label className="text-xs" htmlFor="agent-name">实例名称</Label>
              <Input className="h-8" id="agent-name" onChange={(event) => updateForm("name", event.target.value)} value={formValues.name} />
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs" htmlFor="agent-code">实例编码</Label>
              <Input className="h-8" id="agent-code" onChange={(event) => updateForm("code", event.target.value)} value={formValues.code} />
            </div>
            <div className="grid gap-1.5 md:col-span-2">
              <Label className="text-xs" htmlFor="agent-base-url">Hermes API 地址</Label>
              <Input
                className="h-8"
                id="agent-base-url"
                onChange={(event) => updateForm("baseUrl", event.target.value)}
                placeholder="https://hermes.example.com"
                value={formValues.baseUrl}
              />
            </div>
            <div className="grid gap-1.5 md:col-span-2">
              <Label className="text-xs" htmlFor="agent-workspace-path">默认父工作路径</Label>
              <Input
                className="h-8"
                id="agent-workspace-path"
                onChange={(event) => updateForm("workspacePath", event.target.value)}
                placeholder="/opt/workspace"
                value={formValues.workspacePath}
              />
              <p className="text-[11px] leading-4 text-muted-foreground">
                会话会在该目录下创建独立工作路径，留空时使用 /opt/workspace。
              </p>
            </div>
            <div className="grid gap-1.5 md:col-span-2">
              <Label className="text-xs" htmlFor="agent-api-key">API Key</Label>
              <Input
                className="h-8"
                id="agent-api-key"
                onChange={(event) => updateForm("apiKey", event.target.value)}
                placeholder={editingId ? "留空则不修改当前 API Key" : "请输入 API Key"}
                type="password"
                value={formValues.apiKey}
              />
              {editingMask ? (
                <p className="text-[11px] leading-4 text-muted-foreground">当前脱敏值：{editingMask}</p>
              ) : null}
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs" htmlFor="agent-sort-order">排序值</Label>
              <Input
                className="h-8"
                id="agent-sort-order"
                onChange={(event) => updateForm("sortOrder", Number(event.target.value) || 0)}
                type="number"
                value={String(formValues.sortOrder)}
              />
            </div>
            <div className="grid gap-1.5 md:col-span-2">
              <Label className="text-xs">积分费率 / 1k token</Label>
              <div className="grid gap-2 sm:grid-cols-4">
                <div className="grid gap-1">
                  <Label className="text-[11px] text-muted-foreground" htmlFor="agent-input-credit-rate">输入</Label>
                  <Input
                    className="h-8"
                    id="agent-input-credit-rate"
                    min={0}
                    onChange={(event) => updateForm("inputCreditPer1kTokens", Number(event.target.value) || 0)}
                    step="0.000001"
                    type="number"
                    value={String(formValues.inputCreditPer1kTokens)}
                  />
                </div>
                <div className="grid gap-1">
                  <Label className="text-[11px] text-muted-foreground" htmlFor="agent-output-credit-rate">输出</Label>
                  <Input
                    className="h-8"
                    id="agent-output-credit-rate"
                    min={0}
                    onChange={(event) => updateForm("outputCreditPer1kTokens", Number(event.target.value) || 0)}
                    step="0.000001"
                    type="number"
                    value={String(formValues.outputCreditPer1kTokens)}
                  />
                </div>
                <div className="grid gap-1">
                  <Label className="text-[11px] text-muted-foreground" htmlFor="agent-cache-read-credit-rate">缓存输入</Label>
                  <Input
                    className="h-8"
                    id="agent-cache-read-credit-rate"
                    min={0}
                    onChange={(event) => updateForm("cacheReadCreditPer1kTokens", Number(event.target.value) || 0)}
                    step="0.000001"
                    type="number"
                    value={String(formValues.cacheReadCreditPer1kTokens)}
                  />
                </div>
                <div className="grid gap-1">
                  <Label className="text-[11px] text-muted-foreground" htmlFor="agent-cache-write-credit-rate">缓存输出</Label>
                  <Input
                    className="h-8"
                    id="agent-cache-write-credit-rate"
                    min={0}
                    onChange={(event) => updateForm("cacheWriteCreditPer1kTokens", Number(event.target.value) || 0)}
                    step="0.000001"
                    type="number"
                    value={String(formValues.cacheWriteCreditPer1kTokens)}
                  />
                </div>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs">前台工作台</Label>
              <div className="flex h-8 items-center gap-4 rounded-md border px-3">
                <label className="flex items-center gap-2 text-xs">
                  <Switch
                    checked={formValues.webEnabled}
                    onCheckedChange={(checked) => updateForm("webEnabled", checked)}
                  />
                  可用
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <Switch
                    checked={formValues.webDefault}
                    onCheckedChange={(checked) => {
                      updateForm("webDefault", checked)
                      if (checked) {
                        updateForm("webEnabled", true)
                      }
                    }}
                  />
                  默认
                </label>
              </div>
            </div>
            <div className="grid gap-1.5 md:col-span-2">
              <Label className="text-xs" htmlFor="agent-system-prompt">系统提示词模板</Label>
              <Textarea
                className="min-h-24"
                id="agent-system-prompt"
                onChange={(event) => updateForm("systemPrompt", event.target.value)}
                placeholder="例如：你正在为 {username} 工作，当前工作路径是 {workspacePath}"
                rows={4}
                value={formValues.systemPrompt}
              />
              <p className="text-[11px] leading-4 text-muted-foreground">
                可使用占位符，后端会在会话创建时填充为当前用户和当前会话上下文。
              </p>
            </div>
            <div className="grid gap-1.5 md:col-span-2">
              <Label className="text-xs" htmlFor="agent-description">描述</Label>
              <Textarea
                className="min-h-20"
                id="agent-description"
                onChange={(event) => updateForm("description", event.target.value)}
                placeholder="可填写实例用途、部署位置或特别说明"
                rows={3}
                value={formValues.description}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3 py-2 md:col-span-2">
              <div className="flex flex-col gap-0.5">
                <div className="text-sm font-medium">启用状态</div>
                <div className="text-xs text-muted-foreground">停用后，调试台将不再允许选择该实例</div>
              </div>
              <Switch
                checked={formValues.enabled}
                onCheckedChange={(checked) => updateForm("enabled", checked)}
              />
            </div>
          </div>

          <DialogFooter className="shrink-0 pt-2">
            <Button onClick={() => setDialogOpen(false)} variant="outline">取消</Button>
            <Button disabled={saving} onClick={handleSave}>
              {saving ? "提交中..." : editingId ? "保存修改" : "创建实例"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog onOpenChange={(open) => !open && setDeleteTarget(null)} open={deleteTarget != null}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>删除 Agent 实例</DialogTitle>
            <DialogDescription>
              删除后不会清空历史消息记录，但该实例将无法继续被调试台选择。
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <div className="flex items-center gap-2 font-medium">
              <ShieldAlert className="h-4 w-4" />
              即将删除：{deleteTarget?.name}
            </div>
            <div className="mt-1 text-amber-800">{deleteTarget?.baseUrl}</div>
          </div>
          <DialogFooter>
            <Button onClick={() => setDeleteTarget(null)} variant="outline">取消</Button>
            <Button disabled={saving} onClick={handleDelete} variant="destructive">
              {saving ? "删除中..." : "确认删除"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
