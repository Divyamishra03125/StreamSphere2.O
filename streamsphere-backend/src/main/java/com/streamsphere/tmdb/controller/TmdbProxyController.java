package com.streamsphere.tmdb.controller;

import com.streamsphere.tmdb.client.TmdbClient;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tmdb")
@RequiredArgsConstructor
@Tag(name = "TMDB Proxy", description = "Secure server-side proxy to TMDB endpoints (keeps API token private)")
public class TmdbProxyController {

    private final TmdbClient tmdbClient;

    @GetMapping("/discover/movie")
    @Operation(summary = "Discover movies via TMDB proxy")
    public ResponseEntity<Map<String, Object>> discoverMovies(
            @RequestParam(defaultValue = "hi") String with_original_language,
            @RequestParam(defaultValue = "1") int page
    ) {
        return respond(() -> tmdbClient.discoverMovies(with_original_language, page));
    }

    @GetMapping("/discover/tv")
    @Operation(summary = "Discover web series via TMDB proxy")
    public ResponseEntity<Map<String, Object>> discoverTv(
            @RequestParam(defaultValue = "hi") String with_original_language,
            @RequestParam(defaultValue = "1") int page
    ) {
        return respond(() -> tmdbClient.discoverSeries(with_original_language, page));
    }

    @GetMapping("/search/multi")
    public ResponseEntity<Map<String, Object>> searchMulti(
            @RequestParam String query,
            @RequestParam(defaultValue = "1") int page
    ) {
        return respond(() -> tmdbClient.searchMulti(query, page));
    }

    @GetMapping("/search/movie")
    public ResponseEntity<Map<String, Object>> searchMovie(
            @RequestParam String query,
            @RequestParam(defaultValue = "1") int page
    ) {
        return respond(() -> tmdbClient.searchMovies(query, page));
    }

    @GetMapping("/search/tv")
    public ResponseEntity<Map<String, Object>> searchTv(
            @RequestParam String query,
            @RequestParam(defaultValue = "1") int page
    ) {
        return respond(() -> tmdbClient.searchSeries(query, page));
    }

    @GetMapping("/search/person")
    public ResponseEntity<Map<String, Object>> searchPerson(
            @RequestParam String query,
            @RequestParam(defaultValue = "1") int page
    ) {
        return respond(() -> tmdbClient.searchPerson(query, page));
    }

    @GetMapping("/movie/{id}")
    public ResponseEntity<Map<String, Object>> movieDetails(@PathVariable long id) {
        return respond(() -> tmdbClient.getMovieDetails(id));
    }

    @GetMapping("/movie/{id}/credits")
    public ResponseEntity<Map<String, Object>> movieCredits(@PathVariable long id) {
        return respond(() -> tmdbClient.getMovieCredits(id));
    }

    @GetMapping("/movie/{id}/videos")
    public ResponseEntity<Map<String, Object>> movieVideos(@PathVariable long id) {
        return respond(() -> tmdbClient.getMovieVideos(id));
    }

    @GetMapping("/movie/{id}/watch/providers")
    public ResponseEntity<Map<String, Object>> movieProviders(@PathVariable long id) {
        return respond(() -> tmdbClient.getMovieWatchProviders(id));
    }

    @GetMapping("/tv/{id}")
    public ResponseEntity<Map<String, Object>> seriesDetails(@PathVariable long id) {
        return respond(() -> tmdbClient.getSeriesDetails(id));
    }

    @GetMapping("/tv/{id}/credits")
    public ResponseEntity<Map<String, Object>> seriesCredits(@PathVariable long id) {
        return respond(() -> tmdbClient.getSeriesCredits(id));
    }

    @GetMapping("/tv/{id}/season/{seasonNumber}")
    public ResponseEntity<Map<String, Object>> seasonDetails(@PathVariable long id, @PathVariable int seasonNumber) {
        return respond(() -> tmdbClient.getSeriesSeason(id, seasonNumber));
    }

    @GetMapping("/tv/{id}/watch/providers")
    public ResponseEntity<Map<String, Object>> seriesProviders(@PathVariable long id) {
        return respond(() -> tmdbClient.getSeriesWatchProviders(id));
    }

    @GetMapping("/person/{id}/movie_credits")
    public ResponseEntity<Map<String, Object>> personMovieCredits(@PathVariable long id) {
        return respond(() -> tmdbClient.getPersonMovieCredits(id));
    }

    @GetMapping("/person/{id}/tv_credits")
    public ResponseEntity<Map<String, Object>> personTvCredits(@PathVariable long id) {
        return respond(() -> tmdbClient.getPersonTvCredits(id));
    }

    private ResponseEntity<Map<String, Object>> respond(java.util.function.Supplier<Map<String, Object>> call) {
        if (!tmdbClient.isConfigured()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                    "configured", false,
                    "results", List.of(),
                    "message", "TMDB_ACCESS_TOKEN is not configured on this backend instance."
            ));
        }
        Map<String, Object> body = call.get();
        return ResponseEntity.ok(body != null ? body : Map.of("results", List.of()));
    }
}
