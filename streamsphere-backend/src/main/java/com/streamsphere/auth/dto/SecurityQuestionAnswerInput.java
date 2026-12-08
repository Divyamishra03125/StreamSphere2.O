package com.streamsphere.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SecurityQuestionAnswerInput(
        @NotNull(message = "Security question is required.")
        Long questionId,

        @NotBlank(message = "Security answer is required.")
        @Size(min = 1, max = 150, message = "Security answer must be between 1 and 150 characters.")
        String answer
) {}
