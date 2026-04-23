package com.docpilot.admin.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.util.List;

@Schema(description = "前台用户详情VO")
@Data
@EqualsAndHashCode(callSuper = true)
public class FrontUserDetailVO extends FrontUserVO {

    @Schema(description = "第三方绑定明细")
    private List<FrontUserOAuthBindingVO> oauthBindings;
}
