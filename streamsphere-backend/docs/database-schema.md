# Database Schema (Flyway V1 – V14)

Managed deterministically via Flyway migrations (`src/main/resources/db/migration/`) with `spring.jpa.hibernate.ddl-auto=validate`.

| Migration | Tables / Objects | Purpose |
| --- | --- | --- |
| `V1__create_users.sql` | `users` | Accounts, BCrypt hashes, `role` (`USER`/`ADMIN`), preferences |
| `V2__create_auth_tokens.sql` | `refresh_tokens` | SHA-256 hashed rotating refresh tokens with `revoked_at` |
| `V3__create_catalogue.sql` | `contents` | Shared movie/series base table (`external_source`, `external_id`, `content_type`, title, language, ratings, URLs) |
| `V4__create_movies_and_series.sql` | `movies`, `web_series` | Type-specific extensions (`runtime_minutes`, `director`, `series_status`, `number_of_seasons`) |
| `V5__create_seasons_and_episodes.sql` | `seasons`, `episodes` | Hierarchical series seasons and episode metadata |
| `V6__create_actors_and_cast.sql` | `actors`, `cast_credits` | Normalized actor directory & deduplicated `ACTING` credits |
| `V7__create_genres.sql` | `genres`, `content_genres` | Normalized genres & many-to-many join |
| `V8__create_watchlist.sql` | `watchlist` | Unique `(user_id, content_id)` watchlist persistence |
| `V9__create_verdicts.sql` | `verdicts` | Cached spoiler-free AI/metadata verdicts (`JSONB` lists in PostgreSQL) |
| `V10__create_streaming_providers.sql` | `streaming_providers`, `content_availability` | Regional OTT platform listings (`IN`, `US`, etc.) |
| `V11__create_video_assets.sql` | `video_assets` | Authorized playable assets (local/object storage keys, MIME types, sizes) |
| `V12__create_watch_history.sql` | `watch_history` | Resume timestamps, duration, and completion flag per user |
| `V13__create_catalogue_sync_logs.sql` | `catalogue_sync_logs` | Audit trail for bundled seeding and TMDB sync jobs |
| `V14__create_database_indexes.sql` | `idx_*` (12 indexes) | Composite & sort indexes on title, language, year, popularity, rating, actor, cast credits, watchlist, availability, history |
