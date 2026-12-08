package com.streamsphere.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        Long requestId,
        String sessionToken,
        @NotBlank(message = "Reset credential is required.") String resetToken,

        @NotBlank(message = "New password is required.")
        @Size(min = 8, max = 100, message = "Password must be at least 8 characters.")
        String newPassword,

        @NotBlank(message = "Password confirmation is required.")
        String confirmPassword
) {
    public ResetPasswordRequest(Long requestId, String sessionToken, String resetToken, String newPassword, String confirmPassword) {
        this.requestId = requestId;
        this.sessionToken = sessionToken;
        this.resetToken = resetToken;
        this.newPassword = newPassword;
        this.confirmPassword = confirmPassword;
    }
}
