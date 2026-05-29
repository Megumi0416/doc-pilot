package com.docpilot.web.service;

import com.docpilot.web.model.vo.workspace.WorkspaceFileUploadVO;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

public interface WorkspaceFileService {

    WorkspaceFileUploadVO uploadFile(Long agentInstanceId, MultipartFile file, String targetPath, boolean overwrite);

    ResponseEntity<InputStreamResource> downloadFile(Long agentInstanceId, String path, String fileName);
}
