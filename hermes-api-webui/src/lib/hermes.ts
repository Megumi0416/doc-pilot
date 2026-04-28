import type { ModelOption, UsageStats } from '../types'

export type ChatCompletionMessage = {
  content: string
  role: 'assistant' | 'system' | 'user'
}

export type ToolCallDelta = {
  argumentsChunk?: string
  id?: string
  index: number
  name?: string
}

export type ToolProgressEvent = {
  emoji?: string
  id?: string
  label?: string
  name: string
  phase?: string
}

type StreamChatCallbacks = {
  onContentDelta: (delta: string) => void
  onReasoningDelta?: (delta: string) => void
  onToolCallDelta?: (delta: ToolCallDelta) => void
  onToolProgress?: (event: ToolProgressEvent) => void
  onUsage?: (usage: UsageStats) => void
}

const PROXY_PREFIX = '/__hermes_proxy__'

function readString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function normalizeApiKey(rawValue: string): {
  authorizationValue: string
} | null {
  const trimmed = rawValue.trim()
  if (!trimmed) return null

  const bearerMatch = trimmed.match(/^bearer\s+(.+)$/i)
  if (bearerMatch) {
    const token = bearerMatch[1]?.trim() || ''
    if (!token) return null
    return {
      authorizationValue: `Bearer ${token}`,
    }
  }

  return {
    authorizationValue: `Bearer ${trimmed}`,
  }
}

export function normalizeBaseUrl(rawValue: string): string {
  const trimmed = rawValue.trim()
  if (!trimmed) return ''

  const withProtocol = /^[a-z]+:\/\//i.test(trimmed)
    ? trimmed
    : `http://${trimmed}`
  const url = new URL(withProtocol)
  const pathname = (url.pathname === '/' ? '' : url.pathname.replace(/\/+$/, ''))
    .replace(/\/v1$/i, '')

  return `${url.protocol}//${url.host}${pathname}`
}

async function extractErrorMessage(response: Response): Promise<string> {
  const text = await response.text().catch(() => '')

  if (!text) {
    return `Hermes request failed (${response.status})`
  }

  try {
    const parsed = JSON.parse(text) as Record<string, unknown>
    const message =
      readString(parsed.error) ||
      readString(parsed.message) ||
      readString(parsed.detail)
    return message || text
  } catch {
    return text
  }
}

async function requestHermes(
  baseUrl: string,
  apiKey: string,
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl)

  if (!normalizedBaseUrl) {
    throw new Error('请先填写 Hermes API 地址。')
  }

  const headers = new Headers(init?.headers)
  headers.set('x-hermes-target', normalizedBaseUrl)

  const normalizedApiKey = normalizeApiKey(apiKey)
  if (normalizedApiKey) {
    headers.set('authorization', normalizedApiKey.authorizationValue)
  }

  const method = init?.method || 'GET'
  console.info('[hermes-ui] request', {
    hasApiKey: Boolean(normalizedApiKey),
    method,
    path,
    target: normalizedBaseUrl,
  })

  const response = await fetch(`${PROXY_PREFIX}${path}`, {
    ...init,
    headers,
  })

  if (!response.ok) {
    const message = await extractErrorMessage(response)
    console.error('[hermes-ui] request failed', {
      message,
      method,
      path,
      proxyId: response.headers.get('x-hermes-proxy-id'),
      status: response.status,
      target: normalizedBaseUrl,
    })
    throw new Error(message)
  }

  console.info('[hermes-ui] request ok', {
    method,
    path,
    proxyId: response.headers.get('x-hermes-proxy-id'),
    status: response.status,
    target: normalizedBaseUrl,
  })

  return response
}

export async function checkHermesHealth(
  baseUrl: string,
  apiKey: string,
): Promise<string> {
  const response = await requestHermes(baseUrl, apiKey, '/health', {
    headers: { Accept: 'application/json, text/plain' },
  })
  const text = await response.text()

  if (!text.trim()) {
    return 'ok'
  }

  try {
    const parsed = JSON.parse(text) as Record<string, unknown>
    return readString(parsed.status) || text
  } catch {
    return text
  }
}

