# StreamSphere Backend Architecture

## Modular Monolith Structure

`com.streamsphere` is organized by business capability in a single deployable JAR:

| Package | Responsibility |
| --- | --- |
| `auth` | Registration, login, HTTP-only refresh-token rotation + reuse detection, logout |
| `user` | User profile lookup, profile updates, password changes, `Role` (`USER`, `ADMIN`) |
| `security` | Stateless HMAC-SHA256 `JwtService`, `JwtAuthenticationFilter`, `CustomUserDetailsService`, JSON 401/403 handler |
| `catalogue` | Shared `Content` base entity, `Genre`, `CatalogueImportService`, `CatalogueUpsertHelper`, `CatalogueSeederRunner`, unified `SearchController` |
| `movie` | `Movie` entity, JPA specifications, `MovieService`, `MovieMapper`, `MovieController` |
| `series` | `WebSeries`, `Season`, `Episode` hierarchy, `SeriesService`, `SeriesController` |
| `cast` | `Actor`, `CastCredit`, partial actor search & deduplicated cross-catalogue credits |
| `ai` | `AiRecommendationService` (sanitization, RPM rate-limiting, preference extraction, DB ranking, Spring AI `ChatClient` integration) |
| `verdict` | `VerdictService` (spoiler-free cached & AI/metadata verdict generation) |
| `connect` | `ConnectService` (`StreamingProvider`, `ContentAvailability`, regional lookup + optional TMDB Watch Providers sync) |
| `watchlist` | Per-user isolated persistent watchlist CRUD |
| `history` | Per-user playback resume tracking and auto-completion threshold (`>= 95%`) |
| `streaming` | `ByteRangeParser`, `StorageService`, `PlaybackAuthorizationService`, `VideoStreamingService` (`StreamingResponseBody` + `RandomAccessFile`) |
| `tmdb` | Resiliency-wrapped `TmdbClient` (timeouts, 429 retries, Caffeine cache) & `/api/tmdb/*` backend proxy |
| `admin` | Role-gated (`/api/admin/**`) CRUD, video asset registration, sync jobs, and catalogue stats |
| `config` / `exception` / `common` | CORS, OpenAPI, Caffeine, properties binding, RFC-clean `GlobalExceptionHandler` |

## Streaming Flow (`GET /api/stream/{assetId}`)

1. `VideoStreamingController` extracts optional `Range` header, `?playbackToken=`, and Spring Security `Authentication`.
2. `PlaybackAuthorizationService` verifies `asset.isEnabled()`, `authorizationStatus == "AUTHORIZED"`, `LOCAL_FILE`/`OBJECT_STORAGE`, and either authenticated JWT user OR valid asset-scoped `playbackToken`.
3. `StorageService` normalizes `storageKey` inside `app.storage.video-directory` and rejects any `..`, leading `/`, or drive-letter traversal (`403`).
4. `ByteRangeParser` parses `bytes=start-end`, `bytes=start-`, or `bytes=-suffix` and validates bounds (`416 Range Not Satisfiable` + `Content-Range: bytes */total` on invalid ranges).
5. `VideoStreamingService` streams bounded 64KB slices via `RandomAccessFile` and emits `200 OK` or `206 Partial Content` with `Accept-Ranges: bytes`.
