
/**
 * 子菜单项
 */
export interface RoleMenuVOItem {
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
  /** 是否被目录覆盖 */
  coveredByDirectory?: boolean;
}
