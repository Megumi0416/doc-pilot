import type {
  DownloadAgentFileParams,
  RMapStringObject,
  UploadAgentFileBody,
  UploadAgentFileParams
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getAgentFiles = () => {
/**
 * @summary 上传文件到 Hermes Agent 工作区
 */
const uploadAgentFile = (
    uploadAgentFileBody: BodyType<UploadAgentFileBody>,
    params: UploadAgentFileParams,
 options?: SecondParameter<typeof customInstance<RMapStringObject>>,) => {const formData = new FormData();
formData.append(`file`, uploadAgentFileBody.file);

      return customInstance<RMapStringObject>(
      {url: `/api/admin/agent/files/upload`, method: 'POST',
       data: formData,
        params
    },
      options);
    }
  /**
 * @summary 从 Hermes Agent 工作区下载文件
 */
const downloadAgentFile = (
    params: DownloadAgentFileParams,
 options?: SecondParameter<typeof customInstance<Blob>>,) => {
      return customInstance<Blob>(
      {url: `/api/admin/agent/files/download`, method: 'GET',
        params
    },
      options);
    }
  return {uploadAgentFile,downloadAgentFile}};
export type UploadAgentFileResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentFiles>['uploadAgentFile']>>>
export type DownloadAgentFileResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentFiles>['downloadAgentFile']>>>
