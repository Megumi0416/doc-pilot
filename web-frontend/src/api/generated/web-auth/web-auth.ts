import type {
  R,
  RVoid,
  RWebUserVO,
  WebUserProfileUpdateDTO
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getWebAuth = () => {
/**
 * @summary 获取当前前台用户信息
 */
const getCurrentWebUser = (

 options?: SecondParameter<typeof customInstance<RWebUserVO>>,) => {
      return customInstance<RWebUserVO>(
      {url: `/api/v1/auth/me`, method: 'GET'
    },
      options);
    }
  /**
 * @summary 修改当前前台用户基本信息
 */
const updateCurrentWebUser = (
    webUserProfileUpdateDTO: BodyType<WebUserProfileUpdateDTO>,
 options?: SecondParameter<typeof customInstance<R>>,) => {
      return customInstance<R>(
      {url: `/api/v1/auth/me`, method: 'PUT',
      headers: {'Content-Type': 'application/json', },
      data: webUserProfileUpdateDTO
    },
      options);
    }
  /**
 * @summary 前台用户登出
 */
const logoutWebUser = (

 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/v1/auth/logout`, method: 'POST'
    },
      options);
    }
  return {getCurrentWebUser,updateCurrentWebUser,logoutWebUser}};
export type GetCurrentWebUserResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebAuth>['getCurrentWebUser']>>>
export type UpdateCurrentWebUserResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebAuth>['updateCurrentWebUser']>>>
export type LogoutWebUserResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebAuth>['logoutWebUser']>>>
