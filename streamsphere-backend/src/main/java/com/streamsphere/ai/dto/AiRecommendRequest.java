package com.streamsphere.ai.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AiRecommendRequest(
        @NotBlank(message = "Query is required")
        @Size(max = 500, message = "Query must not exceed 500 characters")
        String query,
        String language,
        String preferredType,
        @Min(1) @Max(20) Integer limit,
        String sessionToken
) {
    public AiRecommendRequest(String query, String language, String preferredType, Integer limit) {
        this(query, language, preferredType, limit, null);
    }
}
