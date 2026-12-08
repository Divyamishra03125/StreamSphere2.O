package com.streamsphere.connect.repository;

import com.streamsphere.connect.entity.ContentAvailability;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ContentAvailabilityRepository extends JpaRepository<ContentAvailability, Long> {

    @Query("""
            SELECT ca FROM ContentAvailability ca
            JOIN FETCH ca.provider p
            WHERE ca.content.id = :contentId AND UPPER(ca.countryCode) = UPPER(:countryCode)
            """)
    List<ContentAvailability> findByContentAndRegion(@Param("contentId") Long contentId, @Param("countryCode") String countryCode);
}
