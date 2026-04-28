
/**
 * 更新角色DTO
 */
export interface UpdateRoleDTO {
  /** 角色ID */
  id: number;
  /** 角色名称 */
  name?: string;
  /** 角色描述 */
  description?: string;
  /** 状态（1-正常 0-禁用） */
  status?: number;
  /** 排序 */
  sort?: number;
}
