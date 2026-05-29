package com.docpilot.web.model.dto.workspace;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "工作区文件上传请求参数")
public class WorkspaceFileUploadDTO {

    @Schema(description = "目标相对路径（相对于 workspace 根目录）", example = "subdir/nested")
    private String targetPath;

    @Schema(description = "是否覆盖已存在的文件", example = "false")
    private Boolean overwrite = false;
}
