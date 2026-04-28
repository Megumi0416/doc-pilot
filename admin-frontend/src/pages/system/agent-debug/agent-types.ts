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
  streaming?: boolean
  toolCalls: ToolCallItem[]
}

export type AgentConversationSummary = {
  id: number
  title: string
  model?: string
  agentInstanceId?: number
  agentInstanceName?: string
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
