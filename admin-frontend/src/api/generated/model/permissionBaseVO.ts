
/**
 * 权限基础信息
 */
export interface PermissionBaseVO {
  /** 权限ID */
  id?: number;
  /** 权限名称 */
  name?: string;
  /** 权限编码 */
  code?: string;
  /** 接口路径 */
  path?: string;
  /** HTTP方法 */
  method?: string;
  /** 是否组权限 */
  isGroup?: boolean;
  /** 分组标识 */
  groupKey?: string;
  /** 分组名称 */
  groupName?: string;
  /** 权限描述 */
  description?: string;
  /** 状态 */
  status?: number;
  /** 排序 */
  sort?: number;
}
