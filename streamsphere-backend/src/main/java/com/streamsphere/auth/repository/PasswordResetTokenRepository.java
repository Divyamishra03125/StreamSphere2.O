package com.streamsphere.auth.repository;

import com.streamsphere.auth.entity.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    @Query("""
            SELECT t FROM PasswordResetToken t
            JOIN FETCH t.recoveryRequest r
            JOIN FETCH r.user u
            WHERE t.tokenHash = :hash
            """)
    Optional<PasswordResetToken> findByTokenHashWithRequest(@Param("hash") String hash);

    @Modifying
    @Query("""
            UPDATE PasswordResetToken t
            SET t.revokedAt = :now
            WHERE t.recoveryRequest.id = :requestId
              AND t.usedAt IS NULL
              AND t.revokedAt IS NULL
            """)
    void revokeAllUnusedByRecoveryRequestId(@Param("requestId") Long requestId, @Param("now") Instant now);
}
