package com.streamsphere.history.controller;

import com.streamsphere.common.ApiResponse;
import com.streamsphere.common.PagedResponse;
import com.streamsphere.history.dto.HistoryProgressRequest;
import com.streamsphere.history.dto.WatchHistoryDto;
import com.streamsphere.history.service.WatchHistoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/history")
@RequiredArgsConstructor
@Tag(name = "Watch History", description = "Authenticated playback progress and resume tracking")
public class WatchHistoryController {

    private final WatchHistoryService watchHistoryService;

    @GetMapping
    @Operation(summary = "Get current user's watch history")
    public ApiResponse<PagedResponse<WatchHistoryDto>> list(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size
    ) {
        return ApiResponse.ok(watchHistoryService.getHistory(authentication.getName(), page, size));
    }

    @PostMapping("/progress")
    @Operation(summary = "Record or update watch progress")
    public ApiResponse<WatchHistoryDto> saveProgress(
            Authentication authentication,
            @Valid @RequestBody HistoryProgressRequest request
    ) {
        return ApiResponse.ok(watchHistoryService.recordProgress(authentication.getName(), null, request));
    }

    @PutMapping("/{contentId}")
    @Operation(summary = "Update watch progress by content ID")
    public ApiResponse<WatchHistoryDto> updateByContentId(
            Authentication authentication,
            @PathVariable Long contentId,
            @Valid @RequestBody HistoryProgressRequest request
    ) {
        return ApiResponse.ok(watchHistoryService.recordProgress(authentication.getName(), contentId, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a watch history entry owned by current user")
    public ApiResponse<java.util.Map<String, String>> deleteEntry(
            Authentication authentication,
            @PathVariable Long id
    ) {
        watchHistoryService.deleteHistoryEntry(authentication.getName(), id);
        return ApiResponse.message("History entry deleted");
    }
}
