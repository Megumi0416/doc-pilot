import type { SystemConfigItemVO } from './systemConfigItemVO';

/**
 * 统一响应封装
 */
export interface RListSystemConfigItemVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  /** 响应数据 */
  data?: SystemConfigItemVO[];
}
