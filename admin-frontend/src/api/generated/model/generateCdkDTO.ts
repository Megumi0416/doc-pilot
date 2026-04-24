
/**
 * 批量生成CDK请求
 */
export interface GenerateCdkDTO {
  /**
     * 每张CDK的积分额度
     * @minimum 1
     */
  credits: number;
  /**
     * 生成数量
     * @minimum 1
     * @maximum 500
     */
  count: number;
  /** 备注 */
  remark?: string;
}
