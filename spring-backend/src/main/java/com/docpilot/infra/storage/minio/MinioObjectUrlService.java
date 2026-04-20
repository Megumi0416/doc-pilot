package com.docpilot.infra.storage.minio;

import io.minio.GetPresignedObjectUrlArgs;
import io.minio.MinioClient;
import io.minio.http.Method;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * MinIO 对象 URL 服务，负责生成临时访问地址。
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MinioObjectUrlService {

    private static final int DEFAULT_EXPIRY_SECONDS = 300;

    private final MinioClient minioClient;

    public String getPresignedUrl(String bucketName, String objectName) {
        return getPresignedUrl(bucketName, objectName, DEFAULT_EXPIRY_SECONDS);
    }

    public String getPresignedUrl(String bucketName, String objectName, int expirySeconds) {
        try {
            return minioClient.getPresignedObjectUrl(
                GetPresignedObjectUrlArgs.builder()
                    .bucket(bucketName)
                    .object(objectName)
                    .method(Method.GET)
                    .expiry(expirySeconds)
                    .build()
            );
        } catch (Exception e) {
            log.error("生成 MinIO presigned URL 失败: bucket={}, object={}", bucketName, objectName, e);
            return null;
        }
    }
}
