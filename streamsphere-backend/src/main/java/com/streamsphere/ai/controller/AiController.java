package com.streamsphere.ai.controller;

import com.streamsphere.ai.dto.AiChatConversationDto;
import com.streamsphere.ai.dto.AiRecommendRequest;
import com.streamsphere.ai.dto.AiRecommendResponse;
import com.streamsphere.ai.service.AiRecommendationService;
import com.streamsphere.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@Tag(name = "Sphere AI", description = "Conversational & catalogue-grounded AI discovery assistant")
public class AiController {

    private final AiRecommendationService aiRecommendationService;

    @PostMapping("/recommend")
    @Operation(summary = "Recommend verified movies and web series using Sphere AI")
    public ApiResponse<AiRecommendResponse> recommend(
            @Valid @RequestBody AiRecommendRequest request,
            Authentication authentication
    ) {
        String email = extractEmail(authentication);
        return ApiResponse.ok(aiRecommendationService.recommend(request, email));
    }

    @PostMapping("/chat")
    @Operation(summary = "Conversational Sphere AI chat turn with multi-turn session persistence")
    public ApiResponse<AiRecommendResponse> chat(
            @Valid @RequestBody AiRecommendRequest request,
            Authentication authentication
    ) {
        String email = extractEmail(authentication);
        return ApiResponse.ok(aiRecommendationService.recommend(request, email));
    }

    @GetMapping("/conversations")
    @Operation(summary = "List authenticated user's Sphere AI conversation history")
    public ApiResponse<List<AiChatConversationDto>> listConversations(Authentication authentication) {
        String email = extractEmail(authentication);
        return ApiResponse.ok(aiRecommendationService.listUserConversations(email));
    }

    @GetMapping("/conversations/{sessionToken}")
    @Operation(summary = "Get a Sphere AI conversation and messages by session token")
    public ApiResponse<AiChatConversationDto> getConversation(
            @PathVariable String sessionToken,
            Authentication authentication
    ) {
        String email = extractEmail(authentication);
        return ApiResponse.ok(aiRecommendationService.getConversation(sessionToken, email));
    }

    @DeleteMapping("/conversations/{sessionToken}")
    @Operation(summary = "Delete a Sphere AI conversation session")
    public ApiResponse<java.util.Map<String, String>> deleteConversation(
            @PathVariable String sessionToken,
            Authentication authentication
    ) {
        String email = extractEmail(authentication);
        aiRecommendationService.deleteConversation(sessionToken, email);
        return ApiResponse.message("Conversation deleted");
    }

    private String extractEmail(Authentication auth) {
        return auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())
                ? auth.getName()
                : null;
    }
}
