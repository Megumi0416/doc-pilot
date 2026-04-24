
/**
 * 角色基础信息
 */
export interface RoleBaseVO {
  /** 角色ID */
  id?: number;
  /** 角色名称 */
  name?: string;
  /** 角色编码 */
  code?: string;
  /** 角色描述 */
  description?: string;
  /** 状态 */
  status?: number;
  /** 排序 */
  sort?: number;
}
