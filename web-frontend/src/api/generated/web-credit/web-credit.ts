import type {
  ActivateCdkDTO,
  ListMyTransactionsParams,
  RActivateCdkResultVO,
  RCreditBalanceVO,
  RPageResultCreditTransactionVO
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getWebCredit = () => {
/**
 * @summary 激活CDK充值积分
 */
const activateCdk = (
    activateCdkDTO: BodyType<ActivateCdkDTO>,
 options?: SecondParameter<typeof customInstance<RActivateCdkResultVO>>,) => {
      return customInstance<RActivateCdkResultVO>(
      {url: `/api/v1/credits/activate`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: activateCdkDTO
    },
      options);
    }
  /**
 * @summary 查询当前用户积分流水
 */
const listMyTransactions = (
    params?: ListMyTransactionsParams,
 options?: SecondParameter<typeof customInstance<RPageResultCreditTransactionVO>>,) => {
      return customInstance<RPageResultCreditTransactionVO>(
      {url: `/api/v1/credits/transactions`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary 获取当前用户积分余额
 */
const getCreditBalance = (

 options?: SecondParameter<typeof customInstance<RCreditBalanceVO>>,) => {
      return customInstance<RCreditBalanceVO>(
      {url: `/api/v1/credits/balance`, method: 'GET'
    },
      options);
    }
  return {activateCdk,listMyTransactions,getCreditBalance}};
export type ActivateCdkResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebCredit>['activateCdk']>>>
export type ListMyTransactionsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebCredit>['listMyTransactions']>>>
export type GetCreditBalanceResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebCredit>['getCreditBalance']>>>
