import type { RoleBaseVO } from './roleBaseVO';
import type { UserMenuOverviewVOGroup } from './userMenuOverviewVOGroup';
import type { UserMenuOverviewVOSummary } from './userMenuOverviewVOSummary';

/**
 * 用户菜单总览
 */
export interface UserMenuOverviewVO {
  /** 用户ID */
  userId?: number;
  /** 用户名 */
  username?: string;
  /** 用户角色列表 */
  roles?: RoleBaseVO[];
  /** 菜单分组列表 */
  groups?: UserMenuOverviewVOGroup[];
  summary?: UserMenuOverviewVOSummary;
  superuser?: boolean;
}
