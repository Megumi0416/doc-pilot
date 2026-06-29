import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Download, FileText, Paperclip, SendHorizontal, Square, Plus } from 'lucide-react'
import { MessageCard } from '@/components/chat/message-card'
import { ContextUsageDialog } from '@/components/chat/context-usage-dialog'
import {
  streamChat,
  listConversations,
  createConversation,
  getConversationDetail,
  deleteConversation,
  uploadWorkspaceFile,
  downloadWorkspaceFile,
  listWorkspaceFiles,
} from '@/api/chat-api'
import { useChatStore } from '@/store/chat-store'
import type { ChatMessage, ChatConversation } from '@/types/chat'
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

export default function WorkspaceChatPage() {
  const { id: conversationIdParam } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    conversations,
    activeConversationId,
    isStreaming,
    pendingFiles,
    createConversation: storeCreateConversation,
    setActiveConversation,
    updateConversation,
    removeConversation,
    setStreaming,
    addPendingFile,
    removePendingFile,
    addUploadingFile,
    removeUploadingFile,
    clearPendingFiles,
    setConversationFiles,
    upsertConversationFile,
    updateMessages,
  } = useChatStore()

  const [input, setInput] = useState('')
  const [contextUsageMessage, setContextUsageMessage] = useState<ChatMessage | null>(null)
  const [contextDialogOpen, setContextDialogOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Load conversations on mount
  useEffect(() => {
    listConversations()
      .then((summaries) => {
        const convs: ChatConversation[] = summaries.map((s) => ({
          id: s.id,
          title: s.title,
          messages: [],
          createdAt: s.createdAt ? new Date(s.createdAt).getTime() : Date.now(),
          latestResponseId: s.latestResponseId,
          updatedAt: Date.now(),
          model: s.model,
        }))
        useChatStore.setState({ conversations: convs })
      })
      .catch(() => {})
  }, [])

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
        const detail = await getConversationDetail(id)
        const messages: ChatMessage[] = detail.messages.map((m) => ({
          id: `msg-${m.id}`,
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.content || '',
          createdAt: m.createTime ? new Date(m.createTime).getTime() : Date.now(),
          model: m.model,
          reasoning: m.reasoningContent,
          responseId: m.responseId,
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

        updateConversation(id, (conv) => ({ ...conv, messages, updatedAt: Date.now() }))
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

  async function handleNewConversation() {
    try {
      const summary = await createConversation()
      const conv: ChatConversation = {
        id: String(summary.id),
        title: summary.title,
        messages: [],
        createdAt: summary.createdAt ? new Date(summary.createdAt).getTime() : Date.now(),
        updatedAt: Date.now(),
        model: summary.model,
      }
      storeCreateConversation(conv)
      navigate(`/workspace/chat/${conv.id}`)
    } catch {
      // Silent fail
    }
  }

  function handleSelectConversation(id: string) {
    navigate(`/workspace/chat/${id}`)
  }

  async function handleDeleteConversation(id: string) {
    try {
      await deleteConversation(id)
      removeConversation(id)
    } catch {
      // Silent fail
    }
  }

  async function handleFileUpload(file: File) {
    if (!activeConversationId) return
    const fileId = generateId()
    addUploadingFile(fileId)
    try {
      const result = await uploadWorkspaceFile(
        activeConversationId,
        file,
      )
      addPendingFile({
        id: String(result.id),
        name: result.displayName,
        relativePath: result.relativePath,
        size: result.size ?? file.size,
        mimeType: result.mimeType,
      })
      upsertConversationFile(activeConversationId, {
        ...result,
        fileRole: result.fileRole ?? 'UPLOAD',
      })
      void refreshConversationFiles(activeConversationId)
    } catch {
      // Silent fail
    } finally {
      removeUploadingFile(fileId)
    }
  }

  function handleDownloadFile(fileName: string) {
    if (!activeConversationId) return
    downloadWorkspaceFile(activeConversationId, fileName)
  }

  async function handleSubmit() {
    if (!activeConversationId || isStreaming) return
    const trimmedInput = input.trim()
    if (!trimmedInput && pendingFiles.length === 0) return

    const conversationId = activeConversationId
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
            setContextUsageMessage({
              id: assistantMessageId,
              role: 'assistant',
              content: '',
              createdAt: Date.now(),
              toolCalls: [],
              usage: {
                promptTokens: (dataObj.inputTokens as number) ?? 0,
                completionTokens: (dataObj.outputTokens as number) ?? 0,
                totalTokens: (dataObj.totalTokens as number) ?? 0,
                cacheReadTokens: dataObj.cacheReadTokens as number | undefined,
                cacheWriteTokens: dataObj.cacheWriteTokens as number | undefined,
                reasoningTokens: dataObj.reasoningTokens as number | undefined,
                contextWindow: dataObj.contextLength as number | undefined,
                contextUsed:
                  dataObj.contextLength != null && dataObj.contextUsagePercent != null
                    ? Math.round(
                        (Number(dataObj.contextLength) * Number(dataObj.contextUsagePercent)) / 100,
                      )
                    : undefined,
                contextUsagePct: dataObj.contextUsagePercent as number | undefined,
              },
            })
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

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Sidebar: Conversation List */}
      <div className="w-64 border-r border-border bg-muted/20 flex flex-col">
        <div className="p-3 border-b border-border">
          <Button onClick={handleNewConversation} size="sm" className="w-full">
            <Plus size={14} className="mr-1.5" />
            新解析
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {conversations
              .sort((a, b) => b.updatedAt - a.updatedAt)
              .map((conv) => (
                <div
                  key={conv.id}
                  className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm cursor-pointer transition-colors ${
                    conv.id === activeConversationId
                      ? 'bg-accent text-accent-foreground'
                      : 'hover:bg-secondary'
                  }`}
                  onClick={() => handleSelectConversation(conv.id)}
                >
                  <span className="truncate flex-1" title={conv.title}>
                    {conv.title}
                  </span>
                  <button
                    className="text-muted-foreground hover:text-destructive shrink-0"
                    onClick={(e) => {
                      e.stopPropagation()
                      void handleDeleteConversation(conv.id)
                    }}
                  >
                    &times;
                  </button>
                </div>
              ))}
          </div>
        </ScrollArea>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-2 border-b border-border">
          <h2 className="font-medium text-sm truncate flex-1">
            {activeConversation?.title || '新解析'}
          </h2>
          {activeConversation?.model ? (
            <Badge variant="secondary" className="text-xs">{activeConversation.model}</Badge>
          ) : null}
          {contextUsageMessage?.usage?.contextWindow != null && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-6 px-2"
              onClick={() => setContextDialogOpen(true)}
            >
              {((contextUsageMessage.usage.contextUsagePct ?? 0)).toFixed(1)}%
            </Button>
          )}
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1" ref={scrollRef}>
          <div className="max-w-3xl mx-auto px-4">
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
                  onDownloadFile={handleDownloadFile}
                />
              ))
            )}
          </div>
        </ScrollArea>

        {/* Composer */}
        <div className="border-t border-border p-4">
          <div className="max-w-3xl mx-auto">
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

            <div className="flex gap-2">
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
                variant="outline"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                disabled={isStreaming || !activeConversationId}
              >
                <Paperclip size={16} />
              </Button>
              <textarea
                ref={textareaRef}
                className="flex-1 min-h-[40px] max-h-[200px] resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="输入问题..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isStreaming && !abortRef.current}
                rows={1}
              />
              {isStreaming ? (
                <Button variant="destructive" size="icon" onClick={stopStreaming}>
                  <Square size={16} />
                </Button>
              ) : (
                <Button
                  size="icon"
                  disabled={!activeConversationId || (!input.trim() && pendingFiles.length === 0)}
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
                  onClick={() => handleDownloadFile(file.relativePath)}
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
