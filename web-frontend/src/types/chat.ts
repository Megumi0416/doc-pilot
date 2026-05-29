export type MessageRole = 'user' | 'assistant'
export type ToolCallStatus = 'pending' | 'running' | 'complete' | 'error'
export type ToolCallSource = 'tool_call' | 'progress'

export interface ToolCallItem {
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

export interface UsageStats {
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
}

export interface ChatMessage {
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

export interface ChatConversation {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
  latestResponseId?: string
  updatedAt: number
  model?: string
}

export interface UploadedFile {
  id: string
  name: string
  serverPath: string
  size: number
}

export interface ConversationSummary {
  id: string
  title: string
  model?: string
  apiMode?: string
  latestResponseId?: string
  totalInputTokens?: number
  totalOutputTokens?: number
  totalTokens?: number
  messageCount?: number
  lastMessageAt?: string
  createdAt?: string
}
