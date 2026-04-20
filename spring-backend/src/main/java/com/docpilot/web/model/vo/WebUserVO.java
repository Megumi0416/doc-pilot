package com.docpilot.web.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "前台当前用户信息")
public class WebUserVO {

    @Schema(description = "用户ID", example = "1")
    private Long id;

    @Schema(description = "用户名", example = "alice")
    private String username;

    @Schema(description = "昵称", example = "Alice")
    private String nickname;

    @Schema(description = "邮箱", example = "alice@example.com")
    private String email;

    @Schema(description = "手机号", example = "13800000000")
    private String phone;

    @Schema(description = "头像", example = "https://example.com/avatar.png")
    private String avatar;
}
