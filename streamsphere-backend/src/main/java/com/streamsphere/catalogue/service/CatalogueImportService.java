package com.streamsphere.catalogue.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.streamsphere.cast.entity.Actor;
import com.streamsphere.catalogue.entity.CatalogueSyncLog;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.catalogue.repository.CatalogueSyncLogRepository;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.tmdb.client.TmdbClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.core.io.ClassPathResource;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Service
@RequiredArgsConstructor
public class CatalogueImportService {

    public record ImportJobStatus(
            String jobId,
            String status,
            String syncType,
            int fetched,
            int inserted,
            int updated,
            int skipped,
            int failed,
            Instant startedAt,
            Instant completedAt,
            String message
    ) {}

    private final ObjectMapper objectMapper;
    private final ContentRepository contentRepository;
    private final CatalogueSyncLogRepository syncLogRepository;
    private final CatalogueUpsertHelper upsertHelper;
    private final TmdbClient tmdbClient;

    private final Map<String, ImportJobStatus> activeJobs = new ConcurrentHashMap<>();
    private final AtomicBoolean importRunning = new AtomicBoolean(false);

    public ImportJobStatus getJobStatus(String jobId) {
        return activeJobs.get(jobId);
    }

    @CacheEvict(value = {"movies", "series", "actors", "genres", "catalogueStats"}, allEntries = true)
    public CatalogueSyncLog importBundledCatalogue() {
        CatalogueSyncLog logEntry = syncLogRepository.save(CatalogueSyncLog.builder()
                .syncType("BUNDLED_CATALOGUE_IMPORT")
                .status("RUNNING")
                .build());

        Map<String, Genre> genreCache = new HashMap<>();
        Map<String, Actor> actorCache = new HashMap<>();
        int fetched = 0, inserted = 0, updated = 0, skipped = 0, failed = 0;

        try {
            // 1. Pre-load actor images/external IDs from actors.json
            ClassPathResource actorsRes = new ClassPathResource("catalogue/actors.json");
            if (actorsRes.exists()) {
                try (InputStream is = actorsRes.getInputStream()) {
                    List<Map<String, Object>> actorList = objectMapper.readValue(is, new TypeReference<>() {});
                    for (Map<String, Object> a : actorList) {
                        String name = a.get("name") != null ? String.valueOf(a.get("name")) : null;
                        String tmdbId = a.get("tmdbId") != null ? String.valueOf(a.get("tmdbId")) : null;
                        String img = a.get("imageUrl") != null ? String.valueOf(a.get("imageUrl")) : null;
                        upsertHelper.getOrCreateActor(
                                tmdbId != null ? "TMDB" : "CATALOGUE", tmdbId, name, img, actorCache);
                    }
                }
            }

            // 2. Import movies.json
            ClassPathResource moviesRes = new ClassPathResource("catalogue/movies.json");
            if (moviesRes.exists()) {
                try (InputStream is = moviesRes.getInputStream()) {
                    List<Map<String, Object>> movies = objectMapper.readValue(is, new TypeReference<>() {});
                    fetched += movies.size();
                    for (Map<String, Object> m : movies) {
                        try {
                            boolean wasInsert = upsertHelper.upsertMovieFromMap(m, genreCache, actorCache);
                            if (wasInsert) inserted++;
                            else updated++;
                        } catch (Exception ex) {
                            failed++;
                        }
                    }
                }
            }

            // 3. Import webSeries.json + seasons.json + episodes.json
            Map<String, List<Map<String, Object>>> seasonsMap = loadMapResource("catalogue/seasons.json");
            Map<String, List<Map<String, Object>>> episodesMap = loadMapResource("catalogue/episodes.json");

            ClassPathResource seriesRes = new ClassPathResource("catalogue/webSeries.json");
            if (seriesRes.exists()) {
                try (InputStream is = seriesRes.getInputStream()) {
                    List<Map<String, Object>> seriesList = objectMapper.readValue(is, new TypeReference<>() {});
                    fetched += seriesList.size();
                    for (Map<String, Object> s : seriesList) {
                        try {
                            Content seriesContent = upsertHelper.upsertSeriesFromMap(s, genreCache, actorCache);
                            if (seriesContent == null) {
                                skipped++;
                                continue;
                            }
                            inserted++;
                            String rawSeriesId = String.valueOf(s.get("id"));
                            for (Map<String, Object> sn : seasonsMap.getOrDefault(rawSeriesId, List.of())) {
                                String seasonId = String.valueOf(sn.get("id"));
                                upsertHelper.attachSeasonAndEpisodes(
                                        seriesContent, sn, episodesMap.getOrDefault(seasonId, List.of()));
                            }
                        } catch (Exception ex) {
                            failed++;
                        }
                    }
                }
            }

            logEntry.setStatus("COMPLETED");
            logEntry.setCompletedAt(Instant.now());
            logEntry.setFetchedCount(fetched);
            logEntry.setInsertedCount(inserted);
            logEntry.setUpdatedCount(updated);
            logEntry.setSkippedCount(skipped);
            logEntry.setFailedCount(failed);
            log.info("Bundled catalogue import completed: fetched={}, inserted={}, updated={}, failed={}",
                    fetched, inserted, updated, failed);
        } catch (Exception ex) {
            logEntry.setStatus("FAILED");
            logEntry.setCompletedAt(Instant.now());
            logEntry.setErrorSummary(ex.getMessage());
            log.error("Bundled catalogue import failed", ex);
        }

        return syncLogRepository.save(logEntry);
    }

