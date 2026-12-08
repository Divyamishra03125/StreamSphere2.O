package com.streamsphere.connect.dto;

import com.streamsphere.common.ContentType;

import java.util.List;

public record ConnectResponseDto(
        Long contentId,
        String title,
        ContentType contentType,
        String region,
        String availabilityStatus,
        List<ProviderAvailabilityDto> providers,
        String legalWatchUrl,
        String legalWatchSearchUrl,
        String disclaimer
) {}
