# StreamSphere Backend Setup Guide

## 1. Prerequisites

- **Java 25** (JDK 25+)
- **Maven 3.9+**
- **PostgreSQL 16+** (for local/production runtime) or **Docker Desktop**
- Optional: **TMDB API Read Access Token** (`TMDB_ACCESS_TOKEN`) for live metadata/watch-provider sync
- Optional: **OpenAI API Key** (`OPENAI_API_KEY` + `AI_ENABLED=true`) for Spring AI narrative enrichment

## 2. Environment Configuration

Copy `.env.example` to `.env`:

```env
SPRING_PROFILES_ACTIVE=dev
DB_URL=jdbc:postgresql://localhost:5432/streamsphere2.0
DB_USERNAME=postgres
DB_PASSWORD=your_secure_postgres_password
JWT_SECRET=replace-with-random-256-bit-base64-secret-at-least-32-chars
TMDB_ACCESS_TOKEN=
OPENAI_API_KEY=disabled-placeholder-key
AI_ENABLED=false
FRONTEND_URL=http://localhost:5173
VIDEO_DIRECTORY=./videos
SEED_CATALOGUE_ON_EMPTY=true
```

## 3. Running with PostgreSQL Locally

1. Create database `streamsphere2.0` in PostgreSQL:
   ```sql
   CREATE DATABASE "streamsphere2.0";
   ```
2. Start backend (Flyway applies `V1`–`V14` and `CatalogueSeederRunner` seeds 1,200 movies & 435 web series if empty):
   ```powershell
   $env:JAVA_HOME = 'C:\Program Files\Java\jdk-25'
   mvn -f streamsphere-backend\pom.xml spring-boot:run
   ```

## 4. Running via Docker Compose

```bash
cd streamsphere-backend
docker compose up --build
```

## 5. Connecting the React Frontend

In `streamsphere/.env.local`:

```env
VITE_APP_MODE=live
VITE_API_BASE_URL=http://localhost:8080/api
```

Then start the frontend (`npm run dev` in `streamsphere/`).
