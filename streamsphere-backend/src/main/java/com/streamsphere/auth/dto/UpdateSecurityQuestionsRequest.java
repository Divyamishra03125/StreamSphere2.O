package com.streamsphere.auth.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UpdateSecurityQuestionsRequest(
        @NotBlank(message = "Current password is required.")
        String currentPassword,

        @NotNull(message = "Two security questions and answers are required.")
        @Size(min = 2, max = 2, message = "Please select and answer two different security questions.")
        @Valid
        List<SecurityQuestionAnswerInput> securityQuestions
) {}
