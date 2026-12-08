import rawCatalog from '../data/movies.json';
import { api, isLiveModeConfigured } from './api';
import { tmdbService, normalizeTmdbMovie } from './tmdbService';
import { normalizeMovieCatalog, normalizeMovieRecord } from '../utils/movieNormalizer';

const POSTER_CACHE_KEY = 'ss_wiki_poster_cache_v3';

function loadPosterCache() {
  try {
    return JSON.parse(localStorage.getItem(POSTER_CACHE_KEY)) || {};
  } catch {
    return {};
  }
}

function savePosterCache(cache) {
  try {
    localStorage.setItem(POSTER_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore quota limits
  }
}

export function getInitialLocalMovies() {
  return normalizeMovieCatalog(rawCatalog);
}

export async function fetchAllMovies() {
  if (isLiveModeConfigured()) {
    try {
      const firstRes = await api.get('/movies', { params: { page: 0, size: 100, sort: 'popularity' } });
      const firstList = Array.isArray(firstRes.data) ? firstRes.data : firstRes.data?.content;
      const totalPages = Math.min(firstRes.data?.totalPages || 1, 16);
      if (Array.isArray(firstList) && firstList.length > 0) {
        let allItems = [...firstList];
        if (totalPages > 1) {
          const remainingPages = Array.from({ length: totalPages - 1 }, (_, i) => i + 1);
          const responses = await Promise.all(
            remainingPages.map((page) =>
              api.get('/movies', { params: { page, size: 100, sort: 'popularity' } }).catch(() => null)
            )
          );
          responses.forEach((res) => {
            const pageList = Array.isArray(res?.data) ? res.data : res?.data?.content;
            if (Array.isArray(pageList)) allItems = allItems.concat(pageList);
          });
        }
        return { movies: normalizeMovieCatalog(allItems), source: 'live' };
      }
    } catch {
      // Fall back to local dataset
    }
  }
  return { movies: getInitialLocalMovies(), source: 'catalogue' };
}

export async function fetchMoviesPage(params = {}) {
  if (!isLiveModeConfigured()) {
    return { content: getInitialLocalMovies(), totalElements: getInitialLocalMovies().length, totalPages: 1, page: 0 };
  }
  const res = await api.get('/movies', { params: { size: 48, ...params } });
  const data = res.data || {};
  return {
    content: normalizeMovieCatalog(data.content || []),
    totalElements: data.totalElements ?? 0,
    totalPages: data.totalPages ?? 1,
    page: data.page ?? 0,
  };
}

export async function fetchMovieById(id) {
  if (isLiveModeConfigured()) {
    const res = await api.get(`/movies/${id}`);
    return normalizeMovieRecord(res.data);
  }
  return getInitialLocalMovies().find((m) => String(m.id) === String(id)) || null;
}

export async function createMovieAdmin(moviePayload) {
  const clean = normalizeMovieRecord({ ...moviePayload, id: Date.now() });
  if (isLiveModeConfigured()) {
    const res = await api.post('/admin/movies', clean);
    return normalizeMovieRecord(res.data);
  }
  return clean;
}

export async function updateMovieAdmin(id, updates) {
  if (isLiveModeConfigured()) {
    const res = await api.put(`/admin/movies/${id}`, updates);
    return normalizeMovieRecord(res.data);
  }
  return normalizeMovieRecord({ id, ...updates });
}

export async function deleteMovieAdmin(id) {
  if (isLiveModeConfigured()) {
    await api.delete(`/admin/movies/${id}`);
  }
  return true;
}

/**
 * Enriches missing posters from the Spring Boot TMDB backend proxy (when configured)
 * or CORS-enabled Wikipedia summaries. Never exposes private TMDB keys in React code.
 */
export async function enrichMoviePoster(movie) {
  if (!movie || movie.posterUrl) return null;

  const cache = loadPosterCache();
  if (cache[movie.id]) return cache[movie.id];

  if (tmdbService.isProxyAvailable()) {
    try {
      const data = await tmdbService.searchMovies(movie.title, 1);
      const hit = (data?.results || []).find(
        (r) => !movie.releaseYear || !r.release_date || Math.abs(Number(r.release_date.slice(0, 4)) - movie.releaseYear) <= 1
      ) || data?.results?.[0];
      const normalized = normalizeTmdbMovie(hit);
      if (normalized?.posterUrl) {
        const patch = {
          tmdbId: normalized.tmdbId,
          posterUrl: normalized.posterUrl,
          backdropUrl: normalized.backdropUrl || normalized.posterUrl,
        };
        cache[movie.id] = patch;
        savePosterCache(cache);
        return patch;
      }
    } catch {
      // Fall through to Wikipedia public summary
    }
  }

  try {
    const query = encodeURIComponent(`${movie.title} ${movie.releaseYear || ''} film`);
    const searchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${query}&srlimit=1&format=json&origin=*`
    );
    const searchData = await searchRes.json();
    const hitTitle = searchData?.query?.search?.[0]?.title;
    if (!hitTitle) return null;

    const summaryRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hitTitle.replace(/ /g, '_'))}`
    );
    if (!summaryRes.ok) return null;
    const summary = await summaryRes.json();
    if (!summary?.thumbnail?.source) return null;

    const patch = {
      posterUrl: summary.thumbnail.source,
      backdropUrl: summary.originalimage?.source || summary.thumbnail.source,
    };
    cache[movie.id] = patch;
    savePosterCache(cache);
    return patch;
  } catch {
    return null;
  }
}
