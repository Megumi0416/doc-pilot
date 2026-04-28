import type { AgentToolCallVO } from './agentToolCallVO';

/**
 * Agent消息
 */
export interface AgentMessageVO {
  /** 消息ID */
  id?: number;
  /** 角色 */
  role?: string;
  /** 主文本内容 */
  content?: string;
  /** 推理文本 */
  reasoningContent?: string;
  /** 工具调用 */
  toolCalls?: AgentToolCallVO[];
  /** 模型 */
  model?: string;
  /** 错误信息 */
  errorMessage?: string;
  /** 会话内顺序 */
  messageOrder?: number;
  /** 创建时间 */
  createTime?: string;
}
