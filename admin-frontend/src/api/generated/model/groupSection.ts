import type { PermissionItem } from './permissionItem';

/**
 * 权限分组
 */
export interface GroupSection {
  /** 分组标识 */
  groupKey?: string;
  /** 分组名称 */
  groupName?: string;
  groupPermission?: PermissionItem;
  /** 该组下的所有子权限 */
  children?: PermissionItem[];
  /** 已分配数量 */
  assignedCount?: number;
  /** 总数量 */
  totalCount?: number;
}
