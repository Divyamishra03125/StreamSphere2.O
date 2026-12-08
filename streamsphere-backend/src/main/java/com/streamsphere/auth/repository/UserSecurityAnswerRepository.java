package com.streamsphere.auth.repository;

import com.streamsphere.auth.entity.UserSecurityAnswer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserSecurityAnswerRepository extends JpaRepository<UserSecurityAnswer, Long> {

    @Query("""
            SELECT a FROM UserSecurityAnswer a
            JOIN FETCH a.question q
            WHERE a.user.id = :userId
            ORDER BY a.id ASC
            """)
    List<UserSecurityAnswer> findByUserIdWithQuestion(@Param("userId") Long userId);

    @Modifying
    @Query("DELETE FROM UserSecurityAnswer a WHERE a.user.id = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);
}
