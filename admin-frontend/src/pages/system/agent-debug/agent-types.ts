export type MessageRole = "user" | "assistant"

export type ToolCallStatus = "pending" | "running" | "complete" | "error"

export type ToolCallSource = "tool_call" | "progress"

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

export type ChatMessage = {
  id: string
  role: MessageRole
  content: string
  createdAt: number
  error?: string
  model?: string
  reasoning?: string
  responseId?: string
  responseStatus?: string
  streaming?: boolean
  toolCalls: ToolCallItem[]
  usage?: UsageStats
  conversationUsage?: UsageStats
  cacheReadTokens?: number
  cacheWriteTokens?: number
  reasoningTokens?: number
  conversationCacheReadTokens?: number
  conversationCacheWriteTokens?: number
  contextLength?: number
  contextUsagePercent?: number
  usageStatus?: string
  turnCreditUsage?: CreditUsage
  conversationCreditUsage?: CreditUsage
  creditUsageStatus?: string
  rawStreamResponseUsageJson?: string
}

export type CreditUsage = {
  inputCredits?: number
  outputCredits?: number
  cacheReadCredits?: number
  cacheWriteCredits?: number
  totalCredits?: number
}

export type AgentConversationSummary = {
  id: number
  title: string
  model?: string
  agentInstanceId?: number
  agentInstanceName?: string
  apiMode?: string
  workspacePath?: string
  systemPromptSnapshot?: string
  latestResponseId?: string
  totalInputTokens?: number
  totalOutputTokens?: number
  totalTokens?: number
  totalCacheReadTokens?: number
  totalCacheWriteTokens?: number
  totalCreditUsage?: CreditUsage
  messageCount: number
  lastMessageAt?: string
  createTime?: string
  updateTime?: string
}

export type AgentConversationDetail = AgentConversationSummary & {
  messages: AgentMessageRecord[]
}

export type AgentMessageRecord = {
  id: number
  role: MessageRole
  content?: string
  reasoningContent?: string
  toolCalls?: ToolCallItem[]
  agentInstanceId?: number
  agentInstanceNameSnapshot?: string
  model?: string
  apiMode?: string
  responseId?: string
  previousResponseId?: string
  responseStatus?: string
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
  cacheReadTokens?: number
  cacheWriteTokens?: number
  reasoningTokens?: number
  conversationInputTokens?: number
  conversationOutputTokens?: number
  conversationTotalTokens?: number
  conversationCacheReadTokens?: number
  conversationCacheWriteTokens?: number
  conversationReasoningTokens?: number
  contextLength?: number
  contextUsagePercent?: number
  usageStatus?: string
  turnCreditUsage?: CreditUsage
  conversationCreditUsage?: CreditUsage
  creditUsageStatus?: string
  rawStreamResponseUsageJson?: string
  errorMessage?: string
  messageOrder?: number
  createTime?: string
}

export type HealthState = "idle" | "checking" | "online" | "offline"

export type HealthStatus = {
  detail: string
  state: HealthState
  checkedAt?: number
}

export type ModelOption = {
  id: string
  label: string
}

export type UsageStats = {
  promptTokens: number
  completionTokens: number
  totalTokens: number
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

export type UploadedFile = {
  id: string
  name: string
  serverPath: string
  size: number
}
