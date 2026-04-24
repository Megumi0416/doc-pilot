import type {
  RWebFileUploadVO,
  UploadWebAvatarBody,
  UploadWebFileBody,
  UploadWebFileParams
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getWebFiles = () => {
/**
 * 上传业务端私有文件（≤50MB），返回短期访问 URL
 * @summary 前台通用文件上传
 */
const uploadWebFile = (
    uploadWebFileBody: BodyType<UploadWebFileBody>,
    params?: UploadWebFileParams,
 options?: SecondParameter<typeof customInstance<RWebFileUploadVO>>,) => {const formData = new FormData();
formData.append(`file`, uploadWebFileBody.file);

      return customInstance<RWebFileUploadVO>(
      {url: `/api/v1/files/upload`, method: 'POST',
       data: formData,
        params
    },
      options);
    }
  /**
 * 上传业务端头像图片（≤2MB，仅 jpg/png/gif/webp），返回长期访问 URL
 * @summary 前台头像上传
 */
const uploadWebAvatar = (
    uploadWebAvatarBody: BodyType<UploadWebAvatarBody>,
 options?: SecondParameter<typeof customInstance<RWebFileUploadVO>>,) => {const formData = new FormData();
formData.append(`file`, uploadWebAvatarBody.file);

      return customInstance<RWebFileUploadVO>(
      {url: `/api/v1/files/upload/avatar`, method: 'POST',
       data: formData
    },
      options);
    }
  return {uploadWebFile,uploadWebAvatar}};
export type UploadWebFileResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebFiles>['uploadWebFile']>>>
export type UploadWebAvatarResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getWebFiles>['uploadWebAvatar']>>>
