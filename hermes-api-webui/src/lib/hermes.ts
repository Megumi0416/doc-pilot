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

  // Extract extended fields from Business API response
  const contextWindow = readNumber(usageRecord.context_window)
  const contextUsed = readNumber(usageRecord.context_used)
  const contextUsagePct = readNumber(usageRecord.context_usage_pct)
  const compressionCount = readNumber(usageRecord.compression_count)
  const cacheReadTokens = readNumber(usageRecord.cache_read_tokens)
  const cacheWriteTokens = readNumber(usageRecord.cache_write_tokens)
  const reasoningTokens = readNumber(usageRecord.reasoning_tokens)

  return {
    promptTokens: promptTokens ?? 0,
    completionTokens: completionTokens ?? 0,
    totalTokens:
      totalTokens ?? (promptTokens ?? 0) + (completionTokens ?? 0),
    contextWindow,
    contextUsed,
    contextUsagePct,
    compressionCount,
    cacheReadTokens,
    cacheWriteTokens,
    reasoningTokens,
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

export type ContextWindowInfo = {
  contextWindow: number | null
  contextUsed: number | null
  contextUsagePct: number | null
  compressionCount: number | null
  // 从 usage.turn 补充流式未返回的字段
  promptTokens?: number
  cacheReadTokens?: number
  cacheWriteTokens?: number
  reasoningTokens?: number
  // session 累计
  sessionInputTokens?: number
  sessionOutputTokens?: number
  sessionTotalTokens?: number
  sessionCacheReadTokens?: number
  sessionCacheWriteTokens?: number
  sessionReasoningTokens?: number
  sessionApiCallCount?: number
  sessionEstimatedCostUsd?: number
  sessionModel?: string
}

export async function fetchContextWindowInfo(
  baseUrl: string,
  apiKey: string,
  responseId: string,
): Promise<ContextWindowInfo | null> {
  const response = await requestHermes(
    baseUrl,
    apiKey,
    `/api/responses/${encodeURIComponent(responseId)}/context`,
    { headers: { Accept: 'application/json' } },
  )
  const root = readRecord(await response.json())
  const usageNode = readRecord(root?.usage)
  const turnUsage = readRecord(usageNode?.turn)
  const sessionTotal = readRecord(usageNode?.session_total)
  const ctxWindow = readRecord(root?.context_window)

  const contextWindow =
    readNumber(turnUsage?.context_window) ?? readNumber(ctxWindow?.total) ?? null
  const contextUsed =
    readNumber(turnUsage?.context_used) ?? readNumber(ctxWindow?.used) ?? null
  const contextUsagePct =
    readNumber(turnUsage?.context_usage_pct) ?? readNumber(ctxWindow?.usage_pct) ?? null

  // 如果上下文窗口信息和流式 usage 都没数据，说明 context 端点不可用
  if (contextWindow === null && !turnUsage) {
    return null
  }

  return {
    contextWindow,
    contextUsed,
    contextUsagePct,
    compressionCount: readNumber(ctxWindow?.compression_count) ?? readNumber(turnUsage?.compression_count) ?? null,
    promptTokens: readNumber(turnUsage?.prompt_tokens),
    cacheReadTokens: readNumber(turnUsage?.cache_read_tokens),
    cacheWriteTokens: readNumber(turnUsage?.cache_write_tokens),
    reasoningTokens: readNumber(turnUsage?.reasoning_tokens),
    sessionInputTokens: readNumber(sessionTotal?.input_tokens),
    sessionOutputTokens: readNumber(sessionTotal?.output_tokens),
    sessionTotalTokens: readNumber(sessionTotal?.total_tokens),
    sessionCacheReadTokens: readNumber(sessionTotal?.cache_read_tokens),
    sessionCacheWriteTokens: readNumber(sessionTotal?.cache_write_tokens),
    sessionReasoningTokens: readNumber(sessionTotal?.reasoning_tokens),
    sessionApiCallCount: readNumber(sessionTotal?.api_call_count),
    sessionEstimatedCostUsd: readNumber(sessionTotal?.estimated_cost_usd),
    sessionModel: readString(sessionTotal?.model) || undefined,
  }
}

export type UploadFileResult = {
  file_id: string
  filename: string
  path: string
  size: number
}

export async function uploadFileToWorkspace(
  baseUrl: string,
  apiKey: string,
  file: File,
  targetPath: string,
  overwrite = false,
): Promise<UploadFileResult> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('target_path', targetPath)
  formData.append('overwrite', overwrite ? 'true' : 'false')

  const response = await requestHermes(baseUrl, apiKey, '/api/files', {
    body: formData,
    method: 'POST',
  })

  const json = (await response.json()) as Record<string, unknown>
  return {
    file_id: readString(json.file_id) || '',
    filename: readString(json.filename) || file.name,
    path: readString(json.path) || targetPath,
    size: (typeof json.size === 'number' ? json.size : 0) as number,
  }
}

export function buildFileDownloadUrl(
  baseUrl: string,
  apiKey: string,
  path: string,
  fileName: string,
): string {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl)
  const params = new URLSearchParams()
  if (path) params.set('path', path)
  params.set('file_name', fileName)
  const apiKeyRecord = normalizeApiKey(apiKey)
  const auth = apiKeyRecord ? apiKeyRecord.authorizationValue : ''
  return JSON.stringify({
    proxyUrl: `${PROXY_PREFIX}/api/files?${params.toString()}`,
    target: normalizedBaseUrl,
    auth,
  })
}

export async function downloadFile(
  baseUrl: string,
  apiKey: string,
  path: string,
  fileName: string,
): Promise<void> {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl)
  const params = new URLSearchParams()
  if (path) params.set('path', path)
  params.set('file_name', fileName)

  const headers = new Headers()
  headers.set('x-hermes-target', normalizedBaseUrl)
  const apiKeyRecord = normalizeApiKey(apiKey)
  if (apiKeyRecord) {
    headers.set('authorization', apiKeyRecord.authorizationValue)
  }

  const response = await fetch(`${PROXY_PREFIX}/api/files?${params.toString()}`, {
    headers,
  })

  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(`下载失败: ${text || response.status}`)
  }

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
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
    instructions?: string
  },
  callbacks: StreamChatCallbacks,
): Promise<void> {
  const requestBody: Record<string, unknown> = {
    input: params.input,
    model: params.model,
    store: true,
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

  if (params.instructions) {
    requestBody.instructions = params.instructions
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
