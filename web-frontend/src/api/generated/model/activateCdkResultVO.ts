
/**
 * CDK激活结果
 */
export interface ActivateCdkResultVO {
  /** 本次充值积分 */
  creditedAmount?: number;
  /** 当前可用积分 */
  balance?: number;
  /** 累计获得积分 */
  totalEarned?: number;
  /** 累计消费积分 */
  totalSpent?: number;
}
