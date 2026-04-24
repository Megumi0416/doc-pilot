import type { AdminFile } from './adminFile';

/**
 * 统一响应封装
 */
export interface RAdminFile {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: AdminFile;
}
