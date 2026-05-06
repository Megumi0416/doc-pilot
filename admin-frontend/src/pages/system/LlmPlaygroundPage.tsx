import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import {
  ArrowDown,
  Bot,
  CheckCircle2,
  ChevronDown,
  Menu,
  MessageSquarePlus,
  PanelLeftOpen,
  RefreshCw,
  Search,
  SendHorizontal,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { listManagedLlmModelConfigs } from "./llm-management/llm-api"
import type { LlmModelConfigRecord } from "./llm-management/llm-types"
import { LlmMessageCard } from "./llm-playground/components/LlmMessageCard"
import { streamLlmPlaygroundChat } from "./llm-playground/llm-playground-api"
import type {
  LlmChatMessage,
  LlmToolCallDelta,
  LlmToolCallItem,
} from "./llm-playground/llm-playground-types"
import "./llm-playground/llm-playground.css"

const STORAGE_KEY = "admin-llm-playground:v2"
const LEGACY_STORAGE_KEY = "admin-llm-playground:v1"
const DEFAULT_TEMPERATURE = 1
const QUICK_PROMPTS = ["给我一段产品发布公告", "解释一下向量数据库如何工作", "写一个 Java DTO 示例"]

type PlaygroundConversation = {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: LlmChatMessage[]
  selectedModelConfigId?: number
  systemPrompt: string
  temperature: number
}

type PersistedState = {
  activeConversationId: string
  conversations: PlaygroundConversation[]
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

function buildConversationTitle(content: string): string {
  const normalized = content.replace(/\s+/g, " ").trim()
  if (!normalized) {
    return "新聊天"
  }
  return normalized.length > 24 ? `${normalized.slice(0, 24)}...` : normalized
}

function createConversation(seed?: Partial<PlaygroundConversation>): PlaygroundConversation {
  const now = Date.now()
  return {
    createdAt: now,
    id: createId("llm-chat"),
    messages: seed?.messages ?? [],
    selectedModelConfigId: seed?.selectedModelConfigId,
    systemPrompt: seed?.systemPrompt ?? "",
    temperature: seed?.temperature ?? DEFAULT_TEMPERATURE,
    title: seed?.title ?? "新聊天",
    updatedAt: now,
  }
}

function normalizeStoredMessages(value: unknown): LlmChatMessage[] {
  if (!Array.isArray(value)) {
    return []
  }

  const messages: LlmChatMessage[] = []

  for (const item of value) {
    if (!item || typeof item !== "object") {
      continue
    }

    const record = item as Partial<LlmChatMessage>
    const role = record.role === "assistant" ? "assistant" : "user"
    messages.push({
      content: typeof record.content === "string" ? record.content : "",
      createdAt: typeof record.createdAt === "number" ? record.createdAt : Date.now(),
      error: typeof record.error === "string" ? record.error : undefined,
      id: typeof record.id === "string" ? record.id : createId(role),
      model: typeof record.model === "string" ? record.model : undefined,
      provider: typeof record.provider === "string" ? record.provider : undefined,
      reasoning: typeof record.reasoning === "string" ? record.reasoning : undefined,
      role,
      streaming: false,
      toolCalls: Array.isArray(record.toolCalls) ? record.toolCalls : [],
    })
  }

  return messages
}

function normalizeConversation(value: unknown): PlaygroundConversation | null {
  if (!value || typeof value !== "object") {
    return null
  }
  const record = value as Partial<PlaygroundConversation>
  const id = typeof record.id === "string" ? record.id : createId("llm-chat")
  const messages = normalizeStoredMessages(record.messages)
  return {
    createdAt: typeof record.createdAt === "number" ? record.createdAt : Date.now(),
    id,
    messages,
    selectedModelConfigId:
      typeof record.selectedModelConfigId === "number" ? record.selectedModelConfigId : undefined,
    systemPrompt: typeof record.systemPrompt === "string" ? record.systemPrompt : "",
    temperature:
      typeof record.temperature === "number" && Number.isFinite(record.temperature)
        ? record.temperature
        : DEFAULT_TEMPERATURE,
    title: typeof record.title === "string" && record.title.trim() ? record.title : "新聊天",
    updatedAt: typeof record.updatedAt === "number" ? record.updatedAt : Date.now(),
  }
}

function getInitialState(): PersistedState {
  const fallbackConversation = createConversation()
  if (typeof window === "undefined") {
    return {
      activeConversationId: fallbackConversation.id,
      conversations: [fallbackConversation],
    }
  }

  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<PersistedState>
      const conversations = Array.isArray(parsed.conversations)
        ? parsed.conversations
            .map(normalizeConversation)
            .filter((conversation): conversation is PlaygroundConversation => conversation != null)
        : []
      if (conversations.length > 0) {
        const activeConversationId = conversations.some((item) => item.id === parsed.activeConversationId)
          ? String(parsed.activeConversationId)
          : conversations[0]?.id
        return {
          activeConversationId: activeConversationId ?? conversations[0].id,
          conversations,
        }
      }
    } catch {
      // Fall through to legacy migration.
    }
  }

  const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY)
  if (legacyRaw) {
    try {
      const parsed = JSON.parse(legacyRaw) as {
        messages?: unknown
        selectedModelConfigId?: unknown
        systemPrompt?: unknown
        temperature?: unknown
      }
      const legacyConversation = createConversation({
        messages: normalizeStoredMessages(parsed.messages),
        selectedModelConfigId:
          typeof parsed.selectedModelConfigId === "number" ? parsed.selectedModelConfigId : undefined,
        systemPrompt: typeof parsed.systemPrompt === "string" ? parsed.systemPrompt : "",
        temperature:
          typeof parsed.temperature === "number" && Number.isFinite(parsed.temperature)
            ? parsed.temperature
            : DEFAULT_TEMPERATURE,
        title: "本地对话",
      })
      return {
        activeConversationId: legacyConversation.id,
        conversations: [legacyConversation],
      }
    } catch {
      // Use the empty conversation below.
    }
  }

  return {
    activeConversationId: fallbackConversation.id,
    conversations: [fallbackConversation],
  }
}

