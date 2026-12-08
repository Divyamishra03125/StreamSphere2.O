package com.streamsphere.common;

import java.time.Instant;

public record ApiResponse<T>(
        boolean success,
        T data,
        Instant timestamp
) {
    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, data, Instant.now());
    }

    public static ApiResponse<java.util.Map<String, String>> message(String message) {
        return ok(java.util.Map.of("message", message));
    }
}
