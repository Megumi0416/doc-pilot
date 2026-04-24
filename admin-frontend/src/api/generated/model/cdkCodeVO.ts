
/**
 * CDK列表项
 */
export interface CdkCodeVO {
  /** CDK ID */
  id?: number;
  /** 遮掩后的CDK码 */
  code?: string;
  /** 积分额度 */
  credits?: number;
  /** 状态 */
  status?: string;
  /** 批次号 */
  batchNo?: string;
  /** 使用者用户ID */
  usedBy?: number;
  /** 使用者用户名 */
  usedUsername?: string;
  /** 使用时间 */
  usedTime?: string;
  /** 创建者管理员ID */
  createdBy?: number;
  /** 创建者用户名 */
  createdByName?: string;
  /** 备注 */
  remark?: string;
  /** 创建时间 */
  createTime?: string;
}
