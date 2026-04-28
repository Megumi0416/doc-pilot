import type {
  AssignRolesDTO,
  ClearUserPermissionOverridesParams,
  GetUserMenuOverviewParams,
  GetUserPermissionsParams,
  GetUserRolesParams,
  RListRoleBaseVO,
  RUserMenuOverviewVO,
  RUserPermissionOverviewVO,
  RVoid,
  RemoveUserPermissionOverrideParams,
  SyncUserOverridesDTO
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getAdminUsersPermission = () => {
/**
 * 获取用户的角色列表
 * @summary 获取用户角色
 */
const getUserRoles = (
    params: GetUserRolesParams,
 options?: SecondParameter<typeof customInstance<RListRoleBaseVO>>,) => {
      return customInstance<RListRoleBaseVO>(
      {url: `/api/admin/admin-users/roles`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 同步用户角色（全量替换，传入的为最终角色列表）
 * @summary 同步用户角色
 */
const syncUserRoles = (
    assignRolesDTO: BodyType<AssignRolesDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/admin-users/roles`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: assignRolesDTO
    },
      options);
    }
  /**
 * 同步用户权限覆盖（对比差异，批量增删改）
 * @summary 同步用户权限覆盖
 */
const syncUserOverrides = (
    syncUserOverridesDTO: BodyType<SyncUserOverridesDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/admin-users/permission-overrides`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: syncUserOverridesDTO
    },
      options);
    }
  /**
 * 删除单个权限覆盖
 * @summary 删除用户权限覆盖
 */
const removeUserPermissionOverride = (
    params: RemoveUserPermissionOverrideParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/admin-users/permission-overrides/delete`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 清除用户所有权限覆盖
 * @summary 清除用户所有权限覆盖
 */
const clearUserPermissionOverrides = (
    params: ClearUserPermissionOverridesParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/admin-users/permission-overrides/clear`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 获取用户所有权限的完整视图（含来源、覆盖状态、操作ID）
 * @summary 用户权限总览
 */
const getUserPermissions = (
    params: GetUserPermissionsParams,
 options?: SecondParameter<typeof customInstance<RUserPermissionOverviewVO>>,) => {
      return customInstance<RUserPermissionOverviewVO>(
      {url: `/api/admin/admin-users/permissions`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 获取用户所有菜单的完整视图（含来源、目录覆盖状态）
 * @summary 用户菜单总览
 */
const getUserMenuOverview = (
    params: GetUserMenuOverviewParams,
 options?: SecondParameter<typeof customInstance<RUserMenuOverviewVO>>,) => {
      return customInstance<RUserMenuOverviewVO>(
      {url: `/api/admin/admin-users/menus`, method: 'GET',
        params
    },
      options);
    }
  return {getUserRoles,syncUserRoles,syncUserOverrides,removeUserPermissionOverride,clearUserPermissionOverrides,getUserPermissions,getUserMenuOverview}};
export type GetUserRolesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsersPermission>['getUserRoles']>>>
export type SyncUserRolesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsersPermission>['syncUserRoles']>>>
export type SyncUserOverridesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsersPermission>['syncUserOverrides']>>>
export type RemoveUserPermissionOverrideResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsersPermission>['removeUserPermissionOverride']>>>
export type ClearUserPermissionOverridesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsersPermission>['clearUserPermissionOverrides']>>>
export type GetUserPermissionsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsersPermission>['getUserPermissions']>>>
export type GetUserMenuOverviewResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsersPermission>['getUserMenuOverview']>>>
