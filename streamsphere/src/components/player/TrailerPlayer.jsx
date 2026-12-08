import React from 'react';
import { ExternalLink, Film } from 'lucide-react';
import Modal from '../common/Modal';
import { classifyVideoSource, isDirectHtml5Playable, SOURCE_TYPES, toYouTubeEmbedUrl } from '../../utils/videoSourceValidator';

export default function TrailerPlayer({
  movie,
  open,
  title,
  trailerUrl,
  trailerEmbedUrl,
  trailerSearchUrl,
  onClose,
}) {
  const target = movie || (open ? { title, trailerUrl, trailerEmbedUrl, trailerSearchUrl } : null);
  if (!target) return null;

  const rawTrailer = target.trailerEmbedUrl || target.trailerUrl;
  const sourceType = classifyVideoSource(rawTrailer);
  const embedUrl =
    sourceType === SOURCE_TYPES.YOUTUBE_EMBED
      ? rawTrailer
      : sourceType === SOURCE_TYPES.YOUTUBE_WATCH
        ? toYouTubeEmbedUrl(rawTrailer)
        : null;
  const directPlayable = isDirectHtml5Playable(rawTrailer);
  const fallbackSearch = target.trailerSearchUrl;

  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title={`${target.title || 'Title'} — Official Trailer`}
      subtitle={`${target.language || 'Trailer'}${target.releaseYear ? ` · ${target.releaseYear}` : ''}`}
      maxWidth={880}
    >
      {embedUrl ? (
        <div style={{ display: 'grid', gap: 12 }}>
          <div
            style={{
              position: 'relative',
              paddingTop: '56.25%',
              borderRadius: 12,
              overflow: 'hidden',
              background: '#000',
            }}
          >
            <iframe
              src={embedUrl}
              title={`${movie.title} Official Trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <small style={{ color: 'var(--text-muted)' }}>
              If embedding is disabled by the rights holder, open the trailer directly on YouTube.
            </small>
            <a
              href={fallbackSearch}
              target="_blank"
              rel="noopener noreferrer"
              className="ss-btn ss-btn-sm ss-btn-ghost"
            >
              <ExternalLink size={14} /> Watch on YouTube
            </a>
          </div>
        </div>
      ) : directPlayable ? (
        <video
          src={rawTrailer}
          controls
          autoPlay
          playsInline
          style={{ width: '100%', maxHeight: '65vh', borderRadius: 12, background: '#000' }}
        />
      ) : (
        <div className="ss-panel" style={{ textAlign: 'center', padding: 36 }}>
          <Film size={36} color="#06B6D4" style={{ margin: '0 auto 12px' }} />
          <p style={{ color: 'var(--text-muted)', margin: '0 0 18px' }}>
            No embedded YouTube trailer ID is configured for this catalogue title yet.
          </p>
          <a
            href={fallbackSearch}
            target="_blank"
            rel="noopener noreferrer"
            className="ss-btn ss-btn-primary"
          >
            <ExternalLink size={15} /> Find Official Trailer on YouTube
          </a>
        </div>
      )}
    </Modal>
  );
}
