import type {
  GetLoginLogDetailParams,
  ListLoginLogsParams,
  RAdminLoginLog,
  RPageAdminLoginLog
} from '../model';

import { customInstance } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getLogLogin = () => {
/**
 * 分页查询登录日志
 * @summary 登录日志列表
 */
const listLoginLogs = (
    params?: ListLoginLogsParams,
 options?: SecondParameter<typeof customInstance<RPageAdminLoginLog>>,) => {
      return customInstance<RPageAdminLoginLog>(
      {url: `/api/admin/logs/login`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 获取单条登录日志详情
 * @summary 登录日志详情
 */
const getLoginLogDetail = (
    params: GetLoginLogDetailParams,
 options?: SecondParameter<typeof customInstance<RAdminLoginLog>>,) => {
      return customInstance<RAdminLoginLog>(
      {url: `/api/admin/logs/login/detail`, method: 'GET',
        params
    },
      options);
    }
  return {listLoginLogs,getLoginLogDetail}};
export type ListLoginLogsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLogLogin>['listLoginLogs']>>>
export type GetLoginLogDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLogLogin>['getLoginLogDetail']>>>
