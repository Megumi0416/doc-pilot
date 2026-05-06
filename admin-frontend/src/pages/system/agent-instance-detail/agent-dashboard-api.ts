import { AXIOS_INSTANCE } from "@/api/custom-instance"
import type { AgentInstanceRecord } from "../agent-management/agent-types"

export type ApiEnvelope<T> = {
  code?: number
  message?: string
  data?: T
}

export type DashboardStatus = {
  agentInstanceId?: number
  agentName?: string
  dashboardBaseUrl?: string
  checkedAt?: string
  latencyMs?: number
  version?: string
  hermesHome?: string
  configPath?: string
  gatewayRunning?: boolean
  gatewayState?: string
  gatewayHealthUrl?: string
  gatewayExitReason?: string
  gatewayUpdatedAt?: string
  activeSessions?: number
  rawJson?: string
}

export type DashboardActionStatus = {
  name?: string
  running?: boolean
  exitCode?: number
  pid?: number
  lines?: string[]
  rawJson?: string
}

export type DashboardLog = {
  file?: string
  lines?: string[]
  rawJson?: string
}

export type DashboardSkill = {
  name?: string
  description?: string
  source?: string
  path?: string
  enabled?: boolean
}

export type DashboardEnvVar = {
  key?: string
  isSet?: boolean
  redactedValue?: string
  description?: string
  url?: string
  category?: string
  isPassword?: boolean
  advanced?: boolean
}

export type DashboardLlmConfig = {
  instance?: AgentInstanceRecord
  modelName?: string
  modelProvider?: string
  modelBaseUrl?: string
  modelApiMode?: string
  modelContextLength?: number
  systemPrompt?: string
  inputCreditPer1kTokens?: number
  outputCreditPer1kTokens?: number
  cacheReadCreditPer1kTokens?: number
  cacheWriteCreditPer1kTokens?: number
  modelInfoJson?: string
  configJson?: string
  schemaJson?: string
  envVars?: DashboardEnvVar[]
}

export type LlmConfigForm = {
  modelName: string
  modelProvider: string
  modelBaseUrl: string
  modelApiMode: string
  modelContextLength: number
  systemPrompt: string
  inputCreditPer1kTokens: number
  outputCreditPer1kTokens: number
  cacheReadCreditPer1kTokens: number
  cacheWriteCreditPer1kTokens: number
  applyToDashboard: boolean
}

function unwrap<T>(payload: ApiEnvelope<T>, fallback: T): T {
  if (payload.code !== 200) {
    throw new Error(payload.message || "请求失败")
  }
  return payload.data ?? fallback
}

export async function getDashboardStatus(agentInstanceId: number) {
  const response = await AXIOS_INSTANCE.get<ApiEnvelope<DashboardStatus>>(
    "/api/admin/agent/instance/dashboard/status",
    { params: { agentInstanceId } },
  )
  return unwrap(response.data, {})
}

export async function restartDashboardGateway(agentInstanceId: number) {
  const response = await AXIOS_INSTANCE.post<ApiEnvelope<DashboardActionStatus>>(
    "/api/admin/agent/instance/dashboard/gateway-restart",
    { agentInstanceId },
  )
  return unwrap(response.data, {})
}

export async function getDashboardActionStatus(agentInstanceId: number, lines = 200) {
  const response = await AXIOS_INSTANCE.get<ApiEnvelope<DashboardActionStatus>>(
    "/api/admin/agent/instance/dashboard/action-status",
    { params: { agentInstanceId, name: "gateway-restart", lines } },
  )
  return unwrap(response.data, {})
}

export async function getDashboardLogs(
  agentInstanceId: number,
  options: {
    component?: string
    file?: string
    level?: string
    lines?: number
    search?: string
  },
) {
  const response = await AXIOS_INSTANCE.get<ApiEnvelope<DashboardLog>>(
    "/api/admin/agent/instance/dashboard/logs",
    {
      params: {
        agentInstanceId,
        component: options.component || undefined,
        file: options.file || undefined,
        level: options.level || undefined,
        lines: options.lines || undefined,
        search: options.search || undefined,
      },
    },
  )
  return unwrap(response.data, { lines: [] })
}

export async function getDashboardLlmConfig(agentInstanceId: number) {
  const response = await AXIOS_INSTANCE.get<ApiEnvelope<DashboardLlmConfig>>(
    "/api/admin/agent/instance/dashboard/llm-config",
    { params: { agentInstanceId } },
  )
  return unwrap(response.data, {})
}

export async function updateDashboardLlmConfig(agentInstanceId: number, form: LlmConfigForm) {
  const response = await AXIOS_INSTANCE.post<ApiEnvelope<DashboardLlmConfig>>(
    "/api/admin/agent/instance/dashboard/llm-config/update",
    {
      agentInstanceId,
      applyToDashboard: form.applyToDashboard,
      cacheReadCreditPer1kTokens: form.cacheReadCreditPer1kTokens,
      cacheWriteCreditPer1kTokens: form.cacheWriteCreditPer1kTokens,
      inputCreditPer1kTokens: form.inputCreditPer1kTokens,
      modelApiMode: form.modelApiMode || undefined,
      modelBaseUrl: form.modelBaseUrl || undefined,
      modelContextLength: form.modelContextLength || undefined,
      modelName: form.modelName || undefined,
      modelProvider: form.modelProvider || undefined,
      outputCreditPer1kTokens: form.outputCreditPer1kTokens,
      systemPrompt: form.systemPrompt || undefined,
    },
  )
  return unwrap(response.data, {})
}

export async function updateDashboardEnv(agentInstanceId: number, key: string, value: string) {
  const response = await AXIOS_INSTANCE.post<ApiEnvelope<void>>(
    "/api/admin/agent/instance/dashboard/env/update",
    { agentInstanceId, key, value },
  )
  unwrap(response.data, undefined)
}

export async function listDashboardSkills(agentInstanceId: number) {
  const response = await AXIOS_INSTANCE.get<ApiEnvelope<DashboardSkill[]>>(
    "/api/admin/agent/instance/dashboard/skills",
    { params: { agentInstanceId } },
  )
  return unwrap(response.data, [])
}

export async function toggleDashboardSkill(agentInstanceId: number, name: string, enabled: boolean) {
  const response = await AXIOS_INSTANCE.post<ApiEnvelope<DashboardSkill[]>>(
    "/api/admin/agent/instance/dashboard/skill/toggle",
    { agentInstanceId, name, enabled },
  )
  return unwrap(response.data, [])
}
