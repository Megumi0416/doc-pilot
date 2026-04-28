import type {
  RListSystemConfigGroupVO,
  RListSystemConfigItemVO,
  RVoid,
  UpdateSystemConfigDTO
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getSystemConfig = () => {
/**
 * 批量更新系统配置项
 * @summary 批量更新配置
 */
const updateSystemConfigs = (
    updateSystemConfigDTO: BodyType<UpdateSystemConfigDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/system-config/update`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: updateSystemConfigDTO
    },
      options);
    }
  /**
 * 按分组返回所有系统配置项
 * @summary 查询所有配置
 */
const listSystemConfigs = (

 options?: SecondParameter<typeof customInstance<RListSystemConfigGroupVO>>,) => {
      return customInstance<RListSystemConfigGroupVO>(
      {url: `/api/admin/system-config`, method: 'GET'
    },
      options);
    }
  /**
 * 无需登录，返回前端渲染所需的公开配置
 * @summary 获取公开配置
 */
const getPublicConfigs = (

 options?: SecondParameter<typeof customInstance<RListSystemConfigItemVO>>,) => {
      return customInstance<RListSystemConfigItemVO>(
      {url: `/api/admin/system-config/public`, method: 'GET'
    },
      options);
    }
  return {updateSystemConfigs,listSystemConfigs,getPublicConfigs}};
export type UpdateSystemConfigsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getSystemConfig>['updateSystemConfigs']>>>
export type ListSystemConfigsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getSystemConfig>['listSystemConfigs']>>>
export type GetPublicConfigsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getSystemConfig>['getPublicConfigs']>>>
