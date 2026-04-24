import type { SystemConfigGroupVO } from './systemConfigGroupVO';

/**
 * 统一响应封装
 */
export interface RListSystemConfigGroupVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  /** 响应数据 */
  data?: SystemConfigGroupVO[];
}
