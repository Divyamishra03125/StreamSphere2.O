package com.streamsphere.movie.repository;

import com.streamsphere.movie.entity.Movie;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface MovieRepository extends JpaRepository<Movie, Long>, JpaSpecificationExecutor<Movie> {

    @Query("""
            SELECT m FROM Movie m
            JOIN FETCH m.content c
            LEFT JOIN FETCH c.genres
            WHERE m.id = :id AND c.active = true
            """)
    Optional<Movie> findDetailedById(@Param("id") Long id);

    @Query("""
            SELECT m FROM Movie m
            JOIN m.content c
            WHERE c.active = true
            """)
    Page<Movie> findAllActive(Pageable pageable);
}
