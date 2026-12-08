package com.streamsphere.history.repository;

import com.streamsphere.history.entity.WatchHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface WatchHistoryRepository extends JpaRepository<WatchHistory, Long> {

    @Query("""
            SELECT h FROM WatchHistory h
            JOIN FETCH h.content c
            LEFT JOIN FETCH h.videoAsset a
            WHERE h.user.id = :userId
            ORDER BY h.lastWatchedAt DESC
            """)
    Page<WatchHistory> findByUserIdOrderByLastWatchedAtDesc(@Param("userId") Long userId, Pageable pageable);

    Optional<WatchHistory> findByUserIdAndContentIdAndVideoAssetId(Long userId, Long contentId, Long videoAssetId);

    Optional<WatchHistory> findFirstByUserIdAndContentIdAndVideoAssetIdIsNullOrderByLastWatchedAtDesc(Long userId, Long contentId);

    Optional<WatchHistory> findByIdAndUserId(Long id, Long userId);
}
