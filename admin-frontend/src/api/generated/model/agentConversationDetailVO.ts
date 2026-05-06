import type { AgentCreditUsageVO } from './agentCreditUsageVO';
import type { AgentMessageVO } from './agentMessageVO';

/**
 * Agent会话详情
 */
export interface AgentConversationDetailVO {
  /** 会话ID */
  id?: number;
  /** 会话标题 */
  title?: string;
  /** 最近使用模型 */
  model?: string;
  /** 最近使用的Agent实例ID */
  agentInstanceId?: number;
  /** 最近使用的Agent实例名称 */
  agentInstanceName?: string;
  /** API模式 */
  apiMode?: string;
  /** 最近Hermes响应ID */
  latestResponseId?: string;
  /** 累计输入Token */
  totalInputTokens?: number;
  /** 累计输出Token */
  totalOutputTokens?: number;
  /** 累计总Token */
  totalTokens?: number;
  /** 累计缓存读取Token */
  totalCacheReadTokens?: number;
  /** 累计缓存写入Token */
  totalCacheWriteTokens?: number;
  totalCreditUsage?: AgentCreditUsageVO;
  /** 消息数量 */
  messageCount?: number;
  /** 最后消息时间 */
  lastMessageAt?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 消息列表 */
  messages?: AgentMessageVO[];
}
