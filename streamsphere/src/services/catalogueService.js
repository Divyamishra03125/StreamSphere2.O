import rawMovies from '../data/movies.json';
import rawSeries from '../data/webSeries.json';
import rawActors from '../data/actors.json';
import rawSeasons from '../data/seasons.json';
import rawEpisodes from '../data/episodes.json';
import { api, isLiveModeConfigured } from './api';
import {
  cacheDynamicItems,
  getCachedDynamicItems,
  normalizeTmdbMovie,
  normalizeTmdbSeries,
  tmdbService,
} from './tmdbService';
import { normalizeMovieCatalog } from '../utils/movieNormalizer';
import { toActorId } from '../data/actors';
import { searchActors } from '../utils/actorSearch';

export function getPermanentMoviesRaw() {
  return rawMovies;
}

export function getPermanentSeriesRaw() {
  return rawSeries;
}

export function getPermanentActorsRaw() {
  return rawActors;
}

export function getPermanentSeasonsMap() {
  return rawSeasons;
}

export function getPermanentEpisodesMap() {
  return rawEpisodes;
}

export function deduplicateCatalogueItems(items = []) {
  const seenTmdb = new Set();
  const seenKeys = new Set();
  const out = [];

  for (const item of items) {
    if (!item || !item.title) continue;
    const type = item.contentType || 'MOVIE';
    if (item.tmdbId) {
      const tKey = `${type}::${item.tmdbId}`;
      if (seenTmdb.has(tKey)) continue;
      seenTmdb.add(tKey);
    }
    const key = `${type}::${item.title.toLowerCase()}::${item.language || ''}::${item.releaseYear || ''}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    out.push(item);
  }
  return out;
}

/**
 * Resolves a movie or series by ID across:
 * 1) Current context/local catalogue
 * 2) Cached dynamic API search results (localStorage)
 */
export function resolveItemFromCatalogueOrCache(id, localCatalogue = []) {
  const localHit = localCatalogue.find((item) => String(item.id) === String(id));
  if (localHit) return localHit;
  const cached = getCachedDynamicItems();
  return cached.find((item) => String(item.id) === String(id)) || null;
}

/**
 * Layer 1 + Layer 2 Hybrid Global Search:
 * Searches permanent local catalogue + cached dynamic discoveries, then queries TMDB backend proxy
 * (or CORS-safe public Wikipedia/TVMaze fallback when backend proxy is offline), merges & deduplicates.
 */
export async function searchHybridCatalogue(
  query,
  localCatalogue = [],
  { contentType = 'ALL', includeRemote = true } = {}
) {
  const q = String(query || '').trim().toLowerCase();
  const cachedExtras = getCachedDynamicItems();
  const pool = deduplicateCatalogueItems([...localCatalogue, ...cachedExtras]);

  const localMatches = pool.filter((item) => {
    if (contentType !== 'ALL' && (item.contentType || 'MOVIE') !== contentType) return false;
    if (!q) return true;
    const hay = `${item.title} ${item.originalTitle || ''} ${item.language} ${(item.genres || []).join(' ')} ${item.director || ''} ${(item.cast || []).join(' ')} ${item.releaseYear || ''}`.toLowerCase();
    return hay.includes(q);
  });

  if (!includeRemote || q.length < 2) {
    return {
      localMatches,
      dynamicMatches: [],
      mergedResults: localMatches,
      source: 'local',
    };
  }

  let remoteNormalized = [];
  let remoteActors = [];
  if (isLiveModeConfigured()) {
    try {
      const res = await api.get('/search', { params: { q: query, type: contentType, size: 30 } }).catch(() => null);
      const rawResults = res?.data?.results || [];
      if (Array.isArray(rawResults) && rawResults.length > 0) {
        remoteNormalized = rawResults.map((r) => ({
          id: r.id ?? r.tmdbId,
          tmdbId: r.tmdbId,
          contentType: r.contentType || 'MOVIE',
          title: r.title,
          originalTitle: r.originalTitle || r.title,
          language: r.language,
          releaseYear: r.releaseYear,
          posterUrl: r.posterUrl,
          rating: r.rating,
          genres: r.genres || [],
          sourceLayer: r.sourceLayer || 'POSTGRESQL',
        }));
      }
      if (Array.isArray(res?.data?.actors)) {
        remoteActors = res.data.actors;
      }
    } catch {
      // Fall through to TMDB/public fallback
    }
  }
  if (remoteNormalized.length === 0 && tmdbService.isProxyAvailable()) {
    try {
      const multi = await tmdbService.searchMulti(query, 1);
      for (const r of multi?.results || []) {
        if (r.media_type === 'movie' && contentType !== 'SERIES') {
          remoteNormalized.push(normalizeTmdbMovie(r));
        } else if (r.media_type === 'tv' && contentType !== 'MOVIE') {
          remoteNormalized.push(normalizeTmdbSeries(r));
        }
      }
      cacheDynamicItems(remoteNormalized);
    } catch {
      remoteNormalized = await tmdbService.searchPublicFallback(query, { contentType });
    }
  } else if (remoteNormalized.length === 0 && !isLiveModeConfigured()) {
    remoteNormalized = await tmdbService.searchPublicFallback(query, { contentType });
  }

  const mergedResults = deduplicateCatalogueItems([...localMatches, ...remoteNormalized]).filter(
    (item) => contentType === 'ALL' || (item.contentType || 'MOVIE') === contentType
  );
  const localIds = new Set(localMatches.map((m) => String(m.id)));
  const dynamicMatches = mergedResults.filter((m) => !localIds.has(String(m.id)));

  return {
    localMatches,
    dynamicMatches,
    mergedResults,
    remoteNormalized,
    remoteActors,
    source: isLiveModeConfigured() ? 'live-backend' : tmdbService.isProxyAvailable() ? 'tmdb-proxy' : 'hybrid-public',
  };
}

export async function searchCatalogueRemoteOrLocal(localCatalogue = [], query = '', { limit = 10, signal } = {}) {
  const trimmed = String(query || '').trim();
  if (!trimmed) {
    return { movies: [], series: [], actors: [], genres: [] };
  }
  if (isLiveModeConfigured()) {
    try {
      const res = await api.get('/search/suggestions', {
        params: { q: trimmed, limit },
        signal,
      });
      const data = res.data || {};
      const mapItem = (r) => ({
        id: r.id ?? r.tmdbId,
        tmdbId: r.tmdbId,
        contentType: r.contentType || 'MOVIE',
        title: r.title,
        originalTitle: r.originalTitle || r.title,
        language: r.language,
        releaseYear: r.releaseYear,
        posterUrl: r.posterUrl,
        rating: r.rating,
        genres: r.genres || [],
      });
      return {
        movies: (data.movies || []).map(mapItem),
        series: (data.series || []).map(mapItem),
        actors: data.actors || [],
        genres: data.genres || [],
      };
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') throw err;
    }
  }
  const qLower = trimmed.toLowerCase();
  const movies = localCatalogue
    .filter((m) => (m.contentType || 'MOVIE') !== 'SERIES' && m.title.toLowerCase().includes(qLower))
    .slice(0, limit);
  const series = localCatalogue
    .filter((s) => s.contentType === 'SERIES' && s.title.toLowerCase().includes(qLower))
    .slice(0, limit);
  return { movies, series, actors: [], genres: [] };
}

/**
 * Dynamic actor search & verified acting credits (Sphere Cast).
 * Supports permanent actor directory + TMDB person lookup / Wikipedia & TVMaze public fallback.
 */
export async function searchActorHybrid(query, localActors = []) {
  const q = String(query || '').trim();
  const localHits = searchActors(localActors, q);
  if (q.length < 2) return localHits;

  if (tmdbService.isProxyAvailable()) {
    try {
      const data = await tmdbService.searchPerson(q, 1);
      const remotePeople = (data?.results || [])
        .filter((p) => !p.known_for_department || p.known_for_department === 'Acting')
        .slice(0, 8)
        .map((p) => ({
          id: toActorId(p.name),
          tmdbId: p.id,
          name: p.name,
          imageUrl: p.profile_path ? `https://image.tmdb.org/t/p/w300${p.profile_path}` : null,
          movieCount: 0,
          seriesCount: 0,
          totalCount: 0,
          languages: [],
          isRemote: true,
        }));
      const byId = new Map(localHits.map((a) => [a.id, a]));
      for (const rp of remotePeople) {
        if (!byId.has(rp.id)) {
          byId.set(rp.id, rp);
        } else if (!byId.get(rp.id).tmdbId) {
          byId.set(rp.id, { ...byId.get(rp.id), tmdbId: rp.tmdbId, imageUrl: byId.get(rp.id).imageUrl || rp.imageUrl });
        }
      }
      return [...byId.values()];
    } catch {
      // Fallback gracefully
    }
  }

  return localHits;
}

