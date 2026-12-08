package com.streamsphere.series.dto;

import com.streamsphere.common.AvailabilityStatus;
import com.streamsphere.common.ContentType;
import com.streamsphere.series.entity.SeriesStatus;

import java.util.List;

public record SeriesSummaryDto(
        Long id,
        String externalId,
        String tmdbId,
        ContentType contentType,
        String title,
        String originalTitle,
        String overview,
        String description,
        String language,
        Integer releaseYear,
        SeriesStatus status,
        Integer totalSeasons,
        Integer totalEpisodes,
        String creator,
        String director,
        String posterUrl,
        String backdropUrl,
        Double rating,
        String ratingSource,
        Double popularity,
        String trailerUrl,
        String trailerSearchUrl,
        String legalWatchUrl,
        String legalWatchSearchUrl,
        AvailabilityStatus availabilityStatus,
        List<String> genres,
        List<String> cast
) {}
