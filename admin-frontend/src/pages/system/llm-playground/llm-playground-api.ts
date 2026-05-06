import { useAuthStore } from "@/store/auth"
import type { LlmToolCallDelta } from "./llm-playground-types"

type StreamCallbacks = {
  onContentDelta: (delta: string) => void
  onReasoningDelta?: (delta: string) => void
  onToolCallDelta?: (delta: LlmToolCallDelta) => void
  onError?: (message: string) => void
}

type StreamParams = {
  modelConfigId: number
  systemPrompt?: string
  temperature?: number
  messages: Array<{ role: "assistant" | "user"; content: string }>
  signal?: AbortSignal
}

type ApiResponse<T> = {
  code?: number
  message?: string
  data?: T
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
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

function readPayloadErrorMessage(payload: Record<string, unknown>): string {
  const errorRecord = readRecord(payload.error)
  return (
    readString(errorRecord?.message) ||
    readString(payload.message) ||
    readString(payload.error) ||
    readString(payload.detail)
  )
}

function normalizeToolCallDeltas(
  rawToolCalls: unknown,
  complete: boolean,
): LlmToolCallDelta[] {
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

function handleChatCompletionsChunk(
  payload: Record<string, unknown>,
  callbacks: StreamCallbacks,
) {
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

function handleResponsesChunk(
  eventName: string,
  payload: Record<string, unknown>,
  callbacks: StreamCallbacks,
) {
  if (eventName === "response.output_text.delta") {
    const delta = readString(payload.delta)
    if (delta) {
      callbacks.onContentDelta(delta)
    }
    return
  }

  if (
    eventName === "response.reasoning.delta" ||
    eventName === "response.reasoning_text.delta" ||
    eventName === "response.reasoning_summary_text.delta"
  ) {
    const delta = readString(payload.delta) || readString(payload.text)
    if (delta) {
      callbacks.onReasoningDelta?.(delta)
    }
    return
  }

  if (eventName === "response.output_item.added") {
    const item = readRecord(payload.item)
    if (readString(item?.type) === "function_call") {
      callbacks.onToolCallDelta?.({
        id: readString(item?.id) || undefined,
        index:
          typeof payload.output_index === "number" && Number.isFinite(payload.output_index)
            ? payload.output_index
            : 0,
        name: readString(item?.name) || undefined,
      })
    }
    return
  }

  if (eventName === "response.function_call_arguments.delta") {
    callbacks.onToolCallDelta?.({
      argumentsChunk: readString(payload.delta) || undefined,
      id: readString(payload.item_id) || readString(payload.id) || undefined,
      index:
        typeof payload.output_index === "number" && Number.isFinite(payload.output_index)
          ? payload.output_index
          : 0,
      name: readString(payload.name) || undefined,
    })
  }
}

async function extractFetchError(response: Response): Promise<string> {
  const text = await response.text().catch(() => "")
  if (!text) {
    return `Playground 请求失败（HTTP ${response.status}）`
  }
  try {
    const payload = JSON.parse(text) as ApiResponse<unknown>
    return payload.message || text
  } catch {
    return text
  }
}

export async function streamLlmPlaygroundChat(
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

  const response = await fetch("/api/admin/llm/playground/stream", {
    body: JSON.stringify({
      messages: params.messages,
      modelConfigId: params.modelConfigId,
      systemPrompt: params.systemPrompt,
      temperature: params.temperature,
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
    throw new Error("Playground 没有返回可读取的流。")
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

        if (parsed.eventName === "llm.error") {
          callbacks.onError?.(readPayloadErrorMessage(jsonPayload) || "模型请求失败")
          void reader.cancel().catch(() => undefined)
          return
        }

        const payloadError = readPayloadErrorMessage(jsonPayload)
        if (
          payloadError &&
          parsed.eventName !== "message" &&
          parsed.eventName !== "response.completed"
        ) {
          callbacks.onError?.(payloadError)
          void reader.cancel().catch(() => undefined)
          return
        }

        if (parsed.eventName.startsWith("response.")) {
          handleResponsesChunk(parsed.eventName, jsonPayload, callbacks)
        } else {
          handleChatCompletionsChunk(jsonPayload, callbacks)
        }
      } catch {
        // keepalive or non-json chunk
      }
    }
  }
}
