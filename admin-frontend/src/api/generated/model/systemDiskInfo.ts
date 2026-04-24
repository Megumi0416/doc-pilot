
/**
 * 磁盘信息
 */
export interface SystemDiskInfo {
  /** 盘符/挂载点 */
  mount?: string;
  /** 文件系统类型 */
  fsType?: string;
  /** 总空间(字节) */
  total?: number;
  /** 已用空间(字节) */
  used?: number;
  /** 可用空间(字节) */
  available?: number;
  /** 使用率(%) */
  usageRate?: number;
}
