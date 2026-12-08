package com.streamsphere.admin.dto;

import com.streamsphere.series.entity.SeriesStatus;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminSeriesRequest {
    private String externalSource;
    private String externalId;
    private String imdbId;
    @NotBlank(message = "Series title is required")
    private String title;
    private String originalTitle;
    private String overview;
    @NotBlank(message = "Original language is required")
    private String originalLanguage;
    private LocalDate releaseDate;
    private Integer releaseYear;
    private SeriesStatus seriesStatus;
    private Integer numberOfSeasons;
    private Integer numberOfEpisodes;
    private String creator;
    private String posterPath;
    private String backdropPath;
    private Double rating;
    private Integer voteCount;
    private String ratingSource;
    private Double popularity;
    private String trailerUrl;
    private String legalWatchUrl;
    private List<String> genres;
}
