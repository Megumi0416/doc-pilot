import type {
  CreateAdminUserDTO,
  DeleteUserParams,
  GetUserDetailParams,
  ListUsersParams,
  RAdminUserVO,
  RPageAdminUserVO,
  RVoid,
  UpdateAdminUserDTO
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getAdminUsers = () => {
/**
 * 分页获取用户列表
 * @summary 用户列表
 */
const listUsers = (
    params?: ListUsersParams,
 options?: SecondParameter<typeof customInstance<RPageAdminUserVO>>,) => {
      return customInstance<RPageAdminUserVO>(
      {url: `/api/admin/admin-users`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 创建新用户
 * @summary 创建用户
 */
const createUser = (
    createAdminUserDTO: BodyType<CreateAdminUserDTO>,
 options?: SecondParameter<typeof customInstance<RAdminUserVO>>,) => {
      return customInstance<RAdminUserVO>(
      {url: `/api/admin/admin-users`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: createAdminUserDTO
    },
      options);
    }
  /**
 * 更新用户信息
 * @summary 更新用户
 */
const updateUser = (
    updateAdminUserDTO: BodyType<UpdateAdminUserDTO>,
 options?: SecondParameter<typeof customInstance<RAdminUserVO>>,) => {
      return customInstance<RAdminUserVO>(
      {url: `/api/admin/admin-users/update`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: updateAdminUserDTO
    },
      options);
    }
  /**
 * 删除单个用户
 * @summary 删除用户
 */
const deleteUser = (
    params: DeleteUserParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/admin-users/delete`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 批量删除用户
 * @summary 批量删除用户
 */
const deleteUsersBatch = (
    deleteUsersBatchBody: number[],
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/admin-users/batch-delete`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: deleteUsersBatchBody
    },
      options);
    }
  /**
 * 获取单个用户详情
 * @summary 用户详情
 */
const getUserDetail = (
    params: GetUserDetailParams,
 options?: SecondParameter<typeof customInstance<RAdminUserVO>>,) => {
      return customInstance<RAdminUserVO>(
      {url: `/api/admin/admin-users/detail`, method: 'GET',
        params
    },
      options);
    }
  return {listUsers,createUser,updateUser,deleteUser,deleteUsersBatch,getUserDetail}};
export type ListUsersResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsers>['listUsers']>>>
export type CreateUserResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsers>['createUser']>>>
export type UpdateUserResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsers>['updateUser']>>>
export type DeleteUserResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsers>['deleteUser']>>>
export type DeleteUsersBatchResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsers>['deleteUsersBatch']>>>
export type GetUserDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAdminUsers>['getUserDetail']>>>
