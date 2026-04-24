
/**
 * 前台用户第三方绑定VO
 */
export interface FrontUserOAuthBindingVO {
  /** 绑定ID */
  id?: number;
  /** 用户ID */
  userId?: number;
  /** OAuth提供商 */
  provider?: string;
  /** 第三方平台用户唯一标识 */
  providerUid?: string;
  /** OAuth返回邮箱 */
  email?: string;
  /** OAuth返回昵称 */
  nickname?: string;
  /** OAuth返回头像 */
  avatarUrl?: string;
  /** 绑定时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}
