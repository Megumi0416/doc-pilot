import type { ChatMessage, UsageStats } from "./agent-types"

export type ContextWindowUsage = {
  compressionCount?: number
  contextLength?: number
  lastCompletionTokens?: number
  lastPromptTokens?: number
  thresholdTokens?: number
  usagePercent?: number
}

export type DashboardResponseUsage = {
  id?: string
  object?: string
  status?: string
  usage?: UsageStats
}

export type DashboardSnapshotUsage = {
  apiCallCount?: number
  apiDuration?: number
  apiMode?: string
  approxInputTokens?: number
  assistantContentChars?: number
  assistantToolCallCount?: number
  baseUrl?: string
  finishReason?: string
  maxTokens?: number
  messageCount?: number
  model?: string
  platform?: string
  provider?: string
  requestCharCount?: number
  responseModel?: string
  sessionUsage?: UsageStats
  usage?: UsageStats
}

export type DashboardSessionUsage = {
  live?: DashboardLiveSession | null
  logical?: DashboardLogicalSession | null
}

export type DashboardLiveSession = {
  apiCallCount?: number
  cacheReadTokens?: number
  cacheWriteTokens?: number
  costSource?: string
  costStatus?: string
  estimatedCostUsd?: number
  id?: string
  inputTokens?: number
  messageCount?: number
  model?: string
  outputTokens?: number
  parentSessionId?: string | null
  reasoningTokens?: number
  toolCallCount?: number
  totalTokens?: number
}

export type DashboardLogicalSession = {
  inputTokens?: number
  outputTokens?: number
  rootSessionId?: string
  segmentCount?: number
  sessionIds?: string[]
  tipSessionId?: string
  totalTokens?: number
}

export type ContextUsageReport = {
  context?: ContextWindowUsage
  lookup?: {
    conversation?: string | null
    followsCompression?: boolean
    kind?: string
    requestedSessionId?: string | null
    resolvedSessionId?: string | null
    responseId?: string
  }
  response?: DashboardResponseUsage | null
  session?: DashboardSessionUsage
  snapshot?: DashboardSnapshotUsage | null
}

export type ContextUsageSnapshot = {
  contextLength?: number
  report?: ContextUsageReport | null
  usagePercent?: number
  usedTokens?: number
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value ? value : undefined
}

function readNullableString(value: unknown): string | null | undefined {
  if (value === null) {
    return null
  }
  return readString(value)
}

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined
}

function readBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined
}

function readStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) {
    return undefined
  }
  return value.filter((entry): entry is string => typeof entry === "string")
}

function normalizeUsage(usageRecord: Record<string, unknown> | null): UsageStats | undefined {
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
    promptTokens == null &&
    completionTokens == null &&
    totalTokens == null
  ) {
    return undefined
  }

  return {
    completionTokens: completionTokens ?? 0,
    promptTokens: promptTokens ?? 0,
    totalTokens: totalTokens ?? (promptTokens ?? 0) + (completionTokens ?? 0),
  }
}

export function parseResponseUsage(rawUsageJson?: string): UsageStats | undefined {
  if (!rawUsageJson) {
    return undefined
  }
  try {
    return normalizeUsage(readRecord(JSON.parse(rawUsageJson)))
  } catch {
    return undefined
  }
}

