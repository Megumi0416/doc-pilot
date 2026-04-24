import type { SystemConfigItemVO } from './systemConfigItemVO';

/**
 * 系统配置分组
 */
export interface SystemConfigGroupVO {
  /** 分组名 */
  groupName?: string;
  /** 配置项列表 */
  items?: SystemConfigItemVO[];
}