function withUpdatedMessage(
  messages: LlmChatMessage[],
  messageId: string,
  updater: (message: LlmChatMessage) => LlmChatMessage,
): LlmChatMessage[] {
  return messages.map((message) =>
    message.id === messageId ? updater(message) : message,
  )
}

function mergeToolCallDelta(
  toolCalls: LlmToolCallItem[],
  delta: LlmToolCallDelta,
  anchorOffset: number,
): LlmToolCallItem[] {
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
    status: current.status === "complete" ? "complete" : "running",
    updatedAt: Date.now(),
  }

  return nextToolCalls
}

function completeToolCalls(toolCalls: LlmToolCallItem[]): LlmToolCallItem[] {
  return toolCalls.map((tool) =>
    tool.status === "running" || tool.status === "pending"
      ? { ...tool, status: "complete", updatedAt: Date.now() }
      : tool,
  )
}

function failToolCalls(toolCalls: LlmToolCallItem[]): LlmToolCallItem[] {
  return toolCalls.map((tool) =>
    tool.status === "running" || tool.status === "pending"
      ? { ...tool, status: "error", updatedAt: Date.now() }
      : tool,
  )
}

function buildPlaygroundMessages(messages: LlmChatMessage[]): Array<{ role: "assistant" | "user"; content: string }> {
  return messages
    .filter((message) =>
      (message.role === "assistant" || message.role === "user") && message.content.trim().length > 0,
    )
    .map((message) => ({
      content: message.content,
      role: message.role,
    }))
}

function formatConversationTime(value: number): string {
  return new Intl.DateTimeFormat("zh-CN", {
    day: "numeric",
    month: "numeric",
  }).format(value)
}

function modelLabel(modelConfig?: LlmModelConfigRecord | null): string {
  if (!modelConfig) {
    return "选择模型"
  }
  return modelConfig.displayName || modelConfig.modelName
}

function modelOptionLabel(modelConfig: LlmModelConfigRecord): string {
  return [modelConfig.provider, modelLabel(modelConfig)].filter(Boolean).join(" · ")
}

