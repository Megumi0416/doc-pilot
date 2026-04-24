
/**
 * 仪表盘概览统计
 */
export interface StatOverviewVO {
  /** 用户总数 */
  totalUsers?: number;
  /** 活跃用户数（status=1） */
  activeUsers?: number;
  /** 角色总数 */
  totalRoles?: number;
  /** 今日登录成功数 */
  todayLoginSuccess?: number;
  /** 今日登录失败数 */
  todayLoginFailed?: number;
  /** 当前在线用户数 */
  onlineUsers?: number;
  /** 今日错误数 */
  todayErrors?: number;
  /** 已发布公告数 */
  publishedNotices?: number;
}
