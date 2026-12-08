package com.streamsphere.ai.dto;

import com.streamsphere.common.ContentType;

import java.util.List;

public record ExtractedPreferences(
        List<String> keywords,
        List<String> genres,
        List<String> languages,
        ContentType contentType,
        String mood,
        Integer minYear,
        Integer maxYear,
        List<String> actors,
        List<String> excludedGenres,
        Integer maxRuntimeMinutes,
        boolean familyFriendly,
        String intent
) {
    public ExtractedPreferences(
            List<String> keywords,
            List<String> genres,
            List<String> languages,
            ContentType contentType,
            String mood,
            Integer minYear,
            Integer maxYear
    ) {
        this(keywords, genres, languages, contentType, mood, minYear, maxYear,
                List.of(), List.of(), null, false, "MOVIE_RECOMMENDATION");
    }
}
