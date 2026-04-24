import type { SortMenuDTOItem } from './sortMenuDTOItem';

/**
 * 菜单排序请求
 */
export interface SortMenuDTO {
  /** 排序项列表 */
  items: SortMenuDTOItem[];
}
