package com.streamsphere.series.repository;

import com.streamsphere.series.entity.Season;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SeasonRepository extends JpaRepository<Season, Long> {
    List<Season> findBySeriesIdOrderBySeasonNumberAsc(Long seriesId);
    Optional<Season> findBySeriesIdAndSeasonNumber(Long seriesId, Integer seasonNumber);
}
