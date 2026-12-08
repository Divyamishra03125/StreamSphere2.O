package com.streamsphere.ai.dto;

import java.time.Instant;
import java.util.List;

public record AiChatConversationDto(
        Long id,
        String sessionToken,
        String title,
        Instant createdAt,
        Instant updatedAt,
        List<AiChatMessageDto> messages
) {}
