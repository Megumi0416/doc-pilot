package com.docpilot.infra.storage.minio;

import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.infra.storage.StorageObject;
import com.docpilot.infra.storage.StorageService;
import com.docpilot.infra.storage.StorageUploadCommand;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class MinioStorageService implements StorageService {

    private static final Set<String> PUBLIC_PREFIXES = Set.of(
        "avatars/",
        "config/",
        "web/avatars/"
    );

    private final MinioClient minioClient;
    private final MinioObjectPathHelper minioObjectPathHelper;
    private final MinioObjectUrlService minioObjectUrlService;

    @Value("${minio.bucket-name}")
    private String bucketName;

    @Override
    public StorageObject upload(StorageUploadCommand command) {
        String directory = normalizeDirectory(command.getDirectory());
        String objectName = buildObjectName(directory, command.getObjectNamePrefix(), command.getOriginalFilename());

        try {
            minioClient.putObject(
                PutObjectArgs.builder()
                    .bucket(bucketName)
                    .object(objectName)
                    .stream(command.getInputStream(), command.getSize(), -1)
                    .contentType(command.getContentType())
                    .build()
            );
        } catch (Exception e) {
            log.error("MinIO 文件上传失败: object={}", objectName, e);
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "文件上传失败");
        }

        String storageUrl = minioObjectPathHelper.buildObjectUrl(bucketName, objectName);
        return StorageObject.builder()
            .bucketName(bucketName)
            .objectName(objectName)
            .storageUrl(storageUrl)
            .accessUrl(isPublicPath(objectName) ? storageUrl : minioObjectUrlService.getPresignedUrl(bucketName, objectName))
            .originalFilename(command.getOriginalFilename())
            .size(command.getSize())
            .contentType(command.getContentType())
            .build();
    }

    @Override
    public void remove(String objectName) {
        if (objectName == null || objectName.isBlank()) {
            return;
        }
        try {
            minioClient.removeObject(
                RemoveObjectArgs.builder()
                    .bucket(bucketName)
                    .object(objectName)
                    .build()
            );
        } catch (Exception e) {
            log.error("MinIO 删除文件失败: object={}", objectName, e);
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "文件删除失败");
        }
    }

    @Override
    public String getAccessUrl(String objectName) {
        if (objectName == null || objectName.isBlank()) {
            return null;
        }
        if (isPublicPath(objectName)) {
            return minioObjectPathHelper.buildObjectUrl(bucketName, objectName);
        }
        return minioObjectUrlService.getPresignedUrl(bucketName, objectName);
    }

    private String buildObjectName(String directory, String objectNamePrefix, String originalFilename) {
        String extension = extractExtension(originalFilename);
        String datePath = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String prefix = sanitizePathSegment(objectNamePrefix, "file");
        return directory + "/" + datePath + "/" + prefix + "-" + UUID.randomUUID() + extension;
    }

    private String extractExtension(String originalFilename) {
        if (originalFilename == null || originalFilename.isBlank()) {
            return "";
        }
        int dotIndex = originalFilename.lastIndexOf('.');
        if (dotIndex < 0 || dotIndex == originalFilename.length() - 1) {
            return "";
        }
        return originalFilename.substring(dotIndex).toLowerCase();
    }

    private String normalizeDirectory(String directory) {
        String normalized = directory == null ? "" : directory.replace('\\', '/').replaceAll("^/+", "").replaceAll("/+$", "");
        if (normalized.isBlank()) {
            return "general";
        }
        String[] parts = normalized.split("/");
        StringBuilder builder = new StringBuilder();
        for (String part : parts) {
            if (part.isBlank()) {
                continue;
            }
            if (!builder.isEmpty()) {
                builder.append('/');
            }
            builder.append(sanitizePathSegment(part, "general"));
        }
        return builder.isEmpty() ? "general" : builder.toString();
    }

    private String sanitizePathSegment(String value, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        String sanitized = value.toLowerCase().replaceAll("[^a-z0-9_-]", "-").replaceAll("-+", "-");
        sanitized = sanitized.replaceAll("^-+", "").replaceAll("-+$", "");
        return sanitized.isBlank() ? fallback : sanitized;
    }

    private boolean isPublicPath(String objectName) {
        return objectName != null && PUBLIC_PREFIXES.stream().anyMatch(objectName::startsWith);
    }
}
