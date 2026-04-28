
/**
 * 更新通知公告
 */
export interface UpdateNoticeDTO {
  /** 公告ID */
  id: number;
  /** 公告标题 */
  title?: string;
  /** 公告内容 */
  content?: string;
  /** 公告类型（notice-公告 announcement-通告） */
  type?: string;
}
