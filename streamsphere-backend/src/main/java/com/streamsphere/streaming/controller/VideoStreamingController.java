package com.streamsphere.streaming.controller;

import com.streamsphere.streaming.service.VideoStreamingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

@RestController
@RequestMapping("/api/stream")
@RequiredArgsConstructor
@Tag(name = "Video Streaming", description = "HTTP Byte-Range authorized video streaming")
public class VideoStreamingController {

    private final VideoStreamingService videoStreamingService;

    @GetMapping("/{assetId}")
    @Operation(summary = "Stream authorized video asset with HTTP 206 Byte-Range support")
    public ResponseEntity<StreamingResponseBody> stream(
            @PathVariable Long assetId,
            @RequestHeader(value = HttpHeaders.RANGE, required = false) String rangeHeader,
            @RequestParam(value = "playbackToken", required = false) String playbackToken,
            Authentication authentication
    ) {
        return videoStreamingService.streamAsset(assetId, rangeHeader, playbackToken, authentication, false);
    }

    @RequestMapping(value = "/{assetId}", method = RequestMethod.HEAD)
    @Operation(summary = "Fetch media size and range capabilities for authorized video asset")
    public ResponseEntity<StreamingResponseBody> head(
            @PathVariable Long assetId,
            @RequestHeader(value = HttpHeaders.RANGE, required = false) String rangeHeader,
            @RequestParam(value = "playbackToken", required = false) String playbackToken,
            Authentication authentication
    ) {
        return videoStreamingService.streamAsset(assetId, rangeHeader, playbackToken, authentication, true);
    }
}
