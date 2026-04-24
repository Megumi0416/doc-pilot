
/**
 * OAuth 登录请求
 */
export interface OAuthLoginDTO {
  /** OAuth 提供商 */
  provider: string;
  /** Supabase 签发的 access_token */
  supabaseAccessToken: string;
}
