import type {
  GetApiLogDetailParams,
  ListApiLogsParams,
  RAdminApiLog,
  RPageAdminApiLog
} from '../model';

import { customInstance } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getLogApi = () => {
/**
 * 分页查询API请求日志，关联权限表展示API名称
 * @summary API日志列表
 */
const listApiLogs = (
    params?: ListApiLogsParams,
 options?: SecondParameter<typeof customInstance<RPageAdminApiLog>>,) => {
      return customInstance<RPageAdminApiLog>(
      {url: `/api/admin/logs/api`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 获取单条API日志详情
 * @summary API日志详情
 */
const getApiLogDetail = (
    params: GetApiLogDetailParams,
 options?: SecondParameter<typeof customInstance<RAdminApiLog>>,) => {
      return customInstance<RAdminApiLog>(
      {url: `/api/admin/logs/api/detail`, method: 'GET',
        params
    },
      options);
    }
  return {listApiLogs,getApiLogDetail}};
export type ListApiLogsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLogApi>['listApiLogs']>>>
export type GetApiLogDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLogApi>['getApiLogDetail']>>>
