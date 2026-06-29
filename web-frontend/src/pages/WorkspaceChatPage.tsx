import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Download, FileText, Paperclip, SendHorizontal, Square } from 'lucide-react'
import { MessageCard } from '@/components/chat/message-card'
import { ContextUsageDialog } from '@/components/chat/context-usage-dialog'
import { useWorkspaceLayout } from '@/components/workspace/WorkspaceLayout'
import {
  streamChat,
  listConversations,
  createConversation,
  getConversationDetail,
  uploadWorkspaceFile,
  downloadWorkspaceFile,
  listWorkspaceFiles,
} from '@/api/chat-api'
import { useChatStore } from '@/store/chat-store'
import type { ChatConversation, ChatMessage, UsageStats, WebCreditUsageVO } from '@/types/chat'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function withUpdatedMessage(
  messages: ChatMessage[],
  messageId: string,
  updater: (msg: ChatMessage) => ChatMessage,
): ChatMessage[] {
  return messages.map((m) => (m.id === messageId ? updater({ ...m }) : { ...m }))
}

function mergeServerMessages(localMessages: ChatMessage[], serverMessages: ChatMessage[]) {
  const serverById = new Set(serverMessages.map((message) => message.id))
  const optimisticMessages = localMessages.filter(
    (message) => {
      if (serverById.has(message.id)) return false
      if (message.streaming) return true
      const hasMatchingServerMessage = serverMessages.some(
        (serverMessage) =>
          serverMessage.role === message.role && serverMessage.content === message.content,
      )
      return !hasMatchingServerMessage && (
        serverMessages.length === 0 ||
        message.id.endsWith('-user') ||
        message.id.endsWith('-assistant')
      )
    },
  )

  return [...serverMessages, ...optimisticMessages].sort((a, b) => a.createdAt - b.createdAt)
}

const CREDIT_USAGE_FIELDS = [
  'inputCredits',
  'outputCredits',
  'cacheReadCredits',
  'cacheWriteCredits',
  'totalCredits',
] as const

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined
  if (typeof value !== 'string' || value.trim() === '') return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

function toCreditUsage(value: unknown): WebCreditUsageVO | undefined {
  if (!value || typeof value !== 'object') return undefined
  const source = value as Record<string, unknown>
  const usage: WebCreditUsageVO = {}

  for (const field of CREDIT_USAGE_FIELDS) {
    const fieldValue = source[field]
    if (typeof fieldValue === 'number' || typeof fieldValue === 'string') {
      usage[field] = fieldValue
    }
  }

  return CREDIT_USAGE_FIELDS.some((field) => usage[field] != null) ? usage : undefined
}

function withTotalCreditFallback(
  usage: WebCreditUsageVO | undefined,
  totalCredits: number | string | undefined,
): WebCreditUsageVO | undefined {
  if (usage) return usage
  return totalCredits != null ? { totalCredits } : undefined
}

function hasCreditUsage(usage: WebCreditUsageVO | undefined): boolean {
  return Boolean(usage && CREDIT_USAGE_FIELDS.some((field) => usage[field] != null))
}

function hasUsageDetails(message: ChatMessage): boolean {
  return Boolean(
    message.usage ||
      hasCreditUsage(message.turnCreditUsage) ||
      hasCreditUsage(message.conversationCreditUsage),
  )
}

function buildUsageStats(dataObj: Record<string, unknown>): UsageStats {
  const contextLength = toNumber(dataObj.contextLength)
  const contextUsagePercent = toNumber(dataObj.contextUsagePercent)

  return {
    promptTokens: toNumber(dataObj.inputTokens) ?? 0,
    completionTokens: toNumber(dataObj.outputTokens) ?? 0,
    totalTokens: toNumber(dataObj.totalTokens) ?? 0,
    cacheReadTokens: toNumber(dataObj.cacheReadTokens),
    cacheWriteTokens: toNumber(dataObj.cacheWriteTokens),
    reasoningTokens: toNumber(dataObj.reasoningTokens),
    contextWindow: contextLength,
    contextUsed:
      contextLength != null && contextUsagePercent != null
        ? Math.round((contextLength * contextUsagePercent) / 100)
        : undefined,
    contextUsagePct: contextUsagePercent,
  }
}

