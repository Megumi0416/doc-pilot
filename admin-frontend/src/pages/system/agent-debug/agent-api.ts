import { getAgentDebug } from "@/api/generated/agent-debug/agent-debug"
import type {
  AgentConversationDetailVO as GeneratedConversationDetail,
  AgentConversationSummaryVO as GeneratedConversationSummary,
  AgentMessageVO as GeneratedMessage,
  AgentToolCallVO as GeneratedToolCall,
} from "@/api/generated/model"
import { useAuthStore } from "@/store/auth"
import type {
  AgentConversationDetail,
  AgentConversationSummary,
  AgentMessageRecord,
  CreditUsage,
  ToolCallDelta,
  ToolCallItem,
  ToolProgressEvent,
  UsageStats,
} from "./agent-types"

type ApiResponse<T> = {
  code: number
  message?: string
  data?: T
}

type StreamCallbacks = {
  onContentDelta: (delta: string) => void
  onContextUsage?: (usage: StreamContextUsagePayload) => void
  onReasoningDelta?: (delta: string) => void
  onResponseId?: (responseId: string) => void
  onToolCallDelta?: (delta: ToolCallDelta) => void
  onToolProgress?: (event: ToolProgressEvent) => void
  onUsage?: (usage: UsageStats) => void
  onError?: (message: string) => void
}

type StreamParams = {
  conversationId: number
  agentInstanceId: number
  message: string
  model?: string
  temporarySystemPrompt?: string
  signal?: AbortSignal
}

const agentDebugApi = getAgentDebug()

export type StreamContextUsagePayload = {
  cacheReadTokens?: number
  cacheWriteTokens?: number
  contextLength?: number
  contextUsagePercent?: number
  conversationCacheReadTokens?: number
  conversationCacheWriteTokens?: number
  conversationInputTokens?: number
  conversationOutputTokens?: number
  conversationReasoningTokens?: number
  conversationTotalTokens?: number
  inputTokens?: number
  messageId?: number
  outputTokens?: number
  previousResponseId?: string
  rawStreamResponseUsageJson?: string
  reasoningTokens?: number
  responseId?: string
  responseStatus?: string
  responseUsage?: UsageStats
  totalTokens?: number
  usageStatus?: string
  turnCreditUsage?: CreditUsage
  conversationCreditUsage?: CreditUsage
  creditUsageStatus?: string
}

type ExtendedGeneratedCreditUsage = {
  cacheReadCredits?: number
  cacheWriteCredits?: number
  inputCredits?: number
  outputCredits?: number
  totalCredits?: number
}

type ExtendedGeneratedMessage = GeneratedMessage & {
  conversationCreditUsage?: ExtendedGeneratedCreditUsage
  creditUsageStatus?: string
  turnCreditUsage?: ExtendedGeneratedCreditUsage
}

type ExtendedGeneratedConversation = GeneratedConversationSummary & {
  systemPromptSnapshot?: string
  totalCreditUsage?: ExtendedGeneratedCreditUsage
  workspacePath?: string
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined
}

function normalizeCreditUsage(value: unknown): CreditUsage | undefined {
  const record = readRecord(value)
  if (!record) {
    return undefined
  }
  return {
    cacheReadCredits: readNumber(record.cacheReadCredits),
    cacheWriteCredits: readNumber(record.cacheWriteCredits),
    inputCredits: readNumber(record.inputCredits),
    outputCredits: readNumber(record.outputCredits),
    totalCredits: readNumber(record.totalCredits),
  }
}

function unwrapGenerated<T>(
  payload: { code?: number; message?: string; data?: T },
  fallback: T,
): T {
  if (payload.code !== 200) {
    throw new Error(payload.message || "请求失败")
  }
  return payload.data ?? fallback
}

