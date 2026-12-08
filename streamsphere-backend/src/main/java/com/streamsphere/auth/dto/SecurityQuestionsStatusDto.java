package com.streamsphere.auth.dto;

import java.time.Instant;
import java.util.List;

public record SecurityQuestionsStatusDto(
        boolean configured,
        int version,
        Instant updatedAt,
        List<SecurityQuestionDto> selectedQuestions
) {}
