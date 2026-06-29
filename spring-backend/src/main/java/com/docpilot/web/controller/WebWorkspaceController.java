package com.docpilot.web.controller;

import com.docpilot.common.R;
import com.docpilot.web.model.vo.workspace.WorkspaceFileUploadVO;
import com.docpilot.web.model.vo.workspace.WorkspaceFileVO;
import com.docpilot.web.service.WorkspaceFileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/agent/files")
@RequiredArgsConstructor
@Tag(name = "web-workspace-files", description = "工作区文件传输接口")
public class WebWorkspaceController {

    private final WorkspaceFileService workspaceFileService;

    @GetMapping
    @Operation(operationId = "listWorkspaceFiles", summary = "查询 Agent 工作区文件")
    public R<List<WorkspaceFileVO>> list(
        @RequestParam("conversationId") String conversationId
    ) {
        return R.ok(workspaceFileService.listFiles(conversationId));
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(operationId = "uploadWorkspaceFile", summary = "上传文件到 Agent 工作区")
    public R<WorkspaceFileUploadVO> upload(
        @RequestParam("conversationId") String conversationId,
        @RequestParam("file") MultipartFile file
    ) {
        return R.ok(workspaceFileService.uploadFile(conversationId, file));
    }

    @GetMapping("/download")
    @Operation(operationId = "downloadWorkspaceFile", summary = "从 Agent 工作区下载文件")
    public ResponseEntity<InputStreamResource> download(
        @RequestParam("conversationId") String conversationId,
        @RequestParam("filename") String filename
    ) {
        return workspaceFileService.downloadFile(conversationId, filename);
    }
}
