import type { WebUserVO } from './webUserVO';

/**
 * 前台登录响应
 */
export interface WebLoginVO {
  /** Access Token */
  accessToken?: string;
  /** Refresh Token */
  refreshToken?: string;
  /** Token类型 */
  tokenType?: string;
  /** Access Token剩余有效期（秒） */
  expiresIn?: number;
  user?: WebUserVO;
}
