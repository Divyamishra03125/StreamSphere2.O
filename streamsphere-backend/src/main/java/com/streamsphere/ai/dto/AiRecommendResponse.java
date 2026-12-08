package com.streamsphere.ai.dto;

import java.util.List;

public record AiRecommendResponse(
        String query,
        String summary,
        String sourceType,
        ExtractedPreferences extractedPreferences,
        List<AiRecommendedItem> recommendations,
        String intent,
        String sessionToken,
        boolean aiPowered,
        boolean fallbackUsed
) {
    public AiRecommendResponse(
            String query,
            String summary,
            String sourceType,
            ExtractedPreferences extractedPreferences,
            List<AiRecommendedItem> recommendations
    ) {
        this(query, summary, sourceType, extractedPreferences, recommendations,
                "MOVIE_RECOMMENDATION", null, false, false);
    }
}
