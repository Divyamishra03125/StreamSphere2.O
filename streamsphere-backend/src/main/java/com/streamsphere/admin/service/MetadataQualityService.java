package com.streamsphere.admin.service;

import com.streamsphere.ai.repository.AiConversationRepository;
import com.streamsphere.auth.service.PasswordRecoveryService;
import com.streamsphere.cast.entity.Actor;
import com.streamsphere.cast.repository.ActorRepository;
import com.streamsphere.cast.repository.CastCreditRepository;
import com.streamsphere.catalogue.entity.CatalogueSyncLog;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.repository.CatalogueSyncLogRepository;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.config.AiProperties;
import com.streamsphere.tmdb.client.TmdbClient;
import com.streamsphere.user.repository.UserRepository;
import com.streamsphere.verdict.repository.VerdictRepository;
import com.streamsphere.watchlist.repository.WatchlistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
public class MetadataQualityService {

    private static final Set<String> FORBIDDEN_STRINGS = Set.of(
            "synopsis metadata pending enrichment",
            "synopsis metadata pending enrichment.",
            "data not enriched",
            "undefined",
            "null",
            "api response missing"
    );

    private final ContentRepository contentRepository;
    private final ActorRepository actorRepository;
    private final CastCreditRepository castCreditRepository;
    private final UserRepository userRepository;
    private final WatchlistRepository watchlistRepository;
    private final AiConversationRepository aiConversationRepository;
    private final VerdictRepository verdictRepository;
    private final CatalogueSyncLogRepository syncLogRepository;
    private final PasswordRecoveryService passwordRecoveryService;
    private final TmdbClient tmdbClient;
    private final AiProperties aiProperties;

