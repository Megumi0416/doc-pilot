import type {
  RWebCaptchaVO,
  RWebLoginVO,
  WebLoginDTO,
  WebRefreshTokenDTO,
  WebRegisterDTO
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getWebAuthPublic = () => {
/**
 * @summary 注册前台用户
 */
const registerWebUser = (
    webRegisterDTO: BodyType<WebRegisterDTO>,
 options?: SecondParameter<typeof customInstance<RWebLoginVO>>,) => {
      return customInstance<RWebLoginVO>(
      {url: `/api/v1/public/auth/register`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: webRegisterDTO
    },
      options);
    }
  /**
 * @summary 刷新前台Token
 */
const refreshWebToken = (
    webRefreshTokenDTO: BodyType<WebRefreshTokenDTO>,
 options?: SecondParameter<typeof customInstance<RWebLoginVO>>,) => {
      return customInstance<RWebLoginVO>(
      {url: `/api/v1/public/auth/refresh`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: webRefreshTokenDTO
    },
      options);
    }
  /**
 * @summary 前台用户登录
 */
const loginWebUser = (
    webLoginDTO: BodyType<WebLoginDTO>,
 options?: SecondParameter<typeof customInstance<RWebLoginVO>>,) => {
      return customInstance<RWebLoginVO>(
      {url: `/api/v1/public/auth/login`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: webLoginDTO
    },
      options);
    }
  /**
 * @summary 获取前台图形验证码
 */
const getWebCaptcha = (

 options?: SecondParameter<typeof customInstance<RWebCaptchaVO>>,) => {
      return customInstance<RWebCaptchaVO>(
      {url: `/api/v1/public/auth/captcha`, method: 'GET'
    },
      options);
    }
  return {registerWebUser,refreshWebToken,loginWebUser,getWebCaptcha}};
export type RegisterWebUserResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebAuthPublic>['registerWebUser']>>>
export type RefreshWebTokenResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebAuthPublic>['refreshWebToken']>>>
export type LoginWebUserResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebAuthPublic>['loginWebUser']>>>
export type GetWebCaptchaResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebAuthPublic>['getWebCaptcha']>>>
