import { STREAMING_PROVIDERS } from '../data/providers';
import { api, isLiveModeConfigured } from './api';
import { tmdbService } from './tmdbService';

export function getSupportedProviders() {
  return STREAMING_PROVIDERS;
}

export function getMovieViewingSummary(movie) {
  if (!movie) return { providers: [], actionLabel: 'Find Where to Watch', url: null };
  const hasExplicitProviders = Array.isArray(movie.streamingProviders) && movie.streamingProviders.length > 0;
  return {
    providers: hasExplicitProviders ? movie.streamingProviders : [],
    actionLabel: hasExplicitProviders ? 'Where to Watch' : 'Find Where to Watch',
    url: movie.legalWatchUrl || movie.legalWatchSearchUrl,
    isSearchOnly: !hasExplicitProviders,
  };
}

export async function fetchRegionalWatchProviders(item, region = 'IN') {
  if (isLiveModeConfigured() && item?.id) {
    try {
      const res = await api.get(`/connect/${item.id}`, { params: { region } });
      const providers = res.data?.data?.providers;
      if (Array.isArray(providers) && providers.length > 0) {
        return [...new Set(providers.map((p) => p.name).filter(Boolean))];
      }
    } catch {
      // Fallback to TMDB proxy
    }
  }
  if (!item?.tmdbId || !tmdbService.isProxyAvailable()) return [];
  try {
    const data =
      item.contentType === 'SERIES'
        ? await tmdbService.getSeriesWatchProviders(item.tmdbId)
        : await tmdbService.getMovieWatchProviders(item.tmdbId);
    const regionEntry = data?.results?.[region] || data?.results?.US;
    if (!regionEntry) return [];
    const list = [
      ...(regionEntry.flatrate || []),
      ...(regionEntry.free || []),
      ...(regionEntry.ads || []),
    ];
    return [...new Set(list.map((p) => p.provider_name).filter(Boolean))];
  } catch {
    return [];
  }
}