    @Transactional(readOnly = true)
    public Map<String, Object> getFullDashboardStats() {
        List<Content> active = contentRepository.findAllActiveWithGenres();
        long totalMovies = active.stream().filter(c -> c.getContentType() == ContentType.MOVIE).count();
        long totalSeries = active.stream().filter(c -> c.getContentType() == ContentType.SERIES).count();

        long missingPosters = active.stream().filter(c -> isBlank(c.getPosterPath())).count();
        long missingBackdrops = active.stream().filter(c -> isBlank(c.getBackdropPath())).count();
        long missingSynopses = active.stream().filter(c -> isBlank(c.getOverview()) || isForbidden(c.getOverview())).count();

        long failedSyncJobs = syncLogRepository.findTop20ByOrderByStartedAtDesc().stream()
                .filter(l -> "FAILED".equalsIgnoreCase(l.getStatus()) || (l.getFailedCount() > 0 && l.getInsertedCount() == 0))
                .count();

        long pendingRecovery = 0L;
        try {
            pendingRecovery = passwordRecoveryService.getRecoveryStats().pending();
        } catch (Exception ignored) {
        }

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalMovies", totalMovies);
        stats.put("totalSeries", totalSeries);
        stats.put("totalActors", actorRepository.count());
        stats.put("totalActingCredits", castCreditRepository.count());
        stats.put("totalUsers", userRepository.count());
        stats.put("totalWatchlistItems", watchlistRepository.count());
        stats.put("totalAiConversations", aiConversationRepository.count());
        stats.put("totalVerdicts", verdictRepository.count());
        stats.put("missingPostersCount", missingPosters);
        stats.put("missingBackdropsCount", missingBackdrops);
        stats.put("missingSynopsesCount", missingSynopses);
        stats.put("failedSyncJobsCount", failedSyncJobs);
        stats.put("pendingRecoveryRequests", pendingRecovery);
        stats.put("tmdbConfigured", tmdbClient.isConfigured());
        stats.put("aiEnabled", aiProperties.isEnabled());
        return stats;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getMetadataQualityReport() {
        List<Content> active = contentRepository.findAllActiveWithGenres();
        long totalContents = active.size();
        long totalMovies = active.stream().filter(c -> c.getContentType() == ContentType.MOVIE).count();
        long totalSeries = active.stream().filter(c -> c.getContentType() == ContentType.SERIES).count();

        long missingPosters = 0;
        long missingBackdrops = 0;
        long missingSynopses = 0;
        long placeholderSynopses = 0;
        List<Map<String, Object>> incompleteSamples = new ArrayList<>();

        for (Content c : active) {
            boolean missPoster = isBlank(c.getPosterPath());
            boolean missBackdrop = isBlank(c.getBackdropPath());
            boolean forbidden = isForbidden(c.getOverview());
            boolean missOverview = isBlank(c.getOverview()) || forbidden;

            if (missPoster) missingPosters++;
            if (missBackdrop) missingBackdrops++;
            if (missOverview) missingSynopses++;
            if (forbidden) placeholderSynopses++;

            if ((missPoster || missOverview) && incompleteSamples.size() < 15) {
                incompleteSamples.add(Map.of(
                        "id", c.getId(),
                        "title", c.getTitle(),
                        "contentType", c.getContentType().name(),
                        "language", c.getOriginalLanguage(),
                        "missingPoster", missPoster,
                        "missingBackdrop", missBackdrop,
                        "missingSynopsis", missOverview
                ));
            }
        }

        long contentsWithCast = castCreditRepository.countDistinctContentsWithCast();
        long contentsWithoutCast = Math.max(0L, totalContents - contentsWithCast);
        long missingActorPhotos = actorRepository.findActorsMissingPhotos().size();

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("totalContents", totalContents);
        report.put("totalMovies", totalMovies);
        report.put("totalSeries", totalSeries);
        report.put("totalActors", actorRepository.count());
        report.put("totalActingCredits", castCreditRepository.count());
        report.put("missingPostersCount", missingPosters);
        report.put("missingBackdropsCount", missingBackdrops);
        report.put("missingSynopsesCount", missingSynopses);
        report.put("placeholderSynopsesCount", placeholderSynopses);
        report.put("contentsWithoutCastCount", contentsWithoutCast);
        report.put("missingActorsPhotosCount", missingActorPhotos);
        report.put("tmdbConfigured", tmdbClient.isConfigured());
        report.put("incompleteSamples", incompleteSamples);
        report.put("recentSyncLogs", syncLogRepository.findTop20ByOrderByStartedAtDesc());
        return report;
    }

    @Transactional
    @CacheEvict(value = {"movies", "series", "actors", "catalogueStats"}, allEntries = true)
    public Map<String, Object> retryEnrichment(int limit) {
        int safeLimit = Math.min(50, Math.max(1, limit));
        List<Content> active = contentRepository.findAllActiveWithGenres();

        int cleanedPlaceholders = 0;
        int enrichedContents = 0;
        int enrichedActorPhotos = 0;
        int failedCount = 0;

        for (Content c : active) {
            if (isForbidden(c.getOverview())) {
                c.setOverview(null);
                c.setMetadataUpdatedAt(Instant.now());
                contentRepository.save(c);
                cleanedPlaceholders++;
            }
        }

        if (tmdbClient.isConfigured()) {
            int processed = 0;
            for (Content c : active) {
                if (processed >= safeLimit) break;
                if (!"TMDB".equalsIgnoreCase(c.getExternalSource())) continue;
                boolean needsWork = isBlank(c.getOverview()) || isBlank(c.getPosterPath()) || isBlank(c.getBackdropPath());
                if (!needsWork) continue;
                processed++;
                try {
                    long tmdbId = Long.parseLong(c.getExternalId());
                    Map<String, Object> details = c.getContentType() == ContentType.SERIES
                            ? tmdbClient.getSeriesDetails(tmdbId)
                            : tmdbClient.getMovieDetails(tmdbId);
                    if (details != null) {
                        boolean changed = false;
                        if (isBlank(c.getOverview()) && details.get("overview") != null) {
                            String ov = String.valueOf(details.get("overview")).trim();
                            if (!ov.isBlank() && !isForbidden(ov)) {
                                c.setOverview(ov);
                                changed = true;
                            }
                        }
                        if (isBlank(c.getPosterPath()) && details.get("poster_path") != null) {
                            c.setPosterPath(tmdbClient.buildImageUrl(String.valueOf(details.get("poster_path")), "w500"));
                            changed = true;
                        }
                        if (isBlank(c.getBackdropPath()) && details.get("backdrop_path") != null) {
                            c.setBackdropPath(tmdbClient.buildImageUrl(String.valueOf(details.get("backdrop_path")), "original"));
                            changed = true;
                        }
                        if (changed) {
                            c.setMetadataUpdatedAt(Instant.now());
                            contentRepository.save(c);
                            enrichedContents++;
                        }
                    }
                } catch (Exception ex) {
                    failedCount++;
                }
            }

            List<Actor> missingPhotos = actorRepository.findActorsMissingPhotos();
            int actorProc = 0;
            for (Actor actor : missingPhotos) {
                if (actorProc >= safeLimit) break;
                if (!"TMDB".equalsIgnoreCase(actor.getExternalSource())) continue;
                actorProc++;
                try {
                    long personId = Long.parseLong(actor.getExternalId());
                    Map<String, Object> details = tmdbClient.getPersonDetails(personId);
                    if (details != null && details.get("profile_path") != null) {
                        actor.setProfilePath(tmdbClient.buildImageUrl(String.valueOf(details.get("profile_path")), "w500"));
                        actorRepository.save(actor);
                        enrichedActorPhotos++;
                    }
                } catch (Exception ex) {
                    failedCount++;
                }
            }
        }

        CatalogueSyncLog logEntry = syncLogRepository.save(CatalogueSyncLog.builder()
                .syncType(tmdbClient.isConfigured() ? "METADATA_RETRY_ENRICHMENT" : "LOCAL_PLACEHOLDER_CLEANUP")
                .status(failedCount > 0 && enrichedContents == 0 ? "PARTIAL" : "COMPLETED")
                .completedAt(Instant.now())
                .fetchedCount(enrichedContents + enrichedActorPhotos)
                .updatedCount(enrichedContents + enrichedActorPhotos + cleanedPlaceholders)
                .failedCount(failedCount)
                .errorSummary(tmdbClient.isConfigured()
                        ? null
                        : "TMDB_ACCESS_TOKEN not configured; cleaned local placeholder strings only.")
                .build());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("syncLogId", logEntry.getId());
        result.put("tmdbConfigured", tmdbClient.isConfigured());
        result.put("cleanedPlaceholders", cleanedPlaceholders);
        result.put("enrichedContents", enrichedContents);
        result.put("enrichedActorPhotos", enrichedActorPhotos);
        result.put("failedCount", failedCount);
        result.put("message", tmdbClient.isConfigured()
                ? "Enrichment run completed."
                : "Cleaned any stale placeholder metadata. Configure TMDB_ACCESS_TOKEN in backend .env to backfill missing TMDB posters/synopses/photos.");
        return result;
    }

    private boolean isBlank(String val) {
        return val == null || val.isBlank();
    }

    private boolean isForbidden(String val) {
        if (val == null) return false;
        return FORBIDDEN_STRINGS.contains(val.trim().toLowerCase(Locale.ROOT));
    }
}
