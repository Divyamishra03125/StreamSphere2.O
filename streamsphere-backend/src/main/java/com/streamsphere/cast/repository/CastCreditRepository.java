package com.streamsphere.cast.repository;

import com.streamsphere.cast.entity.CastCredit;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.common.ContentType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CastCreditRepository extends JpaRepository<CastCredit, Long> {

    @Query("""
            SELECT cc FROM CastCredit cc
            JOIN FETCH cc.actor a
            WHERE cc.content.id = :contentId AND cc.creditType = 'ACTING'
            ORDER BY cc.castOrder ASC
            """)
    List<CastCredit> findActingCastByContentId(@Param("contentId") Long contentId);

    @Query("""
            SELECT cc FROM CastCredit cc
            JOIN FETCH cc.content c
            LEFT JOIN FETCH c.genres
            WHERE cc.actor.id = :actorId
              AND cc.creditType = 'ACTING'
              AND c.active = true
            ORDER BY c.releaseYear DESC, c.popularity DESC, c.title ASC
            """)
    List<CastCredit> findActingCreditsWithContentByActorId(@Param("actorId") Long actorId);

    @Query("""
            SELECT cc.content FROM CastCredit cc
            WHERE cc.actor.id = :actorId
              AND cc.creditType = 'ACTING'
              AND cc.content.active = true
              AND cc.content.contentType = :type
            ORDER BY cc.content.releaseYear DESC, cc.content.title ASC
            """)
    Page<Content> findContentByActorIdAndType(
            @Param("actorId") Long actorId,
            @Param("type") ContentType type,
            Pageable pageable);

    @Query("""
            SELECT COUNT(DISTINCT cc.content.id)
            FROM CastCredit cc
            WHERE cc.actor.id = :actorId
              AND cc.creditType = 'ACTING'
              AND cc.content.active = true
            """)
    long countDistinctActiveTitlesByActorId(@Param("actorId") Long actorId);

    @Query("""
            SELECT COUNT(DISTINCT cc.content.id)
            FROM CastCredit cc
            WHERE cc.actor.id = :actorId
              AND cc.creditType = 'ACTING'
              AND cc.content.active = true
              AND cc.content.contentType = :type
            """)
    long countDistinctActiveTitlesByActorIdAndType(@Param("actorId") Long actorId, @Param("type") ContentType type);

    Optional<CastCredit> findByContentIdAndActorIdAndCreditTypeAndExternalCreditId(
            Long contentId, Long actorId, String creditType, String externalCreditId);

    long countByActorIdAndCreditType(Long actorId, String creditType);

    @Query("SELECT COUNT(DISTINCT cc.content.id) FROM CastCredit cc WHERE cc.creditType = 'ACTING' AND cc.content.active = true")
    long countDistinctContentsWithCast();
}
