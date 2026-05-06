
/**
 * Agent Dashboard环境变量
 */
export interface AgentDashboardEnvVarVO {
  /** 变量名 */
  key?: string;
  /** 是否已设置 */
  isSet?: boolean;
  /** 脱敏值 */
  redactedValue?: string;
  /** 描述 */
  description?: string;
  /** 获取地址 */
  url?: string;
  /** 分类 */
  category?: string;
  /** 是否密码 */
  isPassword?: boolean;
  /** 是否高级项 */
  advanced?: boolean;
}
