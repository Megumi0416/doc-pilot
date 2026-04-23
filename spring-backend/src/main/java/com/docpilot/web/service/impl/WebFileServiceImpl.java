package com.docpilot.web.service.impl;

import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.infra.storage.StorageObject;
import com.docpilot.infra.storage.StorageService;
import com.docpilot.infra.storage.StorageUploadCommand;
import com.docpilot.web.model.vo.WebFileUploadVO;
import com.docpilot.web.security.WebSecurityUtils;
import com.docpilot.web.service.WebFileService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class WebFileServiceImpl implements WebFileService {

    private static final long MAX_FILE_SIZE = 50 * 1024 * 1024;
    private static final long MAX_AVATAR_SIZE = 2 * 1024 * 1024;
    private static final Set<String> AVATAR_TYPES = Set.of(
        "image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"
    );

    private final StorageService storageService;

    @Override
    public WebFileUploadVO uploadFile(MultipartFile file, String category) {
        validateRequiredFile(file);
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件大小不能超过50MB");
        }

        Long userId = requireCurrentUserId();
        String safeCategory = sanitizeCategory(category);
        return upload(file, "web/users/" + userId + "/" + safeCategory, safeCategory);
    }

    @Override
    public WebFileUploadVO uploadAvatar(MultipartFile file) {
        validateRequiredFile(file);
        if (file.getSize() > MAX_AVATAR_SIZE) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "头像大小不能超过2MB");
        }
        String contentType = normalizeContentType(file.getContentType());
        if (!AVATAR_TYPES.contains(contentType)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "头像仅支持 jpg/png/gif/webp 格式");
        }

        Long userId = requireCurrentUserId();
        return upload(file, "web/avatars/" + userId, "avatar");
    }

    private WebFileUploadVO upload(MultipartFile file, String directory, String objectNamePrefix) {
        try (InputStream inputStream = file.getInputStream()) {
            StorageObject storageObject = storageService.upload(
                StorageUploadCommand.builder()
                    .inputStream(inputStream)
                    .originalFilename(file.getOriginalFilename())
                    .contentType(file.getContentType())
                    .size(file.getSize())
                    .directory(directory)
                    .objectNamePrefix(objectNamePrefix)
                    .build()
            );
            return toVO(storageObject);
        } catch (IOException e) {
            throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "读取上传文件失败");
        }
    }

    private void validateRequiredFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "文件不能为空");
        }
    }

    private Long requireCurrentUserId() {
        Long userId = WebSecurityUtils.getCurrentUserId();
        if (userId == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "请先登录");
        }
        return userId;
    }

    private String sanitizeCategory(String category) {
        if (category == null || category.isBlank()) {
            return "general";
        }
        String sanitized = category.trim().toLowerCase().replaceAll("[^a-z0-9_-]", "-").replaceAll("-+", "-");
        sanitized = sanitized.replaceAll("^-+", "").replaceAll("-+$", "");
        return sanitized.isBlank() ? "general" : sanitized;
    }

    private String normalizeContentType(String contentType) {
        return contentType == null ? "" : contentType.toLowerCase();
    }

    private WebFileUploadVO toVO(StorageObject storageObject) {
        WebFileUploadVO vo = new WebFileUploadVO();
        vo.setUrl(storageObject.getAccessUrl());
        vo.setObjectName(storageObject.getObjectName());
        vo.setFileName(storageObject.getOriginalFilename());
        vo.setSize(storageObject.getSize());
        vo.setContentType(storageObject.getContentType());
        return vo;
    }
}
