package com.streamsphere.catalogue.service;

import com.streamsphere.cast.entity.Actor;
import com.streamsphere.cast.entity.CastCredit;
import com.streamsphere.cast.repository.ActorRepository;
import com.streamsphere.cast.repository.CastCreditRepository;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.catalogue.repository.GenreRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.common.SlugUtils;
import com.streamsphere.connect.entity.ContentAvailability;
import com.streamsphere.connect.entity.StreamingProvider;
import com.streamsphere.connect.repository.ContentAvailabilityRepository;
import com.streamsphere.connect.repository.StreamingProviderRepository;
import com.streamsphere.movie.entity.Movie;
import com.streamsphere.movie.repository.MovieRepository;
import com.streamsphere.series.entity.Episode;
import com.streamsphere.series.entity.Season;
import com.streamsphere.series.entity.SeriesStatus;
import com.streamsphere.series.entity.WebSeries;
import com.streamsphere.series.repository.EpisodeRepository;
import com.streamsphere.series.repository.SeasonRepository;
import com.streamsphere.series.repository.WebSeriesRepository;
import com.streamsphere.streaming.entity.VideoAsset;
import com.streamsphere.streaming.repository.VideoAssetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
public class CatalogueUpsertHelper {

    private final ContentRepository contentRepository;
    private final MovieRepository movieRepository;
    private final WebSeriesRepository webSeriesRepository;
    private final SeasonRepository seasonRepository;
    private final EpisodeRepository episodeRepository;
    private final GenreRepository genreRepository;
    private final ActorRepository actorRepository;
    private final CastCreditRepository castCreditRepository;
    private final StreamingProviderRepository providerRepository;
    private final ContentAvailabilityRepository availabilityRepository;
    private final VideoAssetRepository videoAssetRepository;

    @Transactional
    public Genre getOrCreateGenre(String rawName, Map<String, Genre> cache) {
        if (rawName == null || rawName.isBlank()) return null;
        String clean = rawName.trim().equalsIgnoreCase("Sci-Fi") ? "Science Fiction" : rawName.trim();
        String slug = SlugUtils.toGenreSlug(clean);
        if (cache.containsKey(slug)) return cache.get(slug);

        Genre genre = genreRepository.findBySlug(slug)
                .orElseGet(() -> genreRepository.save(Genre.builder().name(clean).slug(slug).build()));
        cache.put(slug, genre);
        return genre;
    }

    @Transactional
    public Actor getOrCreateActor(
            String externalSource,
            String externalId,
            String name,
            String profilePath,
            Map<String, Actor> slugCache
    ) {
        if (name == null || name.isBlank()) return null;
        String cleanName = name.trim();
        String slug = SlugUtils.toActorSlug(cleanName);
        if (slugCache.containsKey(slug)) {
            Actor existing = slugCache.get(slug);
            if ((existing.getProfilePath() == null || existing.getProfilePath().isBlank()) && profilePath != null) {
                existing.setProfilePath(profilePath);
                actorRepository.save(existing);
            }
            return existing;
        }

        Optional<Actor> found = actorRepository.findBySlug(slug);
        if (found.isEmpty() && externalId != null && !externalId.isBlank()) {
            found = actorRepository.findByExternalSourceAndExternalId(externalSource, externalId);
        }

        Actor actor = found.orElseGet(() -> actorRepository.save(Actor.builder()
                .externalSource(externalSource != null ? externalSource : "CATALOGUE")
                .externalId(externalId != null && !externalId.isBlank() ? externalId : slug)
                .slug(slug)
                .name(cleanName)
                .originalName(cleanName)
                .profilePath(profilePath)
                .knownForDepartment("Acting")
                .build()));

        if ((actor.getProfilePath() == null || actor.getProfilePath().isBlank()) && profilePath != null) {
            actor.setProfilePath(profilePath);
            actor = actorRepository.save(actor);
        }
        slugCache.put(slug, actor);
        return actor;
    }

