export type LlmModelConfigProtocolType = "CHAT_COMPLETIONS" | "RESPONSES"

export type LlmModelConfigStatusFilter = "ALL" | "ENABLED" | "DISABLED"

export type LlmModelConfigRecord = {
  id: number
  provider: string
  displayName: string
  modelName: string
  baseUrl: string
  protocolType: LlmModelConfigProtocolType
  remark?: string
  enabled: boolean
  sortOrder: number
  inputPointsPer1kToken: number
  outputPointsPer1kToken: number
  lastDiscoveredAt?: string
  createTime?: string
  updateTime?: string
}

export type LlmModelConfigDetail = LlmModelConfigRecord & {
  apiKeyMask?: string
  lastModelsJson?: string
}

export type LlmModelOption = {
  id: string
  label: string
}

export type LlmConnectionCheckResult = {
  online: boolean
  detail: string
  checkedAt?: string
}

export type LlmConnectionFormValues = {
  baseUrl: string
  apiKey: string
  protocolType: LlmModelConfigProtocolType
}

export type LlmModelConfigFormValues = {
  provider: string
  displayName: string
  modelName: string
  baseUrl: string
  apiKey: string
  protocolType: LlmModelConfigProtocolType
  remark: string
  enabled: boolean
  sortOrder: number
  inputPointsPer1kToken: number
  outputPointsPer1kToken: number
}

export const EMPTY_LLM_MODEL_FORM: LlmModelConfigFormValues = {
  apiKey: "",
  baseUrl: "",
  displayName: "",
  enabled: true,
  inputPointsPer1kToken: 0,
  modelName: "",
  outputPointsPer1kToken: 0,
  protocolType: "CHAT_COMPLETIONS",
  provider: "",
  remark: "",
  sortOrder: 100,
}
