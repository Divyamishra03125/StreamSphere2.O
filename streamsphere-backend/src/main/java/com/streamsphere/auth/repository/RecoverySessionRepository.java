package com.streamsphere.auth.repository;

import com.streamsphere.auth.entity.RecoverySession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface RecoverySessionRepository extends JpaRepository<RecoverySession, Long> {

    @Query("""
            SELECT s FROM RecoverySession s
            JOIN FETCH s.recoveryRequest r
            JOIN FETCH r.user u
            WHERE s.sessionTokenHash = :hash
            """)
    Optional<RecoverySession> findBySessionTokenHashWithRequest(@Param("hash") String hash);

    @Modifying
    @Query("""
            UPDATE RecoverySession s
            SET s.revokedAt = :now
            WHERE s.recoveryRequest.id = :requestId
              AND s.revokedAt IS NULL
            """)
    void revokeAllByRecoveryRequestId(@Param("requestId") Long requestId, @Param("now") Instant now);
}
