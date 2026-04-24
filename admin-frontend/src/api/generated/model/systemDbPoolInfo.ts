
/**
 * 数据库连接池信息
 */
export interface SystemDbPoolInfo {
  /** 活跃连接数 */
  activeConnections?: number;
  /** 空闲连接数 */
  idleConnections?: number;
  /** 总连接数 */
  totalConnections?: number;
  /** 等待线程数 */
  threadsAwaitingConnection?: number;
}
