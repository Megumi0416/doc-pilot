export type LlmMessageRole = "user" | "assistant"

export type LlmToolCallStatus = "pending" | "running" | "complete" | "error"

export type LlmToolCallSource = "tool_call" | "progress"

export type LlmToolCallItem = {
  anchorOffset?: number
  id: string
  name: string
  preview?: string
  argumentsText: string
  createdAt: number
  updatedAt: number
  source: LlmToolCallSource
  status: LlmToolCallStatus
  streamIndex?: number
}

export type LlmChatMessage = {
  id: string
  role: LlmMessageRole
  content: string
  createdAt: number
  error?: string
  model?: string
  provider?: string
  reasoning?: string
  streaming?: boolean
  toolCalls: LlmToolCallItem[]
}

export type LlmToolCallDelta = {
  argumentsChunk?: string
  id?: string
  index: number
  name?: string
}
