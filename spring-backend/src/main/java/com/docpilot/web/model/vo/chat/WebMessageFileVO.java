package com.docpilot.web.model.vo.chat;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "Web端消息文件下载块")
public class WebMessageFileVO {

    @Schema(description = "当前会话工作区相对路径")
    private String filename;

    @Schema(description = "展示文件名")
    private String displayName;
}
