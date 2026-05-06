import type {
  AgentDashboardEnvUpdateDTO,
  AgentDashboardGatewayRestartDTO,
  AgentDashboardLlmConfigUpdateDTO,
  AgentDashboardSkillToggleDTO,
  GetAgentDashboardActionStatusParams,
  GetAgentDashboardLlmConfigParams,
  GetAgentDashboardLogsParams,
  GetAgentDashboardStatusParams,
  ListAgentDashboardSkillsParams,
  RAgentDashboardActionStatusVO,
  RAgentDashboardLlmConfigVO,
  RAgentDashboardLogVO,
  RAgentDashboardStatusVO,
  RListAgentDashboardSkillVO,
  RVoid
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getAgentDashboard = () => {
/**
 * @summary 切换Agent Dashboard Skill
 */
const toggleAgentDashboardSkill = (
    agentDashboardSkillToggleDTO: BodyType<AgentDashboardSkillToggleDTO>,
 options?: SecondParameter<typeof customInstance<RListAgentDashboardSkillVO>>,) => {
      return customInstance<RListAgentDashboardSkillVO>(
      {url: `/api/admin/agent/instance/dashboard/skill/toggle`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentDashboardSkillToggleDTO
    },
      options);
    }
  /**
 * @summary 更新Agent Dashboard LLM配置
 */
const updateAgentDashboardLlmConfig = (
    agentDashboardLlmConfigUpdateDTO: BodyType<AgentDashboardLlmConfigUpdateDTO>,
 options?: SecondParameter<typeof customInstance<RAgentDashboardLlmConfigVO>>,) => {
      return customInstance<RAgentDashboardLlmConfigVO>(
      {url: `/api/admin/agent/instance/dashboard/llm-config/update`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentDashboardLlmConfigUpdateDTO
    },
      options);
    }
  /**
 * @summary 重启Agent Gateway
 */
const restartAgentDashboardGateway = (
    agentDashboardGatewayRestartDTO: BodyType<AgentDashboardGatewayRestartDTO>,
 options?: SecondParameter<typeof customInstance<RAgentDashboardActionStatusVO>>,) => {
      return customInstance<RAgentDashboardActionStatusVO>(
      {url: `/api/admin/agent/instance/dashboard/gateway-restart`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentDashboardGatewayRestartDTO
    },
      options);
    }
  /**
 * @summary 更新Agent Dashboard环境变量
 */
const updateAgentDashboardEnv = (
    agentDashboardEnvUpdateDTO: BodyType<AgentDashboardEnvUpdateDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/agent/instance/dashboard/env/update`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentDashboardEnvUpdateDTO
    },
      options);
    }
  /**
 * @summary 获取Agent Dashboard状态
 */
const getAgentDashboardStatus = (
    params: GetAgentDashboardStatusParams,
 options?: SecondParameter<typeof customInstance<RAgentDashboardStatusVO>>,) => {
      return customInstance<RAgentDashboardStatusVO>(
      {url: `/api/admin/agent/instance/dashboard/status`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary 获取Agent Dashboard Skills
 */
const listAgentDashboardSkills = (
    params: ListAgentDashboardSkillsParams,
 options?: SecondParameter<typeof customInstance<RListAgentDashboardSkillVO>>,) => {
      return customInstance<RListAgentDashboardSkillVO>(
      {url: `/api/admin/agent/instance/dashboard/skills`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary 获取Agent Dashboard日志
 */
const getAgentDashboardLogs = (
    params: GetAgentDashboardLogsParams,
 options?: SecondParameter<typeof customInstance<RAgentDashboardLogVO>>,) => {
      return customInstance<RAgentDashboardLogVO>(
      {url: `/api/admin/agent/instance/dashboard/logs`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary 获取Agent Dashboard LLM配置
 */
const getAgentDashboardLlmConfig = (
    params: GetAgentDashboardLlmConfigParams,
 options?: SecondParameter<typeof customInstance<RAgentDashboardLlmConfigVO>>,) => {
      return customInstance<RAgentDashboardLlmConfigVO>(
      {url: `/api/admin/agent/instance/dashboard/llm-config`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary 获取Agent Dashboard后台动作状态
 */
const getAgentDashboardActionStatus = (
    params: GetAgentDashboardActionStatusParams,
 options?: SecondParameter<typeof customInstance<RAgentDashboardActionStatusVO>>,) => {
      return customInstance<RAgentDashboardActionStatusVO>(
      {url: `/api/admin/agent/instance/dashboard/action-status`, method: 'GET',
        params
    },
      options);
    }
  return {toggleAgentDashboardSkill,updateAgentDashboardLlmConfig,restartAgentDashboardGateway,updateAgentDashboardEnv,getAgentDashboardStatus,listAgentDashboardSkills,getAgentDashboardLogs,getAgentDashboardLlmConfig,getAgentDashboardActionStatus}};
export type ToggleAgentDashboardSkillResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDashboard>['toggleAgentDashboardSkill']>>>
export type UpdateAgentDashboardLlmConfigResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDashboard>['updateAgentDashboardLlmConfig']>>>
export type RestartAgentDashboardGatewayResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDashboard>['restartAgentDashboardGateway']>>>
export type UpdateAgentDashboardEnvResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDashboard>['updateAgentDashboardEnv']>>>
export type GetAgentDashboardStatusResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDashboard>['getAgentDashboardStatus']>>>
export type ListAgentDashboardSkillsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDashboard>['listAgentDashboardSkills']>>>
export type GetAgentDashboardLogsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDashboard>['getAgentDashboardLogs']>>>
export type GetAgentDashboardLlmConfigResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDashboard>['getAgentDashboardLlmConfig']>>>
export type GetAgentDashboardActionStatusResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDashboard>['getAgentDashboardActionStatus']>>>
