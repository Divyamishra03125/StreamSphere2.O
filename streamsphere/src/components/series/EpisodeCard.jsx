import React from 'react';
import { Play, ExternalLink, Clock, Film } from 'lucide-react';
import { isDirectHtml5Playable } from '../../utils/videoSourceValidator';

export default function EpisodeCard({ episode, seriesLegalUrl, seriesTrailerUrl, onWatchTrailer }) {
  const playable =
    episode.playbackType === 'AUTHORIZED_LOCAL' || episode.playbackType === 'AUTHORIZED_STREAM'
      ? isDirectHtml5Playable(episode.playbackUrl)
      : false;

  return (
    <article
      className="ss-card-surface"
      style={{
        padding: 16,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', flex: 1, minWidth: 240 }}>
        {episode.thumbnailUrl ? (
          <img
            src={episode.thumbnailUrl}
            alt={episode.title || `Episode ${episode.episodeNumber}`}
            style={{ width: 112, aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 8 }}
          />
        ) : (
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 10,
              background: 'rgba(124, 58, 237, 0.18)',
              border: '1px solid rgba(124, 58, 237, 0.4)',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            E{episode.episodeNumber}
          </div>
        )}

        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '0.98rem' }}>
              Episode {episode.episodeNumber}
              {episode.title ? `: ${episode.title}` : ''}
            </strong>
            {episode.runtimeMinutes && (
              <span className="ss-badge" style={{ fontSize: '0.72rem' }}>
                <Clock size={11} /> {episode.runtimeMinutes}m
              </span>
            )}
          </div>
          {episode.description && (
            <p style={{ margin: '5px 0 0', fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
              {episode.description}
            </p>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {playable ? (
          <a href={episode.playbackUrl} target="_blank" rel="noopener noreferrer" className="ss-btn ss-btn-primary ss-btn-sm">
            <Play size={13} fill="currentColor" /> Play Episode
          </a>
        ) : (
          <>
            {seriesTrailerUrl && onWatchTrailer && (
              <button type="button" className="ss-btn ss-btn-sm" onClick={onWatchTrailer}>
                <Film size={13} /> Watch Trailer
              </button>
            )}
            {seriesLegalUrl && (
              <a
                href={seriesLegalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ss-btn ss-btn-sm"
              >
                <ExternalLink size={13} /> Find Where to Watch
              </a>
            )}
          </>
        )}
      </div>
    </article>
  );
}
