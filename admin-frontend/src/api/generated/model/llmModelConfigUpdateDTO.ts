
/**
 * 更新模型配置请求
 */
export interface LlmModelConfigUpdateDTO {
  /** 配置ID */
  id: number;
  /** 提供商标识 */
  provider: string;
  /** 展示名称 */
  displayName: string;
  /** 实际模型名称 */
  modelName: string;
  /** API基础地址 */
  baseUrl: string;
  /** 模型 API Key，留空表示不修改 */
  apiKey?: string;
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
