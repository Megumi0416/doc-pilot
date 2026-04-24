
/**
 * 子菜单项
 */
export interface UserMenuOverviewVOItem {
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
  /** 来源：SUPER_USER/ROLE/DIRECTORY/NONE */
  source?: string;
  /** 授予该菜单的角色名列表 */
  sourceRoles?: string[];
  /** 是否被目录覆盖 */
  coveredByDirectory?: boolean;
}