/**
 * Retrieves an actor's external acting credits (filtering strictly to acting roles, excluding crew-only items)
 * and merges without duplicating the permanent local catalogue.
 */
export async function fetchExternalActorCredits(actor, localTitles = []) {
  if (!actor) return { movies: [], series: [] };

  let extMovies = [];
  let extSeries = [];

  if (tmdbService.isProxyAvailable()) {
    try {
      let personId = actor.tmdbId || null;
      if (!personId) {
        const res = await tmdbService.searchPerson(actor.name, 1);
        const match = (res?.results || []).find(
          (p) => p.name?.toLowerCase() === actor.name.toLowerCase()
        ) || res?.results?.[0];
        personId = match?.id || null;
      }

      if (personId) {
        const [movieCredits, tvCredits] = await Promise.all([
          tmdbService.getPersonMovieCredits(personId),
          tmdbService.getPersonTvCredits(personId),
        ]);

        // Only use .cast (strictly acting credits, NEVER .crew)
        extMovies = (movieCredits?.cast || [])
          .filter((c) => Boolean(c.title))
          .map((c) =>
            normalizeTmdbMovie({
              id: c.id,
              title: c.title,
              original_title: c.original_title,
              release_date: c.release_date,
              original_language: c.original_language,
              genre_ids: c.genre_ids,
              poster_path: c.poster_path,
              backdrop_path: c.backdrop_path,
              overview: c.overview,
              vote_average: c.vote_average,
              vote_count: c.vote_count,
              popularity: c.popularity,
            })
          )
          .filter(Boolean);

        extSeries = (tvCredits?.cast || [])
          .filter((c) => Boolean(c.name))
          .map((c) =>
            normalizeTmdbSeries({
              id: c.id,
              name: c.name,
              original_name: c.original_name,
              first_air_date: c.first_air_date,
              original_language: c.original_language,
              genre_ids: c.genre_ids,
              poster_path: c.poster_path,
              backdrop_path: c.backdrop_path,
              overview: c.overview,
              vote_average: c.vote_average,
              vote_count: c.vote_count,
              popularity: c.popularity,
            })
          )
          .filter(Boolean);
      }
    } catch {
      // Fallback cleanly to local/TVMaze credits
    }
  } else {
    // Public fallback via TVMaze actor credits when backend proxy isn't live
    try {
      const pRes = await fetch(`https://api.tvmaze.com/search/people?q=${encodeURIComponent(actor.name)}`);
      if (pRes.ok) {
        const people = await pRes.json();
        const hit = people.find((x) => x?.person?.name?.toLowerCase() === actor.name.toLowerCase()) || people[0];
        if (hit?.person?.id) {
          const cRes = await fetch(`https://api.tvmaze.com/people/${hit.person.id}/castcredits?embed=show`);
          if (cRes.ok) {
            const credits = await cRes.json();
            for (const entry of credits || []) {
              const show = entry?._embedded?.show;
              if (!show?.name) continue;
              extSeries.push({
                id: `series-tvm-${show.id}`,
                contentType: 'SERIES',
                title: show.name,
                originalTitle: show.name,
                releaseYear: show.premiered ? Number(show.premiered.slice(0, 4)) : null,
                language: show.language || 'English',
                genres: (show.genres || []).length ? show.genres : ['Drama'],
                posterUrl: show.image?.medium || show.image?.original || null,
                backdropUrl: show.image?.original || show.image?.medium || null,
                description: show.summary ? show.summary.replace(/<[^>]+>/g, '').trim() : null,
                cast: [actor.name],
                castIds: [actor.id],
                status: show.status === 'Ended' ? 'Completed' : show.status === 'Running' ? 'Ongoing' : null,
                rating: show.rating?.average ?? null,
                ratingSource: show.rating?.average ? 'TVMaze' : null,
                legalWatchUrl: show.officialSite || show.url || null,
                legalWatchSearchUrl: `https://www.justwatch.com/in/search?q=${encodeURIComponent(show.name)}`,
                sourceLayer: 'public-fallback',
              });
            }
          }
        }
      }
    } catch {
      // Ignore offline errors cleanly
    }
  }

  cacheDynamicItems([...extMovies, ...extSeries]);
  const localIds = new Set(localTitles.map((t) => String(t.id)));
  const merged = deduplicateCatalogueItems([...localTitles, ...extMovies, ...extSeries]);
  const added = merged.filter((m) => !localIds.has(String(m.id)));

  return {
    movies: added.filter((item) => item.contentType !== 'SERIES'),
    series: added.filter((item) => item.contentType === 'SERIES'),
  };
}

export function getCatalogHealthStats(movies = [], series = [], actors = []) {
  const movieLanguages = {};
  for (const m of movies) {
    movieLanguages[m.language] = (movieLanguages[m.language] || 0) + 1;
  }
  return {
    totalMovies: movies.length,
    totalSeries: series.length,
    totalActors: actors.length,
    movieLanguages,
    liveBackendConnected: isLiveModeConfigured(),
    normalizedCheckCount: normalizeMovieCatalog(rawMovies).length,
  };
}
