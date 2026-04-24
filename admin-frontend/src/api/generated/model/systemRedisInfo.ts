
/**
 * Redis信息
 */
export interface SystemRedisInfo {
  /** Redis版本 */
  version?: string;
  /** 已用内存 */
  usedMemory?: string;
  /** 连接数 */
  connectedClients?: string;
  /** 运行天数 */
  uptimeDays?: string;
  /** Key数量 */
  keyCount?: string;
}
