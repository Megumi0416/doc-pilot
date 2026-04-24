import type { OverrideItem } from './overrideItem';
import type { RoleBaseVO } from './roleBaseVO';
import type { UserPermGroupSection } from './userPermGroupSection';
import type { UserPermSummary } from './userPermSummary';

/**
 * 用户权限总览
 */
export interface UserPermissionOverviewVO {
  /** 用户ID */
  userId?: number;
  /** 用户名 */
  username?: string;
  /** 用户拥有的角色 */
  roles?: RoleBaseVO[];
  /** 按组分类的全部权限 */
  groups?: UserPermGroupSection[];
  /** 当前用户的所有覆盖记录 */
  overrides?: OverrideItem[];
  summary?: UserPermSummary;
  superuser?: boolean;
}
