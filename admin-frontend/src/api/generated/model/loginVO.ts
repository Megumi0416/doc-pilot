import type { MenuVO } from './menuVO';
import type { UserVO } from './userVO';

/**
 * 登录响应
 */
export interface LoginVO {
  /** Access Token */
  accessToken?: string;
  /** Refresh Token */
  refreshToken?: string;
  /** Token类型 */
  tokenType?: string;
  /** Access Token剩余有效期（秒） */
  expiresIn?: number;
  user?: UserVO;
  /** 用户可见菜单树 */
  menus?: MenuVO[];
}
