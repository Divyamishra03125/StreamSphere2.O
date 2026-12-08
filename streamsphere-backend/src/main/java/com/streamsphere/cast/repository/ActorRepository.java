package com.streamsphere.cast.repository;

import com.streamsphere.cast.entity.Actor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ActorRepository extends JpaRepository<Actor, Long> {

    Optional<Actor> findBySlug(String slug);

    Optional<Actor> findByExternalSourceAndExternalId(String externalSource, String externalId);

    @Query("""
            SELECT a FROM Actor a
            WHERE LOWER(a.name) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(a.originalName, '')) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(a.aliases, '')) LIKE LOWER(CONCAT('%', :q, '%'))
            """)
    Page<Actor> searchByName(@Param("q") String query, Pageable pageable);

    @Query("""
            SELECT a, COUNT(DISTINCT cc.content.id) AS creditCount
            FROM Actor a
            LEFT JOIN CastCredit cc ON cc.actor.id = a.id AND cc.creditType = 'ACTING' AND cc.content.active = true
            GROUP BY a
            ORDER BY creditCount DESC, a.name ASC
            """)
    Page<Object[]> findAllWithCreditCounts(Pageable pageable);

    @Query("""
            SELECT a FROM Actor a
            WHERE a.profilePath IS NULL OR TRIM(a.profilePath) = ''
            """)
    List<Actor> findActorsMissingPhotos();
}
