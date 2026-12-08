package com.streamsphere.movie.dto;

import com.streamsphere.cast.dto.ActorSummaryDto;
import com.streamsphere.common.AvailabilityStatus;
import com.streamsphere.common.ContentType;

import java.time.LocalDate;
import java.util.List;

public record MovieDetailsDto(
        Long id,
        String externalSource,
        String externalId,
        String imdbId,
        ContentType contentType,
        String title,
        String originalTitle,
        String overview,
        String description,
        String language,
        LocalDate releaseDate,
        Integer releaseYear,
        Integer duration,
        String director,
        String certification,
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
        Long streamAssetId,
        AvailabilityStatus availabilityStatus,
        String licenseInformation,
        List<String> genres,
        List<ActorSummaryDto> castDetails,
        List<String> cast
) {}
