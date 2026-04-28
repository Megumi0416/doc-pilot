
/**
 * 更新前台用户状态DTO
 */
export interface UpdateFrontUserStatusDTO {
  /** 用户ID */
  id: number;
  /** 状态（1-正常 0-禁用） */
  status: number;
}
