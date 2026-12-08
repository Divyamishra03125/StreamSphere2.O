import { api, isLiveModeConfigured } from './api';
import { buildActorDirectory, POPULAR_ACTOR_NAMES, toActorId } from '../data/actors';
import { getTitlesByActor, searchActors as searchActorList } from '../utils/actorSearch';
import { normalizeMovieRecord } from '../utils/movieNormalizer';
import { normalizeSeriesRecord } from './seriesService';

export function normalizeActorSummary(raw) {
  if (!raw) return null;
  const profileUrl = raw.profileUrl || raw.imageUrl || raw.profilePath || null;
  const totalCount =
    raw.titleCount ?? raw.totalCount ?? ((raw.movieCount || 0) + (raw.seriesCount || 0));
  return {
    id: raw.id ?? raw.slug ?? toActorId(raw.name || 'actor'),
    numericId: typeof raw.id === 'number' ? raw.id : null,
    slug: raw.slug || (raw.name ? toActorId(raw.name) : String(raw.id || '')),
    externalSource: raw.externalSource || 'POSTGRESQL',
    externalId: raw.externalId || null,
    name: raw.name || 'Unknown Artist',
    imageUrl: profileUrl,
    profileUrl,
    biography: raw.biography || null,
    birthday: raw.birthday || null,
    birthplace: raw.birthplace || null,
    knownForDepartment: raw.knownForDepartment || 'Acting',
    titleCount: totalCount,
    movieCount: raw.movieCount ?? 0,
    seriesCount: raw.seriesCount ?? 0,
    sourceLayer: raw.sourceLayer || 'POSTGRESQL',
    isPopular: POPULAR_ACTOR_NAMES.includes(raw.name),
  };
}

export function getPopularActors(actors = []) {
  const popular = actors.filter((a) => a.isPopular || POPULAR_ACTOR_NAMES.includes(a.name));
  if (popular.length >= 6) return popular.slice(0, 12);
  const sorted = [...actors].sort((a, b) => (b.titleCount || 0) - (a.titleCount || 0));
  return sorted.slice(0, 12);
}

export async function fetchActorsDirectory(catalogue = [], size = 24) {
  if (isLiveModeConfigured()) {
    try {
      const res = await api.get('/actors', { params: { page: 0, size } });
      const list = Array.isArray(res.data?.content) ? res.data.content : [];
      if (list.length > 0) {
        return list.map(normalizeActorSummary);
      }
    } catch {
      // Fall back to local catalogue directory
    }
  }
  return buildActorDirectory(catalogue);
}

export async function searchActorsRemoteOrLocal(catalogue = [], query = '') {
  const trimmed = String(query || '').trim();
  if (!trimmed) {
    return fetchActorsDirectory(catalogue, 12);
  }
  if (isLiveModeConfigured()) {
    try {
      const res = await api.get('/actors/search', { params: { q: trimmed, limit: 15 } });
      const results = res.data?.results || res.data || [];
      if (Array.isArray(results)) {
        return results.map(normalizeActorSummary);
      }
    } catch {
      // Fall back to local search
    }
  }
  const directory = buildActorDirectory(catalogue);
  return searchActorList(directory, trimmed);
}

export async function resolveActorKeyRemote(actorIdOrSlug) {
  if (!isLiveModeConfigured() || !actorIdOrSlug) return actorIdOrSlug;
  const str = String(actorIdOrSlug);
  if (/^\d+$/.test(str) || str.startsWith('tmdb:')) return str;
  if (str.startsWith('actor-')) {
    const cleanName = str.replace(/^actor-/, '').replace(/-/g, ' ').trim();
    try {
      const res = await api.get('/actors/search', { params: { q: cleanName, limit: 5 } });
      const results = res.data?.results || [];
      if (results.length > 0) {
        return results[0].id != null ? String(results[0].id) : results[0].slug;
      }
    } catch {
      // Keep original slug
    }
  }
  return str;
}

