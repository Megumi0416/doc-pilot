import type {
  OAuthLoginDTO,
  RWebLoginVO
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getWebOauthPublic = () => {
/**
 * @summary OAuth 登录/注册
 */
const oauthLogin = (
    oAuthLoginDTO: BodyType<OAuthLoginDTO>,
 options?: SecondParameter<typeof customInstance<RWebLoginVO>>,) => {
      return customInstance<RWebLoginVO>(
      {url: `/api/v1/public/auth/oauth/login`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: oAuthLoginDTO
    },
      options);
    }
  return {oauthLogin}};
export type OauthLoginResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebOauthPublic>['oauthLogin']>>>
