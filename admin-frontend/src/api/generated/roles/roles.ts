import type {
  CreateRoleDTO,
  DeleteRoleParams,
  GetRoleDetailParams,
  GetRoleMenusParams,
  GetRolePermissionsParams,
  ListRolesParams,
  RPageRoleBaseVO,
  RRoleBaseVO,
  RRoleMenuVO,
  RRolePermissionFullVO,
  RVoid,
  SyncRoleMenusDTO,
  SyncRolePermissionsDTO,
  UpdateRoleDTO
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getRoles = () => {
/**
 * 分页获取角色列表
 * @summary 角色列表
 */
const listRoles = (
    params?: ListRolesParams,
 options?: SecondParameter<typeof customInstance<RPageRoleBaseVO>>,) => {
      return customInstance<RPageRoleBaseVO>(
      {url: `/api/admin/roles`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 创建新角色
 * @summary 创建角色
 */
const createRole = (
    createRoleDTO: BodyType<CreateRoleDTO>,
 options?: SecondParameter<typeof customInstance<RRoleBaseVO>>,) => {
      return customInstance<RRoleBaseVO>(
      {url: `/api/admin/roles`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: createRoleDTO
    },
      options);
    }
  /**
 * 更新角色信息
 * @summary 更新角色
 */
const updateRole = (
    updateRoleDTO: BodyType<UpdateRoleDTO>,
 options?: SecondParameter<typeof customInstance<RRoleBaseVO>>,) => {
      return customInstance<RRoleBaseVO>(
      {url: `/api/admin/roles/update`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: updateRoleDTO
    },
      options);
    }
  /**
 * 获取角色所有权限及分配状态（含组覆盖标记）
 * @summary 角色权限完整视图
 */
const getRolePermissions = (
    params: GetRolePermissionsParams,
 options?: SecondParameter<typeof customInstance<RRolePermissionFullVO>>,) => {
      return customInstance<RRolePermissionFullVO>(
      {url: `/api/admin/roles/permissions`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 原子同步角色权限（对比差异，批量增删改）
 * @summary 同步角色权限
 */
const syncRolePermissions = (
    syncRolePermissionsDTO: BodyType<SyncRolePermissionsDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/roles/permissions`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: syncRolePermissionsDTO
    },
      options);
    }
  /**
 * 获取角色所有菜单及分配状态
 * @summary 角色菜单视图
 */
const getRoleMenus = (
    params: GetRoleMenusParams,
 options?: SecondParameter<typeof customInstance<RRoleMenuVO>>,) => {
      return customInstance<RRoleMenuVO>(
      {url: `/api/admin/roles/menus`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 原子同步角色菜单（对比差异，批量增删）
 * @summary 同步角色菜单
 */
const syncRoleMenus = (
    syncRoleMenusDTO: BodyType<SyncRoleMenusDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/roles/menus`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: syncRoleMenusDTO
    },
      options);
    }
  /**
 * 删除单个角色
 * @summary 删除角色
 */
const deleteRole = (
    params: DeleteRoleParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/roles/delete`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 批量删除角色
 * @summary 批量删除角色
 */
const deleteRolesBatch = (
    deleteRolesBatchBody: number[],
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/roles/batch-delete`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: deleteRolesBatchBody
    },
      options);
    }
  /**
 * 获取角色详情
 * @summary 角色详情
 */
const getRoleDetail = (
    params: GetRoleDetailParams,
 options?: SecondParameter<typeof customInstance<RRoleBaseVO>>,) => {
      return customInstance<RRoleBaseVO>(
      {url: `/api/admin/roles/detail`, method: 'GET',
        params
    },
      options);
    }
  return {listRoles,createRole,updateRole,getRolePermissions,syncRolePermissions,getRoleMenus,syncRoleMenus,deleteRole,deleteRolesBatch,getRoleDetail}};
export type ListRolesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getRoles>['listRoles']>>>
export type CreateRoleResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getRoles>['createRole']>>>
export type UpdateRoleResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getRoles>['updateRole']>>>
export type GetRolePermissionsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getRoles>['getRolePermissions']>>>
export type SyncRolePermissionsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getRoles>['syncRolePermissions']>>>
export type GetRoleMenusResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getRoles>['getRoleMenus']>>>
export type SyncRoleMenusResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getRoles>['syncRoleMenus']>>>
export type DeleteRoleResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getRoles>['deleteRole']>>>
export type DeleteRolesBatchResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getRoles>['deleteRolesBatch']>>>
export type GetRoleDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getRoles>['getRoleDetail']>>>
