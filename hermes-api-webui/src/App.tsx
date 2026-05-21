import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ChangeEvent, FormEvent } from 'react'
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  FileText,
  FolderOpen,
  KeyRound,
  Menu,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Search,
  SendHorizontal,
  Server,
  Settings2,
  Sparkles,
  Square,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { ContextUsageDialog } from './components/context-usage-dialog'
import { MessageCard } from './components/message-card'
import {
  checkHermesHealth,
  downloadFile,
  fetchContextWindowInfo,
  fetchHermesModels,
  normalizeBaseUrl,
  streamHermesChat,
  streamHermesResponse,
  uploadFileToWorkspace,
  type ToolCallDelta,
  type ToolProgressEvent,
} from './lib/hermes'
import type {
  ApiMode,
  ChatConversation,
  ChatMessage,
  HealthStatus,
  ModelOption,
  PersistedState,
  ToolCallItem,
  UploadedFile,
  UsageStats,
} from './types'

const STORAGE_KEY = 'hermes-chat-ui:v1'
const DEFAULT_BASE_URL = 'http://127.0.0.1:7891'
const DEFAULT_WORKSPACE_PATH = '/opt/workspace'
const QUICK_PROMPTS = ['生成照片请求', '流式 Markdown 组件库', '网络搜索原理解析']

function createUuidFallback(): string {
  const cryptoApi = globalThis.crypto

  if (cryptoApi?.randomUUID) {
    return cryptoApi.randomUUID()
  }

  if (cryptoApi?.getRandomValues) {
    const bytes = cryptoApi.getRandomValues(new Uint8Array(16))
    bytes[6] = (bytes[6] & 0x0f) | 0x40
    bytes[8] = (bytes[8] & 0x3f) | 0x80
    const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, '0'))
    return [
      hex.slice(0, 4).join(''),
      hex.slice(4, 6).join(''),
      hex.slice(6, 8).join(''),
      hex.slice(8, 10).join(''),
      hex.slice(10, 16).join(''),
    ].join('-')
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function createId(prefix: string): string {
  return `${prefix}-${createUuidFallback()}`
}

function deriveConversationTitle(messages: ChatMessage[]): string {
  const firstUserMessage = messages.find((message) => message.role === 'user')
  const title = firstUserMessage?.content.trim().replace(/\s+/g, ' ')

  if (!title) {
    return '新聊天'
  }

  return title.length > 28 ? `${title.slice(0, 28)}...` : title
}

function createConversation(messages: ChatMessage[] = []): ChatConversation {
  const now = Date.now()
  const createdAt = messages[0]?.createdAt ?? now
  const updatedAt = messages.at(-1)?.createdAt ?? now

  return {
    createdAt,
    id: createId('chat'),
    latestResponseId: undefined,
    messages,
    title: deriveConversationTitle(messages),
    updatedAt,
  }
}

function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

function formatUsagePercent(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return '暂无'
  }

  return `${value.toFixed(value >= 10 ? 1 : 2)}%`
}

function getLatestContextMessage(messages: ChatMessage[]): ChatMessage | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i]
    if (msg?.role === 'assistant' && msg.usage?.contextWindow != null) {
      return msg
    }
  }
  return null
}

function sanitizeConversations(value: unknown): ChatConversation[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value
    .filter((conversation): conversation is Partial<ChatConversation> => {
      return Boolean(
        conversation &&
          typeof conversation === 'object' &&
          Array.isArray((conversation as Partial<ChatConversation>).messages),
      )
    })
    .map((conversation) => ({
      createdAt:
        typeof conversation.createdAt === 'number'
          ? conversation.createdAt
          : Date.now(),
      id:
        typeof conversation.id === 'string' && conversation.id
          ? conversation.id
          : createId('chat'),
      messages: conversation.messages ?? [],
      latestResponseId:
        typeof conversation.latestResponseId === 'string'
          ? conversation.latestResponseId
          : undefined,
      model: typeof conversation.model === 'string' ? conversation.model : undefined,
      title:
        typeof conversation.title === 'string' && conversation.title.trim()
          ? conversation.title
          : deriveConversationTitle(conversation.messages ?? []),
      updatedAt:
        typeof conversation.updatedAt === 'number'
          ? conversation.updatedAt
          : Date.now(),
    }))
}

