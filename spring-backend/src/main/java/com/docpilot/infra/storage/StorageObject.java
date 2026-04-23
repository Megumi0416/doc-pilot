package com.docpilot.infra.storage;

import lombok.Builder;
import lombok.Data;

/**
 * 对象存储上传后的基础元信息，不包含 admin/web 业务归属。
 */
@Data
@Builder
public class StorageObject {

    private String bucketName;

    private String objectName;

    private String storageUrl;

    private String accessUrl;

    private String originalFilename;

    private Long size;

    private String contentType;
}
