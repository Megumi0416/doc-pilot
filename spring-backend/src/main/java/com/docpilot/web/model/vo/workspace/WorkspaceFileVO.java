package com.docpilot.web.model.vo.workspace;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Schema(description = "工作区文件记录")
public class WorkspaceFileVO {

    @Schema(description = "文件记录ID")
    private Long id;

    @Schema(description = "文件角色：UPLOAD 用户上传，OUTPUT Agent生成")
    private String fileRole;

    @Schema(description = "展示文件名")
    private String displayName;

    @Schema(description = "当前会话工作区相对路径")
    private String relativePath;

    @Schema(description = "MIME类型")
    private String mimeType;

    @Schema(description = "文件大小（字节）")
    private Long size;

    @Schema(description = "来源消息ID")
    private Long sourceMessageId;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
