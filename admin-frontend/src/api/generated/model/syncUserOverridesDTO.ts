import type { Item } from './item';

/**
 * 同步用户权限覆盖DTO
 */
export interface SyncUserOverridesDTO {
  /** 覆盖列表 */
  overrides: Item[];
}
