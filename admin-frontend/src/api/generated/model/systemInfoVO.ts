import type { SystemCpuInfo } from './systemCpuInfo';
import type { SystemDbPoolInfo } from './systemDbPoolInfo';
import type { SystemDiskInfo } from './systemDiskInfo';
import type { SystemJvmInfo } from './systemJvmInfo';
import type { SystemMemoryInfo } from './systemMemoryInfo';
import type { SystemRedisInfo } from './systemRedisInfo';
import type { SystemServerInfo } from './systemServerInfo';

/**
 * 系统监控信息
 */
export interface SystemInfoVO {
  cpu?: SystemCpuInfo;
  memory?: SystemMemoryInfo;
  jvm?: SystemJvmInfo;
  /** 磁盘信息 */
  disks?: SystemDiskInfo[];
  redis?: SystemRedisInfo;
  dbPool?: SystemDbPoolInfo;
  server?: SystemServerInfo;
}
