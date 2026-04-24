import type {
  AdjustCreditDTO,
  RVoid
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getCreditUsers = () => {
/**
 * @summary 管理员手动调整用户积分
 */
const adjustUserCredit = (
    adjustCreditDTO: BodyType<AdjustCreditDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/credit-center/users/adjust`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: adjustCreditDTO
    },
      options);
    }
  return {adjustUserCredit}};
export type AdjustUserCreditResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getCreditUsers>['adjustUserCredit']>>>
