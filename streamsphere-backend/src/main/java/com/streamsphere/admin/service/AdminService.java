package com.streamsphere.admin.service;

import com.streamsphere.admin.dto.*;
import com.streamsphere.cast.dto.ActorSummaryDto;
import com.streamsphere.cast.entity.Actor;
import com.streamsphere.cast.entity.CastCredit;
import com.streamsphere.cast.repository.ActorRepository;
import com.streamsphere.cast.repository.CastCreditRepository;
import com.streamsphere.catalogue.entity.CatalogueSyncLog;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.catalogue.repository.CatalogueSyncLogRepository;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.catalogue.service.CatalogueImportService;
import com.streamsphere.catalogue.service.CatalogueUpsertHelper;
import com.streamsphere.common.ContentType;
import com.streamsphere.common.SlugUtils;
import com.streamsphere.exception.DuplicateResourceException;
import com.streamsphere.exception.InvalidRequestException;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.movie.dto.MovieDetailsDto;
import com.streamsphere.movie.dto.MovieMapper;
import com.streamsphere.movie.entity.Movie;
import com.streamsphere.movie.repository.MovieRepository;
import com.streamsphere.series.dto.EpisodeDto;
import com.streamsphere.series.dto.SeasonDto;
import com.streamsphere.series.dto.SeriesDetailsDto;
import com.streamsphere.series.dto.SeriesMapper;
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
import org.modelmapper.ModelMapper;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final ContentRepository contentRepository;
    private final MovieRepository movieRepository;
    private final WebSeriesRepository webSeriesRepository;
    private final SeasonRepository seasonRepository;
    private final EpisodeRepository episodeRepository;
    private final ActorRepository actorRepository;
    private final CastCreditRepository castCreditRepository;
    private final VideoAssetRepository videoAssetRepository;
    private final CatalogueSyncLogRepository syncLogRepository;
    private final CatalogueUpsertHelper upsertHelper;
    private final CatalogueImportService importService;
    private final MovieMapper movieMapper;
    private final SeriesMapper seriesMapper;
    private final ModelMapper modelMapper;

    @Transactional
    @CacheEvict(value = {"movies", "catalogueStats", "genres"}, allEntries = true)
    public MovieDetailsDto createMovie(AdminMovieRequest req) {
        String source = normalizeSource(req.getExternalSource());
        String extId = (req.getExternalId() != null && !req.getExternalId().isBlank())
                ? req.getExternalId().trim()
                : "admin-" + UUID.randomUUID();

        if (contentRepository.findByExternalSourceAndExternalIdAndContentType(source, extId, ContentType.MOVIE).isPresent()) {
            throw new DuplicateResourceException("Movie already exists for externalId: " + extId);
        }

        Content content = modelMapper.map(req, Content.class);
        content.setExternalSource(source);
        content.setExternalId(extId);
        content.setContentType(ContentType.MOVIE);
        content.setTitle(req.getTitle().trim());
        content.setOriginalLanguage(req.getOriginalLanguage().trim());
        if (content.getReleaseYear() == null && req.getReleaseDate() != null) {
            content.setReleaseYear(req.getReleaseDate().getYear());
        }
        if (content.getRatingSource() == null) content.setRatingSource("ADMIN");
        if (content.getPopularity() == null) content.setPopularity(70.0);
        content.setActive(true);
        content.setGenres(resolveGenres(req.getGenres()));
        content.setMetadataUpdatedAt(Instant.now());
        content = contentRepository.save(content);

        Movie movie = modelMapper.map(req, Movie.class);
        movie.setContent(content);
        movie = movieRepository.save(movie);

        return movieMapper.toDetails(movie, List.of(), List.of(), null);
    }

    @Transactional
    @CacheEvict(value = {"movies", "catalogueStats", "genres"}, allEntries = true)
    public MovieDetailsDto updateMovie(Long id, AdminMovieRequest req) {
        Movie movie = movieRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Movie not found: " + id));
        Content c = movie.getContent();

        modelMapper.map(req, c);
        c.setTitle(req.getTitle().trim());
        c.setOriginalLanguage(req.getOriginalLanguage().trim());
        if (req.getGenres() != null) {
            c.setGenres(resolveGenres(req.getGenres()));
        }
        c.setUpdatedAt(Instant.now());
        c.setMetadataUpdatedAt(Instant.now());

        modelMapper.map(req, movie);
        movieRepository.save(movie);

        List<CastCredit> credits = castCreditRepository.findActingCastByContentId(c.getId());
        List<VideoAsset> assets = videoAssetRepository.findByContentIdAndEnabledTrue(c.getId());
        return movieMapper.toDetails(movie, credits, assets, null);
    }

    @Transactional
    @CacheEvict(value = {"movies", "catalogueStats"}, allEntries = true)
    public void softDeleteMovie(Long id) {
        Movie movie = movieRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Movie not found: " + id));
        movie.getContent().setActive(false);
        movie.getContent().setUpdatedAt(Instant.now());
        contentRepository.save(movie.getContent());
    }

    @Transactional
    @CacheEvict(value = {"series", "catalogueStats", "genres"}, allEntries = true)
    public SeriesDetailsDto createSeries(AdminSeriesRequest req) {
        String source = normalizeSource(req.getExternalSource());
        String extId = (req.getExternalId() != null && !req.getExternalId().isBlank())
                ? req.getExternalId().trim()
                : "admin-" + UUID.randomUUID();

        if (contentRepository.findByExternalSourceAndExternalIdAndContentType(source, extId, ContentType.SERIES).isPresent()) {
            throw new DuplicateResourceException("Series already exists for externalId: " + extId);
        }

        Content content = modelMapper.map(req, Content.class);
        content.setExternalSource(source);
        content.setExternalId(extId);
        content.setContentType(ContentType.SERIES);
        content.setTitle(req.getTitle().trim());
        content.setOriginalLanguage(req.getOriginalLanguage().trim());
        if (content.getReleaseYear() == null && req.getReleaseDate() != null) {
            content.setReleaseYear(req.getReleaseDate().getYear());
        }
        if (content.getRatingSource() == null) content.setRatingSource("ADMIN");
        if (content.getPopularity() == null) content.setPopularity(70.0);
        content.setActive(true);
        content.setGenres(resolveGenres(req.getGenres()));
        content.setMetadataUpdatedAt(Instant.now());
        content = contentRepository.save(content);

        WebSeries ws = modelMapper.map(req, WebSeries.class);
        ws.setContent(content);
        ws.setFirstAirDate(req.getReleaseDate());
        if (ws.getSeriesStatus() == null) ws.setSeriesStatus(SeriesStatus.UNKNOWN);
        if (ws.getNumberOfSeasons() == null) ws.setNumberOfSeasons(1);
        if (ws.getNumberOfEpisodes() == null) ws.setNumberOfEpisodes(0);
        ws = webSeriesRepository.save(ws);

        return seriesMapper.toDetails(ws, List.of(), List.of());
    }

    @Transactional
    @CacheEvict(value = {"series", "catalogueStats", "genres"}, allEntries = true)
    public SeriesDetailsDto updateSeries(Long id, AdminSeriesRequest req) {
        WebSeries ws = webSeriesRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Web series not found: " + id));
        Content c = ws.getContent();

        modelMapper.map(req, c);
        c.setTitle(req.getTitle().trim());
        c.setOriginalLanguage(req.getOriginalLanguage().trim());
        if (req.getGenres() != null) {
            c.setGenres(resolveGenres(req.getGenres()));
        }
        c.setUpdatedAt(Instant.now());
        c.setMetadataUpdatedAt(Instant.now());

        modelMapper.map(req, ws);
        webSeriesRepository.save(ws);

        List<CastCredit> credits = castCreditRepository.findActingCastByContentId(c.getId());
        return seriesMapper.toDetails(ws, credits, List.of());
    }

    @Transactional
    @CacheEvict(value = {"series", "catalogueStats"}, allEntries = true)
    public void softDeleteSeries(Long id) {
        WebSeries ws = webSeriesRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Web series not found: " + id));
        ws.getContent().setActive(false);
        ws.getContent().setUpdatedAt(Instant.now());
        contentRepository.save(ws.getContent());
    }

    @Transactional
    @CacheEvict(value = {"series", "catalogueStats"}, allEntries = true)
    public SeasonDto createSeason(Long seriesId, AdminSeasonRequest req) {
        WebSeries ws = webSeriesRepository.findDetailedById(seriesId)
                .orElseThrow(() -> new ResourceNotFoundException("Web series not found: " + seriesId));

        if (seasonRepository.findBySeriesIdAndSeasonNumber(seriesId, req.seasonNumber()).isPresent()) {
            throw new DuplicateResourceException("Season " + req.seasonNumber() + " already exists for series " + seriesId);
        }

        Season season = Season.builder()
                .series(ws)
                .seasonNumber(req.seasonNumber())
                .name(req.name() != null && !req.name().isBlank() ? req.name().trim() : "Season " + req.seasonNumber())
                .overview(req.overview())
                .releaseYear(req.releaseYear())
                .posterPath(req.posterPath())
                .episodeCount(req.episodeCount() != null ? req.episodeCount() : 0)
                .build();
        season = seasonRepository.save(season);

        List<Season> allSeasons = seasonRepository.findBySeriesIdOrderBySeasonNumberAsc(seriesId);
        ws.setNumberOfSeasons(allSeasons.size());
        webSeriesRepository.save(ws);

        return seriesMapper.toSeasonDto(season, List.of());
    }

    @Transactional
    @CacheEvict(value = {"series", "catalogueStats"}, allEntries = true)
    public EpisodeDto createEpisode(Long seasonId, AdminEpisodeRequest req) {
        Season season = seasonRepository.findById(seasonId)
                .orElseThrow(() -> new ResourceNotFoundException("Season not found: " + seasonId));

        if (episodeRepository.findBySeasonIdAndEpisodeNumber(seasonId, req.episodeNumber()).isPresent()) {
            throw new DuplicateResourceException("Episode " + req.episodeNumber() + " already exists in season " + seasonId);
        }

        Episode episode = Episode.builder()
                .season(season)
                .episodeNumber(req.episodeNumber())
                .title(req.title().trim())
                .overview(req.overview())
                .runtimeMinutes(req.runtimeMinutes())
                .airDate(req.airDate())
                .stillPath(req.stillPath())
                .rating(req.rating())
                .build();
        episode = episodeRepository.save(episode);

        List<Episode> seasonEps = episodeRepository.findBySeasonIdOrderByEpisodeNumberAsc(seasonId);
        season.setEpisodeCount(seasonEps.size());
        seasonRepository.save(season);

        return seriesMapper.toEpisodeDto(episode, null);
    }

    @Transactional
    @CacheEvict(value = {"actors", "catalogueStats"}, allEntries = true)
    public ActorSummaryDto createActor(AdminActorRequest req) {
        String slug = SlugUtils.toActorSlug(req.getName());
        if (actorRepository.findBySlug(slug).isPresent()) {
            throw new DuplicateResourceException("Actor already exists with slug: " + slug);
        }
        String source = normalizeSource(req.getExternalSource());
        String extId = (req.getExternalId() != null && !req.getExternalId().isBlank()) ? req.getExternalId().trim() : slug;

        Actor actor = modelMapper.map(req, Actor.class);
        actor.setExternalSource(source);
        actor.setExternalId(extId);
        actor.setSlug(slug);
        actor.setName(req.getName().trim());
        if (actor.getOriginalName() == null) actor.setOriginalName(actor.getName());
        if (actor.getKnownForDepartment() == null) actor.setKnownForDepartment("Acting");
        actor = actorRepository.save(actor);
        return ActorSummaryDto.withCount(actor, 0L);
    }

    @Transactional
    @CacheEvict(value = {"actors", "catalogueStats"}, allEntries = true)
    public ActorSummaryDto updateActor(Long id, AdminActorRequest req) {
        Actor actor = actorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found: " + id));
        modelMapper.map(req, actor);
        actor.setName(req.getName().trim());
        actor = actorRepository.save(actor);
        return ActorSummaryDto.withCount(actor, 0L);
    }

    @Transactional
    @CacheEvict(value = {"movies", "series", "catalogueStats"}, allEntries = true)
    public VideoAssetDto createVideoAsset(AdminVideoAssetRequest req) {
        Content content = contentRepository.findByIdAndActiveTrue(req.getContentId())
                .orElseThrow(() -> new ResourceNotFoundException("Content not found: " + req.getContentId()));
        Episode episode = req.getEpisodeId() != null
                ? episodeRepository.findById(req.getEpisodeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Episode not found: " + req.getEpisodeId()))
                : null;

        VideoAsset asset = modelMapper.map(req, VideoAsset.class);
        asset.setContent(content);
        asset.setEpisode(episode);
        asset.setStorageKey(req.getStorageKey().trim());
        if (asset.getMimeType() == null || asset.getMimeType().isBlank()) asset.setMimeType("video/mp4");
        if (asset.getAuthorizationStatus() == null) asset.setAuthorizationStatus("AUTHORIZED");
        asset.setRequiresAuth(Boolean.TRUE.equals(req.getRequiresAuth()));
        asset.setEnabled(req.getEnabled() == null || req.getEnabled());
        return modelMapper.map(videoAssetRepository.save(asset), VideoAssetDto.class);
    }

    @Transactional
    @CacheEvict(value = {"movies", "series", "catalogueStats"}, allEntries = true)
    public VideoAssetDto updateVideoAsset(Long id, AdminVideoAssetRequest req) {
        VideoAsset asset = videoAssetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Video asset not found: " + id));
        modelMapper.map(req, asset);
        if (req.getStorageKey() != null && !req.getStorageKey().isBlank()) asset.setStorageKey(req.getStorageKey().trim());
        return modelMapper.map(videoAssetRepository.save(asset), VideoAssetDto.class);
    }

    @Transactional
    @CacheEvict(value = {"movies", "series", "catalogueStats"}, allEntries = true)
    public void deleteVideoAsset(Long id) {
        VideoAsset asset = videoAssetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Video asset not found: " + id));
        asset.setEnabled(false);
        videoAssetRepository.save(asset);
    }

    public CatalogueImportService.ImportJobStatus triggerCatalogueImport(CatalogueImportRequest req) {
        ContentType type = req.contentType() != null ? req.contentType() : ContentType.MOVIE;
        String lang = (req.language() != null && !req.language().isBlank()) ? req.language().trim() : "hi";
        int target = (req.targetCount() != null && req.targetCount() > 0) ? Math.min(req.targetCount(), 500) : 50;
        try {
            return importService.startTmdbImportJob(type, lang, target);
        } catch (IllegalStateException ex) {
            throw new InvalidRequestException(ex.getMessage());
        }
    }

    public CatalogueSyncLog syncBundledCatalogue() {
        return importService.importBundledCatalogue();
    }

    public CatalogueImportService.ImportJobStatus getImportJob(String jobId) {
        CatalogueImportService.ImportJobStatus status = importService.getJobStatus(jobId);
        if (status == null) {
            throw new ResourceNotFoundException("Import job not found: " + jobId);
        }
        return status;
    }

    @Transactional(readOnly = true)
    @Cacheable("catalogueStats")
    public AdminStatsDto getCatalogueStats() {
        long moviesCount = contentRepository.countByContentTypeAndActiveTrue(ContentType.MOVIE);
        long seriesCount = contentRepository.countByContentTypeAndActiveTrue(ContentType.SERIES);
        long actorsCount = actorRepository.count();
        long seasonsCount = seasonRepository.count();
        long episodesCount = episodeRepository.count();
        long videoAssetsCount = videoAssetRepository.count();
        long moviesWithPosters = contentRepository.countWithPosters(ContentType.MOVIE);
        long seriesWithPosters = contentRepository.countWithPosters(ContentType.SERIES);

        Map<String, Long> moviesByLang = toLangMap(contentRepository.countByLanguage(ContentType.MOVIE));
        Map<String, Long> seriesByLang = toLangMap(contentRepository.countByLanguage(ContentType.SERIES));

        return new AdminStatsDto(
                moviesCount,
                seriesCount,
                actorsCount,
                seasonsCount,
                episodesCount,
                videoAssetsCount,
                moviesWithPosters,
                seriesWithPosters,
                moviesByLang,
                seriesByLang
        );
    }

    @Transactional(readOnly = true)
    public List<CatalogueSyncLog> getSyncLogs() {
        return syncLogRepository.findTop20ByOrderByStartedAtDesc();
    }

    private Set<Genre> resolveGenres(List<String> genreNames) {
        if (genreNames == null || genreNames.isEmpty()) return new LinkedHashSet<>();
        Map<String, Genre> cache = new HashMap<>();
        Set<Genre> result = new LinkedHashSet<>();
        for (String raw : genreNames) {
            Genre g = upsertHelper.getOrCreateGenre(raw, cache);
            if (g != null) result.add(g);
        }
        return result;
    }

    private String normalizeSource(String raw) {
        return (raw != null && !raw.isBlank()) ? raw.trim().toUpperCase(Locale.ROOT) : "ADMIN";
    }

    private Map<String, Long> toLangMap(List<Object[]> rows) {
        Map<String, Long> map = new LinkedHashMap<>();
        for (Object[] row : rows) {
            String lang = row[0] != null ? String.valueOf(row[0]) : "Unknown";
            Long count = row[1] instanceof Number n ? n.longValue() : 0L;
            map.put(lang, count);
        }
        return map;
    }
}
