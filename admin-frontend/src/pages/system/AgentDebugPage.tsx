import { useEffect, useMemo, useRef, useState } from "react"
import type { CSSProperties, ChangeEvent, FormEvent } from "react"
import { useSearchParams } from "react-router-dom"
import {
  ArrowDown,
  Bot,
  CheckCircle2,
  ChevronDown,
  FileText,
  Loader2,
  Menu,
  MessageSquarePlus,
  PanelLeftOpen,
  Paperclip,
  RefreshCw,
  Search,
  SendHorizontal,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react"
import {
  createAgentConversation,
  deleteAgentConversation,
  getAgentConversationDetail,
  listAgentConversations,
  streamAgentChat,
  uploadAgentFile,
  downloadAgentFile,
} from "./agent-debug/agent-api"
import type { StreamContextUsagePayload } from "./agent-debug/agent-api"
import { ContextUsageDialog } from "./agent-debug/components/ContextUsageDialog"
import { MessageCard } from "./agent-debug/components/MessageCard"
import { getContextUsageSnapshot } from "./agent-debug/context-usage"
import {
  checkManagedAgentInstance,
  listManagedAgentInstanceModels,
  listManagedAgentInstances,
} from "./agent-management/agent-api"
import type {
  AgentInstanceModelOption,
  AgentInstanceRecord,
} from "./agent-management/agent-types"
import type {
  AgentConversationDetail,
  AgentConversationSummary,
  AgentMessageRecord,
  ChatMessage,
  HealthStatus,
  ToolCallDelta,
  ToolCallItem,
  ToolProgressEvent,
  UploadedFile,
  UsageStats,
} from "./agent-debug/agent-types"
import "./agent-debug/agent-debug.css"

const STORAGE_AGENT_INSTANCE_ID_KEY = "admin-agent-debug:instance-id"
const STORAGE_MODEL_KEY = "admin-agent-debug:model"
const QUICK_PROMPTS = ["生成照片请求", "流式 Markdown 组件库", "网络搜索原理解析"]

type ContextIndicatorStatus = "idle" | "loading" | "ready" | "error"

type ContextIndicator = {
  detail: string
  message: ChatMessage | null
  label: string
  show: boolean
  status: ContextIndicatorStatus
  style: CSSProperties
  summary: string
}

function createUuidFallback(): string {
  const cryptoApi = globalThis.crypto

  if (cryptoApi?.randomUUID) {
    return cryptoApi.randomUUID()
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function createId(prefix: string): string {
  return `${prefix}-${createUuidFallback()}`
}

function getStoredValue(key: string, fallback: string): string {
  if (typeof window === "undefined") {
    return fallback
  }
  return window.localStorage.getItem(key) || fallback
}

function getStoredNumber(key: string): number | null {
  const rawValue = getStoredValue(key, "")
  const parsed = Number(rawValue)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function parseDateValue(value?: string): number {
  if (!value) {
    return Date.now()
  }
  const timestamp = Date.parse(value)
  return Number.isNaN(timestamp) ? Date.now() : timestamp
}

function formatConversationTime(value?: string): string {
  const timestamp = parseDateValue(value)
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
  }).format(timestamp)
}

function formatTokenCompact(value?: number): string {
  if (value == null) {
    return "-"
  }
  if (value >= 1_000_000) {
    return `${Number((value / 1_000_000).toFixed(1)).toString()}m`
  }
  if (value >= 1_000) {
    return `${Number((value / 1_000).toFixed(1)).toString()}k`
  }
  return new Intl.NumberFormat("zh-CN").format(value)
}

function formatUsagePercent(value?: number): string {
  if (value == null) {
    return "--"
  }
  return `${new Intl.NumberFormat("zh-CN", {
    maximumFractionDigits: 1,
  }).format(value)}%`
}

function hasContextSnapshot(message?: ChatMessage | null): boolean {
  const snapshot = getContextUsageSnapshot(message)
  return Boolean(
    message &&
      (snapshot.usagePercent != null || snapshot.contextLength != null),
  )
}

function findLatestAssistant(messages: ChatMessage[]): ChatMessage | null {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]
    if (message?.role === "assistant") {
      return message
    }
  }
  return null
}

function findLatestContextSnapshot(messages: ChatMessage[]): ChatMessage | null {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]
    if (message?.role === "assistant" && hasContextSnapshot(message)) {
      return message
    }
  }
  return null
}

function buildContextIndicator(
  messages: ChatMessage[],
  pendingRefresh: boolean,
): ContextIndicator {
  const latestAssistant = findLatestAssistant(messages)
  const latestSnapshot = findLatestContextSnapshot(messages)
  const latestAssistantHasSnapshot = hasContextSnapshot(latestAssistant)
  const displayMessage = latestAssistantHasSnapshot ? latestAssistant : latestSnapshot
  const snapshot = getContextUsageSnapshot(displayMessage)
  const usagePercent = snapshot.usagePercent
  const contextLength = snapshot.contextLength
  const usedTokens = snapshot.usedTokens
  const progress = Math.max(0, Math.min(100, usagePercent ?? 0))
  const style = {
    "--usage-progress": progress,
  } as CSSProperties

  if (pendingRefresh && !latestAssistantHasSnapshot) {
    if (displayMessage) {
      return {
        detail: latestAssistant?.responseId
          ? `当前回复完成后会按 ${latestAssistant.responseId} 自动刷新`
          : "等待当前回复完成后自动刷新",
        label:
          usagePercent == null
            ? "ctx"
            : usagePercent >= 100
              ? "99+"
              : `${Math.max(0, Math.round(usagePercent))}`,
        message: displayMessage,
        show: true,
        status: "ready",
        style,
        summary: `沿用上一轮：${formatTokenCompact(usedTokens)}/${formatTokenCompact(contextLength)} ${formatUsagePercent(usagePercent)}`,
      }
    }

    return {
      detail: latestAssistant?.responseId
        ? `按 response.id ${latestAssistant.responseId} 获取上下文详情`
        : "等待返回 response.id",
      label: "...",
      message: latestAssistant,
      show: true,
      status: "loading",
      style,
      summary: "正在查询上下文...",
    }
  }

  if (displayMessage) {
    return {
      detail: "点击查看上下文占用详情",
      label:
        usagePercent == null
          ? "ctx"
          : usagePercent >= 100
            ? "99+"
            : `${Math.max(0, Math.round(usagePercent))}`,
      message: displayMessage,
      show: true,
      status: "ready",
      style,
      summary: `${formatTokenCompact(usedTokens)}/${formatTokenCompact(contextLength)} ${formatUsagePercent(usagePercent)}`,
    }
  }

  if (latestAssistant?.usageStatus === "FAILED" || latestAssistant?.usageStatus === "PARTIAL") {
    return {
      detail: latestAssistant.responseId
        ? `response.id ${latestAssistant.responseId} 未拿到完整上下文用量`
        : "请检查 Agent 配置",
      label: "!",
      message: latestAssistant,
      show: true,
      status: "error",
      style,
      summary: "上下文查询失败",
    }
  }

  return {
    detail: "完成一次 /v1/responses 对话后会自动刷新。",
    label: "--",
    message: null,
    show: true,
    status: "idle",
    style,
    summary: "暂无上下文占用数据",
  }
}

