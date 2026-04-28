import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  BadgeCheck,
  DatabaseZap,
  Pencil,
  PlugZap,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Waypoints,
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
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import {
  checkManagedLlmConnection,
  createManagedLlmModelConfig,
  deleteManagedLlmModelConfig,
  discoverManagedLlmModels,
  getManagedLlmModelConfigDetail,
  listManagedLlmModelConfigs,
  updateManagedLlmModelConfig,
  updateManagedLlmModelConfigEnabled,
} from "./llm-management/llm-api"
import type {
  LlmConnectionCheckResult,
  LlmModelConfigDetail,
  LlmModelConfigFormValues,
  LlmModelConfigProtocolType,
  LlmModelConfigRecord,
  LlmModelConfigStatusFilter,
  LlmModelOption,
} from "./llm-management/llm-types"
import { EMPTY_LLM_MODEL_FORM } from "./llm-management/llm-types"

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

const PROTOCOL_OPTIONS: Array<{ label: string; value: LlmModelConfigProtocolType }> = [
  { label: "Chat Completions", value: "CHAT_COMPLETIONS" },
  { label: "Responses", value: "RESPONSES" },
]

type LlmOverview = {
  totalCount: number
  enabledCount: number
  providerCount: number
  discoveredCount: number
}

function formatDateTime(value?: string) {
  if (!value) {
    return "未记录"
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

function buildOverview(records: LlmModelConfigRecord[]): LlmOverview {
  return {
    discoveredCount: records.filter((record) => Boolean(record.lastDiscoveredAt)).length,
    enabledCount: records.filter((record) => record.enabled).length,
    providerCount: new Set(records.map((record) => record.provider).filter(Boolean)).size,
    totalCount: records.length,
  }
}

function protocolBadge(value: LlmModelConfigProtocolType) {
  return value === "RESPONSES"
    ? <Badge className="bg-sky-600 text-white">Responses</Badge>
    : <Badge variant="secondary">Chat</Badge>
}

function enabledBadge(enabled: boolean) {
  return enabled
    ? <Badge className="bg-emerald-500 text-white">已启用</Badge>
    : <Badge variant="outline">已停用</Badge>
}

function parseStoredModelOptions(rawValue?: string): LlmModelOption[] {
  if (!rawValue) {
    return []
  }

  try {
    const parsed = JSON.parse(rawValue)
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed
      .map((item) => {
        if (!item || typeof item !== "object") {
          return null
        }
        const id = typeof item.id === "string" ? item.id : ""
        const label = typeof item.label === "string" ? item.label : id
        return id ? { id, label } : null
      })
      .filter((item): item is LlmModelOption => item != null)
  } catch {
    return []
  }
}

export default function LlmModelManagementPage() {
  const { toast } = useToast()
  const navigate = useNavigate()
  const [records, setRecords] = useState<LlmModelConfigRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState("")
  const [provider, setProvider] = useState("")
  const [statusFilter, setStatusFilter] = useState<LlmModelConfigStatusFilter>("ALL")
  const [protocolFilter, setProtocolFilter] = useState<LlmModelConfigProtocolType | "ALL">("ALL")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<LlmModelConfigRecord | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingMask, setEditingMask] = useState("")
  const [formValues, setFormValues] = useState<LlmModelConfigFormValues>(EMPTY_LLM_MODEL_FORM)
  const [saving, setSaving] = useState(false)
  const [togglingIds, setTogglingIds] = useState<number[]>([])
  const [discoveredModels, setDiscoveredModels] = useState<LlmModelOption[]>([])
  const [discovering, setDiscovering] = useState(false)
  const [discoverError, setDiscoverError] = useState("")
  const [checkingConnection, setCheckingConnection] = useState(false)
  const [checkResult, setCheckResult] = useState<LlmConnectionCheckResult | null>(null)

  const filterParams = useMemo(() => ({
    enabled: statusFilter,
    keyword: keyword.trim() || undefined,
    protocolType: protocolFilter === "ALL" ? undefined : protocolFilter,
    provider: provider.trim() || undefined,
  }), [keyword, protocolFilter, provider, statusFilter])

  const overview = useMemo(() => buildOverview(records), [records])
  const providerOptions = useMemo(
    () => Array.from(new Set(records.map((record) => record.provider).filter(Boolean))).sort(),
    [records],
  )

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

  function resetDialogState(nextForm = EMPTY_LLM_MODEL_FORM) {
    setFormValues(nextForm)
    setEditingId(null)
    setEditingMask("")
    setDiscoveredModels([])
    setDiscoverError("")
    setCheckResult(null)
  }

  function updateForm<K extends keyof LlmModelConfigFormValues>(
    key: K,
    value: LlmModelConfigFormValues[K],
  ) {
    setFormValues((current) => ({
      ...current,
      [key]: value,
    }))
  }

  function openCreateDialog() {
    resetDialogState()
    setDialogOpen(true)
  }

  async function openEditDialog(id: number) {
    setSaving(true)
    try {
      const detail: LlmModelConfigDetail = await getManagedLlmModelConfigDetail(id)
      setEditingId(id)
      setEditingMask(detail.apiKeyMask || "")
      setDiscoveredModels(parseStoredModelOptions(detail.lastModelsJson))
      setDiscoverError("")
      setCheckResult(null)
      setFormValues({
        apiKey: "",
        baseUrl: detail.baseUrl,
        displayName: detail.displayName,
        enabled: detail.enabled,
        inputPointsPer1kToken: detail.inputPointsPer1kToken,
        modelName: detail.modelName,
        outputPointsPer1kToken: detail.outputPointsPer1kToken,
        protocolType: detail.protocolType,
        provider: detail.provider,
        remark: detail.remark || "",
        sortOrder: detail.sortOrder,
      })
      setDialogOpen(true)
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "加载模型配置详情失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleDiscoverModels() {
    if (!formValues.baseUrl.trim()) {
      toast({ title: "请先填写 API 地址", variant: "destructive" })
      return
    }

    setDiscovering(true)
    setDiscoverError("")
    try {
      const options = await discoverManagedLlmModels({
        apiKey: formValues.apiKey,
        baseUrl: formValues.baseUrl,
        protocolType: formValues.protocolType,
      })
      setDiscoveredModels(options)
      if (options[0] && !formValues.modelName.trim()) {
        updateForm("modelName", options[0].id)
      }
      toast({
        title: options.length > 0 ? `已发现 ${options.length} 个模型` : "连接成功，但未返回模型列表",
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : "模型发现失败"
      setDiscoveredModels([])
      setDiscoverError(message)
      toast({
        description: message,
        title: "获取模型列表失败",
        variant: "destructive",
      })
    } finally {
      setDiscovering(false)
    }
  }

  async function handleCheckConnection() {
    if (!formValues.baseUrl.trim()) {
      toast({ title: "请先填写 API 地址", variant: "destructive" })
      return
    }

    setCheckingConnection(true)
    try {
      const result = await checkManagedLlmConnection({
        apiKey: formValues.apiKey,
        baseUrl: formValues.baseUrl,
        protocolType: formValues.protocolType,
      })
      setCheckResult(result)
      toast({
        description: result.detail,
        title: result.online ? "连接检测成功" : "连接检测失败",
        variant: result.online ? "default" : "destructive",
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : "连接检测失败"
      setCheckResult({
        detail: message,
        online: false,
      })
      toast({
        description: message,
        title: "连接检测失败",
        variant: "destructive",
      })
    } finally {
      setCheckingConnection(false)
    }
  }

  async function handleSave() {
    if (!formValues.displayName.trim()) {
      toast({ title: "请填写展示名称", variant: "destructive" })
      return
    }
    if (!formValues.provider.trim()) {
      toast({ title: "请填写提供商", variant: "destructive" })
      return
    }
    if (!formValues.baseUrl.trim()) {
      toast({ title: "请填写 API 地址", variant: "destructive" })
      return
    }
    if (!formValues.modelName.trim()) {
      toast({ title: "请填写模型名称", variant: "destructive" })
      return
    }
    if (!editingId && !formValues.apiKey.trim()) {
      toast({ title: "新增模型时必须填写 API Key", variant: "destructive" })
      return
    }

    setSaving(true)
    try {
      if (editingId) {
        await updateManagedLlmModelConfig(editingId, formValues)
        toast({ title: "模型配置更新成功" })
      } else {
        await createManagedLlmModelConfig(formValues)
        toast({ title: "模型配置创建成功" })
      }
      setDialogOpen(false)
      resetDialogState()
      await loadPageData()
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: editingId ? "更新模型配置失败" : "创建模型配置失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleEnabled(record: LlmModelConfigRecord, nextEnabled: boolean) {
    setTogglingIds((current) => [...current, record.id])
    try {
      await updateManagedLlmModelConfigEnabled(record.id, nextEnabled)
      toast({ title: nextEnabled ? "模型已启用" : "模型已停用" })
      await loadPageData()
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "更新启用状态失败",
        variant: "destructive",
      })
    } finally {
      setTogglingIds((current) => current.filter((item) => item !== record.id))
    }
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return
    }
    setSaving(true)
    try {
      await deleteManagedLlmModelConfig(deleteTarget.id)
      toast({ title: "模型配置已删除" })
      setDeleteTarget(null)
      await loadPageData()
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "删除模型配置失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">模型管理</h1>
          <p className="mt-1 text-muted-foreground">
            统一维护大模型配置，为后续 playground 和模型选择流程提供稳定的管理中心。
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => navigate("/llm/playground")} variant="outline">
            <PlugZap className="mr-2 h-4 w-4" />
            打开 Playground
          </Button>
          <Button disabled={loading} onClick={() => void loadPageData()} variant="outline">
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            刷新数据
          </Button>
          <Button onClick={openCreateDialog}>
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
          <CardContent className="text-sm text-muted-foreground">当前筛选结果下的模型配置总量</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>已启用模型</CardDescription>
            <CardTitle className="text-3xl text-emerald-600">{overview.enabledCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">后续可被 playground 直接选择的配置数</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>提供商数量</CardDescription>
            <CardTitle className="text-3xl">{overview.providerCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">当前已覆盖到的提供商种类数</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>已发现模型</CardDescription>
            <CardTitle className="text-3xl text-sky-600">{overview.discoveredCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">已有最近发现记录的模型配置数量</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>模型列表</CardTitle>
              <CardDescription>支持按关键词、提供商、协议类型和启用状态筛选</CardDescription>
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
                list="llm-provider-options"
                onChange={(event) => setProvider(event.target.value)}
                placeholder="筛选提供商"
                value={provider}
              />
              <datalist id="llm-provider-options">
                {providerOptions.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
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
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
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
                  <PlugZap className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-medium">连接调试</div>
                  <div className="text-sm text-muted-foreground">
                    弹窗内已经支持模型发现与连接检测，不再需要手工拼请求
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
                  <div className="font-medium">后续衔接</div>
                  <div className="text-sm text-muted-foreground">
                    这批配置后面会直接进入 playground 的模型选择区
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>模型</TableHead>
                  <TableHead>提供商</TableHead>
                  <TableHead>协议</TableHead>
                  <TableHead>Base URL</TableHead>
                  <TableHead>计费</TableHead>
                  <TableHead>最近发现</TableHead>
                  <TableHead>启用</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.length === 0 ? (
                  <TableRow>
                    <TableCell className="py-12 text-center text-muted-foreground" colSpan={8}>
                      {loading ? "正在加载模型配置..." : "当前没有符合条件的模型配置"}
                    </TableCell>
                  </TableRow>
                ) : records.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">{record.displayName}</span>
                        <span className="font-mono text-xs text-muted-foreground">{record.modelName}</span>
                      </div>
                    </TableCell>
                    <TableCell>{record.provider}</TableCell>
                    <TableCell>{protocolBadge(record.protocolType)}</TableCell>
                    <TableCell className="max-w-72 truncate font-mono text-xs">{record.baseUrl}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 text-sm">
                        <span>输入 {record.inputPointsPer1kToken}/1k</span>
                        <span className="text-muted-foreground">输出 {record.outputPointsPer1kToken}/1k</span>
                      </div>
                    </TableCell>
                    <TableCell>{formatDateTime(record.lastDiscoveredAt)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {enabledBadge(record.enabled)}
                        <Switch
                          checked={record.enabled}
                          disabled={togglingIds.includes(record.id)}
                          onCheckedChange={(checked) => void handleToggleEnabled(record, checked)}
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button onClick={() => void openEditDialog(record.id)} size="icon" variant="ghost">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button onClick={() => setDeleteTarget(record)} size="icon" variant="ghost">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog onOpenChange={setDialogOpen} open={dialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "编辑模型配置" : "新增模型配置"}</DialogTitle>
            <DialogDescription>
              {editingId
                ? "编辑时 API Key 可留空，表示保存后继续使用当前密钥；但连接检测和模型发现只使用当前输入框里的值。"
                : "创建后即可进入模型列表，后续会直接供 playground 选择。"}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="llm-display-name">展示名称</Label>
              <Input
                id="llm-display-name"
                onChange={(event) => updateForm("displayName", event.target.value)}
                value={formValues.displayName}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="llm-provider">提供商</Label>
              <Input
                id="llm-provider"
                list="llm-provider-options"
                onChange={(event) => updateForm("provider", event.target.value)}
                placeholder="例如 OpenAI / OpenRouter / SiliconFlow"
                value={formValues.provider}
              />
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="llm-base-url">API 地址</Label>
              <Input
                id="llm-base-url"
                onChange={(event) => updateForm("baseUrl", event.target.value)}
                placeholder="https://api.openai.com"
                value={formValues.baseUrl}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="llm-protocol">协议类型</Label>
              <Select
                onValueChange={(value) => updateForm("protocolType", value as LlmModelConfigProtocolType)}
                value={formValues.protocolType}
              >
                <SelectTrigger id="llm-protocol">
                  <SelectValue placeholder="选择协议类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PROTOCOL_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="llm-api-key">API Key</Label>
              <Input
                id="llm-api-key"
                onChange={(event) => updateForm("apiKey", event.target.value)}
                placeholder={editingId ? "留空则不修改当前 API Key" : "请输入 API Key"}
                type="password"
                value={formValues.apiKey}
              />
              {editingMask ? (
                <p className="text-xs text-muted-foreground">当前脱敏值：{editingMask}</p>
              ) : null}
            </div>

            <div className="rounded-xl border bg-muted/20 p-4 md:col-span-2">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="font-medium">连接调试</div>
                  <div className="text-sm text-muted-foreground">
                    先检测连接，再尝试获取模型列表；拉取失败时仍然可以手动填写模型名称。
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    disabled={checkingConnection}
                    onClick={() => void handleCheckConnection()}
                    type="button"
                    variant="outline"
                  >
                    <BadgeCheck className={`mr-2 h-4 w-4 ${checkingConnection ? "animate-pulse" : ""}`} />
                    检测连接
                  </Button>
                  <Button
                    disabled={discovering}
                    onClick={() => void handleDiscoverModels()}
                    type="button"
                    variant="outline"
                  >
                    <Sparkles className={`mr-2 h-4 w-4 ${discovering ? "animate-pulse" : ""}`} />
                    获取模型列表
                  </Button>
                </div>
              </div>

              {checkResult ? (
                <div className={`mt-3 rounded-lg border px-3 py-2 text-sm ${checkResult.online ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-rose-200 bg-rose-50 text-rose-900"}`}>
                  <div className="font-medium">{checkResult.online ? "连接可用" : "连接不可用"}</div>
                  <div className="mt-1">{checkResult.detail}</div>
                  {checkResult.checkedAt ? (
                    <div className="mt-1 text-xs opacity-80">检测时间：{formatDateTime(checkResult.checkedAt)}</div>
                  ) : null}
                </div>
              ) : null}

              {discoverError ? (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  <div className="font-medium">自动发现失败</div>
                  <div className="mt-1">{discoverError}</div>
                </div>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="llm-model-select">发现到的模型</Label>
              <Select
                onValueChange={(value) => updateForm("modelName", value)}
                value={discoveredModels.some((item) => item.id === formValues.modelName) ? formValues.modelName : ""}
              >
                <SelectTrigger id="llm-model-select">
                  <SelectValue placeholder={discoveredModels.length > 0 ? "选择已发现模型" : "尚未拉取模型列表"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {discoveredModels.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="llm-model-name">模型名称</Label>
              <Input
                id="llm-model-name"
                onChange={(event) => updateForm("modelName", event.target.value)}
                placeholder="自动发现失败时可手动填写"
                value={formValues.modelName}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="llm-input-points">输入积分 / 1k token</Label>
              <Input
                id="llm-input-points"
                onChange={(event) => updateForm("inputPointsPer1kToken", Number(event.target.value) || 0)}
                type="number"
                value={String(formValues.inputPointsPer1kToken)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="llm-output-points">输出积分 / 1k token</Label>
              <Input
                id="llm-output-points"
                onChange={(event) => updateForm("outputPointsPer1kToken", Number(event.target.value) || 0)}
                type="number"
                value={String(formValues.outputPointsPer1kToken)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="llm-sort-order">排序值</Label>
              <Input
                id="llm-sort-order"
                onChange={(event) => updateForm("sortOrder", Number(event.target.value) || 0)}
                type="number"
                value={String(formValues.sortOrder)}
              />
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="llm-remark">备注</Label>
              <Textarea
                id="llm-remark"
                onChange={(event) => updateForm("remark", event.target.value)}
                placeholder="可填写用途、来源、计费说明或环境说明"
                rows={4}
                value={formValues.remark}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border px-4 py-3 md:col-span-2">
              <div className="space-y-1">
                <div className="font-medium">启用状态</div>
                <div className="text-sm text-muted-foreground">停用后，后续 playground 将不再提供该模型选择</div>
              </div>
              <Switch
                checked={formValues.enabled}
                onCheckedChange={(checked) => updateForm("enabled", checked)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              onClick={() => {
                setDialogOpen(false)
                resetDialogState()
              }}
              variant="outline"
            >
              取消
            </Button>
            <Button disabled={saving} onClick={() => void handleSave()}>
              {saving ? "提交中..." : editingId ? "保存修改" : "创建模型"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog onOpenChange={(open) => !open && setDeleteTarget(null)} open={deleteTarget != null}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>删除模型配置</DialogTitle>
            <DialogDescription>
              删除后该模型将不再出现在管理页和后续 playground 选择列表中。
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <div className="flex items-center gap-2 font-medium">
              <ShieldAlert className="h-4 w-4" />
              即将删除：{deleteTarget?.displayName}
            </div>
            <div className="mt-1 text-amber-800">{deleteTarget?.modelName} · {deleteTarget?.provider}</div>
          </div>
          <DialogFooter>
            <Button onClick={() => setDeleteTarget(null)} variant="outline">取消</Button>
            <Button disabled={saving} onClick={() => void handleDelete()} variant="destructive">
              {saving ? "删除中..." : "确认删除"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
