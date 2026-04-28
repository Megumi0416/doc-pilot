import { getLlmModelConfig } from "@/api/generated/llm-model-config/llm-model-config"
import type {
  LlmConnectionCheckVO as GeneratedConnectionCheck,
  LlmModelConfigDetailVO as GeneratedDetail,
  LlmModelConfigVO as GeneratedConfig,
  LlmModelOptionVO as GeneratedModelOption,
} from "@/api/generated/model"
import type {
  LlmConnectionCheckResult,
  LlmConnectionFormValues,
  LlmModelConfigDetail,
  LlmModelConfigFormValues,
  LlmModelConfigRecord,
  LlmModelConfigStatusFilter,
  LlmModelConfigProtocolType,
  LlmModelOption,
} from "./llm-types"

type GeneratedResponse<T> = {
  code?: number
  message?: string
  data?: T
}

type ListLlmModelConfigOptions = {
  keyword?: string
  provider?: string
  protocolType?: LlmModelConfigProtocolType
  enabled?: LlmModelConfigStatusFilter
}

const llmModelApi = getLlmModelConfig()

function unwrapGenerated<T>(payload: GeneratedResponse<T>, fallback: T): T {
  if (payload.code !== 200) {
    throw new Error(payload.message || "请求失败")
  }
  return payload.data ?? fallback
}

function normalizeProtocolType(value?: string): LlmModelConfigProtocolType {
  return value === "RESPONSES" ? "RESPONSES" : "CHAT_COMPLETIONS"
}

function normalizeConfigRecord(record: GeneratedConfig): LlmModelConfigRecord {
  return {
    baseUrl: record.baseUrl || "",
    createTime: record.createTime,
    displayName: record.displayName || "未命名模型",
    enabled: Boolean(record.enabled),
    id: record.id ?? 0,
    inputPointsPer1kToken: record.inputPointsPer1kToken ?? 0,
    lastDiscoveredAt: record.lastDiscoveredAt,
    modelName: record.modelName || "",
    outputPointsPer1kToken: record.outputPointsPer1kToken ?? 0,
    protocolType: normalizeProtocolType(record.protocolType),
    provider: record.provider || "",
    remark: record.remark || undefined,
    sortOrder: record.sortOrder ?? 100,
    updateTime: record.updateTime,
  }
}

function normalizeConfigDetail(detail: GeneratedDetail): LlmModelConfigDetail {
  return {
    apiKeyMask: detail.apiKeyMask || undefined,
    baseUrl: detail.baseUrl || "",
    createTime: detail.createTime,
    displayName: detail.displayName || "未命名模型",
    enabled: Boolean(detail.enabled),
    id: detail.id ?? 0,
    inputPointsPer1kToken: detail.inputPointsPer1kToken ?? 0,
    lastDiscoveredAt: detail.lastDiscoveredAt,
    lastModelsJson: detail.lastModelsJson || undefined,
    modelName: detail.modelName || "",
    outputPointsPer1kToken: detail.outputPointsPer1kToken ?? 0,
    protocolType: normalizeProtocolType(detail.protocolType),
    provider: detail.provider || "",
    remark: detail.remark || undefined,
    sortOrder: detail.sortOrder ?? 100,
    updateTime: detail.updateTime,
  }
}

function normalizeConnectionCheck(result: GeneratedConnectionCheck): LlmConnectionCheckResult {
  return {
    checkedAt: result.checkedAt,
    detail: result.detail || "未返回检测信息",
    online: Boolean(result.online),
  }
}

function normalizeModelOption(option: GeneratedModelOption): LlmModelOption | null {
  if (!option.id) {
    return null
  }
  return {
    id: option.id,
    label: option.label || option.id,
  }
}

function normalizeEnabledFilter(enabled?: LlmModelConfigStatusFilter) {
  if (enabled === "ENABLED") {
    return true
  }
  if (enabled === "DISABLED") {
    return false
  }
  return undefined
}

export async function listManagedLlmModelConfigs(options?: ListLlmModelConfigOptions) {
  const payload = await llmModelApi.listLlmModelConfigs({
    enabled: normalizeEnabledFilter(options?.enabled),
    keyword: options?.keyword || undefined,
    protocolType: options?.protocolType || undefined,
    provider: options?.provider || undefined,
  })
  return unwrapGenerated(payload, [])
    .filter((record) => record.id != null)
    .map(normalizeConfigRecord)
}

export async function getManagedLlmModelConfigDetail(id: number) {
  const payload = await llmModelApi.getLlmModelConfigDetail({ id })
  const detail = unwrapGenerated(payload, {})
  if (detail.id == null) {
    throw new Error("获取模型配置详情失败")
  }
  return normalizeConfigDetail(detail)
}

export async function createManagedLlmModelConfig(form: LlmModelConfigFormValues) {
  const payload = await llmModelApi.createLlmModelConfig({
    apiKey: form.apiKey,
    baseUrl: form.baseUrl,
    displayName: form.displayName,
    enabled: form.enabled,
    inputPointsPer1kToken: form.inputPointsPer1kToken,
    modelName: form.modelName,
    outputPointsPer1kToken: form.outputPointsPer1kToken,
    protocolType: form.protocolType,
    provider: form.provider,
    remark: form.remark || undefined,
    sortOrder: form.sortOrder,
  })
  const detail = unwrapGenerated(payload, {})
  if (detail.id == null) {
    throw new Error("创建模型配置失败")
  }
  return normalizeConfigDetail(detail)
}

export async function updateManagedLlmModelConfig(id: number, form: LlmModelConfigFormValues) {
  const payload = await llmModelApi.updateLlmModelConfig({
    apiKey: form.apiKey || undefined,
    baseUrl: form.baseUrl,
    displayName: form.displayName,
    enabled: form.enabled,
    id,
    inputPointsPer1kToken: form.inputPointsPer1kToken,
    modelName: form.modelName,
    outputPointsPer1kToken: form.outputPointsPer1kToken,
    protocolType: form.protocolType,
    provider: form.provider,
    remark: form.remark || undefined,
    sortOrder: form.sortOrder,
  })
  const detail = unwrapGenerated(payload, {})
  if (detail.id == null) {
    throw new Error("更新模型配置失败")
  }
  return normalizeConfigDetail(detail)
}

export async function updateManagedLlmModelConfigEnabled(id: number, enabled: boolean) {
  const payload = await llmModelApi.updateLlmModelConfigEnabled({ enabled, id })
  unwrapGenerated(payload, undefined)
}

export async function deleteManagedLlmModelConfig(id: number) {
  const payload = await llmModelApi.deleteLlmModelConfig({ id })
  unwrapGenerated(payload, undefined)
}

export async function discoverManagedLlmModels(form: LlmConnectionFormValues) {
  const payload = await llmModelApi.discoverLlmModels({
    apiKey: form.apiKey || undefined,
    baseUrl: form.baseUrl,
    protocolType: form.protocolType,
  })
  return unwrapGenerated(payload, [])
    .map(normalizeModelOption)
    .filter((option): option is LlmModelOption => option != null)
}

export async function checkManagedLlmConnection(form: LlmConnectionFormValues) {
  const payload = await llmModelApi.checkLlmModelConnection({
    apiKey: form.apiKey || undefined,
    baseUrl: form.baseUrl,
    protocolType: form.protocolType,
  })
  return normalizeConnectionCheck(unwrapGenerated(payload, {}))
}
