package com.streamsphere.auth.repository;

import com.streamsphere.auth.entity.PasswordRecoveryRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface PasswordRecoveryRequestRepository extends JpaRepository<PasswordRecoveryRequest, Long> {

    @Query("""
            SELECT r FROM PasswordRecoveryRequest r
            JOIN FETCH r.user u
            WHERE r.sessionSecretHash = :hash
            """)
    Optional<PasswordRecoveryRequest> findBySessionSecretHash(@Param("hash") String hash);

    @Query("""
            SELECT r FROM PasswordRecoveryRequest r
            JOIN FETCH r.user u
            WHERE r.id = :id
            """)
    Optional<PasswordRecoveryRequest> findByIdWithUser(@Param("id") Long id);

    @Query("""
            SELECT r FROM PasswordRecoveryRequest r
            JOIN FETCH r.user u
            WHERE u.id = :userId
              AND r.adminStatus IN ('PENDING', 'APPROVED')
            ORDER BY r.createdAt DESC
            """)
    List<PasswordRecoveryRequest> findOpenRequestsByUserId(@Param("userId") Long userId);

    @Query("""
            SELECT r FROM PasswordRecoveryRequest r
            JOIN FETCH r.user u
            WHERE u.id = :userId
              AND r.verificationStatus = 'SECURITY_QUESTIONS_VERIFIED'
            ORDER BY r.createdAt DESC
            """)
    List<PasswordRecoveryRequest> findLatestByUserId(@Param("userId") Long userId);

    @Query("""
            SELECT r FROM PasswordRecoveryRequest r
            JOIN FETCH r.user u
            LEFT JOIN FETCH r.reviewedByAdmin a
            ORDER BY r.createdAt DESC
            """)
    List<PasswordRecoveryRequest> findAllForAdmin();

    @Query("""
            SELECT r FROM PasswordRecoveryRequest r
            JOIN FETCH r.user u
            LEFT JOIN FETCH r.reviewedByAdmin a
            WHERE r.adminStatus = :status
            ORDER BY r.createdAt DESC
            """)
    List<PasswordRecoveryRequest> findAllForAdminByStatus(@Param("status") PasswordRecoveryRequest.AdminStatus status);

    @Query(
            value = """
                    SELECT r FROM PasswordRecoveryRequest r
                    JOIN FETCH r.user u
                    LEFT JOIN FETCH r.reviewedByAdmin a
                    """,
            countQuery = """
                    SELECT COUNT(r) FROM PasswordRecoveryRequest r
                    """
    )
    Page<PasswordRecoveryRequest> findAllPagedForAdmin(Pageable pageable);

    @Query(
            value = """
                    SELECT r FROM PasswordRecoveryRequest r
                    JOIN FETCH r.user u
                    LEFT JOIN FETCH r.reviewedByAdmin a
                    WHERE r.adminStatus = :status
                    """,
            countQuery = """
                    SELECT COUNT(r) FROM PasswordRecoveryRequest r
                    WHERE r.adminStatus = :status
                    """
    )
    Page<PasswordRecoveryRequest> findByStatusPagedForAdmin(
            @Param("status") PasswordRecoveryRequest.AdminStatus status,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT r FROM PasswordRecoveryRequest r
                    JOIN FETCH r.user u
                    LEFT JOIN FETCH r.reviewedByAdmin a
                    WHERE LOWER(u.fullName) LIKE :pattern
                       OR LOWER(r.email) LIKE :pattern
                    """,
            countQuery = """
                    SELECT COUNT(r) FROM PasswordRecoveryRequest r
                    JOIN r.user u
                    WHERE LOWER(u.fullName) LIKE :pattern
                       OR LOWER(r.email) LIKE :pattern
                    """
    )
    Page<PasswordRecoveryRequest> searchAllPagedForAdmin(
            @Param("pattern") String pattern,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT r FROM PasswordRecoveryRequest r
                    JOIN FETCH r.user u
                    LEFT JOIN FETCH r.reviewedByAdmin a
                    WHERE r.adminStatus = :status
                      AND (LOWER(u.fullName) LIKE :pattern
                           OR LOWER(r.email) LIKE :pattern)
                    """,
            countQuery = """
                    SELECT COUNT(r) FROM PasswordRecoveryRequest r
                    JOIN r.user u
                    WHERE r.adminStatus = :status
                      AND (LOWER(u.fullName) LIKE :pattern
                           OR LOWER(r.email) LIKE :pattern)
                    """
    )
    Page<PasswordRecoveryRequest> searchByStatusPagedForAdmin(
            @Param("status") PasswordRecoveryRequest.AdminStatus status,
            @Param("pattern") String pattern,
            Pageable pageable
    );

    @Query("""
            SELECT r FROM PasswordRecoveryRequest r
            LEFT JOIN FETCH r.reviewedByAdmin a
            WHERE r.user.id = :userId
            ORDER BY r.createdAt DESC
            """)
    List<PasswordRecoveryRequest> findHistoryByUserId(@Param("userId") Long userId);

    long countByAdminStatus(PasswordRecoveryRequest.AdminStatus status);

    @Modifying
    @Query("""
            UPDATE PasswordRecoveryRequest r
            SET r.adminStatus = 'CANCELLED',
                r.activeSlotKey = NULL,
                r.cancelledAt = :now,
                r.resetTokenHash = NULL,
                r.resetTokenExpiresAt = NULL
            WHERE r.user.id = :userId
              AND r.adminStatus IN ('PENDING', 'APPROVED')
            """)
    void cancelOpenRequestsByUserId(@Param("userId") Long userId, @Param("now") Instant now);
}
