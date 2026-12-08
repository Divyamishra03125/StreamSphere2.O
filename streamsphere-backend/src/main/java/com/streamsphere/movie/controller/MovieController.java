package com.streamsphere.movie.controller;

import com.streamsphere.cast.dto.ActorSummaryDto;
import com.streamsphere.common.PagedResponse;
import com.streamsphere.movie.dto.MovieDetailsDto;
import com.streamsphere.movie.dto.MovieSummaryDto;
import com.streamsphere.movie.service.MovieService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/movies")
@RequiredArgsConstructor
@Tag(name = "Movies", description = "Verified movie catalogue discovery, filtering, and details")
public class MovieController {

    private final MovieService movieService;

    @GetMapping
    @Operation(summary = "Browse and filter paginated movies")
    public PagedResponse<MovieSummaryDto> getMovies(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) Integer yearFrom,
            @RequestParam(required = false) Integer yearTo,
            @RequestParam(required = false) Double minRating,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size,
            @RequestParam(defaultValue = "popularity,desc") String sort,
            @AuthenticationPrincipal UserDetails principal
    ) {
        return movieService.getMovies(q, language, genre, yearFrom, yearTo, minRating, page, size, sort,
                principal != null ? principal.getUsername() : null);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get detailed metadata for a single movie")
    public MovieDetailsDto getMovieById(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails principal
    ) {
        return movieService.getMovieById(id, principal != null ? principal.getUsername() : null);
    }

    @GetMapping("/trending")
    public PagedResponse<MovieSummaryDto> getTrending(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size,
            @AuthenticationPrincipal UserDetails principal
    ) {
        return movieService.getMovies(null, null, null, null, null, null, page, size, "popularity,desc",
                principal != null ? principal.getUsername() : null);
    }

    @GetMapping("/popular")
    public PagedResponse<MovieSummaryDto> getPopular(
            @RequestParam(required = false) String language,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size,
            @AuthenticationPrincipal UserDetails principal
    ) {
        return movieService.getMovies(null, language, null, null, null, null, page, size, "popularity,desc",
                principal != null ? principal.getUsername() : null);
    }

    @GetMapping("/top-rated")
    public PagedResponse<MovieSummaryDto> getTopRated(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size,
            @AuthenticationPrincipal UserDetails principal
    ) {
        return movieService.getMovies(null, null, null, null, null, 7.5, page, size, "rating,desc",
                principal != null ? principal.getUsername() : null);
    }

    @GetMapping("/latest")
    public PagedResponse<MovieSummaryDto> getLatest(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size,
            @AuthenticationPrincipal UserDetails principal
    ) {
        return movieService.getMovies(null, null, null, 2020, null, null, page, size, "releaseYear,desc",
                principal != null ? principal.getUsername() : null);
    }

    @GetMapping("/{id}/similar")
    public List<MovieSummaryDto> getSimilar(
            @PathVariable Long id,
            @RequestParam(defaultValue = "8") int limit,
            @AuthenticationPrincipal UserDetails principal
    ) {
        return movieService.getSimilarMovies(id, limit, principal != null ? principal.getUsername() : null);
    }

    @GetMapping("/{id}/cast")
    public List<ActorSummaryDto> getCast(@PathVariable Long id, @AuthenticationPrincipal UserDetails principal) {
        return movieService.getMovieById(id, principal != null ? principal.getUsername() : null).castDetails();
    }

    @GetMapping("/{id}/trailers")
    public List<String> getTrailers(@PathVariable Long id) {
        return movieService.getTrailers(id);
    }
}
