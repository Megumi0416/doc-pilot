export type MessageRole = 'user' | 'assistant'
export type ToolCallStatus = 'pending' | 'running' | 'complete' | 'error'
export type ToolCallSource = 'tool_call' | 'progress'
export type CreditValue = number | string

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

export interface WebCreditUsageVO {
  inputCredits?: CreditValue
  outputCredits?: CreditValue
  cacheReadCredits?: CreditValue
  cacheWriteCredits?: CreditValue
  totalCredits?: CreditValue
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
  files?: ChatFileBlock[]
  uploadedFiles?: UploadedFile[]
  usage?: UsageStats
  usageStatus?: string
  turnCreditUsage?: WebCreditUsageVO
  conversationCreditUsage?: WebCreditUsageVO
  creditUsageStatus?: string
}

export interface ChatFileBlock {
  filename: string
  displayName: string
}

export interface ChatConversation {
  id: string
  title: string
  messages: ChatMessage[]
  files?: WorkspaceFile[]
  createdAt: number
  latestResponseId?: string
  updatedAt: number
  model?: string
  totalCreditUsage?: WebCreditUsageVO
  totalCredits?: CreditValue
}

export interface UploadedFile {
  id: string
  name: string
  relativePath: string
  size: number
  mimeType?: string
}

export interface WorkspaceFile {
  id: number
  fileRole?: 'UPLOAD' | 'OUTPUT' | string
  displayName: string
  relativePath: string
  size?: number
  mimeType?: string
  sourceMessageId?: number
  createTime?: string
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
  totalCreditUsage?: WebCreditUsageVO
  totalCredits?: CreditValue
  messageCount?: number
  lastMessageAt?: string
  createdAt?: string
  createTime?: string
}
