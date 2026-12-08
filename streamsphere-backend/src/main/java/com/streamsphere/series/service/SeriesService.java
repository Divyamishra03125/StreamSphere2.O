package com.streamsphere.series.service;

import com.streamsphere.cast.entity.CastCredit;
import com.streamsphere.cast.repository.CastCreditRepository;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.common.PagedResponse;
import com.streamsphere.common.SlugUtils;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.series.dto.*;
import com.streamsphere.series.entity.Episode;
import com.streamsphere.series.entity.Season;
import com.streamsphere.series.entity.SeriesStatus;
import com.streamsphere.series.entity.WebSeries;
import com.streamsphere.series.repository.EpisodeRepository;
import com.streamsphere.series.repository.SeasonRepository;
import com.streamsphere.series.repository.WebSeriesRepository;
import com.streamsphere.streaming.entity.VideoAsset;
import com.streamsphere.streaming.repository.VideoAssetRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SeriesService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final Map<String, String> ALLOWED_SORTS = Map.of(
            "popularity", "content.popularity",
            "rating", "content.rating",
            "releaseYear", "content.releaseYear",
            "title", "content.title",
            "seasons", "numberOfSeasons"
    );

    private final WebSeriesRepository seriesRepository;
    private final SeasonRepository seasonRepository;
    private final EpisodeRepository episodeRepository;
    private final ContentRepository contentRepository;
    private final CastCreditRepository castCreditRepository;
    private final VideoAssetRepository videoAssetRepository;
    private final SeriesMapper seriesMapper;

    public PagedResponse<SeriesSummaryDto> getSeries(
            String query, String language, String genre, SeriesStatus status,
            int page, int size, String sortParam
    ) {
        Pageable pageable = buildPageable(page, size, sortParam);
        Specification<WebSeries> spec = buildSpec(query, language, genre, status);
        Page<WebSeries> res = seriesRepository.findAll(spec, pageable);
        return PagedResponse.from(res.map(ws -> seriesMapper.toSummary(ws, castCreditRepository.findActingCastByContentId(ws.getId()))));
    }

    @Cacheable(value = "series", key = "#id")
    public SeriesDetailsDto getSeriesById(Long id) {
        WebSeries ws = seriesRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Web series not found with id: " + id));
        List<CastCredit> credits = castCreditRepository.findActingCastByContentId(id);
        List<SeasonDto> seasons = getSeasons(id);
        return seriesMapper.toDetails(ws, credits, seasons);
    }

    public List<SeasonDto> getSeasons(Long seriesId) {
        if (!seriesRepository.existsById(seriesId)) {
            throw new ResourceNotFoundException("Web series not found with id: " + seriesId);
        }
        return seasonRepository.findBySeriesIdOrderBySeasonNumberAsc(seriesId).stream()
                .map(s -> seriesMapper.toSeasonDto(s, getEpisodes(s.getId())))
                .toList();
    }

    public SeasonDto getSeasonById(Long seasonId) {
        Season season = seasonRepository.findById(seasonId)
                .orElseThrow(() -> new ResourceNotFoundException("Season not found with id: " + seasonId));
        return seriesMapper.toSeasonDto(season, getEpisodes(seasonId));
    }

    public List<EpisodeDto> getEpisodes(Long seasonId) {
        if (!seasonRepository.existsById(seasonId)) {
            throw new ResourceNotFoundException("Season not found with id: " + seasonId);
        }
        return episodeRepository.findBySeasonIdOrderByEpisodeNumberAsc(seasonId).stream()
                .map(ep -> {
                    VideoAsset asset = videoAssetRepository.findFirstByEpisodeIdAndEnabledTrue(ep.getId()).orElse(null);
                    return seriesMapper.toEpisodeDto(ep, asset);
                })
                .toList();
    }

    public EpisodeDto getEpisodeById(Long episodeId) {
        Episode ep = episodeRepository.findById(episodeId)
                .orElseThrow(() -> new ResourceNotFoundException("Episode not found with id: " + episodeId));
        VideoAsset asset = videoAssetRepository.findFirstByEpisodeIdAndEnabledTrue(ep.getId()).orElse(null);
        return seriesMapper.toEpisodeDto(ep, asset);
    }

    public List<SeriesSummaryDto> getSimilarSeries(Long id, int limit) {
        WebSeries ws = seriesRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Web series not found with id: " + id));
        Content c = ws.getContent();
        List<String> slugs = c.getGenres().stream().map(Genre::getSlug).toList();
        if (slugs.isEmpty()) slugs = List.of("drama");

        List<Content> candidates = contentRepository.findSimilarCandidates(
                ContentType.SERIES, id, slugs, c.getOriginalLanguage(),
                PageRequest.of(0, Math.min(20, Math.max(4, limit)))
        );
        return candidates.stream()
                .map(cnt -> seriesRepository.findDetailedById(cnt.getId()).orElse(null))
                .filter(Objects::nonNull)
                .limit(limit)
                .map(item -> seriesMapper.toSummary(item, castCreditRepository.findActingCastByContentId(item.getId())))
                .toList();
    }

    private Pageable buildPageable(int page, int size, String sortParam) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(MAX_PAGE_SIZE, Math.max(1, size));
        String field = "content.popularity";
        Sort.Direction dir = Sort.Direction.DESC;
        if (sortParam != null && !sortParam.isBlank()) {
            String[] parts = sortParam.split(",");
            field = ALLOWED_SORTS.getOrDefault(parts[0].trim(), "content.popularity");
            if (parts.length > 1 && "asc".equalsIgnoreCase(parts[1].trim())) dir = Sort.Direction.ASC;
            else if ("title".equals(parts[0].trim()) && parts.length == 1) dir = Sort.Direction.ASC;
        }
        return PageRequest.of(safePage, safeSize, Sort.by(new Sort.Order(dir, field), new Sort.Order(Sort.Direction.ASC, "id")));
    }

    private Specification<WebSeries> buildSpec(String query, String language, String genre, SeriesStatus status) {
        return (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            var contentJoin = root.join("content");
            predicates.add(cb.isTrue(contentJoin.get("active")));

            if (language != null && !language.isBlank() && !"All".equalsIgnoreCase(language)) {
                predicates.add(cb.equal(cb.lower(contentJoin.get("originalLanguage")), language.trim().toLowerCase(Locale.ROOT)));
            }
            if (genre != null && !genre.isBlank() && !"All".equalsIgnoreCase(genre)) {
                Join<Content, Genre> genreJoin = contentJoin.join("genres", JoinType.INNER);
                String slug = SlugUtils.toGenreSlug(genre);
                predicates.add(cb.or(
                        cb.equal(cb.lower(genreJoin.get("name")), genre.trim().toLowerCase(Locale.ROOT)),
                        cb.equal(genreJoin.get("slug"), slug)
                ));
                if (cq != null) cq.distinct(true);
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("seriesStatus"), status));
            }
            if (query != null && !query.isBlank()) {
                String p = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(contentJoin.get("title")), p),
                        cb.like(cb.lower(cb.coalesce(contentJoin.get("originalTitle"), "")), p),
                        cb.like(cb.lower(cb.coalesce(root.get("creator"), "")), p)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
