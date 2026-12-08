import { api, isLiveModeConfigured } from './api';

export async function fetchWatchlistIds() {
  if (isLiveModeConfigured()) {
    try {
      const res = await api.get('/watchlist');
      const raw = res.data?.data?.content ?? res.data?.content ?? res.data;
      if (Array.isArray(raw)) return raw.map((x) => x.contentId ?? x.movieId ?? x.id ?? x);
    } catch {
      // Fallback
    }
  }
  return null;
}

export async function addWatchlistRemote(movieId) {
  if (!isLiveModeConfigured()) return null;
  try {
    await api.post('/watchlist', { movieId });
  } catch {
    // Ignore when offline
  }
  return true;
}

export async function removeWatchlistRemote(movieId) {
  if (!isLiveModeConfigured()) return null;
  try {
    await api.delete(`/watchlist/${movieId}`);
  } catch {
    // Ignore when offline
  }
  return true;
}
