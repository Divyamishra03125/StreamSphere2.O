import { api, isLiveModeConfigured } from './api';
import { classifyVideoSource, isDirectHtml5Playable } from '../utils/videoSourceValidator';

export function resolvePlaybackMode(movie) {
  if (!movie) return { mode: 'CATALOG_ONLY', sourceType: 'missing', playable: false };

  const videoUrl = movie.videoUrl || movie.fullMovieUrl;
  if (videoUrl && isDirectHtml5Playable(videoUrl)) {
    return {
      mode: 'FULL_MOVIE',
      sourceType: classifyVideoSource(videoUrl),
      playable: true,
      url: videoUrl,
    };
  }

  const trailerUrl = movie.trailerEmbedUrl || movie.trailerUrl;
  if (trailerUrl) {
    return {
      mode: 'TRAILER_ONLY',
      sourceType: classifyVideoSource(trailerUrl),
      playable: false,
      trailerUrl,
    };
  }

  if (movie.legalWatchUrl) {
    return { mode: 'EXTERNAL_VIEWING', sourceType: 'external', playable: false };
  }

  return { mode: 'CATALOG_ONLY', sourceType: 'missing', playable: false };
}

export async function syncWatchProgress(movieId, positionSeconds, durationSeconds) {
  if (!isLiveModeConfigured()) return null;
  try {
    const res = await api.put(`/history/${movieId}`, { positionSeconds, durationSeconds });
    return res.data;
  } catch {
    return null;
  }
}
