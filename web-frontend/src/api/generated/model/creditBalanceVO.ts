
/**
 * 积分余额
 */
export interface CreditBalanceVO {
  /** 当前可用积分 */
  balance?: number;
  /** 累计获得积分 */
  totalEarned?: number;
  /** 累计消费积分 */
  totalSpent?: number;
}
