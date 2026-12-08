package com.streamsphere.movie.service;

import com.streamsphere.cast.entity.CastCredit;
import com.streamsphere.cast.repository.CastCreditRepository;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.common.PagedResponse;
import com.streamsphere.common.SlugUtils;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.movie.dto.MovieDetailsDto;
import com.streamsphere.movie.dto.MovieMapper;
import com.streamsphere.movie.dto.MovieSummaryDto;
import com.streamsphere.movie.entity.Movie;
import com.streamsphere.movie.repository.MovieRepository;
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
public class MovieService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final Map<String, String> ALLOWED_SORTS = Map.of(
            "popularity", "content.popularity",
            "rating", "content.rating",
            "releaseYear", "content.releaseYear",
            "releaseDate", "content.releaseDate",
            "title", "content.title",
            "runtime", "runtimeMinutes"
    );

    private final MovieRepository movieRepository;
    private final ContentRepository contentRepository;
    private final CastCreditRepository castCreditRepository;
    private final VideoAssetRepository videoAssetRepository;
    private final MovieMapper movieMapper;

    public PagedResponse<MovieSummaryDto> getMovies(
            String query,
            String language,
            String genre,
            Integer yearFrom,
            Integer yearTo,
            Double minRating,
            int page,
            int size,
            String sortParam,
            String viewerEmail
    ) {
        Pageable pageable = buildPageable(page, size, sortParam);
        Specification<Movie> spec = buildSpec(query, language, genre, yearFrom, yearTo, minRating);
        Page<Movie> result = movieRepository.findAll(spec, pageable);
        Page<MovieSummaryDto> mapped = result.map(m -> toSummaryWithRelations(m, viewerEmail));
        return PagedResponse.from(mapped);
    }

    @Cacheable(value = "movies", key = "#id + '::' + (#viewerEmail != null ? #viewerEmail : 'anon')")
    public MovieDetailsDto getMovieById(Long id, String viewerEmail) {
        Movie movie = movieRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Movie not found with id: " + id));
        List<CastCredit> credits = castCreditRepository.findActingCastByContentId(id);
        List<VideoAsset> assets = videoAssetRepository.findByContentIdAndEnabledTrue(id);
        return movieMapper.toDetails(movie, credits, assets, viewerEmail);
    }

    public List<MovieSummaryDto> getSimilarMovies(Long id, int limit, String viewerEmail) {
        Movie movie = movieRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Movie not found with id: " + id));
        Content c = movie.getContent();
        List<String> slugs = c.getGenres().stream().map(Genre::getSlug).toList();
        if (slugs.isEmpty()) slugs = List.of("drama");

        List<Content> candidates = contentRepository.findSimilarCandidates(
                ContentType.MOVIE, id, slugs, c.getOriginalLanguage(),
                PageRequest.of(0, Math.min(20, Math.max(4, limit)))
        );

        return candidates.stream()
                .map(cnt -> movieRepository.findDetailedById(cnt.getId()).orElse(null))
                .filter(Objects::nonNull)
                .limit(limit)
                .map(m -> toSummaryWithRelations(m, viewerEmail))
                .toList();
    }

    public List<String> getTrailers(Long id) {
        Movie movie = movieRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Movie not found with id: " + id));
        List<String> links = new ArrayList<>();
        if (movie.getContent().getTrailerUrl() != null) {
            links.add(movie.getContent().getTrailerUrl());
        }
        if (movie.getContent().getTrailerSearchUrl() != null) {
            links.add(movie.getContent().getTrailerSearchUrl());
        }
        return links;
    }

    private MovieSummaryDto toSummaryWithRelations(Movie movie, String viewerEmail) {
        List<CastCredit> credits = castCreditRepository.findActingCastByContentId(movie.getId());
        List<VideoAsset> assets = videoAssetRepository.findByContentIdAndEnabledTrue(movie.getId());
        return movieMapper.toSummary(movie, credits, assets, viewerEmail);
    }

    private Pageable buildPageable(int page, int size, String sortParam) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(MAX_PAGE_SIZE, Math.max(1, size));

        String field = "content.popularity";
        Sort.Direction dir = Sort.Direction.DESC;
        if (sortParam != null && !sortParam.isBlank()) {
            String[] parts = sortParam.split(",");
            field = ALLOWED_SORTS.getOrDefault(parts[0].trim(), "content.popularity");
            if (parts.length > 1 && "asc".equalsIgnoreCase(parts[1].trim())) {
                dir = Sort.Direction.ASC;
            } else if ("title".equals(parts[0].trim()) && parts.length == 1) {
                dir = Sort.Direction.ASC;
            }
        }
        Sort sort = Sort.by(new Sort.Order(dir, field), new Sort.Order(Sort.Direction.ASC, "id"));
        return PageRequest.of(safePage, safeSize, sort);
    }

    private Specification<Movie> buildSpec(
            String query, String language, String genre, Integer yearFrom, Integer yearTo, Double minRating
    ) {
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
            if (yearFrom != null) {
                predicates.add(cb.greaterThanOrEqualTo(contentJoin.get("releaseYear"), yearFrom));
            }
            if (yearTo != null) {
                predicates.add(cb.lessThanOrEqualTo(contentJoin.get("releaseYear"), yearTo));
            }
            if (minRating != null && minRating > 0) {
                predicates.add(cb.greaterThanOrEqualTo(contentJoin.get("rating"), minRating));
            }
            if (query != null && !query.isBlank()) {
                String pattern = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(contentJoin.get("title")), pattern),
                        cb.like(cb.lower(cb.coalesce(contentJoin.get("originalTitle"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("director"), "")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
