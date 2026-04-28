import type {
  CreateFrontUserDTO,
  DeleteFrontUserParams,
  GetFrontUserDetailParams,
  ListFrontUserOAuthBindingsParams,
  ListFrontUsersParams,
  RFrontUserDetailVO,
  RFrontUserVO,
  RListFrontUserOAuthBindingVO,
  RPageFrontUserVO,
  RVoid,
  ResetFrontUserPasswordDTO,
  UpdateFrontUserDTO,
  UpdateFrontUserStatusDTO
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getFrontUsers = () => {
/**
 * 分页获取前台用户列表
 * @summary 前台用户列表
 */
const listFrontUsers = (
    params?: ListFrontUsersParams,
 options?: SecondParameter<typeof customInstance<RPageFrontUserVO>>,) => {
      return customInstance<RPageFrontUserVO>(
      {url: `/api/admin/front-users`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 后台创建前台用户
 * @summary 创建前台用户
 */
const createFrontUser = (
    createFrontUserDTO: BodyType<CreateFrontUserDTO>,
 options?: SecondParameter<typeof customInstance<RFrontUserVO>>,) => {
      return customInstance<RFrontUserVO>(
      {url: `/api/admin/front-users`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: createFrontUserDTO
    },
      options);
    }
  /**
 * 更新前台用户资料
 * @summary 更新前台用户
 */
const updateFrontUser = (
    updateFrontUserDTO: BodyType<UpdateFrontUserDTO>,
 options?: SecondParameter<typeof customInstance<RFrontUserVO>>,) => {
      return customInstance<RFrontUserVO>(
      {url: `/api/admin/front-users/update`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: updateFrontUserDTO
    },
      options);
    }
  /**
 * 启用或禁用前台用户
 * @summary 更新前台用户状态
 */
const updateFrontUserStatus = (
    updateFrontUserStatusDTO: BodyType<UpdateFrontUserStatusDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/front-users/update-status`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: updateFrontUserStatusDTO
    },
      options);
    }
  /**
 * 后台重置前台用户密码
 * @summary 重置前台用户密码
 */
const resetFrontUserPassword = (
    resetFrontUserPasswordDTO: BodyType<ResetFrontUserPasswordDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/front-users/reset-password`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: resetFrontUserPasswordDTO
    },
      options);
    }
  /**
 * 删除单个前台用户
 * @summary 删除前台用户
 */
const deleteFrontUser = (
    params: DeleteFrontUserParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/front-users/delete`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 批量删除前台用户
 * @summary 批量删除前台用户
 */
const deleteFrontUsersBatch = (
    deleteFrontUsersBatchBody: number[],
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/front-users/batch-delete`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: deleteFrontUsersBatchBody
    },
      options);
    }
  /**
 * 获取前台用户第三方绑定列表
 * @summary 前台用户第三方绑定
 */
const listFrontUserOAuthBindings = (
    params: ListFrontUserOAuthBindingsParams,
 options?: SecondParameter<typeof customInstance<RListFrontUserOAuthBindingVO>>,) => {
      return customInstance<RListFrontUserOAuthBindingVO>(
      {url: `/api/admin/front-users/oauth-bindings`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 获取前台用户详情和第三方绑定
 * @summary 前台用户详情
 */
const getFrontUserDetail = (
    params: GetFrontUserDetailParams,
 options?: SecondParameter<typeof customInstance<RFrontUserDetailVO>>,) => {
      return customInstance<RFrontUserDetailVO>(
      {url: `/api/admin/front-users/detail`, method: 'GET',
        params
    },
      options);
    }
  return {listFrontUsers,createFrontUser,updateFrontUser,updateFrontUserStatus,resetFrontUserPassword,deleteFrontUser,deleteFrontUsersBatch,listFrontUserOAuthBindings,getFrontUserDetail}};
export type ListFrontUsersResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFrontUsers>['listFrontUsers']>>>
export type CreateFrontUserResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFrontUsers>['createFrontUser']>>>
export type UpdateFrontUserResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFrontUsers>['updateFrontUser']>>>
export type UpdateFrontUserStatusResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFrontUsers>['updateFrontUserStatus']>>>
export type ResetFrontUserPasswordResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFrontUsers>['resetFrontUserPassword']>>>
export type DeleteFrontUserResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFrontUsers>['deleteFrontUser']>>>
export type DeleteFrontUsersBatchResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFrontUsers>['deleteFrontUsersBatch']>>>
export type ListFrontUserOAuthBindingsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFrontUsers>['listFrontUserOAuthBindings']>>>
export type GetFrontUserDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFrontUsers>['getFrontUserDetail']>>>
