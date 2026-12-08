package com.streamsphere.catalogue.controller;

import com.streamsphere.catalogue.dto.SearchControllerResult;
import com.streamsphere.catalogue.service.UnifiedSearchService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
@Tag(name = "Search", description = "Unified typo-tolerant search across movies, web series, and actors")
public class SearchController {

    private final UnifiedSearchService unifiedSearchService;

    @GetMapping
    @Operation(summary = "Search across movies, web series, and actors with typo tolerance")
    public SearchControllerResult search(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "ALL") String type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return unifiedSearchService.search(q, type, page, size);
    }

    @GetMapping("/suggestions")
    @Operation(summary = "Grouped autocomplete suggestions across movies, web series, actors, and genres")
    public Map<String, Object> suggestions(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "6") int limit
    ) {
        return unifiedSearchService.getSuggestions(q, limit);
    }
}
