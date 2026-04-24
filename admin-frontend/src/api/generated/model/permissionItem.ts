
/**
 * 权限项
 */
export interface PermissionItem {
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
  /** 是否已分配给此角色 */
  assigned?: boolean;
  /** 效果: GRANT/DENY/null */
  effect?: string;
  /** 是否被组权限覆盖（组已GRANT时为true） */
  coveredByGroup?: boolean;
}
