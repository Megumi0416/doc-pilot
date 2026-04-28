import type {
  GetErrorLogDetailParams,
  ListErrorLogsParams,
  RAdminErrorLog,
  RPageAdminErrorLog
} from '../model';

import { customInstance } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getLogError = () => {
/**
 * 分页查询系统异常日志
 * @summary 异常日志列表
 */
const listErrorLogs = (
    params?: ListErrorLogsParams,
 options?: SecondParameter<typeof customInstance<RPageAdminErrorLog>>,) => {
      return customInstance<RPageAdminErrorLog>(
      {url: `/api/admin/logs/error`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 获取单条异常日志详情
 * @summary 异常日志详情
 */
const getErrorLogDetail = (
    params: GetErrorLogDetailParams,
 options?: SecondParameter<typeof customInstance<RAdminErrorLog>>,) => {
      return customInstance<RAdminErrorLog>(
      {url: `/api/admin/logs/error/detail`, method: 'GET',
        params
    },
      options);
    }
  return {listErrorLogs,getErrorLogDetail}};
export type ListErrorLogsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLogError>['listErrorLogs']>>>
export type GetErrorLogDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLogError>['getErrorLogDetail']>>>