export async function fetchActorFilmographyRemote(actorIdOrSlug, params = {}) {
  const resolvedKey = await resolveActorKeyRemote(actorIdOrSlug);
  const res = await api.get(`/actors/${encodeURIComponent(resolvedKey)}/credits`, {
    params: {
      page: params.page ?? 0,
      size: params.size ?? 48,
      sort: params.sort || 'newest',
      includeExternal: params.includeExternal ?? true,
      ...(params.type ? { type: params.type } : {}),
      ...(params.category && params.category !== 'ALL' ? { category: params.category } : {}),
      ...(params.language && params.language !== 'All' ? { language: params.language } : {}),
      ...(params.genre && params.genre !== 'All' ? { genre: params.genre } : {}),
      ...(params.year ? { year: params.year } : {}),
    },
  });
  const data = res.data;

  const normalizeCreditItem = (item) => {
    const isSeries = item.contentType === 'SERIES';
    const base = {
      id: item.id ?? `tmdb-${item.tmdbId || item.title}`,
      tmdbId: item.tmdbId,
      contentType: item.contentType,
      title: item.title,
      originalTitle: item.originalTitle || item.title,
      language: item.language,
      originalLanguage: item.language,
      releaseYear: item.releaseYear,
      posterUrl: item.posterUrl,
      posterPath: item.posterUrl,
      rating: item.rating,
      trailerSearchUrl: item.trailerSearchUrl,
      legalWatchSearchUrl: item.legalWatchSearchUrl,
      genres: item.genres || [],
      characterName: item.characterName || null,
      creditCategory: item.creditCategory || (isSeries ? 'WEB_SERIES' : 'MOVIE'),
      sourceLayer: item.sourceLayer || 'POSTGRESQL',
      isExternalCredit: item.id == null,
    };
    return isSeries ? { ...normalizeSeriesRecord(base), ...base } : { ...normalizeMovieRecord(base), ...base };
  };

  return {
    actor: {
      id: data.actorId ?? resolvedKey,
      numericId: data.actorId,
      slug: data.slug || resolvedKey,
      name: data.actorName,
      profileUrl: data.profileUrl,
      imageUrl: data.profileUrl,
      externalId: data.externalId,
      biography: data.biography,
      birthday: data.birthday,
      birthplace: data.birthplace,
      knownForDepartment: data.knownForDepartment || 'Acting',
      moviesInCatalogueCount: data.moviesInCatalogueCount ?? 0,
      seriesInCatalogueCount: data.seriesInCatalogueCount ?? 0,
      externalMoviesCount: data.externalMoviesCount ?? 0,
      externalSeriesCount: data.externalSeriesCount ?? 0,
      titleCount:
        (data.moviesInCatalogueCount ?? 0) +
        (data.seriesInCatalogueCount ?? 0),
    },
    content: (data.content || []).map(normalizeCreditItem),
    externalCredits: (data.externalCredits || []).map(normalizeCreditItem),
    page: data.page ?? 0,
    size: data.size ?? 48,
    totalElements: data.totalElements ?? 0,
    totalPages: data.totalPages ?? 0,
    tmdbConfigured: Boolean(data.tmdbConfigured),
  };
}

export async function fetchActorMovies(catalogue = [], actorId) {
  if (isLiveModeConfigured()) {
    try {
      const resolvedKey = await resolveActorKeyRemote(actorId);
      const res = await api.get(`/actors/${encodeURIComponent(resolvedKey)}/movies`, {
        params: { page: 0, size: 100 },
      });
      if (Array.isArray(res.data?.content)) return res.data.content;
    } catch {
      // Local fallback
    }
  }
  const list = getTitlesByActor(catalogue, actorId);
  return list.filter((m) => (m.contentType || 'MOVIE') !== 'SERIES');
}

export async function fetchActorSeries(catalogue = [], actorId) {
  if (isLiveModeConfigured()) {
    try {
      const resolvedKey = await resolveActorKeyRemote(actorId);
      const res = await api.get(`/actors/${encodeURIComponent(resolvedKey)}/series`, {
        params: { page: 0, size: 100 },
      });
      if (Array.isArray(res.data?.content)) return res.data.content;
    } catch {
      // Local fallback
    }
  }
  const list = getTitlesByActor(catalogue, actorId);
  return list.filter((m) => m.contentType === 'SERIES');
}