    @Transactional
    public boolean upsertMovieFromMap(
            Map<String, Object> raw,
            Map<String, Genre> genreCache,
            Map<String, Actor> actorCache
    ) {
        String title = str(raw.get("title"));
        if (title == null || title.isBlank()) return false;

        Integer tmdbId = num(raw.get("tmdbId"));
        String extSource = tmdbId != null ? "TMDB" : "CATALOGUE";
        String extId = tmdbId != null ? String.valueOf(tmdbId) : String.valueOf(raw.get("id"));
        if (extId == null || extId.isBlank() || "null".equals(extId)) return false;

        Optional<Content> existingOpt = contentRepository.findByExternalSourceAndExternalIdAndContentType(
                extSource, extId, ContentType.MOVIE);
        boolean inserted = existingOpt.isEmpty();

        Content content = existingOpt.orElseGet(Content::new);
        content.setExternalSource(extSource);
        content.setExternalId(extId);
        content.setImdbId(str(raw.get("imdbId")));
        content.setContentType(ContentType.MOVIE);
        content.setTitle(title);
        content.setOriginalTitle(firstNonBlank(str(raw.get("originalTitle")), title));
        content.setOverview(str(raw.get("description")));
        content.setOriginalLanguage(firstNonBlank(str(raw.get("language")), "Hindi"));
        content.setReleaseYear(num(raw.get("releaseYear")));
        content.setReleaseDate(parseDate(str(raw.get("releaseDate"))));
        content.setPosterPath(str(raw.get("posterUrl")));
        content.setBackdropPath(str(raw.get("backdropUrl")));
        content.setRating(dbl(raw.get("rating")));
        content.setVoteCount(num(raw.get("voteCount")));
        content.setRatingSource(str(raw.get("ratingSource")));
        Double pop = dbl(raw.get("popularity"));
        content.setPopularity(pop != null ? pop : 75.0);
        content.setTrailerUrl(firstNonBlank(str(raw.get("trailerEmbedUrl")), str(raw.get("trailerUrl"))));
        content.setTrailerSearchUrl(str(raw.get("trailerSearchUrl")));
        content.setLegalWatchUrl(str(raw.get("legalWatchUrl")));
        content.setLegalWatchSearchUrl(str(raw.get("legalWatchSearchUrl")));
        content.setActive(true);
        content.setMetadataUpdatedAt(Instant.now());

        Set<Genre> genres = new LinkedHashSet<>(content.getGenres());
        for (String gName : strList(raw.get("genres"))) {
            Genre g = getOrCreateGenre(gName, genreCache);
            if (g != null) genres.add(g);
        }
        content.setGenres(genres);
        content = contentRepository.save(content);
        final Content savedContent = content;

        Movie movie = movieRepository.findById(savedContent.getId()).orElseGet(() -> Movie.builder().content(savedContent).build());
        movie.setRuntimeMinutes(num(raw.get("duration")));
        movie.setDirector(str(raw.get("director")));
        movie.setCertification(str(raw.get("ageRating")));
        movie.setLicenseInformation(str(raw.get("licenseInformation")));
        movieRepository.save(movie);

        attachCast(content, strList(raw.get("cast")), actorCache);
        attachAuthorizedVideoAsset(content, str(raw.get("videoUrl")), str(raw.get("licenseInformation")));
        return inserted;
    }