function parseTime(value: string | undefined): number | undefined {
  if (!value) return undefined
  const timestamp = new Date(value).getTime()
  return Number.isFinite(timestamp) ? timestamp : undefined
}

export default function WorkspaceChatPage() {
  const { id: conversationIdParam } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { refreshCreditBalance } = useWorkspaceLayout()
  const {
    conversations,
    activeConversationId,
    isStreaming,
    pendingFiles,
    createConversation: storeCreateConversation,
    setActiveConversation,
    updateConversation,
    setStreaming,
    addPendingFile,
    removePendingFile,
    addUploadingFile,
    removeUploadingFile,
    clearPendingFiles,
    setConversationFiles,
    upsertConversationFile,
    syncConversations,
    updateMessages,
  } = useChatStore()

  const [input, setInput] = useState('')
  const [workspaceError, setWorkspaceError] = useState<string | null>(null)
  const [conversationListLoaded, setConversationListLoaded] = useState(false)
  const [contextUsageMessage, setContextUsageMessage] = useState<ChatMessage | null>(null)
  const [contextDialogOpen, setContextDialogOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Load conversations on mount
  useEffect(() => {
    setConversationListLoaded(false)
    listConversations()
      .then((summaries) => {
        const convs: ChatConversation[] = summaries.map((s) => {
          const createdAt = parseTime(s.createdAt ?? s.createTime) ?? Date.now()
          return {
            id: String(s.id),
            title: s.title,
            messages: [],
            createdAt,
            latestResponseId: s.latestResponseId,
            updatedAt: parseTime(s.lastMessageAt) ?? createdAt,
            model: s.model,
            totalCreditUsage: s.totalCreditUsage,
            totalCredits: s.totalCredits,
          }
        })
        syncConversations(convs)
      })
      .catch(() => {})
      .finally(() => setConversationListLoaded(true))
  }, [syncConversations])

  const refreshConversationFiles = useCallback(
    async (id: string) => {
      const files = await listWorkspaceFiles(id)
      setConversationFiles(id, files)
    },
    [setConversationFiles],
  )

  // Load conversation detail when selected
  const loadConversationDetail = useCallback(
    async (id: string) => {
      try {
        setContextUsageMessage(null)
        const detail = await getConversationDetail(id)
        const messages: ChatMessage[] = detail.messages.map((m) => ({
          id: `msg-${m.id}`,
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.content || '',
          createdAt: m.createTime ? new Date(m.createTime).getTime() : Date.now(),
          model: m.model,
          reasoning: m.reasoningContent,
          responseId: m.responseId,
          usageStatus: m.usageStatus,
          turnCreditUsage: m.turnCreditUsage,
          conversationCreditUsage: m.conversationCreditUsage,
          creditUsageStatus: m.creditUsageStatus,
          files: m.files,
          toolCalls: (m.toolCalls ?? []).map((tc) => ({
            anchorOffset: tc.anchorOffset,
            id: tc.id,
            name: tc.name,
            preview: tc.preview,
            argumentsText: tc.argumentsText,
            createdAt: tc.createdAt,
            updatedAt: tc.updatedAt,
            source: tc.source as 'tool_call' | 'progress',
            status: tc.status as 'pending' | 'running' | 'complete' | 'error',
            streamIndex: tc.streamIndex,
          })),
          error: m.errorMessage,
          usage: m.totalTokens != null
            ? {
                promptTokens: m.inputTokens ?? 0,
                completionTokens: m.outputTokens ?? 0,
                totalTokens: m.totalTokens ?? 0,
                cacheReadTokens: m.cacheReadTokens,
                cacheWriteTokens: m.cacheWriteTokens,
                reasoningTokens: m.reasoningTokens,
                contextWindow: m.contextLength,
                contextUsed:
                  m.contextLength != null && m.contextUsagePercent != null
                    ? Math.round((m.contextLength * m.contextUsagePercent) / 100)
                    : undefined,
                contextUsagePct: m.contextUsagePercent,
              }
            : undefined,
        }))
        const latestUsageMessage = [...messages].reverse().find(hasUsageDetails)
        const detailCreditUsage = withTotalCreditFallback(
          detail.totalCreditUsage,
          detail.totalCredits,
        )

        updateConversation(id, (conv) => ({
          ...conv,
          title: detail.title || conv.title,
          model: detail.model ?? conv.model,
          latestResponseId: detail.latestResponseId ?? conv.latestResponseId,
          totalCreditUsage: detail.totalCreditUsage ?? conv.totalCreditUsage,
          totalCredits: detail.totalCredits ?? conv.totalCredits,
          messages: mergeServerMessages(conv.messages, messages),
        }))
        setContextUsageMessage(
          latestUsageMessage
            ? {
                ...latestUsageMessage,
                conversationCreditUsage:
                  latestUsageMessage.conversationCreditUsage ?? detailCreditUsage,
              }
            : detailCreditUsage
              ? {
                  id: `conversation-${id}-credit-usage`,
                  role: 'assistant',
                  content: '',
                  createdAt: Date.now(),
                  toolCalls: [],
                  conversationCreditUsage: detailCreditUsage,
                }
              : null,
        )
        await refreshConversationFiles(id)
      } catch {
        // Silent fail
      }
    },
    [refreshConversationFiles, updateConversation],
  )

  // Select conversation from URL param or store
  useEffect(() => {
    if (conversationIdParam) {
      setActiveConversation(conversationIdParam)
      void loadConversationDetail(conversationIdParam)
    }
  }, [conversationIdParam, setActiveConversation, loadConversationDetail])

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [activeConversationId, conversations])

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`
    }
  }, [input])

  const activeConversation = conversations.find((c) => c.id === activeConversationId)

  const createAndOpenConversation = useCallback(async () => {
    try {
      setWorkspaceError(null)
      const summary = await createConversation()
      const createdAt = parseTime(summary.createdAt ?? summary.createTime) ?? Date.now()
      const conv: ChatConversation = {
        id: String(summary.id),
        title: summary.title,
        messages: [],
        createdAt,
        updatedAt: Date.now(),
        model: summary.model,
        totalCreditUsage: summary.totalCreditUsage,
        totalCredits: summary.totalCredits,
      }
      storeCreateConversation(conv)
      navigate(`/workspace/chat/${conv.id}`)
      return conv.id
    } catch (error) {
      const message = error instanceof Error ? error.message : '创建会话失败，请稍后重试'
      setWorkspaceError(message)
      return null
    }
  }, [navigate, storeCreateConversation])

  useEffect(() => {
    if (!conversationListLoaded) {
      return
    }
    if (conversationIdParam || activeConversationId) {
      return
    }
    if (conversations.length > 0) {
      const latest = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt)[0]
      if (latest) {
        navigate(`/workspace/chat/${latest.id}`, { replace: true })
      }
      return
    }
    void createAndOpenConversation()
  }, [
    activeConversationId,
    conversations,
    conversationListLoaded,
    conversationIdParam,
    createAndOpenConversation,
    navigate,
  ])

  async function handleFileUpload(file: File) {
    const conversationId = activeConversationId ?? await createAndOpenConversation()
    if (!conversationId) return
    const fileId = generateId()
    addUploadingFile(fileId)
    try {
      setWorkspaceError(null)
      const result = await uploadWorkspaceFile(
        conversationId,
        file,
      )
      addPendingFile({
        id: String(result.id),
        name: result.displayName,
        relativePath: result.relativePath,
        size: result.size ?? file.size,
        mimeType: result.mimeType,
      })
      upsertConversationFile(conversationId, {
        ...result,
        fileRole: result.fileRole ?? 'UPLOAD',
      })
      void refreshConversationFiles(conversationId)
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : '文件上传失败，请稍后重试')
    } finally {
      removeUploadingFile(fileId)
    }
  }

  async function handleDownloadFile(fileName: string) {
    if (!activeConversationId) return
    try {
      setWorkspaceError(null)
      await downloadWorkspaceFile(activeConversationId, fileName)
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : '文件下载失败')
    }
  }

  async function handleSubmit() {
    if (isStreaming) return
    const trimmedInput = input.trim()
    if (!trimmedInput && pendingFiles.length === 0) return

    const conversationId = activeConversationId ?? await createAndOpenConversation()
    if (!conversationId) return
    const fileId = crypto.randomUUID()

    // Build message content
    let content = trimmedInput
    if (pendingFiles.length > 0) {
      const fileInfo = pendingFiles
        .map((f) => `用户已上传文件：${f.name}（${f.relativePath}）`)
        .join('\n')
      content = content ? `${fileInfo}\n${content}` : fileInfo
    }

    const userMessageId = `msg-${fileId}-user`
    const assistantMessageId = `msg-${fileId}-assistant`

    // Create user message
    const userMessage: ChatMessage = {
      id: userMessageId,
      role: 'user',
      content,
      createdAt: Date.now(),
      toolCalls: [],
    }

    // Create assistant message (streaming)
    const assistantMessage: ChatMessage = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
      streaming: true,
      toolCalls: [],
    }

    // Add both messages
    updateMessages(conversationId, (msgs) => [...msgs, userMessage, assistantMessage])

    // Update conversation title from first message
    const conv = conversations.find((c) => c.id === conversationId)
    if (conv && conv.title === '新会话' && trimmedInput) {
      updateConversation(conversationId, (c) => ({
        ...c,
        title: trimmedInput.slice(0, 40),
      }))
    }

    setStreaming(true)
    setInput('')
    clearPendingFiles()

    const controller = new AbortController()
    abortRef.current = controller

    try {
      setWorkspaceError(null)
      await streamChat(
        conversationId,
        content,
        controller.signal,
        (event, data) => {
          if (event === 'done') return

          const dataObj = data as Record<string, unknown>

          if (event === 'response.output_text.delta' && dataObj?.delta) {
            updateMessages(conversationId, (msgs) =>
              withUpdatedMessage(msgs, assistantMessageId, (msg) => ({
                ...msg,
                content: `${msg.content}${dataObj.delta}`,
              })),
            )
          }

          if (event === 'response.output_item.done' || event === 'response.output_item.added') {
            // Handle tool calls
            const item = dataObj?.item as Record<string, unknown> | undefined
            if (item?.type === 'function_call' || item?.type === 'function_call_output') {
              updateMessages(conversationId, (msgs) =>
                withUpdatedMessage(msgs, assistantMessageId, (msg) => {
                  const existingTool = msg.toolCalls.find(
                    (tc) => tc.id === (item.id as string) || tc.streamIndex === item.index,
                  )
                  if (existingTool) {
                    return {
                      ...msg,
                      toolCalls: msg.toolCalls.map((tc) =>
                        tc === existingTool
                          ? {
                              ...tc,
                              argumentsText: (tc.argumentsText || '') + (item.argumentsChunk ?? ''),
                              updatedAt: Date.now(),
                            }
                          : tc,
                      ),
                    }
                  }
                  return {
                    ...msg,
                    toolCalls: [
                      ...msg.toolCalls,
                      {
                        id: (item.id as string) ?? `tool-${msg.toolCalls.length}`,
                        name: (item.name as string) ?? 'unknown',
                        preview: (item.preview as string) ?? (item.label as string) ?? '',
                        argumentsText: (item.argumentsChunk as string) ?? (item.arguments as string) ?? '',
                        createdAt: Date.now(),
                        updatedAt: Date.now(),
                        source: item.type === 'function_call_output' ? 'progress' : 'tool_call',
                        status: 'running',
                        anchorOffset: msg.content.length,
                        streamIndex: item.index as number | undefined,
                      },
                    ],
                  }
                }),
              )
            }
          }

          if (event === 'agent.error' && dataObj?.error) {
            updateMessages(conversationId, (msgs) =>
              withUpdatedMessage(msgs, assistantMessageId, (msg) => ({
                ...msg,
                error: String(dataObj.error),
                streaming: false,
              })),
            )
          }

          if (event === 'agent.context_usage' && dataObj) {
            const usage = buildUsageStats(dataObj)
            const turnCreditUsage = toCreditUsage(dataObj.turnCreditUsage)
            const conversationCreditUsage = toCreditUsage(dataObj.conversationCreditUsage)
            const usageStatus =
              typeof dataObj.usageStatus === 'string' ? dataObj.usageStatus : undefined
            const creditUsageStatus =
              typeof dataObj.creditUsageStatus === 'string'
                ? dataObj.creditUsageStatus
                : undefined

            const nextContextUsageMessage: ChatMessage = {
              id: assistantMessageId,
              role: 'assistant',
              content: '',
              createdAt: Date.now(),
              toolCalls: [],
              usage,
              usageStatus,
              turnCreditUsage,
              conversationCreditUsage,
              creditUsageStatus,
            }

            setContextUsageMessage(nextContextUsageMessage)
            updateMessages(conversationId, (msgs) =>
              withUpdatedMessage(msgs, assistantMessageId, (msg) => ({
                ...msg,
                usage,
                usageStatus: usageStatus ?? msg.usageStatus,
                turnCreditUsage: turnCreditUsage ?? msg.turnCreditUsage,
                conversationCreditUsage:
                  conversationCreditUsage ?? msg.conversationCreditUsage,
                creditUsageStatus: creditUsageStatus ?? msg.creditUsageStatus,
              })),
            )
            if (conversationCreditUsage) {
              updateConversation(conversationId, (conv) => ({
                ...conv,
                totalCreditUsage: conversationCreditUsage,
                totalCredits: conversationCreditUsage.totalCredits ?? conv.totalCredits,
              }))
            }
          }

          if (event === 'response.completed') {
            // Mark streaming done, complete tool calls
            updateMessages(conversationId, (msgs) =>
              withUpdatedMessage(msgs, assistantMessageId, (msg) => ({
                ...msg,
                streaming: false,
                toolCalls: msg.toolCalls.map((tc) =>
                  tc.status === 'pending' || tc.status === 'running'
                    ? { ...tc, status: 'complete' as const, updatedAt: Date.now() }
                    : tc,
                ),
                responseId:
                  ((dataObj.response as Record<string, unknown> | undefined)?.id as string | undefined) ??
                  msg.responseId,
              })),
            )
          }
        },
      )
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setWorkspaceError(err.message)
        updateMessages(conversationId, (msgs) =>
          withUpdatedMessage(msgs, assistantMessageId, (msg) => ({
            ...msg,
            error: `流式请求失败: ${err.message}`,
            streaming: false,
          })),
        )
      }
    } finally {
      abortRef.current = null
      setStreaming(false)
      void refreshConversationFiles(conversationId)
      refreshCreditBalance()
    }
  }

  function stopStreaming() {
    abortRef.current?.abort()
    abortRef.current = null
    setStreaming(false)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void handleSubmit()
    }
  }

  const fileInputRef = useRef<HTMLInputElement>(null)
  const hasContextUsageData = Boolean(
    contextUsageMessage && hasUsageDetails(contextUsageMessage),
  )
  const contextUsageButtonLabel =
    contextUsageMessage?.usage?.contextUsagePct != null
      ? `${contextUsageMessage.usage.contextUsagePct.toFixed(1)}%`
      : '用量'

  return (
    <div className="flex h-[calc(100vh-3rem)] min-h-0 bg-background">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex h-11 items-center gap-2 border-b border-border/70 px-4">
          <h2 className="flex-1 truncate text-sm font-medium text-foreground">
            {activeConversation?.title || '新解析'}
          </h2>
          {activeConversation?.model ? (
            <Badge variant="secondary" className="text-xs">{activeConversation.model}</Badge>
          ) : null}
          {hasContextUsageData && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-6 px-2"
              onClick={() => setContextDialogOpen(true)}
            >
              {contextUsageButtonLabel}
            </Button>
          )}
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1" ref={scrollRef}>
          <div className="mx-auto w-full max-w-[820px] px-5 py-3 sm:px-6">
            {!activeConversation?.messages?.length ? (
              <div className="flex flex-col items-center justify-center h-[60vh] text-center text-muted-foreground">
                <p className="text-lg font-medium mb-2">开始新的文档解析</p>
                <p className="text-sm">上传文件或直接输入问题开始对话</p>
              </div>
            ) : (
              activeConversation.messages.map((msg) => (
                <MessageCard
                  key={msg.id}
                  message={msg}
                  onDownloadFile={(fileName) => void handleDownloadFile(fileName)}
                />
              ))
            )}
          </div>
        </ScrollArea>

        {/* Composer */}
        <div className="border-t border-border/70 bg-background/95 px-4 py-3">
          <div className="mx-auto max-w-[820px]">
            {workspaceError ? (
              <p className="mb-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {workspaceError}
              </p>
            ) : null}

            {/* Pending Files */}
            {pendingFiles.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {pendingFiles.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs"
                  >
                    <FileText size={12} />
                    <span>{f.name}</span>
                    <button
                      className="ml-1 text-muted-foreground hover:text-destructive"
                      onClick={() => removePendingFile(f.id)}
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-end gap-2 rounded-2xl border border-border bg-card px-2 py-2 shadow-sm">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                onChange={(e) => {
                  const files = e.target.files
                  if (files) {
                    Array.from(files).forEach((f) => void handleFileUpload(f))
                  }
                  e.target.value = ''
                }}
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.html"
              />
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 rounded-xl text-muted-foreground hover:text-foreground"
                onClick={() => fileInputRef.current?.click()}
                disabled={isStreaming}
              >
                <Paperclip size={16} />
              </Button>
              <textarea
                ref={textareaRef}
                className="min-h-[40px] max-h-[180px] flex-1 resize-none border-0 bg-transparent px-2 py-2.5 text-sm leading-5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-0"
                placeholder="输入问题..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isStreaming && !abortRef.current}
                rows={1}
              />
              {isStreaming ? (
                <Button variant="destructive" size="icon" className="shrink-0 rounded-xl" onClick={stopStreaming}>
                  <Square size={16} />
                </Button>
              ) : (
                <Button
                  size="icon"
                  className="shrink-0 rounded-xl"
                  disabled={!input.trim() && pendingFiles.length === 0}
                  onClick={() => void handleSubmit()}
                >
                  <SendHorizontal size={16} />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <aside className="hidden w-72 shrink-0 border-l border-border bg-muted/10 lg:flex lg:flex-col">
        <div className="border-b border-border px-3 py-2">
          <h3 className="text-sm font-medium">会话文件</h3>
        </div>
        <ScrollArea className="flex-1">
          <div className="space-y-1.5 p-2">
            {(activeConversation?.files ?? []).length === 0 ? (
              <div className="px-2 py-8 text-center text-xs text-muted-foreground">
                暂无文件
              </div>
            ) : (
              (activeConversation?.files ?? []).map((file) => (
                <button
                  key={file.id}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-secondary"
                  onClick={() => void handleDownloadFile(file.relativePath)}
                  type="button"
                  title={file.relativePath}
                >
                  <FileText size={15} className="shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{file.displayName || file.relativePath}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {file.fileRole === 'OUTPUT' ? '输出文件' : '上传文件'}
                    </span>
                  </span>
                  <Download size={14} className="shrink-0 text-muted-foreground" />
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </aside>

      {/* Context Usage Dialog */}
      <ContextUsageDialog
        message={contextUsageMessage}
        open={contextDialogOpen}
        onOpenChange={setContextDialogOpen}
      />
    </div>
  )
}
