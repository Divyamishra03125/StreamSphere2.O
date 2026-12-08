package com.streamsphere.user.dto;

import com.streamsphere.user.entity.Role;
import com.streamsphere.user.entity.User;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

public record UserDto(
        Long id,
        String fullName,
        String name,
        String email,
        Role role,
        boolean enabled,
        boolean securityQuestionsConfigured,
        int securityQuestionsVersion,
        Instant securityQuestionsUpdatedAt,
        Instant passwordChangedAt,
        List<String> preferredLanguages,
        List<String> preferredGenres,
        Instant createdAt
) {
    public static UserDto from(User user) {
        return new UserDto(
                user.getId(),
                user.getFullName(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.isEnabled(),
                user.isSecurityQuestionsConfigured(),
                user.getSecurityQuestionsVersion(),
                user.getSecurityQuestionsUpdatedAt(),
                user.getPasswordChangedAt(),
                splitCsv(user.getPreferredLanguages()),
                splitCsv(user.getPreferredGenres()),
                user.getCreatedAt()
        );
    }

    private static List<String> splitCsv(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .toList();
    }
}
