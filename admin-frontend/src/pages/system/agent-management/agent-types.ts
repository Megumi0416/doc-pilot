export type AgentHealthStatus = "UNKNOWN" | "ONLINE" | "OFFLINE" | "ERROR"

export type AgentEnabledFilter = "ALL" | "ENABLED" | "DISABLED"

export type AgentInstanceViewMode = "list" | "grid"

export type AgentInstanceOverview = {
  totalCount: number
  healthyCount: number
  abnormalCount: number
  todayConversationCount: number
  todayMessageCount: number
  averageLatencyMs: number
}

export type AgentInstanceRecord = {
  id: number
  name: string
  code: string
  description?: string
  baseUrl: string
  apiKeyMask?: string
  dashboardBaseUrl?: string
  dashboardApiKeyMask?: string
  lastDashboardCheckedAt?: string
  lastDashboardLatencyMs?: number
  lastDashboardMessage?: string
  defaultModel?: string
  modelName?: string
  modelProvider?: string
  modelBaseUrl?: string
  modelApiMode?: string
  modelContextLength?: number
  modelConfigJson?: string
  inputCreditPer1kTokens?: number
  outputCreditPer1kTokens?: number
  cacheReadCreditPer1kTokens?: number
  cacheWriteCreditPer1kTokens?: number
  systemPrompt?: string
  enabled: boolean
  healthStatus: AgentHealthStatus
  lastHealthCheckedAt?: string
  lastHealthLatencyMs?: number
  lastHealthMessage?: string
  sortOrder: number
  todayConversationCount: number
  todayMessageCount: number
  createTime?: string
  updateTime?: string
}

export type AgentInstanceCheckResult = {
  id: number
  name: string
  code: string
  baseUrl: string
  enabled: boolean
  healthStatus: AgentHealthStatus
  message: string
  dashboardMessage?: string
  checkedAt?: string
  latencyMs?: number
}

export type AgentInstanceModelOption = {
  id: string
  label: string
}

export type AgentInstanceFormValues = {
  name: string
  code: string
  description: string
  baseUrl: string
  apiKey: string
  dashboardBaseUrl: string
  dashboardApiKey: string
  defaultModel: string
  modelName: string
  modelProvider: string
  modelBaseUrl: string
  modelApiMode: string
  modelContextLength: number
  modelConfigJson: string
  inputCreditPer1kTokens: number
  outputCreditPer1kTokens: number
  cacheReadCreditPer1kTokens: number
  cacheWriteCreditPer1kTokens: number
  systemPrompt: string
  enabled: boolean
  sortOrder: number
}

export const EMPTY_AGENT_OVERVIEW: AgentInstanceOverview = {
  totalCount: 0,
  healthyCount: 0,
  abnormalCount: 0,
  todayConversationCount: 0,
  todayMessageCount: 0,
  averageLatencyMs: 0,
}

export const EMPTY_AGENT_FORM: AgentInstanceFormValues = {
  name: "",
  code: "",
  description: "",
  baseUrl: "",
  apiKey: "",
  dashboardBaseUrl: "",
  dashboardApiKey: "",
  defaultModel: "",
  modelName: "",
  modelProvider: "",
  modelBaseUrl: "",
  modelApiMode: "",
  modelContextLength: 0,
  modelConfigJson: "",
  inputCreditPer1kTokens: 0,
  outputCreditPer1kTokens: 0,
  cacheReadCreditPer1kTokens: 0,
  cacheWriteCreditPer1kTokens: 0,
  systemPrompt: "",
  enabled: true,
  sortOrder: 100,
}
