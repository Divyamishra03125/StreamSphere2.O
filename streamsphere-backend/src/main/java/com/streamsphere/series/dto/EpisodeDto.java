package com.streamsphere.series.dto;

import com.streamsphere.common.AvailabilityStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EpisodeDto {
    private Long id;
    private Long seasonId;
    private Integer episodeNumber;
    private String title;
    private String overview;
    private String description;
    private Integer runtimeMinutes;
    private String stillPath;
    private String thumbnailUrl;
    private Double rating;
    private Long streamAssetId;
    private String playbackUrl;
    private AvailabilityStatus playbackAvailability;
}
