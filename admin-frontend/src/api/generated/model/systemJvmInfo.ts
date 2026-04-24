
/**
 * JVM信息
 */
export interface SystemJvmInfo {
  /** 最大内存(字节) */
  maxMemory?: number;
  /** 已分配内存(字节) */
  totalMemory?: number;
  /** 已用内存(字节) */
  usedMemory?: number;
  /** 空闲内存(字节) */
  freeMemory?: number;
  /** 使用率(%) */
  usageRate?: number;
  /** Java版本 */
  javaVersion?: string;
  /** 运行时长 */
  uptime?: string;
}
