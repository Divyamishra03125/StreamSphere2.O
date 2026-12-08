package com.streamsphere.auth.dto;

import com.streamsphere.user.dto.UserDto;

public record AuthResponse(
        String token,
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        UserDto user
) {}
