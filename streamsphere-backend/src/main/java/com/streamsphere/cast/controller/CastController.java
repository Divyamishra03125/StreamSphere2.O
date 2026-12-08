package com.streamsphere.cast.controller;

import com.streamsphere.cast.dto.ActorFilmographyResponse;
import com.streamsphere.cast.dto.ActorSummaryDto;
import com.streamsphere.cast.service.CastService;
import com.streamsphere.common.ContentType;
import com.streamsphere.common.PagedResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/actors")
@RequiredArgsConstructor
@Tag(name = "Sphere Cast", description = "Single-actor search and verified acting credits across movies & web series")
public class CastController {

    private final CastService castService;

    @GetMapping
    @Operation(summary = "List actors paginated (ordered by credit count and popularity)")
    public PagedResponse<ActorSummaryDto> listActors(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size
    ) {
        return castService.listActors(page, size);
    }

    @GetMapping("/search")
    @Operation(summary = "Case-insensitive, alias-aware & typo-tolerant actor search")
    public Map<String, Object> searchActors(
            @RequestParam(name = "q", required = false) String q,
            @RequestParam(name = "query", required = false) String query,
            @RequestParam(defaultValue = "12") int limit
    ) {
        String term = q != null ? q : query;
        return Map.of("results", castService.searchActors(term, limit));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get actor profile details and credit breakdown")
    public ActorSummaryDto getActor(@PathVariable String id) {
        return castService.getActorDetails(id);
    }

    @GetMapping("/{id}/movies")
    @Operation(summary = "Get actor movie credits")
    public ActorFilmographyResponse getActorMovies(
            @PathVariable String id,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) Integer year,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size,
            @RequestParam(defaultValue = "true") boolean includeExternal
    ) {
        return castService.getActorFilmography(id, ContentType.MOVIE, null, language, genre, year, sort, page, size, includeExternal);
    }

    @GetMapping("/{id}/series")
    @Operation(summary = "Get actor series credits")
    public ActorFilmographyResponse getActorSeries(
            @PathVariable String id,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) Integer year,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size,
            @RequestParam(defaultValue = "true") boolean includeExternal
    ) {
        return castService.getActorFilmography(id, ContentType.SERIES, null, language, genre, year, sort, page, size, includeExternal);
    }

    @GetMapping("/{id}/credits")
    @Operation(summary = "Get unified deduplicated actor credits with filtering and sorting")
    public ActorFilmographyResponse getAllCredits(
            @PathVariable String id,
            @RequestParam(required = false) ContentType type,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) Integer year,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size,
            @RequestParam(defaultValue = "true") boolean includeExternal
    ) {
        return castService.getActorFilmography(id, type, category, language, genre, year, sort, page, size, includeExternal);
    }
}
