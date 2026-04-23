package com.docpilot.web.model.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "前台文件上传响应")
public class WebFileUploadVO {

    @Schema(description = "文件访问 URL。公开文件为长期 URL，私有文件为短期访问 URL")
    private String url;

    @Schema(description = "对象存储路径")
    private String objectName;

    @Schema(description = "原始文件名")
    private String fileName;

    @Schema(description = "文件大小（字节）")
    private Long size;

    @Schema(description = "MIME 类型")
    private String contentType;
}
