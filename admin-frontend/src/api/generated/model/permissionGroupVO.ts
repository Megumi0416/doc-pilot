import type { PermissionBaseVO } from './permissionBaseVO';

/**
 * 权限分组信息
 */
export interface PermissionGroupVO {
  /** 分组标识 */
  groupKey?: string;
  /** 分组名称 */
  groupName?: string;
  groupPermission?: PermissionBaseVO;
  /** 子权限列表 */
  children?: PermissionBaseVO[];
  /** 子权限数量 */
  totalCount?: number;
}