function normalizeModels(payload: unknown): ModelOption[] {
  const record = readRecord(payload)
  const rawModels = Array.isArray(record?.data)
    ? record.data
    : Array.isArray(record?.models)
      ? record.models
      : []
  const seen = new Set<string>()
  const result: ModelOption[] = []

  for (const model of rawModels) {
    const modelRecord = readRecord(model)
    const id = readString(modelRecord?.id)
    if (!id || seen.has(id)) {
      continue
    }

    seen.add(id)
    result.push({
      id,
      label: readString(modelRecord?.name) || id,
    })
  }

  return result
}

export async function fetchHermesModels(
  baseUrl: string,
  apiKey: string,
): Promise<ModelOption[]> {
  const response = await requestHermes(baseUrl, apiKey, '/v1/models', {
    headers: { Accept: 'application/json' },
  })
  return normalizeModels(await response.json())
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
        typeof rawArguments === 'string'
          ? rawArguments
          : rawArguments === undefined
            ? undefined
            : JSON.stringify(rawArguments, null, complete ? 2 : 0),
      id: readString(record?.id) || undefined,
      index:
        typeof record?.index === 'number' && Number.isFinite(record.index)
          ? record.index
          : index,
      name:
        readString(functionRecord?.name) ||
        readString(record?.name) ||
        undefined,
    }
  })
}

function parseEventBlock(
  block: string,
): { data: string; eventName: string } | null {
  const lines = block.split('\n')
  let eventName = 'message'
  const dataLines: string[] = []

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    if (!line) continue

    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim() || 'message'
      continue
    }

    if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart())
    }
  }

  if (dataLines.length === 0) {
    return null
  }

  return {
    data: dataLines.join('\n'),
    eventName,
  }
}

function handleJsonChunk(
  payload: Record<string, unknown>,
  callbacks: StreamChatCallbacks,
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

  const usageRecord = readRecord(payload.usage)
  const promptTokens =
    typeof usageRecord?.prompt_tokens === 'number' &&
    Number.isFinite(usageRecord.prompt_tokens)
      ? usageRecord.prompt_tokens
      : undefined
  const completionTokens =
    typeof usageRecord?.completion_tokens === 'number' &&
    Number.isFinite(usageRecord.completion_tokens)
      ? usageRecord.completion_tokens
      : undefined
  const totalTokens =
    typeof usageRecord?.total_tokens === 'number' &&
    Number.isFinite(usageRecord.total_tokens)
      ? usageRecord.total_tokens
      : undefined

  if (
    promptTokens !== undefined ||
    completionTokens !== undefined ||
    totalTokens !== undefined
  ) {
    callbacks.onUsage?.({
      promptTokens: promptTokens ?? 0,
      completionTokens: completionTokens ?? 0,
      totalTokens:
        totalTokens ?? (promptTokens ?? 0) + (completionTokens ?? 0),
    })
  }
}

function handleToolProgressChunk(
  payload: Record<string, unknown>,
  callbacks: StreamChatCallbacks,
): void {
  const name = readString(payload.tool) || readString(payload.name) || 'tool'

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

export async function streamHermesChat(
  baseUrl: string,
  apiKey: string,
  params: {
    messages: ChatCompletionMessage[]
    model: string
    signal?: AbortSignal
  },
  callbacks: StreamChatCallbacks,
): Promise<void> {
  const response = await requestHermes(
    baseUrl,
    apiKey,
    '/v1/chat/completions',
    {
      body: JSON.stringify({
        messages: params.messages,
        model: params.model,
        stream: true,
      }),
      headers: {
        Accept: 'application/json, text/event-stream',
        'Content-Type': 'application/json',
      },
      method: 'POST',
      signal: params.signal,
    },
  )

  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    handleJsonChunk(
      (await response.json()) as Record<string, unknown>,
      callbacks,
    )
    return
  }

  const reader = response.body?.getReader()
  if (!reader) {
    throw new Error('Hermes 没有返回可读取的流。')
  }

  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')

    let boundary = buffer.indexOf('\n\n')
    while (boundary >= 0) {
      const block = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      boundary = buffer.indexOf('\n\n')

      const parsed = parseEventBlock(block)
      if (!parsed || !parsed.data || parsed.data === '[DONE]') {
        continue
      }

      try {
        const jsonPayload = JSON.parse(parsed.data) as Record<string, unknown>

        if (parsed.eventName === 'hermes.tool.progress') {
          handleToolProgressChunk(jsonPayload, callbacks)
          continue
        }

        handleJsonChunk(jsonPayload, callbacks)
      } catch {
        // Ignore malformed SSE chunks to keep the stream resilient.
      }
    }
  }
}
