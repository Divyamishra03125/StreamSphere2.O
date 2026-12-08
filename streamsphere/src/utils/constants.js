export const APP_NAME = 'StreamSphere';
export const APP_TAGLINE = 'Beyond Streaming. Discover Cinema.';

export const APP_MODE = import.meta.env.VITE_APP_MODE || 'demo';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const AVAILABILITY_META = {
  FULL_MOVIE: {
    label: 'Watch Now',
    freeLabel: 'Free to Watch',
    badgeClass: 'ss-badge-success',
  },
  TRAILER_ONLY: {
    label: 'Trailer Available',
    badgeClass: 'ss-badge-cyan',
  },
  EXTERNAL_VIEWING: {
    label: 'External Viewing',
    badgeClass: 'ss-badge-purple',
  },
  CATALOG_ONLY: {
    label: 'Catalogue Only',
    badgeClass: '',
  },
};
