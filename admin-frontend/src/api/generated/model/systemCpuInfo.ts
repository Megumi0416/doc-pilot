
/**
 * CPU信息
 */
export interface SystemCpuInfo {
  /** 核心数 */
  coreCount?: number;
  /** 系统使用率(%) */
  systemUsage?: number;
  /** 用户使用率(%) */
  userUsage?: number;
  /** 空闲率(%) */
  idle?: number;
}
