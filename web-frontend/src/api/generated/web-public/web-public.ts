import type {
  RString
} from '../model';

import { customInstance } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getWebPublic = () => {
/**
 * 用于确认 Web API 链路已初始化
 * @summary Web健康检查
 */
const webHealth = (

 options?: SecondParameter<typeof customInstance<RString>>,) => {
      return customInstance<RString>(
      {url: `/api/v1/public/health`, method: 'GET'
    },
      options);
    }
  return {webHealth}};
export type WebHealthResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebPublic>['webHealth']>>>