function statusText(status: HealthStatus): string {
  switch (status.state) {
    case "checking":
      return "检测中"
    case "online":
      return "在线"
    case "offline":
      return "离线"
    default:
      return "未检测"
  }
}

function statusIcon(status: HealthStatus) {
  switch (status.state) {
    case "checking":
      return RefreshCw
    case "online":
      return Wifi
    case "offline":
      return WifiOff
    default:
      return Bot
  }
}

function mapAgentInstanceHealth(instance?: AgentInstanceRecord | null): HealthStatus {
  if (!instance) {
    return {
      detail: "请选择一个已登记的 Agent 实例。",
      state: "idle",
    }
  }

  if (instance.healthStatus === "ONLINE") {
    return {
      checkedAt: instance.lastHealthCheckedAt
        ? parseDateValue(instance.lastHealthCheckedAt)
        : undefined,
      detail: instance.lastHealthMessage || "最近一次健康检测在线。",
      state: "online",
    }
  }

  if (instance.healthStatus === "OFFLINE" || instance.healthStatus === "ERROR") {
    return {
      checkedAt: instance.lastHealthCheckedAt
        ? parseDateValue(instance.lastHealthCheckedAt)
        : undefined,
      detail: instance.lastHealthMessage || "最近一次健康检测异常。",
      state: "offline",
    }
  }

  return {
    checkedAt: instance.lastHealthCheckedAt
      ? parseDateValue(instance.lastHealthCheckedAt)
      : undefined,
    detail: instance.lastHealthMessage || "该实例尚未执行健康检测。",
    state: "idle",
  }
}

function mapMessageRecord(record: AgentMessageRecord): ChatMessage {
  return {
    content: record.content ?? "",
    createdAt: parseDateValue(record.createTime),
    error: record.errorMessage || undefined,
    id: `message-${record.id}`,
    model: record.model || undefined,
    reasoning: record.reasoningContent || undefined,
    responseId: record.responseId || undefined,
    responseStatus: record.responseStatus || undefined,
    role: record.role,
    toolCalls: record.toolCalls ?? [],
    usage: record.totalTokens != null
      ? {
          completionTokens: record.outputTokens ?? 0,
          promptTokens: record.inputTokens ?? 0,
          totalTokens: record.totalTokens ?? 0,
        }
      : undefined,
    conversationUsage: record.conversationTotalTokens != null
      ? {
          completionTokens: record.conversationOutputTokens ?? 0,
          promptTokens: record.conversationInputTokens ?? 0,
          totalTokens: record.conversationTotalTokens ?? 0,
        }
      : undefined,
    cacheReadTokens: record.cacheReadTokens,
    cacheWriteTokens: record.cacheWriteTokens,
    reasoningTokens: record.reasoningTokens,
    conversationCacheReadTokens: record.conversationCacheReadTokens,
    conversationCacheWriteTokens: record.conversationCacheWriteTokens,
    contextLength: record.contextLength,
    contextUsagePercent: record.contextUsagePercent,
    usageStatus: record.usageStatus,
    turnCreditUsage: record.turnCreditUsage,
    conversationCreditUsage: record.conversationCreditUsage,
    creditUsageStatus: record.creditUsageStatus,
    rawStreamResponseUsageJson: record.rawStreamResponseUsageJson,
  }
}

function mapDetailMessages(detail: AgentConversationDetail): ChatMessage[] {
  return [...(detail.messages ?? [])]
    .sort((left, right) => (left.messageOrder ?? 0) - (right.messageOrder ?? 0))
    .map(mapMessageRecord)
}

function withUpdatedMessage(
  messages: ChatMessage[],
  messageId: string,
  updater: (message: ChatMessage) => ChatMessage,
): ChatMessage[] {
  return messages.map((message) =>
    message.id === messageId ? updater(message) : message,
  )
}

function mergeToolCallDelta(
  toolCalls: ToolCallItem[],
  delta: ToolCallDelta,
  anchorOffset: number,
): ToolCallItem[] {
  const existingIndex = toolCalls.findIndex(
    (tool) =>
      (delta.id && tool.id === delta.id) || tool.streamIndex === delta.index,
  )
  const nextToolCalls = [...toolCalls]

  if (existingIndex === -1) {
    nextToolCalls.push({
      anchorOffset,
      argumentsText: delta.argumentsChunk ?? "",
      createdAt: Date.now(),
      id: delta.id || createId(`tool-${delta.index}`),
      name: delta.name || `tool #${delta.index + 1}`,
      source: "tool_call",
      status: "running",
      streamIndex: delta.index,
      updatedAt: Date.now(),
    })
    return nextToolCalls
  }

  const current = nextToolCalls[existingIndex]
  nextToolCalls[existingIndex] = {
    ...current,
    argumentsText: `${current.argumentsText}${delta.argumentsChunk ?? ""}`,
    anchorOffset: current.anchorOffset ?? anchorOffset,
    id: delta.id || current.id,
    name: delta.name || current.name,
    source: "tool_call",
    status: current.status === "complete" ? "complete" : "running",
    updatedAt: Date.now(),
  }

  return nextToolCalls
}