    public ImportJobStatus startTmdbImportJob(ContentType contentType, String languageCode, int targetCount) {
        if (!importRunning.compareAndSet(false, true)) {
            throw new IllegalStateException("Another catalogue import job is currently running.");
        }
        String jobId = UUID.randomUUID().toString();
        ImportJobStatus initial = new ImportJobStatus(
                jobId, "STARTED", "TMDB_" + contentType + "_" + languageCode,
                0, 0, 0, 0, 0, Instant.now(), null, "Import job queued."
        );
        activeJobs.put(jobId, initial);
        runTmdbImportAsync(jobId, contentType, languageCode, targetCount);
        return initial;
    }

    @Async
    @CacheEvict(value = {"movies", "series", "actors", "genres", "catalogueStats"}, allEntries = true)
    public void runTmdbImportAsync(String jobId, ContentType contentType, String languageCode, int targetCount) {
        CatalogueSyncLog logEntry = syncLogRepository.save(CatalogueSyncLog.builder()
                .syncType("TMDB_" + contentType + "_" + languageCode)
                .status("RUNNING")
                .build());
        int fetched = 0, inserted = 0, updated = 0, skipped = 0, failed = 0;

        try {
            if (!tmdbClient.isConfigured()) {
                ImportJobStatus fallback = new ImportJobStatus(
                        jobId, "SKIPPED_NO_KEY", logEntry.getSyncType(), 0, 0, 0, 0, 0,
                        logEntry.getStartedAt(), Instant.now(),
                        "TMDB_ACCESS_TOKEN not configured; existing PostgreSQL catalogue preserved."
                );
                activeJobs.put(jobId, fallback);
                logEntry.setStatus("SKIPPED_NO_KEY");
                logEntry.setCompletedAt(Instant.now());
                logEntry.setErrorSummary(fallback.message());
                syncLogRepository.save(logEntry);
                return;
            }

            Map<String, Genre> genreCache = new HashMap<>();
            Map<String, Actor> actorCache = new HashMap<>();
            int page = 1;
            while (fetched < targetCount && page <= 25) {
                Map<String, Object> body = contentType == ContentType.MOVIE
                        ? tmdbClient.discoverMovies(languageCode, page)
                        : tmdbClient.discoverSeries(languageCode, page);
                Object resultsObj = body != null ? body.get("results") : null;
                if (!(resultsObj instanceof List<?> results) || results.isEmpty()) break;

                for (Object itemObj : results) {
                    if (!(itemObj instanceof Map<?, ?> item)) continue;
                    fetched++;
                    try {
                        Map<String, Object> normalized = normalizeTmdbDiscoverItem(item, contentType);
                        if (contentType == ContentType.MOVIE) {
                            boolean ins = upsertHelper.upsertMovieFromMap(normalized, genreCache, actorCache);
                            if (ins) inserted++;
                            else updated++;
                        } else {
                            upsertHelper.upsertSeriesFromMap(normalized, genreCache, actorCache);
                            inserted++;
                        }
                    } catch (Exception ex) {
                        failed++;
                    }
                    if (fetched >= targetCount) break;
                }
                page++;
            }

            ImportJobStatus done = new ImportJobStatus(
                    jobId, "COMPLETED", logEntry.getSyncType(), fetched, inserted, updated, skipped, failed,
                    logEntry.getStartedAt(), Instant.now(), "TMDB discovery import completed."
            );
            activeJobs.put(jobId, done);
            logEntry.setStatus("COMPLETED");
            logEntry.setCompletedAt(Instant.now());
            logEntry.setFetchedCount(fetched);
            logEntry.setInsertedCount(inserted);
            logEntry.setUpdatedCount(updated);
            logEntry.setFailedCount(failed);
            syncLogRepository.save(logEntry);
        } finally {
            importRunning.set(false);
        }
    }

