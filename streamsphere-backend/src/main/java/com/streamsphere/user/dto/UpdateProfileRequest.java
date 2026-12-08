package com.streamsphere.user.dto;

import jakarta.validation.constraints.Size;
import java.util.List;

public record UpdateProfileRequest(
        @Size(min = 2, max = 150) String fullName,
        List<String> preferredLanguages,
        List<String> preferredGenres
) {}
