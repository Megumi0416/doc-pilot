import type { Item } from './item';

/**
 * 同步角色权限DTO
 */
export interface SyncRolePermissionsDTO {
  /** 角色ID */
  roleId: number;
  /** 权限列表 */
  permissions: Item[];
}
