import type { PageAdminFile } from './pageAdminFile';

/**
 * 统一响应封装
 */
export interface RPageAdminFile {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageAdminFile;
}
