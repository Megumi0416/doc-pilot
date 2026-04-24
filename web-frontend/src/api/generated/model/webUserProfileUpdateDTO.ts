
/**
 * 修改当前用户基本信息请求参数
 */
export interface WebUserProfileUpdateDTO {
  /**
     * 昵称
     * @minLength 0
     * @maxLength 50
     */
  nickname?: string;
  /**
     * 邮箱
     * @minLength 0
     * @maxLength 100
     */
  email?: string;
  /**
     * 手机号
     * @minLength 0
     * @maxLength 20
     */
  phone?: string;
  /**
     * 头像地址
     * @minLength 0
     * @maxLength 255
     */
  avatar?: string;
}
