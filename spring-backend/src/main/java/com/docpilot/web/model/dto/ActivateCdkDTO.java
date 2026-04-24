package com.docpilot.web.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
@Schema(description = "CDK激活请求")
public class ActivateCdkDTO {

    @NotBlank
    @Schema(description = "CDK激活码", example = "DP-ABCD-EF23-GHKM")
    private String code;
}
