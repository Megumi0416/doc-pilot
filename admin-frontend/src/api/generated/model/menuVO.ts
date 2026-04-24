
/**
 * 菜单树形视图
 */
export interface MenuVO {
  /** 菜单ID */
  id?: number;
  /** 菜单名称 */
  name?: string;
  /** 路由路径 */
  path?: string;
  /** 菜单图标 */
  icon?: string;
  /** 前端组件路径 */
  component?: string;
  /** 父级ID */
  parentId?: number;
  /** 菜单类型（directory-目录 menu-菜单 button-按钮） */
  type?: string;
  /** 排序 */
  sort?: number;
  /** 子菜单列表 */
  children?: MenuVO[];
}
