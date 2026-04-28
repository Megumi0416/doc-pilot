import type {
  DeleteFilePermanentlyParams,
  GetFileDetailParams,
  ListFilesParams,
  ListRecycleBinParams,
  RAdminFile,
  RFileUploadVO,
  RListString,
  RPageAdminFile,
  RString,
  RVoid,
  RecycleFileParams,
  RestoreFileParams,
  UploadAvatarBody,
  UploadFileBody,
  UploadFileParams
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getFiles = () => {
/**
 * 上传文件到MinIO并记录到数据库（≤50MB）
 * @summary 通用文件上传
 */
const uploadFile = (
    uploadFileBody: BodyType<UploadFileBody>,
    params?: UploadFileParams,
 options?: SecondParameter<typeof customInstance<RFileUploadVO>>,) => {
      return customInstance<RFileUploadVO>(
      {url: `/api/admin/files/upload`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: uploadFileBody,
        params
    },
      options);
    }
  /**
 * 上传头像图片（≤2MB，仅jpg/png/gif/webp）
 * @summary 头像上传
 */
const uploadAvatar = (
    uploadAvatarBody: BodyType<UploadAvatarBody>,
 options?: SecondParameter<typeof customInstance<RFileUploadVO>>,) => {
      return customInstance<RFileUploadVO>(
      {url: `/api/admin/files/upload/avatar`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: uploadAvatarBody
    },
      options);
    }
  /**
 * 从回收站恢复文件
 * @summary 恢复文件
 */
const restoreFile = (
    params: RestoreFileParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/files/restore`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 将文件移入回收站
 * @summary 移入回收站
 */
const recycleFile = (
    params: RecycleFileParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/files/recycle`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 立即彻底删除回收站中的所有文件（MinIO+数据库）
 * @summary 清空回收站
 */
const emptyRecycleBin = (

 options?: SecondParameter<typeof customInstance<RString>>,) => {
      return customInstance<RString>(
      {url: `/api/admin/files/recycle-bin/empty`, method: 'POST'
    },
      options);
    }
  /**
 * 彻底删除文件（MinIO+数据库）
 * @summary 彻底删除
 */
const deleteFilePermanently = (
    params: DeleteFilePermanentlyParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/files/delete`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 分页查询文件记录
 * @summary 文件列表
 */
const listFiles = (
    params?: ListFilesParams,
 options?: SecondParameter<typeof customInstance<RPageAdminFile>>,) => {
      return customInstance<RPageAdminFile>(
      {url: `/api/admin/files`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 分页查询回收站文件
 * @summary 回收站列表
 */
const listRecycleBin = (
    params?: ListRecycleBinParams,
 options?: SecondParameter<typeof customInstance<RPageAdminFile>>,) => {
      return customInstance<RPageAdminFile>(
      {url: `/api/admin/files/recycle-bin`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 获取单条文件记录详情
 * @summary 文件详情
 */
const getFileDetail = (
    params: GetFileDetailParams,
 options?: SecondParameter<typeof customInstance<RAdminFile>>,) => {
      return customInstance<RAdminFile>(
      {url: `/api/admin/files/detail`, method: 'GET',
        params
    },
      options);
    }
  /**
 * 列出所有MinIO桶
 * @summary 桶列表
 */
const listBuckets = (

 options?: SecondParameter<typeof customInstance<RListString>>,) => {
      return customInstance<RListString>(
      {url: `/api/admin/files/buckets`, method: 'GET'
    },
      options);
    }
  return {uploadFile,uploadAvatar,restoreFile,recycleFile,emptyRecycleBin,deleteFilePermanently,listFiles,listRecycleBin,getFileDetail,listBuckets}};
export type UploadFileResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFiles>['uploadFile']>>>
export type UploadAvatarResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFiles>['uploadAvatar']>>>
export type RestoreFileResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFiles>['restoreFile']>>>
export type RecycleFileResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFiles>['recycleFile']>>>
export type EmptyRecycleBinResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFiles>['emptyRecycleBin']>>>
export type DeleteFilePermanentlyResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFiles>['deleteFilePermanently']>>>
export type ListFilesResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFiles>['listFiles']>>>
export type ListRecycleBinResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFiles>['listRecycleBin']>>>
export type GetFileDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFiles>['getFileDetail']>>>
export type ListBucketsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getFiles>['listBuckets']>>>
