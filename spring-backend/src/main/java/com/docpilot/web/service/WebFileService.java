package com.docpilot.web.service;

import com.docpilot.web.model.vo.WebFileUploadVO;
import org.springframework.web.multipart.MultipartFile;

public interface WebFileService {

    WebFileUploadVO uploadFile(MultipartFile file, String category);

    WebFileUploadVO uploadAvatar(MultipartFile file);
}
