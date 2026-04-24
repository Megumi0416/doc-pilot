import type { FileUploadVO } from './fileUploadVO';

/**
 * 统一响应封装
 */
export interface RFileUploadVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: FileUploadVO;
}
