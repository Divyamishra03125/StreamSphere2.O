package com.streamsphere.cast.dto;

import java.util.List;

public record ActorFilmographyResponse(
        Long actorId,
        String slug,
        String actorName,
        String profileUrl,
        String externalId,
        List<ContentCreditItemDto> content,
        List<ContentCreditItemDto> externalCredits,
        int page,
        int size,
        long totalElements,
        int totalPages,
        String biography,
        String birthday,
        String birthplace,
        String knownForDepartment,
        long moviesInCatalogueCount,
        long seriesInCatalogueCount,
        long externalMoviesCount,
        long externalSeriesCount,
        boolean tmdbConfigured
) {
    public ActorFilmographyResponse(
            Long actorId,
            String slug,
            String actorName,
            String profileUrl,
            String externalId,
            List<ContentCreditItemDto> content,
            List<ContentCreditItemDto> externalCredits,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {
        this(actorId, slug, actorName, profileUrl, externalId, content, externalCredits,
                page, size, totalElements, totalPages,
                null, null, null, "Acting",
                0L, 0L, 0L, 0L, false);
    }
}
