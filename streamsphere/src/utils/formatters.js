import { AVAILABILITY_META } from './constants';
import { isDirectHtml5Playable } from './videoSourceValidator';

export function formatDuration(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) return 'Runtime N/A';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatTimeSeconds(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatAvailabilityLabel(movie) {
  if (!movie) return { label: 'Catalogue Only', badgeClass: '' };
  const sourceUrl = movie.videoUrl || movie.fullMovieUrl;
  if (isDirectHtml5Playable(sourceUrl)) {
    const isOpen = movie.licenseInformation?.includes('Public Domain') || movie.licenseInformation?.includes('Creative Commons');
    return {
      label: isOpen ? 'Free to Watch' : AVAILABILITY_META.FULL_MOVIE.label,
      badgeClass: AVAILABILITY_META.FULL_MOVIE.badgeClass,
    };
  }
  if (movie.trailerEmbedUrl || movie.trailerUrl) {
    return AVAILABILITY_META.TRAILER_ONLY;
  }
  if (movie.legalWatchUrl) {
    return AVAILABILITY_META.EXTERNAL_VIEWING;
  }
  return AVAILABILITY_META.CATALOG_ONLY;
}

export function getInitials(name) {
  if (!name) return 'SS';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatRelativeDate(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}
