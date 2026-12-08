package com.streamsphere.admin.dto;

import com.streamsphere.auth.entity.PasswordRecoveryRequest;

import java.time.Instant;

public record RecoveryRequestAdminDto(
        Long id,
        Long userId,
        String username,
        String email,
        PasswordRecoveryRequest.VerificationStatus verificationStatus,
        PasswordRecoveryRequest.AdminStatus adminStatus,
        Instant createdAt,
        Instant expiresAt,
        Instant updatedAt,
        Instant reviewedAt,
        Instant completedAt,
        Instant cancelledAt,
        String reviewedByEmail,
        String rejectionReason
) {
    public static RecoveryRequestAdminDto from(PasswordRecoveryRequest r) {
        return new RecoveryRequestAdminDto(
                r.getId(),
                r.getUser().getId(),
                r.getUser().getFullName(),
                r.getEmail(),
                r.getVerificationStatus(),
                r.getAdminStatus(),
                r.getCreatedAt(),
                r.getExpiresAt(),
                r.getUpdatedAt(),
                r.getReviewedAt(),
                r.getCompletedAt(),
                r.getCancelledAt(),
                r.getReviewedByAdmin() != null ? r.getReviewedByAdmin().getEmail() : null,
                r.getRejectionReason()
        );
    }
}
