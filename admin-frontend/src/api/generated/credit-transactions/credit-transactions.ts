import type {
  ListCreditTransactionsParams,
  RPageCreditTransactionAdminVO
} from '../model';

import { customInstance } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getCreditTransactions = () => {
/**
 * @summary 积分流水列表
 */
const listCreditTransactions = (
    params?: ListCreditTransactionsParams,
 options?: SecondParameter<typeof customInstance<RPageCreditTransactionAdminVO>>,) => {
      return customInstance<RPageCreditTransactionAdminVO>(
      {url: `/api/admin/credit-center/transactions/list`, method: 'GET',
        params
    },
      options);
    }
  return {listCreditTransactions}};
export type ListCreditTransactionsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getCreditTransactions>['listCreditTransactions']>>>
