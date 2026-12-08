package com.streamsphere.auth.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record RecoveryRequestSubmitDto(
        @NotBlank(message = "Registered email is required.")
        @Email(message = "Invalid email format.")
        String email,

        @NotNull(message = "Two security questions and answers are required.")
        @Size(min = 2, max = 2, message = "Please select and answer two different security questions.")
        @Valid
        List<SecurityQuestionAnswerInput> securityQuestions
) {}
