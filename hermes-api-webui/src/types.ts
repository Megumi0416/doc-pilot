export type ApiMode = 'chat_completions' | 'responses'

export type MessageRole = 'user' | 'assistant'

export type ToolCallStatus = 'pending' | 'running' | 'complete' | 'error'

export type ToolCallSource = 'tool_call' | 'progress'

export type ToolCallItem = {
  anchorOffset?: number
  id: string
  name: string
  preview?: string
  argumentsText: string
  createdAt: number
  updatedAt: number
  source: ToolCallSource
  status: ToolCallStatus
  streamIndex?: number
}

export type UsageStats = {
  promptTokens: number
  completionTokens: number
  totalTokens: number
}

export type ContextUsageStatus = 'idle' | 'loading' | 'ready' | 'error'

export type ContextUsageLookup = {
  kind?: string
  responseId?: string
  conversation?: string | null
  requestedSessionId?: string | null
  resolvedSessionId?: string | null
  followsCompression: boolean
}

export type ContextWindowUsage = {
  contextLength: number
  thresholdTokens: number
  lastPromptTokens: number
  lastCompletionTokens: number
  compressionCount: number
  usagePercent: number | null
}

export type ContextUsageResponse = {
  id?: string
  object?: string
  status?: string
  usage?: UsageStats
}

export type ContextUsageSnapshot = {
  capturedAt?: number
  platform?: string
  model?: string
  provider?: string
  baseUrl?: string
  apiMode?: string
  apiCallCount?: number
  apiDuration?: number
  finishReason?: string
  messageCount?: number
  approxInputTokens?: number
  requestCharCount?: number
  maxTokens?: number
  responseModel?: string
  assistantContentChars?: number
  assistantToolCallCount?: number
  usage?: UsageStats
  sessionUsage?: UsageStats
}

export type ContextUsageLiveSession = {
  id?: string
  parentSessionId?: string | null
  model?: string
  startedAt?: number
  endedAt?: number | null
  endReason?: string | null
  messageCount?: number
  toolCallCount?: number
  apiCallCount?: number
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
  cacheReadTokens?: number
  cacheWriteTokens?: number
  reasoningTokens?: number
  estimatedCostUsd?: number
  costStatus?: string
  costSource?: string
}

export type ContextUsageLogicalSession = {
  rootSessionId?: string
  tipSessionId?: string
  sessionIds: string[]
  segmentCount?: number
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
}

export type ContextUsageReport = {
  lookup?: ContextUsageLookup
  response?: ContextUsageResponse | null
  context: ContextWindowUsage
  snapshot?: ContextUsageSnapshot | null
  session: {
    live?: ContextUsageLiveSession | null
    logical?: ContextUsageLogicalSession | null
  }
}

export type ChatMessage = {
  id: string
  role: MessageRole
  content: string
  createdAt: number
  error?: string
  model?: string
  reasoning?: string
  responseId?: string
  streaming?: boolean
  toolCalls: ToolCallItem[]
  contextUsage?: ContextUsageReport | null
  contextUsageError?: string
  contextUsageStatus?: ContextUsageStatus
  usage?: UsageStats
}

export type ChatConversation = {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
  latestResponseId?: string
  updatedAt: number
  model?: string
}

export type HealthState = 'idle' | 'checking' | 'online' | 'offline'

export type HealthStatus = {
  detail: string
  state: HealthState
  checkedAt?: number
}

export type ModelOption = {
  id: string
  label: string
}

export type PersistedState = {
  activeConversationId?: string
  apiBaseUrl: string
  apiKey: string
  apiMode?: ApiMode
  conversations?: ChatConversation[]
  dashboardApiKey?: string
  dashboardBaseUrl?: string
  draftModel: string
  messages: ChatMessage[]
}
