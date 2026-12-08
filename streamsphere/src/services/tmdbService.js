import { api, isLiveModeConfigured } from './api';
import { toActorId } from '../data/actors';

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';
const RESPONSE_CACHE = new Map();
const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutes in-memory API response cache
const STORAGE_CACHE_KEY = 'ss_dynamic_catalogue_cache_v1';

const GENRE_ID_MAP = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'Drama',
  53: 'Thriller',
  10752: 'War',
  37: 'Adventure',
  10759: 'Action',
  10765: 'Science Fiction',
  10768: 'War',
};

const LANG_CODE_MAP = {
  hi: 'Hindi',
  en: 'English',
  te: 'Telugu',
  ta: 'Tamil',
  ml: 'Malayalam',
  kn: 'Kannada',
  mr: 'Marathi',
  ko: 'Korean',
  ja: 'Japanese',
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  bn: 'Bengali',
  pa: 'Punjabi',
  it: 'Italian',
  zh: 'Mandarin',
};

export function buildTmdbImageUrl(path, size = 'w500') {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${TMDB_IMAGE_BASE}/${size}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function mapLanguageCode(code) {
  if (!code) return 'English';
  const low = String(code).toLowerCase();
  return LANG_CODE_MAP[low] || (code.length > 2 ? code : code.toUpperCase());
}

function readCachedStorage() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_CACHE_KEY)) || {};
  } catch {
    return {};
  }
}

export function getCachedDynamicItems() {
  return Object.values(readCachedStorage());
}

export function cacheDynamicItems(items = []) {
  if (!Array.isArray(items) || items.length === 0) return;
  try {
    const store = readCachedStorage();
    for (const item of items) {
      if (item?.id) store[String(item.id)] = item;
    }
    // Keep cache bounded cleanly to avoid exceeding localStorage quotas
    const entries = Object.entries(store);
    const trimmed = entries.length > 150 ? Object.fromEntries(entries.slice(-150)) : store;
    localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota limitations
  }
}

async function cachedProxyGet(endpoint, params = {}) {
  const key = `${endpoint}::${JSON.stringify(params)}`;
  const hit = RESPONSE_CACHE.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    return hit.data;
  }

  let attempt = 0;
  while (attempt < 2) {
    try {
      const res = await api.get(`/tmdb${endpoint}`, { params });
      RESPONSE_CACHE.set(key, { ts: Date.now(), data: res.data });
      return res.data;
    } catch (err) {
      const status = err?.response?.status;
      if (status === 429 && attempt === 0) {
        const waitMs = Math.min(2500, (Number(err?.response?.headers?.['retry-after']) || 1) * 1000);
        await new Promise((r) => setTimeout(r, waitMs));
        attempt += 1;
        continue;
      }
      throw err;
    }
  }
  return null;
}

