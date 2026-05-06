import { getAgentInstance } from "@/api/generated/agent-instance/agent-instance"
import type {
  AgentInstanceCheckVO as GeneratedCheckResult,
  AgentInstanceOverviewVO as GeneratedOverview,
  AgentInstanceVO as GeneratedInstance,
  AgentModelVO as GeneratedModel,
} from "@/api/generated/model"
import type {
  AgentHealthStatus,
  AgentInstanceCheckResult,
  AgentInstanceFormValues,
  AgentInstanceModelOption,
  AgentInstanceOverview,
  AgentInstanceRecord,
} from "./agent-types"

type GeneratedResponse<T> = {
  code?: number
  message?: string
  data?: T
}

type ListAgentInstanceOptions = {
  keyword?: string
  enabled?: boolean
  healthStatus?: AgentHealthStatus
}

const agentInstanceApi = getAgentInstance()

type ExtendedAgentInstance = GeneratedInstance & {
  cacheReadCreditPer1kTokens?: number
  cacheWriteCreditPer1kTokens?: number
  inputCreditPer1kTokens?: number
  modelApiMode?: string
  modelBaseUrl?: string
  modelConfigJson?: string
  modelContextLength?: number
  modelName?: string
  modelProvider?: string
  outputCreditPer1kTokens?: number
  systemPrompt?: string
}

function unwrapGenerated<T>(payload: GeneratedResponse<T>, fallback: T): T {
  if (payload.code !== 200) {
    throw new Error(payload.message || "请求失败")
  }
  return payload.data ?? fallback
}

function normalizeHealthStatus(status?: string): AgentHealthStatus {
  switch (status) {
    case "ONLINE":
    case "OFFLINE":
    case "ERROR":
      return status
    default:
      return "UNKNOWN"
  }
}

function normalizeInstance(instance: GeneratedInstance): AgentInstanceRecord {
  const detail = instance as ExtendedAgentInstance
  return {
    apiKeyMask: instance.apiKeyMask || undefined,
    baseUrl: instance.baseUrl || "",
    code: instance.code || "",
    createTime: instance.createTime,
    dashboardApiKeyMask: instance.dashboardApiKeyMask || undefined,
    dashboardBaseUrl: instance.dashboardBaseUrl || undefined,
    defaultModel: instance.defaultModel || undefined,
    modelName: detail.modelName || instance.defaultModel || undefined,
    modelProvider: detail.modelProvider || undefined,
    modelBaseUrl: detail.modelBaseUrl || undefined,
    modelApiMode: detail.modelApiMode || undefined,
    modelContextLength: detail.modelContextLength ?? undefined,
    modelConfigJson: detail.modelConfigJson || undefined,
    inputCreditPer1kTokens: Number(detail.inputCreditPer1kTokens ?? 0),
    outputCreditPer1kTokens: Number(detail.outputCreditPer1kTokens ?? 0),
    cacheReadCreditPer1kTokens: Number(detail.cacheReadCreditPer1kTokens ?? 0),
    cacheWriteCreditPer1kTokens: Number(detail.cacheWriteCreditPer1kTokens ?? 0),
    systemPrompt: detail.systemPrompt || undefined,
    description: instance.description || undefined,
    enabled: Boolean(instance.enabled),
    healthStatus: normalizeHealthStatus(instance.healthStatus),
    id: instance.id ?? 0,
    lastDashboardCheckedAt: instance.lastDashboardCheckedAt,
    lastDashboardLatencyMs: instance.lastDashboardLatencyMs ?? undefined,
    lastDashboardMessage: instance.lastDashboardMessage || undefined,
    lastHealthCheckedAt: instance.lastHealthCheckedAt,
    lastHealthLatencyMs: instance.lastHealthLatencyMs ?? undefined,
    lastHealthMessage: instance.lastHealthMessage || undefined,
    name: instance.name || "未命名实例",
    sortOrder: instance.sortOrder ?? 100,
    todayConversationCount: instance.todayConversationCount ?? 0,
    todayMessageCount: instance.todayMessageCount ?? 0,
    updateTime: instance.updateTime,
  }
}

function normalizeOverview(overview: GeneratedOverview): AgentInstanceOverview {
  return {
    abnormalCount: overview.abnormalCount ?? 0,
    averageLatencyMs: overview.averageLatencyMs ?? 0,
    healthyCount: overview.healthyCount ?? 0,
    todayConversationCount: overview.todayConversationCount ?? 0,
    todayMessageCount: overview.todayMessageCount ?? 0,
    totalCount: overview.totalCount ?? 0,
  }
}

function normalizeCheckResult(result: GeneratedCheckResult): AgentInstanceCheckResult {
  return {
    baseUrl: result.baseUrl || "",
    checkedAt: result.checkedAt,
    code: result.code || "",
    enabled: Boolean(result.enabled),
    healthStatus: normalizeHealthStatus(result.healthStatus),
    id: result.id ?? 0,
    latencyMs: result.latencyMs ?? undefined,
    message: result.message || "未返回检测信息",
    dashboardMessage: result.dashboardMessage || undefined,
    name: result.name || "未命名实例",
  }
}

