package com.docpilot.infra.agent;

public class HermesAgentException extends RuntimeException {

    public HermesAgentException(String message) {
        super(message);
    }

    public HermesAgentException(String message, Throwable cause) {
        super(message, cause);
    }
}
