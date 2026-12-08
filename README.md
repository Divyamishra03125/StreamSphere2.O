# StreamSphere 2.0

**Beyond Streaming. Discover Smarter.**

StreamSphere is an AI-assisted OTT streaming and cinema discovery platform built with **React.js (Vite)**, **Spring Boot (Java 21)**, and **PostgreSQL**.

## Repository Structure

- `streamsphere/` — React 18 + Vite frontend (Home, Movies, Web Series, Sphere AI, Sphere Cast, Sphere Verdict, Sphere Connect, Watchlist, Security-Question Password Recovery, and Admin Dashboard).
- `streamsphere-backend/` — Spring Boot 3.5 (Java 21) REST API with Flyway migrations, Spring Security + JWT, HTTP Byte-Range video streaming, and PostgreSQL catalogue persistence.

## Deploying Frontend to Vercel

1. Import `Divyamishra03125/StreamSphere2.O` in Vercel.
2. Set **Root Directory** to `streamsphere`.
3. **Framework Preset:** `Vite` (`streamsphere/vercel.json` is pre-configured with SPA rewrites).
4. Set environment variables:
   - `VITE_APP_MODE=demo` (runs standalone with the permanent bundled catalogue) **or** `VITE_APP_MODE=live` with `VITE_API_BASE_URL=https://<your-hosted-backend-domain>/api` when connecting a deployed Spring Boot backend.
