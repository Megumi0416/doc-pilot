import type { UserMenuOverviewVOItem } from './userMenuOverviewVOItem';

/**
 * 菜单分组（顶级菜单/目录）
 */
export interface UserMenuOverviewVOGroup {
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
  /** 是否有权限 */
  granted?: boolean;
  /** 来源：SUPER_USER/ROLE/NONE */
  source?: string;
  /** 授予该菜单的角色名列表 */
  sourceRoles?: string[];
  /** 子菜单列表 */
  children?: UserMenuOverviewVOItem[];
  /** 已授权子菜单数 */
  grantedCount?: number;
  /** 总子菜单数 */
  totalCount?: number;
}
