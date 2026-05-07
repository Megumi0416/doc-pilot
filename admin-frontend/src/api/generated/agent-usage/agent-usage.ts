import type {
  GetAgentUsageByInstanceParams,
  GetAgentUsageByModelParams,
  GetAgentUsageDailyTrendParams,
  GetAgentUsageOverviewParams,
  ListAgentUsageDetailsParams,
  RAgentUsageOverviewVO,
  RListAgentUsageByInstanceVO,
  RListAgentUsageByModelVO,
  RListAgentUsageDailyTrendVO,
  RPageAgentUsageDetailVO
} from '../model';

import { customInstance } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getAgentUsage = () => {
/**
 * @summary 获取Agent调试用量概览
 */
const getAgentUsageOverview = (
    params?: GetAgentUsageOverviewParams,
 options?: SecondParameter<typeof customInstance<RAgentUsageOverviewVO>>,) => {
      return customInstance<RAgentUsageOverviewVO>(
      {url: `/api/admin/agent/usage/overview`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary Agent调试用量明细分页
 */
const listAgentUsageDetails = (
    params?: ListAgentUsageDetailsParams,
 options?: SecondParameter<typeof customInstance<RPageAgentUsageDetailVO>>,) => {
      return customInstance<RPageAgentUsageDetailVO>(
      {url: `/api/admin/agent/usage/details`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary 获取Agent调试用量每日趋势
 */
const getAgentUsageDailyTrend = (
    params?: GetAgentUsageDailyTrendParams,
 options?: SecondParameter<typeof customInstance<RListAgentUsageDailyTrendVO>>,) => {
      return customInstance<RListAgentUsageDailyTrendVO>(
      {url: `/api/admin/agent/usage/daily-trend`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary 按模型聚合Agent调试用量
 */
const getAgentUsageByModel = (
    params?: GetAgentUsageByModelParams,
 options?: SecondParameter<typeof customInstance<RListAgentUsageByModelVO>>,) => {
      return customInstance<RListAgentUsageByModelVO>(
      {url: `/api/admin/agent/usage/by-model`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary 按Agent实例聚合调试用量
 */
const getAgentUsageByInstance = (
    params?: GetAgentUsageByInstanceParams,
 options?: SecondParameter<typeof customInstance<RListAgentUsageByInstanceVO>>,) => {
      return customInstance<RListAgentUsageByInstanceVO>(
      {url: `/api/admin/agent/usage/by-instance`, method: 'GET',
        params
    },
      options);
    }
  return {getAgentUsageOverview,listAgentUsageDetails,getAgentUsageDailyTrend,getAgentUsageByModel,getAgentUsageByInstance}};
export type GetAgentUsageOverviewResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentUsage>['getAgentUsageOverview']>>>
export type ListAgentUsageDetailsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentUsage>['listAgentUsageDetails']>>>
export type GetAgentUsageDailyTrendResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentUsage>['getAgentUsageDailyTrend']>>>
export type GetAgentUsageByModelResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentUsage>['getAgentUsageByModel']>>>
export type GetAgentUsageByInstanceResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentUsage>['getAgentUsageByInstance']>>>
