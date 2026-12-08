package com.streamsphere.audit;

import java.time.Instant;

public record SecurityAuditLogDto(
        Long id,
        String userEmail,
        String actorEmail,
        Long recoveryRequestId,
        String action,
        String outcome,
        String safeMetadata,
        Instant createdAt
) {
    public static SecurityAuditLogDto from(SecurityAuditLog l) {
        return new SecurityAuditLogDto(
                l.getId(),
                l.getUser() != null ? l.getUser().getEmail() : null,
                l.getActor() != null ? l.getActor().getEmail() : "SYSTEM",
                l.getRecoveryRequestId(),
                l.getAction(),
                l.getOutcome(),
                l.getSafeMetadata(),
                l.getCreatedAt()
        );
    }
}