    private Map<String, Object> normalizeTmdbDiscoverItem(Map<?, ?> raw, ContentType type) {
        Map<String, Object> map = new HashMap<>();
        map.put("tmdbId", raw.get("id"));
        map.put("title", type == ContentType.MOVIE ? raw.get("title") : raw.get("name"));
        map.put("originalTitle", type == ContentType.MOVIE ? raw.get("original_title") : raw.get("original_name"));
        map.put("description", raw.get("overview"));
        map.put("language", mapIsoLang(String.valueOf(raw.get("original_language"))));
        String dateStr = String.valueOf(type == ContentType.MOVIE ? raw.get("release_date") : raw.get("first_air_date"));
        if (dateStr != null && dateStr.length() >= 4 && !dateStr.equals("null")) {
            map.put("releaseDate", dateStr);
            map.put("releaseYear", Integer.parseInt(dateStr.substring(0, 4)));
        }
        map.put("posterUrl", tmdbClient.buildImageUrl(raw.get("poster_path") != null ? String.valueOf(raw.get("poster_path")) : null, "w500"));
        map.put("backdropUrl", tmdbClient.buildImageUrl(raw.get("backdrop_path") != null ? String.valueOf(raw.get("backdrop_path")) : null, "w1280"));
        map.put("rating", raw.get("vote_average"));
        map.put("voteCount", raw.get("vote_count"));
        map.put("ratingSource", "TMDB");
        map.put("popularity", raw.get("popularity"));
        map.put("genres", List.of("Drama"));
        return map;
    }

    private String mapIsoLang(String code) {
        return switch (code) {
            case "hi" -> "Hindi";
            case "en" -> "English";
            case "te" -> "Telugu";
            case "ta" -> "Tamil";
            case "ml" -> "Malayalam";
            case "kn" -> "Kannada";
            case "mr" -> "Marathi";
            case "ko" -> "Korean";
            case "ja" -> "Japanese";
            case "es" -> "Spanish";
            case "de" -> "German";
            case "fr" -> "French";
            case "bn" -> "Bengali";
            case "pa" -> "Punjabi";
            default -> code;
        };
    }

    private Map<String, List<Map<String, Object>>> loadMapResource(String path) {
        try {
            ClassPathResource res = new ClassPathResource(path);
            if (!res.exists()) return Map.of();
            try (InputStream is = res.getInputStream()) {
                return objectMapper.readValue(is, new TypeReference<>() {});
            }
        } catch (Exception e) {
            return Map.of();
        }
    }
}
