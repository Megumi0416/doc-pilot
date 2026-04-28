import type {
  GetPermissionDetailParams,
  ListPermissionsParams,
  RListPermissionGroupVO,
  RPagePermissionBaseVO,
  RPermissionBaseVO
} from '../model';

import { customInstance } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getPermissions = () => {
/**
 * 分页获取权限列表
 * @summary 权限列表
 */
const listPermissions = (
    params?: ListPermissionsParams,
 options?: SecondParameter<typeof customInstance<RPagePermissionBaseVO>>,) => {
      return customInstance<RPagePermissionBaseVO>(
      {url: `/api/admin/permissions`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 获取所有权限分组（用于角色分配选择）
 * @summary 权限分组列表
 */
const getPermissionGroups = (

 options?: SecondParameter<typeof customInstance<RListPermissionGroupVO>>,) => {
      return customInstance<RListPermissionGroupVO>(
      {url: `/api/admin/permissions/groups`, method: 'GET'
    },
      options);
    }
  /**
 * 获取单个权限详情
 * @summary 权限详情
 */
const getPermissionDetail = (
    params: GetPermissionDetailParams,
 options?: SecondParameter<typeof customInstance<RPermissionBaseVO>>,) => {
      return customInstance<RPermissionBaseVO>(
      {url: `/api/admin/permissions/detail`, method: 'GET',
        params
    },
      options);
    }
  return {listPermissions,getPermissionGroups,getPermissionDetail}};
export type ListPermissionsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getPermissions>['listPermissions']>>>
export type GetPermissionGroupsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getPermissions>['getPermissionGroups']>>>
export type GetPermissionDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getPermissions>['getPermissionDetail']>>>
