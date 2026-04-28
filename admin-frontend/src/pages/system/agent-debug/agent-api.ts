import { AXIOS_INSTANCE } from "@/api/custom-instance"
import { useAuthStore } from "@/store/auth"
import type {
  AgentConversationDetail,
  AgentConversationSummary,
  ModelOption,
  ToolCallDelta,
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

function readString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request
  const payload = response.data
  if (payload.code !== 200) {
    throw new Error(payload.message || "请求失败")
  }
  return payload.data as T
}

export async function listAgentConversations(keyword?: string) {
  return unwrap<AgentConversationSummary[]>(
    AXIOS_INSTANCE.get("/api/admin/agent/conversations", {
      params: keyword ? { keyword } : undefined,
    }),
  )
}

export async function getAgentConversationDetail(id: number) {
  return unwrap<AgentConversationDetail>(
    AXIOS_INSTANCE.get("/api/admin/agent/conversation/detail", {
      params: { id },
    }),
  )
}

export async function createAgentConversation(model?: string) {
  return unwrap<AgentConversationSummary>(
    AXIOS_INSTANCE.post("/api/admin/agent/conversation/create", {
      model: model || undefined,
    }),
  )
}

export async function deleteAgentConversation(id: number) {
  await unwrap<void>(
    AXIOS_INSTANCE.post("/api/admin/agent/conversation/delete", { id }),
  )
}

export async function checkAgentConnection(payload: ConnectionPayload) {
  return unwrap<ConnectionCheckResult>(
    AXIOS_INSTANCE.post("/api/admin/agent/connection/check", payload),
  )
}

export async function listAgentModels(payload: ConnectionPayload) {
  return unwrap<ModelOption[]>(
    AXIOS_INSTANCE.post("/api/admin/agent/connection/models", payload),
  )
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

function handleAgentErrorChunk(
  payload: Record<string, unknown>,
  callbacks: StreamCallbacks,
): void {
  const message =
    readString(payload.message) ||
    readString(payload.error) ||
    "Agent 请求失败"
  callbacks.onError?.(message)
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
      if (!parsed || !parsed.data || parsed.data === "[DONE]") {
        continue
      }

      try {
        const jsonPayload = JSON.parse(parsed.data) as Record<string, unknown>

        if (parsed.eventName === "agent.error") {
          handleAgentErrorChunk(jsonPayload, callbacks)
          continue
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
