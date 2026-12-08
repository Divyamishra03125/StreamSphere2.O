# StreamSphere Backend (Spring Boot 3.5 + Java 25 + PostgreSQL)

Production-oriented monolithic Spring Boot backend for **StreamSphere — AI-Powered Movie and Web Series Discovery Platform** (*Beyond Streaming. Discover Cinema.*).

## Key Capabilities

- **Verified Permanent Catalogue & Seeding**: Ships with Flyway schema migrations (`V1__create_users.sql` .. `V14__create_database_indexes.sql`) and `CatalogueImportService`, automatically seeding the verified bundled catalogue (1,200 movies, 435 web series, 2,821+ actors, seasons, and episodes) into PostgreSQL when `contents` is empty, plus async TMDB discovery import (`POST /api/admin/catalogue/import`).
- **Movies & Web Series Discovery**: Filterable, sortable paginated APIs (`/api/movies`, `/api/series`, `/api/series/{id}/seasons/{n}`, `/api/search`) backed by PostgreSQL indexing and Caffeine caching.
- **Sphere Cast**: Case-insensitive single-actor search (`/api/actors/search`) and deduplicated cross-catalogue filmographies (`/api/actors/{id}/movies`, `/api/actors/{id}/series`, `/api/actors/{id}/credits`).
- **Sphere AI (`POST /api/ai/recommend`)**: Catalogue-grounded recommendations combining input sanitization, per-user RPM rate limiting, deterministic keyword/genre/language extraction + DB ranking, and optional Spring AI OpenAI narrative generation (`ai-recommend.st`).
- **Sphere Verdict (`GET /api/verdicts/{contentId}`, `POST /api/verdicts/{contentId}/generate`)**: Cached spoiler-free assessments (`AVAILABLE_METADATA`) with series seasonal commitment metrics.
- **Sphere Connect (`GET /api/connect/{contentId}?region=IN`)**: Honest regional legal streaming availability using DB records and optional TMDB Watch Providers lookup (`UNKNOWN` when unverified — never fabricates platform links).
- **Custom HTTP Byte-Range Video Streaming (`GET`/`HEAD /api/stream/{assetId}`)**: RFC 9110 partial-content (`206`, `200`, `416`) streaming with `RandomAccessFile`, canonical path traversal protection (`StorageService`), and JWT / `?playbackToken=` authorization.
- **Security & User Persistence**: BCrypt (cost 12), stateless HMAC JWT access tokens, HTTP-only hashed refresh-token rotation with reuse detection, persistent per-user Watchlist (`/api/watchlist`) and Watch History (`/api/history`), and role-protected `/api/admin/**` CRUD/stats/sync APIs.
- **OpenAPI / Swagger UI**: Exposed at `/swagger-ui.html` and `/v3/api-docs`.

## Quick Start

1. Copy `.env.example` to `.env` and fill in `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, and optional `TMDB_ACCESS_TOKEN` / `OPENAI_API_KEY`.
2. Ensure Java 25 and PostgreSQL 16+ are running (or run `docker compose up --build`).
3. Run tests (H2 PostgreSQL-mode + Flyway):
   ```powershell
   $env:JAVA_HOME = 'C:\Program Files\Java\jdk-25'
   mvn test
   ```
4. Build & run the JAR:
   ```powershell
   mvn clean package
   java -jar target/streamsphere-backend-1.0.0.jar
   ```

## Documentation

- [Architecture Overview](docs/architecture.md)
- [Database Schema](docs/database-schema.md)
- [API Documentation](docs/api-documentation.md)
- [Local & Docker Setup Guide](docs/setup-guide.md)
- [Postman Collection](postman/StreamSphere.postman_collection.json)
