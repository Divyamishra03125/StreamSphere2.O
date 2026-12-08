package com.streamsphere.series.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SeasonDto {
    private Long id;
    private Long seriesId;
    private Integer seasonNumber;
    private String seasonTitle;
    private String overview;
    private Integer releaseYear;
    private String posterPath;
    private Integer episodeCount;
    private List<EpisodeDto> episodes;
}
