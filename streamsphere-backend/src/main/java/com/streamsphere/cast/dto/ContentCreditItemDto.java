package com.streamsphere.cast.dto;

import com.streamsphere.common.ContentType;

import java.util.List;

public record ContentCreditItemDto(
        Long id,
        String tmdbId,
        ContentType contentType,
        String title,
        String originalTitle,
        String language,
        Integer releaseYear,
        String posterUrl,
        Double rating,
        String trailerSearchUrl,
        String legalWatchSearchUrl,
        String sourceLayer,
        List<String> genres,
        String characterName,
        String creditCategory,
        Double popularity,
        Integer voteCount
) {
    public ContentCreditItemDto(
            Long id,
            String tmdbId,
            ContentType contentType,
            String title,
            String originalTitle,
            String language,
            Integer releaseYear,
            String posterUrl,
            Double rating,
            String trailerSearchUrl,
            String legalWatchSearchUrl,
            String sourceLayer,
            List<String> genres
    ) {
        this(id, tmdbId, contentType, title, originalTitle, language, releaseYear, posterUrl,
                rating, trailerSearchUrl, legalWatchSearchUrl, sourceLayer, genres,
                null, contentType == ContentType.SERIES ? "WEB_SERIES" : "MOVIE", 0.0, 0);
    }
}