function normalizeModel(model: GeneratedModel): AgentInstanceModelOption | null {
  if (!model.id) {
    return null
  }
  return {
    id: model.id,
    label: model.label || model.id,
  }
}

export async function getManagedAgentOverview() {
  const payload = await agentInstanceApi.getAgentInstanceOverview()
  return normalizeOverview(unwrapGenerated(payload, {}))
}

export async function listManagedAgentInstances(options?: ListAgentInstanceOptions) {
  const payload = await agentInstanceApi.listAgentInstances({
    enabled: options?.enabled,
    healthStatus: options?.healthStatus,
    keyword: options?.keyword || undefined,
  })
  return unwrapGenerated(payload, [])
    .filter((instance) => instance.id != null)
    .map(normalizeInstance)
}

export async function getManagedAgentInstanceDetail(id: number) {
  const payload = await agentInstanceApi.getAgentInstanceDetail({ id })
  const instance = unwrapGenerated(payload, {})
  if (instance.id == null) {
    throw new Error("获取实例详情失败")
  }
  return normalizeInstance(instance)
}

export async function createManagedAgentInstance(form: AgentInstanceFormValues) {
  const requestBody = {
    apiKey: form.apiKey,
    baseUrl: form.baseUrl,
    code: form.code,
    dashboardApiKey: form.dashboardApiKey || undefined,
    dashboardBaseUrl: form.dashboardBaseUrl || undefined,
    defaultModel: form.defaultModel || undefined,
    modelName: form.modelName || form.defaultModel || undefined,
    modelProvider: form.modelProvider || undefined,
    modelBaseUrl: form.modelBaseUrl || undefined,
    modelApiMode: form.modelApiMode || undefined,
    modelContextLength: form.modelContextLength || undefined,
    modelConfigJson: form.modelConfigJson || undefined,
    inputCreditPer1kTokens: form.inputCreditPer1kTokens,
    outputCreditPer1kTokens: form.outputCreditPer1kTokens,
    cacheReadCreditPer1kTokens: form.cacheReadCreditPer1kTokens,
    cacheWriteCreditPer1kTokens: form.cacheWriteCreditPer1kTokens,
    systemPrompt: form.systemPrompt || undefined,
    description: form.description || undefined,
    enabled: form.enabled,
    name: form.name,
    sortOrder: form.sortOrder,
  }
  const payload = await agentInstanceApi.createAgentInstance(requestBody as never)
  const instance = unwrapGenerated(payload, {})
  if (instance.id == null) {
    throw new Error("创建实例失败")
  }
  return normalizeInstance(instance)
}

export async function updateManagedAgentInstance(id: number, form: AgentInstanceFormValues) {
  const requestBody = {
    apiKey: form.apiKey || undefined,
    baseUrl: form.baseUrl,
    code: form.code,
    dashboardApiKey: form.dashboardApiKey || undefined,
    dashboardBaseUrl: form.dashboardBaseUrl || undefined,
    defaultModel: form.defaultModel || undefined,
    modelName: form.modelName || form.defaultModel || undefined,
    modelProvider: form.modelProvider || undefined,
    modelBaseUrl: form.modelBaseUrl || undefined,
    modelApiMode: form.modelApiMode || undefined,
    modelContextLength: form.modelContextLength || undefined,
    modelConfigJson: form.modelConfigJson || undefined,
    inputCreditPer1kTokens: form.inputCreditPer1kTokens,
    outputCreditPer1kTokens: form.outputCreditPer1kTokens,
    cacheReadCreditPer1kTokens: form.cacheReadCreditPer1kTokens,
    cacheWriteCreditPer1kTokens: form.cacheWriteCreditPer1kTokens,
    systemPrompt: form.systemPrompt || undefined,
    description: form.description || undefined,
    enabled: form.enabled,
    id,
    name: form.name,
    sortOrder: form.sortOrder,
  }
  const payload = await agentInstanceApi.updateAgentInstance(requestBody as never)
  const instance = unwrapGenerated(payload, {})
  if (instance.id == null) {
    throw new Error("更新实例失败")
  }
  return normalizeInstance(instance)
}

export async function updateManagedAgentInstanceEnabled(id: number, enabled: boolean) {
  const payload = await agentInstanceApi.updateAgentInstanceEnabled({ enabled, id })
  unwrapGenerated(payload, undefined)
}

export async function deleteManagedAgentInstance(id: number) {
  const payload = await agentInstanceApi.deleteAgentInstance({ id })
  unwrapGenerated(payload, undefined)
}

export async function checkManagedAgentInstance(id: number) {
  const payload = await agentInstanceApi.checkAgentInstance({ id })
  return normalizeCheckResult(unwrapGenerated(payload, {}))
}

export async function checkAllManagedAgentInstances(ids?: number[]) {
  const payload = await agentInstanceApi.checkAgentInstances({
    ids: ids && ids.length > 0 ? ids : undefined,
  })
  return unwrapGenerated(payload, [])
    .filter((result) => result.id != null)
    .map(normalizeCheckResult)
}

export async function listManagedAgentInstanceModels(id: number) {
  const payload = await agentInstanceApi.listAgentInstanceModels({ id })
  return unwrapGenerated(payload, [])
    .map(normalizeModel)
    .filter((model): model is AgentInstanceModelOption => model != null)
}