function normalizeToolCall(toolCall: GeneratedToolCall): ToolCallItem {
  return {
    anchorOffset: toolCall.anchorOffset,
    argumentsText: toolCall.argumentsText ?? "",
    createdAt: toolCall.createdAt ?? Date.now(),
    id:
      toolCall.id ||
      `tool-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: toolCall.name || "tool",
    preview: toolCall.preview,
    source: toolCall.source === "progress" ? "progress" : "tool_call",
    status:
      toolCall.status === "pending" ||
      toolCall.status === "running" ||
      toolCall.status === "complete" ||
      toolCall.status === "error"
        ? toolCall.status
        : "complete",
    streamIndex: toolCall.streamIndex,
    updatedAt: toolCall.updatedAt ?? Date.now(),
  }
}

function normalizeMessage(message: GeneratedMessage): AgentMessageRecord {
  const extendedMessage = message as ExtendedGeneratedMessage
  return {
    agentInstanceId: message.agentInstanceId,
    agentInstanceNameSnapshot: message.agentInstanceNameSnapshot || undefined,
    apiMode: message.apiMode,
    cacheReadTokens: message.cacheReadTokens,
    cacheWriteTokens: message.cacheWriteTokens,
    content: message.content,
    contextLength: message.contextLength,
    contextUsagePercent: message.contextUsagePercent,
    conversationCacheReadTokens: message.conversationCacheReadTokens,
    conversationCacheWriteTokens: message.conversationCacheWriteTokens,
    conversationInputTokens: message.conversationInputTokens,
    conversationOutputTokens: message.conversationOutputTokens,
    conversationReasoningTokens: message.conversationReasoningTokens,
    conversationTotalTokens: message.conversationTotalTokens,
    createTime: message.createTime,
    errorMessage: message.errorMessage,
    id: message.id ?? 0,
    inputTokens: message.inputTokens,
    messageOrder: message.messageOrder,
    model: message.model,
    outputTokens: message.outputTokens,
    previousResponseId: message.previousResponseId,
    rawStreamResponseUsageJson: message.rawStreamResponseUsageJson,
    reasoningTokens: message.reasoningTokens,
    reasoningContent: message.reasoningContent,
    responseId: message.responseId,
    responseStatus: message.responseStatus,
    role: message.role === "user" ? "user" : "assistant",
    toolCalls: (message.toolCalls ?? []).map(normalizeToolCall),
    totalTokens: message.totalTokens,
    usageStatus: message.usageStatus,
    turnCreditUsage: normalizeCreditUsage(extendedMessage.turnCreditUsage),
    conversationCreditUsage: normalizeCreditUsage(extendedMessage.conversationCreditUsage),
    creditUsageStatus: extendedMessage.creditUsageStatus,
  }
}

function normalizeConversationSummary(
  conversation: GeneratedConversationSummary,
): AgentConversationSummary {
  const extendedConversation = conversation as ExtendedGeneratedConversation
  return {
    agentInstanceId: conversation.agentInstanceId,
    agentInstanceName: conversation.agentInstanceName || undefined,
    apiMode: conversation.apiMode,
    createTime: conversation.createTime,
    id: conversation.id ?? 0,
    lastMessageAt: conversation.lastMessageAt,
    latestResponseId: conversation.latestResponseId,
    messageCount: conversation.messageCount ?? 0,
    model: conversation.model,
    systemPromptSnapshot: extendedConversation.systemPromptSnapshot || undefined,
    title: conversation.title || "新会话",
    totalCacheReadTokens: conversation.totalCacheReadTokens,
    totalCacheWriteTokens: conversation.totalCacheWriteTokens,
    totalInputTokens: conversation.totalInputTokens,
    totalOutputTokens: conversation.totalOutputTokens,
    totalTokens: conversation.totalTokens,
    totalCreditUsage: normalizeCreditUsage(extendedConversation.totalCreditUsage),
    updateTime: conversation.updateTime,
    workspacePath: extendedConversation.workspacePath || undefined,
  }
}

function normalizeConversationDetail(
  conversation: GeneratedConversationDetail,
): AgentConversationDetail {
  return {
    ...normalizeConversationSummary(conversation),
    messages: (conversation.messages ?? []).map(normalizeMessage),
  }
}

export async function listAgentConversations(keyword?: string) {
  const payload = await agentDebugApi.listAgentConversations(
    keyword ? { keyword } : undefined,
  )
  return unwrapGenerated(payload, [])
    .filter((conversation) => conversation.id != null)
    .map(normalizeConversationSummary)
}

export async function getAgentConversationDetail(id: number) {
  const payload = await agentDebugApi.getAgentConversationDetail({ id })
  return normalizeConversationDetail(unwrapGenerated(payload, {}))
}

export async function createAgentConversation(agentInstanceId: number, model?: string) {
  const payload = await agentDebugApi.createAgentConversation({
    agentInstanceId,
    model: model || undefined,
  })
  const conversation = unwrapGenerated(payload, {})
  if (conversation.id == null) {
    throw new Error("创建会话失败")
  }
  return normalizeConversationSummary(conversation)
}

export async function deleteAgentConversation(id: number) {
  const payload = await agentDebugApi.deleteAgentConversation({ id })
  unwrapGenerated(payload, undefined)
}

function normalizeToolCallDeltas(
  rawToolCalls: unknown,
  complete: boolean,
): ToolCallDelta[] {
  if (!Array.isArray(rawToolCalls)) {
    return []
  }

  return rawToolCalls.map((entry, index) => {
    const record = readRecord(entry)
    const functionRecord = readRecord(record?.function)
    const rawArguments = functionRecord?.arguments

    return {
      argumentsChunk:
        typeof rawArguments === "string"
          ? rawArguments
          : rawArguments === undefined
            ? undefined
            : JSON.stringify(rawArguments, null, complete ? 2 : 0),
      id: readString(record?.id) || undefined,
      index:
        typeof record?.index === "number" && Number.isFinite(record.index)
          ? record.index
          : index,
      name:
        readString(functionRecord?.name) ||
        readString(record?.name) ||
        undefined,
    }
  })
}

function parseEventBlock(block: string): { data: string; eventName: string } | null {
  const lines = block.split("\n")
  let eventName = "message"
  const dataLines: string[] = []

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    if (!line) continue

    if (line.startsWith("event:")) {
      eventName = line.slice(6).trim() || "message"
      continue
    }

    if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trimStart())
    }
  }

  if (dataLines.length === 0) {
    return null
  }

  return {
    data: dataLines.join("\n"),
    eventName,
  }
}

function handleJsonChunk(
  payload: Record<string, unknown>,
  callbacks: StreamCallbacks,
): void {
  const choices = Array.isArray(payload.choices) ? payload.choices : []
  const firstChoice = readRecord(choices[0])
  const delta = readRecord(firstChoice?.delta)
  const message = readRecord(firstChoice?.message)

  const content = readString(delta?.content) || readString(message?.content)
  if (content) {
    callbacks.onContentDelta(content)
  }

  const reasoning =
    readString(delta?.reasoning) ||
    readString(delta?.reasoning_content) ||
    readString(message?.reasoning) ||
    readString(message?.reasoning_content)
  if (reasoning) {
    callbacks.onReasoningDelta?.(reasoning)
  }

  const toolCallDeltas = normalizeToolCallDeltas(delta?.tool_calls, false)
  const completeToolCalls = normalizeToolCallDeltas(message?.tool_calls, true)

  for (const toolCall of [...toolCallDeltas, ...completeToolCalls]) {
    callbacks.onToolCallDelta?.(toolCall)
  }

  const usage = normalizeUsageStats(readRecord(payload.usage))
  if (usage) {
    callbacks.onUsage?.(usage)
  }
}

function normalizeUsageStats(usageRecord: Record<string, unknown> | null): UsageStats | null {
  if (!usageRecord) {
    return null
  }
  const promptTokens =
    readNumber(usageRecord.input_tokens) ??
    readNumber(usageRecord.inputTokens) ??
    readNumber(usageRecord.prompt_tokens) ??
    readNumber(usageRecord.promptTokens)
  const completionTokens =
    readNumber(usageRecord.output_tokens) ??
    readNumber(usageRecord.outputTokens) ??
    readNumber(usageRecord.completion_tokens) ??
    readNumber(usageRecord.completionTokens)
  const totalTokens =
    readNumber(usageRecord.total_tokens) ?? readNumber(usageRecord.totalTokens)
  if (promptTokens === undefined && completionTokens === undefined && totalTokens === undefined) {
    return null
  }
  return {
    promptTokens: promptTokens ?? 0,
    completionTokens: completionTokens ?? 0,
    totalTokens: totalTokens ?? (promptTokens ?? 0) + (completionTokens ?? 0),
  }
}

function normalizeContextUsagePayload(
  payload: Record<string, unknown>,
): StreamContextUsagePayload {
  return {
    cacheReadTokens: readNumber(payload.cacheReadTokens),
    cacheWriteTokens: readNumber(payload.cacheWriteTokens),
    contextLength: readNumber(payload.contextLength),
    contextUsagePercent: readNumber(payload.contextUsagePercent),
    conversationCacheReadTokens: readNumber(payload.conversationCacheReadTokens),
    conversationCacheWriteTokens: readNumber(payload.conversationCacheWriteTokens),
    conversationInputTokens: readNumber(payload.conversationInputTokens),
    conversationOutputTokens: readNumber(payload.conversationOutputTokens),
    conversationReasoningTokens: readNumber(payload.conversationReasoningTokens),
    conversationTotalTokens: readNumber(payload.conversationTotalTokens),
    inputTokens: readNumber(payload.inputTokens),
    messageId: readNumber(payload.messageId),
    outputTokens: readNumber(payload.outputTokens),
    previousResponseId: readString(payload.previousResponseId) || undefined,
    rawStreamResponseUsageJson: readString(payload.rawStreamResponseUsageJson) || undefined,
    reasoningTokens: readNumber(payload.reasoningTokens),
    responseId: readString(payload.responseId) || undefined,
    responseStatus: readString(payload.responseStatus) || undefined,
    responseUsage: normalizeUsageStats(readRecord(payload.responseUsage)) ?? undefined,
    totalTokens: readNumber(payload.totalTokens),
    usageStatus: readString(payload.usageStatus) || undefined,
    turnCreditUsage: normalizeCreditUsage(payload.turnCreditUsage),
    conversationCreditUsage: normalizeCreditUsage(payload.conversationCreditUsage),
    creditUsageStatus: readString(payload.creditUsageStatus) || undefined,
  }
}

function extractResponsesText(payload: Record<string, unknown>): string {
  const output = Array.isArray(payload.output) ? payload.output : []
  const parts: string[] = []
  for (const item of output) {
    const itemRecord = readRecord(item)
    if (readString(itemRecord?.type) !== "message") {
      continue
    }
    const contentItems = Array.isArray(itemRecord?.content) ? itemRecord.content : []
    for (const contentItem of contentItems) {
      const contentRecord = readRecord(contentItem)
      const contentType = readString(contentRecord?.type)
      if (contentType === "output_text" || contentType === "input_text") {
        const text = readString(contentRecord?.text)
        if (text) {
          parts.push(text)
        }
      }
    }
  }
  return parts.join("")
}

function handleResponsesPayload(
  payload: Record<string, unknown>,
  eventName: string,
  callbacks: StreamCallbacks,
  state: {
    nextToolIndex: number
    receivedAnyTextDelta: boolean
    toolNamesByCallId: Map<string, string>
    toolIndexesByCallId: Map<string, number>
  },
): void {
  if (eventName === "response.created") {
    const responseRecord = readRecord(payload.response)
    const responseId = readString(responseRecord?.id)
    if (responseId) {
      callbacks.onResponseId?.(responseId)
    }
    return
  }

  if (eventName === "response.output_text.delta") {
    const delta = readString(payload.delta)
    if (delta) {
      state.receivedAnyTextDelta = true
      callbacks.onContentDelta(delta)
    }
    return
  }

  if (eventName === "response.output_item.added" || eventName === "response.output_item.done") {
    const item = readRecord(payload.item)
    if (!item) {
      return
    }
    const itemType = readString(item.type)
    if (itemType === "function_call" && eventName === "response.output_item.done") {
      const callId = readString(item.call_id)
      const name = readString(item.name) || "tool"
      let toolIndex = state.nextToolIndex
      if (callId && state.toolIndexesByCallId.has(callId)) {
        toolIndex = state.toolIndexesByCallId.get(callId) ?? toolIndex
      } else {
        state.nextToolIndex += 1
        if (callId) {
          state.toolIndexesByCallId.set(callId, toolIndex)
        }
      }
      if (callId) {
        state.toolNamesByCallId.set(callId, name)
      }
      callbacks.onToolCallDelta?.({
        argumentsChunk: readString(item.arguments) || undefined,
        id: callId || undefined,
        index: toolIndex,
        name,
      })
      return
    }
    if (itemType === "function_call_output" && eventName === "response.output_item.added") {
      const callId = readString(item.call_id)
      const name = (callId && state.toolNamesByCallId.get(callId)) || "tool"
      const outputItems = Array.isArray(item.output) ? item.output : []
      const outputTexts = outputItems
        .map((outputItem) => readString(readRecord(outputItem)?.text))
        .filter(Boolean)
      callbacks.onToolProgress?.({
        id: callId || undefined,
        label: outputTexts.join("\n") || readString(item.output) || undefined,
        name,
        phase: readString(item.status) || "complete",
      })
    }
    return
  }

  if (
    eventName === "response.completed" ||
    eventName === "response.failed" ||
    eventName === "response.incomplete" ||
    (eventName === "message" && readString(payload.object) === "response")
  ) {
    const responseRecord =
      readRecord(payload.response) || (readString(payload.object) === "response" ? payload : null)
    const responseId = readString(responseRecord?.id)
    if (responseId) {
      callbacks.onResponseId?.(responseId)
    }
    const usage = normalizeUsageStats(readRecord(responseRecord?.usage))
    if (usage) {
      callbacks.onUsage?.(usage)
    }
    if (responseRecord && !state.receivedAnyTextDelta) {
      const finalText = extractResponsesText(responseRecord)
      if (finalText) {
        callbacks.onContentDelta(finalText)
      }
    }
  }
}

function handleToolProgressChunk(
  payload: Record<string, unknown>,
  callbacks: StreamCallbacks,
): void {
  const name = readString(payload.tool) || readString(payload.name) || "tool"

  callbacks.onToolProgress?.({
    emoji: readString(payload.emoji) || undefined,
    id: readString(payload.id) || undefined,
    label:
      readString(payload.label) ||
      readString(payload.preview) ||
      readString(payload.message) ||
      undefined,
    name,
    phase: readString(payload.phase) || undefined,
  })
}

function readPayloadErrorMessage(payload: Record<string, unknown>): string {
  const errorRecord = readRecord(payload.error)
  const message =
    readString(errorRecord?.message) ||
    readString(payload.message) ||
    readString(payload.error) ||
    readString(payload.detail)
  return message
}

async function extractFetchError(response: Response): Promise<string> {
  const text = await response.text().catch(() => "")
  if (!text) {
    return `Agent 请求失败（HTTP ${response.status}）`
  }
  try {
    const payload = JSON.parse(text) as ApiResponse<unknown>
    return payload.message || text
  } catch {
    return text
  }
}

export async function streamAgentChat(
  params: StreamParams,
  callbacks: StreamCallbacks,
): Promise<void> {
  const accessToken = useAuthStore.getState().accessToken
  const headers: Record<string, string> = {
    Accept: "text/event-stream, application/json",
    "Content-Type": "application/json",
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }

  const response = await fetch("/api/admin/agent/chat/stream", {
    body: JSON.stringify({
      agentInstanceId: params.agentInstanceId,
      conversationId: params.conversationId,
      message: params.message,
      model: params.model,
      temporarySystemPrompt: params.temporarySystemPrompt || undefined,
    }),
    headers,
    method: "POST",
    signal: params.signal,
  })

  if (!response.ok) {
    throw new Error(await extractFetchError(response))
  }

  const reader = response.body?.getReader()
  if (!reader) {
    throw new Error("Agent 没有返回可读取的流。")
  }

  const decoder = new TextDecoder()
  let buffer = ""
  const responsesParserState = {
    nextToolIndex: 0,
    receivedAnyTextDelta: false,
    toolIndexesByCallId: new Map<string, number>(),
    toolNamesByCallId: new Map<string, string>(),
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n")

    let boundary = buffer.indexOf("\n\n")
    while (boundary >= 0) {
      const block = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      boundary = buffer.indexOf("\n\n")

      const parsed = parseEventBlock(block)
      if (!parsed || !parsed.data) {
        continue
      }

      if (parsed.data === "[DONE]") {
        void reader.cancel().catch(() => undefined)
        return
      }

      try {
        const jsonPayload = JSON.parse(parsed.data) as Record<string, unknown>

        if (parsed.eventName === "agent.error") {
          callbacks.onError?.(readPayloadErrorMessage(jsonPayload) || "Agent 请求失败")
          void reader.cancel().catch(() => undefined)
          return
        }

        const payloadError = readPayloadErrorMessage(jsonPayload)
        if (payloadError) {
          callbacks.onError?.(payloadError)
          void reader.cancel().catch(() => undefined)
          return
        }

        if (parsed.eventName === "hermes.tool.progress") {
          handleToolProgressChunk(jsonPayload, callbacks)
          continue
        }

        if (parsed.eventName === "agent.context_usage") {
          callbacks.onContextUsage?.(normalizeContextUsagePayload(jsonPayload))
          continue
        }

        if (
          parsed.eventName.startsWith("response.") ||
          readString(jsonPayload.object) === "response"
        ) {
          handleResponsesPayload(
            jsonPayload,
            parsed.eventName,
            callbacks,
            responsesParserState,
          )
          continue
        }

        handleJsonChunk(jsonPayload, callbacks)
      } catch {
        // Hermes 可能发送 keepalive 或非 JSON 片段，这里保持流式容错。
      }
    }
  }
}

// ========== File Transfer ==========

export async function uploadAgentFile(
  agentInstanceId: number,
  file: File,
  conversationId?: number,
  targetPath?: string,
  overwrite?: boolean,
): Promise<{ filename: string; path: string; size: number }> {
  const formData = new FormData()
  formData.append("agentInstanceId", String(agentInstanceId))
  formData.append("file", file)
  if (conversationId) formData.append("conversationId", String(conversationId))
  if (targetPath) formData.append("target_path", targetPath)
  if (overwrite !== undefined) formData.append("overwrite", String(overwrite))

  const accessToken = useAuthStore.getState().accessToken
  const headers: Record<string, string> = {}
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  const response = await fetch("/api/admin/agent/files/upload", {
    method: "POST",
    headers,
    body: formData,
  })

  if (!response.ok) {
    throw new Error(await extractFetchError(response))
  }

  const json = await response.json()
  if (json.code !== 200 || !json.data) {
    throw new Error(json.message || "文件上传失败")
  }
  return json.data as { filename: string; path: string; size: number }
}

export async function downloadAgentFile(
  agentInstanceId: number,
  conversationId: number | undefined,
  path: string,
  fileName: string,
) {
  const accessToken = useAuthStore.getState().accessToken
  const headers: Record<string, string> = {}
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  const url = new URL("/api/admin/agent/files/download", window.location.origin)
  url.searchParams.set("agentInstanceId", String(agentInstanceId))
  if (conversationId) url.searchParams.set("conversationId", String(conversationId))
  url.searchParams.set("path", path)
  url.searchParams.set("file_name", fileName)

  const response = await fetch(url.toString(), { headers })
  if (!response.ok) {
    throw new Error("文件下载失败")
  }

  const blob = await response.blob()
  const blobUrl = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = blobUrl
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(blobUrl)
}
