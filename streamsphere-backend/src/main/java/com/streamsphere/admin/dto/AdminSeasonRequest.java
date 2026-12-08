package com.streamsphere.admin.dto;

import jakarta.validation.constraints.Min;

public record AdminSeasonRequest(
        @Min(1) int seasonNumber,
        String name,
        String overview,
        Integer releaseYear,
        String posterPath,
        Integer episodeCount
) {}
