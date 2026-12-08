package com.streamsphere.auth.dto;

import java.time.Instant;

public record RecoveryRequestSubmittedResponse(
        boolean accepted,
        Long requestId,
        String userName,
        String sessionToken,
        String status,
        boolean resumedExisting,
        Instant createdAt,
        Instant expiresAt,
        Instant updatedAt,
        String message
) {}
