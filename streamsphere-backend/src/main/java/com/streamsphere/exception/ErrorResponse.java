package com.streamsphere.exception;

import java.time.Instant;
import java.util.Map;

public record ErrorResponse(
        int status,
        String code,
        String message,
        String path,
        Instant timestamp,
        Map<String, String> fieldErrors
) {
    public ErrorResponse(int status, String code, String message, String path) {
        this(status, code, message, path, Instant.now(), null);
    }
}
