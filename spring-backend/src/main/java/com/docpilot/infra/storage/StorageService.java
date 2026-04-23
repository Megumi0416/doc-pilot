package com.docpilot.infra.storage;

public interface StorageService {

    StorageObject upload(StorageUploadCommand command);

    void remove(String objectName);

    String getAccessUrl(String objectName);
}
