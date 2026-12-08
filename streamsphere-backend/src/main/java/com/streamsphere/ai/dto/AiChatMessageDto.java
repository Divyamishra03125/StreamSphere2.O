package com.streamsphere.ai.dto;

import java.time.Instant;
import java.util.List;

public record AiChatMessageDto(
        Long id,
        String role,
        String intent,
        String content,
        List<AiRecommendedItem> recommendations,
        boolean aiPowered,
        boolean fallbackUsed,
        Instant createdAt
) {}
