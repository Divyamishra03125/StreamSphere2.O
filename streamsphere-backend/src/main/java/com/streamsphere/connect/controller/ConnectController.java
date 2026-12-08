package com.streamsphere.connect.controller;

import com.streamsphere.common.ApiResponse;
import com.streamsphere.connect.dto.ConnectResponseDto;
import com.streamsphere.connect.dto.StreamingProviderDto;
import com.streamsphere.connect.service.ConnectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Sphere Connect", description = "Verified regional OTT streaming platform availability")
public class ConnectController {

    private final ConnectService connectService;

    @GetMapping("/connect/{contentId}")
    @Operation(summary = "Get legal streaming providers for a movie or web series by region")
    public ApiResponse<ConnectResponseDto> getAvailability(
            @PathVariable Long contentId,
            @RequestParam(defaultValue = "IN") String region
    ) {
        return ApiResponse.ok(connectService.getConnectAvailability(contentId, region));
    }

    @GetMapping("/providers")
    @Operation(summary = "List known legal streaming providers")
    public ApiResponse<List<StreamingProviderDto>> listProviders(
            @RequestParam(required = false, defaultValue = "IN") String region
    ) {
        return ApiResponse.ok(connectService.listProviders(region));
    }
}
