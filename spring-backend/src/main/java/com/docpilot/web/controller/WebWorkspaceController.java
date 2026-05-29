package com.docpilot.web.controller;

import com.docpilot.common.R;
import com.docpilot.web.model.vo.workspace.WorkspaceFileUploadVO;
import com.docpilot.web.service.WorkspaceFileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/workspace/files")
@RequiredArgsConstructor
@Tag(name = "web-workspace-files", description = "工作区文件传输接口")
public class WebWorkspaceController {

    private final WorkspaceFileService workspaceFileService;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(operationId = "uploadWorkspaceFile", summary = "上传文件到 Agent 工作区")
    public R<WorkspaceFileUploadVO> upload(
        @RequestParam("agentInstanceId") Long agentInstanceId,
        @RequestParam("file") MultipartFile file,
        @RequestParam(value = "target_path", required = false, defaultValue = "") String targetPath,
        @RequestParam(value = "overwrite", required = false, defaultValue = "false") Boolean overwrite
    ) {
        return R.ok(workspaceFileService.uploadFile(agentInstanceId, file, targetPath, overwrite));
    }

    @GetMapping("/download")
    @Operation(operationId = "downloadWorkspaceFile", summary = "从 Agent 工作区下载文件")
    public ResponseEntity<InputStreamResource> download(
        @RequestParam("agentInstanceId") Long agentInstanceId,
        @RequestParam(value = "path", required = false, defaultValue = "") String path,
        @RequestParam("file_name") String fileName
    ) {
        return workspaceFileService.downloadFile(agentInstanceId, path, fileName);
    }
}
