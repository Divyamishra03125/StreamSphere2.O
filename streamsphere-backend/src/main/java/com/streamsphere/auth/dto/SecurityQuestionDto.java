package com.streamsphere.auth.dto;

import com.streamsphere.auth.entity.SecurityQuestion;

public record SecurityQuestionDto(
        Long id,
        String questionText
) {
    public static SecurityQuestionDto from(SecurityQuestion q) {
        return new SecurityQuestionDto(q.getId(), q.getQuestionText());
    }
}
