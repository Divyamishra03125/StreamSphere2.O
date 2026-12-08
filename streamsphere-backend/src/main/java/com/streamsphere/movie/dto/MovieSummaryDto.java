package com.streamsphere.movie.dto;

import com.streamsphere.common.AvailabilityStatus;
import com.streamsphere.common.ContentType;

import java.util.List;

public record MovieSummaryDto(
        Long id,
        String externalId,
        String tmdbId,
        String imdbId,
        ContentType contentType,
        String title,
        String originalTitle,
        String overview,
        String language,
        Integer releaseYear,
        Integer duration,
        String director,
        String posterUrl,
        String backdropUrl,
        Double rating,
        Integer voteCount,
        String ratingSource,
        Double popularity,
        String trailerUrl,
        String trailerSearchUrl,
        String legalWatchUrl,
        String legalWatchSearchUrl,
        String videoUrl,
        AvailabilityStatus availabilityStatus,
        String licenseInformation,
        List<String> genres,
        List<String> cast
) {}
