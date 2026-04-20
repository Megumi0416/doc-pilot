package com.docpilot.web.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "前台验证码响应")
public class WebCaptchaVO {

    @Schema(description = "验证码Key")
    private String captchaKey;

    @Schema(description = "验证码图片Base64")
    private String captchaImage;

    @Schema(description = "验证码类型")
    private String type;
}
