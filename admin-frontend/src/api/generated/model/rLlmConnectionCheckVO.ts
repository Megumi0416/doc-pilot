import type { LlmConnectionCheckVO } from './llmConnectionCheckVO';

/**
 * 统一响应封装
 */
export interface RLlmConnectionCheckVO {
  /** 状态码 */
  code?: number;
  /** 状态消息 */
  message?: string;
  data?: LlmConnectionCheckVO;
}
