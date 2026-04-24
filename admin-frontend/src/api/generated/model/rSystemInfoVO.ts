import type { SystemInfoVO } from './systemInfoVO';

/**
 * 统一响应封装
 */
export interface RSystemInfoVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: SystemInfoVO;
}
