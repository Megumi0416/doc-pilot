import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import {
  Activity,
  ArrowLeft,
  Database,
  FileText,
  KeyRound,
  ListRestart,
  Loader2,
  RefreshCw,
  RotateCw,
  Save,
  Search,
  Sparkles,
  ToggleLeft,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { getManagedAgentInstanceDetail } from "./agent-management/agent-api"
import type { AgentInstanceRecord } from "./agent-management/agent-types"
import {
  getDashboardActionStatus,
  getDashboardLlmConfig,
  getDashboardLogs,
  getDashboardStatus,
  listDashboardSkills,
  restartDashboardGateway,
  toggleDashboardSkill,
  updateDashboardEnv,
  updateDashboardLlmConfig,
  type DashboardActionStatus,
  type DashboardLog,
  type DashboardLlmConfig,
  type DashboardSkill,
  type DashboardStatus,
  type LlmConfigForm,
} from "./agent-instance-detail/agent-dashboard-api"

type DetailTab = "status" | "logs" | "llm" | "skills"
type JsonRecord = Record<string, unknown>

const DETAIL_TABS: Array<{
  description: string
  icon: typeof Activity
  title: string
  value: DetailTab
}> = [
  { description: "实例与 Gateway", icon: Activity, title: "状态", value: "status" },
  { description: "agent / gateway / errors", icon: FileText, title: "日志", value: "logs" },
  { description: "模型、费率、提示词", icon: Sparkles, title: "LLM 配置", value: "llm" },
  { description: "仅启用或禁用", icon: ToggleLeft, title: "Skills", value: "skills" },
]

const EMPTY_LLM_FORM: LlmConfigForm = {
  applyToDashboard: false,
  cacheReadCreditPer1kTokens: 0,
  cacheWriteCreditPer1kTokens: 0,
  inputCreditPer1kTokens: 0,
  modelApiMode: "",
  modelBaseUrl: "",
  modelContextLength: 0,
  modelName: "",
  modelProvider: "",
  outputCreditPer1kTokens: 0,
  systemPrompt: "",
}

function formatDateTime(value?: string) {
  if (!value) return "-"
  const timestamp = Date.parse(value)
  if (Number.isNaN(timestamp)) return value
  return new Intl.DateTimeFormat("zh-CN", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "2-digit",
  }).format(timestamp)
}

function formatNumber(value?: number) {
  if (value == null) return "-"
  return new Intl.NumberFormat("zh-CN").format(value)
}

function readJsonText(value?: string, path: string[] = []) {
  if (!value) return "-"
  try {
    let current: unknown = JSON.parse(value)
    for (const key of path) {
      if (!current || typeof current !== "object") return "-"
      current = (current as Record<string, unknown>)[key]
    }
    if (current == null || current === "") return "-"
    return typeof current === "object" ? JSON.stringify(current) : String(current)
  } catch {
    return "-"
  }
}

function parseJsonRecord(value?: string): JsonRecord | null {
  if (!value) return null
  try {
    const parsed: unknown = JSON.parse(value)
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as JsonRecord
      : null
  } catch {
    return null
  }
}

function readNestedValue(record: JsonRecord | null, path: string[]) {
  let current: unknown = record
  for (const key of path) {
    if (!current || typeof current !== "object" || Array.isArray(current)) {
      return undefined
    }
    current = (current as JsonRecord)[key]
  }
  return current
}

function readTextFrom(record: JsonRecord | null, paths: string[][]) {
  for (const path of paths) {
    const value = readNestedValue(record, path)
    if (typeof value === "string" && value.trim()) {
      return value.trim()
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value)
    }
  }
  return undefined
}

function readNumberFrom(record: JsonRecord | null, paths: string[][]) {
  for (const path of paths) {
    const value = readNestedValue(record, path)
    if (typeof value === "number" && Number.isFinite(value)) {
      return value
    }
    if (typeof value === "string" && value.trim()) {
      const numberValue = Number(value)
      if (Number.isFinite(numberValue)) {
        return numberValue
      }
    }
  }
  return undefined
}

function statusBadge(instance?: AgentInstanceRecord | null) {
  if (!instance) return <Badge variant="outline">未知</Badge>
  if (instance.healthStatus === "ONLINE") return <Badge className="bg-emerald-500 text-white">在线</Badge>
  if (instance.healthStatus === "OFFLINE" || instance.healthStatus === "ERROR") {
    return <Badge variant="destructive">异常</Badge>
  }
  return <Badge variant="outline">未检测</Badge>
}

