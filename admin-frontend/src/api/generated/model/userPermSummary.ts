
/**
 * 用户权限汇总
 */
export interface UserPermSummary {
  /** 总权限数 */
  totalPermissions?: number;
  /** 已授权数 */
  grantedCount?: number;
  /** 已拒绝数 */
  deniedCount?: number;
  /** 未分配数 */
  unassignedCount?: number;
  /** 覆盖数 */
  overrideCount?: number;
}
