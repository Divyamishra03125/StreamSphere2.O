import { api, isLiveModeConfigured } from './api';
import rawSeries from '../data/webSeries.json';
import rawSeasons from '../data/seasons.json';
import rawEpisodes from '../data/episodes.json';
import { getSeasonsForSeries } from '../data/seasons';
import { toActorId } from '../data/actors';
import { resolveItemFromCatalogueOrCache } from './catalogueService';

export function normalizeSeriesRecord(raw) {
  if (!raw) return null;
  const cast = Array.isArray(raw.cast) ? raw.cast : [];
  const castIds =
    Array.isArray(raw.castIds) && raw.castIds.length
      ? raw.castIds
      : cast.map((name) => toActorId(name));

  const posterUrl = raw.posterUrl || null;
  const persistedSeasons = rawSeasons[raw.id];
  const seasons = Array.isArray(raw.seasons) && raw.seasons.length
    ? raw.seasons
    : Array.isArray(persistedSeasons) && persistedSeasons.length
      ? persistedSeasons.map((sn) => ({
          ...sn,
          episodes: Array.isArray(rawEpisodes[sn.id]) ? rawEpisodes[sn.id] : [],
        }))
      : getSeasonsForSeries(raw);

  const totalEpisodesCount = seasons.reduce((sum, s) => sum + (s.episodes?.length || 0), 0);

  return {
    id: raw.id,
    tmdbId: raw.tmdbId ?? null,
    imdbId: raw.imdbId ?? null,
    title: raw.title,
    originalTitle: raw.originalTitle || raw.title,
    contentType: 'SERIES',
    releaseYear: raw.releaseYear || null,
    language: raw.language || 'Hindi',
    availableLanguages: raw.availableLanguages || [raw.language || 'Hindi'],
    genres: Array.isArray(raw.genres) ? raw.genres : [],
    director: raw.director || null,
    cast,
    castIds,
    status: raw.status || null,
    totalSeasons: raw.totalSeasons || seasons.length || null,
    totalEpisodes: raw.totalEpisodes || (totalEpisodesCount > 0 ? totalEpisodesCount : null),
    rating: raw.rating ?? null,
    ratingSource: raw.ratingSource || (raw.rating ? 'Editorial' : null),
    description: (() => {
      const text = String(raw.overview || raw.description || '').trim();
      return /^(synopsis metadata pending enrichment\.?|data not enriched|undefined|null|api response missing)$/i.test(text)
        ? ''
        : text;
    })(),
    overview: raw.overview || raw.description || '',
    posterUrl,
    backdropUrl: raw.backdropUrl || posterUrl || null,
    trailerUrl: raw.trailerUrl || null,
    trailerEmbedUrl:
      raw.trailerEmbedUrl ||
      (raw.trailerUrl?.includes('youtube.com/embed/') ? raw.trailerUrl : null),
    trailerSearchUrl:
      raw.trailerSearchUrl ||
      `https://www.youtube.com/results?search_query=${encodeURIComponent(`${raw.title} ${raw.releaseYear || ''} official trailer`)}`,
    legalWatchUrl: raw.legalWatchUrl || null,
    legalWatchSearchUrl:
      raw.legalWatchSearchUrl ||
      `https://www.justwatch.com/in/search?q=${encodeURIComponent(raw.title)}`,
    streamingProviders: Array.isArray(raw.streamingProviders) ? raw.streamingProviders : [],
    seasons,
    availability: raw.trailerUrl ? 'TRAILER_ONLY' : raw.legalWatchUrl ? 'EXTERNAL_VIEWING' : 'CATALOG_ONLY',
    popularity: Number(raw.popularity) || (posterUrl ? 86 : 74),
  };
}

export function getInitialLocalSeries() {
  return rawSeries.map(normalizeSeriesRecord);
}

export async function fetchAllSeries() {
  if (isLiveModeConfigured()) {
    try {
      const firstRes = await api.get('/series', { params: { page: 0, size: 100, sort: 'popularity' } });
      const firstList = Array.isArray(firstRes.data) ? firstRes.data : firstRes.data?.content;
      const totalPages = Math.min(firstRes.data?.totalPages || 1, 10);
      if (Array.isArray(firstList) && firstList.length > 0) {
        let allItems = [...firstList];
        if (totalPages > 1) {
          const remainingPages = Array.from({ length: totalPages - 1 }, (_, i) => i + 1);
          const responses = await Promise.all(
            remainingPages.map((page) =>
              api.get('/series', { params: { page, size: 100, sort: 'popularity' } }).catch(() => null)
            )
          );
          responses.forEach((res) => {
            const pageList = Array.isArray(res?.data) ? res.data : res?.data?.content;
            if (Array.isArray(pageList)) allItems = allItems.concat(pageList);
          });
        }
        return allItems.map(normalizeSeriesRecord);
      }
    } catch {
      // Fallback to permanent local catalogue
    }
  }
  return getInitialLocalSeries();
}

export async function fetchSeriesById(id) {
  if (isLiveModeConfigured()) {
    try {
      const res = await api.get(`/series/${id}`);
      if (res.data) return normalizeSeriesRecord(res.data);
    } catch {
      // Fallback
    }
  }
  const found = rawSeries.find((s) => String(s.id) === String(id)) || resolveItemFromCatalogueOrCache(id, []);
  return normalizeSeriesRecord(found);
}

export async function fetchSeriesSeasons(seriesId) {
  if (isLiveModeConfigured()) {
    try {
      const res = await api.get(`/series/${seriesId}/seasons`);
      if (Array.isArray(res.data)) return res.data;
    } catch {
      // Fallback
    }
  }
  const persisted = rawSeasons[seriesId];
  if (Array.isArray(persisted) && persisted.length > 0) {
    return persisted.map((sn) => ({
      ...sn,
      episodes: Array.isArray(rawEpisodes[sn.id]) ? rawEpisodes[sn.id] : [],
    }));
  }
  const s = rawSeries.find((item) => String(item.id) === String(seriesId));
  return getSeasonsForSeries(s);
}

export async function fetchSeasonEpisodes(seasonId, seriesId) {
  if (isLiveModeConfigured()) {
    try {
      const res = await api.get(`/seasons/${seasonId}/episodes`);
      if (Array.isArray(res.data)) return res.data;
    } catch {
      // Fallback
    }
  }
  if (Array.isArray(rawEpisodes[seasonId])) return rawEpisodes[seasonId];
  const seasons = await fetchSeriesSeasons(seriesId);
  return seasons.find((sn) => sn.id === seasonId)?.episodes || [];
}
