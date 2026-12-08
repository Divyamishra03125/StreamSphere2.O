package com.streamsphere.auth.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;

public record RecoveryStatusResponse(
        Long requestId,
        String userName,
        String email,
        String status,
        @JsonInclude(JsonInclude.Include.NON_NULL) String resetToken,
        String message,
        Instant createdAt,
        Instant updatedAt,
        Instant expiresAt,
        String rejectionReason
) {
    public RecoveryStatusResponse(Long requestId, String status, String resetToken, String message) {
        this(requestId, null, null, status, resetToken, message, null, null, null, null);
    }
}