export function normalizeTmdbMovie(raw, credits = null, videos = null) {
  if (!raw) return null;
  const tmdbId = raw.id;
  const title = raw.title || raw.name || 'Untitled';
  const year = raw.release_date ? Number(raw.release_date.slice(0, 4)) : null;
  const language = mapLanguageCode(raw.original_language);
  const genres = Array.isArray(raw.genres)
    ? raw.genres.map((g) => g.name).filter(Boolean)
    : (raw.genre_ids || []).map((id) => GENRE_ID_MAP[id]).filter(Boolean);

  const cast = Array.isArray(credits?.cast)
    ? credits.cast.slice(0, 10).map((c) => c.name).filter(Boolean)
    : [];
  const director = Array.isArray(credits?.crew)
    ? credits.crew.filter((c) => c.job === 'Director').map((c) => c.name).join(', ') || null
    : null;

  const ytTrailer = (videos?.results || []).find(
    (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser') && v.key
  );
  const trailerUrl = ytTrailer ? `https://www.youtube.com/embed/${ytTrailer.key}` : null;

  return {
    id: `tmdb-movie-${tmdbId}`,
    tmdbId,
    contentType: 'MOVIE',
    title,
    originalTitle: raw.original_title || title,
    releaseYear: year,
    releaseDate: raw.release_date || null,
    language,
    availableLanguages: [language],
    genres: genres.length ? [...new Set(genres)] : ['Drama'],
    posterUrl: buildTmdbImageUrl(raw.poster_path, 'w500'),
    backdropUrl: buildTmdbImageUrl(raw.backdrop_path, 'w1280') || buildTmdbImageUrl(raw.poster_path, 'w500'),
    description: raw.overview || null,
    cast,
    castIds: cast.map(toActorId),
    director,
    duration: raw.runtime || null,
    rating: raw.vote_average ? Number(raw.vote_average.toFixed(1)) : null,
    voteCount: raw.vote_count || null,
    ratingSource: raw.vote_average ? 'TMDB' : null,
    trailerUrl,
    trailerEmbedUrl: trailerUrl,
    trailerSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${year || ''} official trailer`)}`,
    legalWatchSearchUrl: `https://www.justwatch.com/in/search?q=${encodeURIComponent(title)}`,
    availability: trailerUrl ? 'TRAILER_ONLY' : 'CATALOG_ONLY',
    popularity: raw.popularity || 75,
    sourceLayer: 'tmdb-proxy',
  };
}

export function normalizeTmdbSeries(raw, credits = null, videos = null) {
  if (!raw) return null;
  const tmdbId = raw.id;
  const title = raw.name || raw.title || 'Untitled';
  const year = raw.first_air_date ? Number(raw.first_air_date.slice(0, 4)) : null;
  const language = mapLanguageCode(raw.original_language);
  const genres = Array.isArray(raw.genres)
    ? raw.genres.map((g) => g.name).filter(Boolean)
    : (raw.genre_ids || []).map((id) => GENRE_ID_MAP[id]).filter(Boolean);

  const cast = Array.isArray(credits?.cast)
    ? credits.cast.slice(0, 10).map((c) => c.name).filter(Boolean)
    : [];
  const creator = Array.isArray(raw.created_by) && raw.created_by.length
    ? raw.created_by.map((c) => c.name).join(', ')
    : null;

  const ytTrailer = (videos?.results || []).find(
    (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser') && v.key
  );
  const trailerUrl = ytTrailer ? `https://www.youtube.com/embed/${ytTrailer.key}` : null;

  return {
    id: `tmdb-tv-${tmdbId}`,
    tmdbId,
    contentType: 'SERIES',
    title,
    originalTitle: raw.original_name || title,
    releaseYear: year,
    language,
    availableLanguages: [language],
    genres: genres.length ? [...new Set(genres)] : ['Drama'],
    posterUrl: buildTmdbImageUrl(raw.poster_path, 'w500'),
    backdropUrl: buildTmdbImageUrl(raw.backdrop_path, 'w1280') || buildTmdbImageUrl(raw.poster_path, 'w500'),
    description: raw.overview || null,
    cast,
    castIds: cast.map(toActorId),
    director: creator,
    status: raw.status === 'Ended' ? 'Completed' : raw.status === 'Returning Series' ? 'Ongoing' : raw.status || null,
    totalSeasons: raw.number_of_seasons || null,
    totalEpisodes: raw.number_of_episodes || null,
    rating: raw.vote_average ? Number(raw.vote_average.toFixed(1)) : null,
    voteCount: raw.vote_count || null,
    ratingSource: raw.vote_average ? 'TMDB' : null,
    trailerUrl,
    trailerEmbedUrl: trailerUrl,
    trailerSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} official trailer`)}`,
    legalWatchSearchUrl: `https://www.justwatch.com/in/search?q=${encodeURIComponent(title)}`,
    streamingProviders: [],
    availability: trailerUrl ? 'TRAILER_ONLY' : 'CATALOG_ONLY',
    popularity: raw.popularity || 75,
    sourceLayer: 'tmdb-proxy',
  };
}

/**
 * TMDB backend proxy client functions.
 * Private TMDB tokens stay strictly on the Spring Boot backend.
 */
export const tmdbService = {
  isProxyAvailable: () => isLiveModeConfigured(),

  discoverMovies: (params = {}) => cachedProxyGet('/discover/movie', params),
  discoverSeries: (params = {}) => cachedProxyGet('/discover/tv', params),
  searchMulti: (query, page = 1) => cachedProxyGet('/search/multi', { query, page }),
  searchMovies: (query, page = 1) => cachedProxyGet('/search/movie', { query, page }),
  searchSeries: (query, page = 1) => cachedProxyGet('/search/tv', { query, page }),
  searchPerson: (query, page = 1) => cachedProxyGet('/search/person', { query, page }),
  getMovieDetails: (id) => cachedProxyGet(`/movie/${id}`),
  getMovieCredits: (id) => cachedProxyGet(`/movie/${id}/credits`),
  getMovieVideos: (id) => cachedProxyGet(`/movie/${id}/videos`),
  getMovieWatchProviders: (id) => cachedProxyGet(`/movie/${id}/watch/providers`),
  getSeriesDetails: (id) => cachedProxyGet(`/tv/${id}`),
  getSeriesCredits: (id) => cachedProxyGet(`/tv/${id}/credits`),
  getSeriesSeason: (seriesId, seasonNumber) => cachedProxyGet(`/tv/${seriesId}/season/${seasonNumber}`),
  getSeriesWatchProviders: (id) => cachedProxyGet(`/tv/${id}/watch/providers`),
  getPersonMovieCredits: (personId) => cachedProxyGet(`/person/${personId}/movie_credits`),
  getPersonTvCredits: (personId) => cachedProxyGet(`/person/${personId}/tv_credits`),

  /**
   * Secondary dynamic fallback using unauthenticated CORS-safe public APIs (Wikipedia + TVMaze)
   * when the Spring Boot TMDB backend proxy is not yet connected.
   */
  async searchPublicFallback(query, { contentType = 'ALL' } = {}) {
    const clean = String(query || '').trim();
    if (!clean) return [];

    const cacheKey = `pub-search::${contentType}::${clean.toLowerCase()}`;
    const cached = RESPONSE_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) return cached.data;

    const results = [];

    if (contentType !== 'MOVIE') {
      try {
        const res = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(clean)}`);
        if (res.ok) {
          const arr = await res.json();
          for (const entry of (arr || []).slice(0, 6)) {
            const show = entry?.show;
            if (!show?.name) continue;
            results.push({
              id: `series-tvm-${show.id}`,
              contentType: 'SERIES',
              title: show.name,
              originalTitle: show.name,
              releaseYear: show.premiered ? Number(show.premiered.slice(0, 4)) : null,
              language: show.language || 'English',
              availableLanguages: [show.language || 'English'],
              genres: (show.genres || []).length ? show.genres : ['Drama'],
              posterUrl: show.image?.medium || show.image?.original || null,
              backdropUrl: show.image?.original || show.image?.medium || null,
              description: show.summary ? show.summary.replace(/<[^>]+>/g, '').trim() : null,
              cast: [],
              castIds: [],
              director: null,
              status: show.status === 'Ended' ? 'Completed' : show.status === 'Running' ? 'Ongoing' : null,
              totalSeasons: null,
              totalEpisodes: null,
              rating: show.rating?.average ?? null,
              ratingSource: show.rating?.average ? 'TVMaze' : null,
              trailerSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${show.name} official trailer`)}`,
              legalWatchUrl: show.officialSite || show.url || null,
              legalWatchSearchUrl: `https://www.justwatch.com/in/search?q=${encodeURIComponent(show.name)}`,
              streamingProviders: show.webChannel?.name ? [show.webChannel.name] : show.network?.name ? [show.network.name] : [],
              availability: 'EXTERNAL_VIEWING',
              popularity: 76,
              sourceLayer: 'public-fallback',
            });
          }
        }
      } catch {
        // Ignore network errors cleanly
      }
    }

    if (contentType !== 'SERIES') {
      try {
        const wikiUrl =
          `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(`${clean} film`)}` +
          `&gsrlimit=6&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=500&exintro=1&explaintext=1&exsentences=3&origin=*&format=json`;
        const res = await fetch(wikiUrl);
        if (res.ok) {
          const data = await res.json();
          const pages = Object.values(data?.query?.pages || {});
          for (const p of pages) {
            if (!p?.title || /disambiguation/i.test(p.title)) continue;
            const desc = p.extract || '';
            if (!/\b(film|movie|cinema|directed by|starring)\b/i.test(`${p.title} ${desc}`)) continue;
            const yearMatch = desc.match(/\b(19\d{2}|20\d{2})\b/);
            const cleanTitle = p.title.replace(/\s*\([^)]*film[^)]*\)\s*$/i, '').trim();
            const langMatch = desc.match(/\b(Hindi|Tamil|Telugu|Malayalam|Kannada|Marathi|Bengali|Korean|Japanese|French|Spanish|German|English)-language\b/i);
            const language = langMatch ? langMatch[1] : /\bIndian\b/i.test(desc) ? 'Hindi' : 'English';
            results.push({
              id: `wiki-movie-${p.pageid}`,
              tmdbId: null,
              contentType: 'MOVIE',
              title: cleanTitle,
              originalTitle: cleanTitle,
              releaseYear: yearMatch ? Number(yearMatch[1]) : null,
              language,
              availableLanguages: [language],
              genres: ['Drama'],
              posterUrl: p?.thumbnail?.source || null,
              backdropUrl: p?.thumbnail?.source || null,
              description: desc || null,
              cast: [],
              castIds: [],
              director: null,
              duration: null,
              rating: null,
              ratingSource: null,
              trailerSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${cleanTitle} official trailer`)}`,
              legalWatchSearchUrl: `https://www.justwatch.com/in/search?q=${encodeURIComponent(cleanTitle)}`,
              availability: 'CATALOG_ONLY',
              popularity: 74,
              sourceLayer: 'public-fallback',
            });
          }
        }
      } catch {
        // Ignore network failures cleanly
      }
    }

    cacheDynamicItems(results);
    RESPONSE_CACHE.set(cacheKey, { ts: Date.now(), data: results });
    return results;
  },
};
