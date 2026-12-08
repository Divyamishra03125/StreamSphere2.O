package com.streamsphere.auth.entity;

import com.streamsphere.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "password_recovery_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PasswordRecoveryRequest {

    public enum VerificationStatus {
        SECURITY_QUESTIONS_VERIFIED,
        CODE_VERIFIED // Legacy historical status only; never issued for new requests
    }

    public enum AdminStatus {
        PENDING, APPROVED, REJECTED, COMPLETED, EXPIRED, CANCELLED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 255)
    private String email;

    @Column(name = "session_secret_hash", nullable = false, length = 128)
    @Builder.Default
    private String sessionSecretHash = "";

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 30)
    @Builder.Default
    private VerificationStatus verificationStatus = VerificationStatus.SECURITY_QUESTIONS_VERIFIED;

    @Enumerated(EnumType.STRING)
    @Column(name = "admin_status", nullable = false, length = 30)
    @Builder.Default
    private AdminStatus adminStatus = AdminStatus.PENDING;

    @Column(name = "security_questions_version", nullable = false)
    @Builder.Default
    private int securityQuestionsVersion = 1;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_admin_id")
    private User reviewedByAdmin;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "rejection_reason", length = 300)
    private String rejectionReason;

    @Column(name = "reset_token_hash", unique = true, length = 128)
    private String resetTokenHash;

    @Column(name = "reset_token_expires_at")
    private Instant resetTokenExpiresAt;

    @Column(name = "reset_used_at")
    private Instant resetUsedAt;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "active_slot_key", length = 64)
    private String activeSlotKey;

    @Version
    @Column(nullable = false)
    @Builder.Default
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public boolean isRequestExpired() {
        return Instant.now().isAfter(expiresAt);
    }

    public boolean isResetCredentialValid() {
        return adminStatus == AdminStatus.APPROVED
                && resetUsedAt == null
                && resetTokenHash != null
                && resetTokenExpiresAt != null
                && !Instant.now().isAfter(resetTokenExpiresAt)
                && !isRequestExpired();
    }
}
