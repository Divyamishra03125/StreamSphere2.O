# StreamSphere REST API Documentation

Interactive Swagger UI is served at `http://localhost:8080/swagger-ui.html` and raw OpenAPI JSON at `/v3/api-docs`.

## Public / Discovery Endpoints

- `GET /api/movies` — Paginated, filterable (`q`, `language`, `genre`, `yearFrom`, `yearTo`, `minRating`, `sort`, `page`, `size`)
- `GET /api/movies/{id}`, `GET /api/movies/trending`, `GET /api/movies/popular`, `GET /api/movies/top-rated`, `GET /api/movies/{id}/similar`, `GET /api/movies/{id}/cast`
- `GET /api/series`, `GET /api/series/{id}`, `GET /api/series/trending`, `GET /api/series/popular`
- `GET /api/series/{id}/seasons`, `GET /api/series/{id}/seasons/{seasonNumber}`, `GET /api/seasons/{seasonId}/episodes`, `GET /api/episodes/{episodeId}`
- `GET /api/actors`, `GET /api/actors/search?q=...`, `GET /api/actors/{id}`, `GET /api/actors/{id}/movies`, `GET /api/actors/{id}/series`, `GET /api/actors/{id}/credits`
- `GET /api/search?q=...&type=ALL|MOVIE|SERIES|ACTOR`
- `POST /api/ai/recommend` — Grounded Sphere AI recommendations (rate-limited per user/client)
- `GET /api/verdicts/{contentId}` — Cached or metadata-derived spoiler-free verdict
- `GET /api/connect/{contentId}?region=IN`, `GET /api/providers?region=IN`
- `GET` / `HEAD /api/stream/{assetId}` — HTTP 200 / 206 Byte-Range streaming (`?playbackToken=` or `Authorization: Bearer ...` when `requiresAuth=true`)
- `GET /api/tmdb/**` — Credential-hiding TMDB backend proxy

## Authentication & Authenticated User Endpoints

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`
- `GET /api/users/me`, `PUT /api/users/me`, `PUT /api/users/me/password`
- `POST /api/verdicts/{contentId}/generate?refresh=true|false`
- `GET /api/watchlist`, `POST /api/watchlist/{contentId}`, `POST /api/watchlist`, `DELETE /api/watchlist/{contentId}`, `GET /api/watchlist/check/{contentId}`
- `GET /api/history`, `POST /api/history/progress`, `PUT /api/history/{contentId}`, `DELETE /api/history/{id}`

## Admin Endpoints (`ROLE_ADMIN`)

- `POST` / `PUT` / `DELETE /api/admin/movies`, `/api/admin/series`, `/api/admin/video-assets`
- `POST /api/admin/series/{seriesId}/seasons`, `/api/admin/seasons/{seasonId}/episodes`
- `POST` / `PUT /api/admin/actors`
- `POST /api/admin/catalogue/import`, `POST /api/admin/catalogue/sync`, `GET /api/admin/catalogue/jobs/{jobId}`
- `GET /api/admin/catalogue/stats`, `GET /api/admin/catalogue/logs`
