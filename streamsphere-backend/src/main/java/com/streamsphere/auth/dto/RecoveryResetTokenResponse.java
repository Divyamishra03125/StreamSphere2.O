package com.streamsphere.auth.dto;

import java.time.Instant;

public record RecoveryResetTokenResponse(
        Long requestId,
        String status,
        String resetToken,
        Instant expiresAt,
        String message
) {}
