import type { GrantedAuthority } from './grantedAuthority';

/**
 * 响应数据
 */
export interface AdminUserDetails {
  id?: number;
  username?: string;
  password?: string;
  nickname?: string;
  isSuperuser?: number;
  authorities?: GrantedAuthority[];
  enabled?: boolean;
  accountNonLocked?: boolean;
  credentialsNonExpired?: boolean;
  accountNonExpired?: boolean;
}
