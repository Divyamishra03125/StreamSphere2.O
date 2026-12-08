package com.streamsphere.connect.dto;

import com.streamsphere.connect.entity.ContentAvailability;

import java.time.Instant;

public record ProviderAvailabilityDto(
        Long providerId,
        Integer externalProviderId,
        String name,
        String logoPath,
        ContentAvailability.AvailabilityType availabilityType,
        String viewingUrl,
        String source,
        Instant checkedAt
) {}
