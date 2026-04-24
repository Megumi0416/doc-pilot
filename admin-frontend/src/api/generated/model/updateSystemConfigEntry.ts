
/**
 * 单条配置更新项
 */
export interface UpdateSystemConfigEntry {
  /** 配置键 */
  configKey: string;
  /** 配置值 */
  configValue?: string;
}
