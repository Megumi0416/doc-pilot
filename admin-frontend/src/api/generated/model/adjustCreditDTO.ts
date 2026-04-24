
/**
 * 管理员调整积分请求
 */
export interface AdjustCreditDTO {
  /** 目标用户ID */
  userId: number;
  /** 调整数量（正数增加，负数扣减） */
  amount: number;
  /** 调整原因 */
  reason: string;
}