export default function AgentInstanceDetailPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const agentInstanceId = Number(searchParams.get("id"))
  const [activeTab, setActiveTab] = useState<DetailTab>("status")
  const [instance, setInstance] = useState<AgentInstanceRecord | null>(null)
  const [status, setStatus] = useState<DashboardStatus | null>(null)
  const [actionStatus, setActionStatus] = useState<DashboardActionStatus | null>(null)
  const [logs, setLogs] = useState<DashboardLog | null>(null)
  const [llmConfig, setLlmConfig] = useState<DashboardLlmConfig | null>(null)
  const [skills, setSkills] = useState<DashboardSkill[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [logFile, setLogFile] = useState("agent")
  const [logLevel, setLogLevel] = useState("ALL")
  const [logComponent, setLogComponent] = useState("ALL")
  const [logSearch, setLogSearch] = useState("")
  const [envKey, setEnvKey] = useState("")
  const [envValue, setEnvValue] = useState("")
  const [llmForm, setLlmForm] = useState<LlmConfigForm>(EMPTY_LLM_FORM)

  const dashboardConfigured = Boolean(instance?.dashboardBaseUrl)

  const envVars = useMemo(
    () => (llmConfig?.envVars ?? []).filter((item) => item.key),
    [llmConfig],
  )

  const loadInstance = useCallback(async () => {
    if (!Number.isFinite(agentInstanceId) || agentInstanceId <= 0) {
      return
    }
    const detail = await getManagedAgentInstanceDetail(agentInstanceId)
    setInstance(detail)
    setLlmForm({
      applyToDashboard: false,
      cacheReadCreditPer1kTokens: detail.cacheReadCreditPer1kTokens ?? 0,
      cacheWriteCreditPer1kTokens: detail.cacheWriteCreditPer1kTokens ?? 0,
      inputCreditPer1kTokens: detail.inputCreditPer1kTokens ?? 0,
      modelApiMode: detail.modelApiMode ?? "",
      modelBaseUrl: detail.modelBaseUrl ?? "",
      modelContextLength: detail.modelContextLength ?? 0,
      modelName: detail.modelName ?? detail.defaultModel ?? "",
      modelProvider: detail.modelProvider ?? "",
      outputCreditPer1kTokens: detail.outputCreditPer1kTokens ?? 0,
      systemPrompt: detail.systemPrompt ?? "",
    })
  }, [agentInstanceId])

  const loadStatus = useCallback(async () => {
    if (!agentInstanceId || !dashboardConfigured) return
    const nextStatus = await getDashboardStatus(agentInstanceId)
    setStatus(nextStatus)
  }, [agentInstanceId, dashboardConfigured])

  const loadLogs = useCallback(async () => {
    if (!agentInstanceId || !dashboardConfigured) return
    const nextLogs = await getDashboardLogs(agentInstanceId, {
      component: logComponent === "ALL" ? undefined : logComponent,
      file: logFile,
      level: logLevel === "ALL" ? undefined : logLevel,
      lines: 200,
      search: logSearch.trim() || undefined,
    })
    setLogs(nextLogs)
  }, [agentInstanceId, dashboardConfigured, logComponent, logFile, logLevel, logSearch])

  const loadLlmConfig = useCallback(async () => {
    if (!agentInstanceId || !dashboardConfigured) return
    const nextConfig = await getDashboardLlmConfig(agentInstanceId)
    setLlmConfig(nextConfig)
    setLlmForm({
      applyToDashboard: false,
      cacheReadCreditPer1kTokens: nextConfig.cacheReadCreditPer1kTokens ?? 0,
      cacheWriteCreditPer1kTokens: nextConfig.cacheWriteCreditPer1kTokens ?? 0,
      inputCreditPer1kTokens: nextConfig.inputCreditPer1kTokens ?? 0,
      modelApiMode: nextConfig.modelApiMode ?? "",
      modelBaseUrl: nextConfig.modelBaseUrl ?? "",
      modelContextLength: nextConfig.modelContextLength ?? 0,
      modelName: nextConfig.modelName ?? "",
      modelProvider: nextConfig.modelProvider ?? "",
      outputCreditPer1kTokens: nextConfig.outputCreditPer1kTokens ?? 0,
      systemPrompt: nextConfig.systemPrompt ?? "",
    })
  }, [agentInstanceId, dashboardConfigured])

  const loadSkills = useCallback(async () => {
    if (!agentInstanceId || !dashboardConfigured) return
    setSkills(await listDashboardSkills(agentInstanceId))
  }, [agentInstanceId, dashboardConfigured])

  useEffect(() => {
    setLoading(true)
    loadInstance()
      .catch((error) => {
        toast({
          description: error instanceof Error ? error.message : undefined,
          title: "加载 Agent 实例失败",
          variant: "destructive",
        })
      })
      .finally(() => setLoading(false))
  }, [loadInstance, toast])

  useEffect(() => {
    if (!dashboardConfigured) return
    const loaders: Record<DetailTab, () => Promise<void>> = {
      llm: loadLlmConfig,
      logs: loadLogs,
      skills: loadSkills,
      status: loadStatus,
    }
    setLoading(true)
    loaders[activeTab]()
      .catch((error) => {
        toast({
          description: error instanceof Error ? error.message : undefined,
          title: "加载 Dashboard 数据失败",
          variant: "destructive",
        })
      })
      .finally(() => setLoading(false))
  }, [activeTab, dashboardConfigured, loadLlmConfig, loadLogs, loadSkills, loadStatus, toast])

  function updateLlmForm<K extends keyof LlmConfigForm>(key: K, value: LlmConfigForm[K]) {
    setLlmForm((current) => ({ ...current, [key]: value }))
  }

  async function handleRestartGateway() {
    if (!agentInstanceId) return
    setSaving(true)
    try {
      const result = await restartDashboardGateway(agentInstanceId)
      setActionStatus(result)
      toast({ title: "Gateway 重启任务已提交" })
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "重启 Gateway 失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  async function refreshActionStatus() {
    if (!agentInstanceId) return
    setActionStatus(await getDashboardActionStatus(agentInstanceId))
  }

  async function handleSaveLlmConfig() {
    if (!agentInstanceId) return
    setSaving(true)
    try {
      const nextConfig = await updateDashboardLlmConfig(agentInstanceId, llmForm)
      setLlmConfig(nextConfig)
      await loadInstance()
      toast({ title: "LLM 配置已保存" })
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "保存 LLM 配置失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleBackfillFromDashboardModelInfo() {
    if (!agentInstanceId || !llmConfig) return
    const modelInfo = parseJsonRecord(llmConfig.modelInfoJson)
    const dashboardConfig = parseJsonRecord(llmConfig.configJson)
    const modelName = readTextFrom(modelInfo, [
      ["model"],
      ["model_name"],
      ["default_model"],
    ]) ?? readTextFrom(dashboardConfig, [
      ["model", "default"],
      ["model", "name"],
      ["model"],
    ])
    if (!modelName) {
      toast({ title: "Dashboard 模型信息中没有可反写的模型名称", variant: "destructive" })
      return
    }

    const nextForm: LlmConfigForm = {
      ...llmForm,
      applyToDashboard: false,
      modelApiMode: readTextFrom(modelInfo, [
        ["api_mode"],
        ["apiMode"],
        ["model", "api_mode"],
      ]) ?? readTextFrom(dashboardConfig, [["model", "api_mode"]]) ?? llmForm.modelApiMode,
      modelBaseUrl: readTextFrom(modelInfo, [
        ["base_url"],
        ["baseUrl"],
        ["model", "base_url"],
      ]) ?? readTextFrom(dashboardConfig, [["model", "base_url"]]) ?? llmForm.modelBaseUrl,
      modelContextLength: readNumberFrom(modelInfo, [
        ["context_length"],
        ["contextLength"],
        ["model", "context_length"],
      ]) ?? readNumberFrom(dashboardConfig, [
        ["model", "context_length"],
        ["model_context_length"],
      ]) ?? llmForm.modelContextLength,
      modelName,
      modelProvider: readTextFrom(modelInfo, [
        ["provider"],
        ["model_provider"],
        ["model", "provider"],
      ]) ?? readTextFrom(dashboardConfig, [["model", "provider"]]) ?? llmForm.modelProvider,
    }

    setSaving(true)
    try {
      const nextConfig = await updateDashboardLlmConfig(agentInstanceId, nextForm)
      setLlmConfig(nextConfig)
      setLlmForm(nextForm)
      await loadInstance()
      toast({ title: "已从 Dashboard 模型信息反写到数据库" })
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "反写 Dashboard 模型信息失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveEnv() {
    if (!agentInstanceId || !envKey || !envValue.trim()) {
      toast({ title: "请选择变量并填写新值", variant: "destructive" })
      return
    }
    setSaving(true)
    try {
      await updateDashboardEnv(agentInstanceId, envKey, envValue)
      setEnvValue("")
      await loadLlmConfig()
      toast({ title: "环境变量已写入，Gateway 可能需要重启" })
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "写入环境变量失败",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleSkill(skill: DashboardSkill, enabled: boolean) {
    if (!agentInstanceId || !skill.name) return
    try {
      setSkills(await toggleDashboardSkill(agentInstanceId, skill.name, enabled))
      toast({ title: enabled ? "Skill 已启用" : "Skill 已禁用" })
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "切换 Skill 失败",
        variant: "destructive",
      })
    }
  }

  function renderStatusPanel() {
    return (
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Dashboard 状态</CardTitle>
            <CardDescription>来自 Hermes Dashboard `/api/status`</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            <InfoRow label="版本" value={status?.version} />
            <InfoRow label="Hermes Home" value={status?.hermesHome} />
            <InfoRow label="配置文件" value={status?.configPath} />
            <InfoRow label="活跃会话" value={formatNumber(status?.activeSessions)} />
            <InfoRow label="检测延迟" value={status?.latencyMs == null ? "-" : `${status.latencyMs}ms`} />
            <InfoRow label="检测时间" value={formatDateTime(status?.checkedAt)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Gateway</CardTitle>
            <CardDescription>只提供重启，不提供 Hermes 更新</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-3 text-sm">
              <InfoRow label="运行中" value={status?.gatewayRunning ? "是" : "否"} />
              <InfoRow label="状态" value={status?.gatewayState} />
              <InfoRow label="Health URL" value={status?.gatewayHealthUrl} />
              <InfoRow label="退出原因" value={status?.gatewayExitReason} />
              <InfoRow label="更新时间" value={status?.gatewayUpdatedAt} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={saving} onClick={handleRestartGateway}>
                <RotateCw className={saving ? "animate-spin" : ""} data-icon="inline-start" />
                重启 Gateway
              </Button>
              <Button onClick={() => void refreshActionStatus()} variant="outline">
                <ListRestart data-icon="inline-start" />
                查看任务状态
              </Button>
              <Button onClick={() => void loadStatus()} variant="outline">
                <RefreshCw data-icon="inline-start" />
                刷新状态
              </Button>
            </div>
          </CardContent>
        </Card>

        {actionStatus ? (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>重启任务</CardTitle>
              <CardDescription>
                {actionStatus.running ? "运行中" : `已结束，退出码 ${actionStatus.exitCode ?? "-"}`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="max-h-72 overflow-auto rounded-md bg-muted p-3 text-xs">
                {(actionStatus.lines ?? []).join("\n") || "暂无日志"}
              </pre>
            </CardContent>
          </Card>
        ) : null}
      </div>
    )
  }

  function renderLogsPanel() {
    return (
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <CardTitle>日志</CardTitle>
              <CardDescription>通过后端代理读取 Dashboard `/api/logs`</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Select onValueChange={setLogFile} value={logFile}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>
                  <SelectItem value="agent">agent</SelectItem>
                  <SelectItem value="gateway">gateway</SelectItem>
                  <SelectItem value="errors">errors</SelectItem>
                </SelectGroup></SelectContent>
              </Select>
              <Select onValueChange={setLogLevel} value={logLevel}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>
                  {["ALL", "DEBUG", "INFO", "WARNING", "ERROR"].map((level) => (
                    <SelectItem key={level} value={level}>{level}</SelectItem>
                  ))}
                </SelectGroup></SelectContent>
              </Select>
              <Select onValueChange={setLogComponent} value={logComponent}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>
                  {["ALL", "gateway", "agent", "tools", "cli", "cron"].map((component) => (
                    <SelectItem key={component} value={component}>{component}</SelectItem>
                  ))}
                </SelectGroup></SelectContent>
              </Select>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" data-icon="inline-start" />
                <Input
                  className="pl-9"
                  onChange={(event) => setLogSearch(event.target.value)}
                  placeholder="搜索日志"
                  value={logSearch}
                />
              </div>
              <Button onClick={() => void loadLogs()} variant="outline">
                <RefreshCw data-icon="inline-start" />
                刷新
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <pre className="min-h-96 max-h-[36rem] overflow-auto rounded-md bg-muted p-3 text-xs leading-6">
            {(logs?.lines ?? []).join("\n") || "暂无日志"}
          </pre>
        </CardContent>
      </Card>
    )
  }

  function renderLlmPanel() {
    return (
      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>模型与费率</CardTitle>
            <CardDescription>保存到 DocPilot；勾选后同步受控字段到 Dashboard config</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="模型名称">
                <Input value={llmForm.modelName} onChange={(event) => updateLlmForm("modelName", event.target.value)} />
              </Field>
              <Field label="Provider">
                <Input value={llmForm.modelProvider} onChange={(event) => updateLlmForm("modelProvider", event.target.value)} />
              </Field>
              <Field label="Base URL">
                <Input value={llmForm.modelBaseUrl} onChange={(event) => updateLlmForm("modelBaseUrl", event.target.value)} />
              </Field>
              <Field label="API Mode">
                <Input value={llmForm.modelApiMode} onChange={(event) => updateLlmForm("modelApiMode", event.target.value)} />
              </Field>
              <Field label="Context Length">
                <Input
                  type="number"
                  value={String(llmForm.modelContextLength)}
                  onChange={(event) => updateLlmForm("modelContextLength", Number(event.target.value) || 0)}
                />
              </Field>
            </div>

            <Field label="系统提示词">
              <Textarea
                rows={7}
                value={llmForm.systemPrompt}
                onChange={(event) => updateLlmForm("systemPrompt", event.target.value)}
              />
            </Field>

            <div className="grid gap-4 md:grid-cols-4">
              <Field label="输入/1k">
                <Input type="number" value={String(llmForm.inputCreditPer1kTokens)} onChange={(event) => updateLlmForm("inputCreditPer1kTokens", Number(event.target.value) || 0)} />
              </Field>
              <Field label="输出/1k">
                <Input type="number" value={String(llmForm.outputCreditPer1kTokens)} onChange={(event) => updateLlmForm("outputCreditPer1kTokens", Number(event.target.value) || 0)} />
              </Field>
              <Field label="缓存读/1k">
                <Input type="number" value={String(llmForm.cacheReadCreditPer1kTokens)} onChange={(event) => updateLlmForm("cacheReadCreditPer1kTokens", Number(event.target.value) || 0)} />
              </Field>
              <Field label="缓存写/1k">
                <Input type="number" value={String(llmForm.cacheWriteCreditPer1kTokens)} onChange={(event) => updateLlmForm("cacheWriteCreditPer1kTokens", Number(event.target.value) || 0)} />
              </Field>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
              <div>
                <div className="font-medium">同步到 Hermes Dashboard 配置</div>
                <div className="text-sm text-muted-foreground">仅写入 model、model_context_length 和 agent.system_prompt</div>
              </div>
              <Switch
                checked={llmForm.applyToDashboard}
                onCheckedChange={(checked) => updateLlmForm("applyToDashboard", checked)}
              />
            </div>

            <div className="flex justify-end">
              <Button disabled={saving} onClick={handleSaveLlmConfig}>
                {saving ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Save data-icon="inline-start" />}
                保存配置
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Provider Key</CardTitle>
              <CardDescription>只允许写入 Dashboard 返回的 env catalog</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <Select onValueChange={setEnvKey} value={envKey}>
                <SelectTrigger><SelectValue placeholder="选择环境变量" /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {envVars.map((item) => (
                      <SelectItem key={item.key} value={item.key ?? ""}>
                        {item.key} {item.isSet ? "(已设置)" : ""}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Input
                onChange={(event) => setEnvValue(event.target.value)}
                placeholder="输入新值，不回显旧值"
                type="password"
                value={envValue}
              />
              <Button disabled={saving} onClick={handleSaveEnv} variant="outline">
                <KeyRound data-icon="inline-start" />
                写入环境变量
              </Button>
              <div className="max-h-72 overflow-auto rounded-md border">
                {envVars.slice(0, 20).map((item) => (
                  <div className="flex items-center justify-between gap-3 border-b px-3 py-2 text-sm last:border-b-0" key={item.key}>
                    <span className="truncate font-mono">{item.key}</span>
                    <Badge variant={item.isSet ? "secondary" : "outline"}>
                      {item.isSet ? item.redactedValue || "已配置" : "未配置"}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>Dashboard 模型信息</CardTitle>
                  <CardDescription>只读摘要</CardDescription>
                </div>
                <Button
                  disabled={saving || !llmConfig?.modelInfoJson}
                  onClick={() => void handleBackfillFromDashboardModelInfo()}
                  size="sm"
                  variant="outline"
                >
                  <Database data-icon="inline-start" />
                  反写到数据库
                </Button>
              </div>
            </CardHeader>
            <CardContent className="grid gap-2 text-sm">
              <InfoRow label="当前模型" value={readJsonText(llmConfig?.modelInfoJson, ["model"])} />
              <InfoRow label="Provider" value={readJsonText(llmConfig?.modelInfoJson, ["provider"])} />
              <InfoRow label="上下文" value={readJsonText(llmConfig?.modelInfoJson, ["context_length"])} />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  function renderSkillsPanel() {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>Skills</CardTitle>
              <CardDescription>仅支持启用或禁用，变更通常在新会话或重启后更稳定</CardDescription>
            </div>
            <Button onClick={() => void loadSkills()} variant="outline">
              <RefreshCw data-icon="inline-start" />
              刷新
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2">
            {skills.length === 0 ? (
              <div className="rounded-md border border-dashed p-8 text-center text-muted-foreground md:col-span-2">
                暂无 Skill 数据
              </div>
            ) : skills.map((skill) => (
              <div className="rounded-md border p-4" key={skill.name}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{skill.name || "未命名 Skill"}</div>
                    <div className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {skill.description || skill.path || "暂无描述"}
                    </div>
                  </div>
                  <Switch
                    checked={Boolean(skill.enabled)}
                    onCheckedChange={(checked) => void handleToggleSkill(skill, checked)}
                  />
                </div>
                <div className="mt-3 truncate font-mono text-xs text-muted-foreground">
                  {skill.source || skill.path || "-"}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  function renderActivePanel() {
    if (!dashboardConfigured) {
      return (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            该 Agent 实例尚未配置 Dashboard 地址，请先在 Agent 管理中编辑实例。
          </CardContent>
        </Card>
      )
    }
    if (activeTab === "logs") return renderLogsPanel()
    if (activeTab === "llm") return renderLlmPanel()
    if (activeTab === "skills") return renderSkillsPanel()
    return renderStatusPanel()
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Button className="mb-3" onClick={() => navigate("/agent/agents")} variant="ghost">
            <ArrowLeft data-icon="inline-start" />
            返回 Agent 管理
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Agent详细配置</h1>
          <p className="mt-1 text-muted-foreground">
            {instance ? `${instance.name} · ${instance.code}` : "加载中..."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {statusBadge(instance)}
          <Badge variant={instance?.enabled ? "secondary" : "outline"}>
            {instance?.enabled ? "已启用" : "已停用"}
          </Badge>
          {dashboardConfigured ? <Badge variant="outline">Dashboard 已配置</Badge> : <Badge variant="destructive">Dashboard 未配置</Badge>}
        </div>
      </div>

      <Card>
        <CardContent className="grid gap-3 py-4 text-sm lg:grid-cols-4">
          <InfoRow label="Hermes API" value={instance?.baseUrl} />
          <InfoRow label="Dashboard" value={instance?.dashboardBaseUrl || "未配置"} />
          <InfoRow label="默认模型" value={instance?.modelName || instance?.defaultModel || "-"} />
          <InfoRow label="API Key" value={instance?.apiKeyMask || "-"} />
        </CardContent>
      </Card>

      <div className="grid gap-3 md:grid-cols-4">
        {DETAIL_TABS.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.value
          return (
            <button
              className={`rounded-lg border bg-card p-4 text-left transition-colors ${active ? "border-primary" : "hover:bg-muted/40"}`}
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              type="button"
            >
              <div className="flex items-center gap-2 font-medium">
                <Icon data-icon="inline-start" />
                {tab.title}
              </div>
              <div className="mt-2 text-sm text-muted-foreground">{tab.description}</div>
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="flex min-h-40 items-center justify-center rounded-lg border">
          <Loader2 className="animate-spin" data-icon="inline-start" />
          正在加载...
        </div>
      ) : renderActivePanel()}
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="min-w-0">
      <div className="text-muted-foreground">{label}</div>
      <div className="truncate font-medium" title={value == null ? undefined : String(value)}>
        {value == null || value === "" ? "-" : value}
      </div>
    </div>
  )
}

function Field({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      {children}
    </div>
  )
}
