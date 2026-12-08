package com.streamsphere.admin.dto;

import com.streamsphere.admin.entity.AdminAuditLog;

import java.time.Instant;

public record AdminAuditLogDto(
        Long id,
        String adminEmail,
        String action,
        String targetType,
        Long targetId,
        String details,
        Instant createdAt
) {
    public static AdminAuditLogDto from(AdminAuditLog l) {
        return new AdminAuditLogDto(
                l.getId(),
                l.getAdminUser() != null ? l.getAdminUser().getEmail() : "SYSTEM",
                l.getAction(),
                l.getTargetType(),
                l.getTargetId(),
                l.getDetails(),
                l.getCreatedAt()
        );
    }
}
