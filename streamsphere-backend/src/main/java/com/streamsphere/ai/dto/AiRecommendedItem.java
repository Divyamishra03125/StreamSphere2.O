package com.streamsphere.ai.dto;

import com.streamsphere.common.AvailabilityStatus;
import com.streamsphere.common.ContentType;

import java.util.List;

public record AiRecommendedItem(
        Long contentId,
        ContentType contentType,
        String title,
        String originalLanguage,
        Integer releaseYear,
        Double rating,
        String posterPath,
        String backdropPath,
        List<String> genres,
        String reason,
        double matchScore,
        AvailabilityStatus availabilityStatus,
        boolean playableLocally
) {}
