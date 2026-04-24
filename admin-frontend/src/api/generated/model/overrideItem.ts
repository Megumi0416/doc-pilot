
/**
 * 覆盖记录
 */
export interface OverrideItem {
  /** 覆盖记录ID */
  overrideId?: number;
  /** 权限ID */
  permissionId?: number;
  /** 权限名称 */
  permissionName?: string;
  /** 接口路径 */
  path?: string;
  /** HTTP方法 */
  method?: string;
  /** 效果: GRANT/DENY */
  effect?: string;
  /** 创建时间 */
  createTime?: string;
}
