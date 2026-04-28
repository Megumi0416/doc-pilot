
/**
 * 创建模型配置请求
 */
export interface LlmModelConfigCreateDTO {
  /** 提供商标识 */
  provider: string;
  /** 展示名称 */
  displayName: string;
  /** 实际模型名称 */
  modelName: string;
  /** API基础地址 */
  baseUrl: string;
  /** 模型 API Key */
  apiKey: string;
  /** 协议类型 */
  protocolType: string;
  /** 备注 */
  remark?: string;
  /** 是否启用 */
  enabled?: boolean;
  /** 排序值 */
  sortOrder?: number;
  /** 每1k输入token消耗积分 */
  inputPointsPer1kToken?: number;
  /** 每1k输出token消耗积分 */
  outputPointsPer1kToken?: number;
}
