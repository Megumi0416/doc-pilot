import type { PageRoleBaseVO } from './pageRoleBaseVO';

/**
 * 统一响应封装
 */
export interface RPageRoleBaseVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: PageRoleBaseVO;
}
