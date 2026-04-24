import type {
  RSystemInfoVO
} from '../model';

import { customInstance } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getSystemMonitor = () => {
/**
 * 获取CPU、内存、JVM、磁盘、Redis、数据库连接池等实时监控数据
 * @summary 系统监控信息
 */
const getSystemInfo = (

 options?: SecondParameter<typeof customInstance<RSystemInfoVO>>,) => {
      return customInstance<RSystemInfoVO>(
      {url: `/api/admin/system/monitor`, method: 'GET'
    },
      options);
    }
  return {getSystemInfo}};
export type GetSystemInfoResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getSystemMonitor>['getSystemInfo']>>>