function resolveToolProgressStatus(phase?: string): ToolCallItem["status"] {
  const normalizedPhase = phase?.trim().toLowerCase()
  if (normalizedPhase === "error" || normalizedPhase === "failed") {
    return "error"
  }
  if (
    normalizedPhase === "complete" ||
    normalizedPhase === "completed" ||
    normalizedPhase === "done" ||
    normalizedPhase === "succeeded"
  ) {
    return "complete"
  }
  return "running"
}

function appendToolProgress(
  toolCalls: ToolCallItem[],
  event: ToolProgressEvent,
  anchorOffset: number,
): ToolCallItem[] {
  const now = Date.now()
  const preview = [event.emoji, event.label].filter(Boolean).join(" ").trim()
  const progressStatus = resolveToolProgressStatus(event.phase)
  const existingIndex = event.id
    ? toolCalls.findIndex((tool) => tool.id === event.id && tool.source === "tool_call")
    : -1
  const fallbackExistingIndex = event.id
    ? toolCalls.findIndex((tool) => tool.id === event.id)
    : -1
  const targetIndex = existingIndex >= 0 ? existingIndex : fallbackExistingIndex

  if (targetIndex >= 0) {
    const current = toolCalls[targetIndex]
    return toolCalls
      .filter((tool, index) => index === targetIndex || tool.id !== event.id)
      .map((tool) =>
        tool === current
          ? {
              ...current,
              anchorOffset: current.anchorOffset ?? anchorOffset,
              name: event.name || current.name,
              preview: preview || current.preview,
              status:
                current.status === "complete" && progressStatus === "running"
                  ? "complete"
                  : progressStatus,
              updatedAt: now,
            }
          : tool,
      )
  }

  return [
    ...toolCalls,
    {
      anchorOffset,
      argumentsText: "",
      createdAt: now,
      id: event.id || createId("progress"),
      name: event.name,
      preview,
      source: "progress",
      status: progressStatus,
      updatedAt: now,
    },
  ]
}

function completeToolCalls(toolCalls: ToolCallItem[]): ToolCallItem[] {
  return toolCalls.map((tool) =>
    tool.status === "running" || tool.status === "pending"
      ? { ...tool, status: "complete", updatedAt: Date.now() }
      : tool,
  )
}

function failToolCalls(toolCalls: ToolCallItem[]): ToolCallItem[] {
  return toolCalls.map((tool) =>
    tool.status === "running" || tool.status === "pending"
      ? { ...tool, status: "error", updatedAt: Date.now() }
      : tool,
  )
}

