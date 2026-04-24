import type { WebFileUploadVO } from './webFileUploadVO';

/**
 * 统一响应封装
 */
export interface RWebFileUploadVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: WebFileUploadVO;
}
