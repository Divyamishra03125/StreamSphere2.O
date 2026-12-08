package com.streamsphere.watchlist.controller;

import com.streamsphere.common.ApiResponse;
import com.streamsphere.common.ContentType;
import com.streamsphere.common.PagedResponse;
import com.streamsphere.watchlist.dto.WatchlistAddRequest;
import com.streamsphere.watchlist.dto.WatchlistItemDto;
import com.streamsphere.watchlist.service.WatchlistService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/watchlist")
@RequiredArgsConstructor
@Tag(name = "Watchlist", description = "Authenticated user persistent watchlist")
public class WatchlistController {

    private final WatchlistService watchlistService;

    @GetMapping
    @Operation(summary = "Get current user's watchlist")
    public ApiResponse<PagedResponse<WatchlistItemDto>> list(
            Authentication authentication,
            @RequestParam(required = false) ContentType type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size
    ) {
        return ApiResponse.ok(watchlistService.getWatchlist(authentication.getName(), type, page, size));
    }

    @PostMapping("/{contentId}")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add content to watchlist by path ID")
    public ApiResponse<WatchlistItemDto> addByPath(
            Authentication authentication,
            @PathVariable Long contentId
    ) {
        return ApiResponse.ok(watchlistService.addToWatchlist(authentication.getName(), contentId));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add content to watchlist via request body")
    public ApiResponse<WatchlistItemDto> addByBody(
            Authentication authentication,
            @RequestBody WatchlistAddRequest request
    ) {
        return ApiResponse.ok(watchlistService.addToWatchlist(authentication.getName(), request.resolvedContentId()));
    }

    @DeleteMapping("/{contentId}")
    @Operation(summary = "Remove content from watchlist")
    public ApiResponse<Map<String, String>> remove(
            Authentication authentication,
            @PathVariable Long contentId
    ) {
        watchlistService.removeFromWatchlist(authentication.getName(), contentId);
        return ApiResponse.message("Removed from watchlist");
    }

    @GetMapping("/check/{contentId}")
    @Operation(summary = "Check whether content is in current user's watchlist")
    public ApiResponse<Map<String, Boolean>> check(
            Authentication authentication,
            @PathVariable Long contentId
    ) {
        return ApiResponse.ok(Map.of("inWatchlist", watchlistService.isInWatchlist(authentication.getName(), contentId)));
    }
}
