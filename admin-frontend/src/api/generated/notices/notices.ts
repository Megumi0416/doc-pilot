import type {
  CreateNoticeDTO,
  DeleteNoticeParams,
  GetNoticeDetailParams,
  ListNoticesParams,
  PublishNoticeParams,
  RAdminNotice,
  RPageAdminNotice,
  RVoid,
  ToggleNoticeTopParams,
  UpdateNoticeDTO,
  WithdrawNoticeParams
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getNotices = () => {
/**
 * 分页查询通知公告
 * @summary 公告列表
 */
const listNotices = (
    params?: ListNoticesParams,
 options?: SecondParameter<typeof customInstance<RPageAdminNotice>>,) => {
      return customInstance<RPageAdminNotice>(
      {url: `/api/admin/notices`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 创建新公告（默认草稿状态）
 * @summary 创建公告
 */
const createNotice = (
    createNoticeDTO: BodyType<CreateNoticeDTO>,
 options?: SecondParameter<typeof customInstance<RAdminNotice>>,) => {
      return customInstance<RAdminNotice>(
      {url: `/api/admin/notices`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: createNoticeDTO
    },
      options);
    }
  /**
 * 撤回已发布的公告
 * @summary 撤回公告
 */
const withdrawNotice = (
    params: WithdrawNoticeParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/notices/withdraw`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 编辑公告（仅草稿状态）
 * @summary 编辑公告
 */
const updateNotice = (
    updateNoticeDTO: BodyType<UpdateNoticeDTO>,
 options?: SecondParameter<typeof customInstance<RAdminNotice>>,) => {
      return customInstance<RAdminNotice>(
      {url: `/api/admin/notices/update`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: updateNoticeDTO
    },
      options);
    }
  /**
 * 切换公告置顶状态
 * @summary 切换置顶
 */
const toggleNoticeTop = (
    params: ToggleNoticeTopParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/notices/toggle-top`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 将草稿公告发布
 * @summary 发布公告
 */
const publishNotice = (
    params: PublishNoticeParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/notices/publish`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 删除公告
 * @summary 删除公告
 */
const deleteNotice = (
    params: DeleteNoticeParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/notices/delete`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 获取单条公告详情
 * @summary 公告详情
 */
const getNoticeDetail = (
    params: GetNoticeDetailParams,
 options?: SecondParameter<typeof customInstance<RAdminNotice>>,) => {
      return customInstance<RAdminNotice>(
      {url: `/api/admin/notices/detail`, method: 'GET',
        params
    },
      options);
    }
  return {listNotices,createNotice,withdrawNotice,updateNotice,toggleNoticeTop,publishNotice,deleteNotice,getNoticeDetail}};
export type ListNoticesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getNotices>['listNotices']>>>
export type CreateNoticeResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getNotices>['createNotice']>>>
export type WithdrawNoticeResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getNotices>['withdrawNotice']>>>
export type UpdateNoticeResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getNotices>['updateNotice']>>>
export type ToggleNoticeTopResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getNotices>['toggleNoticeTop']>>>
export type PublishNoticeResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getNotices>['publishNotice']>>>
export type DeleteNoticeResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getNotices>['deleteNotice']>>>
export type GetNoticeDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getNotices>['getNoticeDetail']>>>
