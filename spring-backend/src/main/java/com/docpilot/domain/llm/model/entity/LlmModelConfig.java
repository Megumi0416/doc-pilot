package com.docpilot.domain.llm.model.entity;

import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableName;
import com.docpilot.common.BaseEntity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.time.LocalDateTime;

@Schema(description = "大模型配置")
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("llm_model_config")
public class LlmModelConfig extends BaseEntity {

    @Schema(description = "提供商标识")
    private String provider;

    @Schema(description = "展示名称")
    private String displayName;

    @Schema(description = "实际模型名称")
    private String modelName;

    @Schema(description = "API基础地址")
    private String baseUrl;

    @Schema(description = "加密后的API Key")
    private String apiKeyCipher;

    @Schema(description = "API Key脱敏展示值")
    private String apiKeyMask;

    @Schema(description = "协议类型")
    private String protocolType;

    @Schema(description = "备注")
    private String remark;

    @Schema(description = "是否启用")
    private Boolean enabled;

    @Schema(description = "排序值")
    private Integer sortOrder;

    @Schema(description = "每1k输入token消耗积分")
    @TableField("input_points_per_1k_token")
    private Long inputPointsPer1kToken;

    @Schema(description = "每1k输出token消耗积分")
    @TableField("output_points_per_1k_token")
    private Long outputPointsPer1kToken;

    @Schema(description = "最近一次发现到的模型列表JSON缓存")
    private String lastModelsJson;

    @Schema(description = "最近一次发现模型时间")
    private LocalDateTime lastDiscoveredAt;
}