export default function LlmPlaygroundPage() {
  const { toast } = useToast()
  const initialState = useMemo(getInitialState, [])
  const [conversations, setConversations] = useState<PlaygroundConversation[]>(initialState.conversations)
  const [activeConversationId, setActiveConversationId] = useState(initialState.activeConversationId)
  const [searchTerm, setSearchTerm] = useState("")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [modelConfigs, setModelConfigs] = useState<LlmModelConfigRecord[]>([])
  const [loadingModels, setLoadingModels] = useState(false)
  const [modelsError, setModelsError] = useState("")
  const [input, setInput] = useState("")
  const [isStreaming, setIsStreaming] = useState(false)
  const [bannerMessage, setBannerMessage] = useState("")
  const [composerModelOpen, setComposerModelOpen] = useState(false)
  const [showScrollToBottom, setShowScrollToBottom] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const composerModelPickerRef = useRef<HTMLDivElement | null>(null)
  const messageStageRef = useRef<HTMLElement | null>(null)
  const formRef = useRef<HTMLFormElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId) ?? conversations[0] ?? null,
    [activeConversationId, conversations],
  )

  const selectedModelConfig = useMemo(
    () => modelConfigs.find((item) => item.id === activeConversation?.selectedModelConfigId) ?? null,
    [activeConversation?.selectedModelConfigId, modelConfigs],
  )

  const sortedConversations = useMemo(
    () => [...conversations].sort((left, right) => right.updatedAt - left.updatedAt),
    [conversations],
  )

  const filteredConversations = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase()
    if (!needle) {
      return sortedConversations
    }
    return sortedConversations.filter((conversation) =>
      conversation.title.toLowerCase().includes(needle),
    )
  }, [searchTerm, sortedConversations])

  const activeMessages = activeConversation?.messages ?? []
  const hasMessages = activeMessages.length > 0
  const systemPrompt = activeConversation?.systemPrompt ?? ""
  const temperature = activeConversation?.temperature ?? DEFAULT_TEMPERATURE
  const canSubmit = Boolean(input.trim() && selectedModelConfig && !isStreaming)
  const selectedModelNote = selectedModelConfig
    ? `${modelOptionLabel(selectedModelConfig)} · ${selectedModelConfig.protocolType}`
    : "请选择已启用模型"

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      activeConversationId,
      conversations,
    }))
  }, [activeConversationId, conversations])

  const updateConversation = useCallback((
    conversationId: string,
    updater: (conversation: PlaygroundConversation) => PlaygroundConversation,
  ) => {
    setConversations((current) =>
      current.map((conversation) => {
        if (conversation.id !== conversationId) {
          return conversation
        }
        const nextConversation = updater(conversation)
        return {
          ...nextConversation,
          updatedAt: Date.now(),
        }
      }),
    )
  }, [])

  const loadModelConfigs = useCallback(async () => {
    setLoadingModels(true)
    setModelsError("")
    try {
      const configs = await listManagedLlmModelConfigs({ enabled: "ENABLED" })
      setModelConfigs(configs)
      if (configs[0]) {
        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === activeConversationId && !conversation.selectedModelConfigId
              ? { ...conversation, selectedModelConfigId: configs[0].id, updatedAt: Date.now() }
              : conversation,
          ),
        )
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "模型加载失败"
      setModelsError(message)
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "加载可用模型失败",
        variant: "destructive",
      })
    } finally {
      setLoadingModels(false)
    }
  }, [activeConversationId, toast])

  useEffect(() => {
    void loadModelConfigs()
  }, [loadModelConfigs])

  useEffect(() => {
    function closeComposerModelPicker(event: PointerEvent) {
      const target = event.target
      if (
        target instanceof Node &&
        composerModelPickerRef.current &&
        !composerModelPickerRef.current.contains(target)
      ) {
        setComposerModelOpen(false)
      }
    }

    document.addEventListener("pointerdown", closeComposerModelPicker)
    return () => document.removeEventListener("pointerdown", closeComposerModelPicker)
  }, [])

  useEffect(() => {
    const stage = messageStageRef.current
    if (!stage) {
      return
    }
    window.requestAnimationFrame(() => {
      stage.scrollTo({
        behavior: isStreaming ? "auto" : "smooth",
        top: stage.scrollHeight,
      })
    })
  }, [activeConversationId, activeMessages.length, isStreaming])

  function updateScrollToBottomVisibility() {
    const stage = messageStageRef.current
    if (!stage) {
      return
    }
    const distanceToBottom = stage.scrollHeight - stage.scrollTop - stage.clientHeight
    setShowScrollToBottom(distanceToBottom > 160)
  }

  function scrollMessagesToBottom() {
    const stage = messageStageRef.current
    if (!stage) {
      return
    }
    stage.scrollTo({ behavior: "smooth", top: stage.scrollHeight })
    setShowScrollToBottom(false)
  }

  function startNewConversation() {
    const nextConversation = createConversation({
      selectedModelConfigId: activeConversation?.selectedModelConfigId,
      systemPrompt,
      temperature,
    })
    setConversations((current) => [nextConversation, ...current])
    setActiveConversationId(nextConversation.id)
    setInput("")
    setBannerMessage("")
    setSidebarOpen(false)
    window.requestAnimationFrame(() => textareaRef.current?.focus())
  }

  function selectConversation(conversationId: string) {
    setActiveConversationId(conversationId)
    setInput("")
    setBannerMessage("")
    setSidebarOpen(false)
  }

  function clearCurrentConversation() {
    if (!activeConversation) {
      return
    }
    if (isStreaming) {
      abortRef.current?.abort()
    }
    updateConversation(activeConversation.id, (conversation) => ({
      ...conversation,
      messages: [],
      title: "新聊天",
    }))
    setBannerMessage("当前对话已清空。")
  }

  function deleteCurrentConversation() {
    if (!activeConversation) {
      return
    }
    if (isStreaming) {
      abortRef.current?.abort()
    }
    const remaining = conversations.filter((conversation) => conversation.id !== activeConversation.id)
    const nextConversations = remaining.length > 0
      ? remaining
      : [createConversation({
          selectedModelConfigId: activeConversation.selectedModelConfigId,
          systemPrompt: activeConversation.systemPrompt,
          temperature: activeConversation.temperature,
        })]
    setConversations(nextConversations)
    setActiveConversationId(nextConversations[0]?.id ?? "")
    setInput("")
  }

  function updateSelectedModel(event: ChangeEvent<HTMLSelectElement>) {
    selectModelConfigId(Number(event.target.value))
  }

  function selectModelConfigId(nextId: number) {
    if (!activeConversation) {
      return
    }
    updateConversation(activeConversation.id, (conversation) => ({
      ...conversation,
      selectedModelConfigId: Number.isFinite(nextId) && nextId > 0 ? nextId : undefined,
    }))
    setComposerModelOpen(false)
  }

  function updateSystemPrompt(value: string) {
    if (!activeConversation) {
      return
    }
    updateConversation(activeConversation.id, (conversation) => ({
      ...conversation,
      systemPrompt: value,
    }))
  }

  function updateTemperature(value: number) {
    if (!activeConversation) {
      return
    }
    updateConversation(activeConversation.id, (conversation) => ({
      ...conversation,
      temperature: Number(value.toFixed(1)),
    }))
  }

  function stopStreaming() {
    abortRef.current?.abort()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = input.trim()
    if (!content || isStreaming || !activeConversation) {
      return
    }
    if (!selectedModelConfig) {
      toast({ title: "请先选择一个已启用的模型配置", variant: "destructive" })
      return
    }

    const conversationId = activeConversation.id
    const userMessage: LlmChatMessage = {
      content,
      createdAt: Date.now(),
      id: createId("user"),
      role: "user",
      toolCalls: [],
    }
    const assistantMessageId = createId("assistant")
    const assistantMessage: LlmChatMessage = {
      content: "",
      createdAt: Date.now(),
      id: assistantMessageId,
      model: selectedModelConfig.modelName,
      provider: selectedModelConfig.provider,
      reasoning: "",
      role: "assistant",
      streaming: true,
      toolCalls: [],
    }
    const requestMessages = buildPlaygroundMessages([...activeConversation.messages, userMessage])

    updateConversation(conversationId, (conversation) => ({
      ...conversation,
      messages: [...conversation.messages, userMessage, assistantMessage],
      title: conversation.messages.length === 0 ? buildConversationTitle(content) : conversation.title,
    }))
    setInput("")
    setBannerMessage("")
    setIsStreaming(true)

    const abortController = new AbortController()
    abortRef.current = abortController
    let streamError = ""

    try {
      await streamLlmPlaygroundChat(
        {
          messages: requestMessages,
          modelConfigId: selectedModelConfig.id,
          signal: abortController.signal,
          systemPrompt: systemPrompt || undefined,
          temperature,
        },
        {
          onContentDelta: (delta) => {
            updateConversation(conversationId, (conversation) => ({
              ...conversation,
              messages: withUpdatedMessage(conversation.messages, assistantMessageId, (message) => ({
                ...message,
                content: `${message.content}${delta}`,
              })),
            }))
          },
          onError: (message) => {
            streamError = message
          },
          onReasoningDelta: (delta) => {
            updateConversation(conversationId, (conversation) => ({
              ...conversation,
              messages: withUpdatedMessage(conversation.messages, assistantMessageId, (message) => ({
                ...message,
                reasoning: `${message.reasoning ?? ""}${delta}`,
              })),
            }))
          },
          onToolCallDelta: (delta) => {
            updateConversation(conversationId, (conversation) => ({
              ...conversation,
              messages: withUpdatedMessage(conversation.messages, assistantMessageId, (message) => ({
                ...message,
                toolCalls: mergeToolCallDelta(message.toolCalls, delta, message.content.length),
              })),
            }))
          },
        },
      )

      if (streamError) {
        throw new Error(streamError)
      }

      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        messages: withUpdatedMessage(conversation.messages, assistantMessageId, (message) => ({
          ...message,
          content:
            message.content ||
            (message.toolCalls.length > 0 ? "工具调用已完成。" : "未返回可显示的文本内容。"),
          streaming: false,
          toolCalls: completeToolCalls(message.toolCalls),
        })),
      }))
    } catch (error) {
      const wasAborted = abortController.signal.aborted
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        messages: withUpdatedMessage(conversation.messages, assistantMessageId, (message) => ({
          ...message,
          error: wasAborted
            ? "本次响应已停止。"
            : error instanceof Error
              ? error.message
              : "请求失败",
          streaming: false,
          toolCalls: failToolCalls(message.toolCalls),
        })),
      }))
    } finally {
      if (abortRef.current === abortController) {
        abortRef.current = null
      }
      setIsStreaming(false)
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
          <textarea
            aria-label="Message model"
            className="composer-input"
            onChange={(textareaEvent) => setInput(textareaEvent.target.value)}
            onKeyDown={(keyboardEvent) => {
              if (keyboardEvent.key === "Enter" && !keyboardEvent.shiftKey) {
                keyboardEvent.preventDefault()
                formRef.current?.requestSubmit()
              }
            }}
            placeholder="测试模型回复"
            ref={textareaRef}
            rows={1}
            value={input}
          />

          <div className="composer-footer">
            <div className="composer-tools">
              <div className="composer-model-picker" ref={composerModelPickerRef}>
                <button
                  aria-expanded={composerModelOpen}
                  aria-haspopup="listbox"
                  className="composer-model composer-model-trigger"
                  onClick={() => setComposerModelOpen((current) => !current)}
                  type="button"
                >
                  <Sparkles size={16} />
                  <span>{selectedModelConfig ? modelOptionLabel(selectedModelConfig) : loadingModels ? "加载中" : "选择模型"}</span>
                  <ChevronDown size={14} />
                </button>
                {composerModelOpen ? (
                  <div className="composer-model-popover" role="listbox">
                    {modelConfigs.length === 0 ? (
                      <div className="composer-model-empty">
                        {loadingModels ? "加载模型中..." : "暂无可用模型"}
                      </div>
                    ) : (
                      modelConfigs.map((modelConfig) => (
                        <button
                          aria-selected={modelConfig.id === selectedModelConfig?.id}
                          className="composer-model-option"
                          key={modelConfig.id}
                          onClick={() => selectModelConfigId(modelConfig.id)}
                          role="option"
                          title={modelOptionLabel(modelConfig)}
                          type="button"
                        >
                          <span>{modelOptionLabel(modelConfig)}</span>
                          <small>{modelConfig.protocolType}</small>
                        </button>
                      ))
                    )}
                  </div>
                ) : null}
              </div>
              <span className="composer-model" title="Temperature">
                <SlidersHorizontal size={16} />
                <span>{temperature.toFixed(1)}</span>
              </span>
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
    <div className="llm-playground-page">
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
                <Sparkles size={19} />
              </span>
              <span>模型调试</span>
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
              {filteredConversations.length === 0 ? (
                <p className="history-empty">没有匹配的聊天</p>
              ) : (
                filteredConversations.map((conversation) => (
                  <button
                    className={`history-item ${
                      conversation.id === activeConversation?.id ? "is-active" : ""
                    }`}
                    key={conversation.id}
                    onClick={() => selectConversation(conversation.id)}
                    type="button"
                  >
                    <span className="history-title">{conversation.title}</span>
                    <span className="history-meta">
                      {conversation.messages.length} 条 · {formatConversationTime(conversation.updatedAt)}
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
                <span>调试参数</span>
              </summary>

              <div className="settings-stack">
                <label className="settings-field">
                  <span>
                    <Sparkles size={14} />
                    模型配置
                  </span>
                  <select
                    onChange={updateSelectedModel}
                    value={selectedModelConfig ? String(selectedModelConfig.id) : ""}
                  >
                    <option value="">
                      {loadingModels ? "加载模型中..." : "请选择已启用模型"}
                    </option>
                    {modelConfigs.map((modelConfig) => (
                      <option key={modelConfig.id} value={String(modelConfig.id)}>
                        {modelOptionLabel(modelConfig)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="settings-field">
                  <span>
                    <Bot size={14} />
                    System Prompt
                  </span>
                  <textarea
                    onChange={(promptEvent) => updateSystemPrompt(promptEvent.target.value)}
                    placeholder="可选，用于约束助手的行为和输出风格"
                    rows={5}
                    value={systemPrompt}
                  />
                </label>

                <label className="settings-field">
                  <span>
                    <SlidersHorizontal size={14} />
                    Temperature：{temperature.toFixed(1)}
                  </span>
                  <input
                    max={2}
                    min={0}
                    onChange={(rangeEvent) => updateTemperature(Number(rangeEvent.target.value))}
                    step={0.1}
                    type="range"
                    value={temperature}
                  />
                </label>

                <div className="settings-actions">
                  <button disabled={loadingModels} onClick={() => void loadModelConfigs()} type="button">
                    <RefreshCw size={15} />
                    刷新
                  </button>
                  <button onClick={clearCurrentConversation} type="button">
                    <Trash2 size={15} />
                    清空
                  </button>
                  <button onClick={deleteCurrentConversation} type="button">
                    <Trash2 size={15} />
                    删除
                  </button>
                </div>

                {modelsError ? (
                  <p className="settings-error">{modelsError}</p>
                ) : (
                  <p className="settings-note">{selectedModelNote}</p>
                )}
              </div>
            </details>

            <div className="profile-strip">
              <span className="profile-avatar">L</span>
              <span>
                <strong>LLM Playground</strong>
                <small>本地会话，不写入数据库</small>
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
                <span>{modelLabel(selectedModelConfig)}</span>
                <ChevronDown size={16} />
              </button>
            </div>

            <div className="topbar-right">
              <button
                className="status-button"
                data-state={selectedModelConfig ? "online" : "idle"}
                type="button"
              >
                <Sparkles size={16} />
                <span>{selectedModelConfig?.protocolType ?? "本地调试"}</span>
              </button>
              <button
                aria-label="刷新模型"
                className="icon-button"
                onClick={() => void loadModelConfigs()}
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
                  {activeMessages.map((message) => (
                    <LlmMessageCard key={message.id} message={message} />
                  ))}
                </div>
              </section>
              {showScrollToBottom ? (
                <button
                  aria-label="回到底部"
                  className="scroll-to-bottom-button"
                  onClick={scrollMessagesToBottom}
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
                <h1>测试一个模型</h1>
                <p>
                  {selectedModelConfig
                    ? modelOptionLabel(selectedModelConfig)
                    : "选择模型配置后开始本地调试。"}
                </p>
                {renderComposer("center")}
                <div className="prompt-row">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => {
                        setInput(prompt)
                        window.requestAnimationFrame(() => textareaRef.current?.focus())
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
    </div>
  )
}
