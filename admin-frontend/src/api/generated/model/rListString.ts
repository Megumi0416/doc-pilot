
/**
 * 统一响应封装
 */
export interface RListString {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  /** 响应数据 */
  data?: string[];
}
