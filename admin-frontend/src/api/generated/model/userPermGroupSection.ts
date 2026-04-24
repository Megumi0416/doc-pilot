import type { PermissionRow } from './permissionRow';

/**
 * 用户权限分组
 */
export interface UserPermGroupSection {
  /** 分组标识 */
  groupKey?: string;
  /** 分组名称 */
  groupName?: string;
  /** 该组下的权限行 */
  children?: PermissionRow[];
}
