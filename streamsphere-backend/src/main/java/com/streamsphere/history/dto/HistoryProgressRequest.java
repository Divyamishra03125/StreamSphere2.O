package com.streamsphere.history.dto;

import jakarta.validation.constraints.Min;

public record HistoryProgressRequest(
        Long contentId,
        Long episodeId,
        Long videoAssetId,
        @Min(value = 0, message = "progressSeconds must be >= 0") int progressSeconds,
        @Min(value = 0, message = "durationSeconds must be >= 0") int durationSeconds,
        Boolean completed
) {}