export function parseContextUsageReport(rawReportJson?: string): ContextUsageReport | null {
  if (!rawReportJson) {
    return null
  }
  try {
    const root = readRecord(JSON.parse(rawReportJson))
    if (!root) {
      return null
    }

    const lookup = readRecord(root.lookup)
    const response = readRecord(root.response)
    const context = readRecord(root.context)
    const snapshot = readRecord(root.snapshot)
    const session = readRecord(root.session)
    const live = readRecord(session?.live)
    const logical = readRecord(session?.logical)

    return {
      context: context
        ? {
            compressionCount: readNumber(context.compression_count),
            contextLength: readNumber(context.context_length),
            lastCompletionTokens: readNumber(context.last_completion_tokens),
            lastPromptTokens: readNumber(context.last_prompt_tokens),
            thresholdTokens: readNumber(context.threshold_tokens),
            usagePercent: readNumber(context.usage_percent),
          }
        : undefined,
      lookup: lookup
        ? {
            conversation: readNullableString(lookup.conversation),
            followsCompression: readBoolean(lookup.follows_compression),
            kind: readString(lookup.kind),
            requestedSessionId: readNullableString(lookup.requested_session_id),
            resolvedSessionId: readNullableString(lookup.resolved_session_id),
            responseId: readString(lookup.response_id),
          }
        : undefined,
      response: response
        ? {
            id: readString(response.id),
            object: readString(response.object),
            status: readString(response.status),
            usage: normalizeUsage(readRecord(response.usage)),
          }
        : null,
      session: {
        live: live
          ? {
              apiCallCount: readNumber(live.api_call_count),
              cacheReadTokens: readNumber(live.cache_read_tokens),
              cacheWriteTokens: readNumber(live.cache_write_tokens),
              costSource: readString(live.cost_source),
              costStatus: readString(live.cost_status),
              estimatedCostUsd: readNumber(live.estimated_cost_usd),
              id: readString(live.id),
              inputTokens: readNumber(live.input_tokens),
              messageCount: readNumber(live.message_count),
              model: readString(live.model),
              outputTokens: readNumber(live.output_tokens),
              parentSessionId: readNullableString(live.parent_session_id),
              reasoningTokens: readNumber(live.reasoning_tokens),
              toolCallCount: readNumber(live.tool_call_count),
              totalTokens: readNumber(live.total_tokens),
            }
          : null,
        logical: logical
          ? {
              inputTokens: readNumber(logical.input_tokens),
              outputTokens: readNumber(logical.output_tokens),
              rootSessionId: readString(logical.root_session_id),
              segmentCount: readNumber(logical.segment_count),
              sessionIds: readStringArray(logical.session_ids),
              tipSessionId: readString(logical.tip_session_id),
              totalTokens: readNumber(logical.total_tokens),
            }
          : null,
      },
      snapshot: snapshot
        ? {
            apiCallCount: readNumber(snapshot.api_call_count),
            apiDuration: readNumber(snapshot.api_duration),
            apiMode: readString(snapshot.api_mode),
            approxInputTokens: readNumber(snapshot.approx_input_tokens),
            assistantContentChars: readNumber(snapshot.assistant_content_chars),
            assistantToolCallCount: readNumber(snapshot.assistant_tool_call_count),
            baseUrl: readString(snapshot.base_url),
            finishReason: readString(snapshot.finish_reason),
            maxTokens: readNumber(snapshot.max_tokens),
            messageCount: readNumber(snapshot.message_count),
            model: readString(snapshot.model),
            platform: readString(snapshot.platform),
            provider: readString(snapshot.provider),
            requestCharCount: readNumber(snapshot.request_char_count),
            responseModel: readString(snapshot.response_model),
            sessionUsage: normalizeUsage(readRecord(snapshot.session_usage)),
            usage: normalizeUsage(readRecord(snapshot.usage)),
          }
        : null,
    }
  } catch {
    return null
  }
}

export function getMessageResponseUsage(
  message?: ChatMessage | null,
): UsageStats | undefined {
  return parseResponseUsage(message?.rawStreamResponseUsageJson) ?? message?.usage
}

export function getContextUsageSnapshot(message?: ChatMessage | null): ContextUsageSnapshot {
  const report = parseContextUsageReport(message?.dashboardReportJson)
  const context = report?.context
  const contextLength = context?.contextLength ?? message?.contextLength
  const usagePercent = context?.usagePercent ?? message?.contextUsagePercent
  const usedTokens =
    context?.lastPromptTokens ??
    (contextLength != null && usagePercent != null
      ? Math.round((contextLength * usagePercent) / 100)
      : undefined)

  return {
    contextLength,
    report,
    usagePercent,
    usedTokens,
  }
}
