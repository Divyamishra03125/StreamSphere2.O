package com.streamsphere.verdict.controller;

import com.streamsphere.common.ApiResponse;
import com.streamsphere.verdict.dto.VerdictDto;
import com.streamsphere.verdict.service.VerdictService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/verdicts")
@RequiredArgsConstructor
@Tag(name = "Sphere Verdict", description = "Spoiler-free metadata and AI verdicts")
public class VerdictController {

    private final VerdictService verdictService;

    @GetMapping("/popular")
    @Operation(summary = "Get popular movies and web series for Sphere Verdict discovery")
    public ApiResponse<List<Map<String, Object>>> getPopularVerdicts(
            @RequestParam(defaultValue = "18") int limit
    ) {
        return ApiResponse.ok(verdictService.getPopularVerdicts(limit));
    }

    @GetMapping("/{contentId}")
    @Operation(summary = "Get cached or metadata-based spoiler-free verdict for content")
    public ApiResponse<VerdictDto> getVerdict(@PathVariable Long contentId) {
        return ApiResponse.ok(verdictService.getVerdict(contentId));
    }

    @PostMapping("/{contentId}/generate")
    @Operation(summary = "Generate or refresh a spoiler-free verdict")
    public ApiResponse<VerdictDto> generateVerdict(
            @PathVariable Long contentId,
            @RequestParam(defaultValue = "false") boolean refresh
    ) {
        return ApiResponse.ok(verdictService.generateVerdict(contentId, refresh));
    }
}
