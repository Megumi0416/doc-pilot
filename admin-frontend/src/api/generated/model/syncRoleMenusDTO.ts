
/**
 * 同步角色菜单请求
 */
export interface SyncRoleMenusDTO {
  /** 角色ID */
  roleId: number;
  /** 选中的菜单ID列表 */
  menuIds: number[];
}
