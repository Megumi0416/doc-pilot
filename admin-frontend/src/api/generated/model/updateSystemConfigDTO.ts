import type { UpdateSystemConfigEntry } from './updateSystemConfigEntry';

/**
 * 批量更新系统配置
 */
export interface UpdateSystemConfigDTO {
  /** 配置项列表 */
  configs: UpdateSystemConfigEntry[];
}
