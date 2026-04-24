import type { RoleMenuVOItem } from './roleMenuVOItem';

/**
 * 菜单分组（顶级菜单/目录）
 */
export interface RoleMenuVOGroup {
  /** 菜单ID */
  id?: number;
  /** 菜单名称 */
  name?: string;
  /** 路由路径 */
  path?: string;
  /** 图标 */
  icon?: string;
  /** 菜单类型 */
  type?: string;
  /** 是否已分配给角色 */
  assigned?: boolean;
  /** 子菜单列表 */
  children?: RoleMenuVOItem[];
  /** 已分配子菜单数 */
  assignedCount?: number;
  /** 总子菜单数 */
  totalCount?: number;
}
