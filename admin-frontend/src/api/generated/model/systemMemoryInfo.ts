
/**
 * 内存信息
 */
export interface SystemMemoryInfo {
  /** 总内存(字节) */
  total?: number;
  /** 已用内存(字节) */
  used?: number;
  /** 可用内存(字节) */
  available?: number;
  /** 使用率(%) */
  usageRate?: number;
}
