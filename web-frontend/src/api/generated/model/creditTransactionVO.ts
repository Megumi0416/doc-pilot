
/**
 * 积分流水记录
 */
export interface CreditTransactionVO {
  /** 流水ID */
  id?: number;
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
  /** 创建时间 */
  createTime?: string;
}
