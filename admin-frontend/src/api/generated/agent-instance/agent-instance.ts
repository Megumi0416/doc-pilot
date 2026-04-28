import type {
  AgentInstanceBatchCheckDTO,
  AgentInstanceCheckDTO,
  AgentInstanceCreateDTO,
  AgentInstanceDeleteDTO,
  AgentInstanceUpdateDTO,
  AgentInstanceUpdateEnabledDTO,
  GetAgentInstanceDetailParams,
  ListAgentInstanceModelsParams,
  ListAgentInstancesParams,
  RAgentInstanceCheckVO,
  RAgentInstanceOverviewVO,
  RAgentInstanceVO,
  RListAgentInstanceCheckVO,
  RListAgentInstanceVO,
  RListAgentModelVO,
  RVoid
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getAgentInstance = () => {
/**
 * @summary 批量检测Agent实例
 */
const checkAgentInstances = (
    agentInstanceBatchCheckDTO: BodyType<AgentInstanceBatchCheckDTO>,
 options?: SecondParameter<typeof customInstance<RListAgentInstanceCheckVO>>,) => {
      return customInstance<RListAgentInstanceCheckVO>(
      {url: `/api/admin/agent/instances/check`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentInstanceBatchCheckDTO
    },
      options);
    }
  /**
 * @summary 更新Agent实例
 */
const updateAgentInstance = (
    agentInstanceUpdateDTO: BodyType<AgentInstanceUpdateDTO>,
 options?: SecondParameter<typeof customInstance<RAgentInstanceVO>>,) => {
      return customInstance<RAgentInstanceVO>(
      {url: `/api/admin/agent/instance/update`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentInstanceUpdateDTO
    },
      options);
    }
  /**
 * @summary 更新Agent实例启用状态
 */
const updateAgentInstanceEnabled = (
    agentInstanceUpdateEnabledDTO: BodyType<AgentInstanceUpdateEnabledDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/agent/instance/update-enabled`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentInstanceUpdateEnabledDTO
    },
      options);
    }
  /**
 * @summary 删除Agent实例
 */
const deleteAgentInstance = (
    agentInstanceDeleteDTO: BodyType<AgentInstanceDeleteDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/agent/instance/delete`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentInstanceDeleteDTO
    },
      options);
    }
  /**
 * @summary 创建Agent实例
 */
const createAgentInstance = (
    agentInstanceCreateDTO: BodyType<AgentInstanceCreateDTO>,
 options?: SecondParameter<typeof customInstance<RAgentInstanceVO>>,) => {
      return customInstance<RAgentInstanceVO>(
      {url: `/api/admin/agent/instance/create`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentInstanceCreateDTO
    },
      options);
    }
  /**
 * @summary 检测单个Agent实例
 */
const checkAgentInstance = (
    agentInstanceCheckDTO: BodyType<AgentInstanceCheckDTO>,
 options?: SecondParameter<typeof customInstance<RAgentInstanceCheckVO>>,) => {
      return customInstance<RAgentInstanceCheckVO>(
      {url: `/api/admin/agent/instance/check`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentInstanceCheckDTO
    },
      options);
    }
  /**
 * @summary 获取Agent实例列表
 */
const listAgentInstances = (
    params?: ListAgentInstancesParams,
 options?: SecondParameter<typeof customInstance<RListAgentInstanceVO>>,) => {
      return customInstance<RListAgentInstanceVO>(
      {url: `/api/admin/agent/instances`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary 获取Agent实例概览
 */
const getAgentInstanceOverview = (

 options?: SecondParameter<typeof customInstance<RAgentInstanceOverviewVO>>,) => {
      return customInstance<RAgentInstanceOverviewVO>(
      {url: `/api/admin/agent/instances/overview`, method: 'GET'
    },
      options);
    }
  /**
 * @summary 获取Agent实例模型列表
 */
const listAgentInstanceModels = (
    params: ListAgentInstanceModelsParams,
 options?: SecondParameter<typeof customInstance<RListAgentModelVO>>,) => {
      return customInstance<RListAgentModelVO>(
      {url: `/api/admin/agent/instance/models`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary 获取Agent实例详情
 */
const getAgentInstanceDetail = (
    params: GetAgentInstanceDetailParams,
 options?: SecondParameter<typeof customInstance<RAgentInstanceVO>>,) => {
      return customInstance<RAgentInstanceVO>(
      {url: `/api/admin/agent/instance/detail`, method: 'GET',
        params
    },
      options);
    }
  return {checkAgentInstances,updateAgentInstance,updateAgentInstanceEnabled,deleteAgentInstance,createAgentInstance,checkAgentInstance,listAgentInstances,getAgentInstanceOverview,listAgentInstanceModels,getAgentInstanceDetail}};
export type CheckAgentInstancesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentInstance>['checkAgentInstances']>>>
export type UpdateAgentInstanceResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentInstance>['updateAgentInstance']>>>
export type UpdateAgentInstanceEnabledResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentInstance>['updateAgentInstanceEnabled']>>>
export type DeleteAgentInstanceResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentInstance>['deleteAgentInstance']>>>
export type CreateAgentInstanceResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentInstance>['createAgentInstance']>>>
export type CheckAgentInstanceResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentInstance>['checkAgentInstance']>>>
export type ListAgentInstancesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentInstance>['listAgentInstances']>>>
export type GetAgentInstanceOverviewResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentInstance>['getAgentInstanceOverview']>>>
export type ListAgentInstanceModelsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentInstance>['listAgentInstanceModels']>>>
export type GetAgentInstanceDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentInstance>['getAgentInstanceDetail']>>>
