import type {
  GetLlmModelConfigDetailParams,
  ListLlmModelConfigsParams,
  LlmModelConfigCreateDTO,
  LlmModelConfigDeleteDTO,
  LlmModelConfigUpdateDTO,
  LlmModelConfigUpdateEnabledDTO,
  LlmModelConnectionDTO,
  RListLlmModelConfigVO,
  RListLlmModelOptionVO,
  RLlmConnectionCheckVO,
  RLlmModelConfigDetailVO,
  RVoid
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getLlmModelConfig = () => {
/**
 * @summary 更新模型配置
 */
const updateLlmModelConfig = (
    llmModelConfigUpdateDTO: BodyType<LlmModelConfigUpdateDTO>,
 options?: SecondParameter<typeof customInstance<RLlmModelConfigDetailVO>>,) => {
      return customInstance<RLlmModelConfigDetailVO>(
      {url: `/api/admin/llm/model/update`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: llmModelConfigUpdateDTO
    },
      options);
    }
  /**
 * @summary 更新模型配置启用状态
 */
const updateLlmModelConfigEnabled = (
    llmModelConfigUpdateEnabledDTO: BodyType<LlmModelConfigUpdateEnabledDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/llm/model/update-enabled`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: llmModelConfigUpdateEnabledDTO
    },
      options);
    }
  /**
 * @summary 获取模型列表
 */
const discoverLlmModels = (
    llmModelConnectionDTO: BodyType<LlmModelConnectionDTO>,
 options?: SecondParameter<typeof customInstance<RListLlmModelOptionVO>>,) => {
      return customInstance<RListLlmModelOptionVO>(
      {url: `/api/admin/llm/model/discover`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: llmModelConnectionDTO
    },
      options);
    }
  /**
 * @summary 删除模型配置
 */
const deleteLlmModelConfig = (
    llmModelConfigDeleteDTO: BodyType<LlmModelConfigDeleteDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/llm/model/delete`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: llmModelConfigDeleteDTO
    },
      options);
    }
  /**
 * @summary 创建模型配置
 */
const createLlmModelConfig = (
    llmModelConfigCreateDTO: BodyType<LlmModelConfigCreateDTO>,
 options?: SecondParameter<typeof customInstance<RLlmModelConfigDetailVO>>,) => {
      return customInstance<RLlmModelConfigDetailVO>(
      {url: `/api/admin/llm/model/create`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: llmModelConfigCreateDTO
    },
      options);
    }
  /**
 * @summary 检测模型连接
 */
const checkLlmModelConnection = (
    llmModelConnectionDTO: BodyType<LlmModelConnectionDTO>,
 options?: SecondParameter<typeof customInstance<RLlmConnectionCheckVO>>,) => {
      return customInstance<RLlmConnectionCheckVO>(
      {url: `/api/admin/llm/model/check`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: llmModelConnectionDTO
    },
      options);
    }
  /**
 * @summary 获取模型配置列表
 */
const listLlmModelConfigs = (
    params?: ListLlmModelConfigsParams,
 options?: SecondParameter<typeof customInstance<RListLlmModelConfigVO>>,) => {
      return customInstance<RListLlmModelConfigVO>(
      {url: `/api/admin/llm/models`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary 获取模型配置详情
 */
const getLlmModelConfigDetail = (
    params: GetLlmModelConfigDetailParams,
 options?: SecondParameter<typeof customInstance<RLlmModelConfigDetailVO>>,) => {
      return customInstance<RLlmModelConfigDetailVO>(
      {url: `/api/admin/llm/model/detail`, method: 'GET',
        params
    },
      options);
    }
  return {updateLlmModelConfig,updateLlmModelConfigEnabled,discoverLlmModels,deleteLlmModelConfig,createLlmModelConfig,checkLlmModelConnection,listLlmModelConfigs,getLlmModelConfigDetail}};
export type UpdateLlmModelConfigResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLlmModelConfig>['updateLlmModelConfig']>>>
export type UpdateLlmModelConfigEnabledResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLlmModelConfig>['updateLlmModelConfigEnabled']>>>
export type DiscoverLlmModelsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLlmModelConfig>['discoverLlmModels']>>>
export type DeleteLlmModelConfigResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLlmModelConfig>['deleteLlmModelConfig']>>>
export type CreateLlmModelConfigResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLlmModelConfig>['createLlmModelConfig']>>>
export type CheckLlmModelConnectionResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLlmModelConfig>['checkLlmModelConnection']>>>
export type ListLlmModelConfigsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLlmModelConfig>['listLlmModelConfigs']>>>
export type GetLlmModelConfigDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLlmModelConfig>['getLlmModelConfigDetail']>>>