function getBlankState(): PersistedState {
  const conversation = createConversation()

  return {
    activeConversationId: conversation.id,
    apiBaseUrl: DEFAULT_BASE_URL,
    apiKey: '',
    apiMode: 'chat_completions',
    conversations: [conversation],
    draftModel: '',
    messages: [],
    systemPrompt: '',
    workspacePath: DEFAULT_WORKSPACE_PATH,
  }
}

function getInitialState(): PersistedState {
  if (typeof window === 'undefined') {
    return getBlankState()
  }

  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return getBlankState()
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedState>
    const conversations = sanitizeConversations(parsed.conversations)
    const legacyMessages = Array.isArray(parsed.messages) ? parsed.messages : []
    const nextConversations =
      conversations.length > 0
        ? conversations
        : [createConversation(legacyMessages)]
    const activeConversationId =
      typeof parsed.activeConversationId === 'string' &&
      nextConversations.some(
        (conversation) => conversation.id === parsed.activeConversationId,
      )
        ? parsed.activeConversationId
        : nextConversations[0]?.id

    return {
      activeConversationId,
      apiMode:
        parsed.apiMode === 'responses' ? 'responses' : 'chat_completions',
      apiBaseUrl:
        typeof parsed.apiBaseUrl === 'string' && parsed.apiBaseUrl.trim()
          ? parsed.apiBaseUrl
          : DEFAULT_BASE_URL,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      conversations: nextConversations,
      draftModel: typeof parsed.draftModel === 'string' ? parsed.draftModel : '',
      messages: legacyMessages,
      systemPrompt: typeof parsed.systemPrompt === 'string' ? parsed.systemPrompt : '',
      workspacePath:
        typeof parsed.workspacePath === 'string' && parsed.workspacePath.trim()
          ? parsed.workspacePath
          : DEFAULT_WORKSPACE_PATH,
    }
  } catch {
    return getBlankState()
  }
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
      argumentsText: delta.argumentsChunk ?? '',
      createdAt: Date.now(),
      id: delta.id || createId(`tool-${delta.index}`),
      name: delta.name || `tool #${delta.index + 1}`,
      source: 'tool_call',
      status: 'running',
      streamIndex: delta.index,
      updatedAt: Date.now(),
    })
    return nextToolCalls
  }

  const current = nextToolCalls[existingIndex]
  nextToolCalls[existingIndex] = {
    ...current,
    argumentsText: `${current.argumentsText}${delta.argumentsChunk ?? ''}`,
    anchorOffset: current.anchorOffset ?? anchorOffset,
    id: delta.id || current.id,
    name: delta.name || current.name,
    status: current.status === 'complete' ? 'complete' : 'running',
    updatedAt: Date.now(),
  }

  return nextToolCalls
}

function appendToolProgress(
  toolCalls: ToolCallItem[],
  event: ToolProgressEvent,
  anchorOffset: number,
): ToolCallItem[] {
  const now = Date.now()
  return [
    ...toolCalls,
    {
      anchorOffset,
      argumentsText: '',
      createdAt: now,
      id: event.id || createId('progress'),
      name: event.name,
      preview: [event.emoji, event.label].filter(Boolean).join(' ').trim(),
      source: 'progress',
      status: event.phase === 'error' ? 'error' : 'running',
      updatedAt: now,
    },
  ]
}

function completeToolCalls(toolCalls: ToolCallItem[]): ToolCallItem[] {
  return toolCalls.map((tool) =>
    tool.status === 'running' || tool.status === 'pending'
      ? { ...tool, status: 'complete', updatedAt: Date.now() }
      : tool,
  )
}

function failToolCalls(toolCalls: ToolCallItem[]): ToolCallItem[] {
  return toolCalls.map((tool) =>
    tool.status === 'running' || tool.status === 'pending'
      ? { ...tool, status: 'error', updatedAt: Date.now() }
      : tool,
  )
}

function statusText(status: HealthStatus): string {
  switch (status.state) {
    case 'checking':
      return '检测中'
    case 'online':
      return '在线'
    case 'offline':
      return '离线'
    default:
      return '未检测'
  }
}

function statusIcon(status: HealthStatus) {
  switch (status.state) {
    case 'checking':
      return RefreshCw
    case 'online':
      return Wifi
    case 'offline':
      return WifiOff
    default:
      return Bot
  }
}

