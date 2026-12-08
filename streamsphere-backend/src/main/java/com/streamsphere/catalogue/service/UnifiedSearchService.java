package com.streamsphere.catalogue.service;

import com.streamsphere.cast.dto.ActorSummaryDto;
import com.streamsphere.cast.service.CastService;
import com.streamsphere.catalogue.dto.SearchControllerResult;
import com.streamsphere.catalogue.dto.SearchControllerResult.SearchItemDto;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.catalogue.repository.GenreRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.tmdb.client.TmdbClient;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@Transactional(readOnly = true)
public class UnifiedSearchService {

    private final ContentRepository contentRepository;
    private final CastService castService;
    private final TmdbClient tmdbClient;
    private final GenreRepository genreRepository;

    public UnifiedSearchService(ContentRepository contentRepository, CastService castService, TmdbClient tmdbClient) {
        this(contentRepository, castService, tmdbClient, null);
    }

    @Autowired
    public UnifiedSearchService(
            ContentRepository contentRepository,
            CastService castService,
            TmdbClient tmdbClient,
            GenreRepository genreRepository
    ) {
        this.contentRepository = contentRepository;
        this.castService = castService;
        this.tmdbClient = tmdbClient;
        this.genreRepository = genreRepository;
    }

    public SearchControllerResult search(String q, String type, int page, int size) {
        String query = q == null ? "" : q.trim();
        int safePage = Math.max(0, page);
        int safeSize = Math.min(50, Math.max(1, size));

        if (query.isBlank()) {
            return new SearchControllerResult(query, type, List.of(), List.of(), safePage, safeSize, 0, 0, false);
        }

        ContentType typeFilter = parseTypeFilter(type);
        List<ActorSummaryDto> actorMatches = (!"MOVIE".equalsIgnoreCase(type) && !"SERIES".equalsIgnoreCase(type))
                ? castService.searchActors(query, 8)
                : List.of();

        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "popularity"));
        Page<Content> localPage = "ACTOR".equalsIgnoreCase(type)
                ? Page.empty(pageable)
                : contentRepository.searchByTitle(query, typeFilter, pageable);

        LinkedHashMap<Long, SearchItemDto> dedupItems = new LinkedHashMap<>();
        localPage.getContent().forEach(c -> dedupItems.put(c.getId(), toSearchItem(c, "POSTGRESQL")));

        long totalElements = localPage.getTotalElements();
        int totalPages = localPage.getTotalPages();

        // Typo-tolerant fallback if SQL LIKE returned sparse matches
        if (dedupItems.size() < safeSize && !"ACTOR".equalsIgnoreCase(type) && safePage == 0 && query.length() >= 3) {
            List<SearchItemDto> fuzzy = fuzzySearchLocal(query, typeFilter, safeSize - dedupItems.size(), dedupItems.keySet());
            fuzzy.forEach(item -> dedupItems.put(item.id(), item));
            if (totalElements < dedupItems.size()) {
                totalElements = dedupItems.size();
                totalPages = dedupItems.isEmpty() ? 0 : 1;
            }
        }

        List<SearchItemDto> results = new ArrayList<>(dedupItems.values());
        String normQuery = normalize(query);
        results.sort((a, b) -> Integer.compare(scoreTitleMatch(b.title(), normQuery), scoreTitleMatch(a.title(), normQuery)));

        boolean externalFallback = false;
        if (results.isEmpty() && safePage == 0 && tmdbClient.isConfigured() && !"ACTOR".equalsIgnoreCase(type)) {
            externalFallback = true;
            results.addAll(fetchExternalSearchFallback(query, typeFilter, safeSize));
            totalElements = results.size();
            totalPages = results.isEmpty() ? 0 : 1;
        }

        return new SearchControllerResult(
                query,
                type,
                results,
                actorMatches,
                safePage,
                safeSize,
                totalElements,
                totalPages,
                externalFallback
        );
    }

    public Map<String, Object> getSuggestions(String q, int limit) {
        String query = q == null ? "" : q.trim();
        int safeLimit = Math.min(12, Math.max(1, limit));
        if (query.isBlank()) {
            return Map.of(
                    "query", "",
                    "movies", List.of(),
                    "series", List.of(),
                    "actors", List.of(),
                    "genres", List.of()
            );
        }

        SearchControllerResult movieRes = search(query, "MOVIE", 0, safeLimit);
        SearchControllerResult seriesRes = search(query, "SERIES", 0, safeLimit);
        List<ActorSummaryDto> actors = castService.searchActors(query, safeLimit);
        List<String> matchingGenres = genreRepository == null ? List.of()
                : genreRepository.findAll().stream()
                .map(Genre::getName)
                .filter(name -> name.toLowerCase(Locale.ROOT).contains(query.toLowerCase(Locale.ROOT)))
                .limit(6)
                .toList();

        return Map.of(
                "query", query,
                "movies", movieRes.results(),
                "series", seriesRes.results(),
                "actors", actors,
                "genres", matchingGenres
        );
    }

    private List<SearchItemDto> fuzzySearchLocal(
            String query, ContentType typeFilter, int needed, Set<Long> alreadyIncluded
    ) {
        String target = normalize(query);
        int maxDist = target.length() <= 6 ? 1 : 2;
        List<Content> candidates = contentRepository.findAllActiveWithGenres();
        List<ScoredFuzzy> hits = new ArrayList<>();

        for (Content c : candidates) {
            if (alreadyIncluded.contains(c.getId())) continue;
            if (typeFilter != null && c.getContentType() != typeFilter) continue;
            String titleNorm = normalize(c.getTitle());
            if (titleNorm.isEmpty()) continue;

            int dist = levenshtein(target, titleNorm);
            boolean tokenFuzzy = false;
            if (dist > maxDist) {
                for (String token : titleNorm.split("\\s+")) {
                    if (token.length() >= 4 && levenshtein(target, token) <= 1) {
                        tokenFuzzy = true;
                        break;
                    }
                }
            }

            if (titleNorm.contains(target) || dist <= maxDist || tokenFuzzy) {
                double pop = c.getPopularity() != null ? c.getPopularity() : 0.0;
                hits.add(new ScoredFuzzy(c, (tokenFuzzy ? 1 : dist), pop));
            }
        }

        hits.sort(Comparator.comparingInt(ScoredFuzzy::distance)
                .thenComparing(Comparator.comparingDouble(ScoredFuzzy::popularity).reversed()));

        return hits.stream()
                .limit(needed)
                .map(h -> toSearchItem(h.content(), "POSTGRESQL_FUZZY"))
                .toList();
    }

    @SuppressWarnings("unchecked")
    private List<SearchItemDto> fetchExternalSearchFallback(String query, ContentType typeFilter, int limit) {
        try {
            Map<String, Object> res = tmdbClient.searchMulti(query, 1);
            if (res == null || !(res.get("results") instanceof List<?> rawList)) return List.of();
            List<SearchItemDto> out = new ArrayList<>();
            for (Object obj : rawList) {
                if (out.size() >= limit) break;
                if (!(obj instanceof Map<?, ?> m)) continue;
                String mediaType = m.get("media_type") != null ? String.valueOf(m.get("media_type")) : "";
                ContentType ct = switch (mediaType) {
                    case "movie" -> ContentType.MOVIE;
                    case "tv" -> ContentType.SERIES;
                    default -> null;
                };
                if (ct == null) continue;
                if (typeFilter != null && ct != typeFilter) continue;

                String title = ct == ContentType.MOVIE
                        ? (m.get("title") != null ? String.valueOf(m.get("title")) : null)
                        : (m.get("name") != null ? String.valueOf(m.get("name")) : null);
                if (title == null || title.isBlank()) continue;

                String dateStr = ct == ContentType.MOVIE
                        ? (m.get("release_date") != null ? String.valueOf(m.get("release_date")) : "")
                        : (m.get("first_air_date") != null ? String.valueOf(m.get("first_air_date")) : "");
                Integer year = null;
                if (dateStr.length() >= 4) {
                    try {
                        year = Integer.valueOf(dateStr.substring(0, 4));
                    } catch (NumberFormatException ignored) {
                    }
                }
                out.add(new SearchItemDto(
                        null,
                        String.valueOf(m.get("id")),
                        ct,
                        title,
                        title,
                        m.get("original_language") != null ? String.valueOf(m.get("original_language")) : "en",
                        year,
                        tmdbClient.buildImageUrl(m.get("poster_path") != null ? String.valueOf(m.get("poster_path")) : null, "w500"),
                        m.get("vote_average") instanceof Number n ? n.doubleValue() : null,
                        "TMDB_EXTERNAL",
                        List.of()
                ));
            }
            return out;
        } catch (Exception ignored) {
            return List.of();
        }
    }

    private SearchItemDto toSearchItem(Content c, String layer) {
        return new SearchItemDto(
                c.getId(),
                "TMDB".equals(c.getExternalSource()) ? c.getExternalId() : null,
                c.getContentType(),
                c.getTitle(),
                c.getOriginalTitle(),
                c.getOriginalLanguage(),
                c.getReleaseYear(),
                c.getPosterPath(),
                c.getRating(),
                layer,
                c.getGenres() == null ? List.of() : c.getGenres().stream().map(Genre::getName).toList()
        );
    }

    private ContentType parseTypeFilter(String type) {
        if ("MOVIE".equalsIgnoreCase(type)) return ContentType.MOVIE;
        if ("SERIES".equalsIgnoreCase(type)) return ContentType.SERIES;
        return null;
    }

    private int scoreTitleMatch(String title, String normQuery) {
        String normTitle = normalize(title);
        if (normTitle.equals(normQuery)) return 100;
        if (normTitle.startsWith(normQuery)) return 75;
        if (normTitle.contains(normQuery)) return 50;
        return 25;
    }

    private String normalize(String input) {
        if (input == null) return "";
        return input.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\s]", " ").replaceAll("\\s+", " ").trim();
    }

    private int levenshtein(String a, String b) {
        int[] dp = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) dp[j] = j;
        for (int i = 1; i <= a.length(); i++) {
            int prev = i - 1;
            dp[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int temp = dp[j];
                dp[j] = (a.charAt(i - 1) == b.charAt(j - 1))
                        ? prev
                        : 1 + Math.min(prev, Math.min(dp[j], dp[j - 1]));
                prev = temp;
            }
        }
        return dp[b.length()];
    }

    private record ScoredFuzzy(Content content, int distance, double popularity) {}
}
