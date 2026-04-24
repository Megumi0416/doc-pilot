import type {
  GenerateCdkDTO,
  GetCdkDetailParams,
  ListCdkCodesParams,
  RCdkDetailVO,
  RCdkGenerateResultVO,
  RPageCdkCodeVO,
  RVoid,
  RevokeCdkCodeParams
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getCreditCdk = () => {
/**
 * @summary 作废单个CDK
 */
const revokeCdkCode = (
    params: RevokeCdkCodeParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/credit-center/cdk/revoke`, method: 'POST',
        params
    },
      options);
    }
  /**
 * @summary 批量生成CDK
 */
const generateCdkCodes = (
    generateCdkDTO: BodyType<GenerateCdkDTO>,
 options?: SecondParameter<typeof customInstance<RCdkGenerateResultVO>>,) => {
      return customInstance<RCdkGenerateResultVO>(
      {url: `/api/admin/credit-center/cdk/generate`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: generateCdkDTO
    },
      options);
    }
  /**
 * @summary 批量作废CDK
 */
const batchRevokeCdkCodes = (
    batchRevokeCdkCodesBody: number[],
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/credit-center/cdk/batch-revoke`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: batchRevokeCdkCodesBody
    },
      options);
    }
  /**
 * @summary CDK列表
 */
const listCdkCodes = (
    params?: ListCdkCodesParams,
 options?: SecondParameter<typeof customInstance<RPageCdkCodeVO>>,) => {
      return customInstance<RPageCdkCodeVO>(
      {url: `/api/admin/credit-center/cdk/list`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary CDK详情
 */
const getCdkDetail = (
    params: GetCdkDetailParams,
 options?: SecondParameter<typeof customInstance<RCdkDetailVO>>,) => {
      return customInstance<RCdkDetailVO>(
      {url: `/api/admin/credit-center/cdk/detail`, method: 'GET',
        params
    },
      options);
    }
  return {revokeCdkCode,generateCdkCodes,batchRevokeCdkCodes,listCdkCodes,getCdkDetail}};
export type RevokeCdkCodeResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getCreditCdk>['revokeCdkCode']>>>
export type GenerateCdkCodesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getCreditCdk>['generateCdkCodes']>>>
export type BatchRevokeCdkCodesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getCreditCdk>['batchRevokeCdkCodes']>>>
export type ListCdkCodesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getCreditCdk>['listCdkCodes']>>>
export type GetCdkDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getCreditCdk>['getCdkDetail']>>>
