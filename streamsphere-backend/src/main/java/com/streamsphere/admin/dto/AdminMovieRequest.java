package com.streamsphere.admin.dto;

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
public class AdminMovieRequest {
    private String externalSource;
    private String externalId;
    private String imdbId;
    @NotBlank(message = "Movie title is required")
    private String title;
    private String originalTitle;
    private String overview;
    @NotBlank(message = "Original language is required")
    private String originalLanguage;
    private LocalDate releaseDate;
    private Integer releaseYear;
    private Integer runtimeMinutes;
    private String director;
    private String certification;
    private String posterPath;
    private String backdropPath;
    private Double rating;
    private Integer voteCount;
    private String ratingSource;
    private Double popularity;
    private String trailerUrl;
    private String legalWatchUrl;
    private String licenseInformation;
    private List<String> genres;
}
