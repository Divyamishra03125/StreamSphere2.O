package com.streamsphere.catalogue.repository;

import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.common.ContentType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ContentRepository extends JpaRepository<Content, Long>, JpaSpecificationExecutor<Content> {

    Optional<Content> findByExternalSourceAndExternalIdAndContentType(
            String externalSource, String externalId, ContentType contentType);

    Optional<Content> findByIdAndActiveTrue(Long id);

    Optional<Content> findByIdAndContentTypeAndActiveTrue(Long id, ContentType contentType);

    long countByContentTypeAndActiveTrue(ContentType contentType);

    @Query("""
            SELECT c.originalLanguage, COUNT(c)
            FROM Content c
            WHERE c.active = true AND c.contentType = :type
            GROUP BY c.originalLanguage
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> countByLanguage(@Param("type") ContentType type);

    @Query("""
            SELECT COUNT(c) FROM Content c
            WHERE c.active = true AND c.contentType = :type AND c.posterPath IS NOT NULL
            """)
    long countWithPosters(@Param("type") ContentType type);

    @Query("""
            SELECT DISTINCT c FROM Content c
            LEFT JOIN FETCH c.genres
            WHERE c.active = true
              AND (:type IS NULL OR c.contentType = :type)
              AND (LOWER(c.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(c.originalTitle, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<Content> searchByTitle(@Param("q") String q, @Param("type") ContentType type, Pageable pageable);

    @Query("""
            SELECT DISTINCT c FROM Content c
            LEFT JOIN FETCH c.genres
            WHERE c.active = true
            """)
    List<Content> findAllActiveWithGenres();

    @Query("""
            SELECT DISTINCT c FROM Content c
            JOIN c.genres g
            WHERE c.active = true
              AND c.contentType = :type
              AND c.id <> :excludeId
              AND (g.slug IN :genreSlugs OR LOWER(c.originalLanguage) = LOWER(:lang))
            """)
    List<Content> findSimilarCandidates(
            @Param("type") ContentType type,
            @Param("excludeId") Long excludeId,
            @Param("genreSlugs") List<String> genreSlugs,
            @Param("lang") String lang,
            Pageable pageable);
}
