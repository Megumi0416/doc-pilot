package com.docpilot.infra.agent;

import lombok.Data;

@Data
public class HermesToolCallSnapshot {

    private Integer anchorOffset;

    private String id;

    private String name;

    private String preview;

    private String argumentsText;

    private Long createdAt;

    private Long updatedAt;

    private String source;

    private String status;

    private Integer streamIndex;
}
