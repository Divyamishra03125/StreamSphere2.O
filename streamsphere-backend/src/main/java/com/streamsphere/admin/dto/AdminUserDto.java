package com.streamsphere.admin.dto;

import com.streamsphere.user.entity.Role;

import java.time.Instant;

public record AdminUserDto(
        Long id,
        String fullName,
        String email,
        Role role,
        boolean enabled,
        boolean securityQuestionsConfigured,
        Instant securityQuestionsUpdatedAt,
        Instant createdAt
) {}
