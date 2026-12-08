# StreamSphere — AI-Powered Movie & Web Series Discovery Platform

**Tagline:** *Beyond Streaming. Discover Cinema.*

StreamSphere is a React + Vite movie and web series discovery platform featuring a dark purple-and-cyan design system (`#080910`, `#10121C`, `#161824`, `#7C3AED`, `#06B6D4`, Poppins + Inter), engineered with a **Hybrid Permanent + TMDB Proxy Catalogue Architecture** and structured for Java 21 + Spring Boot + PostgreSQL + Spring AI backend integration.

## Hybrid Catalogue Architecture

1. **Permanent Preloaded Catalogue (`src/data/`)**:
   - `movies.json`: Verified multi-language film catalogue across Hindi, English, Telugu, Tamil, Malayalam, Kannada, Marathi, Korean, Japanese, French, Spanish, German, Bengali, and Punjabi, with TMDB/IMDb identifiers, cast lists, directors, synopses, and verified artwork.
   - `webSeries.json`, `seasons.json`, `episodes.json`: Verified Indian and international web series with accurate original languages, season breakdowns, and episode listings (never inventing unverified episode lists).
   - `actors.json`: Persistent actor directory with TMDB person identifiers, profile images, and movie/series counts.
2. **Centralized Catalogue & Dynamic Discovery (`src/services/catalogueService.js`, `src/services/tmdbService.js`)**:
   - All private TMDB API credentials live strictly on the Spring Boot backend proxy (`/api/tmdb/*`). Zero TMDB secrets appear in React source code.
   - Supports TMDB endpoints (`/discover/movie`, `/discover/tv`, `/search/multi`, `/search/movie`, `/search/tv`, `/search/person`, `/movie/{id}/*`, `/tv/{id}/*`, `/person/{id}/movie_credits`, `/person/{id}/tv_credits`) with response TTL caching, 429 retry handling, and offline-safe CORS fallback.

## Key Features

- **Dedicated Movies Hub (`/movies`, `/explore` redirect)**: Categories (`Popular Movies`, `Bollywood Movies`, `South Indian Movies`, `Hollywood Movies`, `Classic Movies`, `Latest Movies`, `Top-Rated Movies`, `Hidden Gems`, `Action`, `Comedy`, `Suspense & Thriller`, `Romantic`, `Horror`), filtering, sorting, Load More, and pagination (`24` titles per page).
- **Dedicated Web Series Hub (`/web-series`, `/web-series/:id`)**: Categories (`Popular Indian Web Series`, `International Web Series`, `Crime & Thriller Series`, `Comedy Series`, `Drama Series`, `Regional Web Series`, `Top-Rated Series`), season/episode selectors, and pagination.
- **Dynamic Global Search (`/search`) & Quick Overlay**: Searches local catalogue + dynamic discovery layer, merges/deduplicates without merging cross-language remakes, and caches retrieved titles so opening full details works seamlessly.
- **Sphere Cast (`/sphere-cast`, `/sphere-cast/actor/:actorId`)**: Single-actor case-insensitive partial/full autocomplete (*Salman* -> *Salman Khan*), Popular Stars showcase, and **All | Movies | Web Series** tabs filtered to verified acting credits.
- **Sphere Verdict (`/sphere-verdict`, `/sphere-verdict/:movieId`)**, **Sphere AI (`/sphere-ai`)**, **Sphere Connect (`/sphere-connect`)**, **Watchlist (`/watchlist`)**, & **Authorized Playback (`/watch/:id`)**.

## Attribution & Environment

- Copy `.env.example` to `.env` to configure `VITE_APP_MODE=live` and `VITE_API_BASE_URL=http://localhost:8080/api`.
- This application uses TMDB API-compatible metadata architecture (via backend proxy) and is not endorsed or certified by TMDB.

## Scripts

```bash
npm install
npm run dev       # Start Vite dev server on http://localhost:5173
npm test          # Run Vitest + React Testing Library test suite
npm run build     # Build production bundle into dist/
```
