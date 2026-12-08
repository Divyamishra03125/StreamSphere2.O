package com.streamsphere.recommendation.repository;

import com.streamsphere.recommendation.entity.ContentInteraction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ContentInteractionRepository extends JpaRepository<ContentInteraction, Long> {

    @Query("""
            SELECT ci FROM ContentInteraction ci
            JOIN FETCH ci.content c
            LEFT JOIN FETCH c.genres
            WHERE ci.user.id = :userId
            ORDER BY ci.createdAt DESC
            """)
    List<ContentInteraction> findRecentWithContentByUserId(@Param("userId") Long userId);
}
