package com.streamsphere.admin.dto;

import java.util.Map;

public record AdminStatsDto(
        long moviesCount,
        long seriesCount,
        long actorsCount,
        long seasonsCount,
        long episodesCount,
        long videoAssetsCount,
        long moviesWithPosters,
        long seriesWithPosters,
        Map<String, Long> moviesByLanguage,
        Map<String, Long> seriesByLanguage
) {}
