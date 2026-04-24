import type {
  RListOnlineUserVO,
  RVoid
} from '../model';

import { customInstance } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getOnlineUsers = () => {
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
  /**
 * 强制指定用户下线
 * @summary 强制用户下线
 */
const forceUserOffline = (
    userId: number,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/monitor/online-users/${userId}`, method: 'DELETE'
    },
      options);
    }
  return {listOnlineUsers,forceUserOffline}};
export type ListOnlineUsersResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getOnlineUsers>['listOnlineUsers']>>>
export type ForceUserOfflineResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getOnlineUsers>['forceUserOffline']>>>
