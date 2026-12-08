package com.streamsphere.auth.dto;

public record RecoveryStatusQueryDto(
        Long requestId,
        String sessionToken
) {}