    @Transactional
    public Content upsertSeriesFromMap(
            Map<String, Object> raw,
            Map<String, Genre> genreCache,
            Map<String, Actor> actorCache
    ) {
        String title = str(raw.get("title"));
        if (title == null || title.isBlank()) return null;

        Integer tmdbId = num(raw.get("tmdbId"));
        String extSource = tmdbId != null ? "TMDB" : "CATALOGUE";
        String extId = tmdbId != null ? String.valueOf(tmdbId) : String.valueOf(raw.get("id"));
        if (extId == null || extId.isBlank() || "null".equals(extId)) return null;

        Optional<Content> existingOpt = contentRepository.findByExternalSourceAndExternalIdAndContentType(
                extSource, extId, ContentType.SERIES);
        Content content = existingOpt.orElseGet(Content::new);
        content.setExternalSource(extSource);
        content.setExternalId(extId);
        content.setImdbId(str(raw.get("imdbId")));
        content.setContentType(ContentType.SERIES);
        content.setTitle(title);
        content.setOriginalTitle(firstNonBlank(str(raw.get("originalTitle")), title));
        content.setOverview(str(raw.get("description")));
        content.setOriginalLanguage(firstNonBlank(str(raw.get("language")), "Hindi"));
        content.setReleaseYear(num(raw.get("releaseYear")));
        content.setPosterPath(str(raw.get("posterUrl")));
        content.setBackdropPath(str(raw.get("backdropUrl")));
        content.setRating(dbl(raw.get("rating")));
        content.setVoteCount(num(raw.get("voteCount")));
        content.setRatingSource(str(raw.get("ratingSource")));
        Double pop = dbl(raw.get("popularity"));
        content.setPopularity(pop != null ? pop : (content.getPosterPath() != null ? 84.0 : 74.0));
        content.setTrailerUrl(firstNonBlank(str(raw.get("trailerEmbedUrl")), str(raw.get("trailerUrl"))));
        content.setTrailerSearchUrl(str(raw.get("trailerSearchUrl")));
        content.setLegalWatchUrl(str(raw.get("legalWatchUrl")));
        content.setLegalWatchSearchUrl(str(raw.get("legalWatchSearchUrl")));
        content.setActive(true);
        content.setMetadataUpdatedAt(Instant.now());

        Set<Genre> genres = new LinkedHashSet<>(content.getGenres());
        for (String gName : strList(raw.get("genres"))) {
            Genre g = getOrCreateGenre(gName, genreCache);
            if (g != null) genres.add(g);
        }
        content.setGenres(genres);
        content = contentRepository.save(content);
        final Content savedSeriesContent = content;

        WebSeries series = webSeriesRepository.findById(savedSeriesContent.getId())
                .orElseGet(() -> WebSeries.builder().content(savedSeriesContent).build());
        series.setCreator(str(raw.get("director")));
        series.setNumberOfSeasons(num(raw.get("totalSeasons")));
        series.setNumberOfEpisodes(num(raw.get("totalEpisodes")));
        series.setSeriesStatus(mapSeriesStatus(str(raw.get("status"))));
        webSeriesRepository.save(series);

        attachCast(content, strList(raw.get("cast")), actorCache);
        attachProviders(content, strList(raw.get("streamingProviders")), str(raw.get("legalWatchUrl")));
        return content;
    }

    @Transactional
    public void attachSeasonAndEpisodes(
            Content seriesContent,
            Map<String, Object> seasonRaw,
            List<Map<String, Object>> episodesRaw
    ) {
        if (seriesContent == null) return;
        Integer seasonNum = num(seasonRaw.get("seasonNumber"));
        if (seasonNum == null) return;
        WebSeries ws = webSeriesRepository.findById(seriesContent.getId()).orElse(null);
        if (ws == null) return;

        Season season = seasonRepository.findBySeriesIdAndSeasonNumber(ws.getId(), seasonNum)
                .orElseGet(() -> Season.builder().series(ws).seasonNumber(seasonNum).build());
        season.setExternalId(str(seasonRaw.get("id")));
        season.setName(firstNonBlank(str(seasonRaw.get("seasonTitle")), "Season " + seasonNum));
        season.setOverview(str(seasonRaw.get("overview")));
        season.setReleaseYear(num(seasonRaw.get("releaseYear")));
        season.setEpisodeCount(num(seasonRaw.get("episodeCount")));
        season = seasonRepository.save(season);
        final Season savedSeason = season;

        if (episodesRaw != null) {
            for (Map<String, Object> epRaw : episodesRaw) {
                Integer epNum = num(epRaw.get("episodeNumber"));
                String epTitle = str(epRaw.get("title"));
                if (epNum == null || epTitle == null) continue;
                Episode ep = episodeRepository.findBySeasonIdAndEpisodeNumber(savedSeason.getId(), epNum)
                        .orElseGet(() -> Episode.builder().season(savedSeason).episodeNumber(epNum).build());
                ep.setExternalId(str(epRaw.get("id")));
                ep.setTitle(epTitle);
                ep.setOverview(str(epRaw.get("description")));
                ep.setRuntimeMinutes(num(epRaw.get("runtimeMinutes")));
                ep.setStillPath(str(epRaw.get("thumbnailUrl")));
                episodeRepository.save(ep);
            }
        }
    }

