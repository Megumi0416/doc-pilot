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
  contextWindow?: number
  contextUsed?: number
  contextUsagePct?: number
  compressionCount?: number
  cacheReadTokens?: number
  cacheWriteTokens?: number
  reasoningTokens?: number
  // session-level cumulative (from /api/responses/{id}/context)
  sessionInputTokens?: number
  sessionOutputTokens?: number
  sessionTotalTokens?: number
  sessionCacheReadTokens?: number
  sessionCacheWriteTokens?: number
  sessionApiCallCount?: number
  sessionEstimatedCostUsd?: number
  sessionModel?: string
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
  workspacePath?: string
}

export type UploadedFile = {
  id: string
  name: string
  serverPath: string
  size: number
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
  draftModel: string
  messages: ChatMessage[]
  systemPrompt?: string
  workspacePath?: string
}