function formatConversationTime(value: number): string {
  const date = new Date(value)
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
  }).format(date)
}

function safeNormalizeBaseUrl(value: string): string {
  try {
    return normalizeBaseUrl(value || DEFAULT_BASE_URL)
  } catch {
    return value.trim() || DEFAULT_BASE_URL
  }
}

function buildResponsesConversationHistory(
  messages: ChatMessage[],
): Array<{ content: string; role: 'assistant' | 'user' }> {
  return messages
    .filter((message) => message.role === 'assistant' || message.role === 'user')
    .map((message) => ({
      content: message.content,
      role: message.role,
    }))
}

export default function App() {
  const initialState = useMemo(getInitialState, [])
  const [apiBaseUrl, setApiBaseUrl] = useState(initialState.apiBaseUrl)
  const [apiKey, setApiKey] = useState(initialState.apiKey)
  const [apiMode, setApiMode] = useState<ApiMode>(
    initialState.apiMode ?? 'chat_completions',
  )
  const [draftModel, setDraftModel] = useState(initialState.draftModel)
  const [conversations, setConversations] = useState<ChatConversation[]>(
    initialState.conversations ?? [createConversation(initialState.messages)],
  )
  const [activeConversationId, setActiveConversationId] = useState(
    initialState.activeConversationId,
  )
  const [input, setInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [models, setModels] = useState<ModelOption[]>([])
  const [modelsError, setModelsError] = useState('')
  const [loadingModels, setLoadingModels] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [usageDialogOpen, setUsageDialogOpen] = useState(false)
  const [health, setHealth] = useState<HealthStatus>({
    detail: '尚未检测 Hermes 连接。',
    state: 'idle',
  })
  const [bannerMessage, setBannerMessage] = useState('')
  const [systemPrompt, setSystemPrompt] = useState(initialState.systemPrompt ?? '')
  const [workspacePath, setWorkspacePath] = useState(
    initialState.workspacePath ?? DEFAULT_WORKSPACE_PATH,
  )
  const [pendingFiles, setPendingFiles] = useState<UploadedFile[]>([])
  const [uploadingFiles, setUploadingFiles] = useState<Set<string>>(new Set())
  const abortRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const formRef = useRef<HTMLFormElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const activeConversation = useMemo(
    () =>
      conversations.find(
        (conversation) => conversation.id === activeConversationId,
      ) ?? conversations[0],
    [activeConversationId, conversations],
  )
  const messages = activeConversation?.messages ?? []
  const hasMessages = messages.length > 0
  const normalizedBaseUrl = useMemo(
    () => safeNormalizeBaseUrl(apiBaseUrl),
    [apiBaseUrl],
  )
  const selectedModel = draftModel.trim()
  const canSubmit = Boolean(input.trim()) && Boolean(selectedModel) && !isStreaming
  const StatusIcon = statusIcon(health)
  const filteredConversations = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase()
    const sorted = [...conversations].sort(
      (left, right) => right.updatedAt - left.updatedAt,
    )

    if (!needle) {
      return sorted
    }

    return sorted.filter((conversation) => {
      const haystack = [
        conversation.title,
        ...conversation.messages.map((message) => message.content),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
  }, [conversations, searchTerm])
  const latestContextMessage = useMemo(
    () => getLatestContextMessage(messages),
    [messages],
  )
  const contextIndicator = useMemo(() => {
    const message = latestContextMessage
    const usage = message?.usage

    // Get context window info from usage (returned by /v1/responses)
    const contextLength = usage?.contextWindow ?? 0
    const usedTokens = usage?.contextUsed ?? usage?.promptTokens ?? 0
    const usagePercent = usage?.contextUsagePct ?? null
    const compressionCount = usage?.compressionCount ?? 0

    const showIndicator = apiMode === 'responses' && (usage?.contextWindow != null)

    let status: 'idle' | 'ready' = 'idle'
    let label = '--'
    let summary = '完成一次 /v1/responses 对话后，这里会显示上下文占用。'
    let detail = '悬浮查看当前占用和总上下文长度，点击查看模型用量明细。'
    let interactive = false

    if (usage?.contextWindow != null && usage.contextWindow > 0) {
      status = 'ready'
      label =
        usagePercent === null
          ? 'ctx'
          : usagePercent >= 100
            ? '99+'
            : `${Math.max(0, Math.round(usagePercent))}`
      summary = `${formatCompactNumber(usedTokens)} / ${formatCompactNumber(
        contextLength,
      )} tokens`
      detail = `${formatUsagePercent(usagePercent ?? 0)} · 压缩 ${compressionCount} 次`
      interactive = true
    } else if (apiMode !== 'responses') {
      summary = '当前是 /v1/chat/completions 模式。'
      detail = '切换到 /v1/responses 后，会按每轮 response.id 自动查询。'
    }

    const progress = Math.max(0, Math.min(100, usagePercent ?? 0))
    const style = {
      '--usage-progress': progress,
    } as CSSProperties

    return {
      detail,
      interactive,
      label,
      showIndicator,
      status,
      style,
      summary,
    }
  }, [apiMode, latestContextMessage])

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        activeConversationId: activeConversation?.id,
        apiMode,
        apiBaseUrl,
        apiKey,
        conversations,
        draftModel,
        messages,
        systemPrompt,
        workspacePath,
      }),
    )
  }, [
    activeConversation?.id,
    apiMode,
    apiBaseUrl,
    apiKey,
    conversations,
    draftModel,
    messages,
    systemPrompt,
    workspacePath,
  ])

  useEffect(() => {
    if (hasMessages) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [hasMessages, messages, isStreaming])

  useEffect(() => {
    if (!usageDialogOpen) {
      return
    }

    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setUsageDialogOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [usageDialogOpen])

  useEffect(() => {
    const usage = latestContextMessage?.usage
    const hasData =
      (usage?.contextWindow != null && usage.contextWindow > 0) ||
      usage?.sessionTotalTokens != null
    if (usageDialogOpen && !hasData) {
      setUsageDialogOpen(false)
    }
  }, [latestContextMessage, usageDialogOpen])

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) {
      return
    }

    const minHeight = hasMessages ? 46 : 74
    const maxHeight = hasMessages ? 156 : 190
    textarea.style.height = '0px'
    const nextHeight = Math.min(Math.max(textarea.scrollHeight, minHeight), maxHeight)
    textarea.style.height = `${nextHeight}px`
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden'
  }, [hasMessages, input])

  function updateConversationMessages(
    conversationId: string,
    updater: (messages: ChatMessage[]) => ChatMessage[],
    options?: {
      latestResponseId?: string
      model?: string
    },
  ) {
    setConversations((currentConversations) =>
      currentConversations.map((conversation) => {
        if (conversation.id !== conversationId) {
          return conversation
        }

        const nextMessages = updater(conversation.messages)
        return {
          ...conversation,
          latestResponseId:
            options?.latestResponseId ?? conversation.latestResponseId,
          messages: nextMessages,
          model: options?.model || conversation.model,
          title:
            conversation.messages.length === 0
              ? deriveConversationTitle(nextMessages)
              : conversation.title,
          updatedAt: Date.now(),
        }
      }),
    )
  }

  async function runHealthCheck() {
    setHealth({
      detail: `正在检测 ${normalizedBaseUrl} ...`,
      state: 'checking',
    })

    try {
      const status = await checkHermesHealth(apiBaseUrl, apiKey)
      setHealth({
        checkedAt: Date.now(),
        detail: `Health 返回：${status}`,
        state: 'online',
      })
      setBannerMessage('')
    } catch (error) {
      setHealth({
        checkedAt: Date.now(),
        detail: error instanceof Error ? error.message : '检测失败',
        state: 'offline',
      })
    }
  }

  async function loadModels() {
    setLoadingModels(true)
    setModelsError('')

    try {
      const nextModels = await fetchHermesModels(apiBaseUrl, apiKey)
      setModels(nextModels)
      if (!selectedModel && nextModels[0]) {
        setDraftModel(nextModels[0].id)
      }
    } catch (error) {
      setModels([])
      setModelsError(error instanceof Error ? error.message : '模型拉取失败')
    } finally {
      setLoadingModels(false)
    }
  }

  async function refreshConnection() {
    await runHealthCheck()
    await loadModels()
  }

  function startNewConversation() {
    if (isStreaming) {
      stopStreaming()
    }

    const existingEmptyConversation = conversations.find(
      (conversation) => conversation.messages.length === 0,
    )

    if (existingEmptyConversation) {
      setActiveConversationId(existingEmptyConversation.id)
    } else {
      const conversation = createConversation()
      setConversations((currentConversations) => [
        conversation,
        ...currentConversations,
      ])
      setActiveConversationId(conversation.id)
    }

    setBannerMessage('')
    setInput('')
    setSidebarOpen(false)
    window.requestAnimationFrame(() => textareaRef.current?.focus())
  }

  function selectConversation(conversationId: string) {
    setActiveConversationId(conversationId)
    setBannerMessage('')
    setInput('')
    setSidebarOpen(false)
  }

  function clearHistory() {
    if (isStreaming) {
      stopStreaming()
    }

    const conversation = createConversation()
    setConversations([conversation])
    setActiveConversationId(conversation.id)
    setInput('')
    setBannerMessage('本地聊天记录已清空。')
  }

  function stopStreaming() {
    abortRef.current?.abort()
    abortRef.current = null
    setIsStreaming(false)
  }

  function getConversationWorkspacePath(): string {
    const convWsPath = activeConversation?.workspacePath
    if (convWsPath) return convWsPath
    return `${workspacePath}/${activeConversation?.id ?? 'default'}`
  }

  async function handleFileUpload(file: File) {
    const fileId = createId('upload')
    setUploadingFiles((prev) => new Set(prev).add(fileId))
    try {
      const targetPath = getConversationWorkspacePath()
      const result = await uploadFileToWorkspace(
        apiBaseUrl,
        apiKey,
        file,
        targetPath,
        true,
      )
      setPendingFiles((prev) => [
        ...prev,
        {
          id: createId('file'),
          name: result.filename,
          serverPath: result.path,
          size: result.size,
        },
      ])
    } catch (error) {
      setBannerMessage(
        `文件上传失败: ${error instanceof Error ? error.message : '未知错误'}`,
      )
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = input.trim()

    if (!content || isStreaming) {
      return
    }

    if (!selectedModel) {
      setBannerMessage('请先选择或填写一个模型。')
      return
    }

    const conversation = activeConversation ?? createConversation()
    const conversationId = conversation.id
    const currentMessages = conversation.messages
    const conversationExists = conversations.some(
      (item) => item.id === conversationId,
    )

    setBannerMessage('')
    setActiveConversationId(conversationId)

    // Build user content: prepend file info if files are pending
    let userContent = content
    const filesToInclude = pendingFiles.length > 0 ? [...pendingFiles] : []
    if (filesToInclude.length > 0) {
      const targetPath = getConversationWorkspacePath()
      const fileLines = filesToInclude
        .map((f) => `用户已上传文件${f.name}至${f.serverPath || targetPath}目录`)
        .join('\n')
      userContent = `${fileLines}\n${content}`
    }

    const userMessage: ChatMessage = {
      content: userContent,
      createdAt: Date.now(),
      id: createId('user'),
      role: 'user',
      toolCalls: [],
    }

    const assistantMessageId = createId('assistant')
    const assistantMessage: ChatMessage = {
      content: '',
      createdAt: Date.now(),
      id: assistantMessageId,
      model: selectedModel,
      reasoning: '',
      role: 'assistant',
      streaming: true,
      toolCalls: [],
    }

    const nextMessages = [...currentMessages, userMessage, assistantMessage]
    setConversations((currentConversations) => {
      if (!conversationExists) {
        return [
          {
            ...conversation,
            latestResponseId:
              apiMode === 'responses'
                ? conversation.latestResponseId
                : undefined,
            messages: nextMessages,
            model: selectedModel,
            title: deriveConversationTitle(nextMessages),
            updatedAt: Date.now(),
          },
          ...currentConversations,
        ]
      }

      return currentConversations.map((item) =>
        item.id === conversationId
          ? {
              ...item,
              latestResponseId:
                apiMode === 'responses' ? item.latestResponseId : undefined,
              messages: nextMessages,
              model: selectedModel,
              title:
                item.messages.length === 0
                  ? deriveConversationTitle(nextMessages)
                  : item.title,
              updatedAt: Date.now(),
            }
          : item,
      )
    })
    setInput('')
    setPendingFiles([])
    setIsStreaming(true)
    window.requestAnimationFrame(() => textareaRef.current?.focus())

    const abortController = new AbortController()
    abortRef.current = abortController
    let resolvedResponseId: string | undefined

    try {
      const callbacks = {
        onContentDelta: (delta: string) => {
          updateConversationMessages(conversationId, (currentMessages) =>
            withUpdatedMessage(
              currentMessages,
              assistantMessageId,
              (message) => ({
                ...message,
                content: `${message.content}${delta}`,
              }),
            ),
          )
        },
        onReasoningDelta: (delta: string) => {
          updateConversationMessages(conversationId, (currentMessages) =>
            withUpdatedMessage(
              currentMessages,
              assistantMessageId,
              (message) => ({
                ...message,
                reasoning: `${message.reasoning ?? ''}${delta}`,
              }),
            ),
          )
        },
        onToolCallDelta: (delta: ToolCallDelta) => {
          updateConversationMessages(conversationId, (currentMessages) =>
            withUpdatedMessage(
              currentMessages,
              assistantMessageId,
              (message) => ({
                ...message,
                toolCalls: mergeToolCallDelta(
                  message.toolCalls,
                  delta,
                  message.content.length,
                ),
              }),
            ),
          )
        },
        onToolProgress: (toolEvent: ToolProgressEvent) => {
          updateConversationMessages(conversationId, (currentMessages) =>
            withUpdatedMessage(
              currentMessages,
              assistantMessageId,
              (message) => ({
                ...message,
                toolCalls: appendToolProgress(
                  message.toolCalls,
                  toolEvent,
                  message.content.length,
                ),
              }),
            ),
          )
        },
        onUsage: (usage: UsageStats) => {
          updateConversationMessages(conversationId, (currentMessages) =>
            withUpdatedMessage(
              currentMessages,
              assistantMessageId,
              (message) => ({
                ...message,
                usage,
              }),
            ),
          )
        },
        onResponseId: (responseId: string) => {
          resolvedResponseId = responseId
          updateConversationMessages(
            conversationId,
            (currentMessages) =>
              withUpdatedMessage(
                currentMessages,
                assistantMessageId,
                (message) => ({
                  ...message,
                  responseId,
                }),
              ),
            { latestResponseId: responseId },
          )
        },
      }

      if (apiMode === 'responses') {
        const previousResponseId = conversation.latestResponseId
        const fallbackConversationHistory =
          previousResponseId || currentMessages.length === 0
            ? undefined
            : buildResponsesConversationHistory(currentMessages)

        await streamHermesResponse(
          apiBaseUrl,
          apiKey,
          {
            conversationHistory: fallbackConversationHistory,
            input: content,
            model: selectedModel,
            previousResponseId,
            signal: abortController.signal,
            instructions: systemPrompt.trim() || undefined,
          },
          callbacks,
        )
      } else {
        await streamHermesChat(
          apiBaseUrl,
          apiKey,
          {
            messages: nextMessages
              .filter((message) => message.id !== assistantMessageId)
              .map((message) => ({
                content: message.content,
                role: message.role,
              })),
            model: selectedModel,
            signal: abortController.signal,
          },
          callbacks,
        )
      }

      updateConversationMessages(conversationId, (currentMessages) =>
        withUpdatedMessage(currentMessages, assistantMessageId, (message) => ({
          ...message,
          content:
            message.content ||
            (message.toolCalls.length > 0
              ? '工具调用已完成。'
              : '未返回可显示的文本内容。'),
          streaming: false,
          toolCalls: completeToolCalls(message.toolCalls),
        })),
      )

      if (apiMode === 'responses' && resolvedResponseId) {
        void fetchContextWindowInfo(apiBaseUrl, apiKey, resolvedResponseId)
          .then((ctx) => {
            if (!ctx) return
            updateConversationMessages(conversationId, (currentMessages) =>
              withUpdatedMessage(currentMessages, assistantMessageId, (message) => ({
                ...message,
                usage: message.usage
                  ? { ...message.usage, ...ctx }
                  : { promptTokens: 0, completionTokens: 0, totalTokens: 0, ...ctx },
              })),
            )
          })
          .catch(() => {
            // context endpoint is optional, don't fail the turn
          })
      }

    } catch (error) {
      const wasAborted = abortController.signal.aborted
      updateConversationMessages(conversationId, (currentMessages) =>
        withUpdatedMessage(currentMessages, assistantMessageId, (message) => ({
          ...message,
          error: wasAborted
            ? '本次响应已停止。'
            : error instanceof Error
              ? error.message
              : '请求失败',
          streaming: false,
          toolCalls: failToolCalls(message.toolCalls),
        })),
      )
    } finally {
      if (abortRef.current === abortController) {
        abortRef.current = null
      }
      setIsStreaming(false)
    }
  }

  function handleModelSelect(event: ChangeEvent<HTMLSelectElement>) {
    if (event.target.value) {
      setDraftModel(event.target.value)
    }
  }

  function handleDrop(event: React.DragEvent) {
    event.preventDefault()
    event.stopPropagation()
    const files = Array.from(event.dataTransfer.files)
    for (const file of files) {
      void handleFileUpload(file)
    }
  }

  function handleDragOver(event: React.DragEvent) {
    event.preventDefault()
    event.stopPropagation()
  }

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files
    if (!files) return
    for (const file of Array.from(files)) {
      void handleFileUpload(file)
    }
    event.target.value = ''
  }

  function renderComposer(placement: 'center' | 'dock') {
    const hasPendingFiles = pendingFiles.length > 0 || uploadingFiles.size > 0
    return (
      <form
        className={`composer composer-${placement}`}
        onSubmit={handleSubmit}
        ref={formRef}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        <div className="composer-shell">
          {hasPendingFiles ? (
            <div className="pending-files-row">
              {pendingFiles.map((file) => (
                <span className="pending-file-chip" key={file.id}>
                  <FileText size={14} />
                  <span className="pending-file-name">{file.name}</span>
                  <button
                    className="pending-file-remove"
                    onClick={() => removePendingFile(file.id)}
                    type="button"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              {Array.from(uploadingFiles).map((fileId) => (
                <span className="pending-file-chip uploading" key={fileId}>
                  <RefreshCw size={14} />
                  <span>上传中...</span>
                </span>
              ))}
            </div>
          ) : null}

          <textarea
            aria-label="Message Hermes"
            className="composer-input"
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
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
              <label
                aria-label="上传文件"
                className="icon-button composer-tool-button"
                title="上传文件到工作目录"
              >
                <Plus size={18} />
                <input
                  className="file-upload-hidden"
                  multiple
                  onChange={handleFileSelect}
                  type="file"
                />
              </label>
              <label className="composer-model">
                <Sparkles size={16} />
                <select
                  aria-label="选择模型"
                  onChange={handleModelSelect}
                  value={
                    models.some((model) => model.id === selectedModel)
                      ? selectedModel
                      : ''
                  }
                >
                  <option value="">
                    {selectedModel || (loadingModels ? '加载中' : '选择模型')}
                  </option>
                  {models.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </label>

              {contextIndicator.showIndicator ? (
                <button
                  aria-label="查看上下文与模型用量详情"
                  aria-disabled={!contextIndicator.interactive}
                  className="context-indicator-button"
                  data-status={contextIndicator.status}
                  onClick={() => {
                    if (contextIndicator.interactive) {
                      setUsageDialogOpen(true)
                    }
                  }}
                  style={contextIndicator.style}
                  type="button"
                >
                  <span className="context-indicator-ring">
                    <span aria-hidden="true" className="context-indicator-core" />
                  </span>
                  <span className="context-indicator-tooltip" role="tooltip">
                    <strong>上下文占用</strong>
                    <span>{contextIndicator.summary}</span>
                    <span>{contextIndicator.detail}</span>
                  </span>
                </button>
              ) : null}
            </div>

            <div className="composer-actions">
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
        </div>
      </form>
    )
  }

  return (
    <div className={`app-frame ${sidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}>
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'is-visible' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`chat-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand-lockup">
            <span className="brand-mark">
              <Bot size={19} />
            </span>
            <span>Hermes</span>
          </div>
          <button
            aria-label="关闭侧栏"
            className="icon-button mobile-only"
            onClick={() => setSidebarOpen(false)}
            type="button"
          >
            <X size={18} />
          </button>
          <button
            aria-label="收起侧栏"
            className="icon-button desktop-only"
            onClick={() => setSidebarCollapsed(true)}
            type="button"
          >
            <PanelLeftClose size={18} />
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
              onChange={(event) => setSearchTerm(event.target.value)}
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
                    conversation.id === activeConversation?.id ? 'is-active' : ''
                  }`}
                  key={conversation.id}
                  onClick={() => selectConversation(conversation.id)}
                  type="button"
                >
                  <span className="history-title">{conversation.title}</span>
                  <span className="history-meta">
                    {conversation.messages.length} 条 ·{' '}
                    {formatConversationTime(conversation.updatedAt)}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="sidebar-footer">
          <details className="settings-panel">
            <summary>
              <Settings2 size={17} />
              <span>连接设置</span>
            </summary>

            <div className="settings-stack">
              <label className="settings-field">
                <span>
                  <Server size={14} />
                  Hermes API
                </span>
                <input
                  onChange={(event) => setApiBaseUrl(event.target.value)}
                  placeholder="http://127.0.0.1:7891"
                  value={apiBaseUrl}
                />
              </label>

              <label className="settings-field">
                <span>
                  <KeyRound size={14} />
                  API Key
                </span>
                <input
                  autoComplete="off"
                  onChange={(event) => setApiKey(event.target.value)}
                  placeholder="sk-... 或 Bearer xxxxx"
                  type="password"
                  value={apiKey}
                />
              </label>

              <label className="settings-field">
                <span>
                  <Sparkles size={14} />
                  系统提示词
                </span>
                <input
                  onChange={(event) => setSystemPrompt(event.target.value)}
                  placeholder="例如：你是一个有用的助手..."
                  value={systemPrompt}
                />
              </label>

              <label className="settings-field">
                <span>
                  <FolderOpen size={14} />
                  工作目录
                </span>
                <input
                  onChange={(event) => setWorkspacePath(event.target.value)}
                  placeholder="/opt/workspace"
                  value={workspacePath}
                />
              </label>

              <label className="settings-field">
                <span>
                  <Sparkles size={14} />
                  当前模型
                </span>
                <input
                  onChange={(event) => setDraftModel(event.target.value)}
                  placeholder="例如：gpt-4.1 / qwen / hermes"
                  value={draftModel}
                />
              </label>

              <label className="settings-field">
                <span>
                  <Bot size={14} />
                  接口模式
                </span>
                <select
                  onChange={(event) =>
                    setApiMode(event.target.value as ApiMode)
                  }
                  value={apiMode}
                >
                  <option value="chat_completions">
                    /v1/chat/completions
                  </option>
                  <option value="responses">/v1/responses</option>
                </select>
              </label>

              <div className="settings-actions">
                <button onClick={refreshConnection} type="button">
                  <RefreshCw size={15} />
                  刷新
                </button>
                <button onClick={clearHistory} type="button">
                  <Trash2 size={15} />
                  清空
                </button>
              </div>

              {modelsError ? (
                <p className="settings-error">{modelsError}</p>
              ) : null}

              <div className="settings-note-stack">
                <p className="settings-note">{`Hermes: ${normalizedBaseUrl}`}</p>
              </div>
            </div>
          </details>

          <div className="profile-strip">
            <span className="profile-avatar">H</span>
            <span>
              <strong>Hermes WebUI</strong>
              <small>Local</small>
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
            {sidebarCollapsed ? (
              <button
                aria-label="显示侧栏"
                className="icon-button desktop-only"
                onClick={() => setSidebarCollapsed(false)}
                type="button"
              >
                <PanelLeftOpen size={19} />
              </button>
            ) : null}
            <button className="model-menu-button" type="button">
              <span>{selectedModel || 'Hermes Chat'}</span>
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
              onClick={loadModels}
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
            <section className="message-stage">
              <div className="message-list">
                {messages.map((message) => (
                  <MessageCard
                    key={message.id}
                    message={message}
                    onDownloadFile={(fileName) => {
                      void downloadFile(
                        apiBaseUrl,
                        apiKey,
                        workspacePath,
                        fileName,
                      )
                    }}
                  />
                ))}
                <div ref={bottomRef} />
              </div>
            </section>
            <footer className="docked-composer">{renderComposer('dock')}</footer>
          </>
        ) : (
          <section className="new-chat-stage">
            <div className="new-chat-inner">
              <h1>你在忙什么？</h1>
              {renderComposer('center')}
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

      <ContextUsageDialog
        message={latestContextMessage}
        onClose={() => setUsageDialogOpen(false)}
        open={usageDialogOpen}
      />
    </div>
  )
}
