package com.docpilot.infra.storage;

import lombok.Builder;
import lombok.Data;

import java.io.InputStream;

/**
 * 对象存储上传指令，调用方负责提供已完成业务校验的文件流与目录。
 */
@Data
@Builder
public class StorageUploadCommand {

    private InputStream inputStream;

    private String originalFilename;

    private String contentType;

    private long size;

    private String directory;

    private String objectNamePrefix;
}
