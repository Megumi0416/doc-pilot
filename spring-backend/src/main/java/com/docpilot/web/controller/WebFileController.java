package com.docpilot.web.controller;

import com.docpilot.common.R;
import com.docpilot.web.model.vo.WebFileUploadVO;
import com.docpilot.web.service.WebFileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/files")
@RequiredArgsConstructor
@Tag(name = "web-files", description = "前台文件上传接口")
public class WebFileController {

    private final WebFileService webFileService;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(operationId = "uploadWebFile", summary = "前台通用文件上传", description = "上传业务端私有文件（≤50MB），返回短期访问 URL")
    public R<WebFileUploadVO> uploadFile(
        @Parameter(description = "文件") @RequestParam("file") MultipartFile file,
        @Parameter(description = "分类，默认 general") @RequestParam(value = "category", required = false) String category
    ) {
        return R.ok(webFileService.uploadFile(file, category));
    }

    @PostMapping(value = "/upload/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(operationId = "uploadWebAvatar", summary = "前台头像上传", description = "上传业务端头像图片（≤2MB，仅 jpg/png/gif/webp），返回长期访问 URL")
    public R<WebFileUploadVO> uploadAvatar(@Parameter(description = "头像文件") @RequestParam("file") MultipartFile file) {
        return R.ok(webFileService.uploadAvatar(file));
    }
}
