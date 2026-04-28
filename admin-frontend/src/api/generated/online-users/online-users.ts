import type {
  ForceUserOfflineParams,
  RListOnlineUserVO,
  RVoid
} from '../model';

import { customInstance } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getOnlineUsers = () => {
/**
 * 强制指定用户下线
 * @summary 强制用户下线
 */
const forceUserOffline = (
    params: ForceUserOfflineParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/monitor/online-users/force-offline`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 获取当前在线用户列表
 * @summary 在线用户列表
 */
const listOnlineUsers = (

 options?: SecondParameter<typeof customInstance<RListOnlineUserVO>>,) => {
      return customInstance<RListOnlineUserVO>(
      {url: `/api/admin/monitor/online-users`, method: 'GET'
    },
      options);
    }
  return {forceUserOffline,listOnlineUsers}};
export type ForceUserOfflineResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getOnlineUsers>['forceUserOffline']>>>
export type ListOnlineUsersResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getOnlineUsers>['listOnlineUsers']>>>
