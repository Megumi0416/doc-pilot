import type {
  GetTaskLogDetailParams,
  ListTaskLogsParams,
  RAdminTaskLog,
  RListAdminTaskConfig,
  RPageAdminTaskLog,
  RVoid,
  RunTaskManuallyParams,
  UpdateTaskConfigDTO
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getTasks = () => {
/**
 * 立即执行指定任务
 * @summary 手动触发任务
 */
const runTaskManually = (
    params: RunTaskManuallyParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/tasks/run`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 修改Cron表达式或启用状态（实时生效）
 * @summary 修改任务配置
 */
const updateTaskConfig = (
    updateTaskConfigDTO: BodyType<UpdateTaskConfigDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/tasks/configs/update`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: updateTaskConfigDTO
    },
      options);
    }
  /**
 * 分页查询任务执行日志
 * @summary 任务执行日志
 */
const listTaskLogs = (
    params?: ListTaskLogsParams,
 options?: SecondParameter<typeof customInstance<RPageAdminTaskLog>>,) => {
      return customInstance<RPageAdminTaskLog>(
      {url: `/api/admin/tasks/logs`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 获取单条任务执行日志详情
 * @summary 任务日志详情
 */
const getTaskLogDetail = (
    params: GetTaskLogDetailParams,
 options?: SecondParameter<typeof customInstance<RAdminTaskLog>>,) => {
      return customInstance<RAdminTaskLog>(
      {url: `/api/admin/tasks/logs/detail`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 获取所有定时任务配置
 * @summary 任务配置列表
 */
const listTaskConfigs = (

 options?: SecondParameter<typeof customInstance<RListAdminTaskConfig>>,) => {
      return customInstance<RListAdminTaskConfig>(
      {url: `/api/admin/tasks/configs`, method: 'GET'
    },
      options);
    }
  return {runTaskManually,updateTaskConfig,listTaskLogs,getTaskLogDetail,listTaskConfigs}};
export type RunTaskManuallyResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getTasks>['runTaskManually']>>>
export type UpdateTaskConfigResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getTasks>['updateTaskConfig']>>>
export type ListTaskLogsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getTasks>['listTaskLogs']>>>
export type GetTaskLogDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getTasks>['getTaskLogDetail']>>>
export type ListTaskConfigsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getTasks>['listTaskConfigs']>>>
