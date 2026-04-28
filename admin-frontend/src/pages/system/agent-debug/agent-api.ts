import { getAgentDebug } from "@/api/generated/agent-debug/agent-debug"
import type {
  AgentConnectionCheckVO as GeneratedConnectionCheck,
  AgentConversationDetailVO as GeneratedConversationDetail,
  AgentConversationSummaryVO as GeneratedConversationSummary,
  AgentMessageVO as GeneratedMessage,
  AgentModelVO as GeneratedModel,
  AgentToolCallVO as GeneratedToolCall,
} from "@/api/generated/model"
import { useAuthStore } from "@/store/auth"
import type {
  AgentConversationDetail,
  AgentConversationSummary,
  AgentMessageRecord,
  ModelOption,
  ToolCallDelta,
  ToolCallItem,
  ToolProgressEvent,
} from "./agent-types"

type ApiResponse<T> = {
  code: number
  message?: string
  data?: T
}

type ConnectionPayload = {
  baseUrl: string
  apiKey: string
}

type StreamCallbacks = {
  onContentDelta: (delta: string) => void
  onReasoningDelta?: (delta: string) => void
  onToolCallDelta?: (delta: ToolCallDelta) => void
  onToolProgress?: (event: ToolProgressEvent) => void
  onError?: (message: string) => void
}

type StreamParams = ConnectionPayload & {
  conversationId: number
  message: string
  model: string
  signal?: AbortSignal
}

export type ConnectionCheckResult = {
  online: boolean
  detail: string
  checkedAt?: string
}

const agentDebugApi = getAgentDebug()

function readString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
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
  return {
    content: message.content,
    createTime: message.createTime,
    errorMessage: message.errorMessage,
    id: message.id ?? 0,
    messageOrder: message.messageOrder,
    model: message.model,
    reasoningContent: message.reasoningContent,
    role: message.role === "user" ? "user" : "assistant",
    toolCalls: (message.toolCalls ?? []).map(normalizeToolCall),
  }
}

function normalizeConversationSummary(
  conversation: GeneratedConversationSummary,
): AgentConversationSummary {
  return {
    createTime: conversation.createTime,
    id: conversation.id ?? 0,
    lastMessageAt: conversation.lastMessageAt,
    messageCount: conversation.messageCount ?? 0,
    model: conversation.model,
    title: conversation.title || "新会话",
    updateTime: conversation.updateTime,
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

function normalizeModel(model: GeneratedModel): ModelOption | null {
  if (!model.id) {
    return null
  }

  return {
    id: model.id,
    label: model.label || model.id,
  }
}

function normalizeConnectionCheck(
  result: GeneratedConnectionCheck,
): ConnectionCheckResult {
  return {
    checkedAt: result.checkedAt,
    detail: result.detail || "未返回检测详情",
    online: Boolean(result.online),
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

export async function createAgentConversation(model?: string) {
  const payload = await agentDebugApi.createAgentConversation({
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

export async function checkAgentConnection(payload: ConnectionPayload) {
  const result = await agentDebugApi.checkAgentConnection(payload)
  return normalizeConnectionCheck(unwrapGenerated(result, {}))
}

export async function listAgentModels(payload: ConnectionPayload) {
  const result = await agentDebugApi.listAgentModels(payload)
  return unwrapGenerated(result, [])
    .map(normalizeModel)
    .filter((model): model is ModelOption => model != null)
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
      apiKey: params.apiKey,
      baseUrl: params.baseUrl,
      conversationId: params.conversationId,
      message: params.message,
      model: params.model,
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

        handleJsonChunk(jsonPayload, callbacks)
      } catch {
        // Keep the stream resilient when Hermes emits non-JSON keepalive chunks.
      }
    }
  }
}
