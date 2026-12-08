package com.streamsphere.watchlist.repository;

import com.streamsphere.common.ContentType;
import com.streamsphere.watchlist.entity.WatchlistItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface WatchlistRepository extends JpaRepository<WatchlistItem, Long> {

    @Query(
            value = """
                    SELECT w FROM WatchlistItem w
                    JOIN FETCH w.content c
                    WHERE w.user.id = :userId
                      AND c.active = true
                    """,
            countQuery = """
                    SELECT COUNT(w) FROM WatchlistItem w
                    JOIN w.content c
                    WHERE w.user.id = :userId
                      AND c.active = true
                    """
    )
    Page<WatchlistItem> findAllByUserId(@Param("userId") Long userId, Pageable pageable);

    @Query(
            value = """
                    SELECT w FROM WatchlistItem w
                    JOIN FETCH w.content c
                    WHERE w.user.id = :userId
                      AND c.active = true
                      AND c.contentType = :type
                    """,
            countQuery = """
                    SELECT COUNT(w) FROM WatchlistItem w
                    JOIN w.content c
                    WHERE w.user.id = :userId
                      AND c.active = true
                      AND c.contentType = :type
                    """
    )
    Page<WatchlistItem> findAllByUserIdAndContentType(
            @Param("userId") Long userId,
            @Param("type") ContentType type,
            Pageable pageable);

    boolean existsByUserIdAndContentId(Long userId, Long contentId);

    Optional<WatchlistItem> findByUserIdAndContentId(Long userId, Long contentId);

    void deleteByUserIdAndContentId(Long userId, Long contentId);
}
