package com.streamsphere.admin.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;

public record AdminEpisodeRequest(
        @Min(1) int episodeNumber,
        @NotBlank(message = "Episode title is required") String title,
        String overview,
        Integer runtimeMinutes,
        LocalDate airDate,
        String stillPath,
        Double rating
) {}
