
/**
 * 文件上传响应
 */
export interface FileUploadVO {
  /** 文件访问URL */
  url?: string;
  /** 对象名（用于删除） */
  objectName?: string;
  /** 原始文件名 */
  fileName?: string;
  /** 文件大小（字节） */
  size?: number;
}
