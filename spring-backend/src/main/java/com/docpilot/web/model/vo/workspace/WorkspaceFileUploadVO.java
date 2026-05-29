package com.docpilot.web.model.vo.workspace;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "工作区文件上传响应")
public class WorkspaceFileUploadVO {

    @Schema(description = "文件名")
    private String filename;

    @Schema(description = "服务器端绝对路径")
    private String path;

    @Schema(description = "文件大小（字节）")
    private Long size;
}
