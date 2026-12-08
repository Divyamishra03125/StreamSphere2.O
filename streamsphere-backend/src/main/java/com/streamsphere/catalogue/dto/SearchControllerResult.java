package com.streamsphere.catalogue.dto;

import com.streamsphere.cast.dto.ActorSummaryDto;
import com.streamsphere.common.ContentType;

import java.util.List;

public record SearchControllerResult(
        String query,
        String type,
        List<SearchItemDto> results,
        List<ActorSummaryDto> actors,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean externalFallbackUsed
) {
    public record SearchItemDto(
            Long id,
            String tmdbId,
            ContentType contentType,
            String title,
            String originalTitle,
            String language,
            Integer releaseYear,
            String posterUrl,
            Double rating,
            String sourceLayer,
            List<String> genres
    ) {}
}
