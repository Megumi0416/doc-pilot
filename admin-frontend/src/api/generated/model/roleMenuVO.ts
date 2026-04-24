import type { RoleMenuVOGroup } from './roleMenuVOGroup';
import type { RoleMenuVOSummary } from './roleMenuVOSummary';

/**
 * 角色菜单分配视图
 */
export interface RoleMenuVO {
  /** 角色ID */
  roleId?: number;
  /** 角色名称 */
  roleName?: string;
  /** 菜单分组列表 */
  groups?: RoleMenuVOGroup[];
  summary?: RoleMenuVOSummary;
}
