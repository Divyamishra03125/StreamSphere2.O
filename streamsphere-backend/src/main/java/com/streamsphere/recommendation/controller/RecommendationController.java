package com.streamsphere.recommendation.controller;

import com.streamsphere.common.ApiResponse;
import com.streamsphere.recommendation.entity.ContentInteraction.InteractionType;
import com.streamsphere.recommendation.service.RecommendationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/recommendations")
@RequiredArgsConstructor
@Tag(name = "Recommendations", description = "Personalized, similar, and watchlist-driven recommendations")
public class RecommendationController {

    private final RecommendationService recommendationService;

    @GetMapping
    @Operation(summary = "Get personalized recommendations for authenticated user or trending picks for guests")
    public ApiResponse<List<Map<String, Object>>> getPersonalized(
            @RequestParam(defaultValue = "16") int limit,
            Authentication authentication
    ) {
        String email = extractEmail(authentication);
        return ApiResponse.ok(recommendationService.getPersonalizedRecommendations(email, limit));
    }

    @GetMapping("/watchlist")
    @Operation(summary = "Get recommendations based on authenticated user's watchlist")
    public ApiResponse<List<Map<String, Object>>> getWatchlistBased(
            @RequestParam(defaultValue = "14") int limit,
            Authentication authentication
    ) {
        String email = extractEmail(authentication);
        return ApiResponse.ok(recommendationService.getWatchlistBasedRecommendations(email, limit));
    }

    @GetMapping("/similar/{contentId}")
    @Operation(summary = "Get similar movies or web series for a content ID")
    public ApiResponse<List<Map<String, Object>>> getSimilar(
            @PathVariable Long contentId,
            @RequestParam(defaultValue = "12") int limit
    ) {
        return ApiResponse.ok(recommendationService.getSimilarTitles(contentId, limit));
    }

    @PostMapping("/interactions")
    @Operation(summary = "Record user engagement event for personalization")
    public ApiResponse<Void> recordInteraction(
            @RequestBody Map<String, Object> body,
            Authentication authentication
    ) {
        String email = extractEmail(authentication);
        if (email != null && body.get("contentId") instanceof Number num && body.get("type") != null) {
            try {
                InteractionType type = InteractionType.valueOf(String.valueOf(body.get("type")).toUpperCase());
                recommendationService.recordInteraction(email, num.longValue(), type);
            } catch (IllegalArgumentException ignored) {
            }
        }
        return ApiResponse.ok(null);
    }

    private String extractEmail(Authentication auth) {
        return auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())
                ? auth.getName()
                : null;
    }
}
