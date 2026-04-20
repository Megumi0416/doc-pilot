package com.docpilot.infra.storage.minio;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * MinIO 对象访问路径拼装工具。
 */
@Component
public class MinioObjectPathHelper {

    private final String endpoint;

    public MinioObjectPathHelper(@Value("${minio.endpoint}") String endpoint) {
        this.endpoint = endpoint != null ? endpoint.replaceAll("/+$", "") : "";
    }

    public String buildObjectUrl(String bucketName, String objectName) {
        return endpoint + "/" + bucketName + "/" + objectName;
    }
}
