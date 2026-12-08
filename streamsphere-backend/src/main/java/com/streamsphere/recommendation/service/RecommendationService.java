package com.streamsphere.recommendation.service;

import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.history.entity.WatchHistory;
import com.streamsphere.history.repository.WatchHistoryRepository;
import com.streamsphere.recommendation.entity.ContentInteraction;
import com.streamsphere.recommendation.entity.ContentInteraction.InteractionType;
import com.streamsphere.recommendation.entity.UserPreference;
import com.streamsphere.recommendation.repository.ContentInteractionRepository;
import com.streamsphere.recommendation.repository.UserPreferenceRepository;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.repository.UserRepository;
import com.streamsphere.watchlist.entity.WatchlistItem;
import com.streamsphere.watchlist.repository.WatchlistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RecommendationService {

    private final ContentRepository contentRepository;
    private final WatchlistRepository watchlistRepository;
    private final WatchHistoryRepository watchHistoryRepository;
    private final ContentInteractionRepository interactionRepository;
    private final UserPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;

    public List<Map<String, Object>> getPersonalizedRecommendations(String userEmail, int limit) {
        int safeLimit = Math.min(30, Math.max(4, limit));
        List<Content> allActive = contentRepository.findAllActiveWithGenres();
        if (allActive.isEmpty()) return List.of();

        User user = userEmail != null ? userRepository.findByEmailIgnoreCase(userEmail).orElse(null) : null;
        if (user == null) {
            return topTrendingDiverse(allActive, safeLimit, "Trending in StreamSphere catalogue");
        }

        Map<String, Double> genreWeights = new HashMap<>();
        Map<String, Double> langWeights = new HashMap<>();
        Set<Long> excludeIds = new HashSet<>();

        List<WatchlistItem> wl = watchlistRepository
                .findAllByUserId(user.getId(), PageRequest.of(0, 60))
                .getContent();
        for (WatchlistItem item : wl) {
            Content c = item.getContent();
            if (c == null) continue;
            excludeIds.add(c.getId());
            if (c.getOriginalLanguage() != null) {
                langWeights.merge(c.getOriginalLanguage().toLowerCase(Locale.ROOT), 3.0, Double::sum);
            }
            if (c.getGenres() != null) {
                c.getGenres().forEach(g -> genreWeights.merge(g.getName().toLowerCase(Locale.ROOT), 3.0, Double::sum));
            }
        }

        List<WatchHistory> history = watchHistoryRepository
                .findByUserIdOrderByLastWatchedAtDesc(user.getId(), PageRequest.of(0, 40))
                .getContent();
        for (WatchHistory h : history) {
            Content c = h.getContent();
            if (c == null) continue;
            if (c.getOriginalLanguage() != null) {
                langWeights.merge(c.getOriginalLanguage().toLowerCase(Locale.ROOT), 2.5, Double::sum);
            }
            if (c.getGenres() != null) {
                c.getGenres().forEach(g -> genreWeights.merge(g.getName().toLowerCase(Locale.ROOT), 2.5, Double::sum));
            }
        }

        List<ContentInteraction> interactions = interactionRepository.findRecentWithContentByUserId(user.getId());
        for (int i = 0; i < Math.min(interactions.size(), 50); i++) {
            ContentInteraction ci = interactions.get(i);
            Content c = ci.getContent();
            if (c == null) continue;
            double w = ci.getInteractionType() == InteractionType.WATCHLIST_REMOVE ? -1.5 : ci.getWeight();
            if (c.getOriginalLanguage() != null) {
                langWeights.merge(c.getOriginalLanguage().toLowerCase(Locale.ROOT), w, Double::sum);
            }
            if (c.getGenres() != null) {
                c.getGenres().forEach(g -> genreWeights.merge(g.getName().toLowerCase(Locale.ROOT), w, Double::sum));
            }
        }

        if (genreWeights.isEmpty() && langWeights.isEmpty()) {
            return topTrendingDiverse(allActive, safeLimit, "Top picks across StreamSphere");
        }

        return rankBySignals(allActive, excludeIds, genreWeights, langWeights, safeLimit, "Personalized from your Watchlist & viewing tastes");
    }

    public List<Map<String, Object>> getWatchlistBasedRecommendations(String userEmail, int limit) {
        int safeLimit = Math.min(24, Math.max(4, limit));
        if (userEmail == null) return List.of();
        User user = userRepository.findByEmailIgnoreCase(userEmail).orElse(null);
        if (user == null) return List.of();

        List<WatchlistItem> wl = watchlistRepository.findAllByUserId(user.getId(), PageRequest.of(0, 60)).getContent();
        if (wl.isEmpty()) return List.of();

        Map<String, Double> genreWeights = new HashMap<>();
        Map<String, Double> langWeights = new HashMap<>();
        Set<Long> excludeIds = new HashSet<>();

        for (WatchlistItem item : wl) {
            Content c = item.getContent();
            if (c == null) continue;
            excludeIds.add(c.getId());
            if (c.getOriginalLanguage() != null) {
                langWeights.merge(c.getOriginalLanguage().toLowerCase(Locale.ROOT), 3.0, Double::sum);
            }
            if (c.getGenres() != null) {
                c.getGenres().forEach(g -> genreWeights.merge(g.getName().toLowerCase(Locale.ROOT), 3.0, Double::sum));
            }
        }

        return rankBySignals(contentRepository.findAllActiveWithGenres(), excludeIds, genreWeights, langWeights, safeLimit, "Because it matches your Watchlist");
    }

    public List<Map<String, Object>> getSimilarTitles(Long contentId, int limit) {
        int safeLimit = Math.min(24, Math.max(4, limit));
        Content target = contentRepository.findByIdAndActiveTrue(contentId)
                .orElseThrow(() -> new ResourceNotFoundException("Content not found: " + contentId));

        Map<String, Double> genreWeights = new HashMap<>();
        if (target.getGenres() != null) {
            target.getGenres().forEach(g -> genreWeights.put(g.getName().toLowerCase(Locale.ROOT), 5.0));
        }
        Map<String, Double> langWeights = target.getOriginalLanguage() != null
                ? Map.of(target.getOriginalLanguage().toLowerCase(Locale.ROOT), 4.0)
                : Map.of();

        return rankBySignals(
                contentRepository.findAllActiveWithGenres(),
                Set.of(contentId),
                genreWeights,
                langWeights,
                safeLimit,
                "Similar to " + target.getTitle()
        );
    }

    @Transactional
    public void recordInteraction(String userEmail, Long contentId, InteractionType type) {
        if (userEmail == null || contentId == null || type == null) return;
        User user = userRepository.findByEmailIgnoreCase(userEmail).orElse(null);
        Content content = contentRepository.findByIdAndActiveTrue(contentId).orElse(null);
        if (user == null || content == null) return;

        double weight = switch (type) {
            case WATCHLIST_ADD -> 3.0;
            case VIEW -> 2.5;
            case TRAILER_CLICK -> 1.5;
            case VERDICT_VIEW -> 1.5;
            case AI_CLICK -> 2.0;
            case SEARCH_CLICK -> 1.0;
            case WATCHLIST_REMOVE -> -1.0;
        };

        interactionRepository.save(ContentInteraction.builder()
                .user(user)
                .content(content)
                .interactionType(type)
                .weight(weight)
                .build());

        refreshUserPreferencesSnapshot(user);
    }

    private void refreshUserPreferencesSnapshot(User user) {
        List<WatchlistItem> wl = watchlistRepository.findAllByUserId(user.getId(), PageRequest.of(0, 40)).getContent();
        Map<String, Long> langCounts = new HashMap<>();
        Map<String, Long> genreCounts = new HashMap<>();
        for (WatchlistItem item : wl) {
            Content c = item.getContent();
            if (c == null) continue;
            if (c.getOriginalLanguage() != null) {
                langCounts.merge(c.getOriginalLanguage(), 1L, Long::sum);
            }
            if (c.getGenres() != null) {
                c.getGenres().forEach(g -> genreCounts.merge(g.getName(), 1L, Long::sum));
            }
        }
        String topLangs = langCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(4)
                .map(Map.Entry::getKey)
                .reduce((a, b) -> a + "," + b)
                .orElse("");
        String topGenres = genreCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(6)
                .map(Map.Entry::getKey)
                .reduce((a, b) -> a + "," + b)
                .orElse("");

        UserPreference pref = preferenceRepository.findByUserId(user.getId())
                .orElseGet(() -> UserPreference.builder().user(user).build());
        pref.setPreferredLanguages(topLangs);
        pref.setPreferredGenres(topGenres);
        preferenceRepository.save(pref);
    }

    private List<Map<String, Object>> rankBySignals(
            List<Content> pool,
            Set<Long> excludeIds,
            Map<String, Double> genreWeights,
            Map<String, Double> langWeights,
            int limit,
            String reasonLabel
    ) {
        record Scored(Content c, double score, String reason) {}
        List<Scored> scored = new ArrayList<>();

        for (Content c : pool) {
            if (excludeIds.contains(c.getId())) continue;
            double score = 0.0;
            List<String> matchedGenres = new ArrayList<>();
            if (c.getGenres() != null) {
                for (Genre g : c.getGenres()) {
                    double gw = genreWeights.getOrDefault(g.getName().toLowerCase(Locale.ROOT), 0.0);
                    if (gw > 0) {
                        score += gw * 4.0;
                        matchedGenres.add(g.getName());
                    }
                }
            }
            if (c.getOriginalLanguage() != null) {
                double lw = langWeights.getOrDefault(c.getOriginalLanguage().toLowerCase(Locale.ROOT), 0.0);
                score += lw * 3.0;
            }
            if (c.getRating() != null) score += c.getRating() * 1.5;
            if (c.getPopularity() != null) score += Math.min(20.0, c.getPopularity() * 0.1);

            String reason = matchedGenres.isEmpty()
                    ? reasonLabel
                    : reasonLabel + " (" + String.join(", ", matchedGenres.stream().limit(2).toList()) + ")";
            scored.add(new Scored(c, score, reason));
        }

        scored.sort((a, b) -> Double.compare(b.score(), a.score()));
        return scored.stream()
                .limit(limit)
                .map(s -> toItemMap(s.c(), s.reason()))
                .toList();
    }

    private List<Map<String, Object>> topTrendingDiverse(List<Content> pool, int limit, String reasonLabel) {
        return pool.stream()
                .sorted((a, b) -> {
                    double sA = (a.getPopularity() != null ? a.getPopularity() : 0.0) + (a.getRating() != null ? a.getRating() * 5.0 : 0.0);
                    double sB = (b.getPopularity() != null ? b.getPopularity() : 0.0) + (b.getRating() != null ? b.getRating() * 5.0 : 0.0);
                    return Double.compare(sB, sA);
                })
                .limit(limit)
                .map(c -> toItemMap(c, reasonLabel))
                .toList();
    }

    private Map<String, Object> toItemMap(Content c, String reason) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("tmdbId", "TMDB".equals(c.getExternalSource()) ? c.getExternalId() : null);
        m.put("contentType", c.getContentType());
        m.put("title", c.getTitle());
        m.put("originalTitle", c.getOriginalTitle());
        m.put("overview", c.getOverview());
        m.put("originalLanguage", c.getOriginalLanguage());
        m.put("releaseYear", c.getReleaseYear());
        m.put("posterPath", c.getPosterPath());
        m.put("backdropPath", c.getBackdropPath());
        m.put("rating", c.getRating());
        m.put("voteCount", c.getVoteCount());
        m.put("popularity", c.getPopularity());
        m.put("genres", c.getGenres() == null ? List.of() : c.getGenres().stream().map(Genre::getName).toList());
        m.put("reason", reason);
        return m;
    }
}
