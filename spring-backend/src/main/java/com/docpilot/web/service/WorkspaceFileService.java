package com.docpilot.web.service;

import com.docpilot.web.model.vo.workspace.WorkspaceFileUploadVO;
import com.docpilot.web.model.vo.workspace.WorkspaceFileVO;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface WorkspaceFileService {

    List<WorkspaceFileVO> listFiles(String conversationId);

    WorkspaceFileUploadVO uploadFile(String conversationId, MultipartFile file);

    ResponseEntity<InputStreamResource> downloadFile(String conversationId, String filename);
}
