
/**
 * 更新模型配置启用状态请求
 */
export interface LlmModelConfigUpdateEnabledDTO {
  /** 配置ID */
  id: number;
  /** 是否启用 */
  enabled: boolean;
}