export default function AgentDebugPage() {
  const [searchParams] = useSearchParams()
  const requestedInstanceId = Number(searchParams.get("instanceId"))
  const [draftModel, setDraftModel] = useState(() =>
    getStoredValue(STORAGE_MODEL_KEY, ""),
  )
  const [temporarySystemPrompt, setTemporarySystemPrompt] = useState("")
  const [agentInstances, setAgentInstances] = useState<AgentInstanceRecord[]>([])
  const [selectedAgentInstanceId, setSelectedAgentInstanceId] = useState<number | null>(() =>
    getStoredNumber(STORAGE_AGENT_INSTANCE_ID_KEY),
  )
  const [conversations, setConversations] = useState<AgentConversationSummary[]>([])
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [models, setModels] = useState<AgentInstanceModelOption[]>([])
  const [modelsError, setModelsError] = useState("")
  const [loadingAgentInstances, setLoadingAgentInstances] = useState(false)
  const [loadingModels, setLoadingModels] = useState(false)
  const [loadingConversations, setLoadingConversations] = useState(false)
  const [loadingContextUsage, setLoadingContextUsage] = useState(false)
  const [contextDialogMessage, setContextDialogMessage] = useState<ChatMessage | null>(null)
  const [isStreaming, setIsStreaming] = useState(false)
  const [pendingFiles, setPendingFiles] = useState<UploadedFile[]>([])
  const [uploadingFiles, setUploadingFiles] = useState<Set<string>>(new Set())
  const [showScrollToBottom, setShowScrollToBottom] = useState(false)
  const [health, setHealth] = useState<HealthStatus>({
    detail: "请选择一个已登记的 Agent 实例。",
    state: "idle",
  })
  const [bannerMessage, setBannerMessage] = useState("")
  const abortRef = useRef<AbortController | null>(null)
  const activeConversationIdRef = useRef<number | null>(null)
  const formRef = useRef<HTMLFormElement | null>(null)
  const messageStageRef = useRef<HTMLElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const activeConversation = useMemo(
    () =>
      conversations.find((conversation) => conversation.id === activeConversationId) ??
      null,
    [activeConversationId, conversations],
  )
  const selectedAgentInstance = useMemo(
    () =>
      agentInstances.find((instance) => instance.id === selectedAgentInstanceId) ?? null,
    [agentInstances, selectedAgentInstanceId],
  )
  const hasMessages = messages.length > 0
  const selectedModel =
    draftModel.trim() || selectedAgentInstance?.defaultModel?.trim() || ""
  const selectedInstanceNote = useMemo(() => {
    if (!selectedAgentInstance) {
      return "请先到 Agent 管理页登记并启用实例"
    }
    return [
      selectedAgentInstance.baseUrl,
      selectedAgentInstance.apiKeyMask,
    ].filter(Boolean).join(" · ")
  }, [selectedAgentInstance])
  const contextIndicator = useMemo(
    () => buildContextIndicator(messages, isStreaming || loadingContextUsage),
    [isStreaming, loadingContextUsage, messages],
  )
  const canSubmit =
    (Boolean(input.trim()) || pendingFiles.length > 0) &&
    Boolean(selectedAgentInstanceId) &&
    Boolean(selectedModel) &&
    !isStreaming
  const StatusIcon = statusIcon(health)
  const filteredConversations = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase()
    const sorted = [...conversations].sort(
      (left, right) =>
        parseDateValue(right.lastMessageAt ?? right.updateTime) -
        parseDateValue(left.lastMessageAt ?? left.updateTime),
    )

    if (!needle) {
      return sorted
    }

    return sorted.filter((conversation) =>
      conversation.title.toLowerCase().includes(needle),
    )
  }, [conversations, searchTerm])

  useEffect(() => {
    window.localStorage.setItem(STORAGE_MODEL_KEY, draftModel)
  }, [draftModel])

  useEffect(() => {
    if (selectedAgentInstanceId) {
      window.localStorage.setItem(
        STORAGE_AGENT_INSTANCE_ID_KEY,
        String(selectedAgentInstanceId),
      )
    } else {
      window.localStorage.removeItem(STORAGE_AGENT_INSTANCE_ID_KEY)
    }
  }, [selectedAgentInstanceId])

  useEffect(() => {
    void loadInitialData()
  }, [])

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId
  }, [activeConversationId])

  useEffect(() => {
    setHealth(mapAgentInstanceHealth(selectedAgentInstance))
  }, [selectedAgentInstance])

  useEffect(() => {
    if (!selectedAgentInstanceId || !selectedAgentInstance) {
      setModels([])
      setModelsError("")
      return
    }
    void loadModels(selectedAgentInstanceId)
  }, [selectedAgentInstance, selectedAgentInstanceId])

  useEffect(() => {
    window.requestAnimationFrame(updateScrollToBottomVisibility)
  }, [messages])

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) {
      return
    }

    const minHeight = hasMessages ? 46 : 74
    const maxHeight = hasMessages ? 156 : 190
    textarea.style.height = "0px"
    const nextHeight = Math.min(Math.max(textarea.scrollHeight, minHeight), maxHeight)
    textarea.style.height = `${nextHeight}px`
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? "auto" : "hidden"
  }, [hasMessages, input])

  function syncSelectedAgentInstance(
    instances: AgentInstanceRecord[],
    preferredId?: number | null,
  ) {
    const candidateIds = [
      preferredId,
      selectedAgentInstanceId,
      Number.isFinite(requestedInstanceId) && requestedInstanceId > 0
        ? requestedInstanceId
        : null,
      getStoredNumber(STORAGE_AGENT_INSTANCE_ID_KEY),
      instances[0]?.id ?? null,
    ]
    const nextSelectedId = candidateIds.find(
      (candidateId) =>
        candidateId != null &&
        instances.some((instance) => instance.id === candidateId),
    ) ?? null
    setSelectedAgentInstanceId(nextSelectedId)
  }

  async function loadAgentInstances(preferredId?: number | null) {
    setLoadingAgentInstances(true)
    try {
      const nextInstances = await listManagedAgentInstances({ enabled: true })
      setAgentInstances(nextInstances)
      syncSelectedAgentInstance(nextInstances, preferredId)
    } catch (error) {
      setBannerMessage(error instanceof Error ? error.message : "实例加载失败")
    } finally {
      setLoadingAgentInstances(false)
    }
  }

  async function loadInitialData() {
    await loadAgentInstances()
    await loadInitialConversations()
  }

  async function loadInitialConversations() {
    setLoadingConversations(true)
    try {
      const list = await listAgentConversations()
      setConversations(list)
      const firstConversation = list[0]
      if (firstConversation) {
        setActiveConversationId(firstConversation.id)
        activeConversationIdRef.current = firstConversation.id
        await loadConversation(firstConversation.id)
      }
    } catch (error) {
      setBannerMessage(error instanceof Error ? error.message : "会话加载失败")
    } finally {
      setLoadingConversations(false)
    }
  }

  async function refreshConversations(preferredId?: number | null) {
    const list = await listAgentConversations()
    setConversations(list)
    if (preferredId && list.some((conversation) => conversation.id === preferredId)) {
      setActiveConversationId(preferredId)
      activeConversationIdRef.current = preferredId
    }
  }

  async function loadConversation(conversationId: number) {
    const detail = await getAgentConversationDetail(conversationId)
    setMessages(mapDetailMessages(detail))
    if (detail.model) {
      setDraftModel(detail.model)
    }
    if (detail.agentInstanceId) {
      setSelectedAgentInstanceId(detail.agentInstanceId)
    }
    window.requestAnimationFrame(() => scrollMessagesToBottom("auto"))
  }

  async function refreshConversationAfterStream(
    conversationId: number,
    expectedMessageCount: number,
  ) {
    const detail = await getAgentConversationDetail(conversationId)
    const persistedMessages = mapDetailMessages(detail)
    if (
      activeConversationIdRef.current === conversationId &&
      persistedMessages.length >= expectedMessageCount
    ) {
      setMessages(persistedMessages)
    }
    if (detail.model) {
      setDraftModel(detail.model)
    }
    if (detail.agentInstanceId) {
      setSelectedAgentInstanceId(detail.agentInstanceId)
    }
  }

  function isNearMessageBottom(element: HTMLElement): boolean {
    return element.scrollHeight - element.scrollTop - element.clientHeight < 120
  }

  function updateScrollToBottomVisibility() {
    const stage = messageStageRef.current
    if (!stage || !hasMessages) {
      setShowScrollToBottom(false)
      return
    }
    setShowScrollToBottom(!isNearMessageBottom(stage))
  }

  function scrollMessagesToBottom(behavior: ScrollBehavior = "smooth") {
    const stage = messageStageRef.current
    if (!stage) {
      return
    }
    stage.scrollTo({
      behavior,
      top: stage.scrollHeight,
    })
    setShowScrollToBottom(false)
  }

  async function startNewConversation() {
    if (isStreaming) {
      stopStreaming()
    }
    if (!selectedAgentInstanceId) {
      setBannerMessage("请先选择一个已启用的 Agent 实例。")
      return
    }

    try {
      const conversation = await createAgentConversation(
        selectedAgentInstanceId,
        draftModel.trim() || undefined,
      )
      setConversations((current) => [conversation, ...current])
      setActiveConversationId(conversation.id)
      activeConversationIdRef.current = conversation.id
      setMessages([])
      setInput("")
      setLoadingContextUsage(false)
      setBannerMessage("")
      setSidebarOpen(false)
      window.requestAnimationFrame(() => textareaRef.current?.focus())
    } catch (error) {
      setBannerMessage(error instanceof Error ? error.message : "新建会话失败")
    }
  }

  async function selectConversation(conversationId: number) {
    if (isStreaming) {
      stopStreaming()
    }
    try {
      setActiveConversationId(conversationId)
      activeConversationIdRef.current = conversationId
      await loadConversation(conversationId)
      setBannerMessage("")
      setInput("")
      setLoadingContextUsage(false)
      setSidebarOpen(false)
    } catch (error) {
      setBannerMessage(error instanceof Error ? error.message : "会话加载失败")
    }
  }

  async function deleteCurrentConversation() {
    if (!activeConversationId) {
      return
    }
    if (isStreaming) {
      stopStreaming()
    }
    try {
      await deleteAgentConversation(activeConversationId)
      const nextConversations = conversations.filter(
        (conversation) => conversation.id !== activeConversationId,
      )
      setConversations(nextConversations)
      const nextConversation = nextConversations[0]
      if (nextConversation) {
        setActiveConversationId(nextConversation.id)
        activeConversationIdRef.current = nextConversation.id
        await loadConversation(nextConversation.id)
      } else {
        setActiveConversationId(null)
        activeConversationIdRef.current = null
        setMessages([])
        setLoadingContextUsage(false)
      }
      setBannerMessage("当前会话已删除。")
    } catch (error) {
      setBannerMessage(error instanceof Error ? error.message : "删除会话失败")
    }
  }

  async function runHealthCheck() {
    if (!selectedAgentInstanceId || !selectedAgentInstance) {
      setBannerMessage("请先选择一个已启用的 Agent 实例。")
      return
    }

    setHealth({
      detail: `正在检测 ${selectedAgentInstance.baseUrl} ...`,
      state: "checking",
    })

    try {
      const status = await checkManagedAgentInstance(selectedAgentInstanceId)
      setAgentInstances((current) => current.map((instance) => (
        instance.id === selectedAgentInstanceId
          ? {
              ...instance,
              healthStatus: status.healthStatus,
              lastHealthCheckedAt: status.checkedAt,
              lastHealthLatencyMs: status.latencyMs,
              lastHealthMessage: status.message,
            }
          : instance
      )))
      setHealth({
        checkedAt: status.checkedAt ? parseDateValue(status.checkedAt) : Date.now(),
        detail: status.message,
        state: status.healthStatus === "ONLINE" ? "online" : "offline",
      })
      if (status.healthStatus === "ONLINE") {
        setBannerMessage("")
      }
    } catch (error) {
      setHealth({
        checkedAt: Date.now(),
        detail: error instanceof Error ? error.message : "检测失败",
        state: "offline",
      })
    }
  }

  async function loadModels(agentInstanceId = selectedAgentInstanceId) {
    if (!agentInstanceId) {
      setModels([])
      setModelsError("")
      return
    }

    setLoadingModels(true)
    setModelsError("")

    try {
      const nextModels = await listManagedAgentInstanceModels(agentInstanceId)
      setModels(nextModels)
      if (!selectedModel && nextModels[0]) {
        setDraftModel(nextModels[0].id)
      }
    } catch (error) {
      setModels([])
      setModelsError(error instanceof Error ? error.message : "模型拉取失败")
    } finally {
      setLoadingModels(false)
    }
  }

  async function refreshConnection() {
    await runHealthCheck()
    await loadModels(selectedAgentInstanceId)
    await loadAgentInstances(selectedAgentInstanceId)
  }

  function stopStreaming() {
    abortRef.current?.abort()
    abortRef.current = null
    setIsStreaming(false)
  }

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  async function handleFileUpload(file: File) {
    if (!selectedAgentInstanceId) return
    const fileId = createId("upload")
    setUploadingFiles((prev) => new Set(prev).add(fileId))
    try {
      const conversation = await ensureConversation()
      const result = await uploadAgentFile(
        selectedAgentInstanceId,
        file,
        conversation.id,
      )
      setPendingFiles((prev) => [
        ...prev,
        { id: fileId, name: result.filename, serverPath: result.path, size: result.size },
      ])
    } catch (error) {
      setBannerMessage(error instanceof Error ? error.message : "文件上传失败")
    } finally {
      setUploadingFiles((prev) => {
        const next = new Set(prev)
        next.delete(fileId)
        return next
      })
    }
  }

  function removePendingFile(fileId: string) {
    setPendingFiles((prev) => prev.filter((f) => f.id !== fileId))
  }

  function handleDownloadFile(fileName: string) {
    if (!selectedAgentInstanceId) return
    const conversationId = activeConversationId ?? undefined
    const { directoryPath, resolvedFileName } = splitUploadedFilePath(fileName)
    void downloadAgentFile(selectedAgentInstanceId, conversationId, directoryPath, resolvedFileName)
      .catch((error) => {
        setBannerMessage(error instanceof Error ? error.message : "文件下载失败")
      })
  }

  async function ensureConversation(): Promise<AgentConversationSummary> {
    if (activeConversationId) {
      const existingConversation = conversations.find(
        (conversation) => conversation.id === activeConversationId,
      )
      if (existingConversation?.workspacePath) {
        return existingConversation
      }
      const detail = await getAgentConversationDetail(activeConversationId)
      mergeConversation(detail)
      return detail
    }
    if (!selectedAgentInstanceId) {
      throw new Error("请先选择一个已启用的 Agent 实例。")
    }
    const conversation = await createAgentConversation(
      selectedAgentInstanceId,
      draftModel.trim() || undefined,
    )
    setConversations((current) => [conversation, ...current])
    setActiveConversationId(conversation.id)
    activeConversationIdRef.current = conversation.id
    return conversation
  }

  function mergeConversation(conversation: AgentConversationSummary) {
    setConversations((current) => {
      const exists = current.some((item) => item.id === conversation.id)
      if (!exists) {
        return [conversation, ...current]
      }
      return current.map((item) => (
        item.id === conversation.id ? { ...item, ...conversation } : item
      ))
    })
  }

  function splitUploadedFilePath(filePathOrName: string) {
    const normalized = filePathOrName.replace(/\\/g, "/")
    const lastSlashIndex = normalized.lastIndexOf("/")
    if (lastSlashIndex < 0) {
      return {
        directoryPath: "",
        resolvedFileName: normalized,
      }
    }
    return {
      directoryPath: normalized.slice(0, lastSlashIndex),
      resolvedFileName: normalized.slice(lastSlashIndex + 1),
    }
  }

  function updateOptimisticAssistant(
    conversationId: number,
    assistantMessageId: string,
    updater: (message: ChatMessage) => ChatMessage,
  ) {
    if (activeConversationIdRef.current !== conversationId) {
      return
    }
    setMessages((currentMessages) =>
      withUpdatedMessage(currentMessages, assistantMessageId, updater),
    )
  }

  function applyStreamContextUsage(
    message: ChatMessage,
    usage: StreamContextUsagePayload,
  ): ChatMessage {
    return {
      ...message,
      cacheReadTokens: usage.cacheReadTokens ?? message.cacheReadTokens,
      cacheWriteTokens: usage.cacheWriteTokens ?? message.cacheWriteTokens,
      contextLength: usage.contextLength ?? message.contextLength,
      contextUsagePercent: usage.contextUsagePercent ?? message.contextUsagePercent,
      conversationCacheReadTokens:
        usage.conversationCacheReadTokens ?? message.conversationCacheReadTokens,
      conversationCacheWriteTokens:
        usage.conversationCacheWriteTokens ?? message.conversationCacheWriteTokens,
      conversationUsage:
        usage.conversationTotalTokens != null
          ? {
              completionTokens: usage.conversationOutputTokens ?? 0,
              promptTokens: usage.conversationInputTokens ?? 0,
              totalTokens: usage.conversationTotalTokens,
            }
          : message.conversationUsage,
      rawStreamResponseUsageJson:
        usage.rawStreamResponseUsageJson ?? message.rawStreamResponseUsageJson,
      reasoningTokens: usage.reasoningTokens ?? message.reasoningTokens,
      responseId: usage.responseId ?? message.responseId,
      responseStatus: usage.responseStatus ?? message.responseStatus,
      turnCreditUsage: usage.turnCreditUsage ?? message.turnCreditUsage,
      conversationCreditUsage:
        usage.conversationCreditUsage ?? message.conversationCreditUsage,
      creditUsageStatus: usage.creditUsageStatus ?? message.creditUsageStatus,
      usage: usage.responseUsage ?? message.usage,
      usageStatus: usage.usageStatus ?? message.usageStatus,
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    let content = input.trim()

    if (!content && pendingFiles.length === 0 || isStreaming) {
      return
    }

    if (!selectedAgentInstanceId) {
      setBannerMessage("请先选择一个已启用的 Agent 实例。")
      return
    }

    if (!selectedModel) {
      setBannerMessage("请先选择或填写一个模型。")
      return
    }

    // Prepend file info to content if there are pending files
    if (pendingFiles.length > 0) {
      const fileInfo = pendingFiles
        .map((f) => `用户已上传文件${f.name}至${f.serverPath}目录`)
        .join("\n")
      content = content ? `${fileInfo}\n${content}` : fileInfo
    }

    let conversation: AgentConversationSummary
    try {
      conversation = await ensureConversation()
    } catch (error) {
      setBannerMessage(error instanceof Error ? error.message : "会话创建失败")
      return
    }
    const conversationId = conversation.id

    const userMessage: ChatMessage = {
      content,
      createdAt: Date.now(),
      id: createId("user"),
      role: "user",
      toolCalls: [],
    }
    const assistantMessageId = createId("assistant")
    const assistantMessage: ChatMessage = {
      content: "",
      createdAt: Date.now(),
      id: assistantMessageId,
      model: selectedModel,
      reasoning: "",
      role: "assistant",
      streaming: true,
      toolCalls: [],
    }
    const expectedMessageCount = messages.length + 2
    activeConversationIdRef.current = conversationId

    setMessages((currentMessages) => [
      ...currentMessages,
      userMessage,
      assistantMessage,
    ])
    setInput("")
    setPendingFiles([])
    setLoadingContextUsage(false)
    setBannerMessage("")
    setIsStreaming(true)
    window.requestAnimationFrame(() => textareaRef.current?.focus())

    const abortController = new AbortController()
    abortRef.current = abortController
    let streamError = ""
    let contextUsagePushed = false

    try {
      await streamAgentChat(
        {
          agentInstanceId: selectedAgentInstanceId,
          conversationId,
          message: content,
          model: selectedModel,
          temporarySystemPrompt: temporarySystemPrompt.trim() || undefined,
          signal: abortController.signal,
        },
        {
          onContentDelta: (delta) => {
            updateOptimisticAssistant(conversationId, assistantMessageId, (message) => ({
              ...message,
              content: `${message.content}${delta}`,
            }))
          },
          onContextUsage: (usage) => {
            contextUsagePushed = true
            setLoadingContextUsage(false)
            updateOptimisticAssistant(conversationId, assistantMessageId, (message) =>
              applyStreamContextUsage(message, usage),
            )
          },
          onError: (message) => {
            streamError = message
            updateOptimisticAssistant(conversationId, assistantMessageId, (current) => ({
              ...current,
              error: message,
            }))
          },
          onReasoningDelta: (delta) => {
            updateOptimisticAssistant(conversationId, assistantMessageId, (message) => ({
              ...message,
              reasoning: `${message.reasoning ?? ""}${delta}`,
            }))
          },
          onResponseId: (responseId) => {
            updateOptimisticAssistant(conversationId, assistantMessageId, (message) => ({
              ...message,
              responseId,
            }))
          },
          onToolCallDelta: (delta) => {
            updateOptimisticAssistant(conversationId, assistantMessageId, (message) => ({
              ...message,
              toolCalls: mergeToolCallDelta(
                message.toolCalls,
                delta,
                message.content.length,
              ),
            }))
          },
          onToolProgress: (toolEvent) => {
            updateOptimisticAssistant(conversationId, assistantMessageId, (message) => ({
              ...message,
              toolCalls: appendToolProgress(
                message.toolCalls,
                toolEvent,
                message.content.length,
              ),
            }))
          },
          onUsage: (usage: UsageStats) => {
            updateOptimisticAssistant(conversationId, assistantMessageId, (message) => ({
              ...message,
              usage,
              usageStatus: message.usageStatus ?? "STREAMING",
            }))
          },
        },
      )

      if (streamError) {
        throw new Error(streamError)
      }

      updateOptimisticAssistant(conversationId, assistantMessageId, (message) => ({
        ...message,
        content:
          message.content ||
          (message.toolCalls.length > 0
            ? "工具调用已完成。"
            : "未返回可显示的文本内容。"),
        streaming: false,
        toolCalls: completeToolCalls(message.toolCalls),
      }))
    } catch (error) {
      const wasAborted = abortController.signal.aborted
      updateOptimisticAssistant(conversationId, assistantMessageId, (message) => ({
        ...message,
        error: wasAborted
          ? "本次响应已停止。"
          : error instanceof Error
            ? error.message
            : "请求失败",
        streaming: false,
        toolCalls: failToolCalls(message.toolCalls),
      }))
    } finally {
      if (abortRef.current === abortController) {
        abortRef.current = null
      }
      setIsStreaming(false)
      setLoadingContextUsage(!abortController.signal.aborted && !contextUsagePushed)
      try {
        await refreshConversationAfterStream(conversationId, expectedMessageCount)
        await refreshConversations(conversationId)
      } catch {
        // Keep the optimistic transcript visible if persistence refresh fails.
      } finally {
        setLoadingContextUsage(false)
      }
    }
  }

  function handleModelSelect(event: ChangeEvent<HTMLSelectElement>) {
    if (event.target.value) {
      setDraftModel(event.target.value)
    }
  }

  function renderComposer(placement: "center" | "dock") {
    return (
      <form
        className={`composer composer-${placement}`}
        onSubmit={handleSubmit}
        ref={formRef}
      >
        <div className="composer-shell">
          {/* Pending files row */}
          {pendingFiles.length > 0 || uploadingFiles.size > 0 ? (
            <div className="pending-files">
              {pendingFiles.map((f) => (
                <span key={f.id} className="file-chip">
                  <FileText size={14} />
                  <span>{f.name}</span>
                  <button
                    type="button"
                    className="file-chip-remove"
                    onClick={() => removePendingFile(f.id)}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              {[...uploadingFiles].map((id) => (
                <span key={id} className="file-chip uploading">
                  <Loader2 size={14} className="animate-spin" />
                  <span>上传中...</span>
                </span>
              ))}
            </div>
          ) : null}

          <textarea
            aria-label="Message Hermes"
            className="composer-input"
            onChange={(textareaEvent) => setInput(textareaEvent.target.value)}
            onKeyDown={(keyboardEvent) => {
              if (keyboardEvent.key === "Enter" && !keyboardEvent.shiftKey) {
                keyboardEvent.preventDefault()
                formRef.current?.requestSubmit()
              }
            }}
            placeholder="有问题，尽管问"
            ref={textareaRef}
            rows={1}
            value={input}
          />

          <div className="composer-footer">
            <div className="composer-tools">
              {/* File upload button */}
              <label
                aria-label="上传文件"
                className="icon-button composer-tool-button"
                title="上传文件到工作区"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  multiple
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.html"
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    const files = e.target.files
                    if (files) {
                      Array.from(files).forEach((f) => void handleFileUpload(f))
                    }
                    e.target.value = ""
                  }}
                />
                <Paperclip size={18} />
              </label>
              <label className="composer-model">
                <Sparkles size={16} />
                <select
                  aria-label="选择模型"
                  onChange={handleModelSelect}
                  value={
                    models.some((model) => model.id === selectedModel)
                      ? selectedModel
                      : ""
                  }
                >
                  <option value="">
                    {selectedModel || (loadingModels ? "加载中" : "选择模型")}
                  </option>
                  {models.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </label>

              {contextIndicator.show ? (
                <button
                  aria-disabled={!contextIndicator.message}
                  aria-label="上下文占用"
                  className="context-indicator-button"
                  data-status={contextIndicator.status}
                  onClick={() => {
                    if (contextIndicator.message) {
                      setContextDialogMessage(contextIndicator.message)
                    }
                  }}
                  style={contextIndicator.style}
                  type="button"
                >
                  <span className="context-indicator-ring">
                    <span className="context-indicator-core">
                      {contextIndicator.label}
                    </span>
                  </span>
                  <span className="context-indicator-tooltip" role="tooltip">
                    <strong>上下文占用</strong>
                    <span>{contextIndicator.summary}</span>
                    <span>{contextIndicator.detail}</span>
                  </span>
                </button>
              ) : null}
            </div>

            {isStreaming ? (
              <button
                aria-label="停止生成"
                className="send-button stop-button"
                onClick={stopStreaming}
                type="button"
              >
                <Square size={15} />
              </button>
            ) : (
              <button
                aria-label="发送消息"
                className="send-button"
                disabled={!canSubmit}
                type="submit"
              >
                <SendHorizontal size={18} />
              </button>
            )}
          </div>
        </div>
      </form>
    )
  }

  return (
    <div className="agent-debug-page">
      <button
        aria-label="打开会话栏"
        className="sidebar-edge-trigger"
        onClick={() => setSidebarOpen(true)}
        type="button"
      >
        <PanelLeftOpen size={18} />
      </button>

      <div className="app-frame">
        <div
          className={`sidebar-backdrop ${sidebarOpen ? "is-visible" : ""}`}
          onClick={() => setSidebarOpen(false)}
        />

        <aside className={`chat-sidebar ${sidebarOpen ? "is-open" : ""}`}>
          <div className="sidebar-header">
            <div className="brand-lockup">
              <span className="brand-mark">
                <Bot size={19} />
              </span>
              <span>Agent 调试</span>
            </div>
            <button
              aria-label="关闭侧栏"
              className="icon-button"
              onClick={() => setSidebarOpen(false)}
              type="button"
            >
              <X size={18} />
            </button>
          </div>

          <div className="sidebar-actions">
            <button className="sidebar-primary-action" onClick={startNewConversation} type="button">
              <MessageSquarePlus size={18} />
              <span>新聊天</span>
            </button>
            <label className="sidebar-search">
              <Search size={17} />
              <input
                onChange={(searchEvent) => setSearchTerm(searchEvent.target.value)}
                placeholder="搜索聊天"
                value={searchTerm}
              />
            </label>
          </div>

          <div className="history-panel">
            <p className="sidebar-section-title">最近</p>
            <div className="history-list">
              {loadingConversations ? (
                <p className="history-empty">正在加载会话...</p>
              ) : filteredConversations.length === 0 ? (
                <p className="history-empty">没有匹配的聊天</p>
              ) : (
                filteredConversations.map((conversation) => (
                  <button
                    className={`history-item ${
                      conversation.id === activeConversation?.id ? "is-active" : ""
                    }`}
                    key={conversation.id}
                    onClick={() => void selectConversation(conversation.id)}
                    type="button"
                  >
                    <span className="history-title">{conversation.title}</span>
                    <span className="history-meta">
                      {conversation.messageCount ?? 0} 条 ·{" "}
                      {formatConversationTime(
                        conversation.lastMessageAt ?? conversation.updateTime,
                      )}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="sidebar-footer">
            <details className="settings-panel" open>
              <summary>
                <Settings2 size={17} />
                <span>连接设置</span>
              </summary>

              <div className="settings-stack">
                <label className="settings-field">
                  <span>
                    <Bot size={14} />
                    Agent实例
                  </span>
                  <select
                    onChange={(event) => {
                      const nextId = Number(event.target.value)
                      setSelectedAgentInstanceId(
                        Number.isFinite(nextId) && nextId > 0 ? nextId : null,
                      )
                    }}
                    value={selectedAgentInstanceId ? String(selectedAgentInstanceId) : ""}
                  >
                    <option value="">
                      {loadingAgentInstances ? "加载实例中..." : "请选择已启用实例"}
                    </option>
                    {agentInstances.map((instance) => (
                      <option key={instance.id} value={String(instance.id)}>
                        {instance.name} · {instance.code}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="settings-field">
                  <span>
                    <Sparkles size={14} />
                    当前模型
                  </span>
                  <input
                    onChange={(modelEvent) => setDraftModel(modelEvent.target.value)}
                    placeholder={
                      selectedAgentInstance?.defaultModel
                        ? `默认：${selectedAgentInstance.defaultModel}`
                        : "例如：gpt-4.1 / qwen / hermes"
                    }
                    value={draftModel}
                  />
                </label>

                <details className="settings-panel nested-settings-panel">
                  <summary>
                    <SlidersHorizontal size={15} />
                    <span>临时 System Prompt</span>
                  </summary>
                  <div className="settings-stack">
                    <label className="settings-field">
                      <span>仅用于调试请求</span>
                      <textarea
                        onChange={(event) => setTemporarySystemPrompt(event.target.value)}
                        placeholder={
                          selectedAgentInstance?.systemPrompt
                            ? "留空则使用实例默认提示词"
                            : "可临时覆盖系统提示词"
                        }
                        rows={5}
                        value={temporarySystemPrompt}
                      />
                    </label>
                    <div className="settings-actions">
                      <button
                        onClick={() => setTemporarySystemPrompt(selectedAgentInstance?.systemPrompt || "")}
                        type="button"
                      >
                        使用默认
                      </button>
                      <button onClick={() => setTemporarySystemPrompt("")} type="button">
                        清空
                      </button>
                    </div>
                  </div>
                </details>

                <div className="settings-actions">
                  <button onClick={refreshConnection} type="button">
                    <RefreshCw size={15} />
                    刷新
                  </button>
                  <button onClick={deleteCurrentConversation} type="button">
                    <Trash2 size={15} />
                    删除当前
                  </button>
                </div>

                {modelsError ? (
                  <p className="settings-error">{modelsError}</p>
                ) : (
                  <p className="settings-note">{selectedInstanceNote}</p>
                )}
              </div>
            </details>

            <div className="profile-strip">
              <span className="profile-avatar">A</span>
              <span>
                <strong>Admin Agent</strong>
                <small>{selectedAgentInstance ? "实例选择来自后台管理" : "请选择可用实例"}</small>
              </span>
            </div>
          </div>
        </aside>

        <main className="chat-main">
          <header className="chat-topbar">
            <div className="topbar-left">
              <button
                aria-label="打开侧栏"
                className="icon-button mobile-only"
                onClick={() => setSidebarOpen(true)}
                type="button"
              >
                <Menu size={19} />
              </button>
              <button className="model-menu-button" type="button">
                <span>{selectedAgentInstance?.name || "选择Agent实例"}</span>
                <ChevronDown size={16} />
              </button>
            </div>

            <div className="topbar-right">
              <button
                className="status-button"
                data-state={health.state}
                onClick={runHealthCheck}
                type="button"
              >
                <StatusIcon size={16} />
                <span>{statusText(health)}</span>
              </button>
              <button
                aria-label="刷新模型"
                className="icon-button"
                onClick={() => void loadModels(selectedAgentInstanceId)}
                type="button"
              >
                <RefreshCw size={17} />
              </button>
            </div>
          </header>

          {bannerMessage ? (
            <div className="inline-banner">
              <CheckCircle2 size={16} />
              <span>{bannerMessage}</span>
            </div>
          ) : null}

          {hasMessages ? (
            <>
              <section
                className="message-stage"
                onScroll={updateScrollToBottomVisibility}
                ref={messageStageRef}
              >
                <div className="message-list">
                  {messages.map((message) => (
                    <MessageCard key={message.id} message={message} onDownloadFile={handleDownloadFile} />
                  ))}
                </div>
              </section>
              {showScrollToBottom ? (
                <button
                  aria-label="回到底部"
                  className="scroll-to-bottom-button"
                  onClick={() => scrollMessagesToBottom()}
                  type="button"
                >
                  <ArrowDown size={18} />
                </button>
              ) : null}
              <footer className="docked-composer">{renderComposer("dock")}</footer>
            </>
          ) : (
            <section className="new-chat-stage">
              <div className="new-chat-inner">
                <h1>你在忙什么？</h1>
                <p>
                  {activeConversation
                    ? "继续调试 Hermes Agent 的模型、工具和流式响应。"
                    : "新建会话后即可开始调试 Hermes Agent。"}
                </p>
                {renderComposer("center")}
                <div className="prompt-row">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => {
                        setInput(prompt)
                        window.requestAnimationFrame(() =>
                          textareaRef.current?.focus(),
                        )
                      }}
                      type="button"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      <ContextUsageDialog
        message={contextDialogMessage}
        onOpenChange={(open) => {
          if (!open) {
            setContextDialogMessage(null)
          }
        }}
        open={contextDialogMessage != null}
      />
    </div>
  )
}
