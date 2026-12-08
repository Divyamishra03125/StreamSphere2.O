import React, { useState } from 'react';
import { Film } from 'lucide-react';

export default function PosterArtwork({ movie, landscape = false, style = {}, className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);

  // Use verified backdropUrl for landscape card banners; portrait-only titles render compact horizontal card
  const hasLandscapeBackdrop = Boolean(movie?.backdropUrl);
  const src = landscape
    ? (hasLandscapeBackdrop ? movie.backdropUrl : null)
    : (movie?.posterUrl || movie?.backdropUrl);

  if (landscape && !src && movie?.posterUrl && failedSrc !== movie.posterUrl) {
    return (
      <div
        className={`ss-fallback-poster ${className}`}
        style={{
          padding: 14,
          display: 'grid',
          gridTemplateColumns: '68px 1fr',
          alignItems: 'center',
          gap: 12,
          ...style,
        }}
        aria-label={`${movie?.title || 'Movie'} landscape showcase`}
      >
        <img
          src={movie.posterUrl}
          alt={movie.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(movie.posterUrl)}
          style={{ width: 68, height: '100%', maxHeight: 102, objectFit: 'cover', borderRadius: 8 }}
        />
        <div style={{ minWidth: 0 }}>
          <span className="ss-badge ss-badge-purple" style={{ marginBottom: 6 }}>
            {movie?.language || 'Cinema'}
          </span>
          <div style={{ fontWeight: 700, fontSize: '0.94rem', color: '#F8FAFC', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {movie?.title}
          </div>
          <small style={{ color: 'var(--text-muted)' }}>{movie?.releaseYear || ''}</small>
        </div>
      </div>
    );
  }

  if (src && failedSrc !== src) {
    const isLoaded = loadedSrc === src;
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', background: 'var(--bg-elevated)', ...style }}>
        {!isLoaded && (
          <div
            className="ss-skeleton"
            aria-hidden="true"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          />
        )}
        <img
          src={src}
          alt={`${movie?.title || 'Movie'} ${landscape ? 'backdrop' : 'poster'}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          className={className}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: isLoaded ? 1 : 0,
            transition: 'opacity 0.25s ease',
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`ss-fallback-poster ${className}`}
      style={{ paddingTop: landscape ? 18 : 46, ...style }}
      aria-label={`${movie?.title || 'Movie'} fallback artwork`}
    >
      <div style={{ display: 'grid', placeItems: 'center', marginTop: landscape ? 0 : 10, opacity: 0.4 }}>
        <Film size={landscape ? 34 : 42} color="#06B6D4" />
      </div>

      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <span className="ss-badge ss-badge-purple">{movie?.language || 'Cinema'}</span>
          {movie?.releaseYear && (
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {movie.releaseYear}
            </span>
          )}
        </div>

        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: landscape ? '0.95rem' : '1rem',
            lineHeight: 1.25,
            color: '#F8FAFC',
            marginBottom: 4,
            display: '-webkit-box',
            WebkitLineClamp: landscape ? 2 : 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {movie?.title}
        </div>
        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          {(movie?.genres || []).slice(0, 2).join(' · ')}
        </div>
      </div>
    </div>
  );
}