    private void attachCast(Content content, List<String> castNames, Map<String, Actor> actorCache) {
        int order = 0;
        for (String name : castNames) {
            Actor actor = getOrCreateActor("CATALOGUE", null, name, null, actorCache);
            if (actor == null) continue;
            String extCreditId = content.getId() + "::" + actor.getSlug();
            if (castCreditRepository.findByContentIdAndActorIdAndCreditTypeAndExternalCreditId(
                    content.getId(), actor.getId(), "ACTING", extCreditId).isEmpty()) {
                castCreditRepository.save(CastCredit.builder()
                        .content(content)
                        .actor(actor)
                        .externalCreditId(extCreditId)
                        .castOrder(order)
                        .creditType("ACTING")
                        .build());
            }
            order++;
        }
    }

    private void attachProviders(Content content, List<String> providers, String url) {
        for (String pName : providers) {
            if (pName == null || pName.isBlank()) continue;
            StreamingProvider sp = providerRepository.findByNameIgnoreCase(pName.trim())
                    .orElseGet(() -> providerRepository.save(StreamingProvider.builder().name(pName.trim()).build()));
            if (availabilityRepository.findByContentAndRegion(content.getId(), "IN").stream()
                    .noneMatch(ca -> ca.getProvider().getId().equals(sp.getId()))) {
                availabilityRepository.save(ContentAvailability.builder()
                        .content(content)
                        .provider(sp)
                        .countryCode("IN")
                        .availabilityType(ContentAvailability.AvailabilityType.SUBSCRIPTION)
                        .viewingUrl(url)
                        .source("CATALOGUE_VERIFIED")
                        .build());
            }
        }
    }

    private void attachAuthorizedVideoAsset(Content content, String videoUrl, String license) {
        if (videoUrl == null || videoUrl.isBlank()) return;
        if (!videoAssetRepository.findByContentIdAndEnabledTrue(content.getId()).isEmpty()) return;

        boolean isLocal = videoUrl.startsWith("/media/") || videoUrl.startsWith("/api/");
        String storageKey = isLocal ? "playback-test.mp4" : videoUrl;
        videoAssetRepository.save(VideoAsset.builder()
                .content(content)
                .assetType(VideoAsset.AssetType.FULL_MOVIE)
                .storageType(isLocal ? VideoAsset.StorageType.LOCAL_FILE : VideoAsset.StorageType.AUTHORIZED_EXTERNAL)
                .storageKey(storageKey)
                .mimeType("video/mp4")
                .authorizationStatus("AUTHORIZED")
                .licenseReference(license != null ? license : "Open License / Public Domain")
                .requiresAuth(false)
                .enabled(true)
                .build());
    }

    private SeriesStatus mapSeriesStatus(String raw) {
        if (raw == null) return SeriesStatus.UNKNOWN;
        return switch (raw.trim().toLowerCase(Locale.ROOT)) {
            case "ongoing", "returning", "returning series", "running" -> SeriesStatus.RETURNING;
            case "completed", "ended" -> SeriesStatus.ENDED;
            case "canceled", "cancelled" -> SeriesStatus.CANCELED;
            case "in production" -> SeriesStatus.IN_PRODUCTION;
            default -> SeriesStatus.UNKNOWN;
        };
    }

    private String str(Object o) {
        return o == null ? null : String.valueOf(o).trim().isEmpty() ? null : String.valueOf(o).trim();
    }

    private Integer num(Object o) {
        if (o instanceof Number n) return n.intValue();
        try {
            return o != null ? Integer.parseInt(String.valueOf(o).trim()) : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private Double dbl(Object o) {
        if (o instanceof Number n) return n.doubleValue();
        try {
            return o != null ? Double.parseDouble(String.valueOf(o).trim()) : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    private List<String> strList(Object o) {
        if (o instanceof Collection<?> c) {
            return c.stream().map(this::str).filter(Objects::nonNull).distinct().toList();
        }
        return List.of();
    }

    private LocalDate parseDate(String s) {
        if (s == null || s.length() < 10) return null;
        try {
            return LocalDate.parse(s.substring(0, 10));
        } catch (Exception e) {
            return null;
        }
    }

    private String firstNonBlank(String a, String b) {
        return a != null && !a.isBlank() ? a : b;
    }
}
