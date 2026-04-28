
/**
 * 模型连接配置
 */
export interface LlmModelConnectionDTO {
  /** API基础地址 */
  baseUrl: string;
  /** 模型 API Key，不会落库 */
  apiKey?: string;
  /** 协议类型 */
  protocolType: string;
}
