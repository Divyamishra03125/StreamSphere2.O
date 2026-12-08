package com.streamsphere.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RecoveryRejectRequest(
        @NotBlank(message = "Rejection reason is required.")
        @Size(min = 3, max = 300, message = "Rejection reason must be between 3 and 300 characters.")
        String reason
) {}
