
/**
 * 权限汇总
 */
export interface Summary {
  /** 总权限数 */
  totalPermissions?: number;
  /** 已分配数 */
  assignedCount?: number;
  /** GRANT数量 */
  grantCount?: number;
  /** DENY数量 */
  denyCount?: number;
}
