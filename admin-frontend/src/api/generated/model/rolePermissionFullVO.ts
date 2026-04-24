import type { GroupSection } from './groupSection';
import type { Summary } from './summary';

/**
 * 角色权限完整视图
 */
export interface RolePermissionFullVO {
  /** 角色ID */
  roleId?: number;
  /** 角色名称 */
  roleName?: string;
  /** 角色编码 */
  roleCode?: string;
  /** 按组分类的权限列表 */
  groups?: GroupSection[];
  summary?: Summary;
}
