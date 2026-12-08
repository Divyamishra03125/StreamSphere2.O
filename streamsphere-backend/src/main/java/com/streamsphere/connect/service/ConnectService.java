package com.streamsphere.connect.service;

import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.connect.dto.ConnectResponseDto;
import com.streamsphere.connect.dto.ProviderAvailabilityDto;
import com.streamsphere.connect.dto.StreamingProviderDto;
import com.streamsphere.connect.entity.ContentAvailability;
import com.streamsphere.connect.entity.StreamingProvider;
import com.streamsphere.connect.repository.ContentAvailabilityRepository;
import com.streamsphere.connect.repository.StreamingProviderRepository;
import com.streamsphere.exception.InvalidRequestException;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.tmdb.client.TmdbClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class ConnectService {

    private final ContentRepository contentRepository;
    private final ContentAvailabilityRepository availabilityRepository;
    private final StreamingProviderRepository providerRepository;
    private final TmdbClient tmdbClient;
    private final ModelMapper modelMapper;

    @Transactional
    public ConnectResponseDto getConnectAvailability(Long contentId, String rawRegion) {
        String region = normalizeRegion(rawRegion);
        Content content = contentRepository.findByIdAndActiveTrue(contentId)
                .orElseThrow(() -> new ResourceNotFoundException("Content not found: " + contentId));

        List<ContentAvailability> stored = availabilityRepository.findByContentAndRegion(contentId, region);
        if (stored.isEmpty() && shouldTryLiveTmdbSync(content)) {
            stored = syncProvidersFromTmdb(content, region);
        }

        List<ProviderAvailabilityDto> providerDtos = stored.stream()
                .map(ca -> new ProviderAvailabilityDto(
                        ca.getProvider().getId(),
                        ca.getProvider().getExternalProviderId(),
                        ca.getProvider().getName(),
                        ca.getProvider().getLogoPath(),
                        ca.getAvailabilityType(),
                        ca.getViewingUrl(),
                        ca.getSource(),
                        ca.getCheckedAt()
                ))
                .toList();

        String status;
        if (!providerDtos.isEmpty()) {
            status = "AVAILABLE";
        } else if (content.getLegalWatchUrl() != null && !content.getLegalWatchUrl().isBlank()) {
            status = "EXTERNAL_LINK_AVAILABLE";
        } else {
            status = "UNKNOWN";
        }

        String disclaimer = providerDtos.isEmpty()
                ? "Verified regional OTT provider listings are not available for region " + region + ". StreamSphere never fabricates streaming availability."
                : "Provider availability reflects the most recent verified catalogue or TMDB Watch Providers lookup for region " + region + ".";

        return new ConnectResponseDto(
                content.getId(),
                content.getTitle(),
                content.getContentType(),
                region,
                status,
                providerDtos,
                content.getLegalWatchUrl(),
                content.getLegalWatchSearchUrl(),
                disclaimer
        );
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "providers", key = "#rawRegion ?: 'IN'")
    public List<StreamingProviderDto> listProviders(String rawRegion) {
        normalizeRegion(rawRegion);
        return providerRepository.findAll(Sort.by(Sort.Direction.ASC, "name")).stream()
                .map(p -> modelMapper.map(p, StreamingProviderDto.class))
                .toList();
    }

    private String normalizeRegion(String raw) {
        if (raw == null || raw.isBlank()) return "IN";
        String cleaned = raw.trim().toUpperCase(Locale.ROOT);
        if (!cleaned.matches("[A-Z]{2}")) {
            throw new InvalidRequestException("Region must be a valid 2-letter ISO country code (e.g. IN, US, GB).");
        }
        return cleaned;
    }

    private boolean shouldTryLiveTmdbSync(Content content) {
        if (!tmdbClient.isConfigured()) return false;
        if (!"TMDB".equalsIgnoreCase(content.getExternalSource())) return false;
        try {
            Long.parseLong(content.getExternalId());
            return true;
        } catch (NumberFormatException ex) {
            return false;
        }
    }

    @SuppressWarnings("unchecked")
    private List<ContentAvailability> syncProvidersFromTmdb(Content content, String region) {
        try {
            long tmdbId = Long.parseLong(content.getExternalId());
            Map<String, Object> raw = content.getContentType() == ContentType.SERIES
                    ? tmdbClient.getSeriesWatchProviders(tmdbId)
                    : tmdbClient.getMovieWatchProviders(tmdbId);

            if (raw == null || !(raw.get("results") instanceof Map<?, ?> results)) {
                return List.of();
            }
            Object regionObj = results.get(region);
            if (!(regionObj instanceof Map<?, ?> regionMap)) {
                return List.of();
            }

            String link = regionMap.get("link") != null ? String.valueOf(regionMap.get("link")) : null;
            List<ContentAvailability> saved = new ArrayList<>();
            Map<String, ContentAvailability.AvailabilityType> buckets = Map.of(
                    "flatrate", ContentAvailability.AvailabilityType.SUBSCRIPTION,
                    "free", ContentAvailability.AvailabilityType.FREE,
                    "ads", ContentAvailability.AvailabilityType.ADS,
                    "rent", ContentAvailability.AvailabilityType.RENT,
                    "buy", ContentAvailability.AvailabilityType.PURCHASE
            );

            for (Map.Entry<String, ContentAvailability.AvailabilityType> bucket : buckets.entrySet()) {
                Object listObj = regionMap.get(bucket.getKey());
                if (!(listObj instanceof List<?> list)) continue;

                for (Object itemObj : list) {
                    if (!(itemObj instanceof Map<?, ?> pMap)) continue;
                    String name = pMap.get("provider_name") != null ? String.valueOf(pMap.get("provider_name")) : null;
                    if (name == null || name.isBlank()) continue;

                    Integer extId = pMap.get("provider_id") instanceof Number n ? n.intValue() : null;
                    String logoPath = pMap.get("logo_path") != null
                            ? tmdbClient.buildImageUrl(String.valueOf(pMap.get("logo_path")), "w154")
                            : null;

                    StreamingProvider provider = resolveProvider(extId, name, logoPath);
                    ContentAvailability ca = ContentAvailability.builder()
                            .content(content)
                            .provider(provider)
                            .countryCode(region)
                            .availabilityType(bucket.getValue())
                            .viewingUrl(link)
                            .source("TMDB_WATCH_PROVIDERS")
                            .checkedAt(Instant.now())
                            .build();
                    saved.add(availabilityRepository.save(ca));
                }
            }
            return saved;
        } catch (Exception ex) {
            log.warn("Failed to sync TMDB watch providers for content {}: {}", content.getId(), ex.getMessage());
            return List.of();
        }
    }

    private StreamingProvider resolveProvider(Integer extId, String name, String logoPath) {
        if (extId != null) {
            Optional<StreamingProvider> byExt = providerRepository.findByExternalProviderId(extId);
            if (byExt.isPresent()) return byExt.get();
        }
        return providerRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> providerRepository.save(StreamingProvider.builder()
                        .externalProviderId(extId)
                        .name(name.trim())
                        .logoPath(logoPath)
                        .build()));
    }
}
