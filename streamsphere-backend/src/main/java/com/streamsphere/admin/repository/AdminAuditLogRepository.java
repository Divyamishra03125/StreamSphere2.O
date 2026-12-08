package com.streamsphere.admin.repository;

import com.streamsphere.admin.entity.AdminAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface AdminAuditLogRepository extends JpaRepository<AdminAuditLog, Long> {

    @Query("""
            SELECT l FROM AdminAuditLog l
            LEFT JOIN FETCH l.adminUser u
            ORDER BY l.createdAt DESC
            """)
    List<AdminAuditLog> findRecentWithAdmin();

    @Query("""
            SELECT l FROM AdminAuditLog l
            LEFT JOIN FETCH l.adminUser u
            WHERE l.targetType = :targetType AND l.targetId = :targetId
            ORDER BY l.createdAt DESC
            """)
    List<AdminAuditLog> findByTargetWithAdmin(
            @org.springframework.data.repository.query.Param("targetType") String targetType,
            @org.springframework.data.repository.query.Param("targetId") Long targetId
    );
}
