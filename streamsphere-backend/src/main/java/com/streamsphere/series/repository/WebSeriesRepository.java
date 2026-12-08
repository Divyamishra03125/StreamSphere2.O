package com.streamsphere.series.repository;

import com.streamsphere.series.entity.WebSeries;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface WebSeriesRepository extends JpaRepository<WebSeries, Long>, JpaSpecificationExecutor<WebSeries> {

    @Query("""
            SELECT ws FROM WebSeries ws
            JOIN FETCH ws.content c
            LEFT JOIN FETCH c.genres
            WHERE ws.id = :id AND c.active = true
            """)
    Optional<WebSeries> findDetailedById(@Param("id") Long id);

    @Query("""
            SELECT ws FROM WebSeries ws
            JOIN ws.content c
            WHERE c.active = true
            """)
    Page<WebSeries> findAllActive(Pageable pageable);
}
