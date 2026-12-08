import { isSafeUrl } from './validators';

export const SOURCE_TYPES = {
  MP4: 'mp4',
  WEBM: 'webm',
  HLS: 'hls',
  YOUTUBE_EMBED: 'youtube_embed',
  YOUTUBE_WATCH: 'youtube_watch',
  YOUTUBE_SEARCH: 'youtube_search',
  EXTERNAL: 'external',
  MISSING: 'missing',
};

export function extractYouTubeVideoId(url) {
  if (!url || typeof url !== 'string') return null;
  const patterns = [
    /youtube\.com\/embed\/([A-Za-z0-9_-]{11})/,
    /youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})/,
    /youtu\.be\/([A-Za-z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = url.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function classifyVideoSource(url) {
  if (!url || !isSafeUrl(url)) return SOURCE_TYPES.MISSING;
  const lower = url.toLowerCase();

  if (lower.includes('youtube.com/results')) return SOURCE_TYPES.YOUTUBE_SEARCH;
  if (lower.includes('youtube.com/embed/')) return SOURCE_TYPES.YOUTUBE_EMBED;
  if (lower.includes('youtube.com/watch') || lower.includes('youtu.be/')) {
    return SOURCE_TYPES.YOUTUBE_WATCH;
  }
  if (lower.includes('.m3u8')) return SOURCE_TYPES.HLS;
  if (lower.includes('.webm')) return SOURCE_TYPES.WEBM;
  if (lower.includes('.mp4') || lower.includes('/api/stream/') || lower.includes('/api/movies/') || lower.includes('/media/')) {
    return SOURCE_TYPES.MP4;
  }
  return SOURCE_TYPES.EXTERNAL;
}

export function isDirectHtml5Playable(url) {
  const type = classifyVideoSource(url);
  return type === SOURCE_TYPES.MP4 || type === SOURCE_TYPES.WEBM || type === SOURCE_TYPES.HLS;
}

export function toYouTubeEmbedUrl(url) {
  const id = extractYouTubeVideoId(url);
  if (!id) return null;
  return `https://www.youtube.com/embed/${id}`;
}
