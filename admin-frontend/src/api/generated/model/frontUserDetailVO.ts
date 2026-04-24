import type { FrontUserOAuthBindingVO } from './frontUserOAuthBindingVO';

/**
 * 前台用户详情VO
 */
export interface FrontUserDetailVO {
  /** 用户ID */
  id?: number;
  /** 用户名 */
  username?: string;
  /** 昵称 */
  nickname?: string;
  /** 邮箱 */
  email?: string;
  /** 手机号 */
  phone?: string;
  /** 头像 */
  avatar?: string;
  /** 状态（1-正常 0-禁用） */
  status?: number;
  /** 第三方绑定提供商列表 */
  oauthProviders?: string[];
  /** 第三方绑定数量 */
  oauthBindingCount?: number;
  /** 用户积分余额 */
  creditBalance?: number;
  /** 最后登录时间 */
  lastLoginTime?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 第三方绑定明细 */
  oauthBindings?: FrontUserOAuthBindingVO[];
}
