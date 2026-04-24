
/**
 * 积分流水（管理端）
 */
export interface CreditTransactionAdminVO {
  /** 流水ID */
  id?: number;
  /** 用户ID */
  userId?: number;
  /** 用户名 */
  username?: string;
  /** 用户昵称 */
  nickname?: string;
  /** 变动类型 */
  type?: string;
  /** 变动数量 */
  amount?: number;
  /** 变动前余额 */
  balanceBefore?: number;
  /** 变动后余额 */
  balanceAfter?: number;
  /** 来源渠道 */
  source?: string;
  /** 关联单号 */
  referenceId?: string;
  /** 描述 */
  description?: string;
  /** 操作人ID */
  operatorId?: number;
  /** 操作人用户名 */
  operatorName?: string;
  /** 创建时间 */
  createTime?: string;
}
