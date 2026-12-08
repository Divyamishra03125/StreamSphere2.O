package com.streamsphere.tmdb.client;

import com.streamsphere.config.TmdbProperties;
import com.streamsphere.exception.ExternalApiException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Map;

@Slf4j
@Component
public class TmdbClient {

    private final TmdbProperties props;
    private final RestClient restClient;

    public TmdbClient(TmdbProperties props) {
        this.props = props;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(props.getConnectTimeoutMs());
        factory.setReadTimeout(props.getReadTimeoutMs());
        this.restClient = RestClient.builder()
                .baseUrl(props.getBaseUrl())
                .requestFactory(factory)
                .build();
    }

    public boolean isConfigured() {
        return props.isConfigured();
    }

    public String buildImageUrl(String path, String size) {
        if (path == null || path.isBlank()) return null;
        if (path.startsWith("http://") || path.startsWith("https://")) return path;
        return props.getImageBaseUrl() + "/" + size + (path.startsWith("/") ? "" : "/") + path;
    }

    @Cacheable(value = "tmdb", key = "#path + '::' + (#params != null ? #params.toString() : '')", unless = "#result == null")
    @SuppressWarnings("unchecked")
    public Map<String, Object> get(String path, Map<String, ?> params) {
        if (!isConfigured()) {
            throw new ExternalApiException("TMDB API credentials are not configured on the backend.");
        }

        UriComponentsBuilder uri = UriComponentsBuilder.fromPath(path);
        if (params != null) {
            params.forEach((k, v) -> {
                if (v != null && !String.valueOf(v).isBlank()) {
                    uri.queryParam(k, v);
                }
            });
        }
        String finalUri = uri.build().toUriString();

        int maxAttempts = 3;
        long backoffMs = 500L;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                return restClient.get()
                        .uri(finalUri)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + props.getAccessToken())
                        .retrieve()
                        .body(Map.class);
            } catch (HttpClientErrorException ex) {
                if (ex.getStatusCode() == HttpStatus.UNAUTHORIZED || ex.getStatusCode() == HttpStatus.FORBIDDEN) {
                    throw new ExternalApiException("TMDB rejected backend credentials.", ex);
                }
                if (ex.getStatusCode() == HttpStatus.NOT_FOUND) {
                    return null;
                }
                if (ex.getStatusCode() == HttpStatus.TOO_MANY_REQUESTS && attempt < maxAttempts) {
                    sleepSafe(backoffMs * attempt);
                    continue;
                }
                throw new ExternalApiException("TMDB client error: " + ex.getStatusCode(), ex);
            } catch (Exception ex) {
                if (attempt == maxAttempts) {
                    throw new ExternalApiException("Failed to contact TMDB API after retries.", ex);
                }
                sleepSafe(backoffMs * attempt);
            }
        }
        return null;
    }

    public Map<String, Object> discoverMovies(String languageCode, int page) {
        return get("/discover/movie", Map.of(
                "with_original_language", languageCode,
                "sort_by", "popularity.desc",
                "page", page
        ));
    }

    public Map<String, Object> discoverSeries(String languageCode, int page) {
        return get("/discover/tv", Map.of(
                "with_original_language", languageCode,
                "sort_by", "popularity.desc",
                "page", page
        ));
    }

    public Map<String, Object> searchMulti(String query, int page) {
        return get("/search/multi", Map.of("query", query, "page", page));
    }

    public Map<String, Object> searchMovies(String query, int page) {
        return get("/search/movie", Map.of("query", query, "page", page));
    }

    public Map<String, Object> searchSeries(String query, int page) {
        return get("/search/tv", Map.of("query", query, "page", page));
    }

    public Map<String, Object> searchPerson(String query, int page) {
        return get("/search/person", Map.of("query", query, "page", page));
    }

    public Map<String, Object> getMovieDetails(long movieId) {
        return get("/movie/" + movieId, Map.of());
    }

    public Map<String, Object> getMovieCredits(long movieId) {
        return get("/movie/" + movieId + "/credits", Map.of());
    }

    public Map<String, Object> getMovieVideos(long movieId) {
        return get("/movie/" + movieId + "/videos", Map.of());
    }

    public Map<String, Object> getMovieWatchProviders(long movieId) {
        return get("/movie/" + movieId + "/watch/providers", Map.of());
    }

    public Map<String, Object> getSeriesDetails(long seriesId) {
        return get("/tv/" + seriesId, Map.of());
    }

    public Map<String, Object> getSeriesCredits(long seriesId) {
        return get("/tv/" + seriesId + "/credits", Map.of());
    }

    public Map<String, Object> getSeriesSeason(long seriesId, int seasonNumber) {
        return get("/tv/" + seriesId + "/season/" + seasonNumber, Map.of());
    }

    public Map<String, Object> getSeriesWatchProviders(long seriesId) {
        return get("/tv/" + seriesId + "/watch/providers", Map.of());
    }

    public Map<String, Object> getPersonDetails(long personId) {
        return get("/person/" + personId, Map.of());
    }

    public Map<String, Object> getPersonCombinedCredits(long personId) {
        return get("/person/" + personId + "/combined_credits", Map.of());
    }

    public Map<String, Object> getPersonImages(long personId) {
        return get("/person/" + personId + "/images", Map.of());
    }

    public Map<String, Object> getPersonMovieCredits(long personId) {
        return get("/person/" + personId + "/movie_credits", Map.of());
    }

    public Map<String, Object> getPersonTvCredits(long personId) {
        return get("/person/" + personId + "/tv_credits", Map.of());
    }

    private void sleepSafe(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
    }
}
