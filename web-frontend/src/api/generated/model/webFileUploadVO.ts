
/**
 * 前台文件上传响应
 */
export interface WebFileUploadVO {
  /** 文件访问 URL。公开文件为长期 URL，私有文件为短期访问 URL */
  url?: string;
  /** 对象存储路径 */
  objectName?: string;
  /** 原始文件名 */
  fileName?: string;
  /** 文件大小（字节） */
  size?: number;
  /** MIME 类型 */
  contentType?: string;
}
