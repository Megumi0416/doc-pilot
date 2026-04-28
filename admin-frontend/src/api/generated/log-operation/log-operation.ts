import type {
  GetOperationLogDetailParams,
  ListOperationLogsParams,
  RAdminOperationLog,
  RPageAdminOperationLog
} from '../model';

import { customInstance } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getLogOperation = () => {
/**
 * 分页查询操作审计日志
 * @summary 操作日志列表
 */
const listOperationLogs = (
    params?: ListOperationLogsParams,
 options?: SecondParameter<typeof customInstance<RPageAdminOperationLog>>,) => {
      return customInstance<RPageAdminOperationLog>(
      {url: `/api/admin/logs/operation`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 获取单条操作日志详情
 * @summary 操作日志详情
 */
const getOperationLogDetail = (
    params: GetOperationLogDetailParams,
 options?: SecondParameter<typeof customInstance<RAdminOperationLog>>,) => {
      return customInstance<RAdminOperationLog>(
      {url: `/api/admin/logs/operation/detail`, method: 'GET',
        params
    },
      options);
    }
  return {listOperationLogs,getOperationLogDetail}};
export type ListOperationLogsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLogOperation>['listOperationLogs']>>>
export type GetOperationLogDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLogOperation>['getOperationLogDetail']>>>
