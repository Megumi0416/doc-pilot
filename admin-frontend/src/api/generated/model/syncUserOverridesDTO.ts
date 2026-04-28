import type { Item } from './item';

/**
 * 同步用户权限覆盖DTO
 */
export interface SyncUserOverridesDTO {
  /** 用户ID */
  userId: number;
  /** 覆盖列表 */
  overrides: Item[];
}
