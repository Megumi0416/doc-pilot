import type { AgentCreditUsageVO } from './agentCreditUsageVO';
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
  /** 消息使用的Agent实例ID */
  agentInstanceId?: number;
  /** 消息使用的Agent实例名称快照 */
  agentInstanceNameSnapshot?: string;
  /** 模型 */
  model?: string;
  /** API模式 */
  apiMode?: string;
  /** Hermes响应ID */
  responseId?: string;
  /** 上一轮Hermes响应ID */
  previousResponseId?: string;
  /** Hermes响应状态 */
  responseStatus?: string;
  /** 本次输入Token */
  inputTokens?: number;
  /** 本次输出Token */
  outputTokens?: number;
  /** 本次总Token */
  totalTokens?: number;
  /** 本次缓存读取Token */
  cacheReadTokens?: number;
  /** 本次缓存写入Token */
  cacheWriteTokens?: number;
  /** 本次推理Token */
  reasoningTokens?: number;
  /** 会话累计输入Token */
  conversationInputTokens?: number;
  /** 会话累计输出Token */
  conversationOutputTokens?: number;
  /** 会话累计总Token */
  conversationTotalTokens?: number;
  /** 会话累计缓存读取Token */
  conversationCacheReadTokens?: number;
  /** 会话累计缓存写入Token */
  conversationCacheWriteTokens?: number;
  /** 会话累计推理Token */
  conversationReasoningTokens?: number;
  /** 上下文窗口长度 */
  contextLength?: number;
  /** 上下文占用比例 */
  contextUsagePercent?: number;
  /** 用量状态 */
  usageStatus?: string;
  turnCreditUsage?: AgentCreditUsageVO;
  conversationCreditUsage?: AgentCreditUsageVO;
  /** 积分统计状态 */
  creditUsageStatus?: string;
  /** Responses原始usage JSON */
  rawStreamResponseUsageJson?: string;
  /** Dashboard报告JSON */
  dashboardReportJson?: string;
  /** 错误信息 */
  errorMessage?: string;
  /** 会话内顺序 */
  messageOrder?: number;
  /** 创建时间 */
  createTime?: string;
}
