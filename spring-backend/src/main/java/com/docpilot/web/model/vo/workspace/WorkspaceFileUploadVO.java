package com.docpilot.web.model.vo.workspace;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "工作区文件上传响应")
public class WorkspaceFileUploadVO {

    @Schema(description = "文件记录ID")
    private Long id;

    @Schema(description = "展示文件名")
    private String displayName;

    @Schema(description = "当前会话工作区相对路径")
    private String relativePath;

    @Schema(description = "MIME类型")
    private String mimeType;

    @Schema(description = "文件大小（字节）")
    private Long size;
}
