import type { ContextUsageReport, ModelOption, UsageStats } from '../types'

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
  onResponseId?: (responseId: string) => void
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

function readNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function readNullableString(value: unknown): string | null | undefined {
  if (value === null) {
    return null
  }

  return typeof value === 'string' ? value : undefined
}

function readStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value.filter((entry): entry is string => typeof entry === 'string')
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
  return requestProxyTarget(baseUrl, apiKey, path, init, {
    label: 'Hermes',
    missingBaseUrlMessage: '请先填写 Hermes API 地址。',
  })
}

async function requestProxyTarget(
  baseUrl: string,
  apiKey: string,
  path: string,
  init: RequestInit | undefined,
  options: {
    label: string
    missingBaseUrlMessage: string
  },
): Promise<Response> {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl)

  if (!normalizedBaseUrl) {
    throw new Error(options.missingBaseUrlMessage)
  }

  const headers = new Headers(init?.headers)
  headers.set('x-hermes-target', normalizedBaseUrl)

  const normalizedApiKey = normalizeApiKey(apiKey)
  if (normalizedApiKey) {
    headers.set('authorization', normalizedApiKey.authorizationValue)
  }

  const method = init?.method || 'GET'
  console.info(`[hermes-ui] ${options.label.toLowerCase()} request`, {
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
    console.error(`[hermes-ui] ${options.label.toLowerCase()} request failed`, {
      message,
      method,
      path,
      proxyId: response.headers.get('x-hermes-proxy-id'),
      status: response.status,
      target: normalizedBaseUrl,
    })
    throw new Error(message)
  }

  console.info(`[hermes-ui] ${options.label.toLowerCase()} request ok`, {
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
  const usage = normalizeUsageStats(usageRecord, 'chat_completions')
  if (usage) {
    callbacks.onUsage?.(usage)
  }
}

function normalizeUsageStats(
  usageRecord: Record<string, unknown> | null,
  mode: 'chat_completions' | 'responses',
): UsageStats | null {
  if (!usageRecord) {
    return null
  }

  const promptTokensKey =
    mode === 'responses' ? 'input_tokens' : 'prompt_tokens'
  const completionTokensKey =
    mode === 'responses' ? 'output_tokens' : 'completion_tokens'

  const promptTokens =
    typeof usageRecord[promptTokensKey] === 'number' &&
    Number.isFinite(usageRecord[promptTokensKey])
      ? (usageRecord[promptTokensKey] as number)
      : undefined
  const completionTokens =
    typeof usageRecord[completionTokensKey] === 'number' &&
    Number.isFinite(usageRecord[completionTokensKey])
      ? (usageRecord[completionTokensKey] as number)
      : undefined
  const totalTokens =
    typeof usageRecord.total_tokens === 'number' &&
    Number.isFinite(usageRecord.total_tokens)
      ? usageRecord.total_tokens
      : undefined

  if (
    promptTokens === undefined &&
    completionTokens === undefined &&
    totalTokens === undefined
  ) {
    return null
  }

  return {
    promptTokens: promptTokens ?? 0,
    completionTokens: completionTokens ?? 0,
    totalTokens:
      totalTokens ?? (promptTokens ?? 0) + (completionTokens ?? 0),
  }
}

function normalizeUsageStatsFromAny(
  usageRecord: Record<string, unknown> | null,
): UsageStats | undefined {
  if (!usageRecord) {
    return undefined
  }

  const promptTokens =
    readNumber(usageRecord.input_tokens) ?? readNumber(usageRecord.prompt_tokens)
  const completionTokens =
    readNumber(usageRecord.output_tokens) ??
    readNumber(usageRecord.completion_tokens)
  const totalTokens = readNumber(usageRecord.total_tokens)

  if (
    promptTokens === undefined &&
    completionTokens === undefined &&
    totalTokens === undefined
  ) {
    return undefined
  }

  return {
    promptTokens: promptTokens ?? 0,
    completionTokens: completionTokens ?? 0,
    totalTokens: totalTokens ?? (promptTokens ?? 0) + (completionTokens ?? 0),
  }
}

function normalizeContextUsageReport(payload: unknown): ContextUsageReport {
  const root = readRecord(payload)
  const lookupRecord = readRecord(root?.lookup)
  const responseRecord = readRecord(root?.response)
  const contextRecord = readRecord(root?.context)
  const snapshotRecord = readRecord(root?.snapshot)
  const sessionRecord = readRecord(root?.session)
  const liveSessionRecord = readRecord(sessionRecord?.live)
  const logicalSessionRecord = readRecord(sessionRecord?.logical)

  return {
    lookup: lookupRecord
      ? {
          conversation: readNullableString(lookupRecord.conversation),
          followsCompression: Boolean(lookupRecord.follows_compression),
          kind: readString(lookupRecord.kind) || undefined,
          requestedSessionId: readNullableString(lookupRecord.requested_session_id),
          resolvedSessionId: readNullableString(lookupRecord.resolved_session_id),
          responseId: readString(lookupRecord.response_id) || undefined,
        }
      : undefined,
    response: responseRecord
      ? {
          id: readString(responseRecord.id) || undefined,
          object: readString(responseRecord.object) || undefined,
          status: readString(responseRecord.status) || undefined,
          usage: normalizeUsageStatsFromAny(readRecord(responseRecord.usage)),
        }
      : null,
    context: {
      compressionCount: readNumber(contextRecord?.compression_count) ?? 0,
      contextLength: readNumber(contextRecord?.context_length) ?? 0,
      lastCompletionTokens: readNumber(contextRecord?.last_completion_tokens) ?? 0,
      lastPromptTokens: readNumber(contextRecord?.last_prompt_tokens) ?? 0,
      thresholdTokens: readNumber(contextRecord?.threshold_tokens) ?? 0,
      usagePercent: readNumber(contextRecord?.usage_percent) ?? null,
    },
    snapshot: snapshotRecord
      ? {
          apiCallCount: readNumber(snapshotRecord.api_call_count),
          apiDuration: readNumber(snapshotRecord.api_duration),
          apiMode: readString(snapshotRecord.api_mode) || undefined,
          approxInputTokens: readNumber(snapshotRecord.approx_input_tokens),
          assistantContentChars: readNumber(snapshotRecord.assistant_content_chars),
          assistantToolCallCount: readNumber(snapshotRecord.assistant_tool_call_count),
          baseUrl: readString(snapshotRecord.base_url) || undefined,
          capturedAt: readNumber(snapshotRecord.captured_at),
          finishReason: readString(snapshotRecord.finish_reason) || undefined,
          maxTokens: readNumber(snapshotRecord.max_tokens),
          messageCount: readNumber(snapshotRecord.message_count),
          model: readString(snapshotRecord.model) || undefined,
          platform: readString(snapshotRecord.platform) || undefined,
          provider: readString(snapshotRecord.provider) || undefined,
          requestCharCount: readNumber(snapshotRecord.request_char_count),
          responseModel: readString(snapshotRecord.response_model) || undefined,
          sessionUsage: normalizeUsageStatsFromAny(
            readRecord(snapshotRecord.session_usage),
          ),
          usage: normalizeUsageStatsFromAny(readRecord(snapshotRecord.usage)),
        }
      : null,
    session: {
      live: liveSessionRecord
        ? {
            apiCallCount: readNumber(liveSessionRecord.api_call_count),
            cacheReadTokens: readNumber(liveSessionRecord.cache_read_tokens),
            cacheWriteTokens: readNumber(liveSessionRecord.cache_write_tokens),
            costSource: readString(liveSessionRecord.cost_source) || undefined,
            costStatus: readString(liveSessionRecord.cost_status) || undefined,
            endedAt: readNumber(liveSessionRecord.ended_at),
            endReason: readNullableString(liveSessionRecord.end_reason),
            estimatedCostUsd: readNumber(liveSessionRecord.estimated_cost_usd),
            id: readString(liveSessionRecord.id) || undefined,
            inputTokens: readNumber(liveSessionRecord.input_tokens),
            messageCount: readNumber(liveSessionRecord.message_count),
            model: readString(liveSessionRecord.model) || undefined,
            outputTokens: readNumber(liveSessionRecord.output_tokens),
            parentSessionId: readNullableString(
              liveSessionRecord.parent_session_id,
            ),
            reasoningTokens: readNumber(liveSessionRecord.reasoning_tokens),
            startedAt: readNumber(liveSessionRecord.started_at),
            toolCallCount: readNumber(liveSessionRecord.tool_call_count),
            totalTokens: readNumber(liveSessionRecord.total_tokens),
          }
        : null,
      logical: logicalSessionRecord
        ? {
            inputTokens: readNumber(logicalSessionRecord.input_tokens),
            outputTokens: readNumber(logicalSessionRecord.output_tokens),
            rootSessionId: readString(logicalSessionRecord.root_session_id) || undefined,
            segmentCount: readNumber(logicalSessionRecord.segment_count),
            sessionIds: readStringArray(logicalSessionRecord.session_ids),
            tipSessionId: readString(logicalSessionRecord.tip_session_id) || undefined,
            totalTokens: readNumber(logicalSessionRecord.total_tokens),
          }
        : null,
    },
  }
}

export async function fetchContextUsageByResponse(
  dashboardBaseUrl: string,
  apiKey: string,
  responseId: string,
): Promise<ContextUsageReport> {
  const response = await requestProxyTarget(
    dashboardBaseUrl,
    apiKey,
    `/api/plugins/context-usage/by-response/${encodeURIComponent(responseId)}`,
    {
      headers: {
        Accept: 'application/json',
      },
    },
    {
      label: 'Dashboard',
      missingBaseUrlMessage: '请先填写 Dashboard API 地址。',
    },
  )

  return normalizeContextUsageReport(await response.json())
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

function extractResponsesText(payload: Record<string, unknown>): string {
  const output = Array.isArray(payload.output) ? payload.output : []
  const parts: string[] = []

  for (const item of output) {
    const itemRecord = readRecord(item)
    if (readString(itemRecord?.type) !== 'message') {
      continue
    }

    const contentItems = Array.isArray(itemRecord?.content)
      ? itemRecord.content
      : []

    for (const contentItem of contentItems) {
      const contentRecord = readRecord(contentItem)
      const contentType = readString(contentRecord?.type)
      if (contentType === 'output_text' || contentType === 'input_text') {
        const text = readString(contentRecord?.text)
        if (text) {
          parts.push(text)
        }
      }
    }
  }

  return parts.join('')
}

function emitResponsesToolItem(
  item: Record<string, unknown>,
  eventName: string,
  callbacks: StreamChatCallbacks,
  state: {
    nextToolIndex: number
    toolIndexesByCallId: Map<string, number>
    toolNamesByCallId: Map<string, string>
  },
): void {
  const itemType = readString(item.type)

  if (itemType === 'function_call' && eventName === 'response.output_item.done') {
    const callId = readString(item.call_id)
    const functionName = readString(item.name) || 'tool'
    const argumentsText = readString(item.arguments)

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
      state.toolNamesByCallId.set(callId, functionName)
    }

    callbacks.onToolCallDelta?.({
      argumentsChunk: argumentsText || undefined,
      id: callId || undefined,
      index: toolIndex,
      name: functionName,
    })
    return
  }

  if (itemType === 'function_call_output' && eventName === 'response.output_item.added') {
    const callId = readString(item.call_id)
    const outputItems = Array.isArray(item.output) ? item.output : []
    const outputTexts = outputItems
      .map((outputItem) => {
        const outputRecord = readRecord(outputItem)
        return readString(outputRecord?.text)
      })
      .filter(Boolean)
    const functionName =
      (callId && state.toolNamesByCallId.get(callId)) || 'tool'

    callbacks.onToolProgress?.({
      id: callId || undefined,
      label: outputTexts.join('\n') || undefined,
      name: functionName,
      phase: readString(item.status) || 'complete',
    })
  }
}

function handleResponsesPayload(
  payload: Record<string, unknown>,
  eventName: string,
  callbacks: StreamChatCallbacks,
  state: {
    nextToolIndex: number
    receivedAnyTextDelta: boolean
    toolIndexesByCallId: Map<string, number>
    toolNamesByCallId: Map<string, string>
  },
): void {
  if (eventName === 'response.created') {
    const responseRecord = readRecord(payload.response)
    const responseId = readString(responseRecord?.id)
    if (responseId) {
      callbacks.onResponseId?.(responseId)
    }
    return
  }

  if (eventName === 'response.output_text.delta') {
    const delta = readString(payload.delta)
    if (delta) {
      state.receivedAnyTextDelta = true
      callbacks.onContentDelta(delta)
    }
    return
  }

  if (
    eventName === 'response.output_item.added' ||
    eventName === 'response.output_item.done'
  ) {
    const itemRecord = readRecord(payload.item)
    if (itemRecord) {
      emitResponsesToolItem(itemRecord, eventName, callbacks, state)
    }
    return
  }

  if (
    eventName === 'response.completed' ||
    eventName === 'response.failed' ||
    eventName === 'response.incomplete'
  ) {
    const responseRecord =
      readRecord(payload.response) ||
      (readString(payload.object) === 'response' ? payload : null)
    const responseId = readString(responseRecord?.id)
    if (responseId) {
      callbacks.onResponseId?.(responseId)
    }

    if (responseRecord) {
      const usage = normalizeUsageStats(readRecord(responseRecord.usage), 'responses')
      if (usage) {
        callbacks.onUsage?.(usage)
      }

      if (!state.receivedAnyTextDelta) {
        const finalText = extractResponsesText(responseRecord)
        if (finalText) {
          callbacks.onContentDelta(finalText)
        }
      }
    }
    return
  }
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

export async function streamHermesResponse(
  baseUrl: string,
  apiKey: string,
  params: {
    conversationHistory?: Array<{
      content: string
      role: 'assistant' | 'user'
    }>
    input: string
    model: string
    previousResponseId?: string
    signal?: AbortSignal
  },
  callbacks: StreamChatCallbacks,
): Promise<void> {
  const requestBody: Record<string, unknown> = {
    input: params.input,
    model: params.model,
    stream: true,
  }

  if (params.previousResponseId) {
    requestBody.previous_response_id = params.previousResponseId
  } else if (
    params.conversationHistory &&
    params.conversationHistory.length > 0
  ) {
    requestBody.conversation_history = params.conversationHistory
  }

  const response = await requestHermes(baseUrl, apiKey, '/v1/responses', {
    body: JSON.stringify(requestBody),
    headers: {
      Accept: 'application/json, text/event-stream',
      'Content-Type': 'application/json',
    },
    method: 'POST',
    signal: params.signal,
  })

  const parserState = {
    nextToolIndex: 0,
    receivedAnyTextDelta: false,
    toolIndexesByCallId: new Map<string, number>(),
    toolNamesByCallId: new Map<string, string>(),
  }

  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    handleResponsesPayload(
      (await response.json()) as Record<string, unknown>,
      'response.completed',
      callbacks,
      parserState,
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
    if (done) {
      break
    }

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
        handleResponsesPayload(
          JSON.parse(parsed.data) as Record<string, unknown>,
          parsed.eventName,
          callbacks,
          parserState,
        )
      } catch {
        // Ignore malformed SSE chunks to keep the stream resilient.
      }
    }
  }
}
