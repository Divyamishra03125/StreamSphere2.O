package com.streamsphere.audit;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SecurityAuditLogRepository extends JpaRepository<SecurityAuditLog, Long> {

    @Query("""
            SELECT l FROM SecurityAuditLog l
            LEFT JOIN FETCH l.user u
            LEFT JOIN FETCH l.actor a
            ORDER BY l.createdAt DESC
            """)
    List<SecurityAuditLog> findRecentWithUsers();

    @Query("""
            SELECT l FROM SecurityAuditLog l
            LEFT JOIN FETCH l.user u
            LEFT JOIN FETCH l.actor a
            WHERE l.recoveryRequestId = :requestId
            ORDER BY l.createdAt DESC
            """)
    List<SecurityAuditLog> findByRecoveryRequestId(@Param("requestId") Long requestId);
}
